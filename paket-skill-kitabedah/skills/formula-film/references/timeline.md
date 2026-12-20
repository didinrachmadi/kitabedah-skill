# The timeline

`film/timeline.mjs` reads the narration (`voice/words.json`) and writes `film/timeline.json`. `build.mjs`
inlines it into `film/film.html`. Every key hangs off a spoken word, so a new take or a tempo change moves
everything with it.

```js
const { beats, B, word, narration } = loadNarration(ROOT, { firstWordAt: 0.95 }); // room for the first tear
const w = (id, text, nth = 0, d = 0) => word(id, text, nth).start + d;
const kupas = w("b0", "kupas");          // the first "kupas" in beat b0
const sekarang = B.b5.speechStart;       // a beat's first word
const duration = +(B.b9.speechEnd + 0.35).toFixed(2);
```

`word(id, text)` matches the start of the caption word, after the aliases are applied. A missing word throws
an error that lists that beat's words. Keys are `{ t, ..., ease }`, where `ease` is `"hold"` (step),
`"linear"`, or eased by default.

The product ids come from `model.mjs`, in its order, so a new film never edits them here:

```js
const [ONE, TWO] = Object.keys(TUBES);   // ONE is peeled first
```

The file marks its STORY parts (the spoken moments, camera boxes, titles, tags, stamps and sounds): those
are what you rewrite for a new script. After every change, run `node film/timeline.mjs`, then
`node scripts/preflight.mjs`.

## Contents
- Camera: `view`, boxes, the rules
- The figure's keys: `rip`, `uvmark`, `rays`, `damage`, `note`
- Text: `titles`, `readout`, `modes`, `tags` and `tagList`, `stamps`
- Hits: `punch`, `shake`, `flash`
- Sound: `sfx` and `bed`
- The sweep and the loop

## Camera

A `view` key is a subject box in the drawing's units. The kit fits it into the band (CSS y 256-716) and
extends the camera to the whole 540x960 frame around it. Build boxes from real geometry:

```js
const S1 = TUBES[ONE];                   // the pack's shape
const L1 = bands[ONE];                   // its layers' heights, by layer id
const oneTear = boxOf(tubePts(ONE, S1.body * 0.25, S1.body + CRIMP), ASPECT, 0.05); // the label's upper part
const both = boxOf([...tubePts(ONE), ...tubePts(TWO)], ASPECT, 0.03);
const oneFilters = lift(nudge(boxOf(tubePts(ONE, L1.prop.z0, L1.care.z1), ASPECT, 0.5), -0.25));
```

`L1.prop` and `L1.care` are the example's layer ids: use your own. An unknown product id in `tubePts` throws an
error that lists the ids `model.mjs` has.

| Helper | Use |
|---|---|
| `tubePts(id, z0, z1)` | points around a tube between two heights (cap -> crimp by default) |
| `boxOf(points, 540 / 460, pad)` | the box around them; more `pad` zooms out |
| `nudge(box, f)` | shift by a fraction of its width; negative puts the tube right of centre, leaving room for left-side tags |
| `lift(box, f)` | add room below, so the subject and its tags sit above the captions |
| `shrink(box, f)` | a slow push-in between two keys |

These rules came out of the critiques:

- **Open on the hero in motion.** The film opens close on product A's label, which tears at 0.32 s. It pulls
  out to both products by about 1.6 s, so both are recognisable within the first two seconds.
- **Move between sentences.** A big move starts at a beat's `speechEnd` and lands about 0.25 s into the next
  beat. The tags of the old beat clear 0.05 s before.
- **Keep something moving every second.** Use slow `shrink` push-ins inside a beat, never a dead hold.
- **Lift close-ups.** The captions cover the band's foot (CSS y 606+), so lift close-up boxes until their
  tags sit above it.
- **End on the opening box.** The last key returns to the first shot (`oneTear`), so the loop cut is a
  reset, not a jump.

## The figure's keys

Each is read in `live.js` `FIGURE.frame()`. Fields are product ids, and `uvmark` can also take
`<id>-<layer>` fields. **Every key carries every product field,** even when its value stays 0: a field
missing from one key makes the tween between its neighbours undefined. (`live.js` now treats a missing value
as 0, and preflight reports it, but write them all.)

```js
const rip = [ { t: 0, [ONE]: 0, [TWO]: 0 }, ... ];                // see rip.md
const uv = (t, a, o, r, ease) => ({ t, [ONE]: a, [`${ONE}-octo`]: o, [TWO]: r, ...(ease ? { ease } : {}) });
const uvmark = [ uv(0, 0, 0, 0), uv(tiga - 0.05, 0, 0, 0, "hold"), uv(tiga + 0.3, 1, 1, 0), ... ];
const both0 = (t, v, ease) => ({ t, [ONE]: v, [TWO]: 0, ...(ease ? { ease } : {}) });
const rays = [ both0(0, 0), both0(avo3 - 0.1, 0, "hold"), both0(avo3 + 0.3, 1), ... ];
const damage = [ both0(0, 0), both0(avo3 + 0.2, 0, "hold"), both0(matahari, 1), ... ];
const note = [ { t: 0, v: 0 }, { t: kupas + 0.8, v: 0, ease: "hold" }, { t: kupas + 1.2, v: 1 }, ... ];
```

- **`uvmark`**: 0..1 violet tint and bracket on a product's `uv` layers.
  - A field named `<id>-<layer>` drives that layer alone. In the example, octocrylene lights by itself on
    "penjaganya" while the other filters dim to 0.3.
  - Every key must carry every field, including the `<id>-<layer>` ones.
- **`rays` and `damage`**: sunlight on the `fragile` layer. Rays come in, the layer dulls to brown; then the
  stabiliser lights and the layer recovers. Pair them with `powerdown` and `powerup` sounds and the
  "rusak!" and "dijaga!" stamps. Use them only when the product lists the stabiliser and both halves of the
  mechanism have a source, and always end on the recovery. Otherwise leave every value at 0.
- **`note`**: the "Proporsi = perkiraan dari urutan label" pill (`noteText`). It is on whenever layers are
  visible.

## Text

```js
const titles = [ { t: 0, text: "Sunscreen *70rb* vs *±180rb*" }, { t: yang1 - 0.05, text: "Air, gliserin, propanediol: *gel*" }, ... ];
const readout = [ { t: 0, value: "±Rp70rb", clock: "SPF45 · 50 ml" }, { t: sekarang - 0.05, value: "±Rp180rb", clock: "SPF50+ · 50 ml" }, ... ];
const modes = [ { t: 0, text: "AZARINE", kind: "idle" }, { t: sekarang - 0.05, text: "BEAUTY OF JOSEON", kind: "idle" }, ... ];
const stamps = [ { t: SREEK1, size: 0.9, text: "sreek!", x: 70, y: 31 }, { t: rusak + 0.05, size: 0.62, text: "rusak!", kind: "spoil", x: 30, y: 33 }, ... ];
```

- **`titles`** state each beat's point. `*word*` takes the raspberry italic accent. Use ` ` to keep
  "70 ribu" on one line. The last title equals the first, for the loop.
- **`readout` and `modes`** show the price (`value`) with the size and SPF (`clock`), and the product chip.
- **`stamps`** are lower-case italic serif sound words, shown 1 s each:
  - default dark (sreek!);
  - `accent` raspberry;
  - `uv` violet (dijaga!);
  - `spoil` brown (rusak!).

  Use `x` and `y` (percent of the stage) to keep a stamp off its subject.

Tags point at layers. `tagList` defines them, and `tags` says which are on:

```js
const tagList = [
  { name: `${ONE}-ehmc`, label: "EHMC", note: "UVB (gosong)", uv: true },
  { name: `${ONE}-octo`, label: "OCTOCRYLENE", note: "penjaga", uv: true, dy: -9 },
  { name: `${ONE}-line`, label: "PHENOXYETHANOL", note: "maks 1%", line: true },
  { name: `${TWO}-mbbt`, label: "MBBT", note: "UVA+UVB", uv: true, dy: -8 },
];
const tags = [ { t: 0, names: "" }, { t: ehmc, names: `${ONE}-ehmc` }, { t: avobenzone, names: `${ONE}-ehmc ${ONE}-avo` }, ... ];
```

- **The name** is `<product>-<layer id>`, or `<product>-line` for the 1 % line.
- **The label** is the INCI or short name; **the note** is the plain meaning: which rays a filter takes
  ("UVB (gosong)"), never a promise ("anti-flek").
- **Every name in `tags` must be in `tagList`,** and every `tagList` name must point at a real layer.
  Preflight checks both; a wrong name otherwise just never shows.
- **`uv`** makes the tag violet; **`line`** makes it raspberry.
- **`dy` and `dx`** nudge in CSS px. Use them to separate tags on adjacent layers.
- **`side`** overrides the product's `tagSide`.
- **Tags sit just outside the tube**, on its `tagSide`. Keep the left side for tags: the like/comment rail
  covers x > 470 between y 480-860 on the right.
- **Introduce tags one by one, on the spoken word,** 0.35 s apart when several come together.

## Hits

```js
const h1 = hit(SREEK1, { punch: 0.06, shake: 0.02, decay: 0.16, flash: 0.7 });
const punch = [{ t: 0, v: 0 }, ...h1.punch, ...h2.punch];
const shake = [h1.shake, h2.shake];
const flash = [{ t: 0, v: 0 }, ...h1.flash, ...h2.flash];
```

Small hits, only on the tears. A paper tear is not an explosion.

## Sound

`scripts/mix.py` synthesises every effect, so nothing needs a licence. It mixes to -14 LUFS / -1.5 dBTP.

| `kind` | Use | Typical gain |
|---|---|---|
| `rip` (`dur`) | the tear: dense fibre crackle in paper noise | 1.0, dur 0.48 |
| `peel` (`dur`) | the label pulled back: slower, stickier crackle | 0.75, dur 1.4; 0.5 for the closing zip |
| `klik` (`pitch`) | a tag landing | 0.18, pitch 1.3-1.8 |
| `whoosh` (`dur`) | a big camera move | 0.14-0.2 |
| `riser` (`until`) | the rays coming in | 0.08 |
| `powerdown` / `powerup` (`dur`) | the filter dulling / recovering | 0.16 / 0.18 |
| `press` | the label sealing shut at the very end | 0.35 |
| `room` (`until`) | room tone under everything | 0.35 |

```js
const bed = { chords: "bright", pad: 0.42, groove: 0.38, arp: 0.27, duck: 0.4, fadeIn: 0.05, from: 0.05, bpm: 92 };
```

- **`chords: "bright"`** is Cmaj7-Am7-Fmaj7-G, lighter than the kit's default minor bed.
- **`arp`** keeps the bed audible on phone speakers. Without it, a soft pad reads as "no music".

## The sweep and the loop

Sweep the whole film for tags or stamps that leave the frame or reach into the rail:

```bash
node scripts/record.mjs --project . --stills 0 --dir /tmp/sweep --eval "$(cat scripts/sweep-tags.js)"
```

It must print `[]`. The camera moves between the stills you looked at, so the sweep is the only safe check.

For the loop:
- the last line is a question that runs into the hook;
- the last title equals the first;
- the readout and chip return to product A;
- both labels zip shut (`rip` back to 0);
- the camera lands on the opening box at `duration`.
