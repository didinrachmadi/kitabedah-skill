"""agy watches and listens to a rendered film and returns a blunt short-form critique as JSON.

  python3 -I critique.py --project DIR out/<name>-v2.mp4 [--before film/critique-v1.json]
Writes DIR/film/critique-<video stem>.json. With --before it also says which earlier top changes landed.
agy samples video at roughly one frame per second: it cannot see sub-second effects (a 0.4 s shake, a
punch-in, a flash) and will keep asking for them. Check those yourself with frame strips; treat its pacing,
voice, clarity and legibility notes as the valuable part.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from agy import ask
from vertex import load_script

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("--before")
ap.add_argument("video")
args = ap.parse_args()
script, _ = load_script(args.project)
video = os.path.abspath(args.video)
before = json.load(open(args.before)) if args.before else None
PACE = {"type": "string", "enum": ["too slow", "slightly slow", "just right", "slightly fast", "too fast"]}
schema = {"type": "object", "properties": {
    "hook_score": {"type": "integer"}, "hook_notes": {"type": "string"},
    "clarity_issues": {"type": "array", "items": {"type": "string"}}, "dead_moments": {"type": "array", "items": {"type": "string"}},
    "climax_notes": {"type": "string"}, "legibility": {"type": "string"}, "audio_notes": {"type": "string"}, "ending_loop_notes": {"type": "string"},
    "narrator_uniform": {"type": "boolean"}, "narrator_notes": {"type": "string"}, "pace": PACE, "flow_notes": {"type": "string"},
    "top_changes": {"type": "array", "items": {"type": "string"}}, "overall_score": {"type": "integer"}, "virality_estimate": {"type": "string"}},
    "required": ["hook_score", "hook_notes", "clarity_issues", "dead_moments", "climax_notes", "legibility", "audio_notes", "ending_loop_notes",
                 "narrator_uniform", "narrator_notes", "pace", "flow_notes", "top_changes", "overall_score", "virality_estimate"]}
if before:
    schema["properties"]["fixed_from_last_time"] = {"type": "array", "items": {"type": "object", "properties": {
        "change": {"type": "string"}, "addressed": {"type": "boolean"}, "note": {"type": "string"}}, "required": ["change", "addressed", "note"]}}
    schema["required"].append("fixed_from_last_time")
prompt = ("You are a blunt short-form video strategist for Indonesian TikTok and Instagram Reels, judging a 1080x1920 science explainer. "
          f"Title: {script.get('title', '')}. The science it must get across: {script.get('topic', '')} "
          + ("Last time you asked for these top changes:\n- " + "\n- ".join(before["top_changes"]) + "\nSay for each whether this version addresses it. " if before else "")
          + "Judge this version with timestamps: the hook in the first 2 seconds (score 1-10), clarity of the science for ordinary Indonesian viewers, "
          "dead moments, the climax, on-screen text legibility and safe zones, the voice and sound mix, and the ending and loop. Answer directly: does the "
          "narration sound like ONE uniform narrator from start to end (same voice, pitch, energy, mic), is its pace too slow, slightly slow, just right, "
          "slightly fast or too fast for Indonesian TikTok/Reels, and does the flow feel natural? Give the 5 most valuable remaining changes, an overall "
          f"score 1-10 and an honest view estimate. Video: @{video}")
result = ask(prompt, schema)
name = os.path.splitext(os.path.basename(video))[0]
out = os.path.join(args.project, "film", f"critique-{name}.json")
json.dump(result, open(out, "w"), ensure_ascii=False, indent=1)
print(f"narrator uniform: {result['narrator_uniform']} | pace: {result['pace']} | hook {result['hook_score']}/10 | overall {result['overall_score']}/10")
print("flow:", result["flow_notes"][:300])
print("views:", result["virality_estimate"][:200])
for c in result["top_changes"]:
    print("-", c[:220])
print("wrote", out)
