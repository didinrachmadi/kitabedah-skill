import { cameraOf, iso, pathOf } from "./kit/iso-kit.mjs";

export const DEG = Math.PI / 180;

export const POT = { bottom: 51.5, flat: 68.5, corner: 11, wall: 79.5, rim: 141 };
export const PIVOT = [36, 17];
export const LEVER = { pin: -36, cam: 48, tip: 60, engaged: -3.18, released: 6.38 };
export const MAGNET = { travel: 6 };

export function planeMatrix(P, which, h = 0) {
  const { sinA, cosA, sinE, cosE, k } = cameraOf(P);
  const [ox, oy] = P.origin;
  if (which === "x") return [-cosA * k, sinA * sinE * k, 0, -cosE * k, ox, oy];
  if (which === "y") return [sinA * k, cosA * sinE * k, 0, -cosE * k, ox, oy];
  return [sinA * k, cosA * sinE * k, -cosA * k, sinA * sinE * k, ox, oy - h * cosE * k];
}

export const matrixAttr = (m) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;

export const fix = (v) => +v.toFixed(2);

export function potRadiusAt(z) {
  const { bottom, flat, corner, wall } = POT;
  const centre = bottom + corner;
  if (z >= centre) return wall;
  const dz = centre - Math.max(bottom, z);
  return flat + Math.sqrt(Math.max(0, corner * corner - dz * dz));
}

export function contentsPath(top) {
  const { bottom, flat } = POT;
  const z1 = Math.max(bottom + 0.05, top);
  const points = [[0, bottom], [flat, bottom]];
  for (let i = 1; i <= 10; i++) {
    const z = bottom + (Math.min(z1, bottom + POT.corner) - bottom) * (i / 10);
    points.push([potRadiusAt(z), z]);
  }
  if (z1 > bottom + POT.corner) points.push([POT.wall, z1]);
  points.push([0, z1]);
  return "M" + points.map(([u, v]) => `${fix(u)} ${fix(v)}`).join("L") + "Z";
}

export function sectorPath(r, from = 90, to = 360) {
  const a = from * DEG;
  const b = to * DEG;
  const large = to - from > 180 ? 1 : 0;
  return `M0 0L${fix(r * Math.cos(a))} ${fix(r * Math.sin(a))}A${r} ${r} 0 ${large} 1 ${fix(r * Math.cos(b))} ${fix(r * Math.sin(b))}Z`;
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

export function helix(P, r, z0, z1, turns, phase = 0, per = 28) {
  const { sinA, cosA } = cameraOf(P);
  const A = Math.atan2(sinA, cosA);
  const runs = { back: [], side: [], wedge: [] };
  let kind = null;
  let run = [];
  const count = Math.max(2, Math.round(turns * per));
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const t = phase + f * turns * Math.PI * 2;
    const z = z0 + (z1 - z0) * f;
    const point = iso([r * Math.cos(t), r * Math.sin(t), z], P);
    const deg = ((t / DEG) % 360 + 360) % 360;
    const facing = Math.cos(t - A) > 0;
    const next = facing ? (deg <= 90 ? "wedge" : "side") : "back";
    if (next !== kind) {
      if (run.length > 1) runs[kind].push(run);
      run = run.length ? [run[run.length - 1]] : [];
      kind = next;
    }
    run.push(point);
  }
  if (run.length > 1) runs[kind].push(run);
  const d = (list) => list.map((pts) => pathOf(pts)).join("");
  return { back: d(runs.back), side: d(runs.side), wedge: d(runs.wedge) };
}

export function leverAngle(engage) {
  return LEVER.released + (LEVER.engaged - LEVER.released) * engage;
}

export function leverPoint(u, engage) {
  const a = leverAngle(engage) * DEG;
  return [PIVOT[0] + u * Math.cos(a), PIVOT[1] + u * Math.sin(a)];
}

export function rodLift(engage) {
  return (leverPoint(LEVER.pin, engage)[1] - leverPoint(LEVER.pin, 1)[1]);
}

export function buttonLift(engage) {
  return leverPoint(LEVER.tip, engage)[1] - leverPoint(LEVER.tip, 1)[1];
}

export function leafPath(closed) {
  const tipZ = 11.45 + (1 - closed) * 1.9;
  return `M60 11.9C70 11.9 77.5 ${fix((11.9 + tipZ) / 2)} 84.4 ${fix(tipZ)}`;
}
