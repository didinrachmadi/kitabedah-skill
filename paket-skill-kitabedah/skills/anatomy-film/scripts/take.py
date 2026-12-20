"""Record the whole narration as ONE take per call, so one narrator keeps one timbre, pitch and energy.

Line-by-line takes sound like different people (each call drifts in pitch, energy and mic distance);
never stitch separate TTS calls into one film. Usage:
  python3 -I take.py --project DIR [--takes 3] [--paces fast,brisk]
Writes DIR/voice/single/<pace>-<k>.wav and .json (transcript, word timestamps, similarity).
"""
import argparse
import concurrent.futures as cf
import contextlib
import difflib
import json
import os
import sys
import wave

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vertex import load_script, normalizer, speak, token, transcribe

PACES = {
    "fast": "Fast-paced TikTok narration: quick and energetic but every word clear, only brief pauses between sentences.",
    "brisk": "Brisk, upbeat pace, but never rushed.",
    "natural": "Relaxed, natural conversational pace.",
}
DEFAULT_NARRATOR = ("One consistent narrator for the whole script: a friendly young Indonesian guy explaining science on TikTok, "
                    "casual Jakarta tone, curious and warm. Keep the same voice, pitch and energy from the first line to the last. "
                    "Short natural pauses between sentences.")

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("--takes", type=int, default=3)
ap.add_argument("--paces", default="fast")
args = ap.parse_args()
script, _ = load_script(args.project)
beats = script["beats"]
pause = script.get("pauseMarkup", {})
text = " ".join(beats_text for beats_text in (b["tts"] for b in beats))
for before, markup in pause.items():
    text = text.replace(before, markup)
caption = " ".join(b["caption"] for b in beats)
norm = normalizer(script.get("aliases"))
narrator = script.get("narrator", DEFAULT_NARRATOR)
voice = script.get("voice", "Sadachbia")
folder = os.path.join(args.project, "voice", "single")
os.makedirs(folder, exist_ok=True)
bearer = token()


def seconds(path):
    with contextlib.closing(wave.open(path)) as f:
        return f.getnframes() / f.getframerate()


def make(job):
    pace, k = job
    out = os.path.join(folder, f"{pace}-{k}.wav")
    speak(text, out, bearer, voice=voice, style=narrator + " " + PACES[pace])
    heard, words = transcribe(out, bearer, script.get("vocabulary", []), script.get("languageCode", "id-ID"))
    sim = difflib.SequenceMatcher(None, norm(heard), norm(caption)).ratio()
    info = {"heard": heard, "words": words, "sim": round(sim, 3), "pace": pace, "voice": voice, "duration": seconds(out)}
    json.dump(info, open(out[:-4] + ".json", "w"), ensure_ascii=False, indent=1)
    return out, info


jobs = [(pace, k) for pace in args.paces.split(",") for k in range(args.takes)]
with cf.ThreadPoolExecutor(len(jobs)) as pool:
    for out, info in pool.map(make, jobs):
        w = info["words"]
        span = (w[-1]["end"] - w[0]["start"]) if w else info["duration"]
        print(f"{out}: {info['duration']:.1f} s, {len(caption.split()) / span * 60:.0f} wpm, match {info['sim']:.2f} | {info['heard'][:80]}")
