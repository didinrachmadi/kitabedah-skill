"""Tempo gate for a kitabedah film's narration: is it continuous like the films that went viral?

    python3 -I tempo_gate.py voice/vo-full.wav [--climax-hold 0.5]

Measures every silence of 0.12 s or more in the edited narration (ffmpeg silencedetect, -38 dB) and checks it
against the master timeline's gates (see the guide, chapter 7):
  - no pause over 0.5 s, except one hold of at most --climax-hold on the climax sound (the main rule);
  - total silence at most 18 % of the narration (the lead-in before the first word and the tail are not counted).
The pauses themselves stay the approved 0.27 s (sentence) / 0.17 s (comma); a script of many short
sentences lands near 16-17 % with them, which passes.
Exit code 0 = pass, 1 = fail. Reference values (16 Oct 2026):
  matic v3 (1.3M views on Instagram, 260K on TikTok)  13 %, longest 0.46 s, 0 pauses >= 0.5 s
  corkcicle v2 (a 3D animation the account owner loved)       10 %, longest 0.33 s, 0
  presto (209K Instagram, 400K TikTok)                 13 %, longest 0.50 s, 1
  meteran-air v5 (the refinement pass, too slow)       45 %, longest 2.94 s, 14
"""
import argparse
import re
import subprocess
import sys

ap = argparse.ArgumentParser()
ap.add_argument("wav")
ap.add_argument("--climax-hold", type=float, default=0.5, help="the one longer hold allowed, in seconds")
a = ap.parse_args()

dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", a.wav],
                           capture_output=True, text=True, check=True).stdout.strip())
log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.wav, "-af", "silencedetect=noise=-38dB:d=0.12",
                      "-f", "null", "-"], capture_output=True, text=True).stderr
ends = [(float(e), float(d)) for e, d in re.findall(r"silence_end: ([0-9.]+) \| silence_duration: ([0-9.]+)", log)]
# a silence that runs to the end of the file is the tail, not a pause
pauses = [(e - d, d) for e, d in ends if e < dur - 0.05 and e - d > 0.02]  # not the tail, not the lead-in
total = sum(d for _, d in pauses)
long = sorted([p for p in pauses if p[1] > 0.5], key=lambda p: -p[1])
share = 100 * total / dur
print(f"{a.wav}: {dur:.1f} s narration · silence {total:.1f} s ({share:.0f} %) · longest "
      f"{max([d for _, d in pauses], default=0):.2f} s · pauses over 0.5 s: {len(long)}")
for start, d in long:
    print(f"  pause {d:.2f} s at {start:.2f} s")
ok = share <= 18 and (len(long) == 0 or (len(long) == 1 and long[0][1] <= a.climax_hold + 0.05))
print("PASS" if ok else "FAIL: no pause over 0.5 s (one climax hold allowed) and <= 18 % silence, with 0.27 / 0.17 s pauses")
sys.exit(0 if ok else 1)
