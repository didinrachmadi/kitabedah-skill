# Drawing the products

Viewers recognise their own tube in half a second, or they don't, and then the film is "some AI drawing".
Draw the actual pack: its proportions, its colours, its typography, its cap.

## Contents
- The scene and camera
- Label art: art space, measuring a pack shot, text, logos, rasterising
- Tube shapes (`TUBES`)
- Caps
- Textures (raw materials)
- UV marks, the 1 % line, fragile layers, rays
- Bottles, jars and other containers

## The scene and camera

The scene is a tiled bathroom wall, a stone counter with flecks, and a vanity below, all in warm neutrals
(`build.mjs` `room()`). It is plain on purpose: no bokeh, no sparkles, no podium. The tubes stand on their
caps, the way squeeze tubes stand on a counter.

The camera is in `view.mjs`: azimuth 82°, elevation 10°, so nearly front-on and slightly above. It is fitted
to both tubes inside the film's band (CSS y 256-716 of the 540x960 page). The drawing fills the whole page and
fades under the title. A timeline `view` key is a subject box built with `boxOf(points)` and `tubePts(id, z0, z1)`.

## Label art

### Art space

Each label is drawn in an art space 55 wide by 100 tall:
- **x** runs around the visible front half of the tube, from the left seam (0) to the right seam (55).
- **y** runs from the crimp's top (0) to the crimp's foot (7) and down to the shoulder above the cap (100).

`frontMesh()` maps that rectangle onto the curved, flattening front of the tube. Only the front half is
printed, because the back is never seen.

### Measuring a pack shot

1. Open the brand's product page in the browser pane. Find the large product image (its URL is in the page's
   `img` tags) and open it directly.
2. Show it at natural size so you can measure in image pixels. Run this in the page (JS); an image opened
   directly is the page's only image:
   `const img = document.images[0]; img.style.width = img.naturalWidth + "px"; img.style.maxWidth = "none"`.
   Then scroll to each region and
   take screenshots. The screenshot may be scaled against CSS pixels. Find the factor by scrolling a known
   amount and seeing how far a feature moves.
3. Fix the scale from something you know. Most 50 ml squeeze tubes have a crimp about 55 mm wide (a 35 mm
   diameter tube). Then mm per pixel = 55 / (crimp width in px), and the tube length follows.
4. Measure each text line's centre, start and length, the size of each logo, and the bands and panels.
   Measure them relative to the tube's centre line and its crimp top.
5. Convert to art space: x_art = 27.5 + (x_mm - centre); y_art = y_mm for the crimp. For a body longer than
   93 mm, draw in millimetres and squeeze the body into art space. The example's long Beauty of Joseon tube
   does this:

   ```js
   out.push(`<g transform="translate(0 7) scale(1 ${93 / 130}) translate(0 -7)">${body.join("")}</g>`);
   ```

   The mesh stretches it back, so the text keeps its true proportions on the tube.

A photo from the user works the same way: open it in the browser pane as a `file://` URL and measure it
there. A straight-on photo of the pack in hand is often better than the brand's image, which may show an
older design.

### Text

`T(x, y, text, { size, len, fill, weight, family, anchor, spacing })` writes one SVG text line.
- **`len`** sets `textLength`, which matches the measured width exactly whatever font the machine has. Use it
  on every line that must line up with the pack.
- **Fonts** are macOS system fonts: Avenir Next, Optima, Baskerville, Helvetica Neue and AppleMyungjo. On
  another OS, pick the closest installed font and keep `len`.
- **Text that reads up the tube** (bottom to top) is `<g transform="translate(x y) rotate(-90)">` around a
  `T(0, 0, ..., { anchor: "start" })`. The glyphs grow toward -x, so put the baseline about 0.35 × size to
  the right of the line's visual centre.

### Logos

Do not trace a brand's vector files. Approximate the mark so it is recognisable at the size it appears
(about 40 px on a phone). The example's brush calligraphy (조선미녀) is ten tapered strokes per syllable
from `brush(from, to, width, { bend })`. The red seal is a small rounded square. Wordmarks are a matching
system font with `textLength`.

### Rasterising

```bash
node art.mjs
```

```bash
node art.mjs <id>
```

The first command does every label and the second does one. `film/art-<id>.png` is 1100 x 2000 px. The page
maps that single image onto every triangle of the tube.

Do not map a multi-element SVG symbol per triangle. Each clipped copy is anti-aliased on its own, and thin
seam lines appear across the label. This is "conflation". One image primitive per triangle does not show it.

## Tube shapes (`TUBES` in `model.mjs`)

The keys are the product ids, used everywhere: `FORMULAS`, `ARTS`, `film/art-<id>.png`, the timeline's fields
and the tag names (`<id>-<layer>`). Use lowercase letters and digits only (`azarine`, `boj`, `lrp`): a `-` in
an id would split wrongly. The first id is the product the film peels first.

```js
azarine: { cx: -40, body: 93, a0: 24, a1: 27.5, b0: 13.5, cap: { h: 20, rx: 20, ry: 12.5, kind: "flip" }, seed: 3, texSeed: 31, tagSide: -1 },
rival:   { cx: 38, body: 130, a0: 15, a1: 27.5, b0: 15,   cap: { h: 24, rx: 15, ry: 15, kind: "screw" }, seed: 7, texSeed: 57, tagSide: -1 },
```

| Field | Meaning (all lengths in mm) |
|---|---|
| `body` | shoulder (just above the cap) to the crimp's foot; the crimp adds 7 more |
| `a1` | half the crimp width (55 mm crimp → 27.5) |
| `a0`, `b0` | half-axes of the section at the shoulder: an oval tube has `a0 > b0`; a round one has `a0 = b0` |
| `cap` | `h`, `rx`, `ry` and `kind` (see below); the cap stands on the counter, so `zb = COUNTER.z + cap.h` |
| `cx` | where it stands along the counter; leave at least 10 mm between the crimps |
| `seed` | the tear's zigzag; `texSeed` sets where the texture bits fall |
| `tagSide` | -1 puts tags on the left of the tube, 1 on the right; the rays come from the other side |

Draw the products at their real relative sizes. In the example the pricier tube is slimmer and a third
taller, and that difference is part of recognising it. The section flattens from `a0 x b0` to `a1 x 0.35`
along `t^1.25`, which matches real tubes.

## Caps

`cap(S, defs)` in `build.mjs` draws:
- **`flip`**: an oval flip-top, with its contact shadow, a lid line and a thumb notch;
- **`screw`**: a round cap with fine vertical ribs that fade toward the edges, and a plain band at the top.

To add a kind (a pump, a dropper, a tall spout), add a branch in `cap()`. Draw the cap's front arc from
`ovalRing()` and `frontArc()`, shade it with a horizontal gradient, and keep every line ending on an outline.

## Textures (raw materials)

Each layer's `look` picks a fill gradient (`LOOK_FILL`) and a texture (`texture()` in `build.mjs`). Each one
draws the raw material the way it really looks. That is the point of the film, so choose looks by the
material, not by colour preference.

| `look` | Draw it for | Looks like |
|---|---|---|
| `water` | water, aqueous extracts | pale blue-clear, bubbles with highlights, soft wave lines |
| `syrup` | glycerin, thick humectants | clear warm syrup, slow amber streaks |
| `clear` | propanediol, butylene glycol, thin solvents | clear, short white glints, a few micro-bubbles |
| `oil` | liquid oily filters (EHMC) | pale yellow oil droplets with highlights |
| `amber` | thick liquid filters (octocrylene) | clear pale amber, slow streaks, round drops |
| `thinoil` | light esters (dibutyl adipate, coco-caprylate) | almost clear, fine shimmer lines, small drops |
| `silicone` | silicone fluids and slick esters | clear and slick, long smooth highlights |
| `powder` | crystalline powder filters (avobenzone) | off-white angular crystals |
| `crystals` | white crystal filters (ethylhexyl triazone) | small white angular crystals |
| `fine` | fine white powders (iscotrizinol) | a fine white dust |
| `granules` | granular filters (DHHB) | soft rounded granules, faintly pink |
| `spheres` | spherical powders (polymethylsilsesquioxane, PMMA) | tiny perfect spheres |
| `milk` | nano dispersions (MBBT) | milky white, very fine particles |
| `needles` | niacinamide and other needle crystals | white crystal needles |
| `bits` | botanical and care groups | aloe cubes, tea flecks, pomegranate bits, beads |
| `cucumber` | cucumber extract | pale green slices with seeds |
| `specks` | the under-1 % group | mixed tiny specks |

To add a look:
1. Add a `LOOK_FILL` entry with the gradient's top and bottom colours.
2. Add an `if (L.look === "name")` branch in `texture()`. It draws in the gel plane's millimetres. Use
   `place(z0, z1)` for random points inside the band, and `across(z, amp, freq, phase)` for wavy lines.
   Strokes use `vector-effect="non-scaling-stroke"` so they keep their width in close-ups.
3. Look at it in a close-up still. It should read as the material at a glance.

## UV marks, the 1 % line, fragile layers, rays

These marks follow a colour code. Keep it: violet means only UV filters, raspberry means only the 1 % line
and the accent, and brown means only damage.

- **`uv: "UVA" | "UVB" | "UVA+UVB"`**: the layer gets a violet tint and a bracket on its tag side. The
  timeline's `uvmark` key lights them, per product or per layer.
- **`line: true`**: the raspberry dotted line at the layer's bottom (the 1 % marker).
- **`fragile: true`**: a brown "damage" overlay that the `damage` key drives, plus dashed violet sunlight
  `rays` aimed at that layer from the side away from the tags. The example uses them for "avobenzone
  breaks down in sunlight; octocrylene guards it". Use them only for a mechanism you have a source for,
  and only when the product lists the ingredient that makes it true (here, the stabiliser).

## Bottles, jars and other containers

The kit is built for squeeze tubes standing on their caps. For other packs, change these parts:

- **Pump or dropper bottle** (stands on its base, cap on top):
  - give the `TUBES` entry a `kind: "bottle"`;
  - make `sec()` return a constant section for it (`if (S.kind === "bottle") return { a: S.a0, b: S.b0 };`),
    so it neither widens nor flattens;
  - set `zb = COUNTER.z` so the base stands on the counter;
  - skip the crimp and its label triangles;
  - draw the shoulder, neck and pump on top in a new `cap()` branch, placed at `zb + body`;
  - in the outline, replace `crimpTop` with the shoulder curve.

  The label mesh (`frontMesh`), the rip and the gel stack work unchanged on a straight section.
- **Jar:** the same as a bottle, short and wide, with a lid on top. The label is usually a band, so draw art
  only where the band is and leave the rest of the art space clear (`<rect>` with `fill="none"`).
- **Box or carton:** a flat front. Map the art with a single quad of two triangles. The rip still works,
  because it is all in art space.

Build one, then check it closed, tearing and open before you write the script.
