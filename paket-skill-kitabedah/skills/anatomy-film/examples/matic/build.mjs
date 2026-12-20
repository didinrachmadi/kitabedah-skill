// Motor matic: the CVT of a 110 cc scooter (Honda BeAT numbers) with its cover off, seen from the front
// left. A quarter of each pulley, from the top round to the front, is cut away: in front the rollers sit
// on their ramps behind the moving face, behind the clutch's three shoes wait inside the bell. The belt runs
// between them; the rear wheel stands behind the case and the engine's cylinder in front of it.
// node build.mjs writes matic.html (card) and, when film/timeline.json exists, film/film.html.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";
import { filmPage } from "./kit/film-page.mjs";
import { BEAT, pulleys } from "./model.mjs";
import * as Q from "./parts.mjs";
import { scooter, bebek, ySpokes, SCOOTER_POINTS, PEDAL_POINTS, PB } from "./exterior.mjs";
import { W, H, AZ, P as P0, PS } from "./view.mjs";

const { DEG, TAN, C, CUT, FD, FR, FW, DRIVE, fix, poly, matrixAttr, pt, planeOf } = Q;
const HERE = dirname(fileURLToPath(import.meta.url));
// The cutaway uses P0; the whole-scooter shot redraws the wheel, engine, case, air box and shock through its
// own camera (PS), so every helper reads the current camera.
let P = P0;
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => (d ? k.lineSvg(d, style) : "");
const D = (points, style) => k.dotsSvg(points, style);
const mat = (cls, svg) => `<g class="mat-${cls}">${svg}</g>`;
let V = G.viewOf(P);
function useCamera(proj) {
  P = proj;
  V = G.viewOf(P);
}

const defs = [`<pattern id="mt-hatch" patternUnits="userSpaceOnUse" width="2.6" height="2.6" patternTransform="rotate(45)"><path d="M0 0V2.6" class="mt-hatch-line"/></pattern>`];
let clipCount = 0;
const BIG = `M-4000 -4000H${W + 4000}V${H + 4000}H-4000Z`;

// Screen hull of the slice of a turned part (profile [s, r]) between two angles of its frame.
function sliceHull(profile, F, from = CUT.from, to = CUT.to) {
  const points = [];
  for (const [s, r] of profile) {
    points.push(at(Q.pt(F, s, 0, 0)));
    if (r < 1e-6) continue;
    for (let i = 0; i <= 30; i++) points.push(at(Q.pt(F, s, r, from + ((to - from) * i) / 30)));
  }
  return G.hullOf(points);
}
function clips(hull, name) {
  const id = `mt-${name}-${++clipCount}`;
  const d = k.pathOf(hull, true);
  defs.push(`<clipPath id="${id}-out"><path clip-rule="evenodd" d="${BIG}${d}"/></clipPath><clipPath id="${id}-in"><path d="${d}"/></clipPath>`);
  return { out: `clip-path="url(#${id}-out)"`, in: `clip-path="url(#${id}-in)"`, d };
}
const cutOut = (svg, profile, F, name) => `<g ${clips(sliceHull(profile, F), name).out}>${svg}</g>`;
const keepIn = (svg, profile, F, name) => `<g ${clips(sliceHull(profile, F), name).in}>${svg}</g>`;

// Tone of a cut face: its visible side faces the removed quarter (-x for the top face, +z for the front one).
const faceNormal = (F, theta) => {
  const t = theta * DEG;
  const sign = theta === CUT.from ? 1 : -1;
  // tangent direction at theta points toward increasing angle: the removed quarter for the 'from' face
  const tan = [-Math.sin(t), Math.cos(t)];
  return [sign * tan[0] * F.u[0] + sign * tan[1] * F.v[0], sign * tan[0] * F.u[1] + sign * tan[1] * F.v[1], sign * tan[0] * F.u[2] + sign * tan[1] * F.v[2]];
};
const faceTone = (F, theta) => G.toneOf(faceNormal(F, theta), P);
const cutPath = (d, m, extra = "") => `<path class="mt-cut" data-m="${m}" d="${d}"${extra}/>`;
const edge = (d, t = "lo") => `<path class="iso-line" data-tone="${t}" d="${d}"/>`;
const region = (points, m, t = "mid") => cutPath(poly(points), m) + `<path class="mt-hatch" d="${poly(points)}"/>` + edge(poly(points), t);
const faceOf = (F, theta, inner, attrs = "") => `<g class="mt-face" data-face="${theta}" data-shade="${faceTone(F, theta)}" transform="${matrixAttr(planeOf(F, theta, P))}"${attrs}>${inner}</g>`;
const faces = (F, make, attrs = "") => [CUT.from, CUT.to].map((theta) => faceOf(F, theta, make(theta), attrs)).join("");

// Concave bands of a surface of revolution in frame F seen from inside, between two angles (degrees).
function concave(F, r0, s0, r1, s1, kind, from, to, steps = 40) {
  const bands = [[], [], [], [], []];
  const slope = (r1 - r0) / (s1 - s0 || 1e-9);
  for (let i = 0; i < steps; i++) {
    const a0 = from + ((to - from) * i) / steps;
    const a1 = from + ((to - from) * (i + 1)) / steps;
    const mid = ((a0 + a1) / 2) * DEG;
    const radial = [Math.cos(mid) * F.u[0] + Math.sin(mid) * F.v[0], Math.cos(mid) * F.u[1] + Math.sin(mid) * F.v[1], Math.cos(mid) * F.u[2] + Math.sin(mid) * F.v[2]];
    const n = [-radial[0] + slope * F.a[0], -radial[1] + slope * F.a[1], -radial[2] + slope * F.a[2]];
    if (G.dot3(n, V) <= 0) continue;
    const tone = G.toneOf(n, P);
    bands[tone].push(k.pathOf([at(pt(F, s1, r1, a0)), at(pt(F, s1, r1, a1)), at(pt(F, s0, r0, a1)), at(pt(F, s0, r0, a0))], true));
  }
  return bands.map((list, tone) => (list.length ? `<path class="mt-${kind}" data-shade="${tone}" d="${list.join("")}"/>` : "")).join("");
}

// ---------------------------------------------------------------- case
function caseTray() {
  const out = [];
  const outer = Q.caseOuter();
  const inner = Q.caseInner();
  const { floor, joint, wall } = Q.CASE;
  const W3 = (x, s, z) => at([x, s, z]);
  // outer walls: each edge of the outline extruded from the floor's back to the joint face, front faces only
  const walls = [[], [], [], [], []];
  for (let i = 0; i < outer.length; i++) {
    const [x0, z0] = outer[i];
    const [x1, z1] = outer[(i + 1) % outer.length];
    const n = G.unit3([z1 - z0, 0, -(x1 - x0)]);
    // outline is counter-clockwise in (x, z): outward normal is (dz, -dx)
    const outward = G.dot3(n, [x0 - 140, 0, z0]) > 0 ? n : n.map((v) => -v);
    if (G.dot3(outward, V) <= 0) continue;
    walls[G.toneOf(outward, P)].push(k.pathOf([W3(x0, floor - 4, z0), W3(x1, floor - 4, z1), W3(x1, joint, z1), W3(x0, joint, z0)], true));
  }
  out.push(mat("case", walls.map((list, tone) => (list.length ? `<path class="${tone === 4 ? "iso-top" : "iso-shade"}" data-shade="${tone}" d="${list.join("")}"/>` : "")).join("")));
  // floor of the tray, seen through the opening
  const floorD = k.pathOf(inner.map(([x, z]) => W3(x, floor, z)), true);
  out.push(`<path class="mt-floor" d="${floorD}"/>`);
  // cast ribs on the floor between the pulleys, and the bosses round both shafts
  const Ff = G.frameOf([0, floor, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  for (const [x0, z0, x1, z1] of [[96, -40, 150, 46], [128, -44, 182, 42], [160, -48, 214, 38]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ux = (x1 - x0) / len;
    const uz = (z1 - z0) / len;
    const w = 2.2;
    out.push(mat("case", S(G.prismOf(Ff, [[x0 - uz * w, z0 + ux * w], [x1 - uz * w, z1 + ux * w], [x1 + uz * w, z1 - ux * w], [x0 + uz * w, z0 - ux * w]], 0, 3.5, P), { tone: "mid" })));
  }
  out.push(kept(G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]), [[floor, 40], [floor + 5, 40], [floor + 5, 30]], "case", { from: 0, to: 360 }));
  out.push(kept(G.frameOf([C, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]), [[floor, 44], [floor + 6, 44], [floor + 6, 34]], "case", { from: 0, to: 360 }));
  // inner walls whose inside faces the camera (bottom and rear)
  const innerWalls = [[], [], [], [], []];
  for (let i = 0; i < inner.length; i++) {
    const [x0, z0] = inner[i];
    const [x1, z1] = inner[(i + 1) % inner.length];
    const n = G.unit3([z1 - z0, 0, -(x1 - x0)]);
    const inward = G.dot3(n, [x0 - 140, 0, z0]) > 0 ? n.map((v) => -v) : n;
    if (G.dot3(inward, V) <= 0) continue;
    innerWalls[G.toneOf(inward, P)].push(k.pathOf([W3(x0, floor, z0), W3(x1, floor, z1), W3(x1, joint, z1), W3(x0, joint, z0)], true));
  }
  out.push(innerWalls.map((list, tone) => (list.length ? `<path class="mt-casein" data-shade="${tone}" d="${list.join("")}"/>` : "")).join(""));
  // joint face: the ring between the outer and inner outlines, where the cover's gasket sits
  const ring = k.pathOf(outer.map(([x, z]) => W3(x, joint, z)), true) + k.pathOf(inner.slice().reverse().map(([x, z]) => W3(x, joint, z)), true);
  out.push(`<path class="mt-joint" fill-rule="evenodd" d="${ring}"/>`);
  out.push(edge(k.pathOf(outer.map(([x, z]) => W3(x, joint, z)), true), "mid") + edge(k.pathOf(inner.map(([x, z]) => W3(x, joint, z)), true), "lo"));
  // the cover's bolt holes round the joint face
  const mid = Q.hullOfCircles(Q.CASE.circles, -Q.CASE.wall / 2, 90);
  let run = 0;
  const holes = [];
  for (let i = 0; i < mid.length; i++) {
    const a = mid[i];
    const b = mid[(i + 1) % mid.length];
    run += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (run > 74) {
      run = 0;
      const ring = Array.from({ length: 16 }, (_, j) => W3(a[0] + 1.6 * Math.cos((j / 16) * Math.PI * 2), joint + 0.05, a[1] + 1.6 * Math.sin((j / 16) * Math.PI * 2)));
      const boss = Array.from({ length: 16 }, (_, j) => W3(a[0] + 3.4 * Math.cos((j / 16) * Math.PI * 2), joint + 0.05, a[1] + 3.4 * Math.sin((j / 16) * Math.PI * 2)));
      holes.push(`<path class="mt-boss" d="${k.pathOf(boss, true)}"/><path class="mt-hole" d="${k.pathOf(ring, true)}"/>`);
    }
  }
  out.push(holes.join(""));
  return `<g class="mt-case" data-part="case">${out.join("")}</g>`;
}

// ---------------------------------------------------------------- engine, air box, rear shock
function engine() {
  const out = [];
  // crankcase behind the CVT case, and its front end
  const Fc = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  out.push(mat("case", S(G.prismOf(Fc, [[-96, -62], [-60, -86], [40, -86], [70, -40], [70, 50], [10, 74], [-80, 60], [-104, 10]], -176, -64, P), { tone: "mid" })));
  // cylinder pointing forward and a little up, with cooling fins, then the head and the spark-plug cap
  const tilt = 9 * DEG;
  const axis = [-Math.cos(tilt), 0, Math.sin(tilt)];
  const base = [-72, -118, 8];
  const along = (d) => [base[0] + axis[0] * d, base[1], base[2] + axis[2] * d];
  const Fa = G.frameOf(base, axis, [0, 1, 0], [Math.sin(tilt), 0, Math.cos(tilt)]);
  out.push(mat("case", S(G.prismOf(Fa, [[-30, -30], [30, -30], [30, 30], [-30, 30]], 0, 92, P), { tone: "mid" })));
  for (let d = 8; d <= 86; d += 6.5) out.push(mat("case", S(G.prismOf(Fa, [[-46, -44], [44, -44], [46, -40], [46, 42], [42, 46], [-44, 46], [-46, 42]], d, d + 2.2, P), { tone: "mid" })));
  out.push(mat("case", S(G.prismOf(Fa, [[-44, -40], [44, -40], [46, -36], [46, 38], [40, 46], [-40, 46], [-46, 38], [-46, -36]], 92, 124, P), { tone: "mid" })));
  out.push(mat("dark", S(G.prismOf(Fa, [[-40, -10], [40, -10], [40, 44], [30, 52], [-30, 52], [-40, 44]], 96, 124, P), { tone: "mid" })));
  const plug = G.frameAlong(along(108), [0.25, 1, 0.55]);
  out.push(mat("dark", S(G.solidOf([[40, 7], [62, 7], [66, 5.5, 1], [66, 0]], plug, P), { tone: "mid" })));
  out.push(`<path class="mt-cable" d="${k.pathOf([at(G.pointOf(plug, 64, 0, 0)), at([base[0] + 20, -20, 70]), at([60, -30, 92])])}"/>`);
  return `<g class="mt-engine" data-part="engine">${out.join("")}</g>`;
}
function airBox() {
  const Fb = G.frameOf([0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const lo = (x) => 77 + (8 * x) / C + 3;
  const outline = [[34, lo(34)], [248, lo(248)], [252, lo(252) + 8], [246, 156], [228, 166], [70, 168], [44, 160], [30, lo(30) + 12]];
  const body = mat("dark", S(G.prismOf(Fb, outline, -118, -8, P), { tone: "mid" }));
  const lid = L(k.pathOf([[37, 126], [249, 126]].map(([x, z]) => at([x, -7.9, z]))), { tone: "lo" });
  const screws = D([[60, 140], [130, 150], [200, 146], [236, 132]].map(([x, z]) => at([x, -7.9, z])), { size: 1.1, tone: "mid" });
  const snout = mat("dark", S(G.solidOf([[0, 16], [24, 16], [26, 13, 1], [26, 0]], G.frameAlong([36, -40, 146], [-1, 0, 0.15]), P), { tone: "mid" }));
  return `<g class="mt-airbox" data-part="airbox">${snout}${body}${lid}${screws}</g>`;
}
function shock() {
  const foot = [312, -40, 58];
  const top = [282, -40, 470];
  const dir = G.unit3(G.sub3(top, foot));
  const Fs = G.frameAlong(foot, dir);
  const out = [];
  out.push(mat("case", S(G.prismOf(G.frameOf(foot, [0, 1, 0], [1, 0, 0], [0, 0, 1]), [[-14, -12], [14, -12], [16, 6], [8, 14], [-8, 14], [-16, 6]], -26, 26, P), { tone: "mid" })));
  // the spring's far half, the damper body and upper tube, then the spring's near half
  const halves = { back: [], front: [] };
  let runPts = [];
  let state = null;
  for (let i = 0; i <= 9 * 48; i++) {
    const f = i / (9 * 48);
    const a = f * 9 * Math.PI * 2;
    const p = at(G.pointOf(Fs, 30 + f * 300, 27, a));
    const near = G.dot3(G.radialOf(Fs, a), V) > 0 ? "front" : "back";
    if (near !== state && runPts.length) {
      runPts.push(p);
      halves[state].push(k.pathOf(runPts));
      runPts = [];
    }
    state = near;
    runPts.push(p);
  }
  if (runPts.length > 1) halves[state].push(k.pathOf(runPts));
  const coil = (d) => `<path class="mt-shock-edge" d="${d}"/><path class="mt-shock" d="${d}"/>`;
  out.push(coil(halves.back.join("")));
  out.push(mat("steel", S(G.solidOf([[10, 15], [150, 15], [154, 12, 1], [154, 0]], Fs, P), { tone: "mid" })));
  out.push(mat("dark", S(G.solidOf([[140, 21], [420, 21]], Fs, P), { tone: "mid" })));
  out.push(coil(halves.front.join("")));
  return `<g class="mt-shockabs" data-part="shock">${out.join("")}</g>`;
}

// ---------------------------------------------------------------- wheel
function wheel() {
  const { rim, R, width } = Q.WHEEL;
  const h = width / 2;
  const tyre = [[-h + 6, rim + 2], [-h + 1, rim + 22, 1], [-h, rim + 42, 1], [-h + 4, R - 18, 1], [-h + 14, R - 3, 1], [-h + 26, R, 1], [h - 26, R, 1], [h - 14, R - 3, 1], [h - 4, R - 18, 1], [h, rim + 42, 1], [h - 1, rim + 22, 1], [h - 6, rim + 2]];
  const body = kept(FW, tyre, "rubber", { from: 0, to: 360 });
  // the wheel's face: rim lip, the dark well behind five spokes, the hub with its brake drum
  const lip = kept(FW, [[h - 7, rim + 4], [h - 3, rim + 4], [h - 3, rim - 6], [h - 7, rim - 6]], "dark", { from: 0, to: 360 });
  const well = `<path class="mt-well" d="${k.pathOf(Array.from({ length: 96 }, (_, i) => at(pt(FW, h - 9, rim - 6, (i / 96) * 360))), true)}"/>`;
  // black cast wheel with five Y-spokes, as on the BeAT
  const spokes = [ySpokes(FW, h - 12, rim, "dark", P)];
  const hub = mat("dark", S(G.solidOf([[h - 30, 58], [h - 14, 58], [h - 12, 52, 1], [h - 12, 24], [h - 6, 20], [h - 6, 0]], FW, P), { tone: "mid" }));
  const nut = mat("steel", S(G.solidOf([[h - 6, 13], [h, 13], [h, 0]], FW, P), { tone: "hi" }));
  const tread = `<path class="mt-tread" data-tread d="${Q.treadPath(0, at, V)}"/>`;
  const spin = `<g data-spin="wheel"></g>`;
  return `<g class="mt-wheel" data-part="wheel">${body}${tread}${well}<g data-wheel-spokes>${spokes.join("")}</g>${lip}${hub}${nut}${spin}</g>`;
}

// ---------------------------------------------------------------- pulley helpers
const radialOf = (F, deg) => {
  const t = deg * DEG;
  return [Math.cos(t) * F.u[0] + Math.sin(t) * F.v[0], Math.cos(t) * F.u[1] + Math.sin(t) * F.v[1], Math.cos(t) * F.u[2] + Math.sin(t) * F.v[2]];
};
// A band of a turned surface from (s0, r0) to (s1, r1) between two angles, shaded per strip. The normal is
// radial * ds - axis * dr (outward for a profile walked with the material on its left); flip reverses it.
function band(F, s0, r0, s1, r1, from, to, { steps = 0, flip = false } = {}) {
  const n = steps || Math.max(4, Math.ceil(Math.abs(to - from) / 4));
  const shades = [[], [], [], [], []];
  const ds = s1 - s0;
  const dr = r1 - r0;
  for (let i = 0; i < n; i++) {
    const a0 = from + ((to - from) * i) / n;
    const a1 = from + ((to - from) * (i + 1)) / n;
    const rad = radialOf(F, (a0 + a1) / 2);
    let nn = [rad[0] * ds - F.a[0] * dr, rad[1] * ds - F.a[1] * dr, rad[2] * ds - F.a[2] * dr];
    if (flip) nn = nn.map((v) => -v);
    if (G.dot3(nn, V) <= 1e-6) continue;
    shades[G.toneOf(nn, P)].push(k.pathOf([at(pt(F, s0, r0, a0)), at(pt(F, s0, r0, a1)), at(pt(F, s1, r1, a1)), at(pt(F, s1, r1, a0))], true));
  }
  return shades.map((list, tone) => (list.length ? `<path class="${tone === 4 ? "iso-top" : "iso-shade"}" data-shade="${tone}" d="${list.join("")}"/>` : "")).join("");
}
// The bands of a whole profile ([s, r] walked so the material is on the right, as solidOf takes it).
const bands = (F, profile, from, to, options) => profile.slice(0, -1).map(([s0, r0], i) => band(F, s0, r0, profile[i + 1][0], profile[i + 1][1], from, to, options)).join("");
// Is a profile segment's surface facing the camera at angle a (degrees)?
const facesAt = (F, [s0, r0], [s1, r1], a) => {
  const rad = radialOf(F, a);
  const n = [rad[0] * (s1 - s0) - F.a[0] * (r1 - r0), rad[1] * (s1 - s0) - F.a[1] * (r1 - r0), rad[2] * (s1 - s0) - F.a[2] * (r1 - r0)];
  return G.dot3(n, V) > 1e-6;
};
// Angles (degrees, within [from, to]) where a profile segment faces the camera, solved exactly:
// n(a)·V = ds (cos a uV + sin a vV) - dr aV > 0.
function facingRanges(F, [s0, r0], [s1, r1], from, to) {
  const ds = s1 - s0;
  const dr = r1 - r0;
  const uV = G.dot3(F.u, V);
  const vV = G.dot3(F.v, V);
  const aV = G.dot3(F.a, V);
  const rho = Math.hypot(uV, vV);
  const k = dr * aV;
  if (Math.abs(ds) < 1e-9 || rho < 1e-9) return -k > 1e-9 ? [[from, to]] : [];
  // ds rho cos(a - phi) > k
  const phi = Math.atan2(vV, uV) / DEG;
  const c = k / (ds * rho);
  let lo;
  let hi;
  if (ds > 0) {
    if (c >= 1) return [];
    if (c <= -1) return [[from, to]];
    const w = Math.acos(c) / DEG;
    [lo, hi] = [phi - w, phi + w];
  } else {
    if (c <= -1) return [];
    if (c >= 1) return [[from, to]];
    const w = Math.acos(c) / DEG;
    [lo, hi] = [phi + w, phi + 360 - w];
  }
  const out = [];
  for (let turn = -2; turn <= 2; turn++) {
    const a = Math.max(lo + turn * 360, from);
    const b = Math.min(hi + turn * 360, to);
    if (b - a > 1e-6) out.push([a, b]);
  }
  return out;
}
const unionRanges = (list) => {
  const sorted = list.slice().sort((p, q) => p[0] - q[0]);
  const out = [];
  for (const r of sorted) {
    if (out.length && r[0] <= out[out.length - 1][1] + 1e-6) out[out.length - 1][1] = Math.max(out[out.length - 1][1], r[1]);
    else out.push([...r]);
  }
  return out;
};
// The kept part of a turned solid between two angles: shaded bands, crease arcs where the profile turns,
// limb lines where a surface turns away (at the exact angle, so the arcs meet them), and the hull outline
// when the part is whole.
function kept(F, profile, cls, { from = KEEP[0], to = KEEP[1], tone = "mid", inner = "" } = {}) {
  const fill = bands(F, profile, from, to);
  const lines = [];
  const arc = (s, r, a0, a1) => {
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 2));
    const pts = Array.from({ length: n + 1 }, (_, i) => at(pt(F, s, r, a0 + ((a1 - a0) * i) / n)));
    const len = pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    return len < 3 ? "" : k.pathOf(pts);
  };
  const ranges = profile.slice(0, -1).map((p0, i) => facingRanges(F, p0, profile[i + 1], from, to));
  for (let v = 0; v < profile.length; v++) {
    const [s, r] = profile[v];
    if (r < 0.5 || profile[v][2]) continue;
    const near = unionRanges([...(ranges[v - 1] || []), ...(ranges[v] || [])]);
    for (const [a0, a1] of near) if ((a1 - a0) * r * DEG > 2.5) lines.push(arc(s, r, a0, a1));
  }
  // at smooth vertices the silhouette runs on from one surface's limb to the next one's along the rim
  for (let v = 1; v < profile.length - 1; v++) {
    if (!profile[v][2]) continue;
    const ends = (list) => list.flat().filter((a) => Math.abs(a - from) > 1e-6 && Math.abs(a - to) > 1e-6);
    const A = Math.abs(profile[v][0] - profile[v - 1][0]) > 1e-6 ? ends(ranges[v - 1]) : [];
    const Bs = Math.abs(profile[v + 1][0] - profile[v][0]) > 1e-6 ? ends(ranges[v]) : [];
    for (const a of A) {
      if (!Bs.length) continue;
      const b = Bs.reduce((best, x) => (Math.abs(x - a) < Math.abs(best - a) ? x : best), Bs[0]);
      if (Math.abs(b - a) > 1e-3 && Math.abs(b - a) < 40) lines.push(arc(profile[v][0], profile[v][1], a, b));
    }
  }
  for (let g = 0; g < profile.length - 1; g++) {
    const p0 = profile[g];
    const p1 = profile[g + 1];
    if (Math.abs(p1[0] - p0[0]) < 1e-6) continue;
    for (const [a0, a1] of ranges[g]) for (const a of [a0, a1]) {
      if (Math.abs(a - from) < 1e-6 || Math.abs(a - to) < 1e-6) continue;
      lines.push(k.pathOf([at(pt(F, p0[0], p0[1], a)), at(pt(F, p1[0], p1[1], a))]));
    }
  }
  const outline = Math.abs(to - from) >= 359.9 ? G.outlineOf(profile, F, P, { fill: "hull" }).outline : "";
  return mat(cls, `<g class="iso-solid">${fill}${inner}${edge(lines.join(""), tone)}${outline ? edge(outline, "mid") : ""}</g>`);
}
// Arc on a turned part between two angles (degrees), only where it faces the camera.
const arcLine = (F, s, r, from, to, tone = "lo", slope = 0) => L(G.arcOf(F, s, r, P, { from: from * DEG, to: to * DEG, trim: 0, least: -0.02, slope }), { tone });
const KEEP = [CUT.to, CUT.from + 360];
const WIN = [CUT.from, CUT.to];

// ---------------------------------------------------------------- front pulley
// Draw order per pulley: what a hollow part shows behind the cut planes; the kept three quarters of each
// part (bands, no clipping); the cut faces; then what sits inside the cut quarter, in front of both planes.
function rollerSolid(theta, rc, half = 0) {
  const t = theta * DEG;
  const c = pt(FD, DRIVE.rollerS, rc, theta);
  const sgn = half < 0 ? -1 : 1;
  const tangent = [-Math.sin(t) * sgn, 0, Math.cos(t) * sgn];
  const Fr = G.frameAlong(c, tangent);
  const L2 = DRIVE.rollerLen / 2;
  const R = DRIVE.rollerR;
  const prof = half ? [[0, R], [L2 - 1, R, 1], [L2, R - 1.2, 1], [L2, 0]] : [[-L2, R - 1.2], [-L2 + 1, R, 1], [L2 - 1, R, 1], [L2, R - 1.2, 1], [L2, 0]];
  const body = G.solidOf(half ? [[0, 0], ...prof] : [[-L2, 0], ...prof], Fr, P);
  const cap = G.dot3(tangent, V) > 0 ? L2 : -L2;
  const ring = (r) => k.pathOf(Array.from({ length: 28 }, (_, i) => at(G.pointOf(Fr, cap + Math.sign(cap) * 0.05, r, (i / 28) * Math.PI * 2))), true);
  return `<g class="mat-roller" data-part="roller">${S(body, { tone: "mid" })}<path class="mt-sleeve" d="${ring(5.4)}"/><path class="mt-bore" d="${ring(3.6)}"/></g>`;
}
function driveInner() {
  const out = [];
  // behind the cut planes: the ramp plate, the rollers at 30° and 210°, the housing's inner wall, the boss
  const plateProfile = [[-42, 45.5], [-41, 47.5], [-39.6, 47.5], [-39, 46.5], [-39, 12.2]];
  out.push(kept(FD, plateProfile, "steel", { from: 0, to: 360 }));
  for (const a of DRIVE.rollerAngles) if (a !== CUT.from && a !== CUT.to && !(a > CUT.from && a < CUT.to)) out.push(`<g data-roller="${a}">${rollerSolid(a, BEAT.rollerIn)}</g>`);
  out.push(`<g data-drive-cavity data-part="front-pulley">${mat("mov", concave(FD, 50, -54, 50, Q.rampAt(50), "bore", -60, 70, 40))}${kept(FD, [[-37, 16.5], [Q.rampAt(18) - 0.7, 16.5]], "mov", { from: CUT.to, to: CUT.from + 360 })}</g>`);
  const behind = `<g data-drive-behind>${out.join("")}</g>`;
  // the moving face's kept three quarters, its cut faces with the boss and crank
  const mov = kept(FD, Q.driveMovableProfile(0).slice(2), "mov");
  const face = faces(FD, () => movableFace());
  const shafts = faces(FD, () => region(Q.collarSection(), "steel") + region([[0, -64], [8.2, -64], [8.2, 4], [0, 4]], "steel"));
  // inside the quarter: the plate's quarter, the roller at 150° and the near half of the one at 90°
  const plateQuarter = kept(FD, [[-41, 47.5], [-39.6, 47.5], [-39, 46.5], [-39, 12.2]], "steel", { from: WIN[0], to: WIN[1] });
  const front = DRIVE.rollerAngles.map((a) => (a > CUT.from && a < CUT.to ? `<g data-roller="${a}">${rollerSolid(a, BEAT.rollerIn)}</g>` : a === CUT.from || a === CUT.to ? `<g data-roller="${a}">${rollerSolid(a, BEAT.rollerIn, a === CUT.from ? 1 : -1)}</g>` : "")).join("");
  return { behind, moving: `<g data-drive-move data-part="front-pulley">${mov}${face}</g>`, shafts, front: plateQuarter + front };
}
// The moving face in section: a 5 mm cone, the housing wall, the hub and the ramp wall the rollers press,
// with the cored hollow between the cone and the ramp wall.
function movableFace(d = 0) {
  const cone = [[12.3, -6], [17, -2.52 - 17 * TAN], [52, -2.52 - 52 * TAN], [53, -16.4], [53, -20], [52.5, -21], [52.5, -53], [51.5, -54], [50, -54], [50, Q.rampAt(50)], [18, Q.rampAt(18)], [16.5, Q.rampAt(18) - 0.7], [16.5, -37], [12.3, -37]];
  const hollow = [[22, -2.52 - 22 * TAN - 4.2], [48.5, -2.52 - 48.5 * TAN - 4.2], [48.5, Q.rampAt(48.5) + 4.6], [22, Q.rampAt(22) + 4.6]];
  return region(Q.shiftV(cone, d), "mov") + `<path class="mt-hollow" d="${poly(Q.shiftV(hollow, d))}"/>` + edge(poly(Q.shiftV(hollow, d)), "lo");
}
function driveOuter() {
  const prof = Q.driveFixedProfile();
  const body = kept(FD, prof.slice(3), "alu");
  // cooling fins on the outer face, skipping the cut quarter
  const fins = [];
  for (let i = 0; i < Q.FAN.count; i++) {
    const a = Q.FAN.phase + (i * 360) / Q.FAN.count;
    const aa = ((a % 360) + 360) % 360;
    if (aa > CUT.from - 4 && aa < CUT.to + 4) continue;
    const t = aa * DEG;
    const Ff = G.frameOf([0, 0, 0], [-Math.sin(t), 0, Math.cos(t)], [Math.cos(t), 0, Math.sin(t)], [0, 1, 0]);
    fins.push(mat("alu", S(G.prismOf(Ff, Q.finSection(), -1.1, 1.1, P), { tone: "mid" })));
  }
  const face = faces(FD, () => region(Q.driveFixedSection(), "alu"));
  // washer, nut and the crank's thread end
  const nutProf = [[22.5, 14], [24, 14], [24, 11.6], [29.4, 11.6], [30, 10.8, 1], [30, 7.2], [27.6, 7.2], [27.6, 0]];
  const nut = kept(FD, nutProf, "steel", { tone: "mid" });
  const nutFace = faces(FD, () => region(Q.washerSection(), "steel") + region(Q.nutSection(), "steel") + region([[0, 4], [8.2, 4], [8.2, 26.5], [7.2, 27.6], [0, 27.6]], "steel"));
  // the three rollers hidden behind the faces, as ghost outlines the film can fade in ("enam roller")
  const ghosts = DRIVE.rollerAngles.filter((a) => !(a >= CUT.from && a <= CUT.to)).map((a) => {
    const t = a * DEG;
    const Fr = G.frameAlong(pt(FD, DRIVE.rollerS, BEAT.rollerIn, a), [-Math.sin(t), 0, Math.cos(t)]);
    const out = G.outlineOf([[-DRIVE.rollerLen / 2, 0], [-DRIVE.rollerLen / 2, DRIVE.rollerR], [DRIVE.rollerLen / 2, DRIVE.rollerR], [DRIVE.rollerLen / 2, 0]], Fr, P, { fill: "hull" }).outline;
    return `<g data-ghost-roller="${a}"><path class="mt-ghost" d="${out}"/></g>`;
  }).join("");
  return { kept: body + fins.join("") + `<g data-spin="drive"></g>`, face: face + nut + nutFace + `<g data-ghosts style="opacity:0">${ghosts}</g>` };
}

// ---------------------------------------------------------------- rear pulley and clutch
// A clutch shoe: its lining and body between its two ends (degrees), pushed out by (1 - gap) of its travel.
function shoeArc(centre, gap, part = "all") {
  const dr = Q.SHOE.travel * (1 - gap);
  const { s0, s1, inner, body, lining, span } = Q.SHOE;
  // a shoe across a cut plane is drawn in two pieces: its part inside the cut (in front of the planes) and
  // the rest (behind them, inside the bell)
  let from = centre - span / 2;
  let to = centre + span / 2;
  if (part === "in") [from, to] = [Math.max(from, CUT.from), Math.min(to, CUT.to)];
  if (part === "out") {
    if (to > CUT.from && from < CUT.from) to = CUT.from;
    if (from < CUT.to && to > CUT.to) from = CUT.to;
  }
  const lin = kept(FR, [[s0 + 1.5, lining + dr], [s1 - 1.5, lining + dr], [s1 - 1.5, body + dr]], "lining", { from, to });
  const shoe = kept(FR, [[s0, inner + dr], [s0, body + dr], [s0 + 1.5, body + dr], [s0 + 1.5, lining + dr]], "steel", { from, to }) + kept(FR, [[s1 - 1.5, body + dr], [s1, body + dr], [s1, inner + dr]], "steel", { from, to });
  const ends = [from, to].filter((a) => (part === "in" ? a !== CUT.from && a !== CUT.to : part === "out" ? a !== CUT.from && a !== CUT.to : true)).map((a) => {
    const t = a * DEG;
    const n = [-Math.sin(t) * (a === from ? -1 : 1), 0, Math.cos(t) * (a === from ? -1 : 1)];
    const nn = [n[0] * FR.u[0] + n[2] * FR.v[0], n[0] * FR.u[1] + n[2] * FR.v[1], n[0] * FR.u[2] + n[2] * FR.v[2]];
    if (G.dot3(nn, V) <= 0) return "";
    const quad = [[inner + dr, s0], [lining + dr, s0 + 1.5], [lining + dr, s1 - 1.5], [inner + dr, s1]].map(([r, ss]) => at(pt(FR, ss, r, a)));
    return mat("steel", `<path class="iso-shade" data-shade="${G.toneOf(nn, P)}" d="${k.pathOf(quad, true)}"/>${edge(k.pathOf(quad, true), "mid")}`);
  }).join("");
  return shoe + lin + ends;
}
const wire = (d) => `<path class="mt-wire-edge" d="${d}"/><path class="mt-wire" d="${d}"/>`;
function drivenInner() {
  const prof = Q.drivenFixedProfile();
  const body = kept(FR, prof, "steel");
  const face = faces(FR, () => region(Q.drivenFixedSection(), "steel") + region(Q.shaftSection(), "steel", "mid"));
  return body + face;
}
function drivenOuter() {
  // moving face: cone and back, then the spring round its sleeve
  const prof = Q.drivenMovableProfile(0);
  const cone = kept(FR, prof.slice(1, 7), "mov");
  const sleeve = kept(FR, prof.slice(6), "mov");
  const sp = Q.springPaths(0, at, V);
  const spring = `<g data-spring="back" data-part="spring">${wire(sp.back)}</g><g data-driven-sleeve data-part="rear-pulley">${sleeve}</g><g data-spring="front" data-part="spring">${wire(sp.front)}</g>`;
  const moveFace = faces(FR, () => region(Q.drivenMovableSection(0), "mov"));
  // clutch plate, the two shoes outside the quarter (seen through the cut), the bell
  const plateProf = [[56, 50], [57, 51, 1], [59.5, 51, 1], [60.5, 50, 1], [60.5, 21.6]];
  const plate = kept(FR, plateProf, "steel");
  const drum = mat("steel", concave(FR, Q.BELL.rIn, 61, Q.BELL.rIn, 88, "bore", -60, 70, 40));
  // the two shoes outside the cut, seen through it inside the bell
  const others = Q.SHOE.angles.map((a) => `<g data-shoe="${a}" data-part="shoe">${shoeArc(a, 1, "out")}</g>`).join("");
  const bell = kept(FR, Q.bellProfile().slice(0, -1), "steel");
  const faceStatic = faces(FR, () => region(Q.clutchPlateSection(), "steel") + region(Q.plateNutSection(), "steel") + `<g data-part="bell">${region(Q.bellSection(), "steel")}</g>` + region(Q.bellNutSection(), "steel"));
  const shoe = Q.SHOE.angles.filter((a) => a + Q.SHOE.span / 2 > CUT.from && a - Q.SHOE.span / 2 < CUT.to).map((a) => `<g data-shoe="${a}" data-part="shoe">${shoeArc(a, 1, "in")}</g>`).join("");
  const win = `<g data-spring="win" data-part="spring">${wire(sp.win)}</g>`;
  return { moving: `<g data-driven-move data-part="rear-pulley">${cone}${moveFace}</g>`, spring, plate: plate + drum + others, bell: `<g data-part="bell">${bell}</g>`, faces: faceStatic, front: win + shoe };
}

// ---------------------------------------------------------------- belt
const LIGHT = G.lightOf(P);
function beltSvg(x, inside) {
  const b = Q.beltShapes(x, at, V, LIGHT, 0, inside);
  const shade = (list, cls) => list.map((d, tone) => `<path class="${cls}" data-shade="${tone}" d="${d}"/>`).join("");
  return `<g class="mt-belt" data-part="belt" data-belt-layer="${inside ? "in" : "out"}"><g data-belt-inside>${shade(b.inside, "mt-belt-in")}<path class="mt-cog" d="${b.cogs}"/></g><g data-belt-back>${shade(b.back, "mt-belt-out")}</g><path class="mt-belt-side" data-belt-side fill-rule="${inside === null ? "evenodd" : "nonzero"}" d="${b.side}"/><path class="iso-line" data-tone="mid" data-belt-edge d="${b.outer}${b.inner}"/></g>`;
}
// The belt's sections where the cut planes cross it, and the run's end at the rear pulley's cut.
function beltCutSvg(x) {
  const c = Q.beltCuts(x);
  const sec = (rp) => Q.beltSection(rp, c.sb);
  const front = faceOf(FD, CUT.from, region(sec(c.drive90), "rubber"), ' data-belt-cut="drive90"') + faceOf(FD, CUT.to, region(sec(c.drive180), "rubber"), ' data-belt-cut="drive180"') + faceOf(FR, CUT.from, region(sec(c.driven90), "rubber"), ' data-belt-cut="driven90"');
  const rim = k.pathOf(c.rim.map(at), true);
  return front + `<path class="mt-cut" data-m="rubber" data-belt-rim d="${rim}"/><path class="iso-line" data-tone="mid" data-belt-rim-edge d="${rim}"/>`;
}
// The belt is drawn twice: outside the cut quarters between the pulleys' inner and outer faces, and inside
// them after everything else, where it stands in front of both cut planes.
let beltClipIds = null;
function beltClips() {
  if (!beltClipIds) {
    const hullD = sliceHull([[-12, 0], [-12, 56], [18, 56], [18, 0]], FD);
    const hullR = sliceHull([[-12, 0], [-12, 69], [18, 69], [18, 0]], FR);
    const id = `mt-beltclip-${++clipCount}`;
    defs.push(`<clipPath id="${id}-out"><path clip-rule="evenodd" d="${BIG}${k.pathOf(hullD, true)}${k.pathOf(hullR, true)}"/></clipPath><clipPath id="${id}-in"><path d="${k.pathOf(hullD, true)}${k.pathOf(hullR, true)}"/></clipPath>`);
    beltClipIds = { out: `clip-path="url(#${id}-out)"`, in: `clip-path="url(#${id}-in)"` };
  }
  return beltClipIds;
}

const DI = driveInner();
const DO = driveOuter();
const RO = drivenOuter();
const svgBody = [
  wheel(),
  engine(),
  caseTray(),
  airBox(),
  shock(),
  DI.behind,
  DI.moving,
  DI.shafts,
  DI.front,
  drivenInner(),
  beltSvg(0, false),
  DO.kept,
  DO.face,
  RO.moving,
  RO.spring,
  RO.plate,
  RO.bell,
  RO.faces,
  RO.front,
  beltSvg(0, true),
  `<g data-spin="bell"></g>`,
  `<g data-forces></g>`,
];

// The film's first two shots are drawn far from the cutaway in the same SVG: the bebek's gear pedal (exterior.mjs,
// camera PB) and the whole scooter (camera PS, a three-quarter front view like the brochure's). The scooter shot
// redraws the rear wheel, engine, case, air box and shock through PS; their live hooks are renamed so the page
// animates only the cutaway's.
useCamera(PS);
const EX = scooter({ kept, proj: PS });
const extShot = [EX.back, wheel(), engine(), caseTray(), airBox(), shock(), EX.front, EX.ghost].join("").replace(/data-tread /g, "data-tread-ext ").replace(/data-spin="wheel"/g, 'data-spin="wheel-ext"').replace(/data-wheel-spokes/g, "data-wheel-spokes-ext");
useCamera(P0);
const filmBody = [`<g data-shot="scooter">${extShot}</g>`, ...svgBody, `<g data-rings></g>`];
// The hook's split screen: the bebek's pedal (camera PB) in an inset over the top half while the main camera
// shows the BeAT below it; the inset slides away on "Motor matic?" and comes back for the loop.
const INSET_W = 512;
const INSET_H = 168;
const insetBox = (() => {
  const flat = PEDAL_POINTS.map((p) => k.iso(p, PB));
  const x0 = Math.min(...flat.map((p) => p[0]));
  const x1 = Math.max(...flat.map((p) => p[0]));
  const y0 = Math.min(...flat.map((p) => p[1]));
  const y1 = Math.max(...flat.map((p) => p[1]));
  let w = (x1 - x0) * 1.04;
  let h = (y1 - y0) * 1.04;
  if (w / h > INSET_W / INSET_H) h = w / (INSET_W / INSET_H);
  else w = h * (INSET_W / INSET_H);
  return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2 + h * 0.06, w, h].map((v) => +v.toFixed(2));
})();
const INSET = `<div class="mt-inset" data-inset><svg class="iso-svg mt-svg mt-inset-svg" viewBox="${insetBox.join(" ")}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bebek()}</svg><span class="mt-chip">MOTOR BEBEK</span></div><span class="mt-chip mt-chip-matic" data-inset-chip>MOTOR MATIC</span>`;
// The side view of the front pulley's two slanted halves and the belt between them (film only): squeezing
// the halves pushes the belt outward. live.js moves the movable half and the belt.
const CARD = `<div class="mt-card" data-squeeze-card><div class="mt-card-title">Puli depan, tampak samping</div><svg class="mt-card-svg" viewBox="0 0 330 244" aria-hidden="true">
<defs><pattern id="mt-card-hatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><path d="M0 0V7" class="mt-card-hatch-line"/></pattern></defs>
<path class="mt-card-axis" d="M16 214H314"/>
<path class="mt-card-half" data-card-fixed d=""/><path class="mt-card-hatch" data-card-fixed-hatch d=""/>
<path class="mt-card-half mt-card-mov" data-card-move d=""/><path class="mt-card-hatch" data-card-move-hatch d=""/>
<path class="mt-card-belt" data-card-belt d=""/>
<path class="mt-card-arrow" data-card-push d=""/><path class="mt-card-arrow" data-card-up d=""/>
<text class="mt-card-label" x="76" y="239">diam</text><text class="mt-card-label" data-card-move-label x="228" y="239">digeser roller</text>
<text class="mt-card-label mt-card-hot" data-card-up-label x="0" y="0">belt naik</text>
</svg></div>`;

const DATA = { P: P0, PS, VS: G.viewOf(PS), W, H, CUT, V: G.viewOf(P0), L: LIGHT };
const label = "Bak CVT motor matic 110 cc dengan tutupnya dilepas.";
const svg = `<svg class="iso-svg mt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${defs.join("")}</defs>${svgBody.join("")}</svg>`;
const FIGURE_CSS = readFileSync(join(HERE, "figure.css"), "utf8");
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^import .*$/gm, "").replace(/^export \{[^}]*\};?$/gm, "").replace(/^export /gm, "");
const script = kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\n" + readFileSync(join(HERE, "live.js"), "utf8");

function cardPage(theme) {
  const body = k.plateHtml({
    fig: "Fig 4",
    title: "CVT motor matic",
    hint: "Spasi gas · ← → waktu",
    readout: "1.700 rpm · 0 km/h",
    keys: [{ mark: "lit", label: "Roller: terlempar keluar makin kencang mesin berputar" }],
    caption: "CVT motor matic 110 cc.",
    body: `<div class="iso-stage mt-stage" tabindex="0">${svg}</div><div class="mt-live" aria-live="polite"></div>`,
  });
  return k.pageHtml({ title: "CVT motor matic", theme, body: `<style>${FIGURE_CSS}</style>${body}`, script, width: 820 });
}
writeFileSync(join(HERE, "matic.html"), cardPage("light"));
console.log("wrote matic.html", (svg.length / 1024).toFixed(0) + " KB svg");
const timelinePath = join(HERE, "film", "timeline.json");
if (existsSync(timelinePath)) {
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  const filmCss = existsSync(join(HERE, "film-figure.css")) ? readFileSync(join(HERE, "film-figure.css"), "utf8") : "";
  const filmSvg = `<svg class="iso-svg mt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${defs.join("")}</defs>${filmBody.join("")}</svg>`;
  writeFileSync(join(HERE, "film", "film.html"), filmPage({ svg: filmSvg + CARD + INSET, script, timeline, css: FIGURE_CSS + filmCss, unit: "rpm", spark: timeline.spark, tags: timeline.tagList || [], title: "Matic film" }));
  console.log("wrote film/film.html");
}
// A still of the whole scooter for checking the exterior: dev/scooter.html (light theme, film line weight).
{
  for (const [name, points, proj] of [["scooter", SCOOTER_POINTS, PS], ["pedal", PEDAL_POINTS, PB]]) {
  const body = name === "pedal" ? [bebek()] : filmBody;
  const flat = points.map((p) => k.iso(p, proj));
  const x0 = Math.min(...flat.map((p) => p[0])) - 30;
  const y0 = Math.min(...flat.map((p) => p[1])) - 30;
  const w = Math.max(...flat.map((p) => p[0])) + 30 - x0;
  const h = Math.max(...flat.map((p) => p[1])) + 30 - y0;
  const dev = `<svg class="iso-svg mt-svg" viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" style="width:1400px;height:auto;display:block"><defs>${defs.join("")}</defs>${body.join("").replace('data-ghost-pedal style="opacity:0"', "data-ghost-pedal")}</svg>`;
  const { mkdirSync } = await import("node:fs");
  mkdirSync(join(HERE, "dev"), { recursive: true });
  writeFileSync(join(HERE, "dev", `${name}.html`), k.pageHtml({ title: name, theme: "light", body: `<style>${FIGURE_CSS}.iso{--anatomy-weight:1.1px}</style>${dev}`, script: "", width: 1400 }));
  console.log(`wrote dev/${name}.html`);
  }
}
