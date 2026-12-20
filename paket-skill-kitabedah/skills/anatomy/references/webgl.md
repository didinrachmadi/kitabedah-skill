# WebGL inside the drawing

Put a shader effect (fire, water, light, glow) inside an isometric figure so it reads as part of the same object, through the same camera. Shipped examples: `examples/raptor-engine/` (plume, shock, splash, steam) and `examples/ripple-tank/` (caustics, shadows, rippled water); read their `live.js` beside this page.

The user loved the first shader figure but noticed its colour changed instantly between phases, as if cut. The bar: **nothing pops, nothing is cut, everything sits in the drawing's perspective.** Incidents, constants and full code are in the detail files at the end.

## 1. When a shader earns its place

For what lines can't draw: emitted light, fire and exhaust, water, caustics, soft lamp shadows, smoke, steam — continuous fields that are the subject or what it does. Not for solids (parts, edges, ticks stay SVG; never draw a part SVG could draw), decoration (if deleting it leaves the explanation intact, delete it), or what SVG shows well (a glowing LED is a `lit` dot).

The SVG must read alone, with a fallback for every shader body (8.5). Ripple crests/nodal lines are SVG (`patternOf`), clipped to the tank shadow, hidden under `.rt-stage[data-gl]` when WebGL runs.

## 2. The layer stack

No depth test against SVG, so order layers: in one `position: relative` stage, same viewBox — back SVG (what the effect covers; `k.figureSvg`, `role="img"`, label), canvas (`position:absolute; inset:0; pointer-events:none`), front SVG (what covers it; `aria-hidden`).

Per part ask: **covered by the effect, or covering it?** If both: split the art into pieces per layer/slot; model a simple shape (box, cylinder, torus) in the shader as an occluder; or split the effect onto a second canvas above the front SVG, an analytic proxy routing each sample to one canvas (weights `1 − f`/`f`, drawn once, proxy generous). Two effects at two heights get two canvases at two depths. The Raptor's six layers and ripple tank's five are in `webgl-layer-api-examples.md`.

```css
.fx-stage { position: relative; touch-action: pan-y; }
.fx-stage > svg, .fx-stage > canvas { display: block; width: 100%; height: auto; }
.fx-stage > .fx-layer { position: absolute; inset: 0; height: 100% !important; pointer-events: none; }
.iso:not([data-theme="light"]) .fx-gl { mix-blend-mode: screen; }
```

Screen only brightens: a canvas that must darken what it covers (ripple water tinting paper) stays normal premultiplied in dark too. Front SVG taking hover gets `pointer-events: none`, its items `visiblePainted`.

## 3. The camera contract

`kit/gl.mjs` prepends `GLSL_ISO`; don't redefine its names. Uniforms: `uCanvas` (device px), `uView` (viewBox `[W,H]`), `uOrigin`, `uK` (screen units per world unit; `glCamera(P).k` = `scaleOf(P)`), `uCam` (`sinA, cosA, sinE, cosE`), `uTime`. Functions: `viewOf(gl_FragCoord.xy)` (device px → viewBox, flips y); `project(p)` (world → viewBox, identical to `iso()`); `towardViewer()` (unit 3D view direction `(cosA·cosE, sinA·cosE, sinE)` — not the JS 2D `towardViewer(P)`); `rayOf(vb)` (point under `vb` on the camera-facing vertical plane through the origin; `rayOf(vb) + t·towardViewer()` is the pixel's ray); `pixelOf()` (world units per canvas pixel, `(uView.x/uCanvas.x)/uK`); `lightDir()` (= `lightOf(P)`, agreeing with SVG tones); `onFloor(vb,z)`, `onWallX(vb,x)`, `onWallY(vb,y)` (point on that plane under the pixel); `hash12/13`, `noise2/3`, `fbm2/3`; `window(x,a,b,soft)` (1 inside `[a+soft,b−soft]`, 0 outside `[a−soft,b+soft]`); `tonemap(c,exposure)` = `1−exp(−c·exposure)`, never `clamp`.

`onFloor`/walls round-trip exactly with `iso()`, registering shader content to SVG lines. **Build in world space**: a screen-space effect floats, runs through the deck, or ignores camera changes; screen sizes come only from world units × `uK`. Antialias in world units — `pixelOf()`, divided by `uCam.z` (sinE) for floor depth, `uCam.w` (cosE) up a wall — softening registered edges ~`0.7*px`. Under refraction, widen by the shifted point's `fwidth` footprint (detail file).

## 4. Ray-marching in the iso camera

Orthographic, uniform scale, orthonormal projection rows. Every pixel is a ray `p(t)=p0+t·V`, `V=towardViewer()`, `p0` any point under it (`onFloor`/`rayOf`); larger `t` is nearer. Screen distance ÷ `uK` is the exact perpendicular distance from ray to world point, so spherical flash/shock/glow from that distance is world-correct; closest approach `tc=dot(C−p0,V)`. Behind an occluder at `tLow`, a Gaussian at `tc`, width `sigma`, is visible by `1/(1+exp(2.41·(tLow−tc)/sigma))` — soft but geometric.

Marching a volume: find the first opaque hit (floor + SVG heightfields; only `t>tLow` is air); bound with a simple shape, every term windowed to zero before the bound (bound = optimisation only); dither samples, `t=ta+(i+hash12(gl_FragCoord.xy))·dt`; normalise each term by its chord so centre brightness is step-count independent (vertical-axis Gaussian radius `σ`: weight `dt·cosE/(σ·1.772)`). A uniform cylinder projects sqrt-shaped and loses its edge: dark adds a limb shell; light weights toward the axis instead (8.4). Thin discs stay analytic (exact ellipse; Mach disks); thin spherical shells are limb-brightened — square the normalised profile or they read as milky bubbles.

## 5. Registering shader content to the SVG

- **Same numbers:** SVG plans/heights via `DATA` → `fixed` uniforms; same rounded rectangles via signed-distance `sdRect`, so lit corners end on drawn radii.
- **Same plane:** evaluate on the content's plane (`onFloor` paper/water, `onWallX/Y` glass). Never screen offsets.
- **Through an opening, masked twice:** content behind a sight glass/window/recess/gauge face is masked in its own plane × the opening in the opening's plane. One mask spills past the rim and leaves bare body inside. Recess inner walls go in the front SVG, shaded by facing (`craft.md` §10), so the offset reads as wall.
- **Only the deviation moves:** refraction applies only the difference from rest, lining up at rest; fade shifts to zero near anything drawn over them.
- **Heightfields match the lathe:** same radii/heights as the SVG profile; hard edges only at real silhouettes.

Check at 4× (§9); ink meeting a stroke in light at 8–16× (8.6).

## 6. API and a minimal page

```js
import { GLSL_ISO, glCamera, glLayer, smooth, burst, settle } from "../../kit/gl.mjs";
import { kitScript, glScript } from "../../scripts/inline-kit.mjs";
```

`glCamera(P)` → `{origin,k,cam}` (Node and browser; put in page `DATA`). `glLayer({canvas, fragment, view, camera, uniforms=[], fixed={}, extensions=[], maxRatio=1.5, onError})` compiles `GLSL_ISO+fragment` in a premultiplied WebGL1 context: `view` is viewBox `[W,H]`, `uniforms` names per-frame values, `fixed` is set once (geometry, theme), `extensions` enabled where supported and prepended. Returns `{gl, extensions, set, draw, clear}` or `null` without WebGL/on compile failure (`onError`, default `console.error`, gets the log). `set` sets without drawing; `draw(values,time)` resizes to CSS box × `min(maxRatio,devicePixelRatio)`, sets camera/`uTime`/`values`, draws one triangle; `clear` clears only if drawn. `smooth`/`burst`/`settle` are the envelopes uniforms ride on (§7, `motion.md`); `settle` returns true while moving. `glScript()` is `kit/gl.mjs` export-stripped, inlined after `kitScript()` — use its names, don't redeclare.

Uniform values: number, 2–4 array (`vec2`–`vec4`), or longer array/`Float32Array` via the typed `uniform{1,2,3,4}fv` matching the declared array. No ints/matrices/samplers through these calls; a `sampler2D` reads unit 0, so bind textures on `layer.gl` (one per layer/context). Unknown/optimised-away names are skipped. Fragments write **premultiplied** `gl_FragColor`; canvas must match the SVG box and aspect (`viewOf` assumes uniform scale). Full minimal page is in `webgl-layer-api-examples.md`; its loop stops once settled, animated fields run only while active and visible.

## 7. Craft rules

Bugs, numbers and exact fixes: `webgl-craft-incidents.md`.

**Nothing pops.** Every uniform rides a smooth envelope; never 1 in a frame. One-shots use `burst(age,rise,fall)`, 50–90 ms attack, whole-card flashes low. Phase changes crossfade by the physical quantity, not a phase flag. Colour gets its own slow `settle`; brightness is separate, falling monotonically as hue rises; springs critically damped, neighbours rechecked after changing one. Fade-out brightness only falls: freeze glow at shutdown, scale only by falling quantities. One-shot flags belong to the event. Changes travel through the medium (new wavelength spreads from its source at group speed, from recorded history) with phase continuous, needing no amplitude damping to hide. First light fades in; in light it only brightens, emitter ink only grows.

**No hard cut-offs.** Every term reaches zero before any `if`, bound, plane or canvas edge (`if` only where provably ~0); last rows/columns read exactly 0. Cell noise: `offset+wobble+radius+tail` under half a cell, or test 3×3 neighbours. Radial noise via `noise3` of direction, not `atan`. CSS radial gradients use `circle closest-side`.

**World space.** Shock is a sphere hit at two roots (below-ground hidden softly, limb-weighted, proxy-routed), not a 2D circle. Splash/haze respect shader occluders (torus, opaque boxes).

**Blending.** Dark light-only canvases: `screen`, premultiplied, alpha = largest channel; darkening canvases normal. Light: always normal, ink solved from paper colour (§8). Glow outlines over a shader: own overlay SVG, screen in dark, at the exact lip; in light the rim is ink. Front-passing steam splits by proxy (§2).

**Tonemap/dither.** `tonemap`, never `clamp`; ±1 LSB animated triangular dither after it, gated so empty pixels stay 0, else 8-bit staircases. Fade waves whose projected wavelength falls below 2.5–5 device px, else moiré.

**Render only while it matters.** Ratio capped 1.5; draw while active, clear/stop below 1e-3, stop offscreen, redraw on resize. A never-resting effect draws alone — SVG work only while it changes, reduced rate if slow. Gate costly terms on uniforms (free when off).

**Reduced motion:** jump to steady state, freeze `uTime`, zero events, redraw only when uniforms' JSON changes, still respond to input. **Fallback:** guard `null`; mark stage `data-gl` so CSS swaps fallback/shader.

## 8. Light theme

Light ships: design for paper, don't convert dark glows. The Raptor's light plume (hue × fixed dark red, alpha = brightness, hottest = darkest, "red ink smoke") is the anti-pattern. The ripple tank's grey ink is the model for non-glow light: crests near paper-white, troughs kit greys, only the change from flat water. Ramps/constants/fault table: `webgl-light-inks.md`, `webgl-light-recipes.md`.

### 8.1 Ink on paper

Normal-blended, premultiplied, never `screen` (white over white). Nothing outshines paper, so light reads by **saturation and local contrast**: saturated body, pale near-white core, coloured rim; lit surfaces take a capped-alpha tint; the holding volume is darker for a physical reason (soot, refractory, deep water, shadow), never a black box.

**Design the seen colour, then solve the ink.** Ramp energy → colour over white, invert compositing over white (`rgb+(1−a)`):

```glsl
vec4 inkFor(vec3 seen,float cover){
  vec3 absorbed=1.-seen;
  float a=max(max(absorbed.r,max(absorbed.g,absorbed.b)),cover);
  return vec4(vec3(a)-absorbed,a);
}
```

`cover` floors alpha at the hot end, else the pale core is transparent, lines show through, and it reads as a hole. `vec4(colour·a,a)` also works; `inkFor` guarantees the seen colour. **One ink per kind of light**, separate accumulators stacked back-to-front with `over(top,under)=top+under*(1.-top.a)`: emission (alpha to .96–.97), surface tint (cap .5–.8), haze (`1−exp(−density·k)`), sparks on top. Inking the summed energy loses hue separation and the pale core. Finish: clamp `rgb≤a`, dither premultiplied rgb+alpha gated by alpha, edges 0, tonemap before the ramp.

### 8.2 Ink grows with light

**Fade finished ink once:** scaling premultiplied ink is an exact monotonic crossfade from bare paper; build inks unfaded, fade only the result, else first light goes pale then dark. **Fade glow by energy and alpha together** (alpha-only greys; energy-only runs down the ramp). **Hue at steady brightness:** divide by lit strength, blend by energy share, tie alpha to energy, match ember ink at low cover — else cavities darken as fire dies. **Hand-offs are premultiplied mixes**, copies gated from each other's terms. **Multiplying envelopes can rise in a fade:** freeze first-light growth while falling. Fallback handover exact (8.5).

### 8.3 A ground for the light

A glow on white alone is a stain. Cavities take a darker SVG token set (all four shades, keeping form; `inherit` in dark), `color-mix`ed toward the light's hue by a loop-written variable so ground warms live without WebGL. Shader-painted ground reads the token via a probe's computed fill as `fixed`, never retyped. Surrounding light is a long-tail tint — too-fast falloff leaves vessels grey. **No bloom in empty air** (halo round an airborne stream smudges paper); rim inside the body, tint on reached surfaces. **Light lands only where the source can see:** true occluder geometry, crossfading as the source moves.

### 8.4 Recipes by phenomenon

Hot bodies: dull red → orange → yellow → near-white, no other order (red toward white is salmon; no temperature looks like that). One stop table in the model, compiled to GLSL, shared with the fallback. Constants in `webgl-light-recipes.md`; shapes:

- **Molten metal/steel:** index by brightness temperature; alpha opens at visible glow from ground tone; cooler darker rim; cream core only hottest centre ("cream core, orange skin"); dark oxide skin grows on cooling.
- **Glass:** alpha luminance-gated; cherry → red → orange; pale core where emission peaks, not fixed radius; cool skin only recedes.
- **Sparks:** saturated head, darker cooler tail, pale only youngest third; ≥~1.25 device px wide or diagonals bead; vanish over hotter emitters; depth-fade behind jets.
- **Flame/exhaust:** axis-weighted saturated body, limb mantle cut, raggedness outer only, pale core at nozzle fading along length; ink cross-section peaks on axis. Dry jet faint blue; shock diamonds faint cream lenses.
- **Smoke/steam:** light grey by self-shadow, no glow ink over cloud; warm to pale amber near heat. Quench puff: `burst` climbing, clearing rim, widening, thinning in a shared window.
- **Plasma/Cherenkov/arc:** saturated body, pale core, floored alpha over darker cavity/tinted water; compress above-critical pulses; surface/hall tints separate weaker inks.

### 8.5 SVG and fallback in light

Theme chosen at build, read from nearest `[data-theme]`, passed `fixed` as `uLight`; gate light changes on it, dark unchanged. No colour literals — tokens, light + dark override; shader matches via probe (8.3). Nested themes: `:not([data-theme="dark"])` matches through a light page round a dark plate — dark rule last at equal specificity, or key on the plate.

Fallback: multiply saturated tints, normal-blend pale cores, same ramp as shader, saturated tokens not pale opacity. Shape changes crossfade, weights summing to 1, on the shader's eased parameter. Nothing gapped under translucent ink — fill the face. **Exact handover:** ink rising by `u` against fallback fading `1−u` dips paler mid-way; fallback opacity is `(1−u)/(1−u·α)`. Every shader body has a fallback; where it moves, rebuild it from the same history the shader reads.

### 8.6 Where ink meets a line

Canvas over 0.6 px strokes: misregistration shows as pale gap or colour over the stroke. Stop ink at the stroke's inner edge, half line weight in (0.3 vb; measure computed width), pad tints likewise. Never clear ink at an unstroked crease — draw it in ink, wide enough not to dot. Supersample disagreeing neighbouring rays. Bodies entering frame may screen-fade from the edge, edge itself 0.

### 8.7 What reviewers saw

The symptom → cause → fix table ends `webgl-light-inks.md` (ink-smoke, hollow flame, salmon, dirt sparks, halo stain, pale fringe, washed fallback…). Check against it before review.

## 8b. Shaders on a turning group

3D parts move as rigid groups (`3d.md`, beside this file). **Anchor to a part:** `controller.anchor(group,restPoint,restDir)` per frame as uniforms (LED, flame, spark source). **Anchor to a surface:** `glslPose`/`GLSL_TURN` + `TURN.poseUniforms`, evaluating in rest-world coordinates (oil, texture, scorch turn with it). **World stays world:** smoke/sparks/oil emit at the anchor, integrate in world. Front canvases mask ink by later-painted parts (`TURN.cover` → `uCoverEdge/Count`, `ink*=1.-coverOf(vb,.7*px)`, silhouettes +0.3 vb to the stroke); read `MAX_FRAGMENT_UNIFORM_VECTORS`, fallback below 128. Back canvases between live layers need no masks — receiving surface in its own layer under coverers. Moving-part fallbacks are `T.billboard` in viewBox px: scale world sizes by `G.scaleOf(P)`, check `--no-webgl` at 4×.

## 9. Verify

`scripts/drive.mjs` for motion, `capture.mjs` for stills; usage in `verify.md` beside this file, procedures in `webgl-turning-verify-performance.md`.

- **Contact sheet across transitions** (start, phases, steady, stop), clock slowed (`["slow",0.05]`; `--preload` `__driveSpeed` from frame one), waiting on readout conditions, idle tour held off (wall-clock timer).
- **Numbers:** uniforms/mean RGB read in the draw's own task (`preserveDrawingBuffer` off), per frame; hue/luminance monotonic through phase changes bar bursts.
- **Edges 0:** last 10 rows/columns, every phase.
- **Light:** log ink per region across first light/phases/fade-out — follows the physical quantity, no hump/dip; centre/rim ramp probes (order above, rim cooler); cross-section peaks on axis; dark baseline and dark-plate-on-light-page, ±WebGL.
- **Crops:** 2×/4× at every SVG meeting (rims, lips, edges, bands, corners, occluders, openings on all sides), 8–16× ink-to-stroke in light; compare front-SVG/canvas hidden.
- **Fallback** `--no-webgl`: no `data-gl`, reads both themes, same inks/ground/bodies, no first-light dip. **Reduced:** one representative still. **Console clean.**

## 10. Performance

Cost ≈ pixels × samples. Measure on a real GPU (log `RENDERER`; headless may be SwiftShader) before exceeding the examples; cut samples, then `maxRatio`. Bound marches, start at ground hit, gate terms on uniforms. Two canvases = two passes; clear empty ones. Don't animate `uTime` unneeded (move only phase; reduced frame truly still). Idle stops the loop — 60 fps doing nothing is a bug.

## Detail Files

In the package root, `~/workspace/custom-skills/paket-skill-kitabedah/`; open with `muse.read` when the case applies.

- `webgl-layer-api-examples.md` — fallbacks, both-ways parts, Raptor/ripple stacks, refraction footprint, full minimal page. Ordering multi-canvas stacks, wiring `glLayer`.
- `webgl-craft-incidents.md` — §7 bugs, numbers, exact fixes. Pops, cuts, banding, loops that won't rest.
- `webgl-light-inks.md` — §§8.1–8.3, 8.5–8.7: ramps, cover floors, monotonic ink, cavity tokens, handover, strokes, fault table. Designing/diagnosing light shaders.
- `webgl-light-recipes.md` — §8.4 stop tables, temperatures, alphas, formulas per phenomenon.
- `webgl-turning-verify-performance.md` — §§8b/9/10 procedures and measured costs. Turning shaders, verifying, budgeting.
- `kit-webgl-turn.md` — `kit/gl.mjs`/turning API tables, exact signatures.
- `verify-light-shaders.md` — ink-measurement hook for light verification.
