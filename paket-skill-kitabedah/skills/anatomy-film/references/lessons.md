# Lessons from the kitabedah films (October 2026)

The original author's critique lessons from the kitabedah.id films; in the detail files "the user" and "the
founder" mean that author, not the person you are working for, and `ProjectIG/...` paths, `opus_review.py`,
`render-lock.sh` and the server they name are not in this pack. The gates ship as `scripts/tempo_gate.py`,
`scripts/motion_profile.py` and `scripts/compare.py`. This file holds the rules that carry to the next film; the
film-by-film tables are in the detail files at the end; where a dated entry there conflicts with a rule here
(tempo, camera cuts, end cards), this file wins.

## Hook, story order, and the loop

- **Frame 0 is the subject, in colour, close, and already moving.** A sterile white CAD drawing, a "FIG 1 /
  ANATOMI" kicker, numbered titles, a closed exterior with tiny lamps, a whole pot with a small subject at its
  edge, and a dark rhetorical intro all scored badly. Open on the hero part itself (a third of the frame), red-
  accent headline, event landing on its spoken word — the MCB trips on "jeglek!" at 2.6 s. A contrast hook shows
  both sides from frame 0, beside each other or in a split-screen inset that slides away as the narration turns
  to the subject and returns on the loop line.
- **Plain words before engineering.** The CVT film lost lay viewers, its author included, by leading with clutch,
  rpm and "roller". The order that worked: a contrast they know, what is inside, the one idea in plain terms
  ("size is the gear"), what changes it, why, the consequence, what they hear. Drop side plots, explain each term
  in the same breath by what it does, keep jargon in the title if anywhere, colour the parts.
- **Every spoken mechanism gets its own picture**, checked line by line against the frames, and every part the
  script names exists in the figure; half a story left undrawn was the commonest refinement fault. A mechanism
  with no moving parts (encryption, thermal stress) gets a card or magnified slice over the part it happens in —
  on the film's own surface, not a slide panel — stages revealed on the words.
- **Numbers are sourced or said in words.** Research repeatedly rewrote the mechanism and the lines: a dispenser
  with no probe, PTFE that softens and sinters rather than melts, a glass "nggak gampang retak", not crack-proof.
  Readouts invented from the model's own parameters ("+17 cm") were flagged as fake; where no rate or time
  exists, show direction only. Use the unit viewers read on listings (kg/cm², not bar), hedge disputed advice,
  label compressed or exaggerated time ("dipercepat", "GERAK LAMBAT", "gerak lambat · dilebihkan"), and draw
  magnified samples at true scale so the scale bar and title stay honest.
- **The loop is grammatical and visual.** The last line runs on into the first ("…tiap kali…" into the opening),
  the film ends about 0.3 s after the punchline, and the last keys equal the first — same camera box, props
  parked, damage gone, a swapped level never below zero. No logo end card and no spoken comment CTA; both kill
  the loop. Put the CTA in the post caption, an on-screen question tag on the part itself if wanted, and brand
  the product (the lockup printed on the lid, pan wall or shell), never a badge. Never return to a broken state
  that must reset for the loop; run the practical tip as its own model state, then cut to the opening frame.
- **"Kok bisa? Kita bedah" is house style.** Critiques call it filler every time; it stays, but it is not dead
  air: pull out fast, dive into the crack or lift the wedge out on "bedah", keep the gap after "bisa" short, and
  jump to the start state on a flash — a rewind (temperature counting backwards) reads as the timer the voice
  denies and creates friction.

## Pacing and camera

- **Narration stays continuous at 1.0x.** The founder's ruling on 16 Oct 2026, after a refinement pass answered
  "too fast" with inserted silences (37–45% silence, pauses to 2.9 s): "too much delay … it should be
  continous", and there is no length limit — "if the video will make the lenght longer so be it". Sentence
  pauses about 0.27 s, commas 0.17 s, one climax hold at most 0.5 s; the viral matic film has 13% silence and no
  pause over 0.46 s. Earlier tempo-ups (1.1x, 1.15x) and longer pause sets in the detail files are superseded.
  Gate with `scripts/tempo_gate.py`. "Too fast" was always the camera and an unnamed burst reveal, not the voice.
- **Stage the reveal.** The overnight films opened the shell, dived the camera and named nothing in 0.6–3.2 s.
  First the shell lifts and hovers, then the inner layer comes apart; each part gets a name tag held about
  1.5–2 s, one at a time in reading order, long enough to read twice, with a slow glide between them. Stagger
  explode delays and key the opening on the words ("satu lapis" … "tapi tiga").
- **Blurry glides, not hard cuts and not snap zooms.** The founder: "i like blurry glides better … always do
  blurry glides". The camera drifts inside every shot and glides between shots with motion blur; parts keep
  moving. Locked cameras, pre-rendered stills and cut-per-shot read as stiff (klakson, kopling). A zoom over
  about x3 was briefly cut on a spoken word (pompa-sumur, 17 Oct) and superseded the same afternoon. Interpolate
  zoom in log space — a linear viewBox tween crawls then lunges; a very large scale jump may use a true 0.24 s
  whip. The rare hard cut lands on a frame boundary (`F = t => Math.round(t * 30) / 30`, keys at `F(t) - 0.001`
  and `F(t)` with a step ease) so no frame's sub-frames blend two shots.
- **Hold on the mechanism through the hit**; pull out only after it lands, and keep the camera there through the
  twist line, punching in on its key word. Move the camera with the words ("mesin muter" in on the turning
  drive, "motornya diem" across to the still rear). A slow push-in over a hold reads as a freeze at 1 fps
  sampling, so give every hold an event: a hard push, a move to the part being named, a flicker, a crackle.
- **Motion is measured, not felt.** `scripts/motion_profile.py` per second finds the hot spots; the Corkcicle
  film is the calm benchmark (a rushed cut ran 6.6x its median frame-to-frame motion, the fixed one 1.8x). A
  shake must stay under the 15 Hz Nyquist limit of 30 fps — 16–21 Hz aliased into invisible jitter; 7.5/9.2 Hz
  with punch-in 0.15, shake 0.04 and a flash worked. Real rotation aliases too (7,000 rpm is 3.9 turns a frame):
  keep the part still and turn short spin marks at turns/100 to /200, longer and darker with speed.

## Phone-size legibility and TikTok safe zones

- Title at 90 px, readout row at 172, captions as dark pills at 592 over the stage bottom, chips inset from the
  right edge, labels at least 13 px, units keep their case (`[data-clock]{text-transform:none}` — uppercase
  turned "ms" into "MS"). The button rail is roughly x > 470, y 480–860 of 540x960; nothing named, tagged or
  stamped sits under it or under the caption pill. Frame wide shots with the subject, floor contact and glass
  above the pill (`lift(box, …)`, a closer lower box), and move the caption for a shot (`capTop` keys that snap
  as the caption text changes) rather than reframing the subject into the title's fade.
- **Sweep, don't eyeball.** Measure every visible tag's pill, not its anchor — the kit hides a tag whose anchor
  leaves the stage, but a pill can still run off the left edge or into the rail. Sweep every 0.1 s
  (`record.mjs --stills T --eval "<js>"`, one eval looping `__film.seek`); `sweep-tags.js` flags tags and stamps
  on a caption. A stamp never covers the part or the proof row it announces; give stamps `x`, `y` and `dur`, and
  fade the readout row with `hud` keys when it makes no sense over another shot.
- **The hero reads at phone size or it is redrawn:** thick enough (a 2.6-unit bimetal strip was a grey line; 3.6,
  gold brass against steel-blue invar, read), each layer its own colour, phenomena routed beside the detail they
  would hide, a named moving part travelling where nothing covers it, small parts in macro (a 2.8 mm nail 1.6x
  on the road, true size in the micro view), hidden counts ghosted in on the number word ("enam roller").
  Colour readouts by what the device does, not the rating alone; light theme with colour accents over a
  near-black body that reads as mush; exempt signal colours from the focus tint.
- **Dark scenes keep their text.** `dark` keys also set `--dark` and `--ink` so title, value, spark and meta mix
  toward white; lights-out is for the story's own blackout, never a hit effect (a dark dip washed the frame
  grey — the hit is flash, shake and stamp), and never to make a lamp glow (frame the lamp tight instead). A
  thing that stays lit in the blackout (a meter's LCD) is a second SVG above the overlay, its view box copied
  each frame. The top fade is an eased smootherstep over 340 px, solid only to 44%, under the tint layers so
  the band takes the scene's colour; check it at full size on the darkest and lightest moments.

## Drawing: likeness, occlusion, assembly

- **Measure the product, don't remember it.** Screenshot impressions of shape were wrong twice; the maker's
  transparent PNGs measured row by row (canvas alpha; Shopify lists them at `/products/<handle>.js`) were right.
  Copy the signature shapes from the photo's angle — a BeAT's V headlight and stepped seat, an iron's chrome
  cover and handle loop, the refill pouch homes actually buy rather than the assumed bottle — with no badges.
  Check every text decal at 10x: in the reveal kit +x is the viewer's left at yaw 0, and a wordmark came out
  mirrored.
- **Check assembly and contact numerically.** A handle tab over a lid would have stopped the lid going on; a pan
  floated 2.7 mm above its fingers; a plate posed by eye rested on nothing; a pin passed 0.2 mm through a closed
  blade because drawing and timeline used different formulas for one threshold. Solve resting heights and poses,
  use one formula for every threshold, and give moving tools poses as data with a clearance check along the
  whole path.
- **Draw order is the occlusion model.** An open vessel's body first, then its contents clipped to the mouth, so
  the near wall hides what is behind it; every strip of an inner surface whose face looks at the camera; cut
  faces after any clipped surface that can project over them; annotations in a group that paints after the
  layers, arrowheads as triangles. For a cut quarter, draw angle ranges, not screen-space clips: `kept()` bands
  over the quarters you keep, hatched cut faces, the mechanism whole and last; split a belt or tyre by 3D region
  so the rim paints between its halves and an inside bead never paints over the rim. Thin pipes on an axis are
  `convex()` bands, not a clipped solid; bones sit in the mid-plane, only skin follows the surface; a relay's
  near wall gets a cutaway notch so its contacts show.
- **Kit traps that cost a cut each:** the kit's `vector-effect: non-scaling-stroke` outranks a one-class rule, so
  a scratch line or badge needs a two-class `vector-effect: none` override; `ringBand` fills its convex hull
  unless passed `hole` with `fill-rule: evenodd`; hull-filled lathes and prisms need a material base fill or
  they leave white slivers; a lathe seen almost down its axis leaves a fill sector — stay a few degrees off axis,
  `.iso-fill` in the material's shade; `k.extrude(ring, z, height)` takes a height, not a top z. Banded tones
  stair-step on spun or round parts: gradient, continuous satin shading, or a mesh renderer with merged
  same-colour quads. Texture is level-of-detail faded by zoom with density faded at its edges; thin parts become
  silhouette bands in wide shots rather than vanishing. Steam is puffs, oil a gradient with glints and crumbs, a
  puffing disc curls and shades facet by facet — flat versions read as 2D graphics.

## Narration, transcription, and sound

- **One TTS call for the whole script, one narrator style** — per-line stitching changes pitch and mic distance.
  Model choice matters: Gemini 2.5 TTS repeated and invented lines, the 3.x models read verbatim; always read
  the current docs. Cutting a phrase out of a take to move the hook forward is audible (energy and pitch jump);
  record a new take of the shorter line. A single drawled word is fixed with `squeeze.py` (speed the tail,
  12 ms crossfade, move everything after up). Compare takes by speech rate (chars per spoken second), not length.
- **The transcriber drops sound-words** ("pssst", "tit, tit, tit", "blub", "srrrt") and then the editor cuts
  their pauses and the timeline cannot find them. Declare them: `pauses.sound` in `script.json`, `pauses.soundMin`
  0.1 for quick bursts, or measure the bursts in the waveform and write the words into `voice/words.json` by
  hand. Keep the transcription vocabulary short — one entry ("nempel") made it hear "punya" as "nempel". Beat
  boundaries count on from the last matched word, and the take plays as one file so a cut point is never heard.
  `edit_take.py` takes a pause's punctuation from the last word that *started* before it, aligned to the script's
  caption (fixed 16 Oct; before that most pauses collapsed to the 0.10 s inner gap); `--dry` prints every
  planned pause, `hold` keys open a gap for a sound, and a per-word `"after"` override kills dead air. Click
  removal skips anything a transcribed word overlaps — a 10 ms blip at the start of "klik" was the "k".
- **A phone barely plays under 300 Hz, so measure there.** A climax gulp louder than the voice still read as thin
  because 96% of it sat under 300 Hz; a music bed 88% under 250 Hz read as no music. Split the voice out, measure
  each hit against the voice above 300 Hz in its 0.25 s window, and aim for −8 to +3 dB. Saturate the ring so
  harmonics land at 250–700 Hz with a smaller sub, soft-clipped. The bed needs a bright layer (0.15) putting it
  8–11 dB under the voice where a phone plays, from the first word. A mono downmix of identical stereo channels
  reads +3 dB hot; measure peaks per channel.
- **A hit gets its own silence.** A sound that coincides with narration does not register — for the viewer or the
  critic. Open a gap after the word ("korsleting" then crack, zap and sub drop), drop the bed under the setup
  line, and build the climax as macro hold, stamp, punch-in, shake, flash and a synthesized snap with a low
  thunk, crunch layer and inharmonic ring. `mix.py` kinds earned their place film by film: "engine" (exhaust
  barks per firing at rpm/120 Hz, harmonic body, intake breath, final-drive whine), `crunch` (broadband crack,
  woody knock, 62 Hz thump, 80 micro-fractures thinning over 0.3 s), `glasscrack` (dull alone, right layered at
  0.45 under crunch, clink and impact). A/B sound effects in short files before a render.
- **Sync is fitted, not hoped for.** Search the model's rate until its event lands on the spoken word (the bubble
  on "blub"), shown on the chip; keep the sim a full row below a threshold until the hit, since `at()`
  interpolates between rows. In slow motion everything ages on the model's clock, stored per timeline row. An
  off-screen subject's clock keeps running during a cutaway, so the cut back lands on the state the words claim.

## Judging a cut: measure before believing

- **agy samples about 1 frame a second.** It misses sub-second effects, a shake, micro shakes, a visible scratch
  and any sound buried under a word, and it repeats a request until it can see or hear it at that sampling. A
  0.6 s reveal is one or two frames to it, so whole-film critiques called rushed films "just right" while the
  founder called them "waaay too fast". Verify with stills, 4x zooms and 10 fps strips; judge pacing with a
  timing-only pass against the Corkcicle film, as a diagnostic, not a bar — its "seconds needed" grew with
  whatever it was shown and it described things the film did not show.
- **Single scores are noise.** The same film scored 8 then 6, the same sound file 8 and 3, and view estimates are
  estimates, not promises. Pick between cuts with `scripts/compare.py`: both files in one call, a forced choice
  plus scores per part, run in both orders at once. Both orders naming the same remaining issue makes it worth
  fixing. Score a cut *without* `--before`: that flag re-asks whether each earlier top change landed, so a note
  declined on purpose returns as unmet every time and drags the score down.
- **Measure the complaint.** A chip misread as "NEPET" and "molor" read as "motor" were downsampling artefacts —
  reword the title rather than argue ("Panjang belt tetap") — while a buried zap really was below plain
  narration in RMS. Requests declined on purpose, repeatedly: live-action footage (out of scope for SVG; offer to
  splice the author's own 2-second phone clip), badges, a health-scare warning the sources do not support,
  captions higher when they already sit in the safe zone, and trimming continuous speech.
- **Checks must not pass empty:** the line check fails when no line matches — pass `--select` with the figure's
  own line classes and read "of N ends on M lines", not only the 0. Screw slots are closed outlines in the
  head's face plane; an LED leg gets a solder dot at the board.

## Rendering and disk

- 3D-kit blur renders wrote 1.5–2 GB of JPEG sub-frames per cut. The pipe renderer decodes sub-frames to raw RGB
  in memory, sums them into one frame buffer and streams each mean into x264 (CRF 15, slow): only the mp4 is
  written, about 1 MB per second, SSIM 0.996 against the JPEG path, stopping under a free-space floor. Below the
  floor, hold the render, keep doing stills and the mix, and resume on `df` evidence checked before each render.
- agy stores a copy of every attached video (40–90 MB per call): attach a cached 540-wide copy of anything over
  8 MB, about 11x smaller.
- Write every camera key with every camera channel and give each object channel its own hold keys, or omitted
  channels interpolate across the shot with a whip ease. Labels and captions are read at the frame's start time
  (`Math.floor(t * 30) / 30`) or digits ghost between motion-blur sub-frames. Park an off-scene object 2 m
  straight down — sideways it reappears at the top of an orbit — and park things that drop into view low and slow,
  counted in the sub-frame planner, or they leave onion-skin trails. A second copy of a part drawn for another
  shot needs its live hooks renamed.

## Detail Files

Open each with `muse.read` when its films match the work:

- `~/workspace/custom-skills/paket-skill-kitabedah/lessons-films-magic-com-to-cvt.md` — films 1–4 (magic com, MCB,
  panci presto, CVT): full problem/fix tables and per-cut history, for a small-mechanism cutaway, bimetal or
  contact, pressure vessel, or turning assemblies in rotating housings.
- `~/workspace/custom-skills/paket-skill-kitabedah/lessons-films-token-to-ban.md` — films 5–8 (token listrik,
  galon, teflon, ban tubeless), for an information mechanism shown as a card, clear bodies and bubbles in slow
  motion, open vessels and micro samples, or a deforming round part drawn with a mesh.
- `~/workspace/custom-skills/paket-skill-kitabedah/lessons-films-corkcicle-to-gelas.md` — Corkcicle affiliate
  film and films 9–11 (kerupuk, setrika, gelas), for the 3D reveal kit, measuring a product from its maker's
  PNGs, a close falling-subject hook, a thermostat contact, thermal stress in a slice, and the compare.py
  evidence behind the judging rules above.
- `~/workspace/custom-skills/paket-skill-kitabedah/lessons-refinement-sabun-pompa-mesin-cuci.md` — the 16 Oct
  2026 refinement pass, sabun, pompa-sumur-dalam, mesin cuci, klakson/kopling, before judging pacing or a reveal,
  and for ground texture at depth, a climax hit seen closing a gap, and the disk/render-pipe numbers.
