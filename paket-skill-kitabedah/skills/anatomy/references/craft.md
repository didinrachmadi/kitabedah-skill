# Craft

How a figure comes to read as a crafted object rather than a diagram. Every rule here came from a figure that was rejected or approved by a demanding reviewer. Exact part recipes and the long round-parts/pipes rules are in the detail files at the end; open them when building those parts.

## 1. What "crafted" means

1. **A real object you could build.** The reader names it at a glance: a test rig, a dial indicator, a chest of drawers, a gantry plotter, a lock. Invented for the subject, never traced from a reference.
2. **Many small, precise parts.** A good inline figure has 30–60 solids and 300–500 paths; a hero can carry far more (desk computer about 85 solids, Raptor about 270 in 478 depth-sorted items). Every part rests on another, aligns to its neighbours and has a job. Density comes from structure (feet, rails, stops, bushings, knobs), not texture.
3. **Volume.** Real thickness, sides in four tones, lighter tops, bevels that catch light, a soft halo underneath.
4. **Calm.** Thin 0.6 px lines, restrained palette, one lit accent telling the eye where to look, eased motion slow enough to follow.
5. **Truth.** Live, correct readout numbers; motion follows the real model: springs with real stiffness, true sizes and thresholds.

## 2. Anti-patterns

Reviewers rejected each of these:

- **Abstract stacks.** Floating plates/slabs/tiles for "layers" read as nothing. Make them drawers, trays in a rack, plates on guide pillars, or cards in a holder.
- **One big plain slab.** Break a large surface into base, carriage and parts; add a groove, screws, a ruler and a label plate.
- **Blueprint furniture.** Leader lines, numbered balloons, dimension arrows, hatching, dashed hidden edges and floating labels belong in the legend and caption, not the drawing.
- **Lines that stop in mid-air.** Guide fans, connectors ending short, a crease stopping before the silhouette corner: every line must land on something. `node scripts/lines.mjs page.html` fails every line end that touches nothing (`verify.md`, "Line ends").
- **Wireframes.** See-through boxes where the back edges show.
- **Colour everywhere.** Monochrome unless colour is the subject: one lit accent, true RGB only for colour channels. Fluids are tints of the figure's own inks (oil, water, coolant), and the `--no-webgl` fallback draws the same tint the shader does.
- **Text in the drawing.** At most one tiny engraved label (`FaceText`); the rest goes in card corners, legend or caption. Text a machine displays is different (section 10).
- **Copying a reference.** Take mood and finish, then invent the object.
- **Raw pointer jumps.** Ease everything; parts never snap to the cursor.
- **Pipes through pipes.** Every pipe/cable keeps clear of everything but its own connection, crossings draw in true depth order, and `kit/audit.mjs` proves both (section 8). It can look fine at 1× and be nonsense close up.
- **Textures that stop, curved or flat.** Bolt rows, ribs, seams, ticks and braids end on a real edge or fade out — "we'd rather fade them out at the end than an instant stop". Shade curved surfaces smoothly, not as flat tone-block staircases. On a box, seams run edge to edge round the corners (`k.sideSeam`), ribs end on seams at the same `s` (`ribsOf(…, { seams: true })`), ticks hang from a ruler strip's edge, pipe texture comes from `tubePieces(…, { rings })` not a dashed centreline. Never inset a line a few units from its corners.
- **Shaders that pop or are cut.** Every term rides an envelope reaching zero before any bound (`webgl.md`, section 7): no instant phase colour change, no glow ending straight at the canvas edge.
- **Stand-in shapes.** Record the true shape you draw; the audit fails an item whose recorded shapes cover under 60% of its drawing, and a faked part's outline notches while it moves. A rod sliding from a gland is one rod (section 3).
- **Dark-theme glows pasted on white.** Light ships for every site figure, shaders included. Darkening a dark glow gives "red ink smoke", outlined flames, dirt-like sparks, salmon glass, grey fades, cavities heavier as fire dies. On paper light reads through saturation and a darker physical ground (section 7, `webgl.md` section 8).
- **Fixing one close-up by eye.** Tuning a key/waypoint to one screenshot breaks another frame or theme. Measure (section 8), then look.

## 3. Parts vocabulary, with recipes

Vocabulary: base plate on feet (halo, flanged feet, slab, groove, corner screws), ruler strip and label plate, seams/welds/trim on a box, rod out of a gland, rails with end stops and a carriage, post with collar/clamp/thumb screw, knurled knob with pointer, coil spring around a rod, face-up dial gauge, drawer with pull and label holder, turntable with degree ticks, perforations/vents/pulsing dot grid, lamp/probe/finger cylinder stacks. Exact dimensions, tones, draw order and code are in the parts detail file; `P` is the projection, `k` the kit (`import * as k from "./iso-kit"`), heights are world units, z up, solids drawn in the order listed.

Invariants to know before opening it:

- **Ticks are rooted** on a ruler strip or dial face edge: `topTicks` grows from `edge` (put it on, or within 1 unit of, the strip edge); `sideTicks` hangs from `top` (pass the face's top edge, not 2 below). Marks on a bare plate float. Only the label plate's rule lines (standing for printed text) may stop on a bare face: pass `free: true`.
- **Seams wrap and end on edges.** A seam/weld/band/lid line on a box wraps the visible corners and ends exactly on the vertical silhouette edges, like `sideArc` on a cylinder; pass the slab's `steps` and pass it as `inner` so ends sit under the outline. A one-face line runs the full face edge to edge. Slots/vents are closed outlines with no ends.
- **A sliding rod is one rod**, built at full length (visible plus stroke) with `G.rodOut`, the in-gland part clipped by a `data-hold` clip that `holdStill` keeps put while the rod slides, recorded with `A.slide` so the audit stretches it from the gland face; faint seal ring at the gland face. Overlapping copies notch the outline every few units.
- A coil spring splits back half / rod / front half and rebuilds each frame as it compresses. An opening drawer translates along its axis, box (floor plus three walls) before front, contents engraved on the floor.

## 4. Tones

| Element | Tone |
|---|---|
| Base, feet, floors | `lo` |
| Structure: posts, rails, frame, carriage, case | `mid` |
| The subject: the thing being explained | `hi` |
| The part the reader should watch now | `lit` (one only) |
| Grooves, inset outlines, floor grid | `faint` |
| Minor ticks / major ticks | `lo` / `mid` |
| Zero mark, pointer line | `hi` |
| Screws and rivets | dots `mid` at 0.4–0.55 |
| Crease (top/side join) | `faint` (default), `lo` on hi parts |

A `Solid` with `lit` gets a white edge and lighter top: use it for the moving subject, plunger or picked drawer.

## 5. Painter's order

- Base first, then everything resting on it; within a level sort by `depthOf(centre, P)` ascending, far before near.
- **Split wrapping parts**: back half, inner part, front half (test rig: back frame bars → rods with back coil halves → carriage → glass → front coil halves → front bars → dial).
- **Moving parts** draw at their physical slot inside a moving `<g transform>`; if one can pass both in front of and behind a neighbour, split the neighbour or bound the motion so order never changes.
- On a stepped surface, taller steps go further back, so a probe on a lower step is never hidden by a taller one in front.
- A vertical part through a horizontal one (post through clamp) draws in two segments, below and above.
- **A clip cut is an edge**: flush with the joint plane, with a stroked edge along the cut moving with the clip (`data-clip`). A cut past the joint with no stroke is a line stopping in mid-air; re-ordering keys can't fix a face that really is behind.
- **Dense figures settle keys from geometry.** Past a few dozen overlapping parts hand-set biases fight: give every item its true shape, let `kit/audit.mjs` measure which surface is nearer at each overlap, and `orderKeys` raises each key just enough for every pair (`kit.md`, section 12). An unsatisfiable pair interlocks and needs a split. Hand-set Raptor keys left 190 pairs wrong assembled, 133 apart; measured keys took both to zero.
- **Crossings sort per chunk**: `tubePieces` chunks are separate items at their own depth, so a line can pass in front of one part and behind the next; break long chunks at a crossing (`breaks`), since a chunk that also runs behind the other line elsewhere can't be ordered.

## 6. Camera and composition

- Default azimuth 45°, elevation 30°. Rotate azimuth 35–60° so the mechanism face points at the viewer (test rig 57° for its long side); raise elevation to look into something open (ripple tank 44°, so water surface and paper beneath both read).
- Fit with `fitProjection(boxCorners(...) ∪ tallest points, width, height, { pad: 24–34, azimuth })`; typical viewBoxes 600 × 340–380.
- Object fills about 55–65% of the card, with air around it, clear of corner labels, sizes consistent across a set.
- Check phones (390 px); if parts get too small, scale the SVG to about 110–118% in a card with `overflow: hidden` and negative margin, as `stretch.css` does in the test-rig example.

## 7. Themes

`ISO_CSS` defines tokens on `.iso`, dark default, `.iso[data-theme="light"]` for light; every fill/stroke reads a token, so a theme is just a token set. Paper (`--anatomy-paper`) equals the card colour, so fills hide what's behind without patches. Four shades, darkest (0, away from light) to lightest (3), about 3% apart in luminance. Lines: dark `hi` near-white, `faint` barely above paper; light inverts. Halo: blurred dark fill under the base, strong in dark, about 30% in light.

**Light ships**, shaders included: design light first, keep dark where cheap.

- **Every colour is a token** — typed into figure CSS or a shader it is a theme bug waiting. Light value plus dark override (`.x { --x: … }`, `.iso[data-theme="dark"] .x { --x: … }`); shaders read the same token (`webgl.md`, section 8.3).
- **Cavities get their own token set** (furnace mouth, ladle, cutaway vessel, water column, duct window): a group class redefining paper/face/top, four shades and line tones to darker warmer/bluer greys, keeping all tones for form, mixed toward the light's hue by a live-written variable, `inherit` in dark. Glows get a ground, not a black box.
- **Nested themes**: `.iso:not([data-theme="dark"]) .x` also matches through the page around a dark plate on a light page; order the dark rule after the light one, or key on the plate's own theme.
- **Opacity fades pale colour to grey**: anything fading by opacity in light (fallback glow, lit accent) gets a saturated token, tints multiply-blended so lines beneath stay visible.

## 8. Round parts and pipes

Engines, pumps, valves, lamps and instruments are mostly turned parts and pipes, built along any axis by `kit/lathe.mjs` and `kit/tube.mjs` (`references/kit.md`, sections 10–11; working recipes in `examples/raptor-engine/build.mjs`). Full rules are in the two round-parts detail files. The core:

- **Think in meridians**: a turned part is its half-section `[s, r]` list turned with `G.solidOf(profile, F, P)`. Radius jumps at one `s` make machining creases; smooth knots (`[s, r, 1]`) carry no crease and shade smoothly (`smooth: "auto"`). A waisted body is never hulled — fill by true silhouette (`fill: "auto"`). Curved-surface seams are `G.arcOf` arcs passed as `inner`, ending at the limb. Long bodies cut into bands (`G.bandsOf`) to depth-sort against wrapping pipes under one continuous outline; a ring around a band splits it. Open ends: `ringBand` lip, filled void inside, bolt dots round the lip.
- **Seat on round bodies, never sink in.** Flange back face on the route end; boss/port at least as wide as its flange; rim gap over about 0.15 on a curved host means a saddle pad cut to the host, inside one host band, off its silhouette, owned by the host's assembly. Valves sit on straight legs, pipe gapped beneath, actuator perpendicular to the pipe. Volutes wrap tangentially (centreline = housing + tube radius + 0.3). Igniter plugs carry one terminal only.
- **Pipes run port to port**: few straight legs, fillet bend about 2.6 × radius, never kinked, ending in a flange or terminal dot; bands where clamped/welded, bellows where flexing, valve where flow is controlled. Few sizes, clearly distinct: ducts r 5–8, feed r 2–4, sense r 0.9–1.5, cables r 0.5–0.65.
- **Route big lines first** (ducts, feed, sense, cables) so smaller lines route round them. Leave port-normal room for flange and bend; follow structure or ring the body at skin + about 1.5 × line radius; stay on your side, never diagonally across the front; prefer legs across the screen to legs at the viewer; leave straight room for fittings; never run along, or land on, a rod/post/rail; cross once on straights at a clear angle, well apart in depth. Anything wrapping a pipe gaps it: split, don't overlap.
- **Nothing sunk**: contacts are flat-on-flat, tangent, or rim-on-round (`sqrt(R² − a²)`); a sunk part is both in front of and behind its host, unorderable. Branches leave via tee sphere (`R ≥ sqrt(a² + b²)`) or saddle, never bare skin; flange pairs meet face to face; struts end in ball joints; everything connects through contacts to the stand.
- **Prove clearance**: about 1.5 radii centreline clearance from everything but its own connection. Record every item/tube shape as built (`A.recorder`, `R.put`/`R.solid`/`R.route` via helpers), `A.settle(R, P)` over all rest states and explode frames, end with `A.auditOrExit(R, P)` and run `node build.mjs --audit` to all zeros; interlock is a geometry bug, never bias it away. Audit also fails screen double-backs (`folds`), pinched bends, and bend/end/fitting/clamp outlines landing on another line (`crowding`, reads as a joint): reroute to a clear straight crossing or visible gap; excuse only after an 8× look.
- **Curved shading/texture**: smooth everywhere curved (facet tones only on cylinders), tone bands born at zero width, shape and shading one monotone curve, analytic `r(s)` plus derivative for any body larger than a fitting. Ribs/bolt circles fade to the turn or end on a seam at the same `s`; pipe braid/corrugation from `tubePieces(…, { rings })` by 3D arc length, never dashed centreline. Outlines are analytic ellipses, not facet polygons; tube stripes run continuous through joints to the ends.
- **Harness routing**: parallel lanes on a ring, entering in order from parallel drops, out outermost-first, climbing beside pipes, short lane-to-port branches, clamps gapping cables, ends on connectors/plugs/sensors/lids/bulkheads — never a clamp or air. Readout counts come from the route list's length.

## 9. Exploded views

Earns its place when the parts are the explanation (what feeds what, in what order):

- Real assemblies (Raptor: 11), not single solids, moved along real disassembly directions until silhouettes clear neighbours: down the axis for stacked stages, out radially for side units.
- Every part keeps a home: bridging parts (actuators, cables) go with the assembly they stay attached to and apart still end on their own flange, coupling nut or connector shell; strut ball studs and saddle pads stay on hosts. Mark ends that come off mounts (`free: [true, false]`); audit `looseEnds` fails other dangling ends and lists the free ones as choices.
- Highlight ≠ motion: a chamber-bolted sensor highlights with plumbing but rides the chamber spring (`ride`/`data-ride`), else it slides and sinks mid-flight.
- Vectors/stagger pass nothing through anything in any frame (`references/motion.md`); audit replays springs opening, closing and reversing halfway.
- Legend lists assemblies as numbered buttons (`01 Gimbal and thrust puck`…) selecting like hover. Springs, staggering, per-frame re-sorting: `references/motion.md`.

## 10. Screens and things on faces

Drawn in the plane of the face they sit on (`examples/desk-computer/`):

- **Face plane**: `sideMatrix([0, y], 0, P, "left")` maps local `(x, −z)` onto the vertical face at `y`; glow, scanlines, marks, `<text>` and cursor draw flat inside that `<g transform>`.
- **Recess**: clip to the rounded outline in the same plane; inner sides are quads to the face moved `depth` back, shaded by facing (tops `iso-top`, sides by shade); outline `lo` on face, `faint` at back.
- **Face motion** is a transform in face coordinates (CRT power-off: scale about centre to a line, then a dot, beam line and fading dot).
- **Displayed text** is part of the object, not a label: screen type/size, cap height about 0.55 of window height, widest string ever shown (`8.88`, longest unit) fitting width with margin about a tenth of the height, clipped to the window.
- **Through an opening** (sight glass, gauge window, recess): inner walls face-to-back shaded by facing, content clipped to opening and its own outline; a bare face strip inside reads as a hole drawn on the surface. Shader behind an opening: `webgl.md`, section 5.

## 11. Shaders

Fire, exhaust, water, caustics, real lamp light and steam go in a WebGL layer *inside* the drawing, world space, same camera, between back and front SVG. `references/webgl.md` has the layer stack, camera contract, craft rules (nothing pops, no hard cut-offs, tonemap and dither, blending per theme) and verification; everything here still applies to the SVG around the effect. Its section 8 covers shipping light theme: inks solved from the colour paper should show, ink growing with light, dark physical ground per glow, hot metal/glass/sparks/flame/steam/plasma/Cherenkov recipes, and a no-WebGL fallback matching the shader.

## Detail Files

- `~/workspace/custom-skills/paket-skill-kitabedah/craft-parts-recipes.md` — section 3 in full: dimensions, tones, draw order and code for base, ruler/label, box seams, rod/gland, rails/carriage, post/clamp, knob, spring, dial, drawer, turntable, dot grid, lamp/probe. Open with `muse.read` when building parts.
- `~/workspace/custom-skills/paket-skill-kitabedah/craft-round-parts-pipes.md` — section 8 first half: meridian profiles, flange/boss/saddle/valve/volute, pipe sizes/fittings, waypoint routing, contacts/junctions. Open with `muse.read` for turned parts or pipes.
- `~/workspace/custom-skills/paket-skill-kitabedah/craft-clearance-shading-harness.md` — section 8 second half: clearance/crossings proof (recorder, settle, audit, folds, crowding), curved shading/textures, tube stripes, harness lanes. Open with `muse.read` when proving a dense/piped figure, shading curves, or routing cables.
- `~/workspace/custom-skills/paket-skill-kitabedah/craft-rejected-figures.md` — the incidents behind sections 2, 5 and 10 in full (Raptor close-ups, blind-test bench, plasma-cutter clip, flow-meter digits, dark-to-light conversions). Open with `muse.read` when reviewing against rejected faults or a rule seems arbitrary.
