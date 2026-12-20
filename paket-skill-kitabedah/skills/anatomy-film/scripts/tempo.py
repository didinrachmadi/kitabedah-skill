"""Speed the edited take up (pitch kept, ffmpeg atempo) and rescale every word timing to match.

  python3 -I tempo.py --project DIR 1.1
Reads voice/single/edited.wav and voice/words-1x.json from edit_take.py, so it can be re-run with any
factor. 1.0 to 1.1 sounds natural; agy judged 1.1 "just right" for a 35 s Indonesian explainer.
"""
import argparse
import contextlib
import json
import os
import subprocess
import wave

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("tempo", type=float)
args = ap.parse_args()
voice_dir = os.path.join(args.project, "voice")
full = os.path.join(voice_dir, "vo-full.wav")
filters = f"atempo={args.tempo}" if args.tempo != 1 else "anull"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(voice_dir, "single", "edited.wav"), "-af", filters, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", full], check=True)
with contextlib.closing(wave.open(full)) as f:
    rate = f.getframerate()
    y = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16)
base = json.load(open(os.path.join(voice_dir, "words-1x.json")))
ids = list(base)
out = {}
for n, b in enumerate(ids):
    e = dict(base[b])
    e["offset"] = round(e["offset"] / args.tempo, 4)
    e["duration"] = round(e["duration"] / args.tempo, 4)
    e["words"] = [{"word": w["word"], "start": round(w["start"] / args.tempo, 3), "end": round(w["end"] / args.tempo, 3)} for w in e["words"]]
    e["tempo"] = args.tempo
    out[b] = e
for n, b in enumerate(ids):
    a = int(round(out[b]["offset"] * rate))
    z = int(round(out[ids[n + 1]]["offset"] * rate)) if n + 1 < len(ids) else len(y)
    with contextlib.closing(wave.open(os.path.join(voice_dir, f"vo-{b}.wav"), "wb")) as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(y[a:z].tobytes())
json.dump(out, open(os.path.join(voice_dir, "words.json"), "w"), ensure_ascii=False, indent=1)
print(f"narration {len(y) / rate:.2f} s at {args.tempo}x")
