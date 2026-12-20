"""agy watches and listens to a rendered film and returns a blunt short-form critique as JSON.
formula-film version of anatomy-film's critique.py: judged for the account's audience and persona (voice/script.json
"audience", "persona", "platform"), plus whether it looks AI-generated, the audience's appeal and brand safety (claims
a brand could call unfair or unsourced).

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

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # agy.py and vertex.py are copied next to this file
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
    "top_changes": {"type": "array", "items": {"type": "string"}}, "overall_score": {"type": "integer"}, "virality_estimate": {"type": "string"},
    "looks_ai_generated": {"type": "boolean"}, "ai_look_notes": {"type": "string"}, "audience_appeal": {"type": "integer"}, "brand_safety_notes": {"type": "string"}},
    "required": ["hook_score", "hook_notes", "clarity_issues", "dead_moments", "climax_notes", "legibility", "audio_notes", "ending_loop_notes",
                 "narrator_uniform", "narrator_notes", "pace", "flow_notes", "top_changes", "overall_score", "virality_estimate",
                 "looks_ai_generated", "ai_look_notes", "audience_appeal", "brand_safety_notes"]}
if before:
    schema["properties"]["fixed_from_last_time"] = {"type": "array", "items": {"type": "object", "properties": {
        "change": {"type": "string"}, "addressed": {"type": "boolean"}, "note": {"type": "string"}}, "required": ["change", "addressed", "note"]}}
    schema["required"].append("fixed_from_last_time")
AUDIENCE = script.get("audience", "Indonesian women 18-30")
PERSONA = script.get("persona", "a warm, smart friend who reads skincare labels")
PLATFORM = script.get("platform", "Indonesian TikTok and Instagram Reels")
prompt = (f"You are a blunt short-form video strategist for {PLATFORM}, judging a 1080x1920 product-ingredient explainer for a "
          f"creator account whose audience is {AUDIENCE} (persona: {PERSONA}; the account may later sell its own products, "
          "so its trust matters more than one viral hit). "
          f"Title: {script.get('title', '')}. The science it must get across: {script.get('topic', '')} "
          + ("Last time you asked for these top changes:\n- " + "\n- ".join(before["top_changes"]) + "\nSay for each whether this version addresses it. " if before else "")
          + "Judge this version with timestamps: the hook in the first 2 seconds (score 1-10), clarity of the science for ordinary Indonesian viewers, "
          "dead moments, the climax, on-screen text legibility and safe zones, the voice and sound mix, and the ending and loop. Answer directly: does the "
          "narration sound like ONE uniform narrator from start to end (same voice, pitch, energy, mic), is its pace too slow, slightly slow, just right, "
          "slightly fast or too fast for Indonesian TikTok/Reels, and does the flow feel natural? Does it look AI-generated or generic (and what gives it away)? "
          f"How much would {AUDIENCE} want to watch it to the end and share it (audience_appeal 1-10)? Brand safety: is any claim about either brand "
          "unfair, unsourced or something the brand could call misleading? Give the 5 most valuable remaining changes, an overall "
          f"score 1-10 and an honest view estimate. Video: @{video}")
result = ask(prompt, schema)
name = os.path.splitext(os.path.basename(video))[0]
out = os.path.join(args.project, "film", f"critique-{name}.json")
json.dump(result, open(out, "w"), ensure_ascii=False, indent=1)
print(f"narrator uniform: {result['narrator_uniform']} | pace: {result['pace']} | hook {result['hook_score']}/10 | overall {result['overall_score']}/10")
print("flow:", result["flow_notes"][:300])
print("views:", result["virality_estimate"][:200])
print("ai look:", result["looks_ai_generated"], "|", result["ai_look_notes"][:240])
print("audience appeal:", result["audience_appeal"], "| brand safety:", result["brand_safety_notes"][:300])
for c in result["top_changes"]:
    print("-", c[:220])
print("wrote", out)
