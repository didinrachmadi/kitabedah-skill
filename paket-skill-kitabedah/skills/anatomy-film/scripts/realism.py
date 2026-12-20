"""Realism check: agy (Gemini) judges our drawing before anything is rendered, in two ways.

  python3 -I realism.py --project DIR --object "Honda BeAT (skuter matic 110 cc)" \
      --still shots/hero.png [--still shots/open.png ...] --ref research/ref-1.jpg [--ref research/ref-2.jpg ...]

Pass full-size stills (1080 wide: record.mjs --stills, or the 3D kit's render.mjs stills --dpr 2): the hero object whole,
the opening frame and each cutaway, plus 2-6 real photos of the same model (maker's product shots, brochures, parts
diagrams).
  1. Against the real photos: every difference a viewer would notice, each with a fix. Fix every one that is a real error
     (the judge sometimes misreads a part lifted on purpose in a reveal; say so in NOTES.md when you keep it).
  2. Against the house standard (stills of your channel's best films: --bar, or every PNG in $QUALITY_BAR): which is
     drawn better, asked in both orders. Without bar stills the gate is recognisable and craft 8 or more. This is the gate: our stills must not be clearly worse in either order. Single scores
     are unreliable here (espresso, the original author's own bar, scored 4/10 alone), so the scores are only printed.

Writes DIR/film/realism-<n>.json and exits 0 only on a PASS. Render only after a PASS. critique.py judges the cut (hook,
pace, sound); it never checked whether the object itself is right, which is how a scooter without a front fork reached
the original author on 17 Oct 2026.
"""
import argparse
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from agy import ask

BAR = os.environ.get("QUALITY_BAR", "")

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("--object", required=True, help="the real model, as precisely as you know it")
ap.add_argument("--still", action="append", required=True, help="our drawing, full size; repeat for more")
ap.add_argument("--ref", action="append", required=True, help="a real photo of the object; repeat for more")
ap.add_argument("--bar", action="append", help="stills of the house standard (default: the PNGs in $QUALITY_BAR, if set)")
args = ap.parse_args()

stills = [os.path.abspath(p) for p in args.still]
refs = [os.path.abspath(p) for p in args.ref]
bar = [os.path.abspath(p) for p in (args.bar or (sorted(glob.glob(os.path.join(BAR, "*.png")))[:6] if BAR else []))]
missing = [p for p in stills + refs + bar if not os.path.isfile(p)]
if missing:
    sys.exit("missing: " + ", ".join(missing))

schema = {"type": "object", "properties": {
    "object_seen": {"type": "string"},
    "recognisable": {"type": "integer"},
    "craft": {"type": "integer"},
    "differences": {"type": "array", "items": {"type": "object", "properties": {
        "still": {"type": "string"}, "where": {"type": "string"}, "problem": {"type": "string"}, "fix": {"type": "string"},
        "severity": {"type": "string", "enum": ["breaks it", "noticeable", "minor"]}},
        "required": ["still", "where", "problem", "fix", "severity"]}},
    "composition": {"type": "string"},
    "verdict": {"type": "string"}},
    "required": ["object_seen", "recognisable", "craft", "differences", "composition", "verdict"]}

prompt = (
    "You are a strict industrial designer who owns this exact object, and you review drawings for a top Indonesian explainer "
    f"channel. The object: {args.object}. "
    f"OUR DRAWINGS ({len(stills)} stills from an animated cutaway film, in order): " + " ".join("@" + p for p in stills) + ". "
    f"REAL PHOTOS of the object: " + " ".join("@" + p for p in refs) + ". "
    + (f"THE HOUSE STANDARD (stills from the channel's best films, the minimum quality): " + " ".join("@" + p for p in bar) + ". "
       if bar else "")
    + "How to read them: our stills come from an animated cutaway, so parts may be lifted off, cut open or exploded on purpose to show "
    "the inside (a lid raised during the reveal is fine; a part that floats for no reason is not). We draw a generic version of the "
    "most common model, without logos, so small styling details may differ from the photos: judge whether it instantly reads as "
    "the real kind of object and is built the way the real one is built, not whether it copies one photo. The house-standard "
    "stills score 8 on craft by definition: score ours against them. "
    "First say what object you actually see in our drawings. Then compare our drawings with the real photos part by part, and "
    "list every difference a viewer would notice: missing or extra parts, wrong proportions or counts, parts in the wrong place "
    "(for example a wheel that isn't under its steering, a missing fork, a handlebar or mirror that floats), broken or impossible "
    "geometry, one object drawn in mixed perspectives, disconnected parts, wrong materials or colours, and anything that reads as "
    "a toy, a block diagram or AI art instead of the real product. Name the still for each one. Judge the composition too: is the "
    "whole object readable, or is it awkwardly cropped, tiny, or lost in empty space? "
    "Score recognisable 1-10: would an Indonesian who owns one know it instantly? Score craft 1-10 against the house standard: "
    "detail, believable volumes, clean lines. Be harsh: 8 means you would publish it today; a scooter without a front fork is a 3.")

PAIR = {"type": "object", "properties": {
    "better": {"type": "string", "enum": ["set 1", "same level", "set 2"]},
    "gap": {"type": "string", "enum": ["none", "small", "large"]},
    "why": {"type": "string"}},
    "required": ["better", "gap", "why"]}


def compare(first, second):
    """Which set of stills is drawn better. Captions and palette don't count."""
    return ask("Two sets of stills from animated cutaway explainers made for the same Indonesian channel. "
               "SET 1: " + " ".join("@" + p for p in first) + ". SET 2: " + " ".join("@" + p for p in second) + ". "
               "Judge only the drawing of the object: does it instantly read as the real thing, built the way the real one is "
               "built (every part present and connected, believable proportions, one consistent view, nothing floating without "
               "a reason), and is it as detailed and clean? Parts lifted or cut open on purpose to show the inside are fine. "
               "Ignore captions, on-screen text and colour palette. Which set is drawn better, or are they the same level, "
               "and how big is the gap?", PAIR, timeout=900)


result = ask(prompt, schema, timeout=900)
pairs = []
if bar:
    ours_first, bar_first = compare(stills, bar), compare(bar, stills)
    pairs = [{"order": "ours first", **ours_first}, {"order": "bar first", **bar_first}]
    worse = (ours_first["better"] == "set 2" and ours_first["gap"] == "large") or \
            (bar_first["better"] == "set 1" and bar_first["gap"] == "large")
else:
    worse = result["recognisable"] < 8 or result["craft"] < 8
result["against_bar"] = pairs
os.makedirs(os.path.join(args.project, "film"), exist_ok=True)
index = len(glob.glob(os.path.join(args.project, "film", "realism-*.json"))) + 1
out = os.path.join(args.project, "film", f"realism-{index}.json")
result.update({"object": args.object, "stills": stills, "refs": refs, "bar": bar})
with open(out, "w") as handle:
    json.dump(result, handle, indent=2, ensure_ascii=False)
passed = not worse
verdicts = " · ".join(f"{p['order']}: {p['better']} ({p['gap']} gap)" for p in pairs)
print(f"realism {index}: {'PASS' if passed else 'FAIL: clearly worse than the house standard; fix and check again before rendering'}"
      f" · against the bar: {verdicts or 'no bar stills'} · recognisable {result['recognisable']}/10, craft {result['craft']}/10 "
      f"(scores alone are unreliable) · sees: {result['object_seen'][:80]}")
for p in pairs:
    print(f"  {p['order']}: {p['why'][:300]}")
for item in result["differences"]:
    if item["severity"] != "minor":
        print(f"  - [{item['severity']}] {item['still']}: {item['where']}: {item['problem']} -> {item['fix']}")
print(f"wrote {out}")
sys.exit(0 if passed else 1)
