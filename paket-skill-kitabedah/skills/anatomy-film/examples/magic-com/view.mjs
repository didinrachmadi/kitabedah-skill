import * as k from "./kit/iso-kit.mjs";

export const W = 600;
export const H = 660;
export const AZ = 28;
export const EL = 30;
const circle = (r, z, n = 32) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI), z]);
export const P = k.fitProjection([...circle(101, 0), ...circle(101, 153), [0, 0, 181], [0, -46, 186]], W, H, { pad: 30, headroom: 44, azimuth: AZ, elevation: EL });

export function boxOf(points, aspect, pad = 0.12) {
  const flat = points.map((p) => k.iso(p, P));
  let x0 = Math.min(...flat.map((p) => p[0]));
  let x1 = Math.max(...flat.map((p) => p[0]));
  let y0 = Math.min(...flat.map((p) => p[1]));
  let y1 = Math.max(...flat.map((p) => p[1]));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  let w = (x1 - x0) * (1 + pad * 2);
  let h = (y1 - y0) * (1 + pad * 2);
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  return [cx - w / 2, cy - h / 2, w, h].map((v) => +v.toFixed(2));
}
