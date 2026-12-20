# Verify

Look at the figure as a demanding reviewer would, before anyone else does. Rendering is cheap; guessing is expensive.

## Capture
`scripts/capture.mjs` starts its own headless Chrome (set `CHROME_PATH` if it can't find one), loads a file or URL, and clips to `.iso-plate` by default. It prints the readout, console errors/exceptions, and whether the page scrolls sideways.

```sh
node scripts/capture.mjs page.html --out shots/desk.png                         # desktop 1440, dpr 2
node scripts/capture.mjs page.html --out shots/phone.png --width 390            # phone
node scripts/capture.mjs page.html --out shots/tour.png --times 1200,2400,3600  # motion: extra shots over time
node scripts/capture.mjs page.html --out shots/joint.png --zoom 200,80,220,170  # close-up at 4x, in card px
node scripts/capture.mjs http://localhost:3000/docs --select "figure:nth-of-type(3) .iso-plate"   # one figure on a dev-server page
```
`--select` takes any CSS selector; by default it clips to the first `.iso-plate`. Each `--times` delay counts from the first shot, so `1200,2400,3600` shoots at about 1.2, 2.4 and 3.6 s after it (a capture takes 60–200 ms, so delays closer together than that run late), saved as `name-<ms>.png`. `--key` sends the same key codes as `drive.mjs` (`7` as `Digit7`, `.` as `Period`; write a comma as `Comma`, since the list is comma separated). The other options are `--hover fx,fy`, `--reduced`, `--height` (1000), `--scale` (2), `--wait` (2500 ms before the first shot), `--zoom-scale` (4) and `--theme dark|light`. Read every PNG you make.

Both scripts start Chrome with WebGL on (`--enable-unsafe-swiftshader --ignore-gpu-blocklist`), so shaders show in `capture.mjs` stills too. Use `drive.mjs` for anything that has to be timed or slowed down.

## Drive
`scripts/drive.mjs` runs a scripted session in headless Chrome with WebGL on. Use it for sequences (hover, click, type, wait for a phase), slowed-down contact sheets that catch pops, and the no-WebGL fallback. It prints the readout after each shot, then console errors/exceptions.

```sh
node scripts/drive.mjs page.html '[["wait",1500],["move",".rt-stage",0.7,0.4],["wait",600],["shot","shots/hover.png"]]'
node scripts/drive.mjs page.html --actions steps.json --height 1300
node scripts/drive.mjs page.html --actions steps.json --no-webgl
node scripts/drive.mjs page-light.html --actions steps.json --preload slow.js
```
Options are `--width` (1440), `--height` (1100), `--scale` (1), `--reduced`, `--theme dark|light`, `--no-webgl` (every `getContext("webgl")` or `"webgl2"` returns `null`, to check the SVG fallback), `--preload file.js` (a script that runs before the page's own scripts: counters, stubs, hooks, or `window.__driveSpeed=0.04` to run slowly from the first frame) and `--actions file.json`. Selectors default to the first `.iso-plate`, and fractions run 0..1 across the element.

`--theme` (in both scripts) only emulates `prefers-color-scheme`. Kit pages choose their theme when they are built (`data-theme` on `<body>`) and ignore that media query, so to check the light theme, build with `--light` and drive the `-light.html` file.

Actions are `scroll`, `wait`, `move` (10-step glide firing `pointermove`), `click` (centre by default), `drag`, `key`, `slow`, `until`, `eval`, `shot`, `sheet`, `turn`, `orbit` and `lines`; the full signature table is in the drive-actions detail file (see Detail Files). The ones that bite: `drag` sends real input events (pointer id 1), so `setPointerCapture` works — test drag-to-turn with it, since `PointerEvent`s dispatched from `eval` have no active pointer and `setPointerCapture` throws `NotFoundError` and aborts the handler. `key` focuses `[tabindex="0"]` by default and sends proper codes (`DigitN`, `KeyX`, `Space`, `Minus`, `Comma`…), with an optional `code` for shared names (`ShiftRight`, `NumpadEnter`). `slow` scales `requestAnimationFrame` timestamps and `performance.now` (`0.05` is 20× slow motion; `1` restores). `until` polls every 25 ms (default 10 s). `eval` awaits promises. `turn` sets `window.__isoTurn` (number, named group, or object) and waits two frames. `lines` runs the line-end check in the current pose and exits 1 on failure.

Traps:
- **Shots are correct after `scroll`.** A viewport tall enough for the whole card (`--height 1300`) is still simplest: visible at scroll 0, and its `IntersectionObserver` starts it.
- **Frame spacing in a sheet is `every` plus the capture time** (60–200 ms, more on heavy WebGL pages, where capture also stalls animation frames). For transitions faster than that, put `["slow", 0.05]` before the sheet and `["slow", 1]` after it. `wait`, `every` and the page's `setTimeout` timers stay in real time, so at 0.05 a sheet every 100 ms is 5 ms of page time apart, and an idle tour's resume timer still fires on the wall clock: a key press holds it off for only about 3.6 s of real time, so press a harmless key again before each slowed sheet. An event that starts on load needs the page slow from its first frame: `--preload` a file with `window.__driveSpeed=0.04`.
- **Slow mode doesn't slow timers.** `setTimeout` runs on the wall clock, so during a long slowed capture an idle tour's resume timer (the Raptor's 3.6 s `quietTour`) can restart the tour and close the engine mid-sheet. Before every slowed sheet stop the tour and wait for rest: preload a stub for that timer (`const st = window.setTimeout; window.setTimeout = (f, d, ...a) => (d === 3600 ? 0 : st(f, d, ...a));`), press `Escape`, `["until", "document.querySelector('[data-readout]').textContent.includes('cold')"]`, and only then the key that starts the transition. A sheet labelled "opening" that starts from a tour that has already opened films a close.
- **Wait for a phase, don't guess.** `["until", "document.querySelector('[data-readout]').textContent.includes('main stage')", 8000]` returns as soon as the readout reaches the phase.
- **A `null` selector is the default.** In every action a missing or `null` selector means the first `.iso-plate` (for `key`, the focusable `[tabindex="0"]`), so `["sheet", "s.png", 200, 16, null, 0.5]` films the card.
- **Long `eval`/`until` strings** go in `--actions steps.json`; inline JSON quoting breaks.
- **Pages inline their live code as `<script type="module">`,** so top-level variables aren't visible to `eval`. Read state through the DOM instead: readout text, `aria-valuetext`, `data-*` attributes. To count frames or read a value per frame, install a hook with `--preload` (it runs before the page, so it can wrap `requestAnimationFrame` or `HTMLCanvasElement.prototype.getContext`).

## Line ends
The audit sees recorded shapes, never line markup, so it can't see a seam, rule, rib or tick that stops in the middle of a face. `scripts/lines.mjs` checks the drawing itself, in headless Chrome:

```sh
node scripts/lines.mjs page.html --out shots/lines.png
node scripts/lines.mjs page-light.html --out shots/lines-light.png --reduced
node scripts/drive.mjs page.html '[["key"," "],["wait",2000],["lines","shots/lines-apart.png"]]'
```
```
line ends: 3 of 1148 ends on 295 lines float
  iso-line faint in it k -0.080  end  7.25 px from anything   at card 507.4,407.2   length 75.7   d M392.1 381.7L507.4 407.2…
```
Every open subpath of every `.iso-line` in the card (seams, grooves, ribs from `fadedSvg`, rule lines, ticks, needles, pointers, wires) must end within 1 viewBox px of another stroke, a dot or an outline, or under a fill painted after it. A short straight mark (up to 7 px: a tick) needs one end rooted within 2 px; both ends floating fails. The kit's own outlines, creases, bevels and tube edges aren't checked, and neither are ends that a `fadeLineSvg` ramp fades out. `lineSvg(d, { free: true })` (or `"start"`, `"end"`) marks an end that is meant to stop: rule lines that stand for printed text, a needle's tail, a pointer's tip. Use it for nothing else. It prints each floating end in card px, ready for `capture.mjs --zoom`, with the start of its `d` so you can find it in the build; `--out` rings them on a 2× shot of the card. Run it on both themes and in every pose the figure rests in, and fix every line until it prints 0:

Fixes: a box seam inset from the corners becomes `k.sideSeam(plan, z, P, steps)` as the slab's `inner`, wrapping the corners to the silhouette (`craft.md`, section 3); a stiffener or panel line runs edge to edge; ribs use `ribsOf(…, { seams: true })` or `s0`/`s1` on the band's ends; ticks go on a ruler strip rooted on its edge (`topTicks` `edge`, `sideTicks` `top`); vents are closed slots, not lines; a line under a part is drawn before it, full length; label rule lines are `free: true`.

## Audit
Screenshots catch what you think to look at. Pipes, cables and round parts also need geometry checked: a cable through a duct is invisible at 1×, obvious at 4×. Wire `kit/audit.mjs` into the build (`kit.md`, section 12): helpers put into one `A.recorder(P, { order, spring })`, the build calls `A.settle(R, P)` and ends with `A.auditOrExit(R, P)`, then run `node examples/raptor-engine/build.mjs --audit`.

It prints `audit passed` or `audit failed: n problems` and exits non-zero on any failure. Every line counts, including what happens in mid-flight and `items with no shape`, except two lists that are there to be read: `in passing` and `free ends apart`. The sample zero output, which frames are replayed, and what each failing line means and how to fix it are in the audit detail file (see Detail Files).

A zero audit is necessary, not sufficient: it can't see a seam, staircase or stopping texture, and only checks what you recorded. A stand-in shape that silences it is a bug, which is why it fails one. Run the line check, then look.

## Orbit (3D figures)
A figure with turning groups (`references/3d.md`) adds the orbit audit and browser checks, on light and dark pages. Commands, run times, state sweep, audit lines, browser checks and sheet angles are in the orbit detail file (see Detail Files). Run the full audit in the background (it can pass a 10-minute shell timeout); `--quick` only guides, `--only` ends `turn audit partial`, only the full `turn audit passed` counts. Free and hinge groups are proved only on states you give: give every clip, at several turn angles. Read sheets for spider angles, parts vanishing behind others, and lines ending on another part's outline.

### Checklist for 3D figures
- [ ] `turn audit passed` with the full state set (not `--quick`, not `--only`), clips included.
- [ ] `--order` on `--states` for every hinge and clip, `--pops` on a 0.02° path for every hinge (`3d.md`, section 14).
- [ ] `turn-check` order, pops and lines at 0, fidelity passed, every control failing as designed.
- [ ] Orbit sheets read at 15°; 8× crops of every knuckle, crossing and texture end at 8 angles, light and dark.
- [ ] Materials read as metal on the light page: highlight bands move with the turn, nothing pops at a tone crossfade.
- [ ] Every shader anchored to its group follows it at 0.1° steps; world effects don't turn; ink stops at occluding strokes (8× crop where a cover mask meets a part).
- [ ] Budgets measured at 1440 and 390 × 4, with the half-rate lever if a dense figure needs it.

## Close-ups
Shoot close-ups yourself, everywhere, first: cables over a duct, a stepped bell, bolt rows stopping dead are found at 4× in light, not 1×. Build both themes, list every junction, curved body, band joint, texture end, flat-part seam/tick/rib/hose/rod/window, and shoot each area at 4× in both themes, assembled and apart, reading each PNG against the fault list in order and comparing with the previous round. Shaders get the same regions during the effect, slowed. Last, sweep at 4× in a grid of crops for any face, corner or stretch of base with nothing true on it, and add the real parts that belong there, never decoration. The junction list, apart-shot recipe, fault order and detail pass are in the close-ups detail file (see Detail Files).

## Light-theme shaders
Light is the shipping theme, and on paper a glow is ink. Light conversions fail review on what one frame doesn't show: ink rising while light falls, a pale flash, a salmon stage, a fringe beside a stroke. Measure the ink as well as looking (`webgl.md`, section 8); the hook, region choice, what it caught, and the colour-ramp, cross-section, stroke-crop and nested-theme checks are in the light-shader detail file (see Detail Files). The rule: ink follows the physical quantity monotonically, no hump at a hand-off, no dip at first light; hot bodies run dull red → orange → yellow → near-white, rim cooler than centre; flame ink peaks on its axis; ink stops at each stroke's inner edge at 8–16×; the dark build, gated on `uLight`, matches its baseline, including a dark plate on a light page.

## The review checklist
**It is an object**
- [ ] At a glance it reads as one real, well-made thing, and you can name it.
- [ ] Its mechanism maps to the concept: what moves and what that means can be said in one sentence.
- [ ] It isn't a stack of abstract plates and isn't one plain slab.

**Parts and volume**
- [ ] 30–60 solids for an inline figure; a hero subject that really has more parts can go far past that (the Raptor has about 270). Every part rests on another and has a job.
- [ ] Sides shaded and tops lighter; bevels on the main slabs; a halo under the base and under lifted parts.
- [ ] Small details belong to parts: screws at the corners of plates, grooves, rulers, knurls, label plates.

**Lines**
- [ ] At 4×, every line ends on a face, another line or a terminal dot. Nothing stops in the air.
- [ ] No leader lines, balloons, dimension arrows or floating labels; at most one engraved label.
- [ ] Painter's order is right everywhere: nothing behind shows through, springs and frames are split.
- [ ] **Audit zero.** With pipes, cables or round parts, `node build.mjs --audit` ends `audit passed`: zero on every failing line, assembled, apart and in every replayed explode frame (opening, closing, reversing). No interlock hidden with a key bias; every excused pair (`allow`, `crowd`) looked at at 8×.
- [ ] No pipe or cable passes through another pipe, cable or solid, and every crossing is drawn in depth order: the nearer line on top, crossing on straights, well apart in depth.
- [ ] No line runs across the subject's face where it could run beside the structure; no bend pinches to a V on screen; no bend, end or clamp lands on another line's outline, assembled or apart.
- [ ] Every flange sits on its port (on a saddle pad if the port is curved); every collar, clamp, band, bellows and valve gaps the pipe it wraps; every valve and bellows sits on a straight; no route doubles back on screen; every end, apart too, ends on a flange, coupling, connector or terminal dot.
- [ ] **Junction close-ups.** Every junction area shot at 4× in both themes, assembled and apart (see "Close-ups"), and each PNG read.
- [ ] **No staircase.** Every curved surface is smooth-shaded at 4×: no stepped tone blocks, no scalloped terraces, no pale wedge, no band that ends on a straight cut, no kink at a band joint; waisted bodies follow their true outline; seams meet the outline without a nick.
- [ ] **Line ends zero.** `node scripts/lines.mjs` prints `line ends: 0` on both themes and in every resting pose; every `free` end is a rule line standing for text, a needle tail or a pointer tip.
- [ ] **Shapes are true.** No stand-in shapes: what is recorded is what is drawn, including rods that slide.
- [ ] **No abrupt texture ends.** Rib, bolt-dot, rule-line and groove rows end on a real edge or fade out, never at full strength mid-surface, flat faces included. Box seams wrap corners, rib rows end on seams, ticks sit on a ruler strip, hose texture follows its cross-section through every chunk joint. Pipe stripes run onto end caps with no hairline at chunk joints, also on a strongly curved tapered tube (a volute).

**Tone and colour**
- [ ] Base `lo`, structure `mid`, subject `hi`, exactly one `lit` accent.
- [ ] Monochrome unless colour is the subject.

**Card and words**
- [ ] `Fig n` / title / hint / live readout are in the corners, with legend keys and a caption under the card.
- [ ] Every number is true and comes from the model. The readout changes as things move, and its words and numbers come from the same instant: a phase word from the model next to a number from a lagging gauge reads `relief 85 bar` before the valve has cracked.
- [ ] Text the machine displays fits its window at its widest string and is clipped to it.

**Motion and access**
- [ ] Eased, calm, no snapping; an idle tour; pauses on interaction.
- [ ] Stops offscreen; still under `--reduced`; no console errors (including React key warnings).
- [ ] Keyboard works, the focus ring shows, and `aria-valuetext` reads the state in words.

**Shaders (if the figure has one; `references/webgl.md`)**
- [ ] A contact sheet across every transition (start, each phase change, steady, stop), slowed with `["slow", 0.05]` (or `--preload` `window.__driveSpeed=0.04` if it starts on load): no sudden colour switch, one-frame flash or cut-out; brightness never rises during a fade-out.
- [ ] 2× and 4× crops where the effect meets the SVG: no seams, hard edges, banding, dark collars or double lines; things on a plane register with that plane's lines.
- [ ] The canvas's outer rows and columns read alpha 0 in every phase.
- [ ] Without WebGL (`--no-webgl`) the SVG alone still reads; under reduced motion you get one still, representative frame; the loop stops when idle and offscreen.
- [ ] **Light theme** (`webgl.md`, section 8; "Light-theme shaders" above):
  - Glows read through saturation, with a saturated body, a pale core and a coloured rim, never as dark or brown ink.
  - What the light falls on is tinted, and the cavity that holds the light is a darker physical ground.
  - Hot bodies run in blackbody order with no salmon stage.
  - Smoke and steam are light grey.
  - There are no halos in empty air.
  - Ink per frame follows the light monotonically through first light, every hand-off and the fade-out.
  - Ink stops at each stroke's inner edge at 8–16×.
  - The fallback shows the same inks and ground, and hands over to the shader without a dip.
  - Dark is unchanged, and a dark plate on a light page still works.

**Composition**
- [ ] Centred, filling about 55–65% of the card; it doesn't touch the corner labels.
- [ ] Still readable at 390 px with no sideways scroll, with a part selected and during a burn, not only at rest: the longest readout must not run under the controls.

## Common faults and fixes
The symptom-to-fix table is in the common-faults detail file (see Detail Files).

## Detail Files
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-drive-actions.md` — the full `drive.mjs` action signature table. Open with `muse.read` when writing an action sequence.
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-audit-fixes.md` — sample zero output, replayed frames, each audit line's meaning and fix. Open with `muse.read` when an audit line fails.
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-orbit-3d.md` — orbit/`turn-check` commands, run times, states, audit lines, browser checks, sheet angles. Open with `muse.read` before the 3D checks.
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-light-shaders.md` — ink hook, region choice, what it caught, colour-ramp/cross-section/stroke/nested checks. Open with `muse.read` when measuring a light shader.
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-close-ups.md` — junction list, 4× assembled/apart recipes, fault inspection order and detail pass. Open with `muse.read` before shooting close-ups.
- `~/workspace/custom-skills/paket-skill-kitabedah/verify-common-faults.md` — the full symptom-to-fix table. Open with `muse.read` when a shot shows a fault.
