"""The judge listens to one take per voice and casts the narrator for the persona (anatomy-film's judge_takes.py
compares takes of ONE voice; this compares voices). Persona and audience come from voice/script.json.

  python3 -I scripts/judge_voices.py --project . voice/audition/*.wav
Writes voice/audition/judge.json and prints each verdict and the pick.
"""
import argparse
import contextlib
import json
import os
import sys
import wave

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # agy.py and vertex.py are copied next to this file
from agy import ask
from vertex import load_script

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("takes", nargs="+")
args = ap.parse_args()
script, _ = load_script(args.project)
caption = " ".join(b["caption"] for b in script["beats"])
PACE = {"type": "string", "enum": ["too slow", "slightly slow", "just right", "slightly fast", "too fast"]}
schema = {"type": "object", "properties": {
    "takes": {"type": "array", "items": {"type": "object", "properties": {
        "take": {"type": "integer"}, "exact_script": {"type": "boolean"}, "mispronounced": {"type": "array", "items": {"type": "string"}},
        "uniform_voice": {"type": "boolean"}, "sounds_native": {"type": "integer"}, "persona_fit": {"type": "integer"},
        "pace": PACE, "delivery": {"type": "integer"}, "notes": {"type": "string"}},
        "required": ["take", "exact_script", "mispronounced", "uniform_voice", "sounds_native", "persona_fit", "pace", "delivery", "notes"]}},
    "best": {"type": "integer"}, "reason": {"type": "string"}},
    "required": ["takes", "best", "reason"]}


def seconds(path):
    with contextlib.closing(wave.open(path)) as f:
        return f.getnframes() / f.getframerate()


files = [os.path.abspath(f) for f in args.takes]
listing = "\n".join(f"Take {i} ({os.path.basename(f)[:-4]}, {seconds(f):.1f} s): @{f}" for i, f in enumerate(files))
LANGUAGE = script.get("language", "Indonesian")
VOICE_PERSONA = script.get("voicePersona", "a warm, smart Indonesian woman in her twenties who reads skincare labels for her friends; casual Jakarta tone, "
                           "curious, a little playful, confident, never salesy and never like an advert or a news reader")
AUDIENCE = script.get("audience", "Indonesian women 18-30")
prompt = (f"You are a strict native {LANGUAGE} casting director for a new {LANGUAGE}-language account on TikTok/Reels. The persona: "
          f"{VOICE_PERSONA}. Its audience is {AUDIENCE}. "
          f"The film: {script.get('topic', '')}\nOn-screen script: \"{caption}\"\n{listing}\n"
          "Each take is a different voice. For each: does it read the script exactly (numbers spoken as words count as the same), list any "
          f"mispronounced words (in {LANGUAGE}, and the ingredient names the way a local creator would say them: "
          f"{', '.join(script.get('vocabulary', [])) or 'the product terms'}), one uniform voice throughout, how native it sounds "
          f"(1-10, 10 = a real native {LANGUAGE} speaker of the persona, 1 = foreign accent), persona fit (1-10), pace, delivery (1-10). "
          "Pick the voice for the account and say why.")
result = ask(prompt, schema)
json.dump({"files": files, **result}, open(os.path.join(args.project, "voice", "audition", "judge.json"), "w"), ensure_ascii=False, indent=1)
for t in result["takes"]:
    print(f"take {t['take']} {os.path.basename(files[t['take']])}: native={t['sounds_native']} fit={t['persona_fit']} delivery={t['delivery']} pace={t['pace']} exact={t['exact_script']} miss={t['mispronounced']} | {t['notes'][:160]}")
print("best:", os.path.basename(files[result["best"]]), "|", result["reason"][:300])
