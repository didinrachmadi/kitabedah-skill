// Live code for Formula Rahasia: each frame sets how far each label has ripped. The label art and its paper
// back are symbols clipped in art space, so one path per symbol moves the whole tear across every triangle.
const SVG = document.querySelector(".fr-svg");
const PP = DATA.P;
const NAMES = Object.keys(DATA.info);
const q1 = (sel) => SVG.querySelector(sel);
// "<product>" or "<product>-<layer>": the product is the longest id the name starts with
const BY_LENGTH = NAMES.slice().sort((a, b) => b.length - a.length);
const productOf = (key) => BY_LENGTH.find((n) => key === n || key.startsWith(n + "-")) || null;
// a timeline field that a key leaves out counts as 0 (interp would give NaN)
const num = (K, keys, t, field) => {
  const v = K.interp(keys, t, field);
  return Number.isFinite(v) ? v : 0;
};

// The peeled halves: each strip curls back over its hinge, paper side up, and lifts off toward its torn edge.
// Everything is a path in art space; the art and paper-back symbols carry it onto every triangle of the tube.
const EMPTY_RIP = { flap: "", mid: "", lip: "", fold: "", crease: "", torn: "", out: "", out2: "", gap: "", fiber: "" };
function flapShapes(p, seed) {
  const rows = ripRows(p, seed);
  if (!rows.length) return EMPTY_RIP;
  // a short strip lies flat; a long one rolls up, so the paper seen over the label grows slowly
  const curl = (l) => Math.max(0.35, Math.min(l * 0.94, 3.2 + 0.2 * l));
  const side = (sgn) =>
    rows.map((r) => {
      const hinge = sgn < 0 ? r.hl : r.hr;
      const l = Math.max(0, sgn < 0 ? r.x - r.hl : r.hr - r.x);
      const w = curl(l);
      const jag = clamp(0.45 * Math.sin(r.y * 3.1 + seed) * Math.sign(Math.sin(r.y * 4.3)), -0.4 * w, 0.4 * w);
      return { y: r.y, l, w, hinge, edge: hinge + sgn * (w - jag), sgn };
    });
  const L = side(-1);
  const R = side(1);
  // a band between two fractions of the way from the hinge to the torn edge
  const band = (S, a, b) => {
    const at = (s, f) => [s.hinge + (s.edge - s.hinge) * f, s.y];
    return pathD([...S.map((s) => at(s, a)), ...S.slice().reverse().map((s) => at(s, b))], true);
  };
  const past = (S, base, per) => pathD([...S.map((s) => [s.edge, s.y]), ...S.slice().reverse().map((s) => [s.edge + s.sgn * (base + per * s.w), s.y])], true);
  const line = (S, f, off = 0) => pathD(S.map((s) => [s.hinge + (s.edge - s.hinge) * f + s.sgn * off, s.y]));
  // the shadow the lifted strip throws into the gap, on the gel next to the hinge
  const gap = (S) => pathD([...S.map((s) => [s.hinge, s.y]), ...S.slice().reverse().map((s) => [s.hinge - s.sgn * Math.min(0.5 + 0.12 * s.w, s.l * 0.45), s.y])], true);
  const both = (fn) => fn(L) + fn(R);
  return {
    flap: both((S) => band(S, 0, 1)),
    mid: both((S) => band(S, 0.55, 1)),
    lip: both((S) => band(S, 0.84, 1)),
    fold: both((S) => line(S, 0.06)),
    crease: both((S) => line(S, 0.22)),
    torn: both((S) => line(S, 1)),
    // the lifted lip's shadow on the label beyond it: a dark strip and a wider soft one
    out: both((S) => past(S, 0.6, 0.1)),
    out2: both((S) => past(S, 1.5, 0.22)),
    gap: both(gap),
    fiber: both((S) => pathD(S.map((s) => [s.hinge + s.sgn * 0.05, s.y]))),
  };
}

const state = {};
function setRip(name, p) {
  const s = state[name] || (state[name] = { p: -1 });
  if (Math.abs(s.p - p) < 1e-4) return;
  s.p = p;
  const seed = DATA.info[name].seed ?? 3;
  const att = q1(`[data-att="${name}"]`);
  if (att) att.setAttribute("d", attachedArt(p, seed) || "M0 0Z");
  const { fall } = ripState(p);
  const f = fall >= 1 ? EMPTY_RIP : flapShapes(p, seed);
  const set = (key, d, empty = "") => {
    const el = q1(`[data-rip-${key}="${name}"]`);
    if (el) el.setAttribute("d", d || empty);
  };
  set("flapclip", f.flap, "M0 0Z");
  for (const key of ["mid", "lip", "fold", "crease", "torn", "out", "out2", "gap", "fiber"]) set(key, f[key]);
}

// Tags sit just outside their tube, on its tagSide (model.mjs), at the named layer's middle.
// "<product>-<layer>" points at a layer, "<product>-line" at the 1 % line.
function anchorOf(name) {
  const tube = productOf(name);
  const id = tube ? name.slice(tube.length + 1) : "";
  const info = tube ? DATA.info[tube] : null;
  if (!info) return { at: [0, 0, 0] };
  const bands = info.bands;
  let z;
  if (id === "line") z = (bands.find((x) => x.line) || bands[bands.length - 1]).z0;
  else {
    const b = bands.find((x) => x.id === id);
    if (!b) return { at: [0, 0, 0] };
    z = b.id === "aqua" ? b.z0 + (b.z1 - b.z0) * 0.55 : (b.z0 + b.z1) / 2;
  }
  const S = { ...info.shape, cx: DATA.cx[tube], zb: DATA.zb[tube] };
  const a = sec(S, z).a;
  const tag = typeof TIMELINE !== "undefined" && TIMELINE.tagList ? TIMELINE.tagList.find((x) => x.name === name) : null;
  const side = (tag && tag.side) || info.side;
  return { at: [S.cx + side * (a + 2.5), 0, S.zb + z], side, dx: (tag && tag.dx) || 0, dy: (tag && tag.dy) || 0 };
}

const FIGURE = {
  series: [],
  frame(t, K) {
    const T = typeof TIMELINE !== "undefined" ? TIMELINE : null;
    for (const name of NAMES) setRip(name, T && T.rip ? num(K, T.rip, t, name) : 0);
    // UV marks: a key may name one layer ("azarine-octo"); otherwise the tube's value lights all its filters
    if (T && T.uvmark) {
      for (const g of SVG.querySelectorAll("[data-uvmark]")) {
        const key = g.dataset.uvmark;
        const field = key in T.uvmark[0] ? key : g.dataset.tube || productOf(key);
        g.setAttribute("opacity", num(K, T.uvmark, t, field).toFixed(3));
      }
    }
    if (T && T.rays) {
      for (const g of SVG.querySelectorAll("[data-rays]")) {
        g.setAttribute("opacity", num(K, T.rays, t, g.dataset.rays).toFixed(3));
        for (const p of g.querySelectorAll("[data-ray]")) p.style.strokeDashoffset = (t * 60).toFixed(1);
      }
    }
    if (T && T.damage) for (const p of SVG.querySelectorAll("[data-damage]")) p.setAttribute("fill-opacity", (0.85 * num(K, T.damage, t, p.dataset.damage)).toFixed(3));
    const note = document.querySelector("[data-note]");
    if (note && T && T.note) note.style.opacity = num(K, T.note, t, "v").toFixed(3);
    const read = T && T.readout ? K.pick(T.readout, t) : null;
    return read ? { value: read.value, clock: read.clock } : {};
  },
  anchor(name) {
    return anchorOf(name);
  },
};
window.__fr = { setRip };
if (typeof STILL !== "undefined") {
  const q = new URLSearchParams(location.search);
  for (const name of NAMES) setRip(name, +(q.get(name) || 0));
  if (q.get("box")) SVG.setAttribute("viewBox", q.get("box"));
  if (q.get("uv")) for (const g of SVG.querySelectorAll("[data-uvmark]")) g.setAttribute("opacity", q.get("uv"));
}
