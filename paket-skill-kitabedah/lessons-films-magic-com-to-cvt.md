# Lessons detail: Films 1–4: magic com, MCB, panci presto, motor matic CVT

Detail for `skills/anatomy-film/references/lessons.md`, which holds the current cross-film rules. These are the original author's film-by-film critique tables (kitabedah.id, October 2026); "the user" and "the founder" mean that author, not the person you are working for, and `ProjectIG/...` paths, `opus_review.py`, `render-lock.sh` and the server named here are not in this pack. Where a dated entry conflicts with the main lessons file — narration tempo and pauses, camera cuts versus blurry glides, end cards — the main file wins; the entry below is kept for the film-specific fix, not as a standing rule.

## Lessons from the first film (magic com, Oct 2026)

Six cuts, five agy critiques. agy's overall score went 5 → 5 → 7 → 7 → 7 and its view estimate from
"50K-150K" (v1) to "150K-350K" (v5). What each critique flagged and what fixed it:

| Problem (agy's words, paraphrased) | Fix that worked |
|---|---|
| First frame is a sterile white CAD drawing; "FIG 1 / ANATOMI" labels feel like a textbook | Open on the hero part in colour and in motion; drop the figure-number kicker; red accent headline ("Nasi matang *TANPA timer & TANPA chip?!*") |
| The temperature counting backwards (a rewind) creates friction, and reads as a timer while the voice says "no timer" | No rewind. A flash at "Kita bedah." jumps straight to the start state |
| Ferrite and Curie point are jargon; the sensor stays an opaque cylinder | Colour the parts (blue magnet, dark ferrite turning orange as it heats), blue field loops that flicker out at Tc, name tags, plain spoken line ("kalau kepanasan, magnet nggak bisa nempel lagi"), term only in the title |
| Climax is a polite CAD animation | Hold the macro, KLIK! stamp, punch-in 0.15, shake 0.04 at 7.5/9.2 Hz, flash, a heavier synthesized snap (thud + inharmonic ring + rattle) |
| "No camera shake" even after adding one | The first shake ran at 16-21 Hz: above the 15 Hz Nyquist limit of 30 fps, it aliased into invisible jitter. Also agy samples ~1 fps and misses any sub-second effect, so verify with frame strips |
| Captions and readouts sit in the TikTok UI danger zone; text washes out | Title at 90 px, readout row at 172, captions as dark pills at 592 over the stage bottom, chips inset from the right edge, labels ≥ 13 px |
| Narration "does not sound like one narrator": pitch and mic distance change between lines | One TTS call for the whole script with one narrator style; never stitch per-line calls |
| Single take is "slightly slow" (long gaps between sentences) | `edit_take.py` (sentence pauses 0.25 s, commas 0.16 s) then `tempo.py 1.1` → "just right" (superseded: narration now stays 1.0x, see main file) |
| Dead air between "Kok bisa?" and "Kita bedah" | Per-word pause override in `script.json` (`"after": {"bisa": 0.1}`) |
| Static outro with a comment CTA card kills the loop | End 0.3 s after the punchline; CTA only in the post caption |
| Boiling water barely audible, klik sounds like a mouse click, music bed too quiet | Raise boil and bed (pad 0.38, groove 0.32, duck 0.5); klik with a low thunk and crunch layer plus a separate snap |
| Hook still not "real" (asks for live-action every time) | Out of scope for SVG; offer to splice the user's own 2-second phone clip of the real object before the cutaway |

Other things that went wrong once:

- Gemini 2.5 TTS repeated and invented lines; the 3.x TTS models read verbatim. Always read the current docs.
- A transcription vocabulary entry ("nempel") made the transcriber hear "punya" as "nempel". Keep it short.
- The transcriber heard "Saat" as "Satu" and the beat boundary slipped; `edit_take.py` now counts on from the
  last matched word. Play the take as one file (`narration`) so a cut point can never be heard.
- Click removal must skip anything a transcribed word overlaps: a 10 ms blip at the start of "klik" was the "k".
- A mono downmix (`-ac 1`) of identical stereo channels reads +3 dB hot; measure peaks per channel.
- The dark theme's near-black body read as mush at phone size; the light theme with colour accents won.
- A "front panel" hook (closed exterior, tiny lamps) was weaker than the hot-sensor macro; small parts need
  the macro to read.

## Lessons from the second film (MCB "jeglek", Oct 2026)

The first film built on the shared kit. What the stills and frame strips caught before agy saw a cut:

| Problem | Fix |
|---|---|
| Lights-out overlay: the title and readout stayed dark ink on a dark page; half-faded, grey text sat on grey | `dark` keys now also set `--dark` and `--ink` (a fast 0.32-0.58 step of `--dark`); `film.css` mixes the title, value, spark and meta toward white by `--ink` |
| A dark "dip" at the climax washed the whole frame grey | Use lights-out for the story's own blackout (cold open until the reset), not as a hit effect; the hit is flash + shake + stamp |
| The hero (a 2.6-unit bimetal strip) read as a thin grey line; its two metals were invisible and the current dashes ran exactly along the seam between them | Make the hero thick enough for a phone (3.6), give each layer its own colour (gold brass, steel-blue invar), and route phenomena beside the detail they would hide |
| The coil's striker moved behind the fixed contact and never showed | A moving part the script names must travel where nothing covers it (longer stroke, so its tip pokes out between the contacts) |
| A name tag whose part was out of shot floated over the readout row | The kit hides a tag whose anchor projects outside the stage |
| Current dashes vanished at whole-object zoom | Film-only overrides: dash 3 px, glow 8 px |
| text-transform: uppercase turned "ms" into "MS" | Units keep their case (`[data-clock]{text-transform:none}`) |
| Readout colours by the rating alone made 4.09 A on a 4 A breaker look like an overload | Colour by what the breaker does: blue (safe), amber "MEPET" near In, red past the point where it will trip (1.13 In and up) |
| The script named a part the figure did not have ("pegas") | Read the script against the parts list before rendering; add the part (a tension spring from the arm to a moulded post) |

What agy said about each MCB cut, and what moved it (overall 6 -> 8 -> 8 -> 8; views "15K-40K" -> "250K-750K" -> "350K-750K" -> "800K-1.8M"; estimates, not promises):

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v1 (41.7 s) | 9-second dark rhetorical intro ("Pasti pernah ngalamin ini") kills 3-second retention; "no background music"; slide-deck numbered titles; trip delay and W -> A math unexplained; arc chute never shown; pace "slightly slow" | New hook: the three appliances switch on as they are named, stamps pop, the readout climbs, and it trips on the spoken "jeglek!" at 2.6 s. Titles without numbers; title "1250 W ÷ 220 V ≈ 5,7 A"; a "+m:ss menit" time-lapse clock and a "+2 MENIT" stamp; tag and slowed arc in the chute; bed from the first word with an arpeggio; pauses 0.2/0.13 s and tempo 1.15 (superseded: 1.0x, 0.27/0.17 s pauses) |
| v2 (30.6 s) | A 1-second blackout at 0:03 "looks paused"; ending does not loop in words; spoken W -> A bridge missing; korsleting SFX weak | Lights-out became a dim; the last line ends "…Justru dia lagi kerja, tiap kali…", which runs on into the first line; "totalnya 1250 watt" spoken |
| v3 (31.9 s) | The dim is still static; "dibagi 220 volt" still not spoken; the short circuit has no zap (it was there, but buried under the word "korsleting"); it misread the MEPET chip as "NEPET" (a downsampling artefact, not a typo) | `hold` pauses in `edit_take.py` open a 0.35 s gap after "korsleting" for crack + zap + sub drop; the dim flickers (always above the ink step, so text stays white) while the arc keeps crackling; the bimetal bends at a steady on-screen rate through the time-lapse; an on-screen "← PUNYAMU BERAPA A?" tag on the rating plate (comment bait without a spoken CTA) |
| v4 (33.5 s) | Wanted more synthwave, a bigger zap, the HUD further from the right edge (none of these held up when measured) | The user watched v3 on a phone and found the narration too fast: v5 is the same take at 1.0x with 0.27/0.17 s pauses (39.3 s), the zap 2-3 dB hotter and a whoosh under "tiap kali..." into the loop. No agy round: the user judged it |

- agy repeats a request until it can hear or see it at its ~1 fps sampling. A sound that coincides with
  narration does not count: give it its own silence.
- Measure before believing a complaint: the chip text and the bed level were fine; the zap really was buried
  (its RMS was below plain narration).

## Lessons from the third film (panci presto, Oct 2026)

The first product film (kitabedah.id, affiliate). What the stills, strips and line check caught:

| Problem | Fix |
|---|---|
| A lock tab from the pot handle over the lid would have stopped the lid from going on at all | Check every mechanism for assembly: anything fixed to the pot above the lid's footprint collides with a lid lowered from above. The pin is a pressure flag; the lid is held by its lugs, which the pressure presses against the pot's teeth |
| The spoken "pssst!" was dropped by the transcriber, so the editor cut its pauses and the timeline could not find it | `pauses.sound`: loud untranscribed stretches count as that word in `edit_take.py` |
| Parts above the lid (valve and pipe cut faces) vanished under the lid's outside | Draw a part's cut faces after any clipped surface that can project over them |
| A clipped lathe of a thin pipe on the axis rendered as a white vase | Draw the slivers the wedge leaves with `convex()` bands and arcs, not a clipped solid |
| The x-ray skeleton projected onto the fish's rounded flank read as a comb hanging from the back | Draw bones in the mid-plane, where they are; only the skin follows the surface |
| Steam jets as thick strokes looked like worms | Puffs: blue-grey circles that travel out, grow and fade, plus a short streak at the nozzle |
| The weight vented a second before the spoken "pssst" | `at()` interpolates between model rows: keep the sim a full row below a threshold until the hit |
| Stamps covered the part they announced; three far-apart tags ran off the frame | Stamp `x`, `y`; a `checklist` card for the product beat; tag `dy` to lift a tag out of the button rail |
| The focus tint turned the red lock pin yellow | Exempt signal colours from the focus tint |
| The edited take came out 11% faster than the approved MCB pace | Compare speech rate (chars per spoken second), lengthen pauses (0.38/0.24) before touching tempo (superseded pause set; compare speech rate still stands) |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v1 (41.0 s, 8/10, hook 7, pace "just right", "150K-450K") | Hook too clinical (wants a real bone snap); "1,00 bar" means nothing to viewers who read "1 kg/cm²" on listings; "Kita bedah" a dead 2 s; the clog-to-valve beat rushed; the lock tag in the button rail; the affiliate turn abrupt; "Makanya…" does not loop grammatically | v2: readout in kg/cm² and bigger; the wedge lifts out on "bedah"; collagen specks leave the bones in the time-lapse; the clog starts on "Kalau" with a riser, an alarm buzz and a pulsing red readout; the tag lifted clear of the rail. Wording changes (loop line, bridge into the checklist, why the bones soften) need a new take: offered to the user |

## Lessons from the fourth film (motor matic CVT, Oct 2026)

Two turning assemblies (the pulleys, the clutch) whose mechanism hides inside rotating housings, driven by a
model that runs at real engine speeds. What the stills, strips, line check and agy caught:

| Problem | Fix |
|---|---|
| Clipping each pulley's cut quarter in screen space erased kept material and left "sails" | Draw angle ranges, not clips: `kept()` bands over the three quarters you keep, hatched cut faces at the two planes, and whatever sits inside the cut quarter last (the camera is inside the wedge's half-spaces, so along any ray the in-wedge points come first). Keep the mechanism whole (rollers, shoes, spring); cut the housings, faces and sleeves |
| Crease arcs and limb lines ended short of each other (20 floating ends) | Solve the limb angles exactly (a band faces the camera where ds·ρ·cos(a−φ) > dr·aV), end the arcs on them, give 360° parts their hull outline, drop arcs under 3 px |
| The belt as one closed fill covered the fan face | Rebuild the belt per frame from its true path and split it by 3D region (`inCut`): outside the cut quarters it is drawn between the pulleys' inner and outer faces, inside them after the faces |
| Real speeds alias at 30 fps (a crank at 7,000 rpm turns 3.9 times per frame) | Spin marks: short arcs turning at turns/100 to /200, longer and darker with speed; the parts themselves stay put |
| Slowed time unlabelled | The mode chip says GERAK LAMBAT whenever the sim runs slower than life; the readout keeps the true rpm |
| The voice said "enam roller", the cut showed three | Ghost outlines of the hidden three fade in on "enam" |
| A synthetic hum read as fake (agy) | `mix.py` "engine": exhaust barks per firing (a kernel convolved with the firing train at rpm/120 Hz), a harmonic body, intake breath and a final-drive whine, all from the timeline's revs curve |
| Tags at the left ran off the frame: the kit hides a tag only when its anchor leaves the frame, not its pill | Measure every visible tag with `record.mjs --stills T --eval "<js>"` (it prints the value) and re-anchor until the pill fits; a pill on the part's own face, its arrow on the rim, reads fine |
| "Lampu merah: mesin muter 1.700 rpm, tapi motornya diem" over a near-still wide shot (agy: dead moment) | Move the camera with the words: in on the turning drive for "mesin muter", across to the still rear for "motornya diem" |
| A 0.95 s "Di siniii" read as a drag | `squeeze.py`: speed up the word's tail (atempo, 12 ms crossfade) and move everything after it up |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v0 (42.5 s, 8/10, hook 8) | MANGKOK tag under the like rail; 3 of the 6 rollers visible; the engine synthetic | v1: tag to the left, ghost rollers, engine resynthesized |
| v1 (42.5 s, 8/10, hook 6, "400K-800K") | Two tags clipped on the left; a static idle stretch; the "Di siniii" drawl; a crossed-out gear pedal and a scooter silhouette in the first 2 s (asked in v0 too: a request for real-world context, like its live-action requests) | v2: tags re-anchored, the camera moves with the red-light line, "sini" 0.3 s shorter, the NGEEENG stamp clear of the left edge |
| v2 (42.2 s, 8/10, hook 7, "350K-750K") | PULI DEPAN clipped at the left; the live ratio too small to read; the gear-pedal icon again; "ngelawan per CVT" in the voice; a stepped-vs-smooth rev sound contrast | v3: a sweep of every tag over every 0.1 s (one `--eval` that loops `__film.seek`) found BELT clipped too: the camera holds the front pulley while both tags are up; the clock becomes a yellow ratio badge while the ratio is spoken |

The user then said they did not understand v3 themselves ("more informative for people without an engineering
degree") and asked for a detailed scooter and gear pedal. v4 was a new film on the same figure:

| Problem | Fix |
|---|---|
| An engineering-first script (clutch, rpm, "puli", "roller") lost a layman, the user included | Plain-words order: a contrast they know (a bebek's foot shifting, "cetek, cetek") / what is inside (two pulleys and a belt; front turned by the engine, rear turns the wheel) / size is the gear (front small, rear big = gigi 1) / what changes the size (rollers flung out) / why (slanted halves push the belt out: a side-view card) / the consequence (the belt cannot stretch, so the rear shrinks: gigi 4) / what they hear (the revs hold). Drop side plots (the clutch) |
| One camera cannot frame a pedal close-up, a brochure-style three-quarter view and the cutaway | Shots: each drawn in the same SVG far apart, each through its own projection (same scale; `useCamera()` switches the helpers' camera); the timeline cuts between their view boxes. A second copy of a part drawn for another shot needs its live hooks renamed (`data-tread` -> `data-tread-ext`) |
| The kit's lathe left a sector of the fill showing on round covers seen almost down their axis | Keep a few degrees off the axis (azimuth 124 instead of 100 for a y-axis lathe) and paint `.iso-fill` in the material's shade |
| The user put a brochure photo next to the scooter: "not really looking like a beat" | Copy the product's signature shapes, not a generic one: for the BeAT a V headlight on a centre ridge, a pointed lower front over a short fender, a black handlebar cover with long-stalk mirrors, a black centre cover between thin side panels with a black wing, a stepped seat, black Y-spoke wheels; draw it from the photo's angle. No badges |
| Flat-fronted extrusions looked like boards | Build a V nose from two halves angled back from a ridge; shear (not rotate) them up toward the sides so the lower edge points and the headlight sweeps up. `panel()` computes true face normals, so sheared frames shade right |
| The rpm readout made no sense over another machine's shot; a stamp lingered past a cut | Kit: `hud` keys fade the readout row; stamps take `dur` |
| The ending ("motornya terus nambah kencang") over a static cutaway read as a dead moment | Cut back outside: the scooter riding off with turning wheels and speed streaks while the readout holds the revs and the speed climbs; start the replay where the revs already hold |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v4 (43.3 s, 7/10, hook 7, "300K-650K") | Wants a BeAT in the first 2 s (the bebek opening was the user's choice); static scooter shot and ending; flat "≈ GIGI 4"; ratio 0,83 not 0,82; read "molor" as "motor" (not a typo); called the hook's delivery brighter than the rest of the same take | v5: speed streaks and turning wheels on both scooter shots, the ending rides off outside, a hit on "≈ GIGI 4", the ratio reaches 0,82, a louder bed |
| v5 (43.3 s, 6/10, hook 5, "40K-120K") | Both bikes on screen from frame 0 (its third time asking); "molor" in a title again read as "motor"; the side-view card's text too small | v6: the split-screen hook below; the title says "Panjang belt tetap" instead; card text 14/19 px under a shorter title |

| Problem | Fix |
|---|---|
| A contrast hook showed only the familiar thing (the bebek's pedal) for 3 s, and agy kept asking for the subject in the first frame | Split screen: the familiar thing in a rounded card on top (a second small SVG through its own camera, `.mt-inset`, keyed by `inset`), the subject parked below in the main SVG (a view box with the subject in its lower part). The card slides away as the narration turns to the subject and comes back on the loop line; streaks fade and the wheels park there, so the last frame matches the first |
| A word agy kept misreading on screen ("molor" as "motor") | Reword the title rather than argue: "Panjang belt tetap" |
| A marked difference (the struck-out pedal) sat under the caption pill | Measure both with `--eval` (`getBoundingClientRect`) and move the caption for that shot (`capTop` keys that snap as the caption text changes, so no caption jumps on screen) rather than reframe the subject into the title's fade |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v6 (43.3 s, 7/10, hook 7, pace "just right", "250K-600K") | A bebek's stepped revs against the matic's held note at 0:36 (third time); more mechanical sounds; a left-right split with a "TANPA PEDAL" badge; captions higher (already in the safe zone) | Delivered; the sound ideas offered to the user |
