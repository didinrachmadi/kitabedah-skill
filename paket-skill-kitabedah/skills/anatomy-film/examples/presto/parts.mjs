// Shared geometry for the presto figure: the build draws it once, the page reuses the moving parts.
// World units are millimetres, z up, the pot's axis at the origin. An 8 L, 24 cm aluminium presto on a
// one-burner gas stove, with a 100° wedge cut out of the side facing the camera.
import { cameraOf, iso, pathOf } from "./kit/iso-kit.mjs";

export const DEG = Math.PI / 180;

// The removed wedge, centred on the camera's azimuth so both cut faces sit 40° to the screen.
export const CUT = { from: -22, to: 78 };

export const POT = { rIn: 120, rOut: 123, floor: 6, rim: 180, flange: 130, flangeZ: 176, corner: 8, innerCorner: 6 };
// Lid: a spun dome (outer z = 205 - 13.8 (r/128)^2), a skirt with six bayonet lugs that hook under the
// pot's flange teeth, a channel for the rubber ring and an inner lip that centres it in the pot.
export const LID = { top: 205, dome: 13.8, domeR: 128, thick: 2.5, skirtIn: 132, skirtOut: 134.5, skirtZ: 172, lugIn: 125.5, lugTop: 175.4, ceiling: 187.5, lipIn: 115.5, lipOut: 118, lipZ: 181 };
export const lidZ = (r) => LID.top - LID.dome * (r / LID.domeR) ** 2;
export const lidInZ = (r) => lidZ(r) - LID.thick;
export const LUGS = Array.from({ length: 6 }, (_, i) => 80 + i * 60); // centre angles, ±20°

// Vent pipe on the axis and the weight that sits on its tip. The weight's conical seat touches the tip's
// edge (r 3.0 at z 228): 72 g on a 3.0 mm bore holds 1.0 bar.
export const PIPE = { bore: 1.5, r: 4.5, tipR: 3.0, bottom: 193, tip: 228, nut: 7.5, washer: 8.5 };
export const WEIGHT = { z0: 222.25, r: 12.5, h: 19, knob: 4.5, hole: 5.2, seat: 0.8 };

// Spring safety valve on the left cut face (φ 78°); the lock pin beside the long handle's root (φ -50°).
export const SAFETY = { phi: 78, r: 62, bore: 1.75, body: 7.5, cap: 6, plunger: 3.2, travel: 1.8 };
export const LOCK = { phi: -50, r: 103, pin: 2.4, cap: 3.6, travel: 5.5 };

export const RACK = { r: 112, top: 50, thick: 2.5, legR: 95, legs: [150, 270, 30] };
export const WATER = { top: 33 };

// Handles: the long one (lid grip over the pot grip) points right, the helper loop left.
export const HANDLE = { long: -50, helper: 130 };

// The bandeng lies on a banana leaf on the rack, behind the axis, head to the left. Local coordinates:
// s along the fish (head -95 .. tail +95), w across it (dorsal +). d and e are its world directions.
export const FISH = { c: [44 * Math.cos(208 * DEG), 44 * Math.sin(208 * DEG)], d: [Math.cos(298 * DEG), Math.sin(298 * DEG)], e: [Math.cos(208 * DEG), Math.sin(208 * DEG)], z0: 51.6, z1: 60, z2: 67.5 };
export const fishWorld = (s, w, z) => [FISH.c[0] + s * FISH.d[0] + w * FISH.e[0], FISH.c[1] + s * FISH.d[1] + w * FISH.e[1], z];

export const STOVE = { x0: -150, x1: 150, y0: -140, y1: 140, z0: -90, z1: -30, plate: 3, bowl: 80, head: 40, cap: 34, fingers: 5 };

export const fix = (v) => +v.toFixed(2);
export const poly = (points) => "M" + points.map(([u, v]) => `${fix(u)} ${fix(v)}`).join("L") + "Z";
export const matrixAttr = (m) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;

// A half-plane through the axis at angle θ: u = distance from the axis, v = height.
export function planeAt(P, theta) {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  const A = Math.atan2(sinA, cosA);
  const t = theta * DEG;
  return [Math.sin(A - t) * k, Math.cos(t - A) * sinE * k, 0, -cosE * k, P.origin[0], P.origin[1]];
}
// The horizontal plane at height h in world x, y.
export function topAt(P, h) {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  return [sinA * k, cosA * sinE * k, -cosA * k, sinA * sinE * k, P.origin[0], P.origin[1] - h * cosE * k];
}
// The fish's flank plane at height h, in fish coordinates (s, w).
export function fishAt(P, h) {
  const [a, b, c, d, e, f] = topAt(P, h);
  const [dx, dy] = FISH.d;
  const [ex, ey] = FISH.e;
  const [cx, cy] = FISH.c;
  return [a * dx + c * dy, b * dx + d * dy, a * ex + c * ey, b * ex + d * ey, a * cx + c * cy + e, b * cx + d * cy + f];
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

// The pot's wall in a cut face (u, v), from the axis out: base, rounded corners, wall and flange tooth.
export function potSection() {
  const { rIn, rOut, floor, rim, flange, flangeZ, corner, innerCorner } = POT;
  const arc = (cu, cv, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + ((a1 - a0) * i) / n) * DEG;
    return [cu + r * Math.cos(a), cv + r * Math.sin(a)];
  });
  return [[0, 0], ...arc(rOut - corner, corner, corner, -90, 0), [rOut, flangeZ], [flange - 1, flangeZ], [flange, flangeZ + 1], [flange, rim - 0.8], [flange - 0.8, rim], [rIn, rim], ...arc(rIn - innerCorner, floor + innerCorner, innerCorner, 0, -90), [0, floor]];
}

// Outline of the pot's inside at height z (for water and steam in the cut faces).
export function potInnerAt(z) {
  const { rIn, floor, innerCorner } = POT;
  const centre = floor + innerCorner;
  if (z >= centre) return rIn;
  const dz = centre - Math.max(floor, z);
  return rIn - innerCorner + Math.sqrt(Math.max(0, innerCorner * innerCorner - dz * dz));
}
export function waterSection(top) {
  const pts = [[0, POT.floor]];
  for (let i = 0; i <= 8; i++) {
    const z = POT.floor + (Math.min(top, POT.floor + POT.innerCorner) - POT.floor) * (i / 8);
    pts.push([potInnerAt(z), z]);
  }
  pts.push([POT.rIn, top], [0, top]);
  return pts;
}

// The lid in a cut face.
export function lidSection() {
  const { skirtIn, skirtOut, skirtZ, lugIn, lugTop, ceiling, lipIn, lipOut, lipZ } = LID;
  const out = [[skirtOut, skirtZ], [skirtOut, 186.5], [133.6, 188.6], [132, 189.6], [LID.domeR, lidZ(LID.domeR)]];
  for (let r = LID.domeR - 8; r > 0; r -= 8) out.push([r, lidZ(r)]);
  out.push([0, lidZ(0)], [0, lidInZ(0)]);
  for (let r = 8; r < lipIn; r += 8) out.push([r, lidInZ(r)]);
  out.push([lipIn, lidInZ(lipIn)], [lipIn, lipZ + 0.8], [lipIn + 0.7, lipZ], [lipOut - 0.6, lipZ], [lipOut, lipZ + 0.8], [lipOut, ceiling], [skirtIn, ceiling], [skirtIn, lugTop], [lugIn, lugTop], [lugIn, skirtZ]);
  return out;
}
export const GASKET = [[119.4, 180.4], [130.6, 180.4], [131.4, 181.6], [131.4, 186.6], [130.6, 187.4], [126, 187.4], [125, 186.2], [122.6, 186.2], [121.6, 187.4], [119.4, 187.4], [118.6, 186.4], [118.6, 181.4]];

// Lid exterior profile for the lathe ([s, r, smooth]).
export function lidProfile() {
  const out = [[LID.skirtZ, LID.lugIn], [LID.skirtZ, LID.skirtOut], [186.5, LID.skirtOut], [188.6, 133.6, 1], [189.6, 132, 1], [lidZ(LID.domeR), LID.domeR, 1]];
  for (let r = LID.domeR - 12; r > 4; r -= 12) out.push([lidZ(r), r, 1]);
  out.push([lidZ(0), 0]);
  return out;
}

// The weight in its own cut face (u from its axis, v absolute) at lift dz.
export function weightSection(dz = 0) {
  const { z0, r, h, knob, hole, seat } = WEIGHT;
  const z = z0 + dz;
  return [[0, z + 7.5], [seat, z + 7.5], [hole, z + 4], [hole, z], [r - 1, z], [r, z + 1], [r, z + h - 1.5], [r - 1.5, z + h], [knob, z + h], [knob, z + h + 5], [knob - 1, z + h + 6], [0, z + h + 6]];
}
export function weightProfile(dz = 0) {
  const { z0, r, h, knob, hole } = WEIGHT;
  const z = z0 + dz;
  return [[z, hole], [z, r - 1], [z + 1, r, 1], [z + h - 1.5, r], [z + h, r - 1.5, 1], [z + h, knob], [z + h + 5, knob], [z + h + 6, knob - 1, 1], [z + h + 6, 0]];
}

// Spring safety valve, drawn in its own section (u across its axis, v absolute height).
export function safetyParts(lift = 0) {
  const zl = lidZ(SAFETY.r);
  const zi = lidInZ(SAFETY.r);
  const seat = zl + 1.6;
  const { bore, body, cap, plunger } = SAFETY;
  const housing = [
    // left wall of the housing, from the nut under the lid up through the hex body and cap
    [[-6.6, zi - 4.6], [-bore, zi - 4.6], [-bore, seat], [-plunger - 0.6, seat], [-plunger - 0.6, zl + 5.8], [-cap + 1.2, zl + 5.8], [-cap + 1.2, zl + 7.4], [-cap, zl + 7.4], [-cap, zl + 5.2], [-body, zl + 5.2], [-body, zl], [-6.6, zl], [-6.6, zi]],
    [[6.6, zi - 4.6], [bore, zi - 4.6], [bore, seat], [plunger + 0.6, seat], [plunger + 0.6, zl + 5.8], [cap - 1.2, zl + 5.8], [cap - 1.2, zl + 7.4], [cap, zl + 7.4], [cap, zl + 5.2], [body, zl + 5.2], [body, zl], [6.6, zl], [6.6, zi]],
  ];
  // cap: walls with side ports between zl+9 and zl+11, closed top at zl+16
  const capWalls = [
    [[-cap, zl + 11], [-cap + 1.2, zl + 11], [-cap + 1.2, zl + 14.8], [cap - 1.2, zl + 14.8], [cap - 1.2, zl + 11], [cap, zl + 11], [cap, zl + 15.6], [cap - 0.6, zl + 16.2], [-cap + 0.6, zl + 16.2], [-cap, zl + 15.6]],
    [[-cap, zl + 7.4], [-cap + 1.2, zl + 7.4], [-cap + 1.2, zl + 9], [-cap, zl + 9]],
    [[cap, zl + 7.4], [cap - 1.2, zl + 7.4], [cap - 1.2, zl + 9], [cap, zl + 9]],
  ];
  const p = seat + lift;
  const plungerShape = [[-0.9, p - 1.1], [0.9, p - 1.1], [plunger, p + 1.2], [plunger, p + 3.4], [1.4, p + 3.4], [1.4, p + 4.6], [-1.4, p + 4.6], [-1.4, p + 3.4], [-plunger, p + 3.4], [-plunger, p + 1.2]];
  const springFrom = p + 3.4;
  const springTo = zl + 14.8;
  return { housing, capWalls, plunger: plungerShape, springFrom, springTo, seat, zl, zi };
}

// Lock pin: a float pin in a brass bushing. The first few kPa push it up and it seals the bushing: a red
// "pressure inside" flag. The lid itself is held by its six lugs, which the pressure presses up against the
// pot's flange teeth (1 bar on a 237 mm seal is about 4.4 kN), far more than a hand can twist.
export function lockParts(lift = 0) {
  const zl = lidZ(LOCK.r);
  const zi = lidInZ(LOCK.r);
  return { zl, zi, bushingTop: zl + 3.6, pinBottom: zi - 3.2 + lift, pinTop: zl + 3.9 + lift };
}

// The bandeng's body outline (no fins) and fins, in fish coordinates.
export const FISH_BODY = [
  [-95, 1.2], [-92.5, 6], [-88, 10.6], [-80, 15.6], [-66, 20.6], [-46, 24], [-26, 25.2], [-6, 24.2], [14, 21.2], [34, 16.2], [48, 12], [57, 9.2],
  [63, 9.8], [72, 16], [84, 25.5], [95, 34], [92, 26], [86, 16], [80, 7], [75.5, 0], [80, -7], [86, -16], [92, -26], [95, -34], [84, -25.5], [72, -16], [63, -9.8],
  [57, -8.8], [48, -11], [34, -15.4], [14, -20.4], [-6, -23], [-26, -23.4], [-46, -21.6], [-66, -17.8], [-80, -12.4], [-88, -7.4], [-92.5, -3.4],
];
export const FISH_FINS = {
  dorsal: [[-22, 24.4], [-15, 40.5], [-11.5, 40], [3, 23.6]],
  pectoral: [[-61, -9.4], [-43, -13.6], [-41.5, -16.8], [-46, -17.4], [-60, -13.6]],
  pelvic: [[-13, -22.8], [-2.5, -33.5], [0.5, -32.6], [3, -22.6]],
  anal: [[27, -17.2], [33.5, -26], [36, -25.6], [45, -12.9]],
};

// Skeleton, in fish coordinates. Spine: 44 vertebrae; ribs and spines fan from them; the fine
// intermuscular "Y" bones that make bandeng famous sit in bands above and below the spine.
export function fishSkeleton() {
  const spine = (s) => 2.2 + 0.9 * Math.sin((s + 60) / 38);
  const halfDepth = (s, top) => {
    const list = FISH_BODY.filter(([x]) => x <= 58);
    const side = list.filter(([, w]) => (top ? w > 0 : w < 0)).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < side.length - 1; i++) if (s >= side[i][0] && s <= side[i + 1][0]) return side[i][1] + ((side[i + 1][1] - side[i][1]) * (s - side[i][0])) / (side[i + 1][0] - side[i][0]);
    return top ? 9 : -8.6;
  };
  const vertebrae = [];
  const ribs = [];
  const neural = [];
  const haemal = [];
  const fine = [];
  const count = 44;
  for (let i = 0; i < count; i++) {
    const s = -60 + (i + 0.5) * (118 / count);
    const w = spine(s);
    vertebrae.push([s, w]);
    const top = halfDepth(s + 6, true);
    const bot = halfDepth(s + 6, false);
    neural.push([[s, w + 1.6], [s + 3.2, w + (top - w) * 0.55], [s + 6.4, top - 2.6]]);
    if (s < 2) ribs.push([[s, w - 1.6], [s + 2.4, w - 8], [s + 6.2, (bot + w) / 2 - 3], [s + 9, bot + 3.2]]);
    else haemal.push([[s, w - 1.6], [s + 3.2, w + (bot - w) * 0.55], [s + 6.2, bot + 2.6]]);
  }
  // Intermuscular bones: two rows above the spine (epineurals), one below (epipleurals), each a short
  // shaft that forks into a Y at its tail end.
  const rows = [[0.4, 1], [0.72, 1], [0.48, -1]];
  for (const [f, sign] of rows) {
    for (let s = -52; s <= 52; s += 4.2) {
      const edge = halfDepth(s, sign > 0);
      const w = spine(s) + (edge - spine(s)) * f;
      const len = 7.2 * (1 - Math.abs(s) / 110);
      const a = [s - len * 0.55, w - sign * 1.4];
      const b = [s + len * 0.45, w + sign * 1.1];
      const fork = [[b[0] + 2.2, b[1] + sign * 1.9], [b[0] + 2.6, b[1] - sign * 0.7]];
      fine.push([a, b, ...fork]);
    }
  }
  const skull = [[-62, 15], [-70, 18.6], [-80, 16.4], [-88.5, 10], [-92, 4], [-91.4, -1.6], [-86, -6.2], [-74, -11.8], [-63, -12.4]];
  const gill = [[-63.5, 16.4], [-60.5, 8], [-60, 0], [-61.4, -8], [-64.5, -13.6]];
  const caudal = [];
  for (let i = -6; i <= 6; i++) {
    if (i === 0) continue;
    const tip = i > 0 ? [93 - Math.abs(i) * 1.6, 7 + i * 4.4] : [93 - Math.abs(i) * 1.6, -7 + i * 4.4];
    caudal.push([[60, spine(60) + i * 0.5], [70, spine(60) + i * 1.9], tip]);
  }
  const rays = [];
  for (const [name, list] of Object.entries(FISH_FINS)) {
    const [a, tip, tip2, b] = name === "pectoral" ? [list[0], list[2], list[3], list[4]] : list;
    for (let i = 1; i <= 5; i++) {
      const f = i / 6;
      const base = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const end = [tip[0] + (tip2[0] - tip[0]) * f, tip[1] + (tip2[1] - tip[1]) * f];
      rays.push([base, [base[0] + (end[0] - base[0]) * 0.92, base[1] + (end[1] - base[1]) * 0.92]]);
    }
  }
  return { vertebrae, ribs, neural, haemal, fine, skull, gill, caudal, rays, spineAt: spine };
}

// Weight kinematics: at the set pressure the steam lifts it and it chatters on its seat. venting 0..1.
export function weightLift(venting, clock) {
  if (venting <= 0.001) return 0;
  const chatter = 0.5 + 0.5 * Math.sin(clock * 2 * Math.PI * 7.3) * Math.sin(clock * 2 * Math.PI * 2.1 + 0.7);
  return venting * (0.45 + 1.05 * chatter);
}
