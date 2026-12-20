// Shared geometry for the MCB: build.mjs draws the static parts with it, live.js redraws the moving parts
// with the same functions every frame. World units are half millimetres: x is depth (0 = DIN-rail face,
// 136 = front of the neck), y is the module width (0 = outside of the back half-shell, 17.5 = where the
// removed half met it), z is height (0 = bottom, 180 = top). Every internal part is a profile in the
// x-z plane extruded along y.
import { cameraOf, iso, pathOf } from "./kit/iso-kit.mjs";

export const DEG = Math.PI / 180;
export const fix = (v) => +v.toFixed(2);

export const BODY = { back: 0, shoulder: 88, front: 136, top: 180, neckLow: 45, neckHigh: 135, width: 35, mid: 17.5, wall: 2.2 };
export const TOGGLE = { pivot: [112, 90], on: 24, off: -26, crank: [-9.5, 3] };
export const ARM = { pivot: [76, 100], tip: [50, 109.2], rear: [84, 96.5], open: 17 };
export const TRIP = { pivot: [92, 86], gain: 5, release: 11 };
export const BIMETAL = { x: 78, base: 42, tip: 74, thick: 3.6, travel: 6.6 };
export const COIL = { x: 50, z0: 123, z1: 150, r: 7.2, stroke: 8 };
export const FIXED = [50, 112.4];
// Where each moving part sits across the module width (y), far side first; parts that cross in x-z
// sit side by side in y, the way the real mechanism is stacked.
export const LAYER = { link: [8, 14], latch: [14, 20], trip: [20, 27], arm: [12, 23], braid: [14, 21], bimetal: [11, 24], toggle: [9.5, 25.5], striker: [15.5, 19.5] };

const ORDER_LIGHT = (P) => {
  const { sinA, cosA } = cameraOf(P);
  return [-sinA, cosA, 1.2];
};

// Concave-safe extrusion of an x-z polygon along y from s0 to s1: facing side quads with a shade by how
// they face the light, the top face at s1, and an outline (top edges plus the silhouette runs at s0).
export function slab(P, poly, s0, s1) {
  const n = poly.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % n];
    area += ax * bz - bx * az;
  }
  const ring = area < 0 ? [...poly].reverse() : poly;
  const { sinA, cosA, sinE, cosE } = cameraOf(P);
  const V = [cosA * cosE, sinA * cosE, sinE];
  const L = ORDER_LIGHT(P);
  const lLen = Math.hypot(...L);
  const lo = ring.map(([x, z]) => iso([x, s0, z], P));
  const hi = ring.map(([x, z]) => iso([x, s1, z], P));
  const faces = [];
  const facing = [];
  for (let i = 0; i < n; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % n];
    const len = Math.hypot(x1 - x0, z1 - z0) || 1;
    const normal = [(z1 - z0) / len, 0, -(x1 - x0) / len];
    const f = normal[0] * V[0] + normal[2] * V[2] > 1e-6;
    facing.push(f);
    if (!f) continue;
    const light = (normal[0] * L[0] + normal[2] * L[2]) / lLen;
    const shade = light < -0.2 ? 0 : light < 0.15 ? 1 : light < 0.5 ? 2 : 3;
    const depth = ((x0 + x1) / 2) * V[0] + ((z0 + z1) / 2) * V[2];
    faces.push({ d: pathOf([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]], true), shade, depth });
  }
  faces.sort((a, b) => a.depth - b.depth);
  // Outline: top edges of the sides turned away, bottom edges of the sides turned toward the viewer, and
  // the verticals where one becomes the other. Crease: top edges of the sides turned toward the viewer.
  const outline = [];
  const crease = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (facing[i]) {
      outline.push(pathOf([lo[i], lo[j]]));
      crease.push(pathOf([hi[i], hi[j]]));
    } else outline.push(pathOf([hi[i], hi[j]]));
    if (facing[(i + n - 1) % n] !== facing[i]) outline.push(pathOf([lo[i], hi[i]]));
  }
  return { faces, top: pathOf(hi, true), outline: outline.join(""), crease: crease.join("") };
}

// Drawn with the kit's own classes, so the kit's tones and line weights apply; a material class on the
// group (mat-copper, mat-steel...) re-points the shade variables.
export function slabSvg(P, poly, s0, s1, cls = "", tone = "mid") {
  const g = slab(P, poly, s0, s1);
  const sides = g.faces.map((f) => `<path class="iso-shade" data-shade="${f.shade}" d="${f.d}"/>`).join("");
  return `<g class="iso-solid ${cls}">${sides}<path class="iso-top" d="${g.top}"/><path class="iso-line iso-crease" data-tone="faint" d="${g.crease}"/><path class="iso-line iso-edge" data-tone="${tone}" d="${g.outline}"/></g>`;
}

export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export function rounded(x0, z0, x1, z1, r, steps = 5) {
  const pts = [];
  const corners = [[x1 - r, z0 + r, -90], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180]];
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= steps; i++) {
    const a = (a0 + (90 * i) / steps) * DEG;
    pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  return pts;
}
export const rotateAbout = (pts, [px, pz], deg) => {
  const c = Math.cos(deg * DEG);
  const s = Math.sin(deg * DEG);
  return pts.map(([x, z]) => [px + (x - px) * c - (z - pz) * s, pz + (x - px) * s + (z - pz) * c]);
};
export const shift = (pts, dx, dz) => pts.map(([x, z]) => [x + dx, z + dz]);
export function circlePts(cx, cz, r, n = 18) {
  return Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cz + r * Math.sin((i / n) * 2 * Math.PI)]);
}

// A thick polyline as one outline polygon (for strips, braids and the bent bimetal).
export function band(points, width) {
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    left.push([points[i][0] + (nx * width) / 2, points[i][1] + (nz * width) / 2]);
    right.push([points[i][0] - (nx * width) / 2, points[i][1] - (nz * width) / 2]);
  }
  return [...left, ...right.reverse()];
}

// Kinematics. engage: 1 = toggle up and contacts closed, 0 = tripped and open.
export const toggleAngle = (engage) => TOGGLE.off + (TOGGLE.on - TOGGLE.off) * engage;
export const armAngle = (engage) => ARM.open * (1 - engage);
// The bimetal tip touches the trip bar's pad once it has bent past the gap, then turns the bar
// counter-clockwise; once the latch lets go the bar snaps to its released angle.
export const tipX = (bend) => BIMETAL.x + BIMETAL.thick / 2 + BIMETAL.travel * bend;
export const PAD_X = BIMETAL.x + BIMETAL.thick / 2 + BIMETAL.travel * 0.85;
export function tripAngle(bend, released) {
  if (released) return TRIP.release;
  return Math.min(TRIP.release, Math.max(0, tipX(bend) - PAD_X) * TRIP.gain);
}

export const togglePoly = (engage) => {
  const a = toggleAngle(engage);
  const [px, pz] = TOGGLE.pivot;
  // A paddle: hub round at the pivot, a lever that widens to a grip, and a crank lug for the link.
  const handle = [[px - 2, pz - 5.4], [px + 30, pz - 6.2], [px + 36.6, pz - 5.4], [px + 38.2, pz - 3.2], [px + 38.2, pz + 3.2], [px + 36.6, pz + 5.4], [px + 30, pz + 6.2], [px - 2, pz + 5.4]];
  const lug = band([[px, pz], [px + TOGGLE.crank[0], pz + TOGGLE.crank[1]]], 4.4);
  const turn = (pts) => rotateAbout(pts, [px, pz], a);
  const half = (x) => 6.2 - (0.8 * (x - 30)) / 6.6;
  const grip = [0, 1, 2, 3].map((i) => {
    const x = 31 + i * 1.8;
    return turn([[px + x, pz - half(x)], [px + x, pz + half(x)]]);
  });
  return { hub: turn(circlePts(px, pz, 6.6, 20)), handle: turn(handle), lug: turn(lug), grip, crank: turn([[px + TOGGLE.crank[0], pz + TOGGLE.crank[1]]])[0] };
};
export function armPoly(engage) {
  const a = armAngle(engage);
  const body = band([ARM.rear, ARM.pivot, [ARM.tip[0] - 1.2, ARM.tip[1] - 0.6]], 4.2);
  const pad = rect(ARM.tip[0] - 4, ARM.tip[1] + 1.4, ARM.tip[0] + 4, ARM.tip[1] + 2.9);
  const turn = (pts) => rotateAbout(pts, ARM.pivot, a);
  return { body: turn(body), hub: turn(circlePts(ARM.pivot[0], ARM.pivot[1], 3.6, 16)), pad: turn(pad), rear: turn([ARM.rear])[0], tip: turn([[ARM.tip[0], ARM.tip[1] + 2.9]])[0] };
}
export function tripPoly(bend, released) {
  const a = tripAngle(bend, released);
  const [px, pz] = TRIP.pivot;
  const padPts = rect(PAD_X, 64, PAD_X + 4, 76);
  const bar = band([[PAD_X + 2, 75], [px, pz], [98.5, 96.5]], 3.2);
  const turn = (pts) => rotateAbout(pts, [px, pz], a);
  return { pad: turn(padPts), bar: turn(bar), hub: turn(circlePts(px, pz, 3.2, 14)), hook: turn([[98.5, 96.5]])[0] };
}
export function latchPoly(released) {
  const pivot = [103, 101];
  const pawl = [[99, 97.2], [104.4, 98.4], [106, 104], [102, 104.6]];
  return rotateAbout(pawl, pivot, released ? 22 : 0);
}
export const linkPoly = (engage) => band([togglePoly(engage).crank, armPoly(engage).rear], 2.6);

// The main spring: a tension spring from the arm's rear pin up to a post in the far shell. The link holds
// the rear down while the latch holds; once it lets go the spring pulls the rear up and the contacts open.
export const SPRING = { post: [81, 121.5], postR: 1.6, r: 1.9, turns: 11, y: 17.5 };
export function springPaths(P, engage) {
  const a = armPoly(engage).rear;
  const b = [SPRING.post[0], SPRING.post[1] - SPRING.postR];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const d = [dx / len, dz / len];
  const e2 = [d[1], -d[0]];
  const { sinA, cosA, sinE, cosE } = cameraOf(P);
  const V = [cosA * cosE, sinA * cosE, sinE];
  const at = (f, u, v) => [a[0] + dx * f + e2[0] * v, SPRING.y + u, a[1] + dz * f + e2[1] * v];
  const c0 = 0.16;
  const c1 = 0.86;
  const count = Math.round(SPRING.turns * 16);
  const back = [];
  const front = [];
  let run = [];
  let near = null;
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const angle = share * SPRING.turns * Math.PI * 2;
    const u = SPRING.r * Math.cos(angle);
    const v = SPRING.r * Math.sin(angle);
    const flat = iso(at(c0 + (c1 - c0) * share, u, v), P);
    const normal = [e2[0] * Math.sin(angle), Math.cos(angle), e2[1] * Math.sin(angle)];
    const facing = normal[0] * V[0] + normal[1] * V[1] + normal[2] * V[2] > 0;
    if (near === null) near = facing;
    if (facing !== near) {
      run.push(flat);
      (near ? front : back).push(pathOf(run));
      run = [flat];
      near = facing;
      continue;
    }
    run.push(flat);
  }
  if (run.length > 1) (near ? front : back).push(pathOf(run));
  // Hooks: straight legs from the coil ends to the pin and the post.
  const legs = pathOf([iso(at(0, 0, 0), P), iso(at(c0, SPRING.r, 0), P)]) + pathOf([iso(at(c1, SPRING.r, 0), P), iso(at(1, 0, 0), P)]);
  return { back: back.join(""), front: front.join("") + legs, pin: iso([a[0], SPRING.y, a[1]], P) };
}
// The bimetal as two layers: the brass-like high-expansion layer behind (-x), the invar-like one in front.
export function bimetalPolys(bend) {
  const line = bimetalLine(bend, 12);
  const half = BIMETAL.thick / 4;
  const offset = (d) => line.map(([x, z]) => [x + d, z]);
  return { back: band(offset(BIMETAL.thick / 2 - half * 3), half * 2), front: band(offset(BIMETAL.thick / 2 - half), half * 2) };
}
export function braidLine(bend, engage, steps = 14) {
  const a = armPoly(engage).rear;
  const t = bimetalLine(bend).at(-1);
  const b = [t[0] + BIMETAL.thick / 2, t[1] + 1.5];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps;
    const c1 = [a[0] - 2, a[1] - 12];
    const c2 = [b[0] - 9, b[1] + 10];
    const m = (u, v0, v1, v2, v3) => v0 * (1 - u) ** 3 + 3 * v1 * u * (1 - u) ** 2 + 3 * v2 * u * u * (1 - u) + v3 * u ** 3;
    return [m(f, a[0], c1[0], c2[0], b[0]), m(f, a[1], c1[1], c2[1], b[1])];
  });
}

// The bimetal bends toward the trip bar (+x) as it heats: a cantilever with uniform thermal curvature,
// so the deflection grows with the square of the height above its clamp.
export function bimetalLine(bend, steps = 10) {
  const L = BIMETAL.tip - BIMETAL.base;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps;
    return [BIMETAL.x + BIMETAL.travel * bend * f * f, BIMETAL.base + L * f];
  });
}

// The plane y = s maps x-z points to the screen by an affine matrix (for flat details drawn in a plane).
export function planeY(P, s) {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  const [ox, oy] = P.origin;
  return [sinA * k, cosA * sinE * k, 0, -cosE * k, ox - s * cosA * k, oy + s * sinA * sinE * k];
}
export function planeX(P, x) {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  const [ox, oy] = P.origin;
  return [-cosA * k, sinA * sinE * k, 0, -cosE * k, ox + x * sinA * k, oy + x * cosA * sinE * k];
}
export const matrixAttr = (m) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;

// The current path, wire to wire, drawn as flowing charge (x, z at mid-width): line wire, terminal, strip,
// coil, fixed contact, moving contact, arm, braid, bimetal, clamp, load terminal, load wire.
export function currentPath(bend) {
  const line = bimetalLine(bend, 6);
  return [[70, 252], [70, 166], [60, 156], [COIL.x + 4, 151], [COIL.x, COIL.z1 - 2], [COIL.x, COIL.z0], [COIL.x + 4, 117], [FIXED[0], FIXED[1]], [ARM.tip[0] + 3, ARM.tip[1] + 0.4], [ARM.pivot[0], ARM.pivot[1]], ...braidLine(bend, 1, 8).slice(1), ...line.slice().reverse().slice(1).map(([x, z]) => [x + BIMETAL.thick / 2 + 0.15, z]), [79, 37], [72, 30], [70, 20], [70, -70]];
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
