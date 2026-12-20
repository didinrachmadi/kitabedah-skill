"""Frame-to-frame motion of one or more films: an objective tempo check against a reference film you liked.

  python3 -I motion_profile.py reference.mp4 out/<film>-v3.mp4 out/<film>-v4.mp4

For each video, ffmpeg's scene score (the normalised difference between consecutive frames, at 270 px wide) over every frame,
then median / p75 / p90 / p95 / max, and the spikes over 0.03 (smears, snap zooms, whips) with their times.

Reference values (16 Oct 2026):
- corkcicle-v2 median 0.0005, p95 0.0197, max 0.067, 1 sustained spike (its 0.24 s whip at 3.6 s);
- espresso-v3 median 0.0033 (6.6x the Corkcicle; the account owner: "waaay too fast"), max 0.161, 5 sustained spikes;
- espresso-v5 median 0.0009 (1.8x), p95 0.0214, max 0.073, 1 sustained spike (a deliberate punch-in).

Aim for a median within about 2x the Corkcicle and no sustained spikes but intended hits.
The median includes everything that moves (overlays, buzz, dashes), not only the camera. Read it beside the 10 fps frames.
"""
import re
import subprocess
import sys
import tempfile


def scores(path):
    with tempfile.NamedTemporaryFile(suffix=".txt") as tmp:
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", path, "-vf",
                        f"scale=270:480,select='gte(scene,0)',metadata=print:file={tmp.name}", "-f", "null", "-"], check=True)
        t, out = None, []
        for line in open(tmp.name):
            m = re.search(r"pts_time:([\d.]+)", line)
            if m:
                t = float(m.group(1))
                continue
            m = re.search(r"scene_score=([\d.]+)", line)
            if m:
                out.append((t, float(m.group(1))))
        return out


for path in sys.argv[1:]:
    s = scores(path)
    v = sorted(x for _, x in s)
    q = lambda f: v[int(f * (len(v) - 1))]
    spikes, cur = [], None
    for t, x in s:
        if x > 0.03:
            cur = [t, t, x] if cur is None else [cur[0], t, max(cur[2], x)]
        elif cur is not None:
            spikes.append(cur)
            cur = None
    if cur:
        spikes.append(cur)
    # A sustained spike lasts 2+ frames (a smear, a snap zoom); single-frame blips are mostly caption or tag changes.
    sustained = [x for x in spikes if x[1] - x[0] >= 0.06]
    print(f"{path}: {s[-1][0]:.1f} s · median {q(.5):.4f} · p75 {q(.75):.4f} · p90 {q(.9):.4f} · p95 {q(.95):.4f} · max {v[-1]:.3f}")
    print("  sustained spikes over 0.03 (2+ frames): " + (", ".join(f"{a:.1f}-{b:.1f} s ({m:.2f})" for a, b, m in sustained) or "none")
          + f" · single-frame blips: {len(spikes) - len(sustained)}")
