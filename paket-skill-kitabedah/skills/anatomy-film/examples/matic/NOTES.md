# Motor matic: "Kok motor matic nggak pernah oper gigi?"

The fourth anatomy film (Oct 2026, about 43 s) and the second for kitabedah.id. Since v4 it is told in plain
words for viewers with no engineering background (the user found v3 hard to follow), in three shots drawn in one
SVG, each through its own camera:
1. a split screen (since v6): a card on top shows a motor bebek's gear pedal (camera PB, side on, its own small
   SVG in `.mt-inset`), the rider's sneaker clicking it down twice, "cetek, cetek", GIGI 2 / GIGI 3, over a
   bebek engine that screams up to each shift; below it the BeAT stands parked (main camera, `splitBox`);
2. the whole matic (camera PS, three-quarter front like the brochure photo): on "Motor matic?" the card slides
   away and the camera moves in on a Honda BeAT shape without badges, a struck-out ghost pedal where the
   bebek's would be, it pulls away ("ngeeeng", speed streaks); "Kita bedah" pushes into the CVT cover and cuts
   inside;
3. the cutaway (camera P, the original figure): two pulleys and a belt; yellow rings trace the belt's circles
   (front small, rear big: "≈ GIGI 1"); the rollers fly out; a side-view card shows why the slanted halves push
   the belt up; it cannot stretch, so it sinks behind and the spring gives way (front big, rear small:
   "≈ GIGI 4", 0,82 : 1); "Makanya" cuts back outside to the BeAT riding off while the revs hold and the speed
   climbs; "Beda sama..." brings back the split screen with the BeAT parked again, so the last frame matches
   the first and the loop restarts there.
The CVT itself: the case with its cover off, a quarter of each pulley cut away (60° round to the front), the
rollers between their ramps and the ramp plate in front, the clutch shoes inside the bell behind. Curiosity
first, no selling (the account is not selling yet).

- `model.mjs`: engine, centrifugal clutch, variator and scooter in one simulation (0.5 ms steps).
  - Published (AHM owner's manual 00X3H-K1A-N000, brochure): V-Matic 2.52:1 to 0.82:1, final 10.625, idle
    1,700 rpm, 6.6 kW at 7,500 rpm, 9.3 N·m at 5,500 rpm, 90/90-14 rear tyre, 89 kg.
  - Media/workshops: six rollers of 15 g (BeAT eSP), belt 18.5 mm wide and about 795 mm long.
  - Modelled (no published figure, never stated as a claim): the clutch's bite (2,400 rpm at 2.52:1), the
    variator's shift line (full throttle holds about 6,400 to 6,900 rpm while the belt climbs), the pulley radii
    (25 to 49.3 mm in front, 63 to 40.4 mm behind, from the belt's fixed length), rider 65 kg, CdA 0.5.
  - Calibration against Otomotifnet's Racelogic test of the 2016 BeAT eSP: model 0-60 km/h 6.0 s (test 6.5 s),
    0-80 12.4 s (12.2 s), top 92 km/h (Honda's claim 94, test 96.8).
- `parts.mjs`: frames (s along the axis, angle from the rear toward the top), sections of every turned part in
  the cut planes, the belt's path and shading (`beltShapes`, split by 3D region into the part outside the cut
  quarters and the part inside them), the spring and the tread.
- `build.mjs`: per pulley, in this order: what a hollow part shows behind the cut planes; the kept three
  quarters of each part as shaded bands (`kept()`, with limb angles solved exactly so crease arcs meet them);
  the cut faces (hatched); then what sits inside the cut quarter, which is in front of both planes. Rollers,
  shoes and the spring are kept whole (the mechanism); faces, bell, plate and sleeves are cut. A shoe straddles
  each cut plane so the lining's gap to the drum shows at the section.
- `live.js`: the model moves the moving faces, the rollers (radially), the belt (rebuilt per frame), the spring,
  the shoes; spinning parts get slowed spin marks instead of literal rotation (real speeds alias at 30 fps);
  red arrows show the rollers' outward pull (10 mm per 100 N); ghost outlines show the three hidden rollers.
- `exterior.mjs`: the BeAT's body (`panel()`: pillowed extrusions of side outlines with true face normals, so
  sheared frames work; the front cover is two halves angled 15° back from a centre ridge and sheared up toward
  the sides, giving the V nose, the pointed lower tip and the swept V headlight), black Y-spoke wheels, the
  struck-out ghost pedal, speed streaks; and the bebek scene (engine, magneto cover, footpeg, a seesaw pedal and
  a sneaker in 8 poses). `useCamera()` switches the projection per shot; build.mjs redraws the rear wheel,
  engine, case, air box and shock through PS for the scooter shot and renames their live hooks.
- `film/timeline.mjs` (v3 and earlier, see `archive/v3/`): the hook pulls away from a green light in real time; "Lampu merah" cuts back to idle;
  the shoes fly out in slow motion; from "di sini" the belt's climb is spread evenly over the explanation in
  slow motion, so it is still climbing when the revs "hold". The chip says GERAK LAMBAT whenever the film is
  slower than life. The readout shows rpm (spark with 1.700 and "nahan" guides), km/h, and the live ratio
  while "persis naik gigi" is said. The ±25 KG stamp is the model's outward pull at that moment.
- Sound: `mix.py` "engine" (skill script) synthesizes the scooter from the timeline's revs curve: exhaust barks
  per firing, a harmonic body, intake breath, final-drive whine.

Versions (agy critiques in `film/critique-matic-v*.json`):
- v0: MANGKOK tag under the like/comment rail, only 3 of the 6 rollers visible, engine sound synthetic.
- v1: bell tag moved left, ghost outlines for the hidden rollers, engine resynthesized (exhaust barks per
  firing). agy 8/10; it flagged MANGKOK and PER CVT TERTEKAN clipped at the left edge, a static idle stretch and
  a drawn-out "Di siniii".
- v2: both tags re-anchored so they fit (measured with `record.mjs --stills ... --eval`, which now prints the
  value); NGEEENG stamp at x 40 %; during "mesin muter 1.700 rpm" the camera pushes in on the turning drive,
  then pans to the still rear on "tapi motornya diem"; "sini" shortened from 0.91 to 0.60 s with the skill's
  `squeeze.py` (the original take's files are in `voice/backup-v1/`). Cover: `out/cover.png`, the whole case
  at 2.6 s with captions hidden and the NGEEENG stamp held at 76 %/36 %. agy: 8/10, hook 7, pace "just right",
  "350K-750K"; it found PULI DEPAN clipped at 0:26 and wanted the ratio to stand out.
- v3 (the cut to post): a sweep of every tag and stamp over the whole film (`record.mjs --stills 0 --eval` with a
  loop over `__film.seek(t)`) also found BELT clipped; the camera now holds the front pulley until "panjang"
  and PULI DEPAN points at the pulley's cut face at the top; the clock turns into a yellow badge ("1,13 : 1")
  while the ratio is spoken. Still asked for by agy and left to the user: a scooter silhouette and a
  crossed-out gear pedal in the first 2 s, "ngelawan per CVT" in the voice (needs a new take).

- v4: new plain-words script and take (Gemini TTS, agy picked take 0 of 3; 43.2 s at 1.0x), the three shots
  above. The user compared the first scooter with a BeAT photo ("not really looking like a beat"): it became the
  BeAT shape (V headlight and ridge, pointed lower front over a short blue fender, black handlebar cover with
  long-stalk mirrors, black centre cover between thin blue side panels with a black wing, stepped seat, black
  Y-spoke wheels, black rear hanger) and got its own three-quarter front camera. agy 7/10, hook 7: wanted a
  BeAT in the first 2 s (the user chose the bebek opening), motion in the scooter shot and at the end, punch on
  "≈ GIGI 4"; it called the narrator's hook brighter than the rest (one take, not stitched).
- v5: speed streaks and turning wheels when the BeAT pulls away and when it rides off on "Makanya"; the ending
  replays the pull-away from 1.9 s so the revs hold on "nahan" while the speed climbs; punch, flash, riser and
  impact on "≈ GIGI 4"; the top ratio reaches 0,82; louder music bed. Cover: the whole BeAT at 4.75 s with the
  struck-out pedal, readout and captions hidden, view widened 1.2x. agy 6/10, hook 5 (its estimate
  40K-120K): it still wanted both bikes on screen from frame 0, misread "molor" in a title as "motor", and
  wanted bigger text on the side-view card.
- v6: the split-screen hook (bebek pedal card over the parked BeAT; the card slides away on "Motor matic?"
  and returns on "Beda sama...", where the streaks fade and the wheels park so the loop is seamless); the
  molor title became "Panjang belt tetap: di belakang *turun*". agy on the first v6 render: 7/10, hook 7,
  narrator uniform, pace "slightly slow" (the user's 1.0x stands), its estimate 100K-300K; it said the BeAT
  looked passive until the struck-out pedal at 0:04 and the card's labels were still too small. So, before
  delivery: the struck-out pedal shows from frame 0 and pops (scale 1.3) on "pedal" with the snap; while the
  split is up the caption sits under the title (`capTop`, it moves as the caption text changes), so neither
  bike is covered; the card is 372 px wide with a shorter title ("Puli depan, tampak samping", 15 px) and
  26-unit labels with a paper-coloured outline (about 27 px on screen, like the captions). agy on that render
  (`film/critique-matic-v6.json`; the first v6 run is `-v6a`): 7/10, hook 7, narrator uniform, pace "just
  right", its estimate 250K-600K. Last change after it: over the whole BeAT (3.1 to 8.2 s) the caption sits at
  650 so the struck-out pedal is never under it. Still asked for and left to the user: a bebek's stepped revs
  against the matic's held note at 0:36, more mechanical sounds (roller rattle, belt, spring), a left-right
  split with a "TANPA PEDAL" badge (judged worse for a vertical frame), captions 80-100 px higher (they are
  inside the safe zone already).

Avoid on screen (research, Oct 2026): any clutch-engagement or shift rpm as a claim; roller sizes like 16x13;
"nggak punya gigi" (the final gears are fixed); NMAX numbers.

Rebuild: `node film/timeline.mjs && node build.mjs`, then the skill's `record.mjs`, `mix.py` and `mux.sh`
with `--project` pointing here.
