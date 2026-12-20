# Kit API

Everything is in `kit/iso-kit.ts`, same API in `kit/iso-kit.mjs`. World `[x, y, z]`, z up, units ~1 px; screen `[sx, sy]` in the viewBox; paths are SVG `d` strings rounded to 0.1.

Signatures and decision rules here; long explanations in the detail files at the end.

## 1. Types
```ts
type Flat = [number, number];            // screen point
type Point3 = [number, number, number];  // world point
type Plane = [number, number];           // floor point (x, y)
interface Plan { x: number; y: number; w: number; d: number; r: number }   // rounded rectangle on the floor
interface Projection { origin: Flat; scale: number; azimuth?: number; elevation?: number }
interface SolidPaths { fill; outline; crease; top; shades: string[4]; bevel?; seamless? }
type Tone = "hi" | "mid" | "lo" | "faint";
type LineTone = Tone | "lit" | "red" | "green" | "blue";
```

## 2. Camera
- `fitProjection(points: Point3[], width, height, { pad = 24, headroom = 0, azimuth = 45, elevation = 30 })` — centres and fits the points in the viewBox; pass every extreme point (`boxCorners(plan, z0, z1)`, the tallest tip).
- `iso(point, P)` world → screen. `depthOf(point, P)` larger = nearer; sort ascending to paint back to front.
- `towardViewer(P)` floor direction at the viewer, `[cos a, sin a]`; faces whose normal points this way are visible.
- `screenRise(h, P)` screen px a height of `h` covers. `cameraOf(P)` the raw sines and cosines.

## 3. Solids
All solids are prisms: a floor outline extruded straight up.
- `slabOf(plan, z, h, P, steps = 8, bevel = 0)` rounded box (`steps` 2–4 small, 8–10 large; `bevel` 0.3–1.6 top highlight into the silhouette corners).
- `cylinder(cx, cy, r, z, h, P, steps = 32, bevel = 0)` post, puck, foot, knob, pad; 16–20 steps small, 56–72 big discs.
- `extrude(ring: Plane[], z, h, P, { convex = true, bevel })` any floor outline; concave needs `convex: false` (fill becomes faces, not a hull).
- `ringOf(plan, steps)` = `roundedPlan(plan, steps)` rounded-rect outline points; `circleRing(cx, cy, r, steps)` circle outline points.
- `insetPlan(plan, by)` shrink/grow a plan. `corners(plan, inset)` feet/screws. `boxCorners(plan, z0, z1)` for `fitProjection`. `haloOf(plan, z, h, P)` soft shadow.

`SolidPaths`: `fill` paper-coloured (hides what's behind), `shades[0..3]` visible sides by facing the light, `top` lighter, `crease` where top meets visible sides, optional `bevel`, `outline` silhouette. `solidSvg`/`<Solid>` paint in that order.

## 4. Lines on faces
`onTop(points: Plane[], z, P, closed?)` polyline on a horizontal face; `lineOnTop(a, b, z, P)` one segment; `planOutline(plan, z, P, steps)` rounded-rect outline on a face (grooves, inlays, with `insetPlan`); `ring(cx, cy, r, z, P, steps)` circle on a face (screw rings, bezels, seats); `segment(a, b, P)` any 3D segment; `rise(at, z0, z1, P)` vertical segment; `pointsAt(points, P)` projected points (screw/rivet dots); `dotGrid(x, y, cols, rows, gap, z, P)` perforations; `topMatrix(at, z, P, along = "x")` and `sideMatrix(at, z, P, "left" | "right")` lay text flat on a top/vertical face for `faceTextSvg`/`FaceText`.

## 5. Parts library
- `knurl(cx, cy, r, z0, z1, count, P, inset = 0.4)` vertical lines on a cylinder's visible half. `sideArc(cx, cy, r, z, P, steps)` visible front half of a horizontal circle on a cylinder side (seams, bands).
- `sideSeam(plan, z, P, steps = 8)` same for a box, wrapping corners onto the silhouette edges; pass the slab's `steps`, draw as `inner`. Weld/band/lid seam on a box — never a `segment` inset from corners. `ringSeam(ring, z, P)` any outline.
- `sideRing(center: Point3, r, "x" | "y", P)` circle on a vertical face (bores, rod ends, lenses).
- `coil(from, to, [cy, cz], r, turns, "x" | "y", P)` → `{ back, front }` spring halves; paint back → rod → front.
- `topTicks(from, to, step, every, edge, z, [minor, major], P, axis)` → `{ minor, major }`; `sideTicks(from, to, step, every, face, top, [minor, major], P, axis)` down a vertical face; `radialTicks(cx, cy, r, count, every, z, [minor, major], P, from = 0, span = 2π)` angle 0 to −y, clockwise from above.

## 6. Moving things
`translateAlong(P, [dx, dy, dz])` → `"translate(x y)"` moving a pre-built group by a world offset (carriages, drawers, plungers, lifts). `holdStill(element, [dx, dy])` gives every `[data-hold]` element inside the opposite translate, so a clip stays put while its group moves — call with the same offset whenever you move an item holding a `G.rodOut` clip. `axisVector(P, [1, 0, 0])` screen vector of one world unit (pointer → world movement). Rotation about z can't be a screen transform: rebuild the rotating paths each frame/step (cheap for a needle or small part).

## 7. SVG strings (framework-free)
Full detail: `kit-core.md`.
- `solidSvg(paths, { tone = "hi", crease = "faint", halo, lit, flat, className, inner })` — `inner` sits just before the outline (seams under the silhouette stroke); `paths.seamless` adds `data-seamless` so tone sheets show no hairline seams.
- `lineSvg(d, { tone = "lo", dotted, dashed, flow, className, free })` — `free: true|"start"|"end"` (`data-free`) is the only end allowed to stop on a bare face; all others must land on something.
- `dotsSvg(points, { size = 0.5, tone = "mid", pulse })` points may carry opacity `[x, y, 0.4]`. `fadedSvg(list, style)` opacity-grouped `[{ d, alpha }]` lines. `fadeLineSvg(points, { fade, tone, className, stops = 6 })` a line fading out at its ends; ramp under a quarter turn.
- `wireSvg(from, to, { via, tone, dotted, dashed, flow, ends, size = 1.2 })`, `faceTextSvg(transform, text, { size = 3, tone = "mid", anchor })`, `groupSvg(children, { class, transform, "data-part" })`, `figureSvg({ width, height, label, body, standalone, className })` (`label` = accessible description).

## 8. Card and page
Full detail: `kit-core.md`.
- `plateHtml({ fig, title, hint, readout, keys: [{ mark, label }], caption, body })` the card; `mark` ∈ `raised, flat, lit, edge, dim, dotted, dashed, red, green, blue`; readout carries `data-readout` for live code.
- `pageHtml({ title, theme = "dark", body, script, width = 650 })` standalone document, `ISO_CSS` inlined (`kit/iso.css` is the same text).
- `scripts/inline-kit.mjs`: `kitScript()`, `glScript()`, `turnScript()` inline kit/WebGL/3D runtime (`kitScript() + glScript() + live`; `glScript()` alone if no kit call). Never redeclare `smooth`/`burst`/`settle` in live code.

## 9. React components
Full detail: `kit-core.md`. `kit/react/draw.tsx` (server-safe): `<Solid paths tone crease halo lit flat className inner />`, `<Line d tone dotted dashed flow free />`, `<Wire from to via tone dotted dashed flow ends size />`, `<Dots points size tone pulse />`, `<FaceText transform size tone anchor>`, `<IsoFigure width height label>`, `<Plate fig title hint readout keys caption>`. `kit/react/live.tsx` (`"use client"`): `useReadout()` → `{ anchor, say }`, `useLoop(tick, running)` → `kick()`, `follow(current, target, dt, seconds, calm)`, `spring(state, target, dt, stiffness, damping, calm)` (true when settled), `useEased(target, seconds)`, `useInView(ref)`, `useStillness()`, `asksForStillness()`, `Stage` (adds `data-inview`).

## 10. Round parts on any axis (`kit/lathe.mjs`)
Full detail: `kit-lathe.md`. `import * as G from "../../kit/lathe.mjs"`. Turns a profile around any axis (bells, flanges, valve bodies, volutes, angled actuators); returns `SolidPaths`, so `solidSvg` paints it.

**Frames** `{ o, a, u, v }`; a point is `(s, r, angle)`. `frameAlong(o, a)` chooses `u`/`v`; `frameOf(o, a, u, v)` makes angles mean something. `pointOf(F, s, r, angle)`, `radialOf`, `tangentOf`, `angleToward(F, direction)`.

**Meridian** = `[s, r]` points; `[s, r, 1]` smooth ring (no crease), turning smooth shading on (`"auto"` default; `false` out, `true`/`{ rows }` force, `{ slope }`/`{ slope, radius }` analytic). Unsmoothed tone staircases. `smooth: true` fits one monotone Hermite for normals, tones, silhouette, hull; `{ slope }` analytic normals (sample densely), `{ slope, radius }` also surface (what `bandsOf` passes). **Hand-typed knots are not a curve** — larger curved bodies get analytic profiles; `wobble` flags the rest. Result `seamless`.

- `lathe(meridian, F, P, { steps, fill = "auto", hole = null, bevel = 0, rims = "all", smooth = "auto", waist = 0.5 })` — `fill: "auto"` hull unless the silhouette lies >`waist` px inside it and is unbroken; `"surface"`/`"hull"` force, `"facets"` visible facets only (concave/open). `hole: [s, r]`, `bevel` from a closed cap, `rims: "all"|"none"|"first"|"last"|"ends"`.
- `solidOf(profile, F, P, options)` closes to the axis — the usual turned part. `disc(s0, s1, r, F, P, options)`, `ringBand(s0, s1, rIn, rOut, F, P, options)`, `sphereOf(centre, r, P, { steps = 48 })` exact smooth ball (~3 KB vs ~9 KB turned; keep `rows` low on small parts).
- `bandsOf(profile, cuts, F, P, { slope, radius, steps, rows = 6, rims = "none", fill = "auto", samples = 72 })` cuts one curved body into depth-sortable bands sharing one normal field and surface. Returns `{ bands, sidesOf, radius, slope, steps, s0, s1 }`; band `{ s0, s1, profile, paths, outline, seam }` (`seam` into `inner`, `profile` recorded via `A.solid`). `sidesOf(from, to, { ends, count })` → `{ d, points }`, both edges as one path over the bands. Never hand-build bands from `bandOfProfile` chords: tones step, outlines kink.
- `profileCurve(profile, { slope, radius })` → `{ s0, s1, radius(s), slope(s) }`, throws if `s` doesn't rise. `outlineOf(meridian, F, P, {...})` fill+outline only. `softOf(meridian)`. `stepsFor(radius, least, most, scale)` facet count (facets set tone fills only). `saddleOf(F, a, start, s1, P, { steps })` pad from curved host to flat face (`saddleStart(R, a, angle)` for a perpendicular host) — seat flanges on it where a flat flange would leave a rim gap. `prismOf(F, polygon, s0, s1, P)`, `stadium(r0, r1, offset)`, `silhouetteOf(profile, F, P, {...})` / `silhouettePoints(...)` side edges as path / audit points (pass analytic `slope`).

**On round surfaces** (visible side; `slope` = `dr/ds`): `arcOf(F, s, r, P, { slope = 0, steps, least = 0.02, inward = false, from, to, trim = 0.3 })` ring arc — draw via `inner` or seam caps notch the silhouette; `circleOf(F, s, r, P, steps)`; `ribsOf(F, s0, s1, r, count, P, { phase, twist, least = 0.12, r1, fade, seams })` (`fade` → `fadedSvg` list; `seams: true` shares one `s`); `rodOut(F, from, to, r, P, { stroke, ... })` → `{ paths, clip, from, to, stroke, reach }`, clip + `holdStill` + record `A.slide`; `spokesOf(F, s, r0, r1, count, P, {...})`; `dotsOf(F, s, r, count, P, { phase, slope, least = 0.08, all, fade })` (prefer `fade: [0.04, 0.42]`); `fadeOf`, `facingOf(F, angle, P, slope)`.

**3D paths:** `fillet(points, radius, perArc = 7, { P, tube, margin = 1.3 })` (with `P`+`tube` bends grow so edge-on bends don't fold; viewer-facing ports still need long legs or an elbow), `resample`, `pathLength`, `cut`, `pointAlong`, `tangentAlong`, `spiral(F, s, r0, r1, a0, a1, steps)`, `arcPoints(F, s, r, a0, a1, steps)`. **Camera/vectors:** `viewOf(P)`, `lightOf(P)`, `scaleOf(P)`, `toneOf`, `bandOf`, `hullOf`, `runsOf`, `dot3/add3/sub3/mul3/len3/unit3/cross3/lerp3`.

## 11. Pipes, tubes and cables (`kit/tube.mjs`)
Full detail: `kit-tube.md`. `import { tubePieces, tubeSvg, runsOf, crossingsOf } from "../../kit/tube.mjs"`.

`tubePieces(points3, radius, P, { maxLength = 30, spacing = 2.2, closed = false, breaks = [], gaps = [], caps = true, stripes = "auto" })` splits a route into depth-sortable ribbon chunks (body, shine, shade, edges; overlaps and stripe overruns hide joints). `radius` may be a function of `t`. `breaks` force chunk ends; `gaps` are spans hidden by a collar/clamp/valve, ends flat with elliptical caps (route ends too unless `caps: false|[start, end]`). Returns `[{ mid, body, shine, shade, edges, wide, points, radii, ends, from, to }]`. `rings: { pitch = 3, twist = 0, cross = false, fade = [0.1, 0.55], phase = 0, steps = 16, tone = "lo" }` adds braid/corrugation/wrap continuous through joints (`ringsSvg(rings, tone)` draws them alone). `tubeSvg(piece, { tone = "hi" })`; `.tb-*` fills in `ISO_CSS`. `runsOf(total, gaps)` drawn spans; `crossingsOf(points, centre, axis, radius)` clamp crossings → gaps.

Draw pieces at key `G.dot3(piece.mid, G.viewOf(P))` (`maxLength` 6–18 weaving, 400 flat ring; dense figures: `orderKeys`). **Anything wrapping a pipe splits it** — gap at every collar/band/bellows/clamp/valve. Raptor `pipe()`: fillet 2.6×r, collars first as `gaps`, record chunks/runs, collars `owner`-ed; `cable()` ends on a dot or shell; viewer-facing ports leave via an `elbow`, ends may be a `coupling`; both take `free: [start, end]`.

## 12. The audit (`kit/audit.mjs`)
Full detail: `kit-audit.md`. `import * as A from "../../kit/audit.mjs"`.
```js
const R = A.recorder(P, { order: STAGGER, spring: SPRING });
R.put({ piece: "base", at: centre, bias: 0.1, svg, shapes: [R.solid(A.slab(plan, 0, 6, { name: "base.plate" }))] });
R.route("base.cable", route, 0.6, { piece: "base", gaps, limp: true });
A.settle(R, P); R.items.sort((a, b) => a.key - b.key); A.auditOrExit(R, P, { crowd: [] });
```
`node build.mjs --audit` exits non-zero on failure (no flag: returns at once; no `order`: rest only). Catches pipes through things in every explode frame, floating/sunk/hanging parts, screen cusps, bends on another outline, dangling ends, wrong overlap order. Never sees line markup — run `scripts/lines.mjs`. Raptor: keys ~1 min, audit ~3 min.

- `recorder(P, { order = [], spring = {}, ground = grounded })` → `{ items, solids, tubes, routes, put, solid, route, nameFor }`. `put({ at, bias, key, name, piece, move, ride, shapes, ... })` key `dot3(at, V) + bias` unless `key` given. `route(name, points, radius, { owner, touch, bundle, limp, gaps, closed, ends, rims, free, piece, move, ride })`. Feed it the page's own `order`/`spring` so audit and page can't drift.
- `settle(R, P, { states, skip = sameRun, ... })` every build, sort after. `audit(R, P, { allow, crowd, cover, ground, frames, apart })`, `auditOrExit(R, P, { flag = "--audit", ... })`, `explodeStates(order, spring, { uniform = 10, stride = 4 })`, `sameRun`, `grounded` (`ground: true` or `stand.`), `keyAt`, `labelOf`, `cameraBasis(P)` → `{ R, D, V }`.
- **Shapes** (everything drawn, world units): `solid(F, profile, { radius, ...meta })`, `lathe(F, meridian, {...})` traced along the drawn curve, `body(F, polygon, meta)`, `disc`, `ring`, `box`, `orientedBox`, `slab(plan, z, height, meta, steps)`, `extruded`, `cylinder`, `prism(F, polygon, s0, s1, meta)`, `ball(at, r, meta)` (`meta.flats`), `tube(points, radius, meta)`, `slide(F, from, to, r, meta)` on the moving item, `traced`, `moved`, `sdf`, `boundsOf`. Record static layers too (Raptor stand owned by `stand.frame`).
- **`meta`:** `name` (prefix-matched), `owner`, `touch`, `bundle`, `joined`, `limp`, `anchor: false`, `fitting`, `seated`, `cut`, `curve`; tube runs also `tips`, `tipAxes`, `tipRims`, `free`, `offset`, `total`.
- **States:** `uniformStates(10)`, `springStates(order, {...})` replaying the page's springs, `reversalsOf(order, stagger)` (8 ms either side of each boundary — the bad windows), `prefixStates(order, { shares })`; shares non-increasing, so coarse sampling misses pass-throughs. `shareOf`, `offsetOf`.
- **Checks:** `overlapsOf`, `orderKeys` (loop drops weakest rule; mutual pairs `cycles`), `depthOrder`, `clearances`, `mountsOf`/`terminals` (rim >0.15 off mount), `looseEnds`, `supports` (sunk >0.5, `hanging`), `solidClearances`, `seats`, `selfOverlaps`, `wobble`, `folds`, `crowding` (+ `slenderOf` rods as lines), `coverage` (<0.6 stand-in). `report(result)`, `failures(result)`.

## 13. The WebGL layer (`kit/gl.mjs`)
Full detail: `kit-webgl-turn.md`; craft in `references/webgl.md`.
- `GLSL_ISO` prelude: uniforms `uCanvas, uView, uOrigin, uK, uCam, uTime`; `viewOf, project, towardViewer, rayOf, pixelOf, lightDir, onFloor, onWallX, onWallY, hash12, hash13, noise2, noise3, fbm2, fbm3, window, tonemap`. Never redefine them.
- `rayOf(vb) + t·towardViewer()` is the pixel ray (larger `t` nearer). `pixelOf()` world units per canvas pixel (÷`uCam.z` floor, ÷`uCam.w` wall).
- `glCamera(P)` → `{ origin, k, cam }`. `glLayer({ canvas, fragment, view, camera, uniforms = [], fixed = {}, extensions = [], maxRatio = 1.5, onError })` → `{ gl, extensions, set, draw, clear }` or `null`.
- JS `smooth(a, b, x)`, `burst(age, rise, fall)`, `settle(state, target, dt, seconds, calm)` spring on `{ x, v }`.
- `GLSL_TURN`: `uGroupX/Y/Z/T`, `toGroup/toWorld/dirToGroup/dirToWorld`, `uCoverEdge[60]`, `uCoverCount[6]`, `coverOf(vb, soft)`; 70 uniform vectors; defines `toWorld`. `glslPose(Name, prefix)` per group via `TURN.poseUniforms`.
- Uniform values: number, 2–4 array, longer array/`Float32Array` → uniform array. No ints/matrices/samplers (bind via `layer.gl`); unknown names skipped.

## 14. Tools
Full detail: `kit-core.md`. `scripts/capture.mjs` screenshots (WebGL on, SwiftShader; `--times`, `--key`). `scripts/drive.mjs` scripted Chrome sessions (`--no-webgl`, `--preload`; `["lines"]`, `["turn", value, group?]`, `["orbit", ...]` angle sheet). `scripts/lines.mjs` line ends must land on a stroke/dot/outline or under a fill (`--out`, exit 1). `scripts/inline-kit.mjs` `kitScript/glScript/turnScript`. `scripts/turn-check.mjs` 3D fidelity/order/pops/lines/perf, planted control first; `scripts/turn-bench.mjs` emit/order CPU over 360 angles.

## 15. Turning groups (`kit/turn.mjs`, `turn-build.mjs`, `turn-audit.mjs`)
Full detail: `kit-webgl-turn.md`; guide `references/3d.md`.
```js
import { turning, separate, gjk } from "../../kit/turn-build.mjs";
import { TURN, TURN_CSS } from "../../kit/turn.mjs";
import * as TA from "../../kit/turn-audit.mjs";
```
- `turning(P, { recorder, scale = 1 })` → `T`: `T.group(name, { parent?, turn|slide|hinge|free })`, `T.layer(name)`, `T.stack(names)`, parts `T.prism/round/lathe/ball/tube/fixed/plane/billboard/split` (options `{ name, group, layer, tone, crease, lit, material, owner, details }`), `T.build({ statics, poses, verify, strict })` → `{ svg, data, css, report, layerSvg, verify, planesByName }`, scene on `T.parts/groups/layers/routes/data/built`. `details`: `seams, ribs, bolts, dots, rings, rules, bevel`. Materials `gold, chrome, steel, gunmetal, rubber, brass, copper`. `separate(A, B, hints)`, `gjk(A, B, warm)` → `{ n, d, margin }`.
- `TURN.mount(stage, data, { onHold, onFrame, follow })` → controller (`set, render, angleAt, values, pose, detach, anchor, cover, order, orderIndex, events, stats, frames, cams, scene, destroy`), installs `window.__isoTurn`. Also `TURN.cover/poseUniforms/anchor/floorOf/rotation/quat/compose/materials/materialCss/css`, `TURN_CSS`, pipeline `TURN.camera/poses/cams/prepare/emit/order/frame/gjk/disjoint/q/levels`.
- `TA.orbitOrExit(T, R, P, { flag = "--audit", sweep, clips, poses, crowd, cover, fittings, quick, only, log })` — `turn audit passed` only for a full run. `TA.orbit`, `TA.orbitReport`, `TA.orbitFailures`, `TA.posed`, `TA.eventsOf`.

## Detail Files

- `~/workspace/custom-skills/paket-skill-kitabedah/kit-core.md` — sections 7, 8, 9, 14 in full. Open with `muse.read` for an exact SVG/card/React/tool option or trap.
- `~/workspace/custom-skills/paket-skill-kitabedah/kit-lathe.md` — section 10 in full: smooth modes, row sampling, `bandsOf` example, traps. Open with `muse.read` for turned parts.
- `~/workspace/custom-skills/paket-skill-kitabedah/kit-tube.md` — section 11 in full: chunking, gaps, caps, rings, `pipe()`/`cable()`. Open with `muse.read` for pipes and cables.
- `~/workspace/custom-skills/paket-skill-kitabedah/kit-audit.md` — section 12 in full: shapes, `meta`, states, every check and its bug. Open with `muse.read` to wire or interpret the audit.
- `~/workspace/custom-skills/paket-skill-kitabedah/kit-webgl-turn.md` — sections 13 and 15 in full. Open with `muse.read` for an exact WebGL or turning signature.
