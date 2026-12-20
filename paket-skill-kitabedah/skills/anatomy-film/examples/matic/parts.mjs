// Shared geometry for the motor matic figure: the build draws it once, the page reuses the moving parts.
// World units are millimetres. x runs to the rear, y out of the CVT side (toward the camera), z up; the
// crankshaft is the origin. Both pulleys turn about y. In each pulley's frame, s runs along +y and the
// angle θ from +x (rear) toward +z (up). A quarter of each pulley, from the top round to the front, is cut
// away (CUT) so the rollers, the belt in its groove and the clutch shoes show.
import { iso } from "./kit/iso-kit.mjs";
import { BEAT, pulleys, R1_MAX } from "./model.mjs";

export const DEG = Math.PI / 180;
export const TAN = Math.tan(BEAT.sheave * DEG);
export const C = BEAT.centre;
export const CUT = { from: 60, to: 180 };
export const FD = { o: [0, 0, 0], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
export const FR = { o: [C, 0, 0], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
export const AXLE = { x: 330, z: -5 };
export const FW = { o: [AXLE.x, -115, AXLE.z], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };

export const fix = (v) => +v.toFixed(2);
export const poly = (points) => "M" + points.map(([u, v]) => `${fix(u)} ${fix(v)}`).join("L") + "Z";
export const matrixAttr = (m) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;
export const shiftV = (points, dv) => points.map(([u, v]) => [u, v + dv]);
export const shiftU = (points, du) => points.map(([u, v]) => [u + du, v]);
// A point of a pulley frame: s along the axis, r out at angle θ (degrees).
export const pt = (F, s, r, theta) => {
  const c = Math.cos(theta * DEG);
  const n = Math.sin(theta * DEG);
  return [F.o[0] + F.a[0] * s + r * (c * F.u[0] + n * F.v[0]), F.o[1] + F.a[1] * s + r * (c * F.u[1] + n * F.v[1]), F.o[2] + F.a[2] * s + r * (c * F.u[2] + n * F.v[2])];
};
// The half-plane through a pulley's axis at angle θ: u = distance from the axis, v = s.
export function planeOf(F, theta, P) {
  const o = iso(F.o, P);
  const pu = iso(pt(F, 0, 1, theta), P);
  const pv = iso(pt(F, 1, 0, 0), P);
  return [pu[0] - o[0], pu[1] - o[1], pv[0] - o[0], pv[1] - o[1], o[0], o[1]];
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- front pulley (variator), frame FD
// Fixed face with the cooling fan on its outer side: cone face s = 2.52 + r tan 14°.
export const FAN = { count: 14, r0: 24, r1: 51, back: 19.6, top: 25.5, phase: 60 - 360 / 28 };
export const DRIVE = { fixedR: 54, movR: 53, rollerS: -30, rollerR: BEAT.rollerD / 2, rollerLen: 14, rampA: -18.1, rampK: 12.11 / (BEAT.rollerOut - BEAT.rollerIn), rollerAngles: [60, 120, 180, 240, 300, 0] };
export const rampAt = (r) => DRIVE.rampA - (r - BEAT.rollerIn) * DRIVE.rampK;
// The fixed face is a 4.5 mm cone; the fan's fins stand on its back, tallest near the hub.
export const fanBack = (r) => 2.52 + r * TAN + 4.5;
export function driveFixedSection() {
  return [[8.2, 4], [13, 4], [13, 2.52 + 13 * TAN], [53, 2.52 + 53 * TAN], [54, 16.7], [54, 19.4], [53, fanBack(53)], [20, fanBack(20)], [17.5, fanBack(20)], [16, 22.5], [8.2, 22.5]];
}
// Lathe outline of the fixed face, seen from outside ([s, r]).
export const driveFixedProfile = () => [[4, 13], [2.52 + 13 * TAN, 13], [2.52 + 53 * TAN, 53, 1], [16.7, 54, 1], [19.4, 54, 1], [fanBack(53), 53, 1], [fanBack(20), 20], [fanBack(20), 17.5], [22.5, 16, 1], [22.5, 8.2]];
// One cooling fin, in the half-plane through it ([r, s]).
export const finSection = () => [[FAN.r0, fanBack(FAN.r0) - 0.5], [FAN.r1, fanBack(FAN.r1) - 0.5], [FAN.r1, 23.6], [FAN.r1 - 3, FAN.top], [FAN.r0 + 3, FAN.top], [FAN.r0, 23.5]];
// Moving face with the roller housing behind it, at axial travel d (toward the fixed face).
export function driveMovableSection(d = 0) {
  return shiftV([[12.3, -6], [17, -2.52 - 17 * TAN], [52, -2.52 - 52 * TAN], [53, -16.4], [53, -20], [52.5, -21], [52.5, -53], [51.5, -54], [50, -54], [50, rampAt(50)], [18, rampAt(18)], [16.5, rampAt(18) - 0.7], [16.5, -37], [12.3, -37]], d);
}
export const driveMovableProfile = (d = 0) => [[-37 + d, 12.3], [-37 + d, 16.5], [-54 + d, 50], [-54 + d, 51.5, 1], [-53 + d, 52.5, 1], [-21 + d, 52.5, 1], [-20 + d, 53, 1], [-16.4 + d, 53, 1], [-2.52 - 52 * TAN + d, 52], [-2.52 - 17 * TAN + d, 17], [-6 + d, 12.3]];
export const rampPlateSection = () => [[12.2, -42], [45.5, -42], [47.5, -41], [47.5, -39.6], [46.5, -39], [12.2, -39]];
export const collarSection = () => [[8.2, -46], [12.2, -46], [12.2, 4], [8.2, 4]];
export const crankSection = () => [[0, -64], [8.2, -64], [8.2, 26.5], [7.2, 27.6], [0, 27.6]];
export const washerSection = () => [[8.2, 22.5], [14, 22.5], [14, 24], [8.2, 24]];
export const nutSection = () => [[8.2, 24], [11.6, 24], [11.6, 29.4], [10.8, 30], [8.2, 30]];
// A roller's section where a cut face passes through its middle: plastic tyre, steel sleeve, bore.
export const rollerRings = (rc) => ({ c: [rc, DRIVE.rollerS], r: [DRIVE.rollerR, 5.4, 3.6] });

// ---------------------------------------------------------------- rear pulley and clutch, frame FR
export function drivenFixedSection() {
  return [[13, -24], [24, -24], [30, -20.5], [67, -11.4], [68, -10.7], [68, -9.95], [67, 6.96 - 67 * TAN], [26, 6.96 - 26 * TAN], [21.5, 1.9], [21.5, 56], [13, 56]];
}
export const drivenFixedProfile = () => [[-24, 13], [-24, 24], [-20.5, 30], [-11.4, 67, 1], [-10.7, 68, 1], [-9.95, 68, 1], [6.96 - 67 * TAN, 67], [6.96 - 26 * TAN, 26], [1.9, 21.5]];
export function drivenMovableSection(d = 0) {
  return shiftV([[21.7, 1.7], [26.5, -6.96 + 26.5 * TAN], [67, -6.96 + 67 * TAN], [68, 10.6], [68, 13], [66.5, 14], [36, 14.6], [31, 16.6], [29, 18.2], [29, 34], [27.6, 35], [21.7, 35]], d);
}
export const drivenMovableProfile = (d = 0) => [[1.7 + d, 21.7], [-6.96 + 26.5 * TAN + d, 26.5], [-6.96 + 67 * TAN + d, 67], [10.6 + d, 68, 1], [13 + d, 68, 1], [14 + d, 66.5, 1], [14.6 + d, 36], [16.6 + d, 31, 1], [18.2 + d, 29, 1], [34 + d, 29], [35 + d, 27.6, 1], [35 + d, 21.7]];
export const SPRING = { r: 34, wire: 2.1, top: 56, coils: 5.5 };
export const springSeat = (d = 0) => 18.2 + d;
export const PLATE = { s0: 56, s1: 60.5, r: 51 };
export const clutchPlateSection = () => [[21.6, 56], [50, 56], [51, 57], [51, 59.5], [50, 60.5], [21.6, 60.5]];
export const plateNutSection = () => [[13, 60.5], [23.5, 60.5], [23.5, 65.5], [22.6, 66.2], [13, 66.2]];
// Three shoes (kampas ganda), each about 100° of arc; gap g (mm) between the lining and the drum.
export const SHOE = { angles: [60, 180, 300], span: 100, s0: 62, s1: 80, inner: 41, body: 50, lining: 53, travel: 3 };
export const shoeBody = (g = 0) => shiftU([[SHOE.inner, SHOE.s0], [SHOE.body, SHOE.s0], [SHOE.body, SHOE.s1], [SHOE.inner, SHOE.s1]], SHOE.travel * (1 - g));
export const shoeLining = (g = 0) => shiftU([[SHOE.body, SHOE.s0 + 1.5], [SHOE.lining, SHOE.s0 + 1.5], [SHOE.lining, SHOE.s1 - 1.5], [SHOE.body, SHOE.s1 - 1.5]], SHOE.travel * (1 - g));
export const BELL = { rIn: 56, rOut: 59.5, s0: 61, s1: 91.5 };
export function bellSection() {
  return [[56, 61], [59, 61], [59.5, 61.6], [59.5, 89.2], [58.6, 91], [18, 91.5], [16, 94], [16, 97], [7, 97], [7, 85], [16, 85], [18, 88], [56, 88]];
}
export const bellProfile = () => [[61, 56], [61, 59], [61.6, 59.5, 1], [89.2, 59.5, 1], [91, 58.6, 1], [91.5, 18], [94, 16, 1], [97, 16], [97, 0]];
export const shaftSection = () => [[0, -40], [7, -40], [7, 97], [0, 97]];
export const bellNutSection = () => [[0, 97], [11, 97], [11, 102.6], [10.2, 103.2], [0, 103.2]];

// ---------------------------------------------------------------- belt
// Trapezoid, 18.5 mm across the top, cogs on the inside. Pitch line 2 mm under the back.
export const BELT_X = { top: 9.25, bottom: 7.25, back: 2, valley: -3.5, cog: -6, pitch: 8.6 };
// The belt's section in a plane across it, pitch radius rp, centred at s = sb ([r, s]).
export const beltSection = (rp, sb) => [[rp + BELT_X.back, sb - BELT_X.top], [rp + BELT_X.back, sb + BELT_X.top], [rp + BELT_X.cog, sb + BELT_X.bottom], [rp + BELT_X.cog, sb - BELT_X.bottom]];
// Where the belt runs, for variator position x: both radii, the run angle, the centre plane.
export function beltState(x) {
  const p = pulleys(x);
  const phi = Math.asin((p.r2 - p.r1) / C);
  return { ...p, phi, sb: (p.front + p.rear) / 4 };
}
// The belt's path in the x-z plane at radial offset off from the pitch line, as a closed list of points
// (front arc, lower run, rear arc, upper run; counter-clockwise with x to the right and z up).
export function beltPath(r1, r2, off = 0, step = 2.5) {
  return beltSamples(r1, r2, off, step).map((q) => q.p);
}
// The same loop sampled every `step` mm of pitch line, with the outward normal n and the pitch distance s
// from the top of the front arc.
export function beltSamples(r1, r2, off = 0, step = 2.5) {
  const phi = Math.asin((r2 - r1) / C);
  const a1 = Math.PI / 2 + phi;
  const out = [];
  let s = 0;
  const arc = (cx, r, from, to) => {
    const n = Math.max(2, Math.ceil((Math.abs(to - from) * r) / step));
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n;
      out.push({ p: [cx + (r + off) * Math.cos(a), (r + off) * Math.sin(a)], n: [Math.cos(a), Math.sin(a)], s });
      s += (Math.abs(to - from) * r) / n;
    }
  };
  const run = (from, to, nrm) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let i = 0; i < n; i++) {
      const f = i / n;
      out.push({ p: [from[0] + (to[0] - from[0]) * f + nrm[0] * off, from[1] + (to[1] - from[1]) * f + nrm[1] * off], n: nrm, s });
      s += len / n;
    }
  };
  const lowN = [-Math.sin(phi), -Math.cos(phi)];
  const upN = [-Math.sin(phi), Math.cos(phi)];
  arc(0, r1, a1, 2 * Math.PI - a1);
  run([r1 * lowN[0], r1 * lowN[1]], [C + r2 * lowN[0], r2 * lowN[1]], lowN);
  arc(C, r2, -a1, a1);
  run([C + r2 * upN[0], r2 * upN[1]], [r1 * upN[0], r1 * upN[1]], upN);
  out.total = s;
  return out;
}
const BANDS = [0, 0.2, 0.42, 0.62];
const bandOfScore = (score) => {
  let t = 0;
  while (t < BANDS.length && score >= BANDS[t]) t++;
  return t;
};
// Belt surfaces for variator position x, as path strings: the cogged inside where it faces the camera (the
// lower run), the back by tone, and the near side face with its cog teeth. `at` projects a world point;
// V and L are the view and light directions; phase (mm) moves the cogs along the belt.
// Is a point of the belt's path (x-z) inside one of the cut quarters (front pulley within 57 mm of its axis,
// rear within 70 mm)?
export function inCut([px, pz]) {
  const test = (cx, R) => {
    const dx = px - cx;
    if (Math.hypot(dx, pz) > R) return false;
    const a = (Math.atan2(pz, dx) / DEG + 360) % 360;
    return a >= CUT.from && a <= CUT.to;
  };
  return test(0, 57) || test(C, 70);
}
export function beltShapes(x, at, V, L, phase = 0, inside = null) {
  const { r1, r2, sb } = beltState(x);
  const pitch = BELT_X.pitch;
  const step = 1.2;
  const pitchLine = beltSamples(r1, r2, 0, step);
  const P3 = (q, off, y) => at([q.p[0] + q.n[0] * off, sb + y, q.p[1] + q.n[1] * off]);
  const wAt = (off) => BELT_X.top - ((BELT_X.back - off) * (BELT_X.top - BELT_X.bottom)) / (BELT_X.back - BELT_X.cog);
  const inCog = (q) => ((((q.s - phase) % pitch) + pitch) % pitch) < pitch * 0.52;
  const n = pitchLine.length;
  // which samples this layer draws: all (inside null), those in a cut quarter (true), or the rest (false)
  const take = pitchLine.map((q) => inside === null || inCut(q.p) === inside);
  const backs = [[], [], [], [], []];
  const insides = [[], [], [], [], []];
  const cogs = [];
  const str = (list) => "M" + list.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join("L") + "Z";
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!take[i] || !take[j]) continue;
    const a = pitchLine[i];
    const b = pitchLine[j];
    const facing = a.n[0] * V[0] + a.n[1] * V[2];
    const light = a.n[0] * L[0] + a.n[1] * L[2];
    if (facing > 1e-6) backs[bandOfScore(light)].push(str([P3(a, BELT_X.back, -BELT_X.top), P3(b, BELT_X.back, -BELT_X.top), P3(b, BELT_X.back, BELT_X.top), P3(a, BELT_X.back, BELT_X.top)]));
    else if (-facing > 1e-6) {
      const w = wAt(BELT_X.valley);
      insides[bandOfScore(-light)].push(str([P3(a, BELT_X.valley, -w), P3(b, BELT_X.valley, -w), P3(b, BELT_X.valley, w), P3(a, BELT_X.valley, w)]));
      if (inCog(a) && inCog(b)) cogs.push(str([P3(a, BELT_X.cog, -BELT_X.bottom), P3(b, BELT_X.cog, -BELT_X.bottom), P3(b, BELT_X.cog, BELT_X.bottom), P3(a, BELT_X.cog, BELT_X.bottom)]));
    }
  }
  // near side face, one band per run of drawn samples (the whole loop when nothing is left out)
  const sides = [];
  const outers = [];
  const inners = [];
  const edgeOut = (q) => P3(q, BELT_X.back, BELT_X.top);
  const edgeIn = (q) => {
    const off = inCog(q) ? BELT_X.cog : BELT_X.valley;
    return P3(q, off, wAt(off));
  };
  const line = (list) => "M" + list.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join("L");
  if (take.every(Boolean)) {
    const o = pitchLine.map(edgeOut);
    const ii = pitchLine.map(edgeIn);
    sides.push(str(o) + str(ii.slice().reverse()));
    outers.push(str(o));
    inners.push(str(ii));
  } else {
    let start = take.findIndex((v) => !v);
    for (let k = 1; k <= n; k++) {
      const i = (start + k) % n;
      if (!take[i] || take[(i - 1 + n) % n]) continue;
      const run = [];
      for (let m = 0; m < n && take[(i + m) % n]; m++) run.push(pitchLine[(i + m) % n]);
      if (run.length < 2) continue;
      const o = run.map(edgeOut);
      const ii = run.map(edgeIn);
      const iiF = run.map(edgeIn);
      sides.push(str([...o, ...ii.reverse()]));
      outers.push(line([iiF[0], ...o, iiF[iiF.length - 1]]));
      inners.push(line(iiF));
    }
  }
  return {
    back: backs.map((list) => list.join("")),
    inside: insides.map((list) => list.join("")),
    cogs: cogs.join(""),
    side: sides.join(""),
    outer: outers.join(""),
    inner: inners.join(""),
  };
}

// Where the belt crosses the cut planes, for variator position x: pitch radius and centre s in the front
// pulley's top (90°) and front (180°) faces and the rear pulley's top face, plus the four corners of the
// upper run's end where it enters the rear pulley's cut quarter (radius R about the rear axis).
export function beltCuts(x, R = 69) {
  const { r1, r2, phi, sb } = beltState(x);
  const drive90 = phi > 0 ? r1 / Math.cos(phi) : r1;
  const driven90 = phi < 0 ? r2 / Math.cos(phi) : r2;
  // upper run: from the rear tangent point toward the front one; find where it is R from the rear axis
  const n = [-Math.sin(phi), Math.cos(phi)];
  const d = [-Math.cos(phi), -Math.sin(phi)];
  const p0 = [C + r2 * n[0], r2 * n[1]];
  // |p0 + t d - (C, 0)| = R, t > 0
  const q = [p0[0] - C, p0[1]];
  const b = q[0] * d[0] + q[1] * d[1];
  const c = q[0] * q[0] + q[1] * q[1] - R * R;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  const m = [p0[0] + d[0] * t, p0[1] + d[1] * t];
  const corner = (off, w) => [m[0] + n[0] * off, sb + w, m[1] + n[1] * off];
  const rim = [corner(BELT_X.back, -BELT_X.top), corner(BELT_X.back, BELT_X.top), corner(BELT_X.cog, BELT_X.bottom), corner(BELT_X.cog, -BELT_X.bottom)];
  return { sb, drive90, drive180: r1, driven90, rim };
}

// The rear spring as three path sets: the coils behind the sleeve, in front of it, and inside the cut quarter.
export function springPaths(d, at, V) {
  const s0 = springSeat(d) + SPRING.wire;
  const s1 = SPRING.top - SPRING.wire;
  const n = Math.round(SPRING.coils * 48);
  const groups = { back: [], front: [], win: [] };
  let run = [];
  let state = null;
  const path = (pts) => "M" + pts.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join("L");
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const a = 200 + f * SPRING.coils * 360;
    const p = at(pt(FR, s0 + (s1 - s0) * f, SPRING.r, a));
    const aa = ((a % 360) + 360) % 360;
    const rad = [Math.cos(aa * DEG), 0, Math.sin(aa * DEG)];
    const near = rad[0] * V[0] + rad[2] * V[2] > 0;
    const st = aa >= CUT.from && aa <= CUT.to ? "win" : near ? "front" : "back";
    if (st !== state && run.length) {
      run.push(p);
      groups[state].push(path(run));
      run = [];
    }
    state = st;
    run.push(p);
  }
  if (run.length > 1) groups[state].push(path(run));
  return { back: groups.back.join(""), front: groups.front.join(""), win: groups.win.join("") };
}
// Tread grooves on the visible half of the tyre's crown, turned by phase (degrees).
export function treadPath(phase, at, V) {
  return treadOf(FW, WHEEL.R + 0.3, phase, at, V);
}
// Zigzag tread grooves round a tyre of radius R in frame F, turned by phase (degrees).
export function treadOf(F, R, phase, at, V, { count = 60, half = 18 } = {}) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * 360;
    const rad = [Math.cos(a * DEG), 0, Math.sin(a * DEG)];
    if (rad[0] * V[0] + rad[2] * V[2] < 0.12) continue;
    const q = [pt(F, -half, R, a), pt(F, -half / 3, R, a + 3), pt(F, half / 3, R, a), pt(F, half, R, a + 3)].map(at);
    out.push("M" + q.map(([u, v]) => `${u.toFixed(1)} ${v.toFixed(1)}`).join("L"));
  }
  return out.join("");
}
// The front wheel of the whole scooter (exterior.mjs): 80/90-14 on a 1,256 mm wheelbase.
export const FF = { o: [AXLE.x - 1256, -115, -14], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
export const FRONT_WHEEL = { rim: 177.8, R: 250, width: 80 };

// ---------------------------------------------------------------- case and wheel
// The CVT case: a tray whose outline is the hull of three circles (round the front pulley, the clutch and
// the rear axle), floor at s = -60, joint face (where the cover bolts on) at s = +15.
export const CASE = { floor: -60, joint: 15, wall: 4.5, circles: [[0, 0, 76], [C, 0, 84], [AXLE.x, AXLE.z, 54]] };
export function hullOfCircles(circles, grow = 0, n = 180) {
  const pts = [];
  for (const [cx, cz, r] of circles) for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    pts.push([cx + (r + grow) * Math.cos(a), cz + (r + grow) * Math.sin(a)]);
  }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
export const caseOuter = () => hullOfCircles(CASE.circles, 0, 120);
export const caseInner = () => hullOfCircles(CASE.circles, -CASE.wall, 120);
// Tyre 90/90-14: 355.6 mm rim, 81 mm section height, 90 mm wide.
export const WHEEL = { rim: 177.8, R: 258.8, width: 90 };

export { R1_MAX };
