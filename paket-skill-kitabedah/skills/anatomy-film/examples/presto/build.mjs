// Panci presto: an 8 L, 24 cm aluminium pressure cooker on a one-burner gas stove, with a 100° wedge cut
// out of the side facing the camera. Inside, a bandeng lies on a banana leaf on the steaming rack over the
// water. node build.mjs writes presto.html and presto-dark.html (card) and, when film/timeline.json
// exists, film/film.html.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";
import { filmPage } from "./kit/film-page.mjs";
import { PRESTO, simulate, setBar } from "./model.mjs";
import { DEG, CUT, POT, LID, LUGS, PIPE, WEIGHT, SAFETY, LOCK, RACK, WATER, HANDLE, FISH, STOVE, FISH_BODY, FISH_FINS, lidZ, lidInZ, fishWorld, fishAt, planeAt, topAt, matrixAttr, fix, poly, rng, potSection, waterSection, lidSection, GASKET, lidProfile, weightSection, weightProfile, safetyParts, lockParts, fishSkeleton } from "./parts.mjs";
import { W, H, AZ, P } from "./view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const F = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => (d ? k.lineSvg(d, style) : "");
const D = (points, style) => k.dotsSvg(points, style);
const A = AZ * DEG;
const radial = (r, phi, z) => [r * Math.cos(phi * DEG), r * Math.sin(phi * DEG), z];
const mat = (cls, svg) => `<g class="mat-${cls}">${svg}</g>`;

const defs = [];
let clipCount = 0;
const BIG = `M-3000 -3000H${W + 3000}V${H + 3000}H-3000Z`;

// Screen hull of a turned part's slice between two angles (its own axis vertical through cx, cy).
function sliceHull(profile, from, to, cx = 0, cy = 0) {
  const points = [];
  for (const [s, r] of profile) {
    points.push(at([cx, cy, s]));
    if (r < 1e-6) continue;
    for (let i = 0; i <= 30; i++) {
      const a = (from + ((to - from) * i) / 30) * DEG;
      points.push(at([cx + r * Math.cos(a), cy + r * Math.sin(a), s]));
    }
  }
  return G.hullOf(points);
}
function clips(hull, name) {
  const id = `pr-${name}-${++clipCount}`;
  const d = k.pathOf(hull, true);
  defs.push(`<clipPath id="${id}-out"><path clip-rule="evenodd" d="${BIG}${d}"/></clipPath><clipPath id="${id}-in"><path d="${d}"/></clipPath>`);
  return { out: `clip-path="url(#${id}-out)"`, in: `clip-path="url(#${id}-in)"`, d };
}
// Keep the part outside the wedge (or, for a part centred on a cut face, outside its removed half).
const wedgeOut = (svg, profile, name) => `<g ${clips(sliceHull(profile, CUT.from, CUT.to), name).out}>${svg}</g>`;
function halfOut(svg, profile, name, phi, r) {
  const [cx, cy] = [r * Math.cos(phi * DEG), r * Math.sin(phi * DEG)];
  // the removed half lies on the wedge side of the cut face
  const inward = phi === CUT.to ? [Math.sin(phi * DEG), -Math.cos(phi * DEG)] : [-Math.sin(phi * DEG), Math.cos(phi * DEG)];
  const mid = Math.atan2(inward[1], inward[0]) / DEG;
  return `<g ${clips(sliceHull(profile, mid - 90, mid + 90, cx, cy), name).out}>${svg}</g>`;
}

// Concave bands of a surface of revolution seen from inside, between two angles (default the back half).
function concave(r0, z0, r1, z1, kind, from = AZ + 90, to = AZ + 270, steps = 56) {
  const bands = [[], [], [], [], []];
  const slope = (r1 - r0) / (z1 - z0 || 1e-9);
  for (let i = 0; i < steps; i++) {
    const a0 = (from + ((to - from) * i) / steps) * DEG;
    const a1 = (from + ((to - from) * (i + 1)) / steps) * DEG;
    const mid = (a0 + a1) / 2;
    const n = [-Math.cos(mid), -Math.sin(mid), slope];
    const tone = G.toneOf(n, P);
    bands[tone].push(k.pathOf([at([r1 * Math.cos(a0), r1 * Math.sin(a0), z1]), at([r1 * Math.cos(a1), r1 * Math.sin(a1), z1]), at([r0 * Math.cos(a1), r0 * Math.sin(a1), z0]), at([r0 * Math.cos(a0), r0 * Math.sin(a0), z0])], true));
  }
  return bands.map((list, tone) => (list.length ? `<path class="pr-${kind}" data-shade="${tone}" d="${list.join("")}"/>` : "")).join("");
}
// Outside bands of a surface of revolution between two angles (for the slivers of thin parts on the axis
// that the wedge leaves standing), with their silhouette and cut edges.
function convex(r0, z0, r1, z1, from, to, steps = 10, cx = 0, cy = 0) {
  const bands = [[], [], [], [], []];
  const slope = (r1 - r0) / (z1 - z0 || 1e-9);
  const p = (r, a, z) => at([cx + r * Math.cos(a), cy + r * Math.sin(a), z]);
  for (let i = 0; i < steps; i++) {
    const a0 = (from + ((to - from) * i) / steps) * DEG;
    const a1 = (from + ((to - from) * (i + 1)) / steps) * DEG;
    const mid = (a0 + a1) / 2;
    const tone = G.toneOf([Math.cos(mid), Math.sin(mid), -slope], P);
    bands[tone].push(k.pathOf([p(r1, a0, z1), p(r1, a1, z1), p(r0, a1, z0), p(r0, a0, z0)], true));
  }
  const fill = bands.map((list, tone) => (list.length ? (tone === 4 ? `<path class="iso-top" d="${list.join("")}"/>` : `<path class="iso-shade" data-shade="${tone}" d="${list.join("")}"/>`) : "")).join("");
  const sides = k.pathOf([p(r0, from * DEG, z0), p(r1, from * DEG, z1)]) + k.pathOf([p(r0, to * DEG, z0), p(r1, to * DEG, z1)]);
  return { fill, sides };
}
const annulus = (rIn, rOut, from, to) => {
  const a = from * DEG;
  const b = to * DEG;
  const large = to - from > 180 ? 1 : 0;
  return `M${fix(rOut * Math.cos(a))} ${fix(rOut * Math.sin(a))}A${rOut} ${rOut} 0 ${large} 1 ${fix(rOut * Math.cos(b))} ${fix(rOut * Math.sin(b))}L${fix(rIn * Math.cos(b))} ${fix(rIn * Math.sin(b))}A${rIn} ${rIn} 0 ${large} 0 ${fix(rIn * Math.cos(a))} ${fix(rIn * Math.sin(a))}Z`;
};
const sector = (r, from, to) => {
  const a = from * DEG;
  const b = to * DEG;
  const large = to - from > 180 ? 1 : 0;
  return `M0 0L${fix(r * Math.cos(a))} ${fix(r * Math.sin(a))}A${r} ${r} 0 ${large} 1 ${fix(r * Math.cos(b))} ${fix(r * Math.sin(b))}Z`;
};
const KEEP = [CUT.to, 360 + CUT.from];
const topPlane = (h) => matrixAttr(topAt(P, h));
const faceTone = (theta) => {
  const inward = theta === CUT.to ? [Math.sin(theta * DEG), -Math.cos(theta * DEG), 0] : [-Math.sin(theta * DEG), Math.cos(theta * DEG), 0];
  return G.toneOf(inward, P);
};
const cut = (d, m, extra = "") => `<path class="pr-cut" data-m="${m}" d="${d}"${extra}/>`;
const edge = (d, t = "lo") => `<path class="iso-line" data-tone="${t}" d="${d}"/>`;
const region = (points, m, t = "mid", extra = "") => cut(poly(points), m, extra) + edge(poly(points), t);

// ---------------------------------------------------------------- stove
function stove() {
  const out = [];
  const { x0, x1, y0, y1, z0, z1 } = STOVE;
  out.push(`<path class="iso-halo" d="${k.slabOf({ x: x0 + 6, y: y0 + 6, w: x1 - x0 - 12, d: y1 - y0 - 12, r: 16 }, z0 - 6, 2, P).fill}"/>`);
  for (const [x, y] of [[x0 + 26, y0 + 26], [x1 - 26, y0 + 26], [x0 + 26, y1 - 26], [x1 - 26, y1 - 26]]) out.push(mat("rubber", S(k.cylinder(x, y, 11, z0 - 6, 6, P, 24), { tone: "mid" })));
  out.push(mat("body", S(k.slabOf({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, r: 18 }, z0, z1 - z0 - 4, P, 8, 1.2), { tone: "mid" })));
  // front panel: label plate, knob with its flame scale
  const face = (y, z) => at([x1 + 0.1, y, z]);
  const plate = [[-96, -48], [-40, -48], [-40, -70], [-96, -70]].map(([y, z]) => face(y, z));
  out.push(`<path class="pr-plate" d="${k.pathOf(plate, true)}"/>${L(k.pathOf(plate, true), { tone: "lo" })}`);
  out.push(L([[-90, -55], [-50, -55], [-90, -60], [-56, -60], [-90, -65], [-62, -65]].reduce((d, p, i, a) => (i % 2 ? d + k.pathOf([face(...a[i - 1]), face(...p)]) : d), ""), { tone: "lo", free: true }));
  for (const [y, z] of [[-93, -51], [-43, -51], [-93, -67], [-43, -67]]) out.push(D([face(y, z)], { size: 0.55, tone: "mid" }));
  const KF = G.frameAlong([x1, 20, -60], [1, 0, 0]);
  const ticks = [];
  for (let i = 0; i <= 8; i++) {
    const a = (-120 + i * 30) * DEG;
    const r0 = 21.5;
    const r1 = i % 4 === 0 ? 26 : 24;
    ticks.push(k.pathOf([at([x1 + 0.1, 20 + r0 * Math.sin(a), -60 + r0 * Math.cos(a)]), at([x1 + 0.1, 20 + r1 * Math.sin(a), -60 + r1 * Math.cos(a)])]));
  }
  const bezel = k.pathOf(Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return at([x1 + 0.1, 20 + 21.5 * Math.sin(a), -60 + 21.5 * Math.cos(a)]);
  }), true);
  out.push(L(bezel, { tone: "lo" }) + L(ticks.join(""), { tone: "mid" }));
  out.push(mat("dark", S(G.solidOf([[0, 18], [2, 18, 1], [3.2, 17], [10, 16], [13, 15.2, 1], [14, 13, 1], [14, 0]], KF, P), { tone: "mid" })));
  out.push(mat("dark", S(k.slabOf({ x: x1 + 13.6, y: 17.6, w: 3, d: 4.8, r: 1.2 }, -76, 32, P, 3), { tone: "mid" })));
  out.push(D([at([x1 + 14.2, 20, -50])], { size: 0.9, tone: "hi" }));
  // top plate, dark enamel, and its burner well
  out.push(mat("enamel", S(k.slabOf({ x: x0 + 2, y: y0 + 2, w: x1 - x0 - 4, d: y1 - y0 - 4, r: 16 }, z1 - 4, 4, P, 8, 1.4), { tone: "mid" })));
  for (const [x, y] of [[x0 + 14, y0 + 14], [x1 - 14, y0 + 14], [x0 + 14, y1 - 14], [x1 - 14, y1 - 14]]) out.push(`<circle class="pr-screw" cx="${fix(at([x, y, z1])[0])}" cy="${fix(at([x, y, z1])[1])}" r="1.1"/>`);
  out.push(`<g transform="${topPlane(z1)}"><circle class="pr-well" r="${STOVE.bowl}"/></g>`);
  out.push(mat("enamel", concave(STOVE.bowl, z1 - 4, STOVE.bowl, z1, "well")));
  out.push(`<g transform="${topPlane(z1 - 4)}"><circle class="pr-wellfloor" r="${STOVE.bowl - 0.2}"/></g>`);
  out.push(L(k.ring(0, 0, STOVE.bowl, z1, P, 96), { tone: "mid" }));
  return out.join("");
}

// The burner, the pan support and the flames (back flames before the burner head, front ones after).
function burner() {
  const out = { back: [], front: [] };
  const z1 = STOVE.z1;
  const fingers = Array.from({ length: STOVE.fingers }, (_, i) => -10 + i * 72);
  const finger = (phi) => {
    const a = phi * DEG;
    const Ff = G.frameOf([0, 0, 0], [-Math.sin(a), Math.cos(a), 0], [Math.cos(a), Math.sin(a), 0], [0, 0, 1]);
    return mat("iron", S(G.prismOf(Ff, [[52, -6], [90, z1 + 3], [97, z1 + 3], [97, z1 + 8], [80, 0], [52, 0]], -2.6, 2.6, P), { tone: "mid" }));
  };
  const ring = mat("iron", S(G.ringBand(z1, z1 + 3, 88, 97, F, P), { tone: "mid" }));
  const depth = (phi) => Math.cos(phi * DEG - A);
  for (const phi of fingers) (depth(phi) < 0 ? out.back : out.front).push({ phi, svg: finger(phi) });
  const head = mat("brass", S(G.solidOf([[z1 - 4, 46], [z1 + 1, 46], [z1 + 2.4, 42, 1], [-18, 42], [-16.6, 40.6]], F, P), { tone: "mid", inner: L(G.arcOf(F, -21, 42, P), { tone: "lo" }) }));
  const ports = G.dotsOf(F, -18.4, 42.1, 40, P, { least: 0.25 }).map(([x, y]) => `<rect class="pr-port" x="${fix(x - 0.9)}" y="${fix(y - 1.1)}" width="1.8" height="2.2" rx=".6"/>`).join("");
  const cap = mat("enamel", S(G.solidOf([[-16.6, 37], [-14.6, 37.6, 1], [-12.4, 36, 1], [-11.4, 28, 1], [-11, 0]], F, P), { tone: "mid" }));
  return {
    back: `${ring}${out.back.map((f) => f.svg).join("")}<g class="pr-flames" data-flames="back"></g>${head}${ports}`,
    front: `${cap}<g class="pr-flames" data-flames="front"></g>${out.front.map((f) => f.svg).join("")}`,
  };
}

// ---------------------------------------------------------------- pot
function potInside() {
  const out = [];
  const { rIn, floor, rim, innerCorner } = POT;
  out.push(concave(rIn, floor + innerCorner, rIn, rim, "coat"));
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * 90 * DEG;
    const a1 = ((i + 1) / 4) * 90 * DEG;
    const r = (a) => rIn - innerCorner + innerCorner * Math.sin(a);
    const z = (a) => floor + innerCorner - innerCorner * Math.cos(a);
    out.push(concave(r(a0), z(a0), r(a1), z(a1), "coat"));
  }
  // engraved fill marks on the inside wall: 1/2 (food that foams) and 2/3, the most a presto may hold
  const mark = (z, a0, a1) => k.pathOf(Array.from({ length: 9 }, (_, i) => at(radial(rIn - 0.05, a0 + ((a1 - a0) * i) / 8, z))));
  const half = POT.floor + (POT.rim - POT.floor) / 2;
  const twoThirds = POT.floor + ((POT.rim - POT.floor) * 2) / 3;
  out.push(`<path class="pr-mark" d="${mark(twoThirds, 196, 222)}"/><path class="pr-mark" d="${mark(half, 200, 218)}"/>`);
  out.push(`<path class="pr-mark" d="${k.pathOf([at(radial(rIn - 0.05, 209, half)), at(radial(rIn - 0.05, 209, twoThirds))])}"/>`);
  // rivet heads of the helper handle's bracket
  for (const z of [158, 170]) for (const d of [-7, 7]) {
    const [x, y] = at(radial(rIn - 0.4, HANDLE.helper + d / 1.2, z));
    out.push(`<ellipse class="pr-rivet" cx="${fix(x)}" cy="${fix(y)}" rx="1.9" ry="1.6"/>`);
  }
  out.push(`<g transform="${topPlane(floor)}"><path class="pr-floor" d="${sector(rIn - innerCorner, KEEP[0], KEEP[1])}"/>${[30, 60, 90].map((r) => `<path class="pr-spin" d="M${fix(r * Math.cos(KEEP[0] * DEG))} ${fix(r * Math.sin(KEEP[0] * DEG))}A${r} ${r} 0 1 1 ${fix(r * Math.cos(KEEP[1] * DEG))} ${fix(r * Math.sin(KEEP[1] * DEG))}"/>`).join("")}</g>`);
  return `<g class="pr-inside">${out.join("")}</g>`;
}

// Water: its top surface in the kept sector and its cut faces (live: bubbles and ripples).
function waterTop() {
  return `<g transform="${topPlane(WATER.top)}" data-water-top><path class="pr-water-top" d="${sector(POT.rIn - 0.4, KEEP[0], KEEP[1])}"/><g data-ripples></g></g>`;
}

// The steaming rack: a perforated disc on three bent legs.
function rack() {
  const out = [];
  const { r, top, thick, legR } = RACK;
  for (const phi of RACK.legs) {
    if (phi > CUT.from && phi < CUT.to) continue;
    const [x, y] = [legR * Math.cos(phi * DEG), legR * Math.sin(phi * DEG)];
    out.push(mat("steel", S(k.cylinder(x, y, 2.2, POT.floor, top - thick - POT.floor, P, 12), { tone: "mid", crease: "none" })));
    out.push(mat("steel", S(k.cylinder(x, y, 4.2, POT.floor, 1.6, P, 16), { tone: "mid" })));
  }
  const holes = [];
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = i * 13 + (j % 2 ? 6.5 : 0);
    const y = j * 11.3;
    const rr = Math.hypot(x, y);
    const phi = ((Math.atan2(y, x) / DEG) + 360) % 360;
    const inWedge = phi < CUT.to || phi > 360 + CUT.from;
    if (rr > r - 9 || (inWedge && rr > 4)) continue;
    holes.push(`<circle class="pr-hole" cx="${fix(x)}" cy="${fix(y)}" r="3.4"/>`);
  }
  const plate = `<path class="pr-rack" d="${sector(r, KEEP[0], KEEP[1])}"/>${holes.join("")}<path class="pr-rack-rim" d="M${fix(r * Math.cos(KEEP[0] * DEG))} ${fix(r * Math.sin(KEEP[0] * DEG))}A${r} ${r} 0 1 1 ${fix(r * Math.cos(KEEP[1] * DEG))} ${fix(r * Math.sin(KEEP[1] * DEG))}"/>`;
  out.push(`<g transform="${topPlane(top)}">${plate}</g>`);
  return out.join("");
}

// ---------------------------------------------------------------- the bandeng
// The fish lies on its side; its upper flank is a half-ellipse in cross-section, thickest along the spine.
const fishSpan = (s) => {
  const sideOf = (top) => FISH_BODY.filter(([x, w]) => x <= 62 && (top ? w > 0 : w < 0)).sort((a, b) => a[0] - b[0]);
  const value = (list) => {
    if (s <= list[0][0]) return list[0][1];
    for (let i = 0; i < list.length - 1; i++) if (s <= list[i + 1][0]) return list[i][1] + ((list[i + 1][1] - list[i][1]) * (s - list[i][0])) / (list[i + 1][0] - list[i][0]);
    return list[list.length - 1][1];
  };
  return [value(sideOf(false)), value(sideOf(true))];
};
const thickness = (s) => 25 * Math.sqrt(Math.max(0.12, Math.min(1, (s + 97) / 45))) * Math.max(0.24, Math.min(1, (64 - s) / 52));
function fishZ(s, w) {
  const [lo, hi] = fishSpan(s);
  const c = (lo + hi) / 2;
  const half = Math.max(1, (hi - lo) / 2);
  const n = Math.max(-1, Math.min(1, (w - c) / half));
  const t = thickness(s);
  return FISH.z0 + t / 2 + (t / 2) * Math.sqrt(1 - n * n);
}
const fishPt = (s, w, lift = 0) => at(fishWorld(s, w, fishZ(s, w) + lift));
const fishPath = (points, closed = false, lift = 0) => k.pathOf(points.map(([s, w]) => fishPt(s, w, lift)), closed);
const fishFlat = (points, z, closed = true) => k.pathOf(points.map(([s, w]) => at(fishWorld(s, w, z))), closed);

function bodyOutline(lift = 0) {
  const top = [];
  const bottom = [];
  for (let s = -95; s <= 62.01; s += 2.5) {
    const [lo, hi] = fishSpan(s);
    top.push([s, hi]);
    bottom.push([s, lo]);
  }
  const zEdge = (s) => FISH.z0 + thickness(s) / 2;
  const ring = [...top, ...bottom.reverse()];
  return { ring, d: k.pathOf(ring.map(([s, w]) => at(fishWorld(s, w, zEdge(s) + lift))), true), zEdge };
}

function fish() {
  const out = [];
  const body = bodyOutline();
  const sk = fishSkeleton();
  const clipId = `pr-fishclip-${++clipCount}`;
  // the visible outline from above is the top half's surface: sample it densely and hull per strip
  const topRing = [];
  for (let s = -95; s <= 62.01; s += 2.5) topRing.push(fishPt(s, fishSpan(s)[1]));
  const lowRing = [];
  for (let s = 62; s >= -95; s -= 2.5) lowRing.push(fishPt(s, fishSpan(s)[0]));
  const silhouette = k.pathOf([...topRing, ...lowRing], true);
  // the belly side faces the camera: a band from the equator down the lower half
  const belly = [];
  for (let s = -95; s <= 62.01; s += 2.5) belly.push(at(fishWorld(s, fishSpan(s)[0], FISH.z0 + thickness(s) * 0.5)));
  const bellyLow = [];
  for (let s = 62; s >= -95; s -= 2.5) bellyLow.push(at(fishWorld(s, fishSpan(s)[0] + 1.6, FISH.z0 + thickness(s) * 0.16)));
  defs.push(`<clipPath id="${clipId}"><path d="${silhouette}"/></clipPath>`);
  // fins lying on the leaf, behind the body
  const finAt = (list, z) => `<path class="pr-fin" d="${fishFlat(list, z)}"/>`;
  out.push(`<g class="pr-fins" data-part="fins">${finAt(FISH_FINS.dorsal, FISH.z0 + 8)}${finAt(FISH_FINS.pelvic, FISH.z0 + 4)}${finAt(FISH_FINS.anal, FISH.z0 + 4)}`);
  const caudal = FISH_BODY.filter(([s]) => s >= 57);
  out.push(`<path class="pr-fin pr-tail" d="${fishFlat(caudal, FISH.z0 + 3.2)}"/>`);
  const finRays = [];
  for (const [name, list] of [["dorsal", FISH_FINS.dorsal], ["pelvic", FISH_FINS.pelvic], ["anal", FISH_FINS.anal]]) {
    const z = name === "dorsal" ? FISH.z0 + 8 : FISH.z0 + 4;
    const [a, tip, tip2, b] = list;
    for (let i = 1; i <= 5; i++) {
      const f = i / 6;
      const base = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const end = [tip[0] + (tip2[0] - tip[0]) * f, tip[1] + (tip2[1] - tip[1]) * f];
      finRays.push(fishFlat([base, [base[0] + (end[0] - base[0]) * 0.94, base[1] + (end[1] - base[1]) * 0.94]], z, false));
    }
  }
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    const tip = [90.5 - Math.abs(i) * 2, (i > 0 ? 5 : -5) + i * 5.3];
    finRays.push(fishFlat([[61, i * 0.8], [72, i * 2.2], tip], FISH.z0 + 3.2, false));
  }
  out.push(`<path class="pr-finray" d="${finRays.join("")}"/>${edge(fishFlat(caudal, FISH.z0 + 3.2), "mid")}${edge(fishFlat(FISH_FINS.dorsal, FISH.z0 + 8), "mid")}${edge(fishFlat(FISH_FINS.pelvic, FISH.z0 + 4), "mid")}${edge(fishFlat(FISH_FINS.anal, FISH.z0 + 4), "mid")}</g>`);
  // body
  out.push(`<path class="pr-belly" d="${k.pathOf([...belly, ...bellyLow], true)}"/>`);
  out.push(`<path class="pr-flesh" d="${silhouette}"/>`);
  // the skin: silver flank, darker back, scales and the lateral line (fades away under x-ray)
  const scales = [];
  for (let s = -58; s <= 58; s += 4.2) {
    const [lo, hi] = fishSpan(s);
    for (let w = lo + 2; w <= hi - 1.5; w += 3.6) {
      const ss = s + ((Math.round((w - lo) / 3.6) % 2) * 2.1);
      scales.push(fishPath([[ss - 1.3, w + 1.9], [ss + 0.4, w + 1.3], [ss + 1.1, w], [ss + 0.4, w - 1.3], [ss - 1.3, w - 1.9]]));
    }
  }
  const back = [];
  for (let s = -86; s <= 60.01; s += 2.5) back.push([s, fishSpan(s)[1]]);
  for (let s = 60; s >= -86; s -= 2.5) {
    const [lo, hi] = fishSpan(s);
    back.push([s, hi - (hi - lo) * 0.3]);
  }
  const lateral = [];
  for (let s = -60; s <= 58; s += 3) lateral.push([s, sk.spineAt(s) + 0.5]);
  out.push(`<g class="pr-skin" clip-path="url(#${clipId})"><path class="pr-skin-flank" d="${silhouette}"/><path class="pr-skin-back" d="${fishPath(back, true)}"/><path class="pr-scale" d="${scales.join("")}"/><path class="pr-lateral" d="${fishPath(lateral)}"/></g>`);
  // head: gill cover, eye with its fatty eyelid, mouth
  const gill = [[-64, 17], [-60.6, 9], [-59.6, 0], [-61, -8.4], [-64.8, -14]];
  out.push(`<path class="pr-gill" d="${fishPath(gill)}"/>`);
  const eye = fishPt(-82.5, 3.6);
  out.push(`<ellipse class="pr-eyelid" cx="${fix(eye[0])}" cy="${fix(eye[1])}" rx="6.4" ry="4.4"/><ellipse class="pr-eye" cx="${fix(eye[0])}" cy="${fix(eye[1])}" rx="3.2" ry="2.4"/><circle class="pr-glint" cx="${fix(eye[0] - 1)}" cy="${fix(eye[1] - 0.8)}" r="0.8"/>`);
  out.push(`<path class="pr-gill" d="${fishPath([[-94.6, 0.4], [-90, -1.6], [-86.6, -1.2]])}"/>`);
  out.push(`<path class="pr-fin pr-pectoral" d="${fishPath(FISH_FINS.pectoral, true, 0.6)}"/>${edge(fishPath(FISH_FINS.pectoral, true, 0.6), "mid")}`);
  // x-ray skeleton: hard bones (crisp, white) and the same bones softened (limp, cream); --xray and --soft
  // set from the film
  const mid = (points, closedPath = false) => k.pathOf(points.map(([s, w]) => at(fishWorld(s, w, FISH.z0 + thickness(s) / 2 + 1.5))), closedPath);
  const bones = (soft) => {
    const r = rng(soft ? 71 : 17);
    const fishPath = mid;
    const sag = (pts) => (soft ? pts.map(([s, w], i) => [s + (r() - 0.5) * 0.5, w + (i ? Math.sin(s * 0.9 + i) * 0.9 - 0.5 * i : 0)]) : pts);
    const every = (list) => list.filter((_, i) => i % 2 === 0);
    const lines = [...every(sk.neural), ...every(sk.ribs), ...every(sk.haemal)].map((pts) => fishPath(sag(pts)));
    const fine = sk.fine.map(([a, b, f1, f2]) => fishPath(sag([a, b])) + fishPath(sag([b, f1])) + fishPath(sag([b, f2])));
    const caudal = sk.caudal.map((pts) => fishPath(sag(pts)));
    const verts = sk.vertebrae.map(([s, w]) => fishPath([[s - 1.2, w - 2], [s + 1.2, w - 2], [s + 0.7, w], [s + 1.2, w + 2], [s - 1.2, w + 2], [s - 0.7, w]], true));
    const skull = fishPath(sk.skull, true) + fishPath(sk.gill);
    return { lines: lines.join(""), fine: fine.join(""), caudal: caudal.join(""), verts: verts.join(""), skull };
  };
  const hard = bones(false);
  const soft = bones(true);
  const layer = (b, kind) => `<g class="pr-bones" data-bones="${kind}"><path class="pr-skullfill" d="${mid(sk.skull, true)}"/><path class="pr-bone-edge pr-skull" d="${b.skull}"/><path class="pr-bone-edge" d="${b.lines}${b.caudal}"/><path class="pr-bone-edge pr-fine" d="${b.fine}"/><path class="pr-vert-edge" d="${b.verts}"/><path class="pr-bone pr-skull" d="${b.skull}"/><path class="pr-bone" d="${b.lines}${b.caudal}"/><path class="pr-bone pr-fine" d="${b.fine}"/><path class="pr-vert" d="${b.verts}"/></g>`;
  out.push(`<g class="pr-xray" data-part="bones" clip-path="url(#${clipId})"><path class="pr-xray-flesh" d="${silhouette}"/>${layer(hard, "hard")}${layer(soft, "soft")}</g>`);
  out.push(edge(silhouette, "mid"));
  return `<g class="pr-fish" data-part="fish" data-fish>${out.join("")}</g>`;
}

// Banana leaf lining the rack under the fish, cut round to fit the pot.
function leaf() {
  const z = RACK.top + 0.5;
  const m = matrixAttr(fishAt(P, z));
  const id = `pr-leafclip-${++clipCount}`;
  const axisW = -Math.hypot(...FISH.c);
  defs.push(`<clipPath id="${id}"><circle cx="0" cy="${fix(axisW)}" r="${RACK.r - 3}"/></clipPath>`);
  const outline = [[-112, -33], [-60, -35.5], [0, -34], [60, -36], [112, -33], [112, 41], [60, 43], [0, 41], [-60, 43.5], [-112, 41]];
  const veins = [];
  for (let s = -110; s <= 110; s += 3.4) veins.push(`M${fix(s)} -31L${fix(s + 2.2)} 39`);
  return `<g class="pr-leaf" transform="${m}"><g clip-path="url(#${id})"><path class="pr-leaf-fill" d="${poly(outline)}"/><path class="pr-vein" d="${veins.join("")}"/><path class="pr-midrib" d="M-112 -27.6L112 -27.6"/>${`<path class="iso-line" data-tone="mid" d="${poly(outline)}"/>`}</g></g>`;
}

// ---------------------------------------------------------------- cut faces
function potFace(theta) {
  const tone = faceTone(theta);
  const m = matrixAttr(planeAt(P, theta));
  const out = [];
  out.push(region(potSection(), "alu", "mid"));
  out.push(`<path class="pr-water" d="${poly(waterSection(WATER.top))}"/><path class="pr-waterline" d="M0 ${WATER.top}L${POT.rIn - 0.3} ${WATER.top}"/><g data-bubbles="${theta}"></g>`);
  out.push(region([[0, RACK.top - RACK.thick], [RACK.r, RACK.top - RACK.thick], [RACK.r, RACK.top], [0, RACK.top]], "steel", "mid"));
  return `<g class="pr-face" data-face="${theta}" data-shade="${tone}" transform="${m}">${out.join("")}</g>`;
}

// Lid and gasket in a cut face (moves with the lid).
function lidFace(theta) {
  const tone = faceTone(theta);
  const m = matrixAttr(planeAt(P, theta));
  return `<g class="pr-face" data-face="${theta}" data-shade="${tone}" transform="${m}"><g data-part="gasket">${region(GASKET, "rubber", "mid")}</g>${region(lidSection(), "alu", "mid")}</g>`;
}

// The vent pipe, its nut and washer in a cut face, with the clog that the film can drop into the bore.
// Drawn after the lid's outside: everything here stands above the lid or hangs under it inside the wedge.
function pipeFace(theta) {
  const tone = faceTone(theta);
  const m = matrixAttr(planeAt(P, theta));
  const { bore, r, tipR, bottom, tip, nut, washer } = PIPE;
  const out = [`<g data-part="pipe">${region([[bore, bottom], [r, bottom], [r, 226], [tipR, tip], [bore, tip]], "steel", "mid")}${region([[r, 196], [nut, 196], [nut, lidInZ(0) - 0.05], [r, lidInZ(0) - 0.05]], "steel", "mid")}${region([[r, lidZ(0) + 0.05], [washer, lidZ(0) + 0.05], [washer, lidZ(0) + 2], [r, lidZ(0) + 2]], "steel", "mid")}</g>`];
  out.push(`<g data-clog="${theta}" class="pr-clog" style="opacity:0"><path d="${poly([[0, 212], [bore - 0.1, 211.4], [bore - 0.1, 218.6], [0, 219.2]])}"/></g>`);
  if (theta === SAFETY.phi) out.push(safetyFace());
  return `<g class="pr-face" data-face="${theta}" data-shade="${tone}" transform="${m}">${out.join("")}</g>`;
}

// The spring safety valve cut through its axis; its plunger and spring are live.
function safetyFace() {
  const sp = safetyParts(0);
  const shift = (pts) => pts.map(([u, v]) => [u + SAFETY.r, v]);
  const out = [];
  out.push(`<path class="pr-cavity" d="${poly(shift([[-SAFETY.bore, sp.zi - 4.6], [SAFETY.bore, sp.zi - 4.6], [SAFETY.bore, sp.seat], [SAFETY.plunger + 0.6, sp.seat], [SAFETY.plunger + 0.6, sp.zl + 14.8], [-SAFETY.plunger - 0.6, sp.zl + 14.8], [-SAFETY.plunger - 0.6, sp.seat], [-SAFETY.bore, sp.seat]]))}"/>`);
  for (const wall of sp.housing) out.push(region(shift(wall), "brass", "mid"));
  for (const wall of sp.capWalls) out.push(region(shift(wall), "steel", "mid"));
  out.push(`<g data-safety-spring></g><g data-safety-plunger data-part="safety">${region(shift(sp.plunger), "steel", "hi")}</g>`);
  return `<g data-part="safety-body">${out.join("")}</g>`;
}

// ---------------------------------------------------------------- exterior
function potOutside() {
  const { rIn, rOut, rim, flange, flangeZ, corner } = POT;
  const meridian = [[0, 0], [0, rOut - corner], [corner * 0.3, rOut - corner * 0.3, 1], [corner, rOut, 1], [flangeZ, rOut], [flangeZ, flange - 1], [flangeZ + 1, flange, 1], [rim - 0.8, flange, 1], [rim, flange - 0.8], [rim, rIn]];
  const body = G.lathe(meridian, F, P, { hole: [rim, rIn] });
  const inner = [L(G.arcOf(F, 60, rOut, P), { tone: "faint" }), L(G.arcOf(F, 120, rOut, P), { tone: "faint" })].join("");
  const svg = `<g class="pr-hollow">${S(body, { tone: "mid", inner })}</g>`;
  // flange teeth: notches between them show as darker gaps on the rim
  const notches = [];
  for (const c of LUGS) {
    const mid = c + 30;
    const pts = [];
    for (let i = 0; i <= 6; i++) pts.push(at(radial(flange + 0.05, mid - 10 + (20 * i) / 6, rim - 0.4)));
    for (let i = 6; i >= 0; i--) pts.push(at(radial(rOut + 1, mid - 10 + (20 * i) / 6, rim - 0.4)));
    notches.push(k.pathOf(pts, true));
  }
  const label = stamp();
  const piece = `<g data-part="pot">${mat("alu", svg)}<path class="pr-notch" d="${notches.join("")}"/>${label}</g>`;
  const c = clips(sliceHull(meridian.slice(1), CUT.from, CUT.to), "pot");
  // the wedge that "Kita bedah" lifts out: the same body, kept inside the cut instead of outside it
  return { svg: `<g ${c.out}>${piece}</g>`, wedge: `<g data-wedge style="display:none"><g ${c.in}>${piece}</g></g>` };
}

// Stamped capacity on the pot's right-hand strip.
function stamp() {
  const R = POT.rOut + 0.1;
  const phi = -42 * DEG;
  const o = at([R * Math.cos(phi), R * Math.sin(phi), 104]);
  const tx = at([R * Math.cos(phi) - Math.sin(phi), R * Math.sin(phi) + Math.cos(phi), 104]);
  const ty = at([R * Math.cos(phi), R * Math.sin(phi), 103]);
  const m = [-(tx[0] - o[0]), -(tx[1] - o[1]), ty[0] - o[0], ty[1] - o[1], o[0], o[1]];
  return k.faceTextSvg(matrixAttr(m), "8 L", { size: 9, tone: "lo", anchor: "middle" });
}

// Handles: a bakelite grip on a steel bracket. kind "pot" sits on the pot wall, "lid" on the lid.
function grip(phi, r0, r1, z0, z1, width, name) {
  const a = phi * DEG;
  const Fh = G.frameOf([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]);
  const h = z1 - z0;
  const section = [[-width / 2 + 3, z0], [width / 2 - 3, z0], [width / 2, z0 + 3], [width / 2, z1 - 4], [width / 2 - 4, z1], [-width / 2 + 4, z1], [-width / 2, z1 - 4], [-width / 2, z0 + 3]];
  const body = mat("bakelite", S(G.prismOf(Fh, section, r0, r1, P), { tone: "mid" }));
  const ribs = [];
  for (let s = r0 + 26; s < r1 - 10; s += 7) ribs.push(k.pathOf([at(G.pointOf(Fh, s, 0, 0)), at(G.pointOf(Fh, s, 0, 0))]));
  const top = (s, u) => at([Math.cos(a) * s - Math.sin(a) * u, Math.sin(a) * s + Math.cos(a) * u, z1]);
  const grooves = [];
  for (let s = r0 + 30; s < r1 - 14; s += 8) grooves.push(k.pathOf([top(s, -width / 2 + 5), top(s, width / 2 - 5)]));
  const hang = at([Math.cos(a) * (r1 - 9), Math.sin(a) * (r1 - 9), z1]);
  return `<g data-part="${name}">${body}${L(grooves.join(""), { tone: "lo" })}<ellipse class="pr-hang" cx="${fix(hang[0])}" cy="${fix(hang[1])}" rx="4.2" ry="2.4"/></g>`;
}
function bracket(phi, r0, r1, z0, z1, width) {
  const a = phi * DEG;
  const Fh = G.frameOf([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]);
  return mat("steel", S(G.prismOf(Fh, [[-width / 2, z0], [width / 2, z0], [width / 2, z1], [-width / 2, z1]], r0, r1, P), { tone: "mid" }));
}

function potHandles() {
  const out = [];
  // helper handle (left): bracket riveted to the wall and a short loop grip; its lock tab reaches over the lid
  out.push(bracket(HANDLE.helper, POT.rOut - 0.5, 146, 152, 174, 30));
  out.push(grip(HANDLE.helper, 140, 196, 154, 172, 34, "helper"));
  // long handle (right): the pot's lower grip
  out.push(bracket(HANDLE.long, POT.rOut - 0.5, 150, 150, 174, 30));
  out.push(grip(HANDLE.long, 144, 272, 152, 172, 30, "handle"));
  return out.join("");
}

function lidOutside() {
  const profile = lidProfile();
  const body = G.lathe([[profile[0][0], 0], ...profile], F, P, {});
  const rings = [40, 70, 100].map((r) => L(G.arcOf(F, lidZ(r) + 0.02, r, P, { slope: -2 * LID.dome * r / LID.domeR ** 2, from: KEEP[0] * DEG, to: KEEP[1] * DEG, trim: 0 }), { tone: "faint", free: true })).join("");
  const skirt = L(G.arcOf(F, 186.5, LID.skirtOut, P), { tone: "faint" });
  const svg = `<g data-part="lid">${mat("alu", S(body, { tone: "mid", inner: rings + skirt }))}</g>`;
  return wedgeOut(svg, profile.slice(1), "lid");
}

function lidHandle() {
  const out = [];
  out.push(bracket(HANDLE.long, 112, 150, lidZ(112) - 0.5, lidZ(112) + 4, 28));
  out.push(grip(HANDLE.long, 144, 272, 174.5, 194, 30, "lidhandle"));
  for (const r of [118, 128]) {
    const [x, y] = at(radial(r, HANDLE.long, lidZ(112) + 4.1));
    out.push(`<circle class="pr-screw" cx="${fix(x)}" cy="${fix(y)}" r="1.5"/>`);
  }
  return out.join("");
}

// The vent pipe above the lid: its bore's far wall, the two slivers of its outside that the wedge leaves
// standing, and the washer's top face.
function pipeOutside() {
  const out = [concave(PIPE.bore, 196, PIPE.bore, PIPE.tip, "bore", AZ + 90, AZ + 270, 16)];
  const z = lidZ(0);
  const slivers = [[AZ - 90, CUT.from], [CUT.to, AZ + 90]];
  const parts = [];
  for (const [from, to] of slivers) {
    const washer = convex(PIPE.washer, z, PIPE.washer, z + 2, from, to, 6);
    const tube = convex(PIPE.r, z + 2, PIPE.r, 226, from, to, 6);
    const tip = convex(PIPE.r, 226, PIPE.tipR, PIPE.tip, from, to, 6);
    parts.push(washer.fill + tube.fill + tip.fill + L(washer.sides + tube.sides + tip.sides, { tone: "mid" }));
  }
  const top = `<g transform="${topPlane(z + 2)}"><path class="iso-top" d="${annulus(PIPE.r, PIPE.washer, KEEP[0], KEEP[1])}"/></g>`;
  const rims = [[z, PIPE.washer], [z + 2, PIPE.washer], [z + 2, PIPE.r], [226, PIPE.r]].map(([h, r]) => L(G.arcOf(F, h, r, P, { from: KEEP[0] * DEG, to: KEEP[1] * DEG, trim: 0, least: -0.02 }), { tone: "mid" })).join("");
  return out.join("") + mat("steel", parts.join("") + top + rims);
}

function weightGroup() {
  const prof = weightProfile(0);
  const body = mat("steel", S(G.solidOf(prof.slice(1), F, P), { tone: "hi", inner: L(G.arcOf(F, WEIGHT.z0 + 6, WEIGHT.r, P), { tone: "faint" }) + L(G.arcOf(F, WEIGHT.z0 + 12, WEIGHT.r, P), { tone: "faint" }) }));
  const { z0, hole, seat } = WEIGHT;
  const cavity = concave(hole, z0, hole, z0 + 4, "bore", AZ + 90, AZ + 270, 24) + concave(hole, z0 + 4, seat, z0 + 7.5, "bore", AZ + 90, AZ + 270, 24);
  const outside = cavity + wedgeOut(body, prof, "weight");
  const faces = [CUT.from, CUT.to].map((theta) => `<g class="pr-face" data-shade="${faceTone(theta)}" transform="${matrixAttr(planeAt(P, theta))}">${region(weightSection(0), "steel", "hi")}</g>`).join("");
  return `<g data-weight data-part="weight">${outside}${faces}</g>`;
}

function safetyOutside() {
  const zl = lidZ(SAFETY.r);
  const [cx, cy] = [SAFETY.r * Math.cos(SAFETY.phi * DEG), SAFETY.r * Math.sin(SAFETY.phi * DEG)];
  const Fs = G.frameOf([cx, cy, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const body = mat("brass", S(G.solidOf([[zl - 0.4, SAFETY.body], [zl + 5.2, SAFETY.body], [zl + 5.2, SAFETY.cap]], Fs, P), { tone: "mid" }));
  const cap = mat("steel", S(G.solidOf([[zl + 5.2, SAFETY.cap], [zl + 15.6, SAFETY.cap], [zl + 16.2, SAFETY.cap - 0.6, 1], [zl + 16.2, 0]], Fs, P), { tone: "mid" }));
  const profile = [[zl - 0.4, SAFETY.body], [zl + 16.2, SAFETY.body]];
  return halfOut(`<g data-part="safety-body">${body}${cap}</g>`, profile, "safety", SAFETY.phi, SAFETY.r);
}

function lockOutside() {
  const lp = lockParts(0);
  const [cx, cy] = [LOCK.r * Math.cos(LOCK.phi * DEG), LOCK.r * Math.sin(LOCK.phi * DEG)];
  const Fl = G.frameOf([cx, cy, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const bushing = mat("brass", S(G.solidOf([[lp.zl - 0.4, 5.6], [lp.bushingTop - 0.6, 5.6], [lp.bushingTop, 5, 1], [lp.bushingTop, 0]], Fl, P), { tone: "mid" }));
  return `<g data-part="lock">${bushing}<g data-lock-pin></g></g>`;
}

const run = simulate();
const pot = potOutside();

const svgBody = [
  stove(),
];
const burn = burner();
svgBody.push(burn.back, burn.front);
svgBody.push(
  potInside(),
  `<g data-steam="back"></g>`,
  waterTop(),
  rack(),
  leaf(),
  fish(),
  `<g data-steam="front"></g>`,
  potFace(CUT.to),
  potFace(CUT.from),
  pot.svg,
  potHandles(),
  `<g data-collagen></g>`,
  pot.wedge,
  `<g data-wisps></g>`,
  `<g data-lid data-part="lidgroup">`,
  concave(LID.lipIn, LID.lipZ + 1, LID.lipIn, lidInZ(LID.lipIn), "coat"),
  lidFace(CUT.to),
  lidFace(CUT.from),
  lidOutside(),
  lidHandle(),
  pipeOutside(),
  safetyOutside(),
  pipeFace(CUT.from),
  pipeFace(CUT.to),
  lockOutside(),
  weightGroup(),
  `</g>`,
  `<g data-jets></g>`,
);

const DATA = {
  P,
  W,
  H,
  CUT,
  faces: Object.fromEntries([CUT.from, CUT.to].map((t) => [t, planeAt(P, t)])),
  top: (() => topAt(P, 0))(),
  pSet: setBar(),
  vent: [0, 0, WEIGHT.z0 + 1],
  safety: [SAFETY.r * Math.cos(SAFETY.phi * DEG), SAFETY.r * Math.sin(SAFETY.phi * DEG), lidZ(SAFETY.r) + 10],
  fishC: FISH.c,
  wedgeMove: [Math.cos(AZ * DEG) * 170, Math.sin(AZ * DEG) * 170, -24],
};

const label = "Potongan sebuah panci presto aluminium 8 liter di atas kompor gas satu tungku. Seperlima bagian depan dibuang sehingga terlihat air di dasar panci, sarangan berlubang, daun pisang dan seekor bandeng. Di tutup: karet perapat, pipa uap di tengah dengan pemberat di atasnya, katup pengaman berpegas, dan pin pengunci di dekat gagang kecil.";
const svg = `<svg class="iso-svg pr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${defs.join("")}</defs>${svgBody.join("")}</svg>`;

const FIGURE_CSS = readFileSync(join(HERE, "figure.css"), "utf8");
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const script = kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\n" + readFileSync(join(HERE, "live.js"), "utf8");

function cardPage(theme) {
  const body = k.plateHtml({
    fig: "Fig 3",
    title: "Panci presto",
    hint: "Spasi menutup · ← → waktu",
    readout: "30 °C · terbuka",
    keys: [
      { mark: "lit", label: "Pemberat di atas pipa uap: terangkat di sekitar 1 kg/cm² (±1 bar)" },
      { mark: "red", label: "Api: besar sampai bertekanan, lalu dikecilkan" },
      { mark: "raised", label: "Bandeng di atas daun pisang, sarangan di atas air" },
    ],
    caption: `Panci presto 8 L. Di panci terbuka air mendidih di 100 °C; panas lebihnya hanya jadi uap yang kabur. Tutup yang rapat mengurung uap itu: tekanan naik dan titik didih ikut naik, sampai pemberat di atas pipa uap terangkat di sekitar 1 kg/cm² (±1 bar), kira-kira 120 °C. Di suhu itu duri bandeng lunak dalam 60–90 menit; tanpa tekanan butuh berjam-jam. Kalau pipanya mampet, katup pengaman berpegas membuang uap; pengunci tutup naik sendiri begitu ada tekanan, jadi tutup tidak bisa dibuka.`,
    body: `<div class="iso-stage pr-stage" tabindex="0" role="slider" aria-label="Panci presto: Spasi menutup atau membuka, panah kiri dan kanan memajukan atau memundurkan waktu" aria-valuemin="0" aria-valuemax="7200" aria-valuenow="0">${svg}</div><div class="pr-live" aria-live="polite"></div>`,
  });
  return k.pageHtml({ title: "Panci presto", theme, body: `<style>${FIGURE_CSS}</style>${body}`, script, width: 640 });
}

if (!process.argv.includes("--film-only")) {
  writeFileSync(join(HERE, "presto.html"), cardPage("light"));
  writeFileSync(join(HERE, "presto-dark.html"), cardPage("dark"));
  console.log("wrote presto.html, presto-dark.html", (svg.length / 1024).toFixed(0) + " KB svg");
}
const timelinePath = join(HERE, "film", "timeline.json");
if (existsSync(timelinePath)) {
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  const filmCss = existsSync(join(HERE, "film-figure.css")) ? readFileSync(join(HERE, "film-figure.css"), "utf8") : "";
  writeFileSync(join(HERE, "film", "film.html"), filmPage({ svg, script, timeline, css: FIGURE_CSS + filmCss, unit: "°C", spark: timeline.spark, tags: timeline.tagList || [], title: "Presto film" }));
  console.log("wrote film/film.html");
}
