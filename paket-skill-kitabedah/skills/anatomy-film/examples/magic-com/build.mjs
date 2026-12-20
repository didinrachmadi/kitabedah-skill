import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";
import { MODEL, simulate } from "./model.mjs";
import { DEG, POT, PIVOT, LEVER, planeMatrix, matrixAttr, fix, contentsPath, sectorPath, rng, helix, potRadiusAt, leverPoint, leafPath, rodLift, buttonLift } from "./parts.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
import { W, H, AZ, EL, P } from "./view.mjs";
const F = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const KS = G.scaleOf(P);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => (d ? k.lineSvg(d, style) : "");
const D = (points, style) => k.dotsSvg(points, style);
const toneX = G.toneOf([1, 0, 0], P);
const toneY = G.toneOf([0, 1, 0], P);
const VIEW_ANGLE = AZ;

const defs = [];
let clipCount = 0;
const BIG = `M-3000 -3000H${W + 3000}V${H + 3000}H-3000Z`;

function wedgeHull(profile, from = 0, to = 90) {
  const points = [];
  for (const [s, r] of profile) {
    points.push(at(G.pointOf(F, s, 0, 0)));
    if (r < 1e-6) continue;
    for (let i = 0; i <= 24; i++) points.push(at(G.pointOf(F, s, r, (from + ((to - from) * i) / 24) * DEG)));
  }
  return G.hullOf(points);
}

function clips(hull, name) {
  const id = `mc-${name}-${++clipCount}`;
  const d = k.pathOf(hull, true);
  defs.push(`<clipPath id="${id}-out"><path clip-rule="evenodd" d="${BIG}${d}"/></clipPath><clipPath id="${id}-in"><path d="${d}"/></clipPath>`);
  return { out: `clip-path="url(#${id}-out)"`, in: `clip-path="url(#${id}-in)"`, d };
}

function split(svg, profile, name) {
  const c = clips(wedgeHull(profile), name);
  return { back: `<g ${c.out}>${svg}</g>`, front: `<g ${c.in}>${svg}</g>`, hull: c.d };
}

function innerWall(r, z0, z1, kind = "cav", steps = 48) {
  const from = VIEW_ANGLE + 90;
  const to = VIEW_ANGLE + 270;
  const bands = [[], [], [], [], []];
  for (let i = 0; i < steps; i++) {
    const a0 = (from + ((to - from) * i) / steps) * DEG;
    const a1 = (from + ((to - from) * (i + 1)) / steps) * DEG;
    const mid = (a0 + a1) / 2;
    const tone = G.toneOf([-Math.cos(mid), -Math.sin(mid), 0], P);
    bands[tone].push(k.pathOf([at([r * Math.cos(a0), r * Math.sin(a0), z1]), at([r * Math.cos(a1), r * Math.sin(a1), z1]), at([r * Math.cos(a1), r * Math.sin(a1), z0]), at([r * Math.cos(a0), r * Math.sin(a0), z0])], true));
  }
  return bands.map((list, tone) => (list.length ? `<path class="mc-${kind}" data-shade="${tone}" d="${list.join("")}"/>` : "")).join("");
}

const planeX = matrixAttr(planeMatrix(P, "x"));
const planeY = matrixAttr(planeMatrix(P, "y"));
const topAt = (h) => matrixAttr(planeMatrix(P, "top", h));

const poly = (points) => "M" + points.map(([u, v]) => `${fix(u)} ${fix(v)}`).join("L") + "Z";
const arcPoints = (cu, cv, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + ((a1 - a0) * i) / n) * DEG;
  return [cu + r * Math.cos(a), cv + r * Math.sin(a)];
});
const cut = (d, material, tone, extra = "") => `<path class="mc-cut" data-m="${material}" data-shade="${tone}" d="${d}"${extra}/>`;
const edge = (d, t = "lo") => `<path class="iso-line" data-tone="${t}" d="${d}"/>`;
const region = (d, material, tone, t = "lo", extra = "") => cut(d, material, tone, extra) + edge(d, t);

const SHELL_OUT = [[92, 5], [96.4, 6], [99.3, 8.5], [100, 12], [100, 148]];
const SHELL_IN = [[98.4, 148], [98.4, 12.6], [97.8, 9.4], [95.6, 7.5], [92, 7]];
const COLLAR = [[84.5, 148], [100, 148], [100, 151.5], [98.8, 153.5], [86, 153.5], [84.5, 152]];
const HOUSING = [[3.4, 22], [11.6, 22], [11.6, 40.6], [19, 40.6], [19, 42], [8.9, 42], [8.9, 39.2], [10.2, 39.2], [10.2, 23.4], [3.4, 23.4]];
const BUSHING = [[2.2, 20.5], [4.4, 20.5], [4.4, 22], [3.4, 22], [3.4, 24.2], [2.2, 24.2]];
const CAP = [[0, 50], [11.4, 50], [11.4, 46.3], [12.4, 46.3], [12.4, 45.5], [10.4, 45.5], [10.4, 48.8], [0, 48.8]];
const PLATE = [[13.2, 50], [78, 50], [80.5, 48.6], [85.2, 48.6], [85.2, 46.6], [80, 46.6], [78, 42], [62, 42], [62, 36.6], [46, 36.6], [46, 42], [13.2, 42]];
const ELEMENT = { u: 54, v: 40.2, r: 3.4, core: 1.5 };
const POT_SECTION = [
  [0, 50], [68.5, 50], ...arcPoints(68.5, 62.5, 12.5, -90, 0).slice(1), [81, 140], [82.2, 142.4], [84.2, 143.8], [85, 144.6], [84.4, 145.2], [83.2, 144.7], [81, 143.2], [79.5, 141],
  ...arcPoints(68.5, 62.5, 11, 0, -90), [0, 51.5],
];
const LID_OUT = [[101, 152.6], [101.2, 156], [100, 160], [95.4, 165.2], [85, 171], [64, 176.6], [40, 179.4], [20, 180.6], [0, 181]];
const lidSurface = (r) => {
  for (let i = 0; i < LID_OUT.length - 1; i++) {
    const [r0, z0] = LID_OUT[i];
    const [r1, z1] = LID_OUT[i + 1];
    if (r <= Math.max(r0, r1) && r >= Math.min(r0, r1) && Math.abs(r0 - r1) > 1e-6) return z0 + ((z1 - z0) * (r - r0)) / (r1 - r0);
  }
  return 181;
};

function offsetInward(points, by) {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const du = b[0] - a[0];
    const dv = b[1] - a[1];
    const length = Math.hypot(du, dv) || 1;
    return [p[0] - (dv / length) * by * -1 * -1, p[1] - (du / length) * by * -1];
  });
}
const LID_IN = offsetInward(LID_OUT.slice(2), 1.8).map(([u, v], i, list) => [Math.max(0, u), v]);
const LID_SECTION = [[92, 152.6], ...LID_OUT, ...LID_IN.slice().reverse().map(([u, v]) => [u, v]), [92, 155]];
const INNER_PLATE = [[0, 158.5], [40, 158.1], [62, 156.5], [78, 153.1], [82.6, 150.1], [83.6, 150.5], [79, 154], [62.6, 157.4], [40.2, 159], [0, 159.4]];
const GASKET = [[80.2, 145.6], [85.6, 145.6], [86.2, 147.2], [85.4, 149.8], [80.6, 149.8], [79.8, 148]];
const LID_POST = [[0, 159.4], [3.2, 159.4], [3.2, 179.4], [0, 179.6]];

function sectionPlane(which) {
  const tone = which === "x" ? toneX : toneY;
  const plastic = Math.max(0, tone - 1);
  const steel = Math.max(0, tone - 2);
  const alu = Math.max(0, tone - 1);
  const out = [];
  out.push(region(poly([[0, 5], [92, 5], [92, 7], [0, 7]]), "plastic", plastic));
  if (which === "x") {
    out.push(region(poly([...SHELL_OUT.slice(0, 4), [100, 15], [98.4, 15], ...SHELL_IN.slice(1)]), "plastic", plastic, "mid"));
    out.push(region(poly([[100, 41], [100, 148], [98.4, 148], [98.4, 41]]), "plastic", plastic, "mid"));
  } else {
    out.push(region(poly([...SHELL_OUT, ...SHELL_IN]), "plastic", plastic, "mid"));
  }
  out.push(region(poly(COLLAR), "plastic", plastic, "mid"));
  out.push(cut(poly([[85.2, 48.6], [98.4, 48.6], [98.4, 148], [85.2, 148]]), "cav", 1));
  out.push(region(poly([[84.4, 46.6], [85.2, 46.6], [85.2, 148], [84.4, 148]]), "steel", steel));
  out.push(`<g data-part="plate">${region(poly(PLATE), "metal", alu, "mid")}<path class="mc-heat" data-heat="plate" d="${poly(PLATE)}"/><path class="mc-hot" d="${poly(PLATE)}"/></g>`);
  out.push(`<g data-part="element"><circle class="mc-cut" data-m="dark" data-shade="1" cx="${ELEMENT.u}" cy="${ELEMENT.v}" r="${ELEMENT.r}"/><circle class="mc-heat" data-heat="element" cx="${ELEMENT.u}" cy="${ELEMENT.v}" r="${ELEMENT.r}"/><circle class="iso-line" data-tone="mid" cx="${ELEMENT.u}" cy="${ELEMENT.v}" r="${ELEMENT.r}" fill="none"/><circle class="mc-core" cx="${ELEMENT.u}" cy="${ELEMENT.v}" r="${ELEMENT.core}"/></g>`);
  out.push(`<g data-part="housing">${region(poly(HOUSING), "steel", steel, "mid")}${region(poly(BUSHING), "brass", tone, "mid")}</g>`);
  out.push(`<g data-part="cap">${region(poly(CAP), "metal", alu, "mid")}<path class="mc-hot" d="${poly(CAP)}"/></g>`);
  out.push(`<g data-part="pot">${region(poly(POT_SECTION), "metal", alu, "mid")}<path class="mc-hot" d="${poly([[0, 50], [68.5, 50], [68.5, 51.5], [0, 51.5]])}"/></g>`);
  out.push(`<g data-part="contents" data-plane="${which}"><path class="mc-rice-bed" data-bed="${which}" d=""/><g class="mc-grains" data-grains="${which}"></g><path class="mc-water" data-water="${which}" d=""/><g class="mc-bubbles" data-bubbles="${which}"></g><path class="iso-line mc-waterline" data-waterline="${which}" d=""/></g>`);
  out.push(region(poly(GASKET), "dark", 1));
  out.push(region(poly(INNER_PLATE), "metal", alu));
  out.push(region(poly(LID_POST), "plastic", plastic));
  out.push(`<g data-part="lid">${region(poly(LID_SECTION), "plastic", plastic, "mid")}</g>`);
  if (which === "x") {
    out.push(region(poly([[77, 0], [91, 0], [91, 4.2], [89.4, 5], [78.6, 5], [77, 4.2]]), "dark", 1));
    out.push(region(poly([[33, 7], [39.5, 7], [39.5, 19.4], [37.8, 20.6], [34.2, 20.6], [33, 19.4]]), "steel", steel, "mid"));
    out.push(region(poly([[57, 7], [75, 7], [75, 10.1], [57, 10.1]]), "dark", 2));
    out.push(`<path class="iso-line" data-tone="mid" d="M62 10.1L84.4 10.1" style="stroke-width:1.3"/>`);
    out.push(`<circle class="mc-contact" cx="84" cy="10.6" r="0.75"/>`);
    out.push(`<path class="iso-line" data-tone="mid" data-leaf d="${leafPath(1)}" style="stroke-width:1.1"/>`);
    out.push(`<circle class="mc-contact" data-leafdot cx="84" cy="11.2" r="0.75"/>`);
    out.push(`<g data-part="lever" data-lever transform="rotate(${LEVER.engaged} ${PIVOT[0]} ${PIVOT[1]})">${leverShape()}</g>`);
    out.push(`<circle class="iso-line" data-tone="hi" cx="${PIVOT[0]}" cy="${PIVOT[1]}" r="1.2" fill="var(--anatomy-paper)"/><circle class="mc-dot" cx="${PIVOT[0]}" cy="${PIVOT[1]}" r="0.4"/>`);
    out.push(`<g data-stem>${region(poly([[94.6, 18.2], [100.6, 18.2], [100.6, 21], [94.6, 21]]), "plastic", plastic)}</g>`);
    out.push(region(poly([[95, 39.4], [96.4, 39.4], [96.4, 53.4], [95, 53.4]]), "dark", 2));
    out.push(region(poly([[96.4, 46.4], [98.4, 46.4], [98.4, 51.4], [96.4, 51.4]]), "dark", 1));
  }
  return `<g class="mc-plane" data-plane="${which}" transform="${which === "x" ? planeX : planeY}">${out.join("")}</g>`;
}

function leverShape() {
  const [px, pz] = PIVOT;
  const u0 = px + LEVER.pin - 3;
  const u1 = px + LEVER.tip + 1.4;
  const points = [[u0, pz - 1.6], [px - 6, pz - 1.6], [px - 3.2, pz - 2.6], [px + 3.2, pz - 2.6], [px + 6, pz - 1.6], [px + LEVER.cam - 2.4, pz - 1.6], [px + LEVER.cam - 1.4, pz - 2.4], [px + LEVER.cam + 1.4, pz - 2.4], [px + LEVER.cam + 2.4, pz - 1.6], [u1, pz - 1.6], [u1, pz + 5.4], [u1 - 3, pz + 5.4], [u1 - 3, pz + 1.6], [px + 6, pz + 1.6], [px + 3.2, pz + 2.6], [px - 3.2, pz + 2.6], [px - 6, pz + 1.6], [u0 + 4.6, pz + 1.6], [u0 + 4.6, pz + 3.6], [u0, pz + 3.6]];
  return region(poly(points), "steel", Math.max(0, toneX - 1), "mid") + `<circle class="mc-dot" cx="${fix(px + LEVER.pin)}" cy="${pz}" r="0.9"/>`;
}

function lampGuides() {
  const out = [];
  for (const [name, v] of [["cook", 49.4], ["warm", 44]]) {
    const d = poly([[96.4, v - 1.5], [103.2, v - 1.5], [104.2, v - 0.9], [104.5, v], [104.2, v + 0.9], [103.2, v + 1.5], [96.4, v + 1.5]]);
    out.push(`<g data-lamp="${name}">${cut(d, "clear", 3)}<path class="mc-lamp" data-glow="${name}" d="${d}"/>${edge(d, "mid")}<circle class="mc-led" data-led="${name}" cx="96.9" cy="${v}" r="0.9"/></g>`);
  }
  return out.join("");
}

function vertical(r, z0, z1, kind = "cav") {
  return innerWall(r, z0, z1, kind);
}

function floorFace() {
  const sector = sectorPath(98.4);
  const slots = [];
  for (let i = 0; i < 9; i++) {
    const a = (150 + i * 22) * DEG;
    const rr = 60;
    const cx = rr * Math.cos(a);
    const cy = rr * Math.sin(a);
    slots.push(`<rect class="iso-line" data-tone="faint" x="${fix(cx - 7)}" y="${fix(cy - 1.2)}" width="14" height="2.4" rx="1.2" transform="rotate(${fix(a / DEG + 90)} ${fix(cx)} ${fix(cy)})" fill="none"/>`);
  }
  return `<g transform="${topAt(7)}"><path class="mc-cavtop" d="${sector}"/>${slots.join("")}</g>`;
}

function posts() {
  const list = [[66, 150], [66, 270], [54, 200], [54, 220], [30, 240]].map(([r, a]) => ({ r, a, x: r * Math.cos(a * DEG), y: r * Math.sin(a * DEG) }));
  list.sort((p, q) => k.depthOf([p.x, p.y, 0], P) - k.depthOf([q.x, q.y, 0], P));
  return list.map(({ r, a, x, y }) => {
    if (r === 66) return S(k.cylinder(x, y, 4.2, 7, 2, P, 24), { tone: "lo" }) + S(k.cylinder(x, y, 2.8, 9, 33, P, 20), { tone: "lo", crease: "none" }) + L(k.sideArc(x, y, 2.8, 20, P, 12), { tone: "faint" });
    if (r === 54) return S(k.cylinder(x, y, 1.7, 29, 7.6, P, 16), { tone: "mid", crease: "none" }) + S(k.cylinder(x, y, 2.9, 30.4, 1.8, P, 20), { tone: "mid" }) + S(k.slabOf({ x: x - 3, y: y - 1.4, w: 6, d: 2.8, r: 0.8 }, 28.6, 0.8, P, 2), { tone: "mid" });
    return S(k.cylinder(x, y, 6.4, 37.6, 4.4, P, 32), { tone: "mid" }) + S(k.cylinder(x, y, 7.4, 36.8, 0.8, P, 32), { tone: "lo" }) + D([at([x + 3.6, y, 36.8]), at([x - 3.6, y, 36.8])], { size: 0.5 });
  }).join("");
}

function wires() {
  const block = at([-2.2, 66, 9.2]);
  const term1 = at([54 * Math.cos(200 * DEG), 54 * Math.sin(200 * DEG), 28.6]);
  const term2 = at([30 * Math.cos(240 * DEG), 30 * Math.sin(240 * DEG), 36.8]);
  const via1 = [at([-14, 40, 8]), at([-34, 6, 9]), at([-44, -12, 14])];
  const via2 = [at([-6, 50, 8.5]), at([-12, 4, 10]), at([-14, -20, 22])];
  return k.wireSvg(block, term1, { via: via1, tone: "mid", size: 1 }) + k.wireSvg(at([-2.2, 70, 9.2]), term2, { via: via2, tone: "lo", size: 1 });
}

const HOUSING_OUT = [[22, 11.6], [40.6, 11.6], [40.6, 19], [42, 19]];
const CAP_OUT = [[45.5, 12.4], [46.3, 12.4], [46.3, 11.4], [50, 11.4]];
const FERRITE = [[45.6, 7.4], [48.5, 7.4], [48.8, 7.1]];
const HOLDER = [[33.5, 9.6], [34.3, 9.6], [34.3, 8.2], [42.8, 8.2], [43.2, 7.9]];
const MAGNET = [[43.2, 6.8], [45.3, 6.8], [45.6, 6.5]];
const MAGNET_TOP = 45.6;

function cavityLayer() {
  const out = [];
  out.push(`<g class="mc-cavity" data-cavity="base">${vertical(98.4, 7, 42.6)}${floorFace()}${posts()}${wires()}</g>`);
  const housing = split(S(G.solidOf(HOUSING_OUT, F, P), { tone: "mid" }), HOUSING_OUT, "housing");
  out.push(housing.back);
  out.push(vertical(10.2, 23.4, 39.2));
  out.push(vertical(13.2, 43.4, 50));
  return out.join("");
}

function capRegion() {
  const cap = split(S(G.solidOf(CAP_OUT, F, P), { tone: "mid" }), CAP_OUT, "cap");
  const spring = helix(P, 12, 42.2, 45.4, 3, 208 * DEG);
  return {
    back: `${L(spring.back, { tone: "lo" })}${cap.back}${L(spring.side, { tone: "mid" })}${vertical(10.4, 45.5, 48.8)}`,
    front: L(spring.wedge, { tone: "mid" }),
  };
}

function ferrite() {
  const svg = `<g data-part="ferrite">${S(G.solidOf(FERRITE, F, P), { tone: "mid", className: "mc-ferrite" })}</g>`;
  return split(svg, FERRITE, "ferrite");
}

function holder() {
  const sleeve = split(S(G.solidOf(HOLDER, F, P), { tone: "mid" }), HOLDER, "holder");
  const magnet = split(`<g data-part="magnet">${S(G.solidOf(MAGNET, F, P), { tone: "hi", lit: true })}</g>`, MAGNET, "magnet");
  return { back: sleeve.back + magnet.back, front: sleeve.front + magnet.front };
}

function fieldLines() {
  const { sinA, cosA } = k.cameraOf(P);
  const point = (r, z) => at([r * sinA, -r * cosA, z]);
  const bezier = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
  const loops = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const out = 8.6 + i * 1.45;
      const from = [7.4, 46.2 + i * 0.62];
      const to = [6.8, 44.7 - i * 0.42];
      const pts = [];
      for (let j = 0; j <= 18; j++) {
        const t = j / 18;
        const r = bezier(from[0], out, out, to[0], t);
        const z = bezier(from[1], from[1] + 0.9 + i * 0.35, to[1] - 0.9 - i * 0.3, to[1], t);
        pts.push(point(side * r, z));
      }
      loops.push(`<path class="mc-field-line" d="${k.pathOf(pts)}"/>`);
    }
  }
  return `<g class="mc-field" data-field style="opacity:0">${loops.map((d) => d.replace("mc-field-line", "mc-field-glow")).join("")}${loops.join("")}</g>`;
}

function rod() {
  const svg = S(k.cylinder(0, 0, 1.4, 19, 14.5, P, 16), { tone: "mid", crease: "none" });
  return split(svg, [[19, 1.4], [33.5, 1.4]], "rod");
}

function exterior() {
  const out = [];
  const bodyProfile = [[5, 92, 1], [6, 96.4, 1], [8.5, 99.3, 1], [12, 100], [148, 100], [151.5, 100], [153.5, 98.8]];
  const body = S(G.solidOf(bodyProfile, F, P), { tone: "mid", inner: L(G.arcOf(F, 47, 100, P), { tone: "faint" }) + L(G.arcOf(F, 148, 100, P), { tone: "faint" }) });
  const bodyClip = clips(wedgeHull(bodyProfile), "body");
  const lidProfileForClip = [[152.6, 101], [156, 101.2], [160, 100], [165.2, 95.4], [171, 85], [176.6, 64], [179.4, 40], [180.6, 20], [181, 0]];
  const lidCut = clips(wedgeHull(lidProfileForClip), "lidcut");
  out.push(`<g ${lidCut.out}><g data-part="body" ${bodyClip.out}>${body}${ratingLabel()}</g></g>`);
  out.push(panelHalf());
  const lidProfile = [[152.6, 101], [156, 101.2, 1], [160, 100, 1], [165.2, 95.4, 1], [171, 85, 1], [176.6, 64, 1], [179.4, 40, 1], [180.6, 20, 1], [181, 0]];
  const lidSolid = S(G.solidOf(lidProfile, F, P), { tone: "mid", inner: L(G.arcOf(F, 156, 101.2, P), { tone: "faint" }) });
  const lidClip = clips(wedgeHull(lidProfile), "lid");
  out.push(`<g data-part="lidskin" ${lidClip.out}>${lidSolid}</g>`);
  out.push(latchHalf());
  out.push(vent());
  return { svg: out.join(""), body, lid: lidSolid, bodyHull: bodyClip, lidHull: lidClip };
}

function ratingLabel() {
  const a0 = -36 * DEG;
  const a1 = -14 * DEG;
  const z0 = 70;
  const z1 = 90;
  const R = 100.15;
  const arc = (z, from = a0, to = a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => at([R * Math.cos(from + ((to - from) * i) / n), R * Math.sin(from + ((to - from) * i) / n), z]));
  const outline = k.pathOf([...arc(z0), ...arc(z1).reverse()], true);
  const rules = [83.5, 80.5, 77.5].map((z, i) => L(k.pathOf(arc(z, a0 + 0.04, a1 - 0.04 - i * 0.05, 8)), { tone: "lo", free: true })).join("");
  const mid = (a0 + a1) / 2;
  const o = at([R * Math.cos(mid), R * Math.sin(mid), 86.6]);
  const tx = at([R * Math.cos(mid) + Math.sin(mid), R * Math.sin(mid) - Math.cos(mid), 86.6]);
  const ty = at([R * Math.cos(mid), R * Math.sin(mid), 85.6]);
  const m = [tx[0] - o[0], tx[1] - o[1], ty[0] - o[0], ty[1] - o[1], o[0], o[1]];
  return `<path class="mc-label" d="${outline}"/>${L(outline, { tone: "lo" })}${rules}${k.faceTextSvg(matrixAttr(m), "220V~ 50Hz 400W", { size: 2.3, tone: "mid", anchor: "middle" })}`;
}

function panelHalf() {
  const tone = { tone: "mid" };
  const parts = [
    S(k.slabOf({ x: -16, y: 100, w: 16, d: 3.5, r: 1.2 }, 8, 7, P, 3, 0.4), tone),
    S(k.slabOf({ x: -16, y: 100, w: 11, d: 3.5, r: 1.2 }, 15, 26, P, 3), tone),
    S(k.slabOf({ x: -16, y: 100, w: 16, d: 3.5, r: 1.2 }, 41, 13, P, 3, 0.4), tone),
  ];
  return `<g data-part="panel">${parts.join("")}<g transform="${planeX}">${lampGuides()}</g></g>`;
}

function buttonHalf() {
  return `<g data-part="button" data-button>${S(k.slabOf({ x: -4.6, y: 100.4, w: 4.6, d: 7.4, r: 1 }, 16.7, 12, P, 3, 0.5), { tone: "hi" })}${L(k.lineOnTop([-4.6, 105.4], [0, 105.4], 28.7, P), { tone: "faint" })}</g>`;
}

function latchHalf() {
  const z = 151.5;
  return `<g data-part="latch">${S(k.slabOf({ x: -7, y: 99.4, w: 7, d: 4.4, r: 1.2 }, z, 9, P, 3, 0.4), { tone: "mid" })}</g>`;
}

function vent() {
  const x = 0;
  const y = -46;
  const z = lidSurface(46) - 0.4;
  const out = [S(k.cylinder(x, y, 10.4, z, 1.4, P, 48), { tone: "lo" }), S(k.cylinder(x, y, 9.2, z + 1.4, 4.6, P, 48, 0.5), { tone: "mid" })];
  const top = z + 6;
  const ribs = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ribs.push(k.pathOf([at([x + 3.4 * Math.cos(a), y + 3.4 * Math.sin(a), top]), at([x + 8 * Math.cos(a), y + 8 * Math.sin(a), top])]));
  }
  out.push(L(k.ring(x, y, 8, top, P, 48), { tone: "faint" }));
  out.push(L(ribs.join(""), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 3.4, top, 1.6, P, 24), { tone: "mid" }));
  return `<g data-part="vent">${out.join("")}</g>`;
}

function dishTop() {
  const rim = Array.from({ length: 41 }, (_, i) => {
    const a = (90 + (270 * i) / 40) * DEG;
    return at([82.4 * Math.cos(a), 82.4 * Math.sin(a), 150.6]);
  });
  return k.pathOf([at([0, 0, 159.4]), ...rim], true);
}

function lidCavity() {
  const out = [];
  out.push(vertical(99.2, 155, 162));
  out.push(`<path class="mc-cavtop" d="${dishTop()}"/>`);
  out.push(S(k.cylinder(0, -46, 3.2, 158.6, 19.6, P, 20), { tone: "lo", crease: "none" }));
  out.push(S(k.cylinder(0, -46, 5.4, 158.6, 1.6, P, 24), { tone: "lo" }));
  return `<g class="mc-cavity" data-cavity="lid">${out.join("")}</g>`;
}

function cupMarks() {
  const out = [];
  const r = POT.wall - 0.05;
  for (const [a0, a1] of [[196, 204], [232, 240]]) {
    for (let cup = 2; cup <= 10; cup++) {
      const z = POT.bottom + 6 + cup * 7.2;
      const major = cup % 2 === 0;
      const span = major ? 0 : 2.2;
      const pts = Array.from({ length: 7 }, (_, i) => {
        const a = (a0 + span + ((a1 - a0 - span * (a0 > 220 ? 0 : 1)) * i) / 6) * DEG;
        return at([r * Math.cos(a), r * Math.sin(a), z]);
      });
      out.push(`<path class="mc-mark"${major ? " data-major" : ""} d="${k.pathOf(pts)}"/>`);
    }
    const rail = (a) => at([r * Math.cos(a * DEG), r * Math.sin(a * DEG), 0]);
    const x = a0 > 220 ? a0 : a1;
    out.push(`<path class="mc-mark" d="${k.pathOf([at([r * Math.cos(x * DEG), r * Math.sin(x * DEG), POT.bottom + 6 + 2 * 7.2]), at([r * Math.cos(x * DEG), r * Math.sin(x * DEG), POT.bottom + 6 + 10 * 7.2])])}"/>`);
  }
  return out.join("");
}

function potCavity() {
  return `<g class="mc-cavity" data-cavity="pot">${innerWall(POT.wall, POT.bottom, POT.rim, "coat")}${cupMarks()}<g data-surface></g></g>`;
}

function grains(which, seed) {
  const random = rng(seed);
  const list = [];
  const cols = 15;
  const rows = 8;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const u = 3 + ((col + 0.5 + (random() - 0.5) * 0.7 + (row % 2) * 0.45) / (cols + 0.45)) * 74;
      const v = (row + 0.5 + (random() - 0.5) * 0.55) / rows;
      list.push([fix(u), fix(v), fix((random() - 0.5) * 50), fix(0.85 + random() * 0.3)]);
    }
  }
  return list;
}

function topGrains(seed) {
  const random = rng(seed);
  const list = [];
  for (let i = 0; i < 230; i++) {
    const r = 6 + Math.sqrt(random()) * 70;
    const a = (92 + random() * 266) * DEG;
    list.push([fix(r * Math.cos(a)), fix(r * Math.sin(a)), fix(random() * 180), fix(0.8 + random() * 0.4)]);
  }
  return list;
}

const ext = exterior();
const capParts = capRegion();
const ferriteParts = ferrite();
const holderParts = holder();
const rodParts = rod();

const springSeat = 39.2;
const svgBody = [
  `<path class="iso-halo" d="${k.cylinder(0, 0, 98, 0, 3, P, 64).fill}"/>`,
  S(k.cylinder(84 * Math.cos(330 * DEG), 84 * Math.sin(330 * DEG), 7, 0, 5, P, 28), { tone: "lo" }),
  cavityLayer(),
  capParts.back,
  `<g data-move="rod" data-part="rod">${rodParts.back}</g>`,
  `<g data-spring="back" data-part="spring"></g>`,
  `<g data-move="holder">${holderParts.back}</g>`,
  `<g data-spring="side" data-part="spring"></g>`,
  ferriteParts.back,
  potCavity(),
  lidCavity(),
  sectionPlane("x"),
  sectionPlane("y"),
  `<g data-move="rod" data-part="rod">${rodParts.front}</g>`,
  `<g data-move="holder">${holderParts.front}</g>`,
  `<g data-spring="wedge" data-part="spring"></g>`,
  ferriteParts.front,
  capParts.front,
  fieldLines(),
  ext.svg,
  buttonHalf(),
  `<g class="mc-steam" data-steam></g>`,
  `<g data-wedge style="display:none"><g ${ext.bodyHull.in}>${ext.body}</g><g ${ext.lidHull.in}>${ext.lid}</g>${fullPanel()}</g>`,
];

function fullPanel() {
  const parts = [
    S(k.slabOf({ x: -16, y: 100, w: 32, d: 3.5, r: 1.2 }, 8, 7, P, 3, 0.4), { tone: "mid" }),
    S(k.slabOf({ x: -16, y: 100, w: 11, d: 3.5, r: 1.2 }, 15, 26, P, 3), { tone: "mid" }),
    S(k.slabOf({ x: 5, y: 100, w: 11, d: 3.5, r: 1.2 }, 15, 26, P, 3), { tone: "mid" }),
    S(k.slabOf({ x: -16, y: 100, w: 32, d: 3.5, r: 1.2 }, 41, 13, P, 3, 0.4), { tone: "mid" }),
    `<g data-button-full data-part="button">${S(k.slabOf({ x: -4.6, y: 100.4, w: 9.2, d: 7.4, r: 1 }, 16.7, 12, P, 3, 0.5), { tone: "hi" })}</g>`,
    S(k.slabOf({ x: -7, y: 99.4, w: 14, d: 4.4, r: 1.2 }, 151.5, 9, P, 3, 0.4), { tone: "mid" }),
  ];
  const lens = (name, z) => `<path class="mc-lens" data-lens="${name}" d="${k.sideRing([7.6, 103.5, z], 1.6, "x", P, 20)}"/>${L(k.sideRing([7.6, 103.5, z], 1.6, "x", P, 20), { tone: "mid" })}`;
  return parts.join("") + lens("cook", 49.4) + lens("warm", 44);
}

const run = simulate();
const DATA = {
  P,
  planeX: planeMatrix(P, "x"),
  planeY: planeMatrix(P, "y"),
  grainsX: grains("x", 7),
  grainsY: grains("y", 11),
  topGrains: topGrains(5),
  springSeat,
  vent: [0, -46, lidSurface(46) + 7.6],
  trippedAt: run.trippedAt,
  boilAt: run.boilAt,
  dryAt: run.dryAt,
  wedgeMove: [26, 26, 0],
  W,
  H,
};

const label = "Potongan isometrik sebuah magic com (rice cooker) satu tuas. Seperempat bagian depan dibuang sehingga terlihat panci berisi beras dan air, pelat pemanas dengan elemen, dan sensor termostat di tengah: ferit di bawah tutup sensor, magnet pada batang yang terhubung ke tuas, pegas, kontak listrik, dan tombol di depan. Saat suhu dasar panci melewati sekitar 103 °C, ferit kehilangan sifat magnetnya, magnet jatuh dan tuas terangkat.";

const svg = `<svg class="iso-svg mc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${defs.join("")}</defs>${svgBody.join("")}</svg>`;

const FIGURE_CSS = readFileSync(join(HERE, "figure.css"), "utf8");
const LIVE = readFileSync(join(HERE, "live.js"), "utf8");
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const script = kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\n" + LIVE;

function cardPage(theme) {
  const body = k.plateHtml({
    fig: "Fig 1",
    title: "Magic com",
    hint: "Spasi menekan tuas · ← → waktu",
    readout: "28.0 °C · siap",
    keys: [
      { mark: "lit", label: "Magnet: menempel ke ferit selama ferit masih di bawah titik Curie" },
      { mark: "red", label: "Pemanas 400 W, menyala selama tuas tertahan" },
      { mark: "raised", label: "4 gelas beras, 860 mL air" },
    ],
    caption: `Magic com 1,8 L, 220 V 50 Hz. Pemanas 400 W memanaskan 860 mL air dan 600 g beras. Selama masih ada air, dasar panci tertahan di sekitar 100 °C. Begitu air habis terserap dan menguap (menit ke-${Math.round(run.dryAt / 60)}), suhunya naik; di sekitar 103 °C ferit kehilangan sifat magnetnya, pegas mendorong magnet turun, tuas terangkat, dan pemanas utama mati (menit ke-${Math.round(run.trippedAt / 60)}). Mode hangat menjaga nasi di sekitar 70 °C dengan pemanas 45 W.`,
    body: `<div class="iso-stage mc-stage" tabindex="0" role="slider" aria-label="Magic com: Spasi menekan tuas, panah kiri dan kanan memajukan atau memundurkan waktu, Home mengulang dari awal" aria-valuemin="0" aria-valuemax="60" aria-valuenow="0" aria-valuetext="siap, 28 derajat">${svg}</div><div class="mc-live" aria-live="polite"></div>`,
  });
  return k.pageHtml({ title: "Magic com", theme, body: `<style>${FIGURE_CSS}</style>${body}`, script, width: 620 });
}

const filmCSS = readFileSync(join(HERE, "film.css"), "utf8");
const SPARK = { w: 180, h: 52, lo: 86, hi: 105 };
const sparkY = (c) => +(SPARK.h - 5 - ((c - SPARK.lo) / (SPARK.hi - SPARK.lo)) * (SPARK.h - 10)).toFixed(2);
function sparkSvg() {
  const guide = (c, name) => `<path class="spark-guide" data-guide="${name}" d="M2 ${sparkY(c)}H${SPARK.w - 22}"/><text class="spark-label" data-guide="${name}" x="${SPARK.w - 21}" y="${sparkY(c) + (name === "103" ? -2 : 9.5)}">${name}</text>`;
  return `<svg class="film-spark" viewBox="0 0 ${SPARK.w} ${SPARK.h}" data-spark aria-hidden="true">${guide(100, "100")}${guide(103, "103")}<path class="spark-base" d="M2 ${SPARK.h - 2}H${SPARK.w - 22}"/><path class="spark-line" data-spark-line d=""/><circle class="spark-dot" data-spark-dot r="2.8" cx="2" cy="${SPARK.h - 5}"/></svg>`;
}
function filmPage(timeline) {
  const body = `<style>${FIGURE_CSS}${filmCSS}</style><div class="film iso-plate" data-film><div class="film-top"><h1 class="film-title" data-title></h1></div><div class="film-readout"><div class="film-temp" data-temp-box><span data-temp>28.0</span><small>°C</small></div>${sparkSvg()}<div class="film-meta"><span class="film-mode" data-mode>SIAP</span><span data-clock>menit 0</span></div></div><div class="film-stage iso-stage mc-stage">${svg}<div class="film-tag" data-tag="magnet">MAGNET →</div><div class="film-tag" data-tag="ferrite">FERIT →</div><div class="film-stamp" data-stamp>KLIK!</div></div><div class="film-caption" data-caption></div><div class="film-end" data-end></div></div>`;
  return k.pageHtml({ title: "Magic com film", theme: process.env.FILM_THEME || "light", body, script: script + "\nconst SPARK = " + JSON.stringify({ ...SPARK, end: timeline.sparkEnd }) + ";\nconst TIMELINE = " + JSON.stringify(timeline) + ";\nstartFilm(TIMELINE);", width: 540 });
}

if (!process.argv.includes("--film-only")) {
  writeFileSync(join(HERE, "magic-com.html"), cardPage("light"));
  writeFileSync(join(HERE, "magic-com-dark.html"), cardPage("dark"));
  console.log("wrote magic-com.html, magic-com-dark.html", (svg.length / 1024).toFixed(0) + " KB svg");
}
const timelinePath = join(HERE, "film", "timeline.json");
try {
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  writeFileSync(join(HERE, "film", "film.html"), filmPage(timeline));
  console.log("wrote film/film.html");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
