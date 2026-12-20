# Lessons

Every problem the first episode hit, and what fixed it. Skim this before drawing and before writing the
timeline.

## Concept and look

| Problem | Fix |
|---|---|
| A pastel mockup with sparkles, a podium and an "eps. 01" badge was called "too AI generated" | Real packs redrawn faithfully, a plain bathroom counter, an editorial serif title, one accent colour, no badge |
| A generic "secret recipe" concept did not land | Use the ACTUAL product the audience owns, drawn from its pack shot |
| Slicing a real tube would only show plain gel | Stack the ingredients as layers by *estimated* amount, from label order and legal caps, and say "perkiraan" on screen |
| Slicing felt abstract | Rip the printed label off. This was the user's idea: physical, recognisable, satisfying |
| A quarter-cut still was crowded | The full rip, one tube at a time |
| Raw materials all looked alike | Each `look` draws how the material really looks (see `drawing.md`) |

## Rendering

| Problem | Fix |
|---|---|
| CDP screenshots at widths under 600 px came out at half scale (phone emulation) | `scripts/still.mjs` uses the Chrome CLI (`--screenshot`, `--window-size=540,960`, `--force-device-scale-factor=2`) |
| The label art did not show | The surface normal was inverted; use `cross(d/dθ, d/dz)` |
| Thin seam lines across the label | Rasterise each label to one PNG (`node art.mjs`); a clipped multi-element symbol per triangle anti-aliases each copy |
| Paper backs showed through art edges | Two passes: every art triangle first, then every back triangle |
| `SyntaxError: Unexpected end of input` in the still page | A literal `</script` inside the inlined script; `build.mjs` escapes it as `<\/script` |
| `Identifier 'pathOf' has already been declared` | The kit already defines `pathOf`; the project's helper is `pathD` |
| Empty page background below the counter in wide shots | A vanity cabinet under the counter down to z -420, and the wall raised to z 460 |

## The rip

| Problem | Fix |
|---|---|
| A wedge of label stayed at the shoulder | The tear's tip runs past the art's bottom (`tip = 116 * run - 4`) |
| Half the label vanished by p 0.5 | Flat flaps as wide as the gap hid the label; the curl width is capped (`3.2 + 0.2 * l`) |
| The falling label halves looked fake and popped | Removed; the halves roll around the sides |
| The tear read as a glitch | White fibres along the hinges, a dark torn edge, shadows on the label beyond the lip and in the gap |

## Timeline and layout

| Problem | Fix |
|---|---|
| Only product A in the first 2 s | Pull out to both products by 1.6 s |
| Tags slid off the left edge during camera moves | Big moves happen in the pauses between sentences, after the tags clear; close-ups zoom out (`pad 0.5`) and nudge (`-0.25`) so the longest tag fits |
| Tags hidden behind captions | `lift()` close-ups; captions at CSS y 606 |
| Tags in the like/comment rail | Tags on the left (`tagSide: -1`); run the sweep |
| Tags on adjacent layers overlapped | `dy` in `tagList` (±8-9 px) |
| Product B's peel overlapped its filter tags | "Kupas!" in the script plus `pauses.hold.kupas = 0.85` |
| "70 / ribu" broke across two lines in the title | ` ` (no-break space) |
| The loop cut jumped | The last title equals the first, the readout and chip reset, both labels zip shut, and the camera returns to the opening box |
| "SREEK!" in comic style read as juvenile | Lower-case italic serif stamps in the title's font |
| The judge missed the climax (it samples 1 frame/s) | A longer, darker damage, thicker rays, and "rusak!" / "dijaga!" stamps that hold for a second |

## Facts and fairness

| Problem | Fix |
|---|---|
| The cheap product had been reformulated (octocrylene moved above the 1 % line) | Research the CURRENT list with dates; note older versions; never say what a version change rules out |
| The "official" price was a global store's currency display | Local price ranges from real shops, for the same size |
| A "rice extract is only #20" reveal | Cut: older packs print "Rice Extract (30 %)" second, the brand says the formula is unchanged, and the judge called it a high brand-safety risk |
| "Pricey = more durable filters" clashed with "reapply every 2 hours" | Verdict: "the difference is filters and texture; any sunscreen sweats off, so use enough and reapply" |
| "Newer" or "more stable" claims for specific filters | Only two of four had peer-reviewed photostability data, so the film does not say it |
| The judge suggested unsourced selling points | Refuse them |

## Narration

| Problem | Fix |
|---|---|
| Choosing a voice by ear is slow | One take per candidate voice, then `judge_voices.py` (persona fit, native-ness). The example cast Aoede |
| Raw takes have long pauses | `edit_take.py` with sentence 0.27 s and comma 0.17 s |
| The take was slower than approved films | Measure chars/s; `tempo.py 1.06` brought 14.7 to 15.6 chars/s. Never above ~1.1x: the original author found 1.15x too fast on a phone |
| The transcriber heard "kena" as "karena" | Harmless; captions come from the script |

## Sound

| Problem | Fix |
|---|---|
| No paper sounds in the kit | `rip` (dense fibre crackle) and `peel` (slower, stickier) in `scripts/mix.py` |
| The bed read as "sterile silence" on phones | Raise pad and groove, add `arp`; the `bright` chord set fits the persona |

## Tools and shells

| Problem | Fix |
|---|---|
| zsh: `echo ===` fails; `for t in $list` does not split | Quote separators; run loops with `bash -c '...'` |
| Hardcoded personal cloud project | `VERTEX_PROJECT` or `gcloud config set project` |
| No agy on a friend's machine | `JUDGE_MODEL=<gemini model>` uses Gemini on Vertex for judging and critique |

## Making it shareable (a review before release)

A second reader went through the skill as a newcomer would. What it found, and the fix:

| Problem | Fix |
|---|---|
| Renaming the products left the timeline's `azarine`/`rival` fields in place: the new tubes never ripped, with no error | The timeline takes the ids from `model.mjs` (`const [ONE, TWO] = Object.keys(TUBES)`); `node scripts/preflight.mjs` checks that every key carries every product |
| A tag name that matched no layer never showed, silently | Preflight checks every `tags` name against `tagList`, and every `tagList` name against the layers |
| The example's own layers broke its order rule (propanediol 7 % under EHMC 7.5 %) | EHMC 7 %, propanediol 7.5 %; summed layers carry `group: true`; preflight checks order, caps and sums |
| Tag notes "anti-flek" / "anti-gosong" read as a product claim | "UVA (flek)" / "UVB (gosong)": which rays a filter takes |
| A partial render (`--from`/`--to`) overwrote `film/video.mp4`, and `mux.sh` shipped it under the full sound | Partial renders go to `film/video-part.mp4`; `mux.sh` refuses a video shorter than the audio |
| A crash left headless Chrome running | `record.mjs` kills Chrome however it exits |
| Node 20 has no built-in WebSocket, so the recorder failed late | Node 22+ everywhere; `doctor.py` tests `typeof WebSocket` |
| numpy installed with `pip --user` was invisible to `python3 -I` | `doctor.py` tests numpy under `-I`; the setup guide says `brew install numpy` or a virtual env |
| A Chrome exit code hid a screenshot that was written, and its errors were thrown away | `still.mjs` keeps a fresh PNG, prints Chrome's last error, and warns about unknown query keys |
| English films were transcribed as Indonesian | `"languageCode"` in `voice/script.json` (default `id-ID`) |
| Pace by feel | `scripts/pace.py` prints chars/s against the approved range |
| The avobenzone beat was copied onto products without a stabiliser | The rays/damage beat needs the stabiliser on the product's own list, a source for both halves, and an ending on the recovery |
| No browser, or a friend with the real packs | Step 0 pins the exact variants and asks for pack photos; research falls back to WebSearch/WebFetch |
