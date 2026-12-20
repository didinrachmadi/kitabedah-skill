# WebGL detail: worked layer stacks and the minimal page

Detail for `skills/anatomy/references/webgl.md` sections 1–6. Open with `muse.read` when ordering a multi-canvas stack, wiring `glLayer`, or copying the minimal hot-plate page. The rules are in `webgl.md`; this file keeps the shipped examples' specifics and the full code. Paths are relative to the package root (`~/workspace/custom-skills/paket-skill-kitabedah/`); examples are under `skills/anatomy/examples/`.

## Fallbacks and both-ways parts (sections 1, 2, 4, 5)

Without WebGL the Raptor still shows the engine, with a rim light and a CSS deck glow; the ripple tank hides its SVG fallback with `.rt-stage[data-gl] .rt-fallback { display: none }`. A blind-test sight glass masked only in its back plane spilled oil and glass about 0.4 px past the top rim and showed bare body at the bottom — the incident behind masking twice (section 5). Parts that are both covered and covering, in the shipped examples: the ripple tank's motor cable is three groups of `tubePieces` — over the bridge in the front SVG before the bar, along the near rim in the front SVG after the near caps, down the left leg to the control box in the middle SVG. The Raptor's columns are opaque shader boxes (`columnNear`), so every air integral starts at `max(tGround, tColumn)`; its deluge ring is a torus inside `groundHit`, so splash lights its inner side and leaves the outer side dark. Its ground search steps 28 times from above the flame cone's tip to the deck, then bisects 7 times on a `ground(r)` heightfield built from the same numbers as the SVG lathe profile (`G.solidOf` in `build.mjs`), and bounds the march with a radius-132 cylinder. The ripple tank passes `inside`, `outside`, `paper`, `base`, `round`, `z` and the shadow-casters' plans as `fixed` uniforms, evaluates paper at `onFloor(vb, uZ.x)`, water at `onFloor(vb, uZ.z)` and the near glass at `onWallX(vb, uNear.x)`/`onWallY(vb, uNear.y)`, applies only the bent-minus-flat refraction difference, and fades that shift to zero within a few units of a leg (`legClear`).

## Worked layer stacks (section 2)

### Worked case: the Raptor
```
back SVG    deck, feet, flame cone, deluge ring, columns, ladder, cable tray
canvas      .rp-plume: plume volume, shock (back half), flash, splash, ground ring, steam behind the engine
front SVG   every engine item (depth-sorted .it groups), pipes, harness, crosshead
glow SVG    .rp-glow: the two nozzle-lip rims, screen-blended so they can only add light
canvas      .rp-veil: steam and shock samples that lie in front of the engine
div         .rp-flash: a CSS radial gradient (closest-side) for the ignition flash
```
The engine proxy is `engineR(z)`, a radius function of the bell, chamber and pumps. `inFront(p, V)` says whether sample `p` lies between the engine and the viewer. `side(front, veil)` sends the sample to one canvas or the other.

### Worked case: the ripple tank
```
back SVG    base plate, feet, ruler, label plate, paper sheet with tape, lamp cable over the base edge, SVG fallback pattern
canvas      .rt-paper-gl: lamp light on the paper and base, caustics, shadows of the legs, post, bridge, motor, control box and foam beach, refraction
middle SVG  post, arm, lamp and its cables, control box, motor cable down the left leg in clips, legs with levelling screws,
            far rails, three corner posts, far glass, foam beach, plain-water fill
canvas      .rt-water-gl: window reflection and room-light glints, meniscus tilt at the walls, dipper contact rings,
            the water band behind the near glass, glass tint, the lamp's beam (dark only)
front SVG   far caps, motor cable over the bridge, far pillar and spring, bar, dippers, motor, near spring, near rails,
            glass bottom, water lines, near glass, near caps, motor cable on the rim, near corner post, near pillar, beam
```
Two canvases sit at two depths because there are two effects at two heights: light on the paper (under the legs), and the water surface (inside the tank). The control box stands on the base beside the tank, below the water canvas, so it lives in the middle SVG; the near corner post is painted after the caps it stands on.

Only `.rt-paper-gl` is screen-blended; the water canvas darkens, so it stays normal premultiplied in dark too. The Raptor's front SVG takes hover, so it carries the `pointer-events` split in `webgl.md` section 2.

Camera/ray notes: `window(x, a, b, soft)` is a smoothstep `2·soft` wide centred on each bound, so it is 0.5 at `a` and `b`. The Raptor's ray state starts at `S.g0 = rayOf(vb)`; its Mach disks are analytic, `u² + ((s0 − sc)/tanE)² < rm²`; a thin spherical shell's brightness along a ray is proportional to `rs·w / sqrt(rs² − d² + 2·rs·w)`; its dark limb shell is the orange shear layer at `0.9·Re`.

## Refraction footprint (section 3)

Where refraction stretches the image, a fixed softness stair-steps; the ripple tank enables `GL_OES_standard_derivatives` and widens its shadow penumbra by `length(fwidth(q.xy)) / length(fwidth(rest))`, the shifted point's footprint over the unshifted one, which is exactly 1 at rest, with an `#ifdef GL_OES_standard_derivatives` fallback.

## 6. Uniform data and a minimal page

Signatures are in `webgl.md` section 6 and `kit-webgl-turn.md`.

A uniform value (in `fixed`, `set` or `draw`) can be a number (float), an array of length 2–4 (`vec2`–`vec4`), or an array or `Float32Array` longer than 4, sent with the typed `uniform{1,2,3,4}fv` matching the declared uniform array (`uniform float name[N]`, `uniform vec3 name[N]`, …): a 24-sample history is one `uH[24]`. There are no ints, matrices or samplers through these calls. For more data than a uniform array holds, use a texture: a `sampler2D` reads unit 0 by default, so create and update it on `layer.gl`. The ripple tank packs a 32 × 2 history into an RGBA8 texture, 16 bits per value (`PACK`, `put`, `unpack`), one texture per layer because each layer has its own context. Unknown names and uniforms the compiler optimised away are skipped.

Your fragment declares its own extra uniforms and a `main()` that writes **premultiplied** `gl_FragColor`. The canvas must cover exactly the same box as the SVGs, with the same aspect ratio, because `viewOf` assumes one uniform scale.

A minimal page: a hot plate glowing on top of a square deck. The plate registers with an SVG ring of radius 40 (`k.ring(0, 0, 40, 0, P, 72)`), and the glow stops at the deck's rounded edge, since there is nothing beyond it to light.

`build.mjs`:
```js
const P = k.fitProjection(points, W, H, { pad: 28, azimuth: 40 });
const DECK = { x: -90, y: -90, w: 180, d: 180, r: 8 };
const DATA = { W, H, camera: glCamera(P), plateR: 40, deck: [DECK.w / 2, DECK.r] };
const backSvg = k.figureSvg({ width: W, height: H, label: LABEL, body: back });
const frontSvg = `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg fx-layer" viewBox="0 0 ${W} ${H}" aria-hidden="true">${front.join("")}</svg>`;
const stage = `<div class="fx-stage" tabindex="0">${backSvg}<canvas class="fx-layer fx-gl" aria-hidden="true"></canvas>${frontSvg}</div>`;
const page = k.pageHtml({ title, theme, body: `<style>${CSS}</style>${k.plateHtml({ ...card, body: stage })}`, script: kitScript() + glScript() + LIVE.replace("__DATA__", JSON.stringify(DATA)) });
```

`live.js`:
```js
const D = __DATA__;
const stage = document.querySelector(".fx-stage");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const LIGHT = document.body.dataset.theme === "light" ? 1 : 0;
const FRAGMENT = `
uniform float uHeat;
uniform float uLight;
const float R=${D.plateR.toFixed(1)};
const vec2 DECK=vec2(${D.deck[0].toFixed(1)},${D.deck[1].toFixed(1)});
float deckDist(vec2 p){vec2 q=abs(p)-DECK.x+DECK.y;return length(max(q,0.))+min(max(q.x,q.y),0.)-DECK.y;}
void main(){
  vec2 vb=viewOf(gl_FragCoord.xy);
  float px=pixelOf()/uCam.z;
  vec3 p=onFloor(vb,0.);
  float r=length(p.xy);
  float disc=1.-smoothstep(R-.7*px,R+.7*px,r);
  float onDeck=1.-smoothstep(-.7*px,.7*px,deckDist(p.xy));
  float halo=exp(-pow(r/(R*1.6),2.))*onDeck;
  vec3 col=tonemap(vec3(1.,.42,.12)*(disc*.9+halo*.35)*uHeat,1.2);
  float a=max(col.r,max(col.g,col.b));
  vec4 dark=vec4(col,a);
  vec4 light=vec4(vec3(.62,.24,.08)*a*.8,a*.8);
  gl_FragColor=mix(dark,light,uLight);
}`;
const layer = glLayer({ canvas: stage.querySelector(".fx-gl"), fragment: FRAGMENT, view: [D.W, D.H], camera: D.camera, uniforms: ["uHeat"], fixed: { uLight: LIGHT } });
if (layer) stage.setAttribute("data-gl", "");
const heat = { x: 0, v: 0 };
let target = 1, clock = 0, last = 0, frame = 0, visible = false;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  clock += dt;
  const moving = settle(heat, target, dt, 0.35, still.matches);
  if (layer) heat.x > 1e-3 ? layer.draw({ uHeat: heat.x }, still.matches ? 0.8 : clock) : layer.clear();
  frame = visible && moving ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
```
Without `uTime` animation this loop stops once the heat has settled. With an animated field (flicker, flow), keep running while the effect is above its activity threshold and visible, and stop otherwise.
