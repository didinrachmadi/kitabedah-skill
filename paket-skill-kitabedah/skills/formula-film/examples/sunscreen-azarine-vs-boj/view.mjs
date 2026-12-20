// The camera, shared by build.mjs and film/timeline.mjs: both tubes on the counter, seen nearly level.
import * as k from "./kit/iso-kit.mjs";
import { CRIMP, sec } from "./parts.mjs";
import { TUBES } from "./model.mjs";

export const W = 540;
export const H = 960;
export const AZ = 82;
export const EL = 10;
const fitPts = [];
for (const S of Object.values(TUBES)) {
  for (const z of [-S.cap.h, 0, S.body / 2, S.body]) {
    const { a, b } = z < 0 ? { a: S.cap.rx, b: S.cap.ry } : sec(S, z);
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      fitPts.push([S.cx + a * Math.cos(t), b * Math.sin(t), S.zb + z]);
    }
  }
  fitPts.push([S.cx, 0, S.zb + S.body + CRIMP]);
}
const P0 = k.fitProjection(fitPts, W, 460, { pad: 40, azimuth: AZ, elevation: EL });
// the subject sits in the film's band (256..716 CSS px of the 960-tall page)
export const P = { ...P0, origin: [P0.origin[0], P0.origin[1] + 256] };

export function boxOf(points, aspect = 540 / 460, pad = 0.12) {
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
// The points that bound one tube (cap foot to crimp top), or a band of its gel between z0 and z1.
export function tubePts(name, z0 = null, z1 = null) {
  const S = TUBES[name];
  if (!S) throw new Error(`tubePts: no product "${name}" in TUBES (model.mjs has: ${Object.keys(TUBES).join(", ")})`);
  const lo = z0 ?? -S.cap.h;
  const hi = z1 ?? S.body + CRIMP;
  const pts = [];
  for (const z of [lo, (lo + hi) / 2, hi]) {
    const { a, b } = z < 0 ? { a: S.cap.rx, b: S.cap.ry } : sec(S, Math.min(z, S.body));
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      pts.push([S.cx + a * Math.cos(t), b * Math.sin(t), S.zb + z]);
    }
  }
  return pts;
}
