---
name: anatomy-film
description: Turn an anatomy-style isometric cutaway figure into a vertical short-form explainer video (TikTok, Instagram Reels, YouTube Shorts; 1080x1920, ~30-40 s) with one uniform AI narrator (Gemini TTS on Vertex), word-synced karaoke captions, a truth-driven animation, synthesized sound design and music, and a critique loop where a model that can watch video (the `agy` CLI, or Gemini on Vertex) judges each cut. Use it whenever someone wants an "anatomy video", a "bedah"/teardown explainer, a viral science short about how an everyday object works (especially in Indonesian), or wants to reuse the magic com video pipeline, even if they only say "make another one like the rice cooker video".
license: MIT
compatibility: Claude Code with Node 22+ (the recorder uses the built-in WebSocket), Python 3 with numpy, ffmpeg, Google Chrome, gcloud (logged in to a Google Cloud project with Vertex AI enabled) and optionally the `agy` CLI. Builds on the `anatomy` skill, installed next to this one. First run on a new machine - read references/setup.md.
---

# Anatomy film

A vertical film (most run 35-45 s; there is no length cap) of a real machine cut open, where the thing that moves *is* the explanation:
the reading races to 103 °C, the magnet's field lines flicker out, KLIK, the lever pops. Every number on
screen comes from the same pure model that moves the parts. Four films ship as examples:
`examples/mcb-jeglek/` ("Kenapa listrik jeglek kalau banyak alat nyala?", 39 s, built on the shared kit),
`examples/presto/` ("Kenapa duri bandeng presto bisa lunak?", 41 s, the first product film: a wedge that lifts
out on "Kita bedah", an x-ray fish, two runs of the model and a "cek sebelum beli" checklist; copy this one for
a product), `examples/matic/` ("Kok motor matic nggak pernah oper gigi?", 42 s: a scooter CVT with a quarter of
each pulley cut away, a model running at real engine speed shown through spin marks and labelled slow motion,
and a synthesized engine; copy this one for anything that spins) and `examples/magic-com/` (the first film,
before the kit). Read their `NOTES.md` first.

**Start every film from `references/master-timeline.md`** (16 Oct 2026): the beat sheet of the film that went viral (motor matic v3, 1.3M views), its dense narration style, continuous speech (silence at most 15 %, no pause over 0.5 s except one climax hold), a picture that follows the words, and the gates to run before delivery (`scripts/tempo_gate.py`, `scripts/motion_profile.py`).

Load the `anatomy` skill first: the figure is an anatomy figure (truth model, parts list, painter's order,
line check). This skill adds everything that turns it into a film.

## The pipeline

| Step | Tool | Output |
|---|---|---|
| 1. Pick the object and the story | you + the user | 5 ideas, the user picks one |
| 2. Truth model and research | `model.mjs`, sources | numbers the film may show |
| 3. Figure | `anatomy` skill: `parts.mjs`, `view.mjs`, `build.mjs`, `live.js`, `figure.css` | card pages, line check 0 |
| 4. Script | `voice/script.json` | beats: `tts` (spoken spelling) + `caption` (shown) |
| 5. Narration, one take | `scripts/take.py`, `judge_takes.py`, `edit_take.py`, `tempo.py` | `voice/vo-full.wav`, `voice/words.json` |
| 6. Timeline | `film/timeline.mjs` with `kit/film-timeline.mjs` | `film/timeline.json` |
| 7. Film page | `build.mjs` with `kit/film-page.mjs` + `FIGURE` hook in `live.js` | `film/film.html` |
| 8. Stills, then render | `scripts/record.mjs` | `shots/*.png`, `film/video.mp4` |
| 9. Sound | `scripts/mix.py` | `film/audio.wav`, `film/audio-nomusic.wav` |
| 10. Deliverables | `scripts/mux.sh` | `out/<name>.mp4`, `-phone.mp4`, `-nomusic.mp4` |
| 11. Critique loop | `scripts/critique.py` (agy) | `film/critique-*.json`; fix, re-render, repeat |
| 12. Cover and caption | `record.mjs --stills --eval`, `out/caption-id.txt` | cover PNG, post text + hashtags |

`S=${CLAUDE_SKILL_DIR}/scripts` (this skill's own folder; Claude Code fills in the path). New machine? Run
`python3 $S/doctor.py` and read `references/setup.md` first. Scaffold with `node $S/new.mjs DIR` (copies both kits into
`DIR/kit`), then run every script with `--project DIR`.

## 1. Choosing what to film

Offer five everyday objects, each with a hidden mechanism, a "Kok bisa?" question people already ask, and an
iconic sound for the climax (klik, jeglek, cetek, blub). Give for each: the hook line, the mechanism in one
sentence, the climax moment and a size (Figure about an hour, Hero two to four hours). Recommend one.

## 2-3. Truth and figure

Research real numbers with sources (datasheets, standards, manufacturer pages) and write `model.mjs` as a
pure simulation of time. Finish the research before the script and the label art: in the MCB film it changed
the printed rating plate (PLN's household breaker is a "CL" limiter to SPLN 108, not a curve-C IEC part), the
model's calibration (SPLN's 1.2 In and 1.5 In trip windows) and the punchline (at 5.7 A the trip enforces the
900 VA contract; it does not save the wiring, so "nyelametin kabel" became "justru dia lagi kerja"). Build the figure with the `anatomy` skill. For film work also:

- Colour only what the story is about, and keep the colours as a code: red for heat or power, green for safe
  or warm, blue for magnetism, yellow for "this part, now" (the focus tint matches the caption highlight),
  orange glow for "hotter than it should be". Give the hero part its own colour and keep it under focus.
- Thicker lines than a card (`--anatomy-weight: 1.1px`) and the light theme: the dark theme turned the cutaway
  into near-black mush on a phone.
- Draw invisible physics as phenomena: field loops that flicker and fade, a glow that tracks temperature,
  an arc in the chute. Drive them from the model (field = 1 - smooth(Tc - 0.75, Tc, T)), not from keys.
- Name tags (`MAGNET →`) for the one or two parts a layman cannot name, only while they are spoken.
- The account's badge, never the maker's: on some products, where the maker's logo would naturally sit (a lid
  front, a label plate, a printed wall), print the user's own logo (an SVG they give you, its background dropped)
  flat in that face's plane (`planeY`/`planeX` matrix), where it reads above the caption pill. Give its paths `vector-effect: none`, scoped like
  `.iso-svg .badge path` (the kit's `.iso-svg path` outranks a single class): the kit's non-scaling strokes keep
  the logo's outlines at full width and smother it into a dark blob. Real brand logos stay banned.

## 4. Script

Length follows the story: there is no maximum (the original author, 16 Oct 2026: "if the video will make the length longer so be it"). Give each step time to land on a phone, and never squeeze or cut a moment to hit a duration; most scripts run 95-130 words. The hook that scored best (agy 8/10, against 6/10 for a cold-open sound and a
slow rhetorical intro) tells the viewer's own story in under 3 s: name the culprits as they switch on and land
the iconic word on the climax ("Magic com, setrika, dispenser nyala bareng... jeglek!"), then "Kok bisa? Kita
bedah ..." Close the loop in words: end on a phrase that runs on into the first line ("Justru dia lagi kerja,
tiap kali..." -> "Magic com, setrika..."). The older shape also works: cold-open sound + "Kamu pasti kenal bunyi ini." / the question / "Kita bedah."
/ 4-5 short beats, each one visible thing / the climax sound / a punchline ("Bukan timer. Itu fisika."). Plain
words over jargon: say what the part does ("kalau kepanasan, magnet nggak bisa nempel lagi") and put the term
("Titik Curie") in the on-screen title. No spoken call to action at the end: it kills the loop; put "Mau
dibedah apa lagi? Tulis di komentar" in the post caption. `tts` is spelled the way Indonesians say it
("mejikom", "taimer", "seratus tiga derajat"); `caption` is how it is written ("magic com", "timer",
"103 °C"); map the spoken spellings in `aliases`.

## 5. Narration: one take, one narrator

The single most important rule: **record the whole script in one TTS call.** Line-by-line takes, even with
the same voice, drift in pitch, energy and mic distance and sound like different people (agy: "does not
sound like one narrator"). Then:

1. `python3 -I $S/take.py --project DIR --takes 3 --paces fast` (Gemini TTS, voice Sadachbia, one narrator style).
2. `python3 -I $S/judge_takes.py --project DIR voice/single/fast-*.wav` (agy picks; add `--reference` to judge an older cut).
3. `python3 -I $S/edit_take.py --project DIR voice/single/<best>.wav`: ends after the last caption word, cuts
   sentence pauses to 0.25 s, commas 0.16 s, silences mouth clicks, re-transcribes and slices into beats.
4. Pace, by narrator style. Calm style: `python3 -I $S/tempo.py --project DIR 1.1` (magic com: agy and the original
   author both liked 1.1x). Fired-up style ("fast and punchy ... a big hit on every 'jeglek!'"): no tempo change at
   all, pauses 0.27/0.17 s. agy rated the MCB film's 1.15x cut "just right", but the original author,
   watching on a phone, found it too fast; the 1.0x cut (39 s) was the one they took. The user's ear outranks agy's pace
   verdict, and a few extra seconds are fine. Compare takes by speech rate, not raw length: sum the word
   durations in `voice/single/*.json` and divide the characters by it (the approved MCB cut speaks 15.7
   chars/s). The presto take ran 16.5 chars/s; pauses of 0.38/0.24 s (sentence/comma) brought the whole
   film to the MCB's overall pace without a tempo change.
5. Onomatopoeia ("pssst!") is spoken as a hiss that the transcriber drops. Name it in `pauses.sound`
   ("pssst!") and edit_take.py counts every loud untranscribed stretch (`soundMin`, default 0.25 s, over -30 dB;
   0.1 for a quick spoken "blub, blub!") as that
   word, so `before`/`hold` pauses, the caption highlight and `word(id, "pssst")` in the timeline all work.
6. A drawn-out word ("Di siniii...", 0.95 s) reads as a drag: `python3 -I $S/squeeze.py --project DIR b4 sini
   --to 0.6` speeds up its tail and moves everything after it up, without a new take. Run it after tempo.py.

Check the models first: read Google's current TTS and transcription docs and use the newest models
(`TTS_MODEL`, `TRANSCRIBE_MODEL` in `vertex.py`). Keep the transcription vocabulary short; it biases words.

## 6-7. Timeline and film page

`film/timeline.mjs` imports `loadNarration` from `kit/film-timeline.mjs` (beats with word timings, `word(id, text)`
lookups) and writes keys that all hang off spoken words: `view` (viewBox boxes, `shrink` for push-ins),
`titles` (`*word*` = accent colour), `modes`, `stamps` (`dur` to end one at a cut), `tags`, `guides`, `punch`,
`shake`, `flash`, `hud` (fades the readout row), `sfx`, `bed`, plus whatever the figure reads (sim time,
engage, heat...). A film can have several shots: draw each in the same SVG far apart, each through its own
projection at the same scale, and cut between their view boxes (the matic film: a bebek's pedal, the whole
scooter in a brochure three-quarter view, the cutaway). `build.mjs` builds the page with
`filmPage()` from `kit/film-page.mjs`; `live.js` defines `FIGURE = { frame(t, K), anchor(name, t, K), series }`
(see `kit/film-kit.js`). Rules that came from critiques:

- Hook in the first second: open on the hero part already in motion (the reading racing up, the field
  flickering), the iconic sound at 0.4 s with a stamp, a flash and a shake, then pull out so the whole object
  is recognisable by 1.5 s. Never a static exterior, never a countdown or rewind (it reads as a timer).
- A contrast hook ("a motor bebek shifts with a foot, a matic does not") shows both things from frame 0: the
  familiar one in a card on top (`.mt-inset`, its own small SVG and camera, keyed by `inset`), the subject below
  with its difference already marked (the struck-out pedal, which pops when it is named); the caption moves
  into the band under the title while the split is up (`capTop`), so it covers neither; the card slides away
  when the narration turns to the subject and returns on the loop line (matic v6).
- Something moves in every second: slow push-ins instead of holds, live readouts, a spark trace.
- Camera grammar (16 Oct refinement pass; the original author found the espresso take-apart "waaay too fast", and
  their Corkcicle film is the bar):
  - **Blurry glides** (the original author, 17 Oct 2026, after watching mesin-cuci v1 with glides and v2 with hard cuts: "i like
    blurry glides better ... always do blurry glides"). Move from shot to shot with calm glides rendered with motion blur
    (the 3D kit's sub-frames, the SVG kit's even-zoom tween). Don't replace glides with hard cuts, even when a judge
    calls them "not smooth" or "blurred transition"; a hard cut is only for the rare jump a glide can't make.
  - **Continuous, never stiff** (the original author, 17 Oct 2026, on their server's klakson v9 and kopling v7, which had locked cameras,
    pre-rendered still pictures and hard cuts: "too stiffs. i want a continous animation with blurry, just like we use").
    The camera never locks: it drifts or pushes in slowly inside every shot and glides between shots; the parts keep
    moving while they are named; every move goes through the motion-blur renderer. A "hold" below means a slow drift,
    never a frozen frame. The original author's references for motion are mesin-cuci v1, corkcicle v2 and espresso (not in this pack).
  - Every shot change is a calm move or a true 0.24 s whip. A calm move takes at least 1 s, averages no more than
    about 1.25 log-zoom units a second, starts before its word and lands on it.
  - Every move ends in a hold of 1.2 s or more. A slow push-in counts as a hold.
  - Nothing moves on a payoff: the shell lifts, the part is named and the TV comes on in a still frame.
  - The kit tweens view boxes at an even zoom rate (the width in log space, the centre following), so a x20
    push-in glides instead of lunging at the end. `zoom: false` on a key restores the old linear tween.
  - A scale jump that would need 2-3 s as a glide, such as an LED close-up out to the whole room, is a whip.
  - Check the cut with `python3 -I $S/motion_profile.py <reference.mp4> out/<film>.mp4`, with a calm film you like as
    the reference (the numbers below are for the original author's Corkcicle v2).
    - The Corkcicle's median frame difference is 0.0005, with one sustained spike (its 0.24 s whip at 3.6 s).
    - Aim for a median within about 2x that (espresso v3 was 6.6x, v5 1.8x), and no spikes but intended whips and
      hits. It is a check on frantic, endless motion, not a reason to cut instead of glide (matic v3, the viral one,
      glided at 0.0017).
- Hold the macro through the climax, hit it (punch-in 0.12-0.15, shake 0.035-0.04 of the view width at
  7-9 Hz, a flash), then pull out to show the consequence. Shakes faster than 15 Hz alias at 30 fps and vanish.
- Full screen (the original author asked for it after the presto: a 540x420 box with hard edges looked small and cut
  off): the drawing fills the whole 540x960 page, fades out under the title and readout (`.film-fade`), and runs
  off the other edges like a camera shot. A `view` key is the subject's box: the kit fits it into the band
  (`band`, default 256-716 CSS px) and extends the camera to the whole frame around it, so compute boxes with
  `boxOf(points, 540 / 460)`. Anything parked "off-frame" (a lifted lid) must clear the whole tall frame.
- The top fade is smooth: an eased (smootherstep) ramp over 340 px, solid paper only to 44 % (`kit/film.css`, the
  default since 16 Oct). The old short linear ramp showed its edges (the original author on galon malam: "the gradiant is
  too 'rough' it SHOULD be smoothly fades... i can still see the edges"), worst on dark scenes. On a dark scene the
  band must take the scene's own colour, never paper white: a figure's tint or dim layer (a night tint, lights out)
  sits above the fade (the fade is z-index 1, tints z-index 2), and `--ink` turns the title and readout light while
  the scene is dark (galon malam v8 drives it from its night keys). Never paint a fixed night colour into the band:
  the scene's tint changes through the film. Check the top band at full size on the darkest and the lightest moment.
- Safe zones (CSS px of the 540x960 page): text between 84 and ~725 vertically, and nothing right of ~470
  between 480 and 860 where the like/comment rail sits. Captions as dark pills, 27 px, at most two lines,
  over the bottom of the band. Readout numbers at least 13 px; tags outside the band hide themselves.
- End right after the punchline (0.3 s tail) so the loop restarts on the cold-open sound; end on the opening
  frame's camera box so the cut back to the start is a reset, not a jump.
- Lights out (`dark` keys) is a dim, not a blackout: agy read a 1 s near-black frame as a paused video. The kit
  turns the title and readout light on it (`--ink`).
- Keep compressed and slowed time honest on screen: a time-lapse clock ("+2:21 menit") while the overload
  builds, a millisecond clock while the short circuit plays in slow motion (`lapse`, `msClock` in the MCB hook).
- Name tags hide themselves when their part is out of shot; give each tag room on its side of the part
  (`anchor()` may return `dx`, `dy` to stack them). Stamps take `x`, `y` (percent of the stage): move each off
  the part it is about, or the hit hides its own subject.
- A product beat ("cek sebelum beli") is a `checklist` { title, items, keys: [{ t, n }] }: a dark card in the
  stage's top left whose rows tick on as they are spoken, while `focus` tints each part in the drawing. Tags
  for three far-apart parts ran off the frame edges; the card does not.
- Model rows are dt apart and `at()` interpolates: a threshold (the weight lifting) starts one row early.
  Keep sim keys a full row below the threshold until the spoken hit.

Render stills of every new moment first (`node $S/record.mjs --project DIR --stills 0,0.5,...`) and read them.
`--eval "<js>"` runs after each seek and prints what it returns: measure every visible tag's box
(`getBoundingClientRect()` of `[data-tag]` with opacity 1) and keep it inside the frame and out of the
rail. The kit hides a tag only when its anchor leaves the frame, not when its pill does. Before every render,
sweep the whole film in one call: `--stills 0 --eval "$(cat $S/sweep-tags.js)"` lists every tag or stamp out
of bounds or on a caption pill at 0.1 s steps (a moving camera carries tags off the edge between the stills you
looked at). The caption sits at 592 px: frame a wide shot so the part being named sits above it (`lift(box, f)`
in the token film), not under the pill.

Rotating assemblies (pulleys, clutches, fans): give the figure a model that runs at real speed, but show
rotation with spin marks (short arcs turning at turns/100 to /200), not by turning the part: real speeds alias
at 30 fps. When the film runs the model slower than life, say so on the mode chip ("GERAK LAMBAT").

## 8-10. Render, sound, deliverables

`node $S/record.mjs --project DIR` (about 60-160 s for 35 s), `python3 -I $S/mix.py --project DIR`
(-14 LUFS, -1.5 dBTP), `sh $S/mux.sh DIR <name>-v1`. Sound kinds: klik press snap relay whoosh hum buzz boil
riser impact arc room powerdown powerup jeglek zap drop hiss (steam from a valve, `dur`) rattle (a pressure
weight chattering, `dur`, `rate`) thunk (a metal lid seating) engine (a small four-stroke from the revs:
`curve` rows `[t, rpm, throttle, km/h, level]`, exhaust barks per firing, intake, final-drive whine; build the
curve from the same sim keys that move the figure). Start the bed with the first word (`bed.from` 0,
`fadeIn` 0.05) and add `arp` (about 0.2): a pad and soft groove alone read as "no music" on a phone; the pad,
kick and arp sit under 600 Hz, so add `bright` (about 0.15, a marimba-like pluck and a shaker) and check the bed
sits 8-11 dB under the voice from 600 Hz up. No logo end card: a 2.9 s sting after the loop line stops the loop
(galon v3: agy marked it down, the original author dropped it); the brand rides on the product (the badge above). mux.sh
appends a sting only with `--outro FILE`. Phones barely play under 300 Hz: a climax sound that is mostly sub-bass
reads as "thin", so measure its level above 300 Hz against the voice (split the voice out of
`audio-nomusic.wav` by least squares). Send the `-phone.mp4` (under 30 MB) with SendUserFile.
Check sync with a frame strip around each hit: `ffmpeg -ss T -t 0.9 -i out.mp4 -vf "fps=10,scale=270:-1,tile=9x1"`.

## 11. Critique loop

Before the first render, gate the picture: `python3 -I $S/realism.py --project DIR --object "<the real model>" --still <full-size
stills> --ref <real photos>`. It lists every difference from the real object. Given stills of your own best films as the house
standard (`--bar`, or a folder in `QUALITY_BAR`), it also compares your stills with them in both orders; without
them it passes only at recognisable and craft 8 or more. critique.py below never judges whether the object is right:
on 17 Oct 2026 it passed a scooter without a front fork.


`python3 -I $S/critique.py --project DIR out/<name>-v1.mp4 [--before film/critique-<prev>.json]`. Fix what is
real, re-render, repeat until agy reports one uniform narrator, pace "just right" and no dead moments. agy
samples about one frame per second: it cannot see a 0.4 s shake or punch-in and will keep asking for them;
verify those with frame strips instead. It always asks for live-action footage in the hook; offer the user to
splice in a 2-second phone clip of the real object, since the figure itself is all SVG.

Be honest about reach: no one can promise a million views. Quote agy's estimate as an estimate.

## 12. Cover and caption

The cover is a still of the film (`record.mjs --stills <t>`, copied to `out/cover-vN.png`). TikTok can't take an image: it
uses a frame of the video, so note the still's time and pick that frame when posting. `out/caption-id.txt` has one section per
platform, each under its own header line (the original author, 17 Oct 2026: a caption that fits each platform):
- `=== Caption panjang (Instagram) ===`: the hook and answer in the first line (about 125 characters show before "more"),
  the full breakdown, a save or share line, "Mau dibedah apa lagi? Tulis di komentar 👇", short sources, and at most 5
  hashtags, last (Instagram's cap since late 2025). Up to 2,000 characters.
- `=== Caption pendek (TikTok) ===`: 3-4 short paragraphs in the words people search, everyday names included ("pompa
  satelit"). The question, the answer in two sentences, an easy question to answer in the comments with the request line,
  then 3-5 hashtags. About 400-700 characters.
- `=== Threads ===`: concise, 1-3 sentences of about 200 characters, written as a post: the surprise, the answer, then a
  question to the reader. One hashtag at the end becomes the topic tag.

A film may answer a viewer's request, but no caption says so: no "Jawaban buat <name>", no thanks to the asker. Each
caption is general knowledge about the thing (the original author, 17 Oct 2026).

## Files

- `kit/film-kit.js`: browser runtime (`startFilm`), captions, titles, stamps, tags, camera, readout row.
- `kit/film-page.mjs`: `filmPage()` and `sparkSvg()` for `build.mjs`.
- `kit/film-timeline.mjs`: `loadNarration`, `align`, `normalizer`, `spell` (Indonesian numbers), `shrink`, `hit`.
- `kit/film.css`: the 540x960 layout and safe zones.
- `scripts/`: `vertex.py`, `agy.py`, `take.py`, `judge_takes.py`, `edit_take.py`, `tempo.py`, `squeeze.py`,
  `record.mjs`, `sweep-tags.js` (an `--eval` for record.mjs), `mix.py`, `critique.py`, `mux.sh`, `new.mjs`.
- `references/lessons.md`: the critique history of every film, issue by issue, with what fixed it.
- `examples/`: complete projects. Copy the closest one's figure, `live.js` hook and `film/timeline.mjs`;
  `mcb-jeglek/` is the kit-based reference (truth model, figure, hook, timeline, critiques v1-v3).
