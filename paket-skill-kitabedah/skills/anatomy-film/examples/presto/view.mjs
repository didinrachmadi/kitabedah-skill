import * as k from "./kit/iso-kit.mjs";

export const W = 600;
export const H = 640;
export const AZ = 28;
export const EL = 32;
const DEG = Math.PI / 180;
const circle = (r, z, n = 36) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI), z]);
const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
const radial = (r, phi, z) => [r * Math.cos(phi * DEG), r * Math.sin(phi * DEG), z];
// The stove, the pot with its lid and weight, and both handle tips.
export const P = k.fitProjection([...box(-150, -140, -90, 150, 140, -30), ...circle(135, 168), ...circle(135, 0), [0, 0, 250], radial(272, -50, 160), radial(272, -50, 198), radial(196, 130, 172)], W, H, { pad: 22, headroom: 12, azimuth: AZ, elevation: EL });

export function boxOf(points, aspect, pad = 0.12) {
  const flat = points.map((p) => k.iso(p, P));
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
