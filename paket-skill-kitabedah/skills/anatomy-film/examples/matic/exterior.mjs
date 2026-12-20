// The whole scooter round the CVT figure, for the film's opening: a generic 110 cc matic in Honda BeAT
// proportions (wheelbase 1,256 mm, 80/90-14 front and 90/90-14 rear tyres, seat 740 mm up, 669 mm wide),
// no badges. Same world and camera as the cutaway: x to the rear, y out of the left side, z up, crankshaft at
// the origin, ground at z -264, the bike's centre plane at y -115. Body panels are pillowed extrusions of their
// side outlines (panel()); round parts are lathes. The film fades all of it out on "Kita bedah".
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { P as P0 } from "./view.mjs";
import * as Q from "./parts.mjs";

// The scooter uses the cutaway's camera; the bebek close-up is its own shot with its own (lower) camera.
let P = P0;
let V = G.viewOf(P);
let LT = G.lightOf(P);
const at = (p) => k.iso(p, P);
function useCamera(proj) {
  P = proj;
  V = G.viewOf(P);
  LT = G.lightOf(P);
}
const DEG = Math.PI / 180;
const S = (paths, tone = "mid") => k.solidSvg(paths, { tone });
const line = (d, tone = "lo", extra = "") => (d ? `<path class="iso-line" data-tone="${tone}"${extra} d="${d}"/>` : "");
const mat = (cls, svg) => `<g class="mat-${cls}">${svg}</g>`;
const { dot3, unit3, sub3 } = G;
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const GROUND = -264;
export const YC = -115;
const { FF, FRONT_WHEEL, pt } = Q;

// Frames for extrusions: an outline in (u, v), pushed along a from s0 to s1.
const SIDE = { o: [0, 0, 0], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }; // side outline (x, z), across the width
const PLAN = { o: [0, 0, 0], a: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }; // plan outline (x, y), upward
const FWD = { o: [0, 0, 0], a: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }; // front outline (y, z), toward the front
const p3 = (F, s, [u, v]) => [F.o[0] + F.a[0] * s + F.u[0] * u + F.v[0] * v, F.o[1] + F.a[1] * s + F.u[1] * u + F.v[1] * v, F.o[2] + F.a[2] * s + F.u[2] * u + F.v[2] * v];

// ---------------------------------------------------------------- outlines
// Closed curve through control points [u, v]; a third value 1 makes a corner.
export function loop(ctrl, per = 8) {
  const n = ctrl.length;
  const out = [];
  const tan = (i) => {
    const p = ctrl[i];
    if (p[2]) return null;
    const a = ctrl[(i - 1 + n) % n];
    const b = ctrl[(i + 1) % n];
    return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
  };
  for (let i = 0; i < n; i++) {
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const d = [p2[0] - p1[0], p2[1] - p1[1]];
    const m1 = tan(i) || d;
    const m2 = tan((i + 1) % n) || d;
    const steps = p1[2] && p2[2] ? 1 : per;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      out.push([h00 * p1[0] + h10 * m1[0] + h01 * p2[0] + h11 * m2[0], h00 * p1[1] + h10 * m1[1] + h01 * p2[1] + h11 * m2[1]]);
    }
  }
  return out;
}
export const ellipse = (cu, cv, ru, rv, n = 40, tilt = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI;
  const x = ru * Math.cos(a);
  const y = rv * Math.sin(a);
  return [cu + x * Math.cos(tilt) - y * Math.sin(tilt), cv + x * Math.sin(tilt) + y * Math.cos(tilt)];
});
export const roundRect = (u0, v0, u1, v1, r, per = 5) => {
  const c = [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]];
  const out = [];
  for (const [cu, cv, a0] of c) for (let i = 0; i <= per; i++) out.push([cu + r * Math.cos((a0 + (90 * i) / per) * DEG), cv + r * Math.sin((a0 + (90 * i) / per) * DEG)]);
  return out;
};
function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
}
// The outline moved inward by d (vertex normals, mitred up to 2.5x).
export function inset(poly, d) {
  const n = poly.length;
  const sg = area(poly) > 0 ? 1 : -1;
  const unit = ([x, y]) => {
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n];
    const b = poly[(i + 1) % n];
    const e1 = unit([p[0] - a[0], p[1] - a[1]]);
    const e2 = unit([b[0] - p[0], b[1] - p[1]]);
    const n1 = [-e1[1] * sg, e1[0] * sg];
    const n2 = [-e2[1] * sg, e2[0] * sg];
    const m = unit([n1[0] + n2[0], n1[1] + n2[1]]);
    const c = Math.max(0.4, m[0] * n1[0] + m[1] * n1[1]);
    return [p[0] + (m[0] * d) / c, p[1] + (m[1] * d) / c];
  });
}

// ---------------------------------------------------------------- pillowed panels
// An outline pushed along F.a from s0 to s1 - bevel, then chamfered in to the outline inset by bevel at s1.
// Faces are shaded by the kit's light bands; the silhouette is a wide stroke under the faces (ex-sil), so
// concave outlines need no hull; sharp corners get creases, and the chamfer's inner edge a faint line.
export function panel(F, outline, s0, s1, { bevel = 0, cls = "paint", inner = "", crease = 0.45, top = true, attrs = "" } = {}) {
  const n = outline.length;
  const ccw = area(outline) > 0 ? 1 : -1;
  const sb = s1 - bevel;
  const cap = bevel > 0 ? inset(outline, bevel) : outline;
  const buckets = [[], [], [], [], []];
  const sil = [];
  const put = (poly3, normal) => {
    if (dot3(normal, V) <= 1e-6) return false;
    const d = k.pathOf(poly3.map(at), true);
    buckets[G.bandOf(dot3(unit3(normal), LT))].push(d);
    sil.push(d);
    return true;
  };
  const outward = (j) => {
    const [u0, v0] = outline[j];
    const [u1, v1] = outline[(j + 1) % n];
    return unit3(add3(mul3(F.u, (v1 - v0) * ccw), mul3(F.v, -(u1 - u0) * ccw)));
  };
  // true face normals (frames may be sheared), oriented by the outline's outward side
  const faceNormal = (q, hint) => {
    let N = unit3(cross3(sub3(q[1], q[0]), sub3(q[3], q[0])));
    if (dot3(N, hint) < 0) N = mul3(N, -1);
    return N;
  };
  const vis = [];
  for (let j = 0; j < n; j++) {
    const j1 = (j + 1) % n;
    const q = [p3(F, s0, outline[j]), p3(F, s0, outline[j1]), p3(F, sb, outline[j1]), p3(F, sb, outline[j])];
    vis.push(put(q, faceNormal(q, outward(j))));
  }
  const bvis = [];
  if (bevel > 0) {
    for (let j = 0; j < n; j++) {
      const j1 = (j + 1) % n;
      const q = [p3(F, sb, outline[j]), p3(F, sb, outline[j1]), p3(F, s1, cap[j1]), p3(F, s1, cap[j])];
      bvis.push(put(q, faceNormal(q, add3(outward(j), unit3(F.a)))));
    }
  }
  const capN = unit3(cross3(F.u, F.v));
  const capOut = dot3(capN, F.a) > 0 ? capN : mul3(capN, -1);
  const capVis = top && put(cap.map((p) => p3(F, s1, p)), capOut);
  put(outline.map((p) => p3(F, s0, p)), mul3(capOut, -1));
  const creases = [];
  for (let j = 0; j < n; j++) {
    const prev = (j - 1 + n) % n;
    const a = [outline[j][0] - outline[prev][0], outline[j][1] - outline[prev][1]];
    const b = [outline[(j + 1) % n][0] - outline[j][0], outline[(j + 1) % n][1] - outline[j][1]];
    const cos = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
    if (cos < Math.cos(crease) && vis[j] && vis[prev]) creases.push(k.pathOf([at(p3(F, s0, outline[j])), at(p3(F, sb, outline[j]))]));
    if (bevel > 0 && cos < Math.cos(crease) && bvis[j] && bvis[prev]) creases.push(k.pathOf([at(p3(F, sb, outline[j])), at(p3(F, s1, cap[j]))]));
  }
  // the chamfer's two edges where both of their faces show
  const soft = [];
  if (bevel > 0) {
    let run = [];
    const flush = () => {
      if (run.length > 1) soft.push(k.pathOf(run));
      run = [];
    };
    for (let j = 0; j <= n; j++) {
      const jj = j % n;
      if (bvis[jj] && capVis) {
        if (!run.length) run.push(at(p3(F, s1, cap[jj])));
        run.push(at(p3(F, s1, cap[(jj + 1) % n])));
      } else flush();
    }
    flush();
  }
  const shades = buckets.slice(0, 4).map((list, t) => (list.length ? `<path class="iso-shade" data-shade="${t}" d="${list.join("")}"/>` : "")).join("");
  const lit = buckets[4].length ? `<path class="iso-top" d="${buckets[4].join("")}"/>` : "";
  return mat(cls, `<g class="iso-solid ex-panel"${attrs}><path class="ex-sil" d="${sil.join("")}"/>${shades}${lit}${line(creases.join(""), "lo")}${line(soft.join(""), "faint")}${inner}</g>`);
}
// A lathe along any axis (profile [s, r(, smooth)]).
const turned = (profile, o, dir, cls, tone = "mid") => mat(cls, S(G.solidOf(profile, G.frameAlong(o, unit3(dir)), P), tone));
// A rod of radius r between two points.
const rod = (a, b, r, cls, tone = "mid") => turned([[0, r], [Math.hypot(...sub3(b, a)), r]], a, sub3(b, a), cls, tone);

// ---------------------------------------------------------------- wheels
// Five Y-spokes (a stem that forks in two near the rim), as on the BeAT's cast wheels.
export function ySpokes(F, s, rim, cls, project = P) {
  const out = [];
  const W = (r, a) => pt(F, s, r, a);
  for (let i = 0; i < 5; i++) {
    const a = 54 + i * 72;
    const stem = G.frameOf(W(0, 0), [Math.cos(a * DEG), 0, Math.sin(a * DEG)], [0, 1, 0], [-Math.sin(a * DEG), 0, Math.cos(a * DEG)]);
    out.push(mat(cls, S(G.prismOf(stem, [[-4, -9], [5, -10], [5, 10], [-4, 9]], 40, rim * 0.56, project))));
    for (const side of [-1, 1]) {
      const A = W(rim * 0.5, a);
      const Bp = W(rim - 3, a + side * 15);
      const d = unit3(sub3(Bp, A));
      const arm = G.frameOf(A, d, [0, 1, 0], [-d[2], 0, d[0]]);
      out.push(mat(cls, S(G.prismOf(arm, [[-4, -5], [5, -6], [5, 6], [-4, 5]], 0, Math.hypot(...sub3(Bp, A)), project))));
    }
  }
  return out.join("");
}
function frontWheel(kept) {
  const { rim, R, width } = FRONT_WHEEL;
  const h = width / 2;
  const tyre = [[-h + 5, rim + 2], [-h + 1, rim + 20, 1], [-h, rim + 36, 1], [-h + 4, R - 15, 1], [-h + 12, R - 3, 1], [-h + 21, R, 1], [h - 21, R, 1], [h - 12, R - 3, 1], [h - 4, R - 15, 1], [h, rim + 36, 1], [h - 1, rim + 20, 1], [h - 5, rim + 2]];
  const body = kept(FF, tyre, "rubber", { from: 0, to: 360 });
  const lip = kept(FF, [[h - 7, rim + 4], [h - 3, rim + 4], [h - 3, rim - 6], [h - 7, rim - 6]], "dark", { from: 0, to: 360 });
  const well = `<path class="mt-well" d="${k.pathOf(Array.from({ length: 96 }, (_, i) => at(pt(FF, h - 9, rim - 6, (i / 96) * 360))), true)}"/>`;
  const hub = turned([[h - 30, 42], [h - 14, 42], [h - 12, 38, 1], [h - 12, 18], [h - 6, 15], [h - 6, 0]], pt(FF, 0, 0, 0), FF.a, "dark");
  const nut = turned([[h - 6, 12], [h, 12], [h, 0]], pt(FF, 0, 0, 0), FF.a, "steel", "hi");
  const tread = `<path class="mt-tread" data-tread-front d="${Q.treadOf(FF, R + 0.3, 0, at, V, { count: 58, half: 16 })}"/>`;
  return `<g class="mt-wheel ex-front-wheel" data-part="front-wheel">${body}${tread}${well}${ySpokes(FF, h - 12, rim, "dark")}${lip}${hub}${nut}<g data-spin="front"></g></g>`;
}
const RAKE = 26.5 * DEG;
const FORK = unit3([Math.sin(RAKE), 0, Math.cos(RAKE)]);
function forkLeg(y) {
  const base = [FF.o[0], y, FF.o[2]];
  const slider = turned([[-34, 0], [-34, 17], [-28, 21, 1], [300, 21, 1], [306, 22], [330, 22], [330, 0]], base, FORK, "dark");
  const boss = turned([[0, 15], [16, 15], [17, 12, 1], [17, 0]], base, [0, Math.sign(y - YC), 0], "dark");
  return { slider, boss };
}
// Short body-coloured fender over the front tyre, pointed at the front.
function frontFender(kept) {
  const body = kept(FF, [[-50, 262], [-56, 269, 1], [56, 269, 1], [50, 262]], "paint", { from: 34, to: 170 });
  const ends = [34, 170].map((a) => k.pathOf([at(pt(FF, -56, 269, a)), at(pt(FF, 56, 269, a))])).join("");
  return body + line(ends, "mid");
}

// ---------------------------------------------------------------- body (BeAT shapes, no badges)
// The front section: a black inner shield (leg shield) under a slim blue front cover that runs down to a
// pointed tip over the fender; the sharp V headlight on its front face, its wing on the side, the blinker.
const SHIELD = loop([[-650, 30, 1], [-652, 96, 1], [-668, 300], [-690, 480], [-712, 600], [-742, 640], [-772, 640], [-766, 560], [-774, 420], [-792, 300], [-794, 262], [-752, 236], [-720, 196], [-692, 128], [-670, 64]], 6);
const FRONT_COVER = loop([[-735, 630], [-790, 651], [-818, 627], [-842, 560], [-864, 480], [-878, 400], [-894, 330], [-916, 288, 1], [-898, 274], [-850, 271], [-800, 264, 1], [-772, 304], [-748, 384], [-731, 472], [-721, 562]], 6);
const SKIRT = loop([[-656, 64, 1], [-650, -8], [-622, -60], [-562, -84], [-300, -88], [-232, -78], [-198, -42], [-186, 18], [-190, 64, 1]], 7);
const CENTER = loop([[-198, 92, 1], [-206, 180], [-186, 290], [-142, 380], [-92, 438], [-40, 454], [12, 454, 1], [-18, 382], [-58, 292], [-98, 192], [-118, 92, 1]], 6);
const SIDE_PANEL = loop([[-136, 116], [-104, 240], [-56, 356], [-14, 428], [40, 456], [300, 463], [500, 468], [610, 471], [676, 454], [710, 420], [702, 398], [640, 380], [520, 352], [400, 322], [300, 292], [200, 252], [100, 206], [0, 166], [-84, 136]], 6);
const WING = loop([[-34, 330], [60, 402], [200, 440], [362, 446, 1], [232, 402], [112, 332], [42, 262, 1]], 5);
const SEAT = loop([[-40, 452], [-70, 462], [-74, 478], [-52, 488], [120, 490], [300, 493], [362, 503], [440, 512], [560, 515], [622, 506], [648, 490], [620, 478], [450, 472], [300, 466], [100, 460]], 6);
const BAR_COVER = loop([[-792, 646], [-814, 670], [-802, 700], [-742, 717], [-672, 709], [-646, 690], [-660, 668], [-722, 651]], 6);

// The front cover is two halves angled TILT back from a centre ridge, so it narrows to a V like the BeAT's.
const NOSE = -880;
const TILT = 15 * DEG;
// Each half is also sheared up RISE mm per mm toward its outer edge (the ridge stays on the centre line), so the
// lower edge comes to a point at the ridge and the headlight sweeps up toward the sides.
const RISE = 0.22;
const halfFrame = (side) => ({ o: [NOSE, YC, 0], a: [Math.sin(TILT), side * Math.cos(TILT), RISE], u: [Math.cos(TILT), -side * Math.sin(TILT), 0], v: [0, 0, 1] });
const fromNose = (pts) => pts.map(([x, z]) => [x - NOSE, z]);
function front() {
  const shield = panel(SIDE, SHIELD, -268, 34, { bevel: 14, cls: "dark" });
  const outline = fromNose(FRONT_COVER);
  const halves = [-1, 1].map((side) => {
    const F = halfFrame(side);
    const cover = panel(F, outline, 0, 170, { bevel: 14 });
    // the headlight's half on this half's upper front face: a chevron dipping to the ridge
    const p0 = [-864 - NOSE, 480];
    const p1 = [-842 - NOSE, 560];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const t = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len];
    const along = add3(mul3(F.u, t[0]), mul3(F.v, t[1]));
    const normal = unit3(add3(mul3(F.u, -t[1]), mul3(F.v, t[0])));
    const face = { o: p3(F, 0, p0), a: normal, u: F.a, v: along };
    const lens = panel(face, [[2, 4], [6, 34, 1], [146, 76, 1], [158, 64, 1], [124, 32], [18, -4]], -2, 4, { bevel: 2, cls: "lens" });
    const ledAt = ([u, v]) => at(add3(face.o, add3(mul3(face.u, u), add3(mul3(face.v, v), mul3(face.a, 4.6)))));
    const led = `<path class="ex-led" d="${k.pathOf([[12, 26], [70, 46], [140, 66]].map(ledAt))}"/>`;
    return { cover, lamp: lens + led, F };
  });
  const [right, left] = halves;
  const Lf = left.F;
  const onSide = (pts, cls, depth = 6) => panel(Lf, fromNose(pts), 168, 168 + depth, { bevel: 2, cls });
  const wing = onSide(loop([[-866, 488], [-846, 558], [-808, 550, 1], [-840, 506]], 4), "lens");
  const blinker = onSide(loop([[-880, 404], [-868, 462], [-846, 456], [-858, 410]], 4), "amber");
  const crease = line(k.pathOf(fromNose([[-818, 600], [-806, 520], [-790, 430], [-800, 330]]).map((q) => at(p3(Lf, 170.3, q)))), "lo");
  const ridge = line(k.pathOf(fromNose([[-842, 560], [-864, 480], [-878, 400], [-894, 330], [-912, 292]]).map((q) => at(p3(Lf, 0.2, q)))), "lo");
  return shield + right.cover + right.lamp + left.cover + ridge + left.lamp + crease + wing + blinker;
}
function handlebar() {
  const cover = panel(SIDE, BAR_COVER, -262, 32, { bevel: 12, cls: "dark" });
  // meter: a dark glass window on the cover's top with its dial and needle
  const meter = panel(PLAN, roundRect(-748, -196, -680, -34, 14), 712, 717, { bevel: 2, cls: "glass" });
  const dial = Array.from({ length: 25 }, (_, i) => at([-714 + 22 * Math.cos((200 - i * 6.6) * DEG), -115 + 46 * Math.sin((200 - i * 6.6) * DEG), 717.4]));
  const needle = k.pathOf([at([-714, -115, 717.4]), at([-714 + 18 * Math.cos(250 * DEG), -115 + 38 * Math.sin(250 * DEG), 717.4])]);
  const meterLines = `<path class="ex-dial" d="${k.pathOf(dial)}"/><path class="ex-needle" d="${needle}"/>`;
  // the bar comes out of the cover's side to the grip; switch housing, grip, bar end, rear-brake lever
  const bar = rod([-700, 30, 688], [-700, 100, 688], 11, "steel");
  const switches = mat("dark", S(G.prismOf(G.frameOf([-700, 92, 688], [0, 1, 0], [1, 0, 0], [0, 0, 1]), roundRect(-26, -22, 22, 24, 8), 0, 22, P)));
  const thumb = k.dotsSvg([at([-716, 114.5, 700]), at([-718, 114.5, 684])], { size: 1.8, tone: "hi" });
  const grip = turned([[0, 14], [6, 17, 1], [92, 17, 1], [100, 15], [100, 0]], [-700, 114, 688], [0, 1, 0], "rubber");
  const end = turned([[100, 18.5], [112, 18.5], [115, 15, 1], [115, 0]], [-700, 114, 688], [0, 1, 0], "alu");
  const ribs = Array.from({ length: 8 }, (_, i) => k.pathOf(G.arcPoints(G.frameAlong([-700, 114, 688], [0, 1, 0]), 14 + i * 10, 17.2, -60 * DEG, 120 * DEG, 10).map(at))).join("");
  const lever = panel(PLAN, loop([[-728, 112], [-740, 142], [-748, 176], [-753, 210], [-761, 211], [-757, 176], [-749, 140], [-737, 109]], 4), 682, 690, { bevel: 1.5, cls: "alu" });
  const farBar = rod([-700, -262, 688], [-700, -330, 688], 11, "steel");
  const farGrip = turned([[0, 14], [6, 17, 1], [96, 17, 1], [104, 16], [104, 0]], [-700, -330, 688], [0, -1, 0], "rubber");
  return { far: farBar + farGrip, near: cover + meter + meterLines + bar + switches + thumb + grip + line(ribs, "faint") + end + lever };
}
// Black oval mirrors on long stalks from the handlebar.
function mirror(y, side) {
  const foot = [-700, y, 700];
  const head = [-708, y + 44 * side, 836];
  const stalk = rod(foot, head, 4.5, "dark");
  const shell = ellipse(y + 64 * side, 852, 52, 30, 30, side * -0.1);
  return stalk + panel(FWD, shell, 700, 728, { bevel: 9, cls: "dark" });
}
function floor() {
  const deck = panel(PLAN, roundRect(-656, -262, -196, 30, 26), 62, 93, { bevel: 6, cls: "dark" });
  const rubber = panel(PLAN, roundRect(-630, -242, -248, 10, 14), 93, 96, { bevel: 1.5, cls: "rubber" });
  const ribs = [];
  for (let y = -228; y <= -2; y += 19) ribs.push(k.pathOf([at([-618, y, 96.2]), at([-262, y, 96.2])]));
  const skirt = panel(SIDE, SKIRT, -248, 30, { bevel: 10, cls: "dark" });
  return skirt + deck + rubber + line(ribs.join(""), "faint");
}
function body() {
  // two thin side covers with the black centre cover between them, as on the BeAT
  const center = panel(SIDE, CENTER, -232, 16, { bevel: 10, cls: "dark" });
  const farSide = panel(SIDE, SIDE_PANEL, -250, -222, { bevel: 8 });
  const side = panel(SIDE, SIDE_PANEL, 4, 34, { bevel: 14 });
  const wing = panel(SIDE, WING, 30, 37, { bevel: 2.5, cls: "dark" });
  // the seam where the side cover meets the tail piece, its screws
  const seam = k.pathOf([[470, 467], [482, 420], [500, 370], [520, 352]].map(([x, z]) => at([x, 34.2, z])));
  const screws = k.dotsSvg([[-70, 220], [180, 262], [420, 340], [600, 400]].map(([x, z]) => at([x, 34.4, z])), { size: 1.3, tone: "mid" });
  const tail = panel(SIDE, loop([[648, 456], [700, 428], [712, 404], [702, 400], [680, 424], [640, 446]], 4), 26, 37, { bevel: 3, cls: "red" });
  const blink = panel(SIDE, loop(ellipse(668, 392, 18, 8, 20, -0.25)), 30, 40, { bevel: 3, cls: "amber" });
  const seat = panel(SIDE, SEAT, -236, 18, { bevel: 18, cls: "seat" });
  const stitch = k.pathOf([[-50, 476], [120, 478], [300, 481], [362, 491], [440, 500], [560, 503], [614, 496]].map(([x, z]) => at([x, 18.6, z])));
  const rail = panel(SIDE, loop([[430, 504], [560, 516], [640, 508], [680, 488], [668, 480], [632, 496], [560, 504], [436, 494]], 5), 14, 34, { bevel: 5, cls: "dark" });
  const hangerOutline = loop([[640, 396], [700, 392], [716, 300], [702, 190], [676, 186], [682, 282], [652, 360]], 5);
  const hanger = panel(SIDE, hangerOutline, -190, -40, { bevel: 6, cls: "dark" }) + panel(SIDE, roundRect(684, 230, 704, 262, 4), -42, -36, { bevel: 1.5, cls: "red" });
  const peg = panel(SIDE, roundRect(-150, 148, -100, 164, 6), 26, 54, { bevel: 3, cls: "dark" });
  return { hanger, front: farSide + center + side + wing + line(seam, "lo") + screws + tail + blink + seat + `<path class="ex-stitch" d="${stitch}"/>` + rail + peg };
}
// The CVT cover over the case: a dark domed shell with its bolt ring, the cooling intake at the front, a
// plain silver plate and the folded kick starter.
function cvtCover() {
  const outline = Q.hullOfCircles(Q.CASE.circles, 2, 48);
  const shell = panel(SIDE, outline, 15, 42, { bevel: 15, cls: "cvt" });
  const ring = inset(outline, 7);
  const bolts = [];
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    run += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (run > 86) {
      run = 0;
      bolts.push(turned([[0, 5], [3, 5], [3.8, 4, 1], [3.8, 0]], [a[0], 35.5, a[1]], [0, 1, 0], "steel", "lo"));
    }
  }
  const intake = panel(SIDE, roundRect(-46, -6, 16, 40, 9), 41.5, 43, { bevel: 1, cls: "dark" });
  const slats = Array.from({ length: 4 }, (_, i) => panel(SIDE, roundRect(-40, -1 + i * 10, 10, 3 + i * 10, 2), 42.6, 44.6, { bevel: 0.6, cls: "steel" })).join("");
  const badge = panel(SIDE, loop(ellipse(150, -2, 70, 28, 36)), 41.5, 44.5, { bevel: 1.5, cls: "alu" });
  const pivot = turned([[0, 17], [8, 17], [9.5, 14, 1], [9.5, 0]], [318, 42, -28], [0, 1, 0], "steel");
  const arm = panel(SIDE, loop([[322, -20, 1], [190, -58], [174, -60, 1], [176, -72, 1], [306, -42, 1]], 6), 44, 51, { bevel: 2, cls: "dark" });
  const pad = panel(SIDE, roundRect(150, -78, 192, -54, 6), 46, 62, { bevel: 3, cls: "rubber" });
  return shell + bolts.join("") + intake + slats + badge + arm + pad + pivot;
}
function stands() {
  const main = rod([-6, -48, -92], [196, -48, -176], 10, "dark") + rod([196, -48, -176], [196, -190, -176], 9, "dark") + rod([196, -48, -176], [214, 14, -168], 8, "dark");
  const side = rod([-176, 28, -74], [44, 32, -112], 9, "dark") + panel(SIDE, roundRect(30, -122, 64, -104, 4), 24, 44, { bevel: 2, cls: "dark" });
  return main + side;
}
function shadow() {
  const ring = (rx, ry) => k.pathOf(Array.from({ length: 72 }, (_, i) => at([-300 + rx * Math.cos((i / 72) * 2 * Math.PI), YC + ry * Math.sin((i / 72) * 2 * Math.PI), GROUND])), true);
  return `<path class="ex-shadow" d="${ring(1080, 260)}"/><path class="ex-shadow" d="${ring(900, 190)}"/>`;
}
// Where a motor bebek's gear pedal would be: a dashed ghost of one, struck through.
function ghostPedal() {
  const y = 62;
  const shape = loop([[-470, 56], [-452, 72], [-410, 66], [-330, 44], [-262, 50], [-226, 64], [-208, 52], [-226, 38], [-300, 24], [-330, 26], [-412, 46], [-460, 40]], 5);
  const d = k.pathOf(shape.map(([x, z]) => at([x, y, z])), true);
  const ring = Array.from({ length: 64 }, (_, i) => at([-340 + 150 * Math.cos((i / 64) * 2 * Math.PI), y, 48 + 150 * Math.sin((i / 64) * 2 * Math.PI)]));
  const slash = k.pathOf([at([-340 + 150 * Math.cos(135 * DEG), y, 48 + 150 * Math.sin(135 * DEG)]), at([-340 + 150 * Math.cos(-45 * DEG), y, 48 + 150 * Math.sin(-45 * DEG)])]);
  return `<g class="ex-ghost" data-ghost-pedal style="opacity:0"><path class="ex-ghost-pedal" d="${d}"/><path class="ex-no" d="${k.pathOf(ring, true)}${slash}"/></g>`;
}
// Speed streaks trailing behind the scooter (and under it), for the shots where it rides off.
function streaks() {
  // [y, z, x0, x1]: lines along the direction of travel, on the ground beside the bike and in the
  // background behind it (the bike covers them where it stands in front)
  const rows = [[220, GROUND, -1500, 1100], [360, GROUND, -1300, 1300], [520, GROUND, -1600, 900], [-620, -120, -1700, 1400], [-700, 180, -1500, 1500], [-760, 520, -1800, 1300], [-820, 820, -1400, 1500]];
  return `<g class="ex-speed" data-speed style="opacity:0">${rows.map(([y, z, x0, x1], i) => `<path class="ex-streak" data-streak="${i}" d="${k.pathOf([at([x0, y, z]), at([x1, y, z])])}"/>`).join("")}</g>`;
}
// The black hugger over the rear tyre, seen under the body.
const hugger = (kept) => kept(Q.FW, [[-48, 270], [-52, 276, 1], [52, 276, 1], [48, 270]], "dark", { from: 8, to: 132 });

export function scooter({ kept, proj = P0 }) {
  useCamera(proj);
  const legL = forkLeg(YC + 75);
  const legR = forkLeg(YC - 75);
  const bar = handlebar();
  const bod = body();
  const front_ = [
    mirror(-262, -1),
    bar.far,
    legR.slider,
    frontWheel(kept),
    frontFender(kept),
    legL.slider,
    legL.boss,
    bod.hanger,
    hugger(kept),
    stands(),
    floor(),
    front(),
    bod.front,
    cvtCover(),
    bar.near,
    mirror(40, 1),
  ].join("");
  const out = { back: `<g class="ex" data-exterior>${shadow()}${streaks()}</g>`, front: `<g class="ex" data-exterior>${front_}</g>`, ghost: ghostPedal() };
  useCamera(P0);
  return out;
}
// The box (world points) that frames the whole scooter.
export const SCOOTER_POINTS = [
  ...Array.from({ length: 12 }, (_, i) => pt(FF, (i % 2 ? -1 : 1) * 40, 252, i * 30)),
  ...Array.from({ length: 12 }, (_, i) => pt(Q.FW, (i % 2 ? -1 : 1) * 45, 260, i * 30)),
  [-708, 132, 885], [-708, -364, 885], [720, 40, 520], [720, -250, 520], [-916, YC, 300],
];

// ---------------------------------------------------------------- the motor bebek's gear pedal (hook)
// The lower left of an underbone: crankcase with its round magneto cover, the horizontal cylinder, the sprocket
// and chain covers, the rider's footpeg, a seesaw gear pedal on the shift shaft and the rider's sneaker on it.
// Its own shot: drawn with camera PB (side on, 10 degrees up, same scale) far above the scooter in the SVG, so
// the film cuts between them. The pedal and the foot come in POSES steps of the toe pressing the front pad
// down (0 to PEDAL_TRAVEL degrees); the page shows one at a time.
export const PB = { origin: P0.origin, scale: P0.scale, azimuth: 124, elevation: 8 };
export const OB = [-200, 0, 2400];
export const POSES = 8;
export const PEDAL_TRAVEL = 14;
const B = (x, y, z) => [OB[0] + x, OB[1] + y, OB[2] + z];
const SIDE_B = { o: OB, a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
const turnAbout = (o, ang) => ({ o, a: [0, 1, 0], u: [Math.cos(ang), 0, Math.sin(ang)], v: [-Math.sin(ang), 0, Math.cos(ang)] });
const HUB = [90, -122];
const HEEL_PIVOT = [130, -96];

function bebekEngine() {
  const out = [];
  out.push(panel(SIDE_B, loop([[-150, 30], [-122, 96], [-20, 122], [122, 102], [222, 40], [232, -40], [172, -112], [40, -132], [-92, -112], [-152, -40]], 6), -160, 20, { bevel: 10, cls: "case" }));
  // cylinder and head, pointing forward and a little up, finned
  const tilt = 10 * DEG;
  const axis = [-Math.cos(tilt), 0, Math.sin(tilt)];
  const base = B(-128, -70, 26);
  const Fa = G.frameOf(base, axis, [0, 1, 0], [Math.sin(tilt), 0, Math.cos(tilt)]);
  out.push(mat("case", S(G.prismOf(Fa, [[-32, -32], [32, -32], [32, 32], [-32, 32]], 0, 120, P))));
  for (let d = 10; d <= 112; d += 7) out.push(mat("case", S(G.prismOf(Fa, [[-50, -48], [48, -48], [50, -44], [50, 46], [46, 50], [-48, 50], [-50, 46]], d, d + 2.4, P))));
  out.push(mat("case", S(G.prismOf(Fa, [[-48, -44], [48, -44], [50, -40], [50, 42], [44, 50], [-44, 50], [-50, 42], [-50, -40]], 120, 156, P))));
  out.push(mat("dark", S(G.prismOf(Fa, [[-42, -6], [42, -6], [42, 46], [32, 54], [-32, 54], [-42, 46]], 126, 156, P))));
  return out.join("");
}
function bebekCovers() {
  const out = [];
  // chain cover running back to the rear wheel, then the sprocket cover and the shift shaft's boss
  out.push(panel(SIDE_B, loop([[166, 34], [780, 76], [806, 50], [786, 14], [186, -26]], 6), 6, 28, { bevel: 6, cls: "dark" }));
  out.push(panel(SIDE_B, loop([[64, 64], [180, 52], [232, 0], [212, -72], [124, -110], [66, -62]], 6), 20, 38, { bevel: 7, cls: "case" }));
  out.push(turned([[0, 15], [8, 15], [9, 12, 1], [9, 0]], B(HUB[0], 37, HUB[1]), [0, 1, 0], "steel"));
  // the shift shaft's housing at the bottom of the crankcase
  out.push(panel(SIDE_B, roundRect(52, -150, 128, -96, 14), 4, 37, { bevel: 5, cls: "case" }));
  // the round magneto cover: a dome on six bolts with its two inspection caps
  out.push(turned([[0, 94], [4, 94, 1], [16, 88, 1], [28, 72, 1], [34, 44, 1], [36, 0]], B(0, 20, 0), [0, 1, 0], "case"));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI + 0.3;
    out.push(turned([[0, 5.5], [3, 5.5], [3.8, 4.4, 1], [3.8, 0]], B(88 * Math.cos(a), 25, 88 * Math.sin(a)), [0, 1, 0], "steel", "lo"));
  }
  out.push(turned([[0, 22], [4, 22], [5.5, 19, 1], [5.5, 0]], B(0, 56, 0), [0, 1, 0], "steel"));
  out.push(turned([[0, 13], [3, 13], [4.2, 11, 1], [4.2, 0]], B(-40, 51, 40), [0, 1, 0], "steel"));
  out.push(line(k.pathOf([at(B(-14, 61.6, 6)), at(B(14, 61.6, -6))]) + k.pathOf([at(B(-48, 55.3, 44)), at(B(-32, 55.3, 36))]), "mid"));
  // footpeg on its bracket: steel core, ribbed rubber
  out.push(panel(SIDE_B, roundRect(100, -152, 170, -100, 10), -12, 22, { bevel: 4, cls: "steel" }));
  out.push(rod(B(134, 10, -113), B(134, 168, -113), 9, "steel"));
  out.push(turned([[0, 17], [4, 18, 1], [112, 18, 1], [118, 16], [118, 0]], B(134, 46, -113), [0, 1, 0], "rubber"));
  const Fp = G.frameAlong(B(134, 46, -113), [0, 1, 0]);
  out.push(line(Array.from({ length: 9 }, (_, i) => k.pathOf(G.arcPoints(Fp, 12 + i * 12, 18.3, -60 * DEG, 120 * DEG, 10).map(at))).join(""), "faint"));
  return out.join("");
}
function pedalPose(alpha) {
  const F = turnAbout(B(HUB[0], 0, HUB[1]), alpha);
  const out = [];
  out.push(turned([[0, 17], [15, 17], [16.5, 14, 1], [16.5, 0]], B(HUB[0], 45, HUB[1]), [0, 1, 0], "steel"));
  out.push(panel(F, [[6, 12], [-125, 17], [-133, 9], [-125, 1], [6, -12]], 47, 57, { bevel: 2.5, cls: "steel" }));
  out.push(panel(F, [[-6, 12], [121, -3], [129, -11], [121, -19], [-6, -12]], 47, 57, { bevel: 2.5, cls: "steel" }));
  out.push(k.dotsSvg([at(B(HUB[0], 61.6, HUB[1]))], { size: 2.4, tone: "mid" }));
  for (const [px, pz] of [[-131, 9], [127, -11]]) {
    const c = p3(F, 0, [px, pz]);
    out.push(rod([c[0], 50, c[2]], [c[0], 60, c[2]], 9, "steel"));
    out.push(turned([[0, 13], [3, 14.5, 1], [56, 14.5, 1], [62, 12.5], [62, 0]], [c[0], 58, c[2]], [0, 1, 0], "rubber"));
  }
  return `<g data-part="gear-pedal">${out.join("")}</g>`;
}
// A canvas sneaker: rubber sole with toe spring, rounded upper, laces with eyelets, a side stripe.
function shoePose(beta) {
  const F = turnAbout(B(HEEL_PIVOT[0], 0, HEEL_PIVOT[1]), beta);
  const rel = (pts) => pts.map(([x, z]) => [x - HEEL_PIVOT[0], z - HEEL_PIVOT[1]]);
  const out = [];
  out.push(panel(F, rel(loop([[-58, -76], [-72, -84], [-64, -94], [-40, -97], [200, -97], [218, -92], [225, -80], [219, -72], [120, -74], [0, -74]], 6)), 72, 168, { bevel: 6, cls: "sole" }));
  const upper = loop([[-50, -74], [-68, -66], [-62, -44], [-24, -30], [60, -18], [120, 2], [166, 26], [198, 32], [220, 20], [226, -20], [220, -74]], 7);
  out.push(panel(F, rel(upper), 76, 164, { bevel: 10, cls: "shoe" }));
  out.push(panel(F, rel(loop([[30, -62], [100, -46], [168, -26], [174, -38], [104, -60], [34, -72]], 5)), 162, 165.2, { bevel: 1.2, cls: "red" }));
  out.push(line(k.pathOf(rel([[-46, -72], [-30, -52], [-4, -42], [20, -40]]).map((q) => at(p3(F, 164.4, q)))), "faint"));
  // laces across the tongue, from eyelet row to eyelet row
  const top = (x) => -30 + ((x + 24) * 32) / 144;
  const laces = [];
  const eyes = [];
  for (const x of [22, 46, 70, 94, 118]) {
    const a = p3(F, 104, rel([[x, top(x) + 4]])[0]);
    const b = p3(F, 140, rel([[x + 10, top(x + 10) + 4]])[0]);
    laces.push(k.pathOf([at(a), at(b)]));
    eyes.push(at(a), at(b));
  }
  out.push(`<path class="ex-lace" d="${laces.join("")}"/>` + k.dotsSvg(eyes, { size: 1.3, tone: "mid" }));
  return out.join("");
}
// The rider's jeans from the ankle up, cuffed over the shoe's collar.
function jeans() {
  const ankle = B(186, 120, 4);
  const dir = unit3([-130, 0, 410]);
  return turned([[-8, 60], [0, 63, 1], [16, 62, 1], [22, 58], [460, 54], [460, 0]], ankle, dir, "denim") + line(k.pathOf(G.arcPoints(G.frameAlong(ankle, dir), 18, 60.5, -40 * DEG, 140 * DEG, 18).map(at)), "lo");
}
export function bebek() {
  useCamera(PB);
  const poses = Array.from({ length: POSES }, (_, i) => {
    const alpha = ((PEDAL_TRAVEL * i) / (POSES - 1)) * DEG;
    return `<g data-bebek-pose="${i}"${i ? ' style="opacity:0"' : ""}>${pedalPose(alpha)}${shoePose(alpha * 0.8)}</g>`;
  });
  const svg = `<g class="ex" data-bebek>${bebekEngine()}${bebekCovers()}${poses.join("")}${jeans()}</g>`;
  useCamera(P0);
  return svg;
}
// Points that frame the pedal close-up (seen through PB).
export const PEDAL_POINTS = [B(-180, 60, -170), B(320, 170, -170), B(-180, 60, 130), B(320, 170, 110), B(-60, 100, -140)];
