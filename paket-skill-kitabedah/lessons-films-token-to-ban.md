# Lessons detail: Films 5–8: token listrik, galon dispenser, wajan teflon, ban tubeless

Detail for `skills/anatomy-film/references/lessons.md`, which holds the current cross-film rules. These are the original author's film-by-film critique tables (kitabedah.id, October 2026); "the user" and "the founder" mean that author, not the person you are working for, and `ProjectIG/...` paths, `opus_review.py`, `render-lock.sh` and the server named here are not in this pack. Where a dated entry conflicts with the main lessons file — narration tempo and pauses, camera cuts versus blurry glides, end cards — the main file wins; the entry below is kept for the film-specific fix, not as a standing rule.

## Lessons from the fifth film (token listrik, Oct 2026)

A PLN prepaid keypad meter: the mechanism is mostly information (an encrypted token), so the film pairs a real
cutaway (shunt, microcontroller, relay) with a card for the part no drawing can show.

| Problem | Fix |
|---|---|
| Encryption has no moving parts | A card over the top of the band ("Di dalam otak meteran"): the 20 digits, a padlock and the meter's key, contents shown as ??? until it opens, junk when the wrong key or a typo "opens" it, the meter's 50-token memory for a reuse, and a verdict row; the camera holds the chip it happens in below the card |
| The house goes dark but the meter does not | A second SVG with only the LCD and LEDs, above the kit's lights-out overlay (z-index 3), its view box copied from the main SVG each frame, faded in with the dark key |
| The transcriber dropped the spoken "tit, tit, tit" and put the first heard word at 0.25 s, cutting the hook | Measure the bursts in the waveform and write those words into `voice/words.json` by hand before the timeline |
| The card grew under the caption pills | Keep the card compact (top 232 px) and check every stage's height in stills |
| A relay's own side wall hid its contacts from a three-quarter camera | Cut a notch in the near wall, the way a cutaway drawing does |
| Screw slots and LED legs failed the line check | Slots as closed outlines in the head's face plane; a solder dot where a leg meets the board |
| A tag near the right edge sat in the like/comment rail | The sweep caught it; frame that shot a little to the right |
| The "used token" stamp sat on the card's memory row, the very row that proves it | Stamp the token digits instead (a used voucher); keep the proof row clear |
| The caption pill (top 592 px) covered the relay in the wide inside shot for two cuts; the sweep only checked frame edges | Lift the box (`lift(box, 0.13)`) so the named part sits above the pill; `sweep-tags.js` now flags tags and stamps on a caption |
| agy asked to trim 0.5 s from a 3 s question shot twice | The speech there was continuous, so no trim; a stronger push-in (0.94 -> 0.86) gives the shot motion instead |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v1 (44.1 s, 9/10, hook 9, pace "just right", "750K-2.5M") | Captions higher (already safe); trim 0:05-0:08; show current on the shunt; a bold stamp for the reused token; a bass drop at the blackout, a chime when power returns | v2: thicker current, "SUDAH DIPAKAI!" stamp, drop and chime |
| v2 (9/10, hook 9, uniform, "just right", "500K-1.5M") | Trim 0:05-0:08 again; bigger payload text; micro shakes (they exist); "kode cek" for the typo; a shared-key icon | v3: stamp on the token, 25 px payload, "kode cek nggak cocok", inside shot lifted above the captions, stronger push-in |

## Lessons from the sixth film (galon dispenser, Oct 2026)

A top-loading water dispenser with a 19 L galon upside down on it. The mechanism is a still balance (the air's
pressure holds the column up) broken in gulps, so the film is about water levels, bubbles and slow motion.

| Problem | Fix |
|---|---|
| Research changed the mechanism: the drawn model (Miyako) has no probe; the galon's open mouth sits at the tank's water line | Draw the plain case and drop the probe; keep the patents that say where the level settles in NOTES |
| Clear bodies (galon, tank, glass) seen through each other | Back fill, the water cut at the live level (a clip path rebuilt per frame), bubbles, a light front fill, then the outline |
| The climax bubble had to let go on the spoken "blub" | Fit the slow-down: search the model's rate so its own first bubble after "buka" lands on the word; show it on the chip (GERAK LAMBAT 4x); slow further after the hit (8x) so the bubble climbs and the ripple spreads through the next line |
| In slow motion the bubbles still rose at full speed | Age everything (bubbles, the stream's fall, the bubble swelling in the mouth, ripples) on the model's clock, stored per timeline row |
| The film must end on the glass it opened on | Swap the glass level while the camera is inside; raise the opening level until the swapped glass never drops below 0 |
| The transcriber dropped a quick spoken "blub, blub" (0.20 and 0.11 s) | `pauses.soundMin` 0.1 in script.json: edit_take.py counts the bursts as words, no hand edits |
| Cutting a phrase out of a take to bring the hook forward | agy heard the splice (an energy and pitch jump between clauses); record new takes of the shorter line instead |
| agy: "no BGM" | The bed was 88 % under 250 Hz and 17 dB under the voice from 600 Hz up. mix.py's `bright` layer (0.15) puts it 8-11 dB under the voice where a phone plays |
| The climax gulp "thin" for three cuts, while louder than the voice | 96 % of it was under 300 Hz, which a phone barely plays. Split the voice out of `audio-nomusic.wav` (least squares on a voice-only stretch) and measure the sound above 300 Hz: blub `bass` now saturates the ring (harmonics at 250-700 Hz) with a smaller sub, soft-clipped; a bed drop (`dropFrom`/`dropTo`) under the setup line |
| The glass and stream sat behind the caption pill in every wide shot, and the hook's seat ring too | Wide shots a little closer and lower (`lift(shrink(box, 0.92), -0.15)`), the hook box lifted 0.2 |
| The 10 m card: labels under the pill, 1.5 s on screen, no real scale, "10,3 m udara" read as a height of air | A three-storey house (3.2 m floors) to the same scale, revealed word by word with the galon's 0.5 m bar, the bar labelled "maksimal", the card ending above the pill, the camera panning the subject right of it |
| "Dead pauses" at four points, though no narration gap was over 0.32 s | agy samples one frame a second, so a slow push-in reads as a freeze. Give each hold an event: a hard push, a move to the part being named (the tap on "buka keran"), a move in to the bubbles on "gantian" |
| A 2.9 s logo end card after the loop line | agy: it kills the loop (its first change, 7/10); the user agreed and dropped it. Brand the product instead: the kitabedah lockup printed on the lid's front |
| The badge rendered as a dark blob | The kit's `vector-effect: non-scaling-stroke` kept the logo's strokes at screen width; `vector-effect: none` on the badge |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v1 (41.2 s, 7/10, hook 6, "slightly slow", "35K-80K") | Paradox late; the loop line repeats "tiap ambil air"; no BGM; thin blub; card clipped and brief; faint streaks; four dead moments | v2: new take and hook, loop line "tiap kamu pencet keran", bright bed, bass blub, the house card, bold arrows, ripples, the bubble's track, framing off the pill |
| v2 (35.6 s, 7/10, hook 7, "75K-180K") | Question still late; "Kita bedah" filler (kept: the channel's signature); four still holds; blub still thin; show the push reaching the mouth | v3: a new take with the shorter hook, an event at every hold, the music drop and a bigger gulp, arrows up the mouth, 8x after the blub, our badge on the lid, the end card (dropped in v4: end cards kill the loop) |
| v3 (34.4 s + 2.9 s card, 7/10, hook 7, "50K-150K") | The end card kills the loop; "Kita bedah"; holds; blub thin and high | v4: no end card; the gulp's audible harmonics; darker bubble outlines |
| v4 (34.4 s, 8/10, hook 8, uniform, "150K-500K") | "Kita bedah" (kept); jump-cut the natural pauses (the user's approved pace, kept); sub-bass on the blub (it has it); a more dramatic tap press; a ticking litre readout | Delivered |

## Lessons from the seventh film (wajan teflon, Oct 2026)

"Kok telur nggak nempel di teflon?": a two-burner stove with an aluminium wajan and a non-stick pan, a fried egg in
each, and two micro samples (bare and coated metal) under their own camera. The user's v1 note was about one detail
(the eggs drawn over the pans), and the 4x review then found a dozen more of the same kind.

| Problem | Fix |
|---|---|
| Both eggs and the wajan's oil were painted over the near wall and rim | Paint an open vessel's body first, then everything inside it clipped to the mouth (the rim's inner edge projected): the near wall then hides what is behind it. Far ear before the body, near ear after |
| The pan's inside was drawn for the far half only, so its red outside showed through inside at both sides | Draw every strip of an inner surface whose face looks at the camera: on a flared wall that is the far half plus about 26 deg round each side |
| Banded tones stair-stepped round the spun wajan and the coated pan | A gradient across the wajan's mouth; a continuous satin colour per strip (by its facing to the light) for the pan, each strip with a hairline of its own colour |
| The support ring's base fill painted the whole burner well white | The kit's `ringBand` fills its convex hull: pass `hole` (the inner top edge) and set `fill-rule: evenodd` |
| White slivers under the pan and in the support fingers' hooked ends | Hull-filled lathes and prisms: a material base fill in the part's own dark tone; prisms with hooked profiles filled with their visible faces and outlined on their true silhouette |
| The pan floated 2.7 mm above the fingers | Compute the resting height: the most the finger tops rise above the pan's underside, over the radii they share |
| Spatulas cut into the curved insides, the scratch spatula ran through the yolk, and two spatulas sat in one pan | Poses as data with a numeric check in the build: clearance to the inside and rim along the whole drag, over the egg wherever it is inside the white, and every point below the rim visible through the mouth (or it would be painted over the near wall). The wooden one leaves for the scratch |
| The scratch scene: a blade at floor height over the egg | The steel blade comes down into the free floor behind the slid egg (a pose search) and scrapes sideways along its own edge; its trailing corner cuts the bright line |
| The scratch line stayed a hairline in the push-in | The kit's `.iso-svg path { vector-effect: non-scaling-stroke }` outranks a one-class rule: `.tf-svg .tf-scratch { vector-effect: none }`, 0.7 mm wide, a little irregular; push in on it, then cut to the micro groove |
| An egg's side projected as a ruler-straight edge | A finer wobble in the outline, and seeds scored by their longest straight run on screen |
| The tear read as a zigzag icon and a stair-stepped strip | A crumpled lip riding up onto the blade (drawn after the spatula) and a ragged split in front of it showing the oiled pan, with white bits stuck in it; the spatula stays in the tear until the cut back, so the lip never floats |
| Honest magnification for the coated sample | Draw it at 2 um a unit (blasted Ra about 5 um, about 50 um of coating): its scale bar reads 20 um and its title magnification halves (450x); the bare sample stays at 1 um (1,300x) |
| Research rewrote three lines | "lubang" -> "lembah"; egg sticks because its proteins bond to the metal, not only by catching in the valleys; PTFE softens and fuses (sinters) at about 400 C, it never melts ("lumer" -> "melunak dan menyatu"); one scratch does not bare the metal ("kalau goresannya dalam") |
| The transcriber dropped the hook's "srrrt" | `pauses.sound: "srrrt"` in script.json |
| Brand on the product | The kitabedah lockup printed on the pan's outer wall, wrapped round the cone in 4 mm strips each mapped through its tangent plane (overlapping 0.25 mm so no seam shows), inked a step darker for the shaded wall, no tagline |
| The loop seam jumped: the end zoomed in, the start wider, the spatula elsewhere | The last keys equal the first: the same camera box, the spatula parked, the tear gone |
| agy asked for a "the flakes can be eaten" warning badge | Rejected: a health scare the sources do not support (flakes pass through inert), and no badges |

| Cut | agy's main complaint | What changed for the next cut |
|---|---|---|
| v1 (47.8 s, 8/10, hook 8, "just right", "350K-800K") | Molecule card contrast; the loop line repeated "di wajan biasa"; a bigger 400 C moment; trim the twist's pan | v2: the user's detail note and the 4x fixes above, the research script (new take), honest scales, loop line "kayak pas..." |
| v2 (45.1 s, 9/10, hook 9, uniform, "just right", "250K-600K") | A flake-danger badge (rejected); a visible scratch before the zoom (it is there, at 1 fps it can be missed); more contrast between primer and PTFE; a warning SFX; an on-screen question | Delivered |

## Lessons from the eighth film (ban tubeless)

| Problem | Fix |
|---|---|
| Round rubber drawn with the kit's tone bands looked stepped; tyres need a deforming (flat) shape every frame | A small mesh renderer (`tubeless/mesh.mjs`): a profile turned round the axle as quads, back faces culled, depth-sorted, satin-shaded in 20 levels plus a specular, neighbouring same-colour quads merged with a hairline of their colour, the silhouette from visible/hidden neighbours. The flat tyre is the same mesh with each section point deformed |
| A tyre drawn after the rim painted its bead (inside the rim) over the rim's inside, seen through the wheel | Never draw the bead segment; split the tyre into far and near halves so the rim and spokes paint between them |
| An ellipse section cut at the rim width made a mushroom tyre; the first rim profile had its flange on the wrong side | Build the section from the bead seat up: flange inner face, lip, then a cubic lower sidewall meeting the lip at about 45 deg, a half circle crown |
| A 2.8 mm nail is a speck in a whole-wheel shot | Draw it 1.6x on the road (true size in the micro view), a yellow ring and a PAKU tag while it is the subject |
| The oblique 3D cut face read as a black blob (the cavity is most of a tyre's section) | A flat section card (the token-film card layout): the tyre on its rim, liner and bead lit on cue, pressure arrows |
| Research found no leak rate or time to flat | No clock labels with times; the readout only shows direction, labelled "dipercepat" where time is compressed. Hedge advice the sources disagree on ("jangan buru-buru cabut", "biasanya masih sempat") |
| Arrows drawn in a layer under the tread were hidden by it; SVG markers lost heads behind the nail | Draw over-the-face annotations in a group that paints after the layers; draw arrowheads as triangles |

| Cut | agy | Change |
|---|---|---|
| v1 | 8/10, hook 8 | first render |
| v2 | 8/10, hook 8 | curiosity-gap headline; "terus keluar" flash cut to the flat wheel with air from nail, bead and nipples |
| v3 | delivered | squeeze arrows on "meluk rapat-rapat"; declined an OEM badge (user rejects badges) and a 3D bead zoom |
