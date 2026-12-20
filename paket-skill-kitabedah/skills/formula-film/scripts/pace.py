"""Speech rate of a narration: characters per second of speech, the number to compare takes by.

  python3 -I scripts/pace.py --project .                         (the edited narration, voice/words.json)
  python3 -I scripts/pace.py --project . voice/single/*.json     (raw takes, or voice/audition/*.json)

chars/s = the characters of every transcribed word / the summed durations of those words. Pauses do not count,
so it measures how fast the narrator talks, not how long the film is. Raw length misleads: a take with long
pauses can be longer and still sound rushed. Approved films ran 15.5-16.5 chars/s; the sunscreen example's
take spoke 14.7 and went out at 15.6 after tempo.py 1.06. Faster than that: lengthen the pauses in script.json
or record at a calmer pace. Slower: tempo.py up to 1.1x at most (1.15x was too fast on a phone).
"""
import argparse
import json
import os

ap = argparse.ArgumentParser()
ap.add_argument("--project", default=".")
ap.add_argument("files", nargs="*")
args = ap.parse_args()
files = args.files or [os.path.join(args.project, "voice", "words.json")]
LOW, HIGH = 15.5, 16.5


def words_of(data):
    """Words and the audio length from either an edited words.json (beats) or a take's JSON."""
    if isinstance(data, dict) and isinstance(data.get("words"), list):
        return data["words"], data.get("duration")
    if isinstance(data, dict):
        beats = [b for b in data.values() if isinstance(b, dict) and isinstance(b.get("words"), list)]
        return [w for b in beats for w in b["words"]], sum(b.get("duration", 0) for b in beats) or None
    raise SystemExit("unknown format: expected a take JSON (words, duration) or voice/words.json (beats)")


def verdict(rate):
    if rate > HIGH + 1.0:
        return "fast: lengthen the pauses in script.json or record a calmer take"
    if rate > HIGH:
        return "a little fast: try longer pauses (sentence 0.38 s, comma 0.24 s)"
    if rate >= LOW:
        return "in the approved range"
    if rate >= LOW - 1.0:
        return "a little calm: fine for a calm persona, or tempo.py 1.05"
    return "slow: tempo.py 1.1 at most, or a brisker take"


print(f"{'file':34} {'words':>5} {'chars':>5} {'speech':>7} {'length':>7} {'chars/s':>7}  verdict")
for path in files:
    if not os.path.exists(path):
        print(f"{path}: not found")
        continue
    words, length = words_of(json.load(open(path)))
    spoken = [w for w in words if w.get("end", 0) > w.get("start", 0)]
    chars = sum(len(str(w.get("word", w.get("text", ""))).strip()) for w in spoken)
    speech = sum(w["end"] - w["start"] for w in spoken)
    if not speech:
        print(f"{path}: no timed words")
        continue
    rate = chars / speech
    shown = os.path.relpath(path)
    shown = shown if len(shown) <= 34 else "..." + shown[-31:]
    print(f"{shown:34} {len(spoken):5d} {chars:5d} {speech:6.1f}s {(f'{length:.1f}s' if length else '-'):>7} {rate:7.1f}  {verdict(rate)}")
