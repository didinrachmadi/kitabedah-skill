# The critique loop

```bash
python3 -I scripts/critique.py --project . out/<name>-v1.mp4
```

```bash
python3 -I scripts/critique.py --project . out/<name>-v2.mp4 --before film/critique-<name>-v1.json
```

The judge watches and listens to the cut. It is `agy` by default, or Gemini on Vertex with `JUDGE_MODEL`.
It writes `film/critique-<name>.json` with these fields:
- `hook_score` and `overall_score` (1-10);
- `clarity_issues`, `dead_moments`, `legibility`, `audio_notes`, `ending_loop_notes`;
- `narrator_uniform` and `pace`;
- `looks_ai_generated` with its notes;
- `audience_appeal` (1-10), for the audience in `voice/script.json`;
- `brand_safety_notes`: tone, fairness and unsourced claims. It is a second reader, not legal clearance;
- `top_changes` and `virality_estimate`;
- with `--before`, whether each earlier top change was addressed.

The judge samples about one frame per second. It cannot see a 0.4 s shake, punch-in or tear, so check those
yourself with frame strips. Its scores also move by a point or two between runs. Read the reasons, not the
numbers.

## What to take, what to refuse

| The judge says | Do |
|---|---|
| a claim is unsourced, unfair or misleading | **fix it at once**, even if it was the punchline (the rice line) |
| something is unclear ("what is UVA?") | plain words in the speech, the meaning in the tag note |
| a dead moment | a slow push-in, a tag landing, or move the beat's visual earlier |
| text in the rail or under the captions | lift or nudge the camera box; run the sweep |
| a paradox in the verdict | rewrite the verdict so both halves agree |
| "too slow, speed up 10-15 %" | check the speech rate (chars/s) against approved films; **the user's ear outranks the judge** |
| "add a real voice, live footage, swatches" | offer the user a 2-3 s phone clip of the real packs, or a gel-vs-cream swatch, to cut in; do not fake it |
| "explain why the pricey one is better" with claims you cannot source ("next-gen filters that don't sting eyes") | **refuse**; say only what research supports |
| "show the percentages on the layers" | no: they are estimates; the note already says so |

## Case study: the example, v1 to v3

| Version | Changes | Judge |
|---|---|---|
| v1 (36 s) | first cut: provisional facts, "70 vs 300 ribu", a rice-extract reveal | hook 7, overall 7, appeal 7, views "50-200k"; **brand safety: high risk** on the rice line; "lebih awet" vs "ulang tiap 2 jam" read as a paradox; product B's tags in the rail; only product A visible in the first 2 s |
| v2 (41.9 s) | research applied (product A has 3 filters, B's local price); rice line cut; the avobenzone/octocrylene beat; label tip; both products visible by 1.6 s; B's tags moved left; the verdict rewritten | brand safety "very high"; hook 6, overall 6; "AI look" (flat 2D, synthetic voice); asked for a climax and faster pace |
| v3 (41.9 s) | stronger climax ("rusak!" / "dijaga!" stamps, thicker rays, darker damage), plain-language tag notes ("UVA · anti-flek", later reworded to "UVA (flek)": a tag names the rays, not a promise), louder music bed | brand safety "100 %"; views "8-25k"; overall 6; remaining asks: real footage, a human voice, more time on product B (25 s vs 9 s) |

What this shows:
- **Facts and fairness can be fixed in software. The "AI look" of an all-illustration film cannot.** The
  real fix is a few seconds of the user's own footage.
- **Balance the halves.** Product B got 9 s against product A's 25 s. Next time give product B its own
  mechanism beat, or shorten A's base beat.
- **Stop when the remaining asks are outside the film's means** (a human voice, live footage) or would
  break the sourcing rules. Hand the cut to the user with those options.
