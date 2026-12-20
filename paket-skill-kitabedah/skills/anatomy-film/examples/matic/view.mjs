import * as k from "./kit/iso-kit.mjs";

// Camera: in front of the scooter's left side, looking down at 24°. World x runs to the rear, y out of the
// CVT side (toward the camera), z up; the crankshaft is the origin.
export const W = 800;
export const H = 640;
export const AZ = 110;
export const EL = 24;
const ring = (cx, cz, r, y, n = 36) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), y, r * Math.sin((i / n) * 2 * Math.PI) + cz]);
// The engine's head, the case, the clutch bell and the rear wheel.
export const P = k.fitProjection([...ring(330, -5, 259, -160), ...ring(330, -5, 259, -70), [-200, -120, 40], [-200, -60, -60], ...ring(0, 0, 80, 20), ...ring(255, 0, 62, 113), [140, -60, 175]], W, H, { pad: 24, azimuth: AZ, elevation: EL });

// The whole-scooter shot's camera: three-quarter front left, a little above, drawn 3,600 units to the right.
export const PS = { origin: [P.origin[0] + 3600, P.origin[1]], scale: P.scale, azimuth: 138, elevation: 13 };

export function boxOf(points, aspect, pad = 0.12, proj = P) {
  const flat = points.map((p) => k.iso(p, proj));
  const x0 = Math.min(...flat.map((p) => p[0]));
  const x1 = Math.max(...flat.map((p) => p[0]));
  const y0 = Math.min(...flat.map((p) => p[1]));
  const y1 = Math.max(...flat.map((p) => p[1]));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  let w = (x1 - x0) * (1 + pad * 2);
  let h = (y1 - y0) * (1 + pad * 2);
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  return [cx - w / 2, cy - h / 2, w, h].map((v) => +v.toFixed(2));
}
