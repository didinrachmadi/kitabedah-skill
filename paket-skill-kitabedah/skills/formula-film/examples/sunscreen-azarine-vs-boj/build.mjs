// Formula Rahasia ep. 1: two real sunscreen tubes on a bathroom counter. Each printed label tears down the
// middle and peels back to show a clear tube, its gel stacked as layers of its ingredients (estimated
// volumes, each drawn as the raw material looks). node build.mjs writes film/film.html when
// film/timeline.json exists, and stills/still.html (the closed tubes) either way.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";
import { filmPage } from "./kit/film-page.mjs";
import { FORMULAS, TUBES } from "./model.mjs";
import { W, H, P } from "./view.mjs";
import { DEG, CRIMP, COUNTER, fillOf, fix, clamp, lerp, pathD as pathOf, rng, sec, surf, normalAt, viewOfP, LIGHT, dot3, silhouette, affine, grow, frontMesh, layerBounds, wave, attachedArt } from "./parts.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const at = (p) => k.iso(p, P);
const V = viewOfP(P);
const HALFV = (() => {
  const h = [LIGHT[0] + V[0], LIGHT[1] + V[1], LIGHT[2] + V[2]];
  const l = Math.hypot(...h);
  return h.map((x) => x / l);
})();

// ------------------------------------------------------------------ the room: tiled wall and stone counter
function room(defs) {
  const out = [];
  const { x0, x1, y0, y1, z, h } = COUNTER;
  // wall tiles on the plane y = y0, from the counter up
  const wallTop = 460;
  const wx0 = -260;
  const wx1 = 260;
  const wall = [[wx0, y0, z], [wx1, y0, z], [wx1, y0, wallTop], [wx0, y0, wallTop]].map(at);
  out.push(`<path class="fr-wall" d="${pathOf(wall, true)}"/>`);
  const grout = [];
  for (let gx = wx0; gx <= wx1; gx += 30) grout.push(pathOf([at([gx, y0, z]), at([gx, y0, wallTop])]));
  for (let gz = z + 30; gz <= wallTop; gz += 30) grout.push(pathOf([at([wx0, y0, gz]), at([wx1, y0, gz])]));
  out.push(`<path class="fr-grout" d="${grout.join("")}"/>`);
  // counter: top, front face, nosing line, a few stone flecks
  const top = [[x0 - 150, y0, z], [x1 + 150, y0, z], [x1 + 150, y1, z], [x0 - 150, y1, z]].map(at);
  out.push(`<path class="fr-counter-top" d="${pathOf(top, true)}"/>`);
  const face = [[x0 - 150, y1, z], [x1 + 150, y1, z], [x1 + 150, y1, z - h], [x0 - 150, y1, z - h]].map(at);
  out.push(`<path class="fr-counter-face" d="${pathOf(face, true)}"/>`);
  out.push(`<path class="fr-edge" d="${pathOf([at([x0 - 150, y1, z]), at([x1 + 150, y1, z])])}"/>`);
  out.push(`<path class="fr-edge" style="opacity:.5" d="${pathOf([at([x0 - 150, y0, z]), at([x1 + 150, y0, z])])}"/>`);
  // the vanity under the counter: painted doors set back under the nosing, down past the frame
  const cy = y1 - 5;
  const zt = z - h;
  const zb = z - 420;
  out.push(`<path class="fr-cabinet" d="${pathOf([[x0 - 150, cy, zt], [x1 + 150, cy, zt], [x1 + 150, cy, zb], [x0 - 150, cy, zb]].map(at), true)}"/>`);
  out.push(`<path class="fr-under" d="${pathOf([[x0 - 150, cy, zt], [x1 + 150, cy, zt], [x1 + 150, cy, zt - 9], [x0 - 150, cy, zt - 9]].map(at), true)}"/>`);
  const seams = [];
  for (const sx of [-75, 0, 75]) seams.push(pathOf([at([sx - 1.2, cy, zt - 4]), at([sx - 1.2, cy, zb])]) + pathOf([at([sx + 1.2, cy, zt - 4]), at([sx + 1.2, cy, zb])]));
  out.push(`<path class="fr-seam" d="${seams.join("")}"/>`);
  for (const sx of [-75, 75]) {
    const a = at([sx - 8, cy + 1.5, zt - 26]);
    const b = at([sx - 8, cy + 1.5, zt - 58]);
    const c = at([sx + 8, cy + 1.5, zt - 26]);
    const d = at([sx + 8, cy + 1.5, zt - 58]);
    out.push(`<path class="fr-handle" d="${pathOf([a, b])}${pathOf([c, d])}"/>`);
  }
  const r = rng(9);
  const flecks = [];
  for (let i = 0; i < 260; i++) {
    const p = at([lerp(x0 - 150, x1 + 150, r()), lerp(y0 + 2, y1 - 2, r()), z]);
    flecks.push(`<ellipse cx="${fix(p[0])}" cy="${fix(p[1])}" rx="${fix(0.5 + r() * 1.2)}" ry="${fix(0.3 + r() * 0.5)}" fill="${["#cfc6bd", "#bdb3a8", "#d9d2ca", "#a99d91"][i % 4]}" opacity="${fix(0.35 + r() * 0.5)}"/>`);
  }
  out.push(`<g>${flecks.join("")}</g>`);
  return out.join("");
}

// ------------------------------------------------------------------ one tube
function ovalRing(cx, rx, ry, z, n = 64) {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [cx + rx * Math.cos(t), ry * Math.sin(t), z];
  });
}
function frontArc(ring, a, b) {
  const n = ring.length;
  const fwd = [];
  const bwd = [];
  for (let i = a; ; i = (i + 1) % n) {
    fwd.push(ring[i]);
    if (i === b) break;
  }
  for (let i = a; ; i = (i - 1 + n) % n) {
    bwd.push(ring[i]);
    if (i === b) break;
  }
  const avg = (l) => l.reduce((m, p) => m + p[1], 0) / l.length;
  return avg(fwd) > avg(bwd) ? fwd : bwd;
}
function cap(S, defs) {
  const { cx, zb, name } = S;
  const C = S.cap;
  const lo = ovalRing(cx, C.rx, C.ry, zb - C.h).map(at);
  const hi = ovalRing(cx, C.rx, C.ry, zb).map(at);
  const iL = lo.reduce((m, p, i) => (p[0] < lo[m][0] ? i : m), 0);
  const iR = lo.reduce((m, p, i) => (p[0] > lo[m][0] ? i : m), 0);
  const xs = lo.map((p) => p[0]);
  defs.push(`<linearGradient id="capG-${name}" gradientUnits="userSpaceOnUse" x1="${fix(Math.min(...xs))}" y1="0" x2="${fix(Math.max(...xs))}" y2="0"><stop offset="0" stop-color="#d7dbdc"/><stop offset=".28" stop-color="#ffffff"/><stop offset=".55" stop-color="#f5f6f6"/><stop offset="1" stop-color="#cdd2d3"/></linearGradient>`);
  const side = `<path d="${pathOf([...frontArc(lo, iR, iL), ...frontArc(hi, iL, iR)], true)}" fill="url(#capG-${name})" class="fr-outline"/>`;
  const shadow = at([cx + 3, -3, zb - C.h]);
  const contact = `<ellipse class="fr-contact" cx="${fix(shadow[0])}" cy="${fix(shadow[1])}" rx="${fix(C.rx * P.scale * 1.25)}" ry="${fix(C.ry * P.scale * 0.32 + 2)}"/>`;
  if (C.kind === "screw") {
    // a round screw cap: fine vertical ribs all round, a plain band at the top where it meets the shoulder
    const ribs = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      const n = [Math.cos(t), Math.sin(t), 0];
      const facing = dot3(n, V);
      if (facing < 0.08) continue;
      const a = at([cx + C.rx * Math.cos(t), C.ry * Math.sin(t), zb - C.h + 1.2]);
      const b = at([cx + C.rx * Math.cos(t), C.ry * Math.sin(t), zb - 3.2]);
      ribs.push(`<path d="${pathOf([a, b])}" style="opacity:${fix(Math.min(1, facing * 1.6))}"/>`);
    }
    const band = ovalRing(cx, C.rx + 0.05, C.ry + 0.05, zb - 2.6).map(at);
    return `${contact}${side}<g class="fr-rib">${ribs.join("")}</g><path class="fr-lid" d="${pathOf(frontArc(band, iR, iL))}"/>`;
  }
  const lid = ovalRing(cx, C.rx + 0.05, C.ry + 0.05, zb - 7).map(at);
  const lidLine = `<path class="fr-lid" d="${pathOf(frontArc(lid, iR, iL))}"/>`;
  const notch = [];
  for (let i = 0; i <= 12; i++) {
    const t = (70 + (i * 40) / 12) * DEG;
    notch.push(at([cx + C.rx * Math.cos(t), C.ry * Math.sin(t) + 0.1, zb - 7 - 2 * Math.sin((i / 12) * Math.PI)]));
  }
  return `${contact}${side}${lidLine}<path class="fr-notch" d="${pathOf(notch)}"/>`;
}

// textures for each raw material, in the gel plane's (x, z), between xlo(z) and xhi(z)
function texture(L, r, xlo, xhi) {
  const out = [];
  const span = (z) => [xlo(z) + 0.5, xhi(z) - 0.5];
  const place = (z0, z1) => {
    const z = lerp(z0 + 0.6, z1 - 0.6, r());
    const [a, b] = span(z);
    return [lerp(a, b, r()), z];
  };
  const { z0, z1 } = L;
  const area = (z1 - z0) * Math.max(1, xhi((z0 + z1) / 2) - xlo((z0 + z1) / 2));
  const across = (z, amp, freq, phase, steps = 40) => {
    const [a, b] = span(z);
    const pts = [];
    for (let s = 0; s <= steps; s++) {
      const x = lerp(a, b, s / steps);
      pts.push([x, z + amp * Math.sin(x * freq + phase)]);
    }
    return pathOf(pts);
  };
  if (L.look === "water") {
    for (let i = 0; i < area / 30; i++) {
      const [x, z] = place(z0, z1);
      const rad = 0.35 + r() ** 2.4 * 1.9;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rad)}" fill="#f4fbfd" fill-opacity=".55" stroke="#8fc3cf" stroke-width=".7" vector-effect="non-scaling-stroke"/><circle cx="${fix(x - rad * 0.35)}" cy="${fix(z + rad * 0.38)}" r="${fix(rad * 0.26)}" fill="#ffffff"/>`);
    }
    for (let i = 0; i < 5; i++) out.push(`<path d="${across(lerp(z0 + 3, z1 - 3, (i + 0.5) / 5), 0.8, 0.33, i * 2.1)}" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`);
  }
  if (L.look === "syrup") {
    for (let i = 0; i < 4; i++) {
      const z = lerp(z0 + 0.9, z1 - 0.9, (i + 0.5) / 4);
      out.push(`<path d="${across(z, 0.7, 0.24, i * 1.4)}" fill="none" stroke="#d9a94f" stroke-opacity=".35" stroke-width="2.2" vector-effect="non-scaling-stroke"/>`);
      out.push(`<path d="${across(z + 0.5, 0.7, 0.24, i * 1.4)}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".9" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "clear") {
    for (let i = 0; i < area / 12; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<path d="M${fix(x)} ${fix(z)}l${fix(1.6 + r() * 2)} ${fix(0.6 + r() * 0.6)}" stroke="#ffffff" stroke-opacity=".85" stroke-width=".9" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`);
    }
    for (let i = 0; i < area / 40; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(0.3 + r() * 0.4)}" fill="none" stroke="#b9bfd2" stroke-width=".6" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "oil") {
    for (let i = 0; i < area / 13; i++) {
      const [x, z] = place(z0, z1);
      const rad = 0.45 + r() ** 1.6 * 1.6;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rad)}" fill="#fbe27c" stroke="#d6b33c" stroke-width=".7" vector-effect="non-scaling-stroke"/><circle cx="${fix(x - rad * 0.3)}" cy="${fix(z + rad * 0.35)}" r="${fix(rad * 0.3)}" fill="#fffbe6"/>`);
    }
  }
  if (L.look === "powder") {
    for (let i = 0; i < area / 3.2; i++) {
      const [x, z] = place(z0, z1);
      const s = 0.35 + r() * 0.75;
      const a = r() * Math.PI;
      const pts = [0, 1, 2, 3, 4].map((q) => {
        const ang = a + (q * 2 * Math.PI) / 5 + r() * 0.4;
        const rr = s * (0.55 + r() * 0.5);
        return [x + rr * Math.cos(ang), z + rr * Math.sin(ang)];
      });
      out.push(`<path d="${pathOf(pts, true)}" fill="${["#fffdf6", "#f7efd7", "#efe4c2"][i % 3]}" stroke="#c9bb93" stroke-width=".45" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "bits") {
    const kinds = ["aloe", "tea", "bead", "needle", "pom", "aloe", "bead", "strand", "tea", "bead"];
    for (let i = 0; i < area / 6; i++) {
      const [x, z] = place(z0, z1);
      const kind = kinds[i % kinds.length];
      const rot = fix(r() * 180);
      if (kind === "aloe") out.push(`<rect x="${fix(x - 0.75)}" y="${fix(z - 0.75)}" width="1.5" height="1.5" rx=".35" fill="#c4e3b8" fill-opacity=".9" stroke="#86b97a" stroke-width=".55" vector-effect="non-scaling-stroke" transform="rotate(${rot} ${fix(x)} ${fix(z)})"/>`);
      if (kind === "tea") out.push(`<path d="M${fix(x - 0.9)} ${fix(z)}Q${fix(x)} ${fix(z + 0.6)} ${fix(x + 0.9)} ${fix(z)}Q${fix(x)} ${fix(z - 0.6)} ${fix(x - 0.9)} ${fix(z)}Z" fill="#7d8a4e" transform="rotate(${rot} ${fix(x)} ${fix(z)})"/>`);
      if (kind === "bead") out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r=".38" fill="#ffffff" stroke="#b9c8b2" stroke-width=".45" vector-effect="non-scaling-stroke"/>`);
      if (kind === "needle") out.push(`<path d="M${fix(x - 0.8)} ${fix(z)}L${fix(x + 0.8)} ${fix(z)}" stroke="#ffffff" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linecap="round" transform="rotate(${rot} ${fix(x)} ${fix(z)})"/>`);
      if (kind === "pom") out.push(`<ellipse cx="${fix(x)}" cy="${fix(z)}" rx=".5" ry=".38" fill="#9c3b3b"/>`);
      if (kind === "strand") out.push(`<path d="M${fix(x - 1.6)} ${fix(z)}q.8 .7 1.6 0t1.6 0" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width=".8" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "specks") {
    const cols = ["#b97a2c", "#ffffff", "#efe2c4", "#f2d660", "#8a5a3c", "#d9e6ea", "#ffffff"];
    for (let i = 0; i < area / 3; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(0.18 + r() * 0.32)}" fill="${cols[i % cols.length]}"/>`);
    }
  }
  if (L.look === "thinoil") {
    // dibutyl adipate: a thin, almost clear oil; fine shimmer lines and a few small drops
    for (let i = 0; i < 6; i++) out.push(`<path d="${across(lerp(z0 + 1, z1 - 1, (i + 0.5) / 6), 0.35, 0.5, i * 1.9)}" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width=".8" vector-effect="non-scaling-stroke"/>`);
    for (let i = 0; i < area / 22; i++) {
      const [x, z] = place(z0, z1);
      const rad = 0.3 + r() ** 2 * 0.9;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rad)}" fill="#fbf7e4" stroke="#d8cb93" stroke-width=".5" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "granules") {
    // Uvinul A Plus: soft rounded granules, faintly pink
    for (let i = 0; i < area / 4.2; i++) {
      const [x, z] = place(z0, z1);
      const rx = 0.45 + r() * 0.5;
      out.push(`<ellipse cx="${fix(x)}" cy="${fix(z)}" rx="${fix(rx)}" ry="${fix(rx * (0.7 + r() * 0.3))}" transform="rotate(${fix(r() * 180)} ${fix(x)} ${fix(z)})" fill="${["#fbf1ec", "#f6e3da", "#fff8f4"][i % 3]}" stroke="#d9b7a8" stroke-width=".45" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "spheres") {
    // polymethylsilsesquioxane: tiny perfect spheres
    for (let i = 0; i < area / 2.6; i++) {
      const [x, z] = place(z0, z1);
      const rad = 0.28 + r() * 0.16;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rad)}" fill="#ffffff" stroke="#c6c9d6" stroke-width=".4" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "crystals") {
    // ethylhexyl triazone: small white angular crystals
    for (let i = 0; i < area / 3.4; i++) {
      const [x, z] = place(z0, z1);
      const s = 0.3 + r() * 0.45;
      const a = r() * Math.PI;
      const pts = [0, 1, 2, 3].map((q) => [x + s * Math.cos(a + (q * Math.PI) / 2) * (q % 2 ? 0.55 : 1), z + s * Math.sin(a + (q * Math.PI) / 2) * (q % 2 ? 0.55 : 1)]);
      out.push(`<path d="${pathOf(pts, true)}" fill="${["#ffffff", "#f7f8fb", "#eef0f6"][i % 3]}" stroke="#b9bccb" stroke-width=".42" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "milk") {
    // Tinosorb M: a milky white dispersion of very fine particles
    for (let i = 0; i < area / 1.4; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(0.12 + r() * 0.12)}" fill="${i % 2 ? "#ffffff" : "#e3e5ea"}"/>`);
    }
    for (let i = 0; i < 3; i++) out.push(`<path d="${across(lerp(z0 + 1, z1 - 1, (i + 0.5) / 3), 0.4, 0.3, i * 2.3)}" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`);
  }
  if (L.look === "needles") {
    // niacinamide: white crystal needles
    for (let i = 0; i < area / 4; i++) {
      const [x, z] = place(z0, z1);
      const a = r() * Math.PI;
      const l = 0.6 + r() * 0.8;
      out.push(`<path d="M${fix(x - l * Math.cos(a))} ${fix(z - l * Math.sin(a))}L${fix(x + l * Math.cos(a))} ${fix(z + l * Math.sin(a))}" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${fix(x - l * Math.cos(a))} ${fix(z - l * Math.sin(a))}L${fix(x + l * Math.cos(a))} ${fix(z + l * Math.sin(a))}" stroke="#c9d3dd" stroke-width=".4" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "silicone") {
    // emollient ester + silicone fluid: clear and slick, long smooth highlights
    for (let i = 0; i < 4; i++) out.push(`<path d="${across(lerp(z0 + 0.8, z1 - 0.8, (i + 0.5) / 4), 0.25, 0.18, i * 1.3)}" fill="none" stroke="#ffffff" stroke-opacity=".95" stroke-width="${i % 2 ? 0.8 : 1.8}" vector-effect="non-scaling-stroke"/>`);
    for (let i = 0; i < area / 30; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(0.25 + r() * 0.35)}" fill="none" stroke="#a9c3cf" stroke-width=".5" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "fine") {
    // iscotrizinol: a fine white powder
    for (let i = 0; i < area / 1.8; i++) {
      const [x, z] = place(z0, z1);
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(0.16 + r() * 0.2)}" fill="${["#ffffff", "#f4f4f7", "#e9eaf0"][i % 3]}" stroke="#c4c6d2" stroke-width=".3" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "cucumber") {
    // cucumber extract: pale green, a few thin slices with their seeds
    for (let i = 0; i < area / 10; i++) {
      const [x, z] = place(z0, z1);
      const rr = 0.55 + r() * 0.35;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rr)}" fill="#e3f2d4" stroke="#8cbf6a" stroke-width=".6" vector-effect="non-scaling-stroke"/><circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rr * 0.45)}" fill="none" stroke="#c2e0a8" stroke-width=".5" vector-effect="non-scaling-stroke"/>`);
    }
  }
  if (L.look === "amber") {
    // octocrylene: a clear, thick, pale amber oil; slow streaks and a few drops
    for (let i = 0; i < 3; i++) out.push(`<path d="${across(lerp(z0 + 0.6, z1 - 0.6, (i + 0.5) / 3), 0.4, 0.21, i * 2.2)}" fill="none" stroke="#e0a64a" stroke-opacity=".45" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`);
    for (let i = 0; i < area / 16; i++) {
      const [x, z] = place(z0, z1);
      const rad = 0.35 + r() * 0.7;
      out.push(`<circle cx="${fix(x)}" cy="${fix(z)}" r="${fix(rad)}" fill="#fbe3b2" stroke="#d39a3c" stroke-width=".55" vector-effect="non-scaling-stroke"/>`);
    }
  }
  return out.join("");
}
const LOOK_FILL = {
  cucumber: ["#f1f8ea", "#e2f0d4"],
  amber: ["#fbefd6", "#f5deb0"],
  thinoil: ["#f8f6ea", "#efead2"],
  granules: ["#fbf3ef", "#f3e4dc"],
  spheres: ["#f6f6f9", "#ebebf1"],
  crystals: ["#f5f6fa", "#e8eaf1"],
  milk: ["#fafafa", "#eeefef"],
  needles: ["#f0f4f7", "#e3eaf0"],
  silicone: ["#eef4f6", "#e1ecf0"],
  fine: ["#f7f7fa", "#ececf2"],
  water: ["#e6f4f7", "#cfe8ee"],
  syrup: ["#f7ecd1", "#efdcae"],
  clear: ["#f1f2f7", "#e3e6ef"],
  oil: ["#fcf3c4", "#f6e49a"],
  powder: ["#faf6ec", "#f2ead6"],
  bits: ["#eef5e7", "#dfedd4"],
  specks: ["#f7f0ea", "#efe4dc"],
};

function tube(name, defs) {
  const S = TUBES[name];
  const { cx, zb } = S;
  const BODY = S.body;
  const FILL = fillOf(S);
  const formula = FORMULAS[name];
  const out = [];
  const ca = sec(S, BODY).a;
  // silhouette of the whole tube (front view): left and right edges up, the crimp across the top
  const edgeL = [];
  const edgeR = [];
  for (let j = 0; j <= 40; j++) {
    const z = (j / 40) * BODY;
    edgeL.push(at(surf(S, silhouette(S, z, V, -1), z)));
    edgeR.push(at(surf(S, silhouette(S, z, V, 1), z)));
  }
  const crimpTop = [at([cx + ca, 0, zb + BODY + CRIMP]), at([cx - ca, 0, zb + BODY + CRIMP])];
  const outline = [...edgeR, ...crimpTop, ...edgeL.slice().reverse()];
  defs.push(`<clipPath id="body-${name}"><path d="${pathOf(outline, true)}"/></clipPath>`);
  out.push(cap(S, defs));
  // wall shadow, soft, falling right of the tube
  out.push(`<path class="fr-wallshadow" d="${pathOf(outline.map(([x, y]) => [x + 22, y - 10]), true)}"/>`);
  // inside, behind the gel: the back wall of the clear tube
  out.push(`<path class="fr-inner" d="${pathOf(outline, true)}"/>`);
  // the gel in the tube's mid plane (y = 0), layer by layer
  const bands = layerBounds(S, formula.layers);
  const M = (() => {
    const o = at([cx, 0, zb]);
    const ex = at([cx + 1, 0, zb]);
    const ez = at([cx, 0, zb + 1]);
    return `matrix(${[ex[0] - o[0], ex[1] - o[1], ez[0] - o[0], ez[1] - o[1], o[0], o[1]].map((v) => v.toFixed(5)).join(" ")})`;
  })();
  const WALL = 0.6;
  const xlo = (z) => -(sec(S, z).a - WALL);
  const xhi = (z) => sec(S, z).a - WALL;
  const gel = [];
  const r = rng(S.texSeed ?? 31);
  bands.forEach((L, idx) => {
    const fill = LOOK_FILL[L.look];
    defs.push(`<linearGradient id="g-${name}-${L.id}" gradientUnits="userSpaceOnUse" x1="0" y1="${fix(L.z1)}" x2="0" y2="${fix(L.z0)}"><stop offset="0" stop-color="${fill[0]}"/><stop offset="1" stop-color="${fill[1]}"/></linearGradient>`);
    const bot = [];
    const topL = [];
    for (let i = 0; i <= 40; i++) {
      const xb = lerp(xlo(L.z0), xhi(L.z0), i / 40);
      const xt = lerp(xlo(L.z1), xhi(L.z1), i / 40);
      bot.push([xb, wave(xb, L.z0, idx)]);
      topL.push([xt, wave(xt, L.z1, idx + 1 === bands.length ? 99 : idx + 1)]);
    }
    const sides = (f) => Array.from({ length: 9 }, (_, i) => {
      const z = lerp(L.z0, L.z1, (i + 1) / 10);
      return [f(z), z];
    });
    const poly = [...bot, ...sides(xhi), ...topL.reverse(), ...sides(xlo).reverse()];
    const id = `band-${name}-${L.id}`;
    defs.push(`<clipPath id="${id}"><path d="${pathOf(poly, true)}"/></clipPath>`);
    gel.push(`<g clip-path="url(#${id})" data-layer="${name}-${L.id}"><path d="${pathOf(poly, true)}" fill="url(#g-${name}-${L.id})"/>${texture(L, r, xlo, xhi)}</g>`);
  });
  // interfaces, the 1 % line, the meniscus
  bands.slice(1).forEach((L, idx) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const x = lerp(xlo(L.z0), xhi(L.z0), i / 40);
      pts.push([x, wave(x, L.z0, idx + 1)]);
    }
    gel.push(L.line ? `<path class="fr-onepct" data-onepct="${name}" d="${pathOf(pts)}"/>` : `<path class="fr-interface" d="${pathOf(pts)}"/>`);
  });
  const men = [];
  for (let i = 0; i <= 40; i++) {
    const x = lerp(xlo(FILL), xhi(FILL), i / 40);
    men.push([x, wave(x, FILL, 99)]);
  }
  gel.push(`<path class="fr-meniscus" d="${pathOf(men)}"/>`);
  const edgeShade = (side) => {
    const pts = [];
    for (let j = 0; j <= 30; j++) {
      const z = (j / 30) * FILL;
      pts.push([side * (sec(S, z).a - WALL), z]);
    }
    return pts;
  };
  defs.push(`<linearGradient id="vol-${name}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d3a40" stop-opacity=".22"/><stop offset=".16" stop-color="#2d3a40" stop-opacity=".06"/><stop offset=".5" stop-color="#2d3a40" stop-opacity="0"/><stop offset=".8" stop-color="#2d3a40" stop-opacity=".05"/><stop offset="1" stop-color="#2d3a40" stop-opacity=".2"/></linearGradient>`);
  gel.push(`<path d="${pathOf([...edgeShade(-1), ...edgeShade(1).reverse()], true)}" fill="url(#vol-${name})"/>`);
  // UV filters light up violet when they are named: a tint over the layer and a bracket on the outer wall
  const uv = [];
  bands.forEach((L, idx) => {
    if (!L.uv) return;
    const sideX = (S.tagSide ?? -1) < 0 ? xlo : xhi;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const x = lerp(xlo(L.z0), xhi(L.z0), i / 40);
      pts.push([x, wave(x, L.z0, idx)]);
    }
    const top = [];
    for (let i = 40; i >= 0; i--) {
      const x = lerp(xlo(L.z1), xhi(L.z1), i / 40);
      top.push([x, wave(x, L.z1, idx + 1 === bands.length ? 99 : idx + 1)]);
    }
    const br = [[sideX(L.z0 + 0.4), L.z0 + 0.4], [sideX(L.z1 - 0.4), L.z1 - 0.4]];
    uv.push(`<g data-uvmark="${name}-${L.id}" data-tube="${name}" opacity="0"><path d="${pathOf([...pts, ...top], true)}" fill="#6a4fd1" fill-opacity=".2"/><path d="${pathOf(br)}" stroke="#6a4fd1" stroke-width="3.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>`);
  });
  gel.push(...uv);
  // a fragile filter (avobenzone) dulls when the film shows it breaking down in sunlight
  bands.forEach((L, idx) => {
    if (!L.fragile) return;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const x = lerp(xlo(L.z0), xhi(L.z0), i / 40);
      pts.push([x, wave(x, L.z0, idx)]);
    }
    for (let i = 40; i >= 0; i--) {
      const x = lerp(xlo(L.z1), xhi(L.z1), i / 40);
      pts.push([x, wave(x, L.z1, idx + 1)]);
    }
    gel.push(`<path data-damage="${name}" d="${pathOf(pts, true)}" fill="#6f5a45" fill-opacity="0"/>`);
  });
  out.push(`<g transform="${M}" data-gel="${name}">${gel.join("")}</g>`);
  // the clear front: a faint skin, frosted edges, two glints
  out.push(`<g clip-path="url(#body-${name})" data-clear="${name}"><path class="fr-skin" d="${pathOf(outline, true)}"/>`);
  for (const [edge, sign] of [[edgeL, 1], [edgeR, -1]]) out.push(`<path class="fr-frost" d="${pathOf(edge)}" style="transform:translateX(${sign * 1.5}px)"/>`);
  const glint = (frac, width, op) => {
    const pts = [];
    for (let j = 3; j <= 37; j++) {
      const z = (j / 40) * BODY;
      pts.push(at(surf(S, lerp(silhouette(S, z, V, -1), silhouette(S, z, V, 1), frac), z)));
    }
    return `<path class="fr-glint" d="${pathOf(pts)}" style="stroke-width:${width}px;opacity:${op}"/>`;
  };
  out.push(glint(0.3, 7, 0.45) + glint(0.36, 1.6, 0.8) + glint(0.86, 3, 0.35) + `</g>`);
  // the crimp: clear plastic with ridges
  const cr = (x, z) => at([cx + x, 0.35, zb + z]);
  out.push(`<path class="fr-crimp" d="${pathOf([cr(-ca, BODY), cr(ca, BODY), cr(ca, BODY + CRIMP), cr(-ca, BODY + CRIMP)], true)}"/>`);
  out.push(`<path class="fr-ridge" d="${Array.from({ length: 24 }, (_, i) => {
    const x = -ca + 1.4 + (i * (2 * ca - 2.8)) / 23;
    return pathOf([cr(x, BODY + 0.8), cr(x, BODY + CRIMP - 0.8)]);
  }).join("")}"/>`);
  // the printed label, mapped triangle by triangle; its art and its paper back are symbols clipped in art space
  const rows = frontMesh(S, V);
  const NS = rows[0].length - 1;
  // two passes (all the art, then all the paper backs), so no triangle's edge lets one show through the other
  const tris = [];
  const backs = [];
  let id = 0;
  const tri = (A, S) => {
    const m = affine(A, S);
    const cid = `t-${name}-${++id}`;
    defs.push(`<clipPath id="${cid}"><path d="${pathOf(grow(S, 0.9), true)}"/></clipPath>`);
    const mm = m.map((v) => v.toFixed(4)).join(" ");
    tris.push(`<g clip-path="url(#${cid})"><use href="#art-${name}" transform="matrix(${mm})"/></g>`);
    backs.push(`<g clip-path="url(#${cid})"><use href="#back-${name}" transform="matrix(${mm})"/></g>`);
  };
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < NS; i++) {
      const q = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      tri([q[0].art, q[1].art, q[2].art], [at(q[0].w), at(q[1].w), at(q[2].w)]);
      tri([q[0].art, q[2].art, q[3].art], [at(q[0].w), at(q[2].w), at(q[3].w)]);
    }
  }
  // the crimp's printed front: flat, art y 0..7
  const cA = (x, y) => [x, y];
  const cS = (x, y) => cr(-ca + (x / 55) * 2 * ca, BODY + CRIMP - y);
  tri([cA(0, 7), cA(55, 7), cA(55, 0)], [cS(0, 7), cS(55, 7), cS(55, 0)]);
  tri([cA(0, 7), cA(55, 0), cA(0, 0)], [cS(0, 7), cS(55, 0), cS(0, 0)]);
  out.push(`<g data-label="${name}">${tris.join("")}</g><g data-back="${name}">${backs.join("")}</g>`);
  // shading over the front: per cell, blurred together
  const shades = [];
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < NS; i++) {
      const q = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      const n = normalAt(S, (q[0].th + q[2].th) / 2, (q[0].z + q[2].z) / 2);
      const lam = Math.max(0, dot3(n, LIGHT));
      const shade = 0.34 * (1 - lam) ** 1.5;
      const spec = Math.max(0, dot3(n, HALFV)) ** 30;
      const poly = pathOf(grow(q.map((v) => at(v.w)), 0.3), true);
      if (shade > 0.01) shades.push(`<path d="${poly}" fill="#1f3537" fill-opacity="${shade.toFixed(3)}"/>`);
      if (spec > 0.02) shades.push(`<path d="${poly}" fill="#ffffff" fill-opacity="${(0.5 * spec).toFixed(3)}"/>`);
    }
  }
  out.push(`<g clip-path="url(#body-${name})" data-shade="${name}"><g filter="url(#fr-soft)">${shades.join("")}</g></g>`);
  out.push(`<path class="fr-outline" style="fill:none" d="${pathOf(outline, true)}"/>`);
  const frag = bands.find((L) => L.fragile);
  if (frag) {
    const zt = (frag.z0 + frag.z1) / 2;
    const rays = [-5, 0, 5].map((dz, i) => {
      const pts = [];
      const x0 = -(S.tagSide ?? -1) * 95;
      const x1 = -(S.tagSide ?? -1) * xhi(zt) * 0.2;
      for (let k = 0; k <= 60; k++) {
        const u = k / 60;
        const x = lerp(x0, x1, u);
        const z = lerp(zt + 42 + dz * 2, zt + dz * 0.25, u) + 1.1 * Math.sin(u * 26 + i);
        pts.push([x, z]);
      }
      return `<path data-ray d="${pathOf(pts)}"/>`;
    });
    out.push(`<g data-rays="${name}" opacity="0" transform="${M}" class="fr-rays">${rays.join("")}</g>`);
  }
  out.push(`<path class="fr-edge" style="opacity:.45" d="${pathOf([cr(-ca, BODY), cr(ca, BODY)])}"/>`);
  return { svg: `<g data-tube="${name}">${out.join("")}</g>`, bands, M };
}

function artSymbols(name, defs) {
  const png = join(HERE, "film", `art-${name}.png`);
  if (!existsSync(png)) console.warn(`no film/art-${name}.png yet: the ${name} label is blank (run node art.mjs ${name})`);
  const href = existsSync(png) ? `data:image/png;base64,${readFileSync(png).toString("base64")}` : "";
  defs.push(`<clipPath id="att-${name}"><path data-att="${name}" d="${attachedArt(0)}"/></clipPath>`);
  defs.push(`<clipPath id="flap-${name}"><path data-rip-flapclip="${name}" d=""/></clipPath>`);
  defs.push(`<image id="img-${name}" href="${href}" x="0" y="0" width="55" height="100" preserveAspectRatio="none"/>`);
  // the printed art where it is still stuck, with the white core of its torn edge and the shadow of the lifted
  // lip on it; the strip's shadow on the gel falls in the gap, outside the clip
  defs.push(`<symbol id="art-${name}" viewBox="0 0 55 100" width="55" height="100" overflow="visible"><g clip-path="url(#att-${name})"><use href="#img-${name}"/><path data-rip-fiber="${name}" d="" fill="none" stroke="#ffffff" stroke-width=".7" stroke-linejoin="round"/><path data-rip-out2="${name}" d="" fill="#3b2c22" fill-opacity=".1"/><path data-rip-out="${name}" d="" fill="#3b2c22" fill-opacity=".2"/></g><path data-rip-gap="${name}" d="" fill="#26343a" fill-opacity=".16"/></symbol>`);
  // the label's paper back, seen where a flap has folded over: off-white, a crease along the fold, a shadow under its torn edge
  // the curled strip, paper side up: a bright fold at the hinge, a soft crease, then darker toward the lifted lip
  defs.push(`<symbol id="back-${name}" viewBox="0 0 55 100" width="55" height="100" overflow="visible"><g clip-path="url(#flap-${name})"><rect x="-3" y="-3" width="61" height="118" fill="#f7f4ef"/><path data-rip-mid="${name}" d="" fill="#ebe5dc"/><path data-rip-lip="${name}" d="" fill="#ddd5ca"/><path data-rip-crease="${name}" d="" fill="none" stroke="#e2dbd1" stroke-width=".8" stroke-linecap="round"/><path data-rip-fold="${name}" d="" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/></g><path data-rip-torn="${name}" d="" fill="none" stroke="#5a4c40" stroke-opacity=".45" stroke-width=".3"/></symbol>`);
}

function figure() {
  const defs = [];
  defs.push(`<filter id="fr-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>`);
  defs.push(`<filter id="fr-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>`);
  defs.push(`<filter id="fr-blur3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>`);
  const parts = [room(defs)];
  const info = {};
  for (const name of Object.keys(FORMULAS)) {
    artSymbols(name, defs);
    const t = tube(name, defs);
    parts.push(t.svg);
    info[name] = { bands: t.bands.map((b) => ({ id: b.id, z0: b.z0, z1: b.z1, frac: b.frac, name: b.name, note: b.note, uv: b.uv || "", line: !!b.line })), side: TUBES[name].tagSide ?? -1, seed: TUBES[name].seed ?? 3, shape: { body: TUBES[name].body, a0: TUBES[name].a0, a1: TUBES[name].a1, b0: TUBES[name].b0 } };
  }
  const svg = `<svg class="fr-svg iso-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><defs>${defs.join("")}</defs>${parts.join("")}</svg>`;
  return { svg, info };
}

const { svg, info } = figure();
const DATA = { P, W, H, info, cx: Object.fromEntries(Object.entries(TUBES).map(([n, v]) => [n, v.cx])), zb: Object.fromEntries(Object.entries(TUBES).map(([n, v]) => [n, v.zb])) };
const FIGURE_CSS = readFileSync(join(HERE, "figure.css"), "utf8");
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const script = kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\n" + readFileSync(join(HERE, "live.js"), "utf8");

mkdirSync(join(HERE, "stills"), { recursive: true });
writeFileSync(join(HERE, "stills", "still.html"), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=540"><style>${k.ISO_CSS}${FIGURE_CSS}html,body{margin:0;background:#faf7f4}.frame{width:540px;height:960px;overflow:hidden}</style></head><body class="iso" data-theme="light"><div class="frame">${svg}</div><script>${(kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\nconst STILL = true;\n" + readFileSync(join(HERE, "live.js"), "utf8")).replace(/<\/(script)/gi, "<\\/$1")}</script></body></html>`);
const timelinePath = join(HERE, "film", "timeline.json");
if (existsSync(timelinePath)) {
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  const filmCss = existsSync(join(HERE, "film-figure.css")) ? readFileSync(join(HERE, "film-figure.css"), "utf8") : "";
  // tags carry a note and a kind (uv: violet, line: the 1 % line), so they are written here, not by the kit
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const tagHtml = (timeline.tagList || []).map((t) => `<div class="film-tag" data-tag="${esc(t.name)}"${t.uv ? " data-uv" : ""}${t.line ? " data-line" : ""}>${esc(t.label)}${t.note ? `<small>${esc(t.note)}</small>` : ""}</div>`).join("");
  let html = filmPage({ svg, script, timeline, css: FIGURE_CSS + filmCss, unit: timeline.unit || "", spark: timeline.spark, tags: [], title: "Formula Rahasia" });
  html = html.replace('<div class="film-stamp" data-stamp>', tagHtml + '<div class="film-stamp" data-stamp>');
  html = html.replace('<div class="film-stage iso-stage">', `<div class="fr-note" data-note>${esc(timeline.noteText || "")}</div><div class="film-stage iso-stage">`);
  writeFileSync(join(HERE, "film", "film.html"), html);
  console.log("wrote film/film.html");
}
for (const name of Object.keys(info)) console.log(name, JSON.stringify(info[name].bands.map((b) => [b.id, +b.z0.toFixed(1), +b.z1.toFixed(1)])));
