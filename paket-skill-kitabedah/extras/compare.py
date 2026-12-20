"""Compare two cuts of a film side by side with agy, in both orders.

    python3 -I compare.py --project DIR out/<name>-v3.mp4 out/<name>-v4.mp4

One agy call watches both files and scores each (hook, 3-5 s, climax, clarity, overall), makes a forced choice and
names the better cut's biggest remaining issue. It runs twice at once, with the order swapped, so a first-position
bias shows. Separate critiques of each cut swing by a point or two and repeat notes already met (gelas: v1 8/10,
v2 7/10). Side by side, v3 beat v1 9-7 in both orders and v4 beat v3, and both orders named the same remaining issue
each time. Writes DIR/film/compare-<a>-vs-<b>.json.
"""
import argparse
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from agy import ask

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("a")
ap.add_argument("b")
args = ap.parse_args()
root = Path(args.project).resolve()
paths = [str((root / p).resolve()) if not os.path.isabs(p) else p for p in (args.a, args.b)]
topic = ""
script = root / "voice" / "script.json"
if script.exists():
    topic = json.loads(script.read_text()).get("title", "")

one = {"type": "object", "properties": {"hook": {"type": "integer"}, "seconds_3_to_5": {"type": "string"}, "climax_impact": {"type": "integer"},
       "clarity_for_laymen": {"type": "integer"}, "overall": {"type": "integer"}},
       "required": ["hook", "seconds_3_to_5", "climax_impact", "clarity_for_laymen", "overall"]}
schema = {"type": "object", "properties": {"A": one, "B": one, "better": {"type": "string", "enum": ["A", "B"]}, "why": {"type": "string"},
          "biggest_remaining_issue_of_better": {"type": "string"}}, "required": ["A", "B", "better", "why", "biggest_remaining_issue_of_better"]}


def judge(first, second):
    prompt = (f"Two cuts of the same short Indonesian TikTok/Reels explainer ({topic}). Cut A: @{first} . Cut B: @{second} . "
              "Watch and listen to both fully. Score each 1-10 for the hook (first 3 s), describe in a few words what happens on screen "
              "from 3 to 5 s, score the climax impact (picture and sound), clarity for viewers with no science background, and overall. "
              "Then pick the cut that will keep more viewers watching to the end and say why, and the biggest remaining issue of that cut. "
              "Judge only what is in the files.")
    return ask(prompt, schema, timeout=900)


with ThreadPoolExecutor(2) as pool:
    results = list(pool.map(lambda pair: judge(*pair), [(paths[0], paths[1]), (paths[1], paths[0])]))
stem = lambda p: Path(p).stem
runs = []
for (first, second), res in zip([(paths[0], paths[1]), (paths[1], paths[0])], results):
    cut = {"A": stem(first), "B": stem(second)}
    runs.append({"cutA": cut["A"], "cutB": cut["B"], "winner": cut[res["better"]], **res})
    print(f"A={cut['A']} overall {res['A']['overall']} | B={cut['B']} overall {res['B']['overall']} -> better: {cut[res['better']]}")
    print(f"   remaining issue: {res['biggest_remaining_issue_of_better']}")
wins = {stem(p): sum(1 for r in runs if r["winner"] == stem(p)) for p in paths}
print("wins:", wins)
out = root / "film" / f"compare-{stem(paths[0])}-vs-{stem(paths[1])}.json"
out.write_text(json.dumps(runs, ensure_ascii=False, indent=1))
print("wrote", out)
