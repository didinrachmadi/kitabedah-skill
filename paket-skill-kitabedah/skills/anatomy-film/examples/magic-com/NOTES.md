# Magic com: "Kok magic com tahu nasinya matang?"

The first anatomy film (Oct 2026, 35 s, final cut v6). A one-lever rice cooker cut open: the pot sits on a
heater plate whose centre holds a spring-loaded thermostat; a permanent magnet (blue) holds a ferrite (dark)
while the water caps the pot at about 100 °C; once the water is absorbed the ferrite passes its Curie point
(about 103 °C), the field loops flicker out, the release spring drops the magnet, KLIK, the lever pops and
the lamp switches to warm.

It predates the shared kit: its film runtime is `startFilm` at the end of `live.js`, the layout is in
`film.css`, and the page is assembled by `filmPage()` in `build.mjs`. New films should use `kit/film-kit.js`,
`kit/film-page.mjs` and `kit/film-timeline.mjs` instead (see the MCB example). What to copy from here:

- `model.mjs`: a pure thermal model (`simulate()`, `at()`), the pattern for any truth model.
- `live.js`: `fieldOf`/`hotOf` (phenomena driven by the model), `render(frame)`, the colour story.
- `film/timeline.mjs`: hook, push-ins, the climax hold, focus/tag/stamp/guide keys tied to spoken words.
- `film/critique-v1..v5.json`: what agy asked for at each stage (see `references/lessons.md`).

Narration: one take of `voice/script.json` (voice Sadachbia, gemini-3.8-flash-tts), edited with pauses
0.25/0.16 s and `tempo.py 1.1`; `voice/vo-full.wav` and `voice/words.json` are the final ones.
Rebuild: `node film/timeline.mjs && node build.mjs`, then the skill's `record.mjs`, `mix.py` and `mux.sh`
with `--project` pointing here.
