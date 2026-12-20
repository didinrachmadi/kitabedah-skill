"""Tighten the chosen single take and cut it into beats.

  python3 -I edit_take.py --project DIR voice/single/fast-2.wav

1. Ends the take after the last word of the last caption (TTS often adds a spoken outro you dropped).
2. Shortens every pause to a target from script.json "pauses" (sentence, comma, inner gaps, and per-word
   "before"/"after" overrides such as a beat before "klik" or no gap after "bisa?"; "hold" sets a pause to an
   exact length, padding it with silence, e.g. room for a zap after "korsleting"). "sound" names a loud
   stretch no transcribed word covers (a spoken hiss such as "pssst!" that the transcriber drops), so the
   pause rules, the captions and the timeline can key off it like a word; "soundMin" (default 0.25 s) is the
   shortest stretch that counts (0.1 for a quick spoken "blub, blub!").
3. Silences mouth clicks: any short sound inside a pause that no transcribed word overlaps.
4. Re-transcribes the edited take and slices it into beats at the quietest frame between them.
Writes voice/single/edited.wav, voice/vo-full.wav, voice/vo-<beat>.wav, voice/words-1x.json and
voice/words.json (contiguous beats: each slice starts where the last ended, so the timeline can place the
whole take as one file and still key off each beat). Run tempo.py afterwards to speed it up.
"""
import argparse
import contextlib
import difflib
import json
import os
import re
import shutil
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vertex import load_script, normalizer, token, transcribe

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("take")
ap.add_argument("--dry", action="store_true", help="print the planned pauses only")
args = ap.parse_args()
script, _ = load_script(args.project)
voice_dir = os.path.join(args.project, "voice")
beats = script["beats"]
norm = normalizer(script.get("aliases"))
P = {"sentence": 0.25, "comma": 0.16, "inner": 0.1, "before": {}, "after": {}, **script.get("pauses", {})}
SOURCE = os.path.abspath(args.take)


def read(path):
    with contextlib.closing(wave.open(path)) as f:
        rate = f.getframerate()
        return np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float64) / 32768, rate


def write(path, x, rate):
    with contextlib.closing(wave.open(path, "wb")) as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def levels(x, hop):
    return 20 * np.log10(np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)]) + 1e-9)


x, rate = read(SOURCE)
words = json.load(open(SOURCE[:-4] + ".json"))["words"]
hop = int(0.01 * rate)
SOUND = P.get("sound")
SOUND_MIN = P.get("soundMin", 0.25)  # shortest loud stretch counted as SOUND (a quick "blub" is about 0.1 s)


def with_sounds(words, db):
    """Add the loud stretches (at least SOUND_MIN s over -30 dB) that no transcribed word covers as SOUND words."""
    if not SOUND:
        return words
    loud = db >= -30
    events, i = [], 0
    while i < len(loud):
        if not loud[i]:
            i += 1
            continue
        j = i
        while j < len(loud) and loud[j]:
            j += 1
        a, b = i * 0.01, j * 0.01
        if b - a >= SOUND_MIN and not any(w["start"] - 0.03 < b and w["end"] + 0.03 > a for w in words):
            events.append({"word": SOUND, "start": round(a, 3), "end": round(b, 3), "sound": True})
            print(f"untranscribed sound {a:.2f}-{b:.2f} s counted as {SOUND!r}")
        i = j
    return sorted(words + events, key=lambda w: w["start"])

# 1. End after the last caption word.
last_token = norm(beats[-1]["caption"])[-1]
ends = [i for i, w in enumerate(words) if norm(w["word"])[-1:] == [last_token]]
last = ends[-1] if ends else len(words) - 1
db = levels(x, hop)
frame = int(words[last]["end"] / 0.01)
while frame < len(db) - 1 and db[frame] > -45:
    frame += 1
cut = min(len(x), (frame + 18) * hop)
x = x[:cut].copy()
x[-int(0.04 * rate):] *= np.linspace(1, 0, int(0.04 * rate))
db = db[: cut // hop]
words = with_sounds(words, db)

# 2-3. Quiet runs under -45 dB; short sounds no word overlaps are clicks.
quiet = db < -45
runs, i = [], 0
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j] == quiet[i]:
        j += 1
    runs.append([bool(quiet[i]), i, j])
    i = j


def spoken(a, b):
    return any(w["start"] - 0.05 < b * 0.01 and w["end"] + 0.05 > a * 0.01 for w in words)


for k in range(1, len(runs) - 1):
    if not runs[k][0] and runs[k][2] - runs[k][1] < 20 and runs[k - 1][0] and runs[k + 1][0] and not spoken(runs[k][1], runs[k][2]):
        runs[k][0] = True
        x[runs[k][1] * hop: runs[k][2] * hop] = 0.0
        print(f"silenced a {(runs[k][2] - runs[k][1]) * 10} ms click at {runs[k][1] * 0.01:.2f} s")
merged = []
for run in runs:
    if merged and merged[-1][0] == run[0]:
        merged[-1][2] = run[2]
    else:
        merged.append(list(run))


# Fixed 16 Oct 2026 (found by the meteran-air refiner, whose v3 got 0.10 s sentence and comma pauses): the transcriber drops most commas ("Tiap liter putarannya") and its word ends run
# into the pauses, so the shared rule (the last word ENDING before t + 0.12) gave most commas and some full stops the
# 0.1 s inner gap. Here the word before a pause is the last word that STARTED before it, and its punctuation comes from
# the script's caption, aligned token by token (equal-length mismatches such as "mutar"/"muter" pair up in order).
cap_tok, cap_word = [], []
for beat in beats:
    for raw in beat["caption"].split():
        toks = norm(raw)
        for n, tok in enumerate(toks):
            cap_tok.append(tok)
            cap_word.append(raw if n == len(toks) - 1 else None)
tr_tok, tr_owner = [], []
for i, w in enumerate(words):
    for tok in norm(w["word"]):
        tr_tok.append(tok)
        tr_owner.append(i)
script_word = {}
for op, a0, a1, b0, b1 in difflib.SequenceMatcher(None, cap_tok, tr_tok, autojunk=False).get_opcodes():
    if op == "equal" or (op == "replace" and a1 - a0 == b1 - b0):
        for c, t in zip(range(a0, a1), range(b0, b1)):
            if cap_word[c] is not None and (t + 1 == len(tr_tok) or tr_owner[t + 1] != tr_owner[t]):
                script_word[tr_owner[t]] = cap_word[c]


def prev_word(t):
    started = [i for i, w in enumerate(words) if w["start"] < t]
    return started[-1] if started else None


def spelled(i):
    """Transcribed word i as the script writes it, with the script's punctuation."""
    return script_word.get(i, words[i]["word"])


def target(t):
    i = prev_word(t)
    after = [w for w in words if w["start"] >= t - 0.05]
    if i is not None:
        tail = (norm(spelled(i)) or [""])[-1]
        if tail in P["after"]:
            return P["after"][tail]
    if after:
        head = (norm(after[0]["word"]) or [""])[0]
        if head in P["before"]:
            return P["before"][head]
    if i is None:
        return P["sentence"]
    w = spelled(i)
    if re.search(r"[.?!…]$", w):
        return P["sentence"]
    if re.search(r"[,:;]$", w):
        return P["comma"]
    return P["inner"]


# "hold" pauses are set to exactly that length, padded with silence when the take ran them shorter (room for
# a sound effect after a word, such as a zap after "korsleting").
HOLD = script.get("pauses", {}).get("hold", {})
# meteran-air refinement (16 Oct): a hold key with punctuation ("kecil.") matches only that word as the script writes
# it, so the same word elsewhere ("bintang kecil ini") keeps its pause; a key without punctuation matches the
# normalized word as before. A hold goes only to the longest pause after its word, never to a gap inside the next one.


def hold_of(i):
    if i is None:
        return None
    raw = spelled(i).lower()
    if raw in HOLD:
        return HOLD[raw]
    key = (norm(spelled(i)) or [""])[-1]
    return HOLD.get(key) if key in HOLD and not re.search(r"[.,?!:;…]$", key) else None


chosen = {}
for k, (silent, a, b) in enumerate(merged):
    if silent and 0 < k < len(merged) - 1:
        i = prev_word(a * 0.01)
        if hold_of(i) is not None and (i not in chosen or (b - a) > (merged[chosen[i]][2] - merged[chosen[i]][1])):
            chosen[i] = k
held_runs = {k: hold_of(i) for i, k in chosen.items()}


def held_at(k):
    return held_runs.get(k)


pieces, saved = [], 0.0
for k, (silent, a, b) in enumerate(merged):
    seg = x[a * hop: b * hop]
    if silent and 0 < k < len(merged) - 1:
        length = (b - a) * 0.01
        want = held_at(k)
        if want is not None or args.dry:
            i = prev_word(a * 0.01)
            if want is not None or length > 0.12:
                print(f"pause {a * 0.01:6.2f}-{b * 0.01:6.2f} {length:4.2f}s after {spelled(i) if i is not None else '-':>14} -> {want if want is not None else min(length, target(a * 0.01)):.2f}{'  HOLD' if want is not None else ''}")
        keep = want if want is not None else min(length, target(a * 0.01))
        if keep > length:
            seg = np.concatenate([seg[: len(seg) // 2], np.zeros(int((keep - length) * rate)), seg[len(seg) // 2:]])
            saved -= keep - length
        elif keep < length:
            seg = np.concatenate([seg[: int(keep * 0.6 * rate)], seg[len(seg) - int(keep * 0.4 * rate):]])
            saved += length - keep
    pieces.append(seg)
fade = int(0.005 * rate)
out = pieces[0]
for seg in pieces[1:]:
    if len(out) > fade and len(seg) > fade:
        ramp = np.linspace(0, 1, fade)
        out = np.concatenate([out[:-fade], out[-fade:] * (1 - ramp) + seg[:fade] * ramp, seg[fade:]])
    else:
        out = np.concatenate([out, seg])
if args.dry:
    print(f"dry run: edited take would be {sum(len(p) for p in pieces) / rate:.2f} s")
    sys.exit(0)
edited = os.path.join(voice_dir, "single", "edited.wav")
write(edited, out, rate)
print(f"edited take {len(out) / rate:.2f} s (cut {saved:.1f} s of pauses)")

# 4. Fresh timings, then slice at the quietest frame between beats.
heard, words = transcribe(edited, token(), script.get("vocabulary", []), script.get("languageCode", "id-ID"))
y0, _ = read(edited)
words = with_sounds(words, levels(y0, hop))
tokens, owner = [], []
for i, w in enumerate(words):
    for piece in norm(w["word"]):
        tokens.append(piece)
        owner.append(i)
cap, beat_of = [], []
for n, beat in enumerate(beats):
    for piece in norm(beat["caption"]):
        cap.append(piece)
        beat_of.append(n)
match = {}
for block in difflib.SequenceMatcher(None, cap, tokens, autojunk=False).get_matching_blocks():
    for d in range(block.size):
        match[block.a + d] = block.b + d
first = [0]
for n in range(1, len(beats)):
    c0 = beat_of.index(n)
    if c0 in match:
        pos = match[c0]
    else:
        # The transcriber misheard this beat's first word: count on from the last word it did match.
        earlier = [c for c in match if c < c0]
        pos = match[max(earlier)] + (c0 - max(earlier)) if earlier else 0
    first.append(owner[min(pos, len(tokens) - 1)])
y, _ = read(edited)
frames = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2)) for i in range(0, len(y) - hop, hop)])
cuts = [0]
for n in range(1, len(beats)):
    a, b = words[first[n] - 1]["end"], words[first[n]]["start"]
    lo, hi = max(int(min(a, b) / 0.01) - 3, cuts[-1] // hop + 1), min(int(max(a, b) / 0.01) + 3, len(frames) - 1)
    cuts.append((lo + int(np.argmin(frames[lo:hi + 1])) if hi > lo else lo) * hop)
cuts.append(len(y))
store = {}
for n, beat in enumerate(beats):
    a, b = cuts[n], cuts[n + 1]
    write(os.path.join(voice_dir, f"vo-{beat['id']}.wav"), y[a:b], rate)
    t0 = a / rate
    span = words[first[n]: first[n + 1] if n + 1 < len(beats) else len(words)]
    rel = [{"word": w["word"], "start": round(max(0.0, w["start"] - t0), 3), "end": round(max(0.0, w["end"] - t0), 3)} for w in span]
    store[beat["id"]] = {"file": f"vo-{beat['id']}.wav", "offset": round(t0, 4), "duration": round((b - a) / rate, 4), "words": rel,
                         "heard": " ".join(w["word"] for w in span), "contiguous": True, "take": os.path.relpath(SOURCE, voice_dir), "tempo": 1.0}
    print(beat["id"], f"{t0:6.2f}-{b / rate:6.2f}", " ".join(w["word"] for w in span)[:80])
json.dump(store, open(os.path.join(voice_dir, "words-1x.json"), "w"), ensure_ascii=False, indent=1)
json.dump(store, open(os.path.join(voice_dir, "words.json"), "w"), ensure_ascii=False, indent=1)
shutil.copy(edited, os.path.join(voice_dir, "vo-full.wav"))
