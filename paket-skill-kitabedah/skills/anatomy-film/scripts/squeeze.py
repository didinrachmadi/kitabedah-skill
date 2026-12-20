"""Shorten one drawn-out word ("Di siniii...") without re-recording: the word's tail is sped up (pitch kept,
ffmpeg atempo) and every later word, beat offset and beat file moves up to match.

  python3 -I squeeze.py --project DIR b4 sini --to 0.6

--to is the word's new spoken length, from its start to where its sound fades under -45 dB. The first --keep
seconds (default 0.22: the consonant and the vowel's attack) stay untouched. Run it after edit_take.py and
tempo.py: it edits voice/vo-full.wav, voice/vo-<beat>.wav and voice/words.json, and re-running either of
those undoes it. agy called a 1 s "Di siniii" in the matic film a dead moment; 0.95 s -> 0.6 s fixed it.
"""
import argparse
import contextlib
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vertex import load_script, normalizer

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("beat")
ap.add_argument("word")
ap.add_argument("--nth", type=int, default=0)
ap.add_argument("--to", type=float, required=True)
ap.add_argument("--keep", type=float, default=0.22)
args = ap.parse_args()

voice_dir = os.path.join(args.project, "voice")
script, _ = load_script(args.project)
norm = normalizer(script.get("aliases"))
store = json.load(open(os.path.join(voice_dir, "words.json")))
ids = list(store)
beat = store[args.beat]
target = norm(args.word)
hits = [i for i, w in enumerate(beat["words"]) if norm(w["word"]) == target]
if len(hits) <= args.nth:
    sys.exit(f"{args.word!r} (#{args.nth}) is not in {args.beat}: {' '.join(w['word'] for w in beat['words'])}")
wi = hits[args.nth]
word = beat["words"][wi]


def read(path):
    with contextlib.closing(wave.open(path)) as f:
        return np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float64) / 32768, f.getframerate()


def write(path, x, rate):
    with contextlib.closing(wave.open(path, "wb")) as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


full = os.path.join(voice_dir, "vo-full.wav")
x, rate = read(full)
start = beat["offset"] + word["start"]
if wi + 1 < len(beat["words"]):
    following = beat["offset"] + beat["words"][wi + 1]["start"]
else:
    nxt = ids.index(args.beat) + 1
    following = store[ids[nxt]]["offset"] + store[ids[nxt]]["words"][0]["start"] if nxt < len(ids) else len(x) / rate
# Where the word's sound actually fades (the transcriber's end often includes the pause after it).
hop = int(0.01 * rate)
i_start, i_next = int(start * rate), int(following * rate)
db = [20 * np.log10(np.sqrt(np.mean(x[i:i + hop] ** 2)) + 1e-9) for i in range(i_start, i_next - hop, hop)]
loud = [k for k, v in enumerate(db) if v > -45]
fade = start + ((loud[-1] + 1) * hop) / rate if loud else start
spoken = fade - start
if spoken <= args.to + 0.02:
    sys.exit(f"{args.word!r} is already {spoken:.2f} s long (asked for {args.to:.2f} s); nothing to do")

# Speed up [start + keep, fade] into to - keep seconds; a 12 ms crossfade hides the join inside the vowel.
xf = int(0.012 * rate)
i0, i1 = int((start + args.keep) * rate), int(fade * rate)
factor = (i1 - i0) / ((args.to - args.keep) * rate)
chain, f = [], factor
while f > 2.0:
    chain.append("atempo=2.0")
    f /= 2.0
chain.append(f"atempo={f:.5f}")
with tempfile.TemporaryDirectory() as tmp:
    src, dst = os.path.join(tmp, "in.wav"), os.path.join(tmp, "out.wav")
    write(src, x[i0 - xf:i1], rate)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", ",".join(chain), "-ar", str(rate), "-ac", "1", "-c:a", "pcm_s16le", dst], check=True)
    fast, _ = read(dst)
ramp = np.linspace(0, 1, xf)
head = x[:i0].copy()
head[-xf:] = head[-xf:] * (1 - ramp) + fast[:xf] * ramp
y = np.concatenate([head, fast[xf:], x[i1:]])
shift = (len(x) - len(y)) / rate

# Every word after the fade moves up by the shift; so does every later beat.
for k, w in enumerate(beat["words"]):
    if k == wi:
        w["end"] = round(max(w["end"] - shift, args.to + w["start"]), 3)
    elif k > wi:
        w["start"] = round(w["start"] - shift, 3)
        w["end"] = round(w["end"] - shift, 3)
beat["duration"] = round(beat["duration"] - shift, 4)
for bid in ids[ids.index(args.beat) + 1:]:
    store[bid]["offset"] = round(store[bid]["offset"] - shift, 4)
write(full, y, rate)
for bid in ids:
    b = store[bid]
    a = int(round(b["offset"] * rate))
    write(os.path.join(voice_dir, b["file"]), y[a:a + int(round(b["duration"] * rate))], rate)
json.dump(store, open(os.path.join(voice_dir, "words.json"), "w"), ensure_ascii=False, indent=1)
print(f"{args.beat} {word['word']!r}: {spoken:.2f} s -> {args.to:.2f} s (tail x{factor:.2f}); everything after moves up {shift:.3f} s; take now {len(y) / rate:.2f} s")
