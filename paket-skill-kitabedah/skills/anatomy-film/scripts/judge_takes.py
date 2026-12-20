"""agy listens to the single takes (and optionally the current film's soundtrack) and picks one.

  python3 -I judge_takes.py --project DIR [--reference old.wav] voice/single/fast-0.wav voice/single/fast-1.wav ...
Writes DIR/voice/single/judge.json and prints the verdicts and the pick.
"""
import argparse
import contextlib
import json
import os
import sys
import wave

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from agy import ask
from vertex import load_script

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("--reference")
ap.add_argument("takes", nargs="+")
args = ap.parse_args()
script, _ = load_script(args.project)
caption = " ".join(b["caption"] for b in script["beats"])
PACE = {"type": "string", "enum": ["too slow", "slightly slow", "just right", "slightly fast", "too fast"]}
schema = {"type": "object", "properties": {
    "takes": {"type": "array", "items": {"type": "object", "properties": {
        "take": {"type": "integer"}, "exact_script": {"type": "boolean"}, "mispronounced": {"type": "array", "items": {"type": "string"}},
        "uniform_voice": {"type": "boolean"}, "pace": PACE, "pauses": {"type": "string", "enum": ["too long", "just right", "too short"]},
        "delivery": {"type": "integer"}, "notes": {"type": "string"}},
        "required": ["take", "exact_script", "uniform_voice", "pace", "pauses", "delivery", "notes"]}},
    "best": {"type": "integer"}, "speed_advice": {"type": "string"}, "reason": {"type": "string"}},
    "required": ["takes", "best", "speed_advice", "reason"]}
if args.reference:
    schema["properties"]["reference"] = {"type": "object", "properties": {
        "sounds_like_one_narrator": {"type": "boolean"}, "uniformity_notes": {"type": "string"}, "pace": PACE, "flow_notes": {"type": "string"}},
        "required": ["sounds_like_one_narrator", "uniformity_notes", "pace", "flow_notes"]}
    schema["required"].append("reference")


def seconds(path):
    with contextlib.closing(wave.open(path)) as f:
        return f.getnframes() / f.getframerate()


files = [os.path.abspath(f) for f in args.takes]
listing = "\n".join(f"Take {i} ({seconds(f):.1f} s): @{f}" for i, f in enumerate(files))
prompt = (f"You are a strict native Indonesian voice director for a viral Indonesian TikTok/Reels science explainer: {script.get('topic', script.get('title', ''))} "
          + (f"First, the REFERENCE is the current film's soundtrack: @{os.path.abspath(args.reference)} . Does it sound like one narrator throughout? Is the pace too slow, slightly slow, just right, slightly fast or too fast, and how is the flow? " if args.reference else "")
          + f"Judge these single-take narrations of the script. On-screen script: \"{caption}\"\n{listing}\n"
          "For each take: does it read the script exactly (spoken spellings such as numbers written as words count as the same), any mispronounced words, "
          "does it keep one uniform voice, pace verdict, whether pauses between sentences are too long, and delivery 1-10 for a real energetic native Indonesian creator. "
          "Pick the best take for the film (pauses can be shortened afterwards) and say how much to speed it up or shorten pauses, if at all.")
result = ask(prompt, schema)
json.dump({"files": files, **result}, open(os.path.join(args.project, "voice", "single", "judge.json"), "w"), ensure_ascii=False, indent=1)
for t in result["takes"]:
    print(f"take {t['take']}: exact={t['exact_script']} uniform={t['uniform_voice']} pace={t['pace']} pauses={t['pauses']} delivery={t['delivery']} | {t['notes'][:120]}")
if "reference" in result:
    print("reference:", json.dumps(result["reference"], ensure_ascii=False)[:400])
print("best:", files[result["best"]], "|", result["speed_advice"][:200])
