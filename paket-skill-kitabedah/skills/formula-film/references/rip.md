# The rip

The rip is the film's signature move. Real paper does four things, and each one is drawn:
1. it tears along a jagged line that shows white fibres;
2. it curls back over its hinge with the paper side up;
3. it throws shadows, onto the label beyond the lifted lip and into the gap;
4. it rolls away around the sides.

Everything happens in **art space** (the label's own 55 x 100 rectangle). One path per symbol changes per
frame, and every triangle of the curved tube follows it.

## The progress value

`rip` in the timeline is a number per product, `p` in 0..1. `ripState(p)` in `parts.mjs` derives:

| Field | Formula | Meaning |
|---|---|---|
| `run` | `clamp(p / 0.18, 0, 1)` | how far the tear has run from the crimp down (0..0.18 of p) |
| `peel` | `smoothstep(0.18, 0.9, p)` | how far the halves have peeled back (eased) |
| `open` | `0.35 + 32 * peel` | half-width of the gap, in art units (at 32 the hinges have passed the seams) |
| `tip` | `116 * run - 4` | where the tear's tip is; it runs past the shoulder (y 100) so no wedge is left |
| `fall` | `smoothstep(0.86, 1, p)` | at 1 the label is gone completely |

The useful states:
- 0 is closed;
- 0.18 is torn from top to bottom with a hairline gap;
- about 0.5 is half peeled;
- 0.9 is fully open (the halves have rolled around the sides);
- running from 0.9 back to 0 zips the label shut.

## The geometry, frame by frame

- **`tearX(y, seed)`**: the tear line. It is a slow wander plus sharp zigzags (`sin` terms with the
  product's `seed`), so each product tears differently.
- **`ripRows(p, seed)`**: rows down the tear, from the top to the tip. Each row has:
  - the tear `x`;
  - the two hinges `hl` and `hr`, where each half is still stuck.

  Near the tip the gap closes to nothing: `near = clamp((tip - y) / 6, 0, 1)` scales the opening.
- **`attachedArt(p, seed)`**: the label still stuck, as one polygon (the art box with the gap cut down from
  the top). It becomes the clip path `#att-<id>`.
- **`flapShapes(p, seed)`** (`live.js`): the curled strips. Their parts, all drawn as bands between the hinge
  and the lip:

  | Part | How it is drawn | What it shows |
  |---|---|---|
  | **Curl width** | `w = clamp(0.94 * l, 0.35, 3.2 + 0.2 * l)` for peeled length `l` | A short strip lies flat; a long one rolls up, so the visible paper grows slowly |
  | **The flap** | from the hinge to its torn edge (the edge jitters) | The paper |
  | `mid` band (55-100 %) and `lip` band (84-100 %) | shading toward the edge | The lip lifting off the surface |
  | `fold` | a bright line at 6 % | The tight 180° fold at the hinge |
  | `crease` | a soft line at 22 % | The softer bend after the fold |
  | `torn` | a thin dark line on the lip | The torn edge |
  | `out` and `out2` | strips beyond the lip | The lifted lip's shadow on the label |
  | `gap` | a strip on the gel beside each hinge | The lifted strip's shadow in the gap |
  | `fiber` | a white line along the hinges, inside the label | The paper core showing at a fresh tear |

## The symbols (why one path moves the whole label)

Each product has three things in `<defs>` (`artSymbols()` in `build.mjs`):

- **`#img-<id>`**: the rasterised label, one `<image>`.
- **`#art-<id>`**: the image clipped by `#att-<id>`, plus the fibre and the lip shadows (also clipped). The
  gap shadow sits outside the clip, so it falls on the gel.
- **`#back-<id>`**: the paper back (off-white), clipped by the flap path, with the `mid`, `lip`, `crease`
  and `fold` paths. The torn-edge stroke sits outside the clip.

The tube's visible front is split into about 600 triangles (`frontMesh()`, 14 x 20 cells, two triangles
each). Each triangle is `<g clip-path="triangle"><use href="#art-<id>" transform="affine"/></g>`. The affine
matrix maps the triangle's art-space corners onto its screen corners.

All the art triangles are drawn first, then all the back triangles, so no triangle's edge lets one show
through the other. Changing the `d` of `#att-<id>` and the flap paths re-renders every triangle by itself.

Per frame, `setRip(id, p)` sets about ten `d` attributes. It skips the work when `p` has not changed.

## In the timeline

```js
const [ONE, TWO] = Object.keys(TUBES);                            // the product ids, from model.mjs
const rip = [
  { t: 0, [ONE]: 0, [TWO]: 0 },
  { t: SREEK1, [ONE]: 0, [TWO]: 0, ease: "hold" },
  { t: SREEK1 + 0.42, [ONE]: 0.18, [TWO]: 0, ease: "linear" },     // the tear runs, with the rip sound
  { t: kupas - 0.05, [ONE]: 0.18, [TWO]: 0, ease: "hold" },
  { t: kupas + 1.45, [ONE]: 0.9, [TWO]: 0 },                        // "Kita kupas!" peels it, with the peel sound
  // ... the second product the same way on its own "Kupas!" ...
  { t: jadi + 0.05, [ONE]: 0.9, [TWO]: 0.9, ease: "hold" },
  { t: duration - 0.08, [ONE]: 0, [TWO]: 0 },                       // both zip shut: the loop restarts closed
];
```

Every key names both products, even while one stays at 0.

The rules that work:
- **The first tear lands at about 0.3 s**, with a stamp, a small punch and a flash. The hook is the rip.
- **The tear runs fast** (about 0.4 s, linear) and the peel is slower (about 1.4 s, eased).
- **The peel sits in a held pause after "kupas".** Use `pauses.hold` in the script, so nothing important is
  said while the label is still moving.
- **Each product gets its own seed**, so the two tears differ.

## Tuning

| Knob | Where | Effect |
|---|---|---|
| `TEAR.run` | `parts.mjs` | share of p spent tearing (0.18) |
| `open = 0.35 + 32 * peel` | `parts.mjs` | gap speed; 32 takes the hinges past the seams at 0.9 |
| `3.2 + 0.2 * l` | `live.js` | how much rolled-up paper stays visible |
| `jag` amplitude 0.45 | `live.js` | how ragged the lip looks |
| shadow opacities | `build.mjs` `artSymbols()` | 0.2 / 0.1 on the label, 0.16 in the gap |
| paper colours | `#f7f4ef` back, `#ebe5dc` mid, `#ddd5ca` lip | the paper's warmth |

Check every change with stills at p = 0.1, 0.35, 0.6 and 0.97 (`scripts/still.mjs`) and with a frame strip
of the rendered film.

## Pitfalls already hit

- **A wedge of label stayed stuck at the shoulder at the end.** The tip stopped at y 100. Fix: the tip runs
  to y 112 (`116 * run - 4`).
- **Flat flaps covered the label too fast.** With flaps the full width of the gap, half the label was gone at
  p 0.5. Fix: the curl cap.
- **Falling label halves looked fake.** The two halves dropped off as flat cut-outs and popped into place.
  They were removed. The halves now roll around the sides, which reads as real.
- **Seam lines across the label.** The art was a multi-element symbol. Fix: rasterise each label to a PNG.
- **`Identifier 'pathOf' has already been declared`.** The geometry module is inlined into the page next to
  the kit, which already defines `pathOf`. The project's helper is named `pathD`, and build.mjs imports it
  as `pathOf`.
