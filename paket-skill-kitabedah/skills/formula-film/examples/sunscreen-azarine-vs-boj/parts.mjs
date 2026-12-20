// Shared geometry for Formula Rahasia: two real sunscreen tubes standing on their caps. The build draws the
// static parts; the page (this file inlined, exports stripped) rebuilds the rip every frame.
// World units are millimetres, z up; x runs across the counter, y toward the camera. A tube's axis is
// vertical at (cx, 0); its section is an oval, round-ish at the shoulder and flat at the crimp.
import { iso } from "./kit/iso-kit.mjs";
import { TUBES } from "./model.mjs";

export const DEG = Math.PI / 180;
export const CRIMP = 7;
export const COUNTER = { x0: -110, x1: 110, y0: -46, y1: 40, z: -24, h: 16 };
// The tubes themselves (shape, cap, place on the counter) are product data: TUBES in model.mjs.
// zb: the shoulder's height in the world (each cap stands on the counter); a tube's own z runs from it.
for (const [name, S] of Object.entries(TUBES)) Object.assign(S, { name, zb: COUNTER.z + S.cap.h });
export const fillOf = (S) => S.body - 7; // gel top; above it is headspace
export const fix = (v) => +v.toFixed(2);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export const pathD = (pts, closed = false) => (pts.length ? "M" + pts.map(([x, y]) => `${fix(x)} ${fix(y)}`).join("L") + (closed ? "Z" : "") : "");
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
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function sec(S, z) {
  const t = clamp(z / S.body, 0, 1);
  const f = t ** 1.25;
  return { a: S.a0 + (S.a1 - S.a0) * t ** 1.5, b: S.b0 * (1 - f) + 0.35 * f };
}
export function surf(S, th, z, lift = 0) {
  const { a, b } = sec(S, z);
  return [S.cx + (a + lift) * Math.cos(th), (b + lift) * Math.sin(th), S.zb + z];
}
export function normalAt(S, th, z) {
  const e = 0.01;
  const p = surf(S, th, z);
  const dth = surf(S, th + e, z).map((v, i) => (v - p[i]) / e);
  const dz = surf(S, th, z + 0.05).map((v, i) => (v - p[i]) / 0.05);
  return norm3(cross3(dth, dz));
}
export function viewOfP(P) {
  const a = P.azimuth * DEG;
  const e = P.elevation * DEG;
  return [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
}
export const LIGHT = norm3([-0.5, 0.78, 0.75]);

// The front half's arc at height z: fraction (0 = left seam, 1 = right seam) <-> angle.
export function arcFns(S, z) {
  const n = 160;
  const th = [];
  const len = [0];
  for (let i = 0; i <= n; i++) th.push(Math.PI - (i / n) * Math.PI);
  for (let i = 1; i <= n; i++) {
    const p = surf(S, th[i - 1], z);
    const q = surf(S, th[i], z);
    len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const total = len[n];
  const thOf = (f) => {
    const target = clamp(f, 0, 1) * total;
    let i = 1;
    while (i < n && len[i] < target) i++;
    return lerp(th[i - 1], th[i], (target - len[i - 1]) / (len[i] - len[i - 1] || 1));
  };
  const fOf = (t) => {
    let i = 1;
    while (i < n && th[i] > t) i++;
    return lerp(len[i - 1], len[i], (th[i - 1] - t) / (th[i - 1] - th[i] || 1)) / total;
  };
  return { thOf, fOf, total };
}
// Where the surface turns away from the camera, on the left (pi/2..pi) and on the right (0..-pi/2... as 0..pi/2 from the right seam).
export function silhouette(S, z, V, side) {
  let lo = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  let hi = side < 0 ? Math.PI : Math.PI / 2;
  if (side < 0) {
    for (let i = 0; i < 36; i++) {
      const m = (lo + hi) / 2;
      if (dot3(normalAt(S, m, z), V) > 0) lo = m;
      else hi = m;
    }
    return lo;
  }
  for (let i = 0; i < 36; i++) {
    const m = (lo + hi) / 2;
    if (dot3(normalAt(S, m, z), V) > 0) hi = m;
    else lo = m;
  }
  return hi;
}
// Affine matrix taking art triangle A onto screen triangle S.
export function affine(A, S) {
  const [a0, a1, a2] = A;
  const [s0, s1, s2] = S;
  const u1 = [a1[0] - a0[0], a1[1] - a0[1]];
  const u2 = [a2[0] - a0[0], a2[1] - a0[1]];
  const v1 = [s1[0] - s0[0], s1[1] - s0[1]];
  const v2 = [s2[0] - s0[0], s2[1] - s0[1]];
  const det = u1[0] * u2[1] - u2[0] * u1[1];
  const inv = [u2[1] / det, -u2[0] / det, -u1[1] / det, u1[0] / det];
  const a = v1[0] * inv[0] + v2[0] * inv[2];
  const c = v1[0] * inv[1] + v2[0] * inv[3];
  const b = v1[1] * inv[0] + v2[1] * inv[2];
  const d = v1[1] * inv[1] + v2[1] * inv[3];
  return [a, b, c, d, s0[0] - a * a0[0] - c * a0[1], s0[1] - b * a0[0] - d * a0[1]];
}
export function grow(pts, by) {
  const c = [pts.reduce((m, p) => m + p[0], 0) / pts.length, pts.reduce((m, p) => m + p[1], 0) / pts.length];
  return pts.map(([x, y]) => {
    const l = Math.hypot(x - c[0], y - c[1]) || 1;
    return [x + ((x - c[0]) / l) * by, y + ((y - c[1]) / l) * by];
  });
}

// The printed front, as a mesh over the visible part of the front half: art space is 55 wide (left seam to
// right seam) by 100 tall (crimp top 0, crimp foot 7, shoulder 100). Returns rows of vertices with art and world points.
export const artY = (S, z) => 7 + 93 * (1 - z / S.body);
export function frontMesh(S, V, NS = 14, NZ = 20) {
  const rows = [];
  for (let j = 0; j <= NZ; j++) {
    const z = (j / NZ) * S.body;
    const { thOf, fOf } = arcFns(S, z);
    const f0 = fOf(silhouette(S, z, V, -1));
    const f1 = fOf(silhouette(S, z, V, 1));
    const row = [];
    for (let i = 0; i <= NS; i++) {
      const f = lerp(f0, f1, i / NS);
      const th = thOf(f);
      row.push({ th, z, f, art: [55 * f, artY(S, z)], w: surf(S, th, z) });
    }
    rows.push(row);
  }
  return rows;
}

// The rip. A tear runs down the front's middle, then both halves peel back from it.
// p in 0..1: 0-0.18 the tear runs top to bottom, 0.18-0.9 the halves peel to the seams, 0.86-1 they fall away.
// The tip runs on past the art's bottom edge (y 100), so the gap is open full width there by the end.
const TEAR = { x: 27.5, run: 0.18 };
export function tearX(y, seed = 3) {
  // a jagged line: a slow wander plus sharp zigzags
  return TEAR.x + 1.4 * Math.sin(y * 0.11 + seed) + 0.8 * Math.sin(y * 0.37 + seed * 2) + 0.55 * Math.sin(y * 1.9 + seed) * Math.sign(Math.sin(y * 2.7 + seed));
}
export function ripState(p) {
  const run = clamp(p / TEAR.run, 0, 1);
  const peel = smoothstep(TEAR.run, 0.9, p);
  const fall = smoothstep(0.86, 1, p);
  return { run, peel, fall, open: 0.35 + peel * 32, tip: run * 116 - 4 };
}
// Rows down the tear, top to tip: x is the tear, hl and hr the hinges where each half is still stuck.
export function ripRows(p, seed = 3) {
  const { run, open, tip } = ripState(p);
  const rows = [];
  if (run <= 0) return rows;
  const N = 70;
  for (let i = 0; i <= N; i++) {
    const y = -2 + (i / N) * 114;
    if (y > tip) break;
    const x = tearX(y, seed);
    // the tear has just reached y: the gap closes to nothing at the tip
    const near = clamp((tip - y) / 6, 0, 1);
    const wl = 0.7 * Math.sin(y * 0.53 + seed) + 0.5 * Math.sin(y * 1.31);
    const wr = 0.7 * Math.sin(y * 0.47 + seed * 3) + 0.5 * Math.sin(y * 1.17 + 1);
    rows.push({ y, x, hl: x - open * near + wl * near, hr: x + open * near + wr * near });
  }
  return rows;
}
// Art-space polygon of the label still stuck on the tube: the art's box with the gap cut down from the top.
export function attachedArt(p, seed = 3) {
  const { run, fall, tip } = ripState(p);
  if (fall >= 1) return "";
  const box = [[57, -2], [57, 114], [-2, 114], [-2, -2]];
  if (run <= 0) return pathD(box, true);
  const rows = ripRows(p, seed);
  return pathD([[-2, -2], ...rows.map((r) => [r.hl, r.y]), [tearX(tip, seed), tip], ...rows.slice().reverse().map((r) => [r.hr, r.y]), ...box], true);
}

// Layers of the gel, bottom up, by estimated volume fraction. Bounds in z come from the tube's oval areas.
export function layerBounds(S, layers) {
  const dz = 0.1;
  const FILL = fillOf(S);
  const vol = [0];
  const zs = [0];
  let acc = 0;
  for (let z = dz; z <= FILL + 1e-9; z += dz) {
    const s0 = sec(S, z - dz);
    const s1 = sec(S, z);
    acc += ((Math.PI * (s0.a * s0.b + s1.a * s1.b)) / 2) * dz;
    vol.push(acc);
    zs.push(z);
  }
  let cum = 0;
  return layers.map((L) => {
    const lo = cum;
    cum += L.frac;
    const find = (f) => {
      const i = vol.findIndex((v) => v >= f * acc - 1e-9);
      return i < 0 ? FILL : zs[i];
    };
    return { ...L, z0: lo === 0 ? 0 : find(lo), z1: cum >= 0.9999 ? FILL : find(cum) };
  });
}
export const wave = (x, z, k) => z + (k === 0 ? 0 : 0.5 * Math.sin(x * 0.42 + k * 1.7) + 0.22 * Math.sin(x * 1.1 + k));

// Screen point helper for the page and the build.
export const scr = (p, P) => iso(p, P);
