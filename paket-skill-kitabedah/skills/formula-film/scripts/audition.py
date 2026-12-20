"""Cast the narrator: one full take of the script in each candidate voice, then the judge compares them.

  python3 -I scripts/audition.py --project . Aoede Leda Laomedeia Sulafat
  python3 -I scripts/audition.py --project . --no-judge Aoede Kore      (record only)
Writes voice/audition/<Voice>.wav and .json, prints the judge's verdict (judge_voices.py), and leaves
voice/script.json's "voice" as it was. Set the winner as "voice" yourself, then record the real takes.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("--pace", default="brisk")
ap.add_argument("--no-judge", action="store_true")
ap.add_argument("voices", nargs="+")
args = ap.parse_args()
script_path = os.path.join(args.project, "voice", "script.json")
original = json.load(open(script_path))
out_dir = os.path.join(args.project, "voice", "audition")
os.makedirs(out_dir, exist_ok=True)
made = []
try:
    for voice in args.voices:
        json.dump({**original, "voice": voice}, open(script_path, "w"), ensure_ascii=False, indent=2)
        subprocess.run([sys.executable, "-I", os.path.join(HERE, "take.py"), "--project", args.project, "--takes", "1", "--paces", args.pace], check=True)
        for ext in (".wav", ".json"):
            shutil.move(os.path.join(args.project, "voice", "single", f"{args.pace}-0{ext}"), os.path.join(out_dir, voice + ext))
        made.append(os.path.join(out_dir, voice + ".wav"))
        print("recorded", voice)
finally:
    json.dump(original, open(script_path, "w"), ensure_ascii=False, indent=2)
if made and not args.no_judge:
    subprocess.run([sys.executable, "-I", os.path.join(HERE, "judge_voices.py"), "--project", args.project, *made], check=True)
