const NS = "http://www.w3.org/2000/svg";
const svg = document.querySelector(".pr-svg");
const stage = svg.closest(".iso-stage");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const q = (sel) => svg.querySelector(sel);
const qa = (sel) => [...svg.querySelectorAll(sel)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const make = (tag, cls, parent) => {
  const e = document.createElementNS(NS, tag);
  if (cls) e.setAttribute("class", cls);
  parent.appendChild(e);
  return e;
};
const PP = DATA.P;
const scr = (p) => iso(p, PP);
const A = Math.atan2(cameraOf(PP).sinA, cameraOf(PP).cosA);
const pts = (list) => (list.length > 1 ? "M" + list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");
const closed = (list) => pts(list) + "Z";

// The two runs of the truth model: the normal cook, and a blocked vent that the safety valve catches.
const RUN = simulate();
const CLOG = simulate(PRESTO, [{ t: 0, sealed: true, power: PRESTO.burnerW, clog: true }], 600, 0.5, 120.5);

const lidG = q("[data-lid]");
const weightG = q("[data-weight]");
const plunger = q("[data-safety-plunger]");
const springG = q("[data-safety-spring]");
const lockPin = q("[data-lock-pin]");
const clogs = qa("[data-clog]");
const flameBack = q('[data-flames="back"]');
const flameFront = q('[data-flames="front"]');
const steamBack = q('[data-steam="back"]');
const steamFront = q('[data-steam="front"]');
const wispsG = q("[data-wisps]");
const jetsG = q("[data-jets]");

// Flames: one tongue per burner port, front ones drawn over the burner cap.
const PORTS = Array.from({ length: 40 }, (_, i) => (i / 40) * Math.PI * 2);
const flameEls = PORTS.map((a, i) => {
  const front = Math.cos(a - A) > -0.15;
  const g = front ? flameFront : flameBack;
  return { a, i, outer: make("path", "pr-flame", g), core: make("path", "pr-flame-core", g) };
});
function flames(power, clock, potOn = 1) {
  for (const f of flameEls) {
    const size = power <= 0.01 ? 0 : power * (0.86 + 0.14 * Math.sin(clock * 23 + f.i * 1.7) * Math.sin(clock * 7.7 + f.i * 0.6));
    if (size <= 0.01) {
      f.outer.setAttribute("d", "");
      f.core.setAttribute("d", "");
      continue;
    }
    const c = Math.cos(f.a);
    const s = Math.sin(f.a);
    const P3 = (r, z, side = 0) => scr([r * c - side * s, r * s + side * c, z]);
    const reach = 7 + 12 * size;
    const lift = 4 + 13 * size;
    const top = Math.min(-0.8, -18 + lift);
    const spread = potOn && -18 + lift > -0.8 ? (-18 + lift + 0.8) * 1.2 : 0;
    const tip = [43 + reach + spread, top];
    const outer = [P3(42.2, -19.2, -1.9), P3(44 + reach * 0.45, -18 + lift * 0.42, -2.2), P3(tip[0], tip[1], 0), P3(44 + reach * 0.45, -18 + lift * 0.42, 2.2), P3(42.2, -19.2, 1.9)];
    const core = [P3(42.3, -18.8, -0.9), P3(43.2 + reach * 0.22, -18 + lift * 0.26, -1), P3(42.6 + reach * 0.42, -18 + lift * 0.44, 0), P3(43.2 + reach * 0.22, -18 + lift * 0.26, 1), P3(42.3, -18.8, 0.9)];
    f.outer.setAttribute("d", closed(outer));
    f.core.setAttribute("d", closed(core));
  }
}

// Bubbles in both cut faces (plane coordinates: u from the axis, v height) and ripples on the surface.
const bubbleSets = qa("[data-bubbles]").map((g, k) => Array.from({ length: 18 }, (_, i) => {
  const r = rng(40 + i * 7 + k * 300);
  return { e: make("circle", "pr-bubble", g), u: 10 + r() * 100, rate: 0.7 + r() * 0.8, phase: r(), size: 0.8 + r() * 1.3 };
}));
const ripplesG = q("[data-ripples]");
const ripples = Array.from({ length: 12 }, (_, i) => {
  const r = rng(500 + i);
  const rad = 14 + Math.sqrt(r()) * 96;
  const ang = (DATA.CUT.to + 8 + r() * (344 - DATA.CUT.to - 30)) * DEG;
  return { e: make("ellipse", "pr-ripple", ripplesG), x: rad * Math.cos(ang), y: rad * Math.sin(ang), rate: 0.8 + r() * 0.8, phase: r() };
});
function water(boil, clock) {
  for (const set of bubbleSets) {
    const n = Math.round(clamp(boil, 0, 1) * set.length);
    set.forEach((b, i) => {
      if (i >= n) {
        b.e.setAttribute("r", 0);
        return;
      }
      const life = (clock * b.rate + b.phase) % 1;
      const v = POT.floor + 1.5 + (WATER.top - POT.floor - 3) * life;
      const rr = b.size * (0.6 + 0.7 * life);
      b.e.setAttribute("cx", fix(b.u + Math.sin((clock + b.phase * 9) * 3.2) * 1.2));
      b.e.setAttribute("cy", fix(Math.min(v, WATER.top - rr)));
      b.e.setAttribute("r", fix(rr * (1 - smooth(0.9, 1, life))));
    });
  }
  ripples.forEach((r, i) => {
    const on = i < Math.round(clamp(boil, 0, 1) * ripples.length);
    const life = (clock * r.rate + r.phase) % 1;
    r.e.setAttribute("cx", fix(r.x));
    r.e.setAttribute("cy", fix(r.y));
    r.e.setAttribute("rx", on ? fix(0.8 + life * 4.4) : 0);
    r.e.setAttribute("ry", on ? fix(0.8 + life * 4.4) : 0);
    r.e.style.opacity = on ? fix(1 - life) : 0;
  });
}

// Steam in the sealed pot: dots spread through the headspace, as many as the vapour's density allows
// (0.6 kg/m³ at 100 °C, 1.1 at 120 °C). They jitter faster when hotter.
const fishDepth = depthOf([...DATA.fishC, 70], PP);
const STEAM = (() => {
  const r = rng(77);
  const list = [];
  while (list.length < 260) {
    const rad = Math.sqrt(r()) * 116;
    const phi = (DATA.CUT.to + 2 + r() * (356 - DATA.CUT.to - 2 + DATA.CUT.from)) * DEG;
    const z = WATER.top + 3 + r() * (183 - WATER.top - 3);
    const p = [rad * Math.cos(phi), rad * Math.sin(phi), z];
    if (z > RACK.top - 4 && z < RACK.top + 2) continue;
    if (z < 82 && Math.hypot(p[0] - DATA.fishC[0], p[1] - DATA.fishC[1]) < 70) continue;
    list.push({ p, seed: r() * 100, front: depthOf(p, PP) > fishDepth });
  }
  for (const s of list) s.e = make("circle", "pr-steam-dot", s.front ? steamFront : steamBack);
  return list;
})();
function steam(density, clock, speed = 1) {
  const n = Math.round(clamp(density, 0, 1) * STEAM.length);
  STEAM.forEach((s, i) => {
    if (i >= n) {
      s.e.setAttribute("r", 0);
      return;
    }
    const t = clock * speed;
    const j = [Math.sin(t * 3.1 + s.seed) * 2.4, Math.cos(t * 2.7 + s.seed * 1.3) * 2.4, Math.sin(t * 3.7 + s.seed * 0.7) * 2];
    const [x, y] = scr([s.p[0] + j[0], s.p[1] + j[1], s.p[2] + j[2]]);
    s.e.setAttribute("cx", fix(x));
    s.e.setAttribute("cy", fix(y));
    s.e.setAttribute("r", "1.15");
    s.e.style.opacity = "0.55";
  });
}

// Open pot: steam leaving the water surface and curling out over the rim.
const wisps = Array.from({ length: 9 }, (_, i) => ({ e: make("path", "pr-wisp", wispsG), phase: i / 9, phi: (150 + i * 14) * DEG, rad: 30 + (i % 3) * 26 }));
function openSteam(amount, clock) {
  wisps.forEach((w, i) => {
    const life = (clock * 0.38 + w.phase) % 1;
    const strength = amount * smooth(0, 0.15, life) * (1 - smooth(0.55, 1, life));
    if (strength < 0.02) {
      w.e.setAttribute("d", "");
      return;
    }
    const list = [];
    const z0 = 150 + life * 170;
    for (let j = 0; j <= 12; j++) {
      const z = z0 - j * 9;
      if (z < 140) break;
      const sway = Math.sin(z * 0.045 + clock * 1.4 + i) * (3 + (z - 140) * 0.06);
      list.push(scr([w.rad * Math.cos(w.phi) + sway, w.rad * Math.sin(w.phi) - sway * 0.4, z]));
    }
    w.e.setAttribute("d", pts(list));
    w.e.style.opacity = fix(strength * 0.9);
    w.e.style.strokeWidth = `${fix(2 + life * 5)}px`;
  });
}

// Jets: puffs of steam blown out under the weight's skirt and out of the safety valve's side ports. Each
// puff travels out along its jet, grows and fades; a short bright streak marks the nozzle.
const KS = cameraOf(PP).k;
const JETS = [];
for (let i = 0; i < 9; i++) JETS.push({ kind: "weight", a: A + (-112 + i * 28) * DEG, i });
for (let i = 0; i < 5; i++) JETS.push({ kind: "safety", a: DATA.CUT.to * DEG + (90 + (i - 2) * 28) * DEG, i: i + 20 });
for (const j of JETS) {
  j.streak = make("path", "pr-jet-core", jetsG);
  j.puffs = Array.from({ length: 5 }, () => make("circle", "pr-puff", jetsG));
}
function jets(weight, safety, lift, clock) {
  const [sx, sy, sz] = DATA.safety;
  for (const j of JETS) {
    const amount = j.kind === "weight" ? weight : safety;
    const dir = [Math.cos(j.a), Math.sin(j.a)];
    const origin = j.kind === "weight" ? [13 * dir[0], 13 * dir[1], WEIGHT.z0 + lift + 0.4] : [sx + 6.2 * dir[0], sy + 6.2 * dir[1], sz];
    const length = (j.kind === "weight" ? 30 : 36) * (0.85 + 0.15 * Math.sin(clock * 13 + j.i));
    if (amount < 0.02) {
      j.streak.setAttribute("d", "");
      for (const p of j.puffs) p.setAttribute("r", 0);
      continue;
    }
    const point = (f) => {
      const d = length * f * amount;
      const curl = Math.sin(f * 4 + clock * 7 + j.i) * f * 2.2;
      return scr([origin[0] + dir[0] * d - dir[1] * curl, origin[1] + dir[1] * d + dir[0] * curl, origin[2] + d * f * 0.5]);
    };
    j.streak.setAttribute("d", pts([point(0), point(0.12), point(0.26)]));
    j.streak.style.opacity = fix(0.9 * amount);
    j.streak.style.strokeWidth = `${fix(0.8 + 1.4 * amount)}px`;
    j.puffs.forEach((p, n) => {
      const life = (clock * 2.6 + n / j.puffs.length + j.i * 0.37) % 1;
      const [x, y] = point(0.15 + 0.85 * life);
      p.setAttribute("cx", fix(x));
      p.setAttribute("cy", fix(y));
      p.setAttribute("r", fix((1.2 + 5.2 * life) * KS * (0.6 + 0.4 * amount)));
      p.style.opacity = fix(amount * 0.55 * (1 - life) * smooth(0, 0.12, life));
    });
  }
}

// Spring safety valve: plunger lift (mm) and the spring drawn in the cut face.
const springPaths = (() => {
  if (!springG) return null;
  const back = make("path", "iso-line", springG);
  back.setAttribute("data-tone", "lo");
  const wire = make("g", "", springG);
  return { back, wire };
})();
function safetyValve(lift) {
  if (!plunger) return;
  plunger.setAttribute("transform", `translate(0 ${fix(lift)})`);
  const sp = safetyParts(lift);
  const turns = 5;
  const from = sp.springFrom;
  const to = sp.springTo;
  const pitch = (to - from) / turns;
  const cx = SAFETY.r;
  const rr = 2.55;
  const back = [];
  const dots = [];
  for (let i = 0; i < turns; i++) {
    const zL = from + pitch * (i + 0.25);
    const zR = from + pitch * (i + 0.75);
    back.push(`M${fix(cx - rr)} ${fix(zL)}L${fix(cx + rr)} ${fix(zR)}`);
    dots.push([cx - rr, zL], [cx + rr, zR]);
  }
  springPaths.back.setAttribute("d", back.join(""));
  springPaths.wire.innerHTML = dots.map(([u, v]) => `<circle class="pr-wire" cx="${fix(u)}" cy="${fix(v)}" r=".62"/>`).join("");
}

// Lock pin: a float pin that rises 5.5 mm with the first few kPa, showing its red cap.
function lockPinAt(lift) {
  if (!lockPin) return;
  const lp = lockParts(lift);
  const [cx, cy] = [LOCK.r * Math.cos(LOCK.phi * DEG), LOCK.r * Math.sin(LOCK.phi * DEG)];
  const shaft = `<g class="mat-steel">${solidSvg(cylinder(cx, cy, LOCK.pin, lp.bushingTop - 0.6, Math.max(0.1, lp.pinTop - 2.4 - lp.bushingTop + 0.6), PP, 16), { tone: "mid", crease: "none" })}</g>`;
  const cap = `<g class="mat-red">${solidSvg(cylinder(cx, cy, LOCK.cap, lp.pinTop - 2.4, 2.4, PP, 24), { tone: "mid" })}</g>`;
  lockPin.innerHTML = shaft + cap;
}

// "Kita bedah": the wedge in front lifts out toward the camera and fades. open 0 = whole pot, 1 = cut.
const wedge = q("[data-wedge]");
function cutaway(open) {
  if (!wedge) return;
  if (open >= 0.999) {
    wedge.style.display = "none";
    return;
  }
  wedge.style.display = "";
  const f = smooth(0, 1, open);
  wedge.setAttribute("transform", f > 0.001 ? translateAlong(PP, DATA.wedgeMove.map((v) => v * f)) : "");
  wedge.style.opacity = fix(1 - smooth(0.3, 1, open));
}

// Collagen leaving the bones while they soften: specks drift off the spine and ribs into the flesh and fade.
const collagenG = q("[data-collagen]");
const SPECKS = (() => {
  const sk = fishSkeleton();
  const r = rng(91);
  const list = [];
  for (let i = 0; i < 46; i++) {
    const s = -56 + r() * 112;
    const up = r() < 0.5 ? 1 : -1;
    const w = sk.spineAt(s) + up * (1 + r() * 9);
    list.push({ s, w, up, phase: r(), e: make("circle", "pr-speck", collagenG) });
  }
  return list;
})();
const fishMid = (s, w, lift = 0) => scr(fishWorld(s, w, FISH.z0 + 12.5 + lift));
function collagen(amount, clock) {
  for (const p of SPECKS) {
    if (amount < 0.02) {
      p.e.setAttribute("r", 0);
      continue;
    }
    const life = (clock * 0.55 + p.phase) % 1;
    const [x, y] = fishMid(p.s + life * 2.5, p.w + p.up * life * 7, life * 3);
    p.e.setAttribute("cx", fix(x));
    p.e.setAttribute("cy", fix(y));
    p.e.setAttribute("r", fix(0.9 + life * 1.3));
    p.e.style.opacity = fix(amount * smooth(0, 0.2, life) * (1 - smooth(0.6, 1, life)));
  }
}

let focused = "";
function focus(names) {
  if (names === focused) return;
  for (const e of qa("[data-on]")) e.removeAttribute("data-on");
  for (const name of names ? names.split(" ") : []) for (const e of qa(`[data-part="${name}"]`)) e.setAttribute("data-on", "");
  focused = names;
}

// One frame. lid: mm above its seat (0 = on). venting/safety: 0..1. lockLift, safetyLift: mm.
function render(f) {
  const lid = f.lid ?? 0;
  lidG.setAttribute("transform", lid > 0.01 ? translateAlong(PP, [0, 0, lid]) : "");
  const wl = weightLift(f.venting ?? 0, f.clock ?? 0);
  weightG.setAttribute("transform", wl > 0.001 ? translateAlong(PP, [0, 0, wl]) : "");
  safetyValve(f.safetyLift ?? 0);
  lockPinAt(f.lockLift ?? 0);
  for (const c of clogs) c.style.opacity = fix(f.clog ?? 0);
  flames(f.flame ?? 0, f.clock ?? 0, lid < 1 ? 1 : 1);
  water(f.boil ?? 0, f.clock ?? 0);
  steam(lid < 1 ? f.steam ?? 0 : 0, f.clock ?? 0, 0.6 + (f.hot ?? 0));
  openSteam(lid > 1 ? f.openSteam ?? 0 : 0, f.clock ?? 0);
  jets(f.venting ?? 0, f.safety ?? 0, wl, f.clock ?? 0);
  cutaway(f.open ?? 1);
  const softness = clamp(f.soft ?? 0, 0, 1);
  collagen((f.xray ?? 0) * smooth(0.03, 0.25, softness) * (1 - smooth(0.8, 0.98, softness)), f.clock ?? 0);
  svg.style.setProperty("--xray", fix(f.xray ?? 0));
  svg.style.setProperty("--soft", fix(clamp(f.soft ?? 0, 0, 1)));
  focus(f.focus || "");
}

// Vapour density at saturation, kg/m³, mapped to the dot count (1.15 kg/m³ = all dots).
const vapour = (T) => (Psat(T) * 1000 * 0.018) / (8.314 * (T + 273.15));
const comma = (v, digits = 1) => v.toFixed(digits).replace(".", ",");

// Physical state of the pot at sim time s of a run.
function stateOf(run, s, sealedOverride) {
  const st = at(run, s);
  const sealed = sealedOverride ?? st.sealed;
  const venting = sealed ? clamp(st.venting / 300, 0, 1) : 0;
  const boil = sealed ? clamp(st.venting / 250, 0, 1) * 0.8 + smooth(105, 119, st.T) * 0.2 : smooth(92, 100, st.T) * (st.venting > 0 ? 1 : 0.4);
  return { ...st, sealed, venting, boil, steam: sealed ? vapour(st.T) / 1.15 : 0 };
}

function startCard() {
  const readout = document.querySelector("[data-readout]");
  const liveRegion = document.querySelector(".pr-live");
  let s = 560;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let touring = !still.matches;
  let idle = 0;
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    clock += dt;
    if (window.__presto.hold) {
      frame = visible ? requestAnimationFrame(tick) : 0;
      return;
    }
    if (touring) s += dt * (s < 640 ? 6 : s < 900 ? 22 : 60);
    if (s > 1500) s = 560;
    const st = stateOf(RUN, s);
    const lid = st.sealed ? 0 : 120 * (1 - smooth(600, 660, s));
    render({ lid, venting: st.venting, boil: st.boil, steam: st.steam, hot: smooth(100, 120, st.T), openSteam: st.sealed ? 0 : 1, flame: st.power / PRESTO.burnerW, lockLift: smooth(1.5, 6, st.bar * 100) * LOCK.travel, xray: 0.75, soft: clamp(st.soft, 0, 1), clock: still.matches ? 0 : clock, focus: "weight" });
    const text = `${st.T.toFixed(1)} °C · ${st.sealed ? `${comma(st.bar * 1.0197, 1)} kg/cm²` : "terbuka"}`;
    if (readout.textContent !== text) readout.textContent = text;
    stage.setAttribute("aria-valuenow", String(Math.round(s)));
    liveRegion.textContent = st.sealed ? (st.venting > 0 ? "pemberat terangkat, uap dibuang" : "tekanan naik") : "panci terbuka, air mendidih di 100 derajat";
    frame = visible ? requestAnimationFrame(tick) : 0;
  }
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }, { rootMargin: "120px 0px" }).observe(stage);
  const hold = () => {
    touring = false;
    clearTimeout(idle);
    idle = setTimeout(() => (touring = !still.matches), 4000);
  };
  stage.addEventListener("pointerdown", () => {
    hold();
    s = 560;
  });
  stage.addEventListener("keydown", (event) => {
    let handled = true;
    if (event.key === " " || event.key === "Enter" || event.key === "Home") s = 560;
    else if (event.key === "ArrowRight") s = Math.min(1500, s + 30);
    else if (event.key === "ArrowLeft") s = Math.max(0, s - 30);
    else handled = false;
    if (handled) {
      event.preventDefault();
      hold();
    }
  });
  if (still.matches) s = 1200;
  render({ lid: 0, venting: 0.8, boil: 0.8, steam: 0.9, flame: 0.4, lockLift: LOCK.travel, xray: 0.75, soft: 0.2, clock: 0, focus: "weight" });
}


// Film hook (see kit/film-kit.js). The timeline picks the run ("main" or "clog") and its sim time; the
// lid, x-ray, focus and clog come from keys; everything else (temperature, pressure, venting, the safety
// valve, the lock pin, the bones) comes from the model.
const TRACE = [];
for (let s = 0; s <= 7200; s += 20) TRACE.push([s, at(RUN, s).T]);
const lidPoint = (p, lid) => [p[0], p[1], p[2] + lid];
let lastFrame = { lid: 0, lift: 0, safetyLift: 0, lockLift: 0 };
const FIGURE = {
  series: TRACE,
  frame(t, K) {
    const T = TIMELINE;
    const runName = K.pick(T.run, t).name;
    const run = runName === "clog" ? CLOG : RUN;
    const simT = K.interp(T.sim, t, "s");
    const st = stateOf(run, simT);
    const lid = K.interp(T.lid, t, "v");
    const seated = lid < 0.5;
    const sealed = seated && st.sealed;
    const clog = runName === "clog" ? K.interp(T.clog, t, "v") : 0;
    const venting = sealed && runName !== "clog" ? st.venting : 0;
    const safety = sealed && runName === "clog" && st.safety ? clamp(st.venting, 0.35, 1) : 0;
    const safetyLift = safety > 0 ? SAFETY.travel * (0.75 + 0.25 * Math.sin(t * 2 * Math.PI * 9.1)) : 0;
    const bar = sealed ? st.bar : 0;
    const lockLift = sealed ? LOCK.travel * smooth(0.02, 0.06, bar) : 0;
    const soft = K.interp(T.soft, t, "v");
    const flame = K.interp(T.flame, t, "v") * (st.power / PRESTO.burnerW);
    const steamGain = K.interp(T.steamGain, t, "v");
    render({ lid, venting, safety, safetyLift, lockLift, clog, flame, boil: st.boil, steam: sealed ? st.steam * steamGain : 0, hot: smooth(100, 120, st.T), openSteam: !seated ? 1 : 0, open: T.open ? K.interp(T.open, t, "v") : 1, xray: K.interp(T.xray, t, "v"), soft: smooth(0.05, 0.95, soft), clock: t, focus: K.pick(T.focus, t).part });
    lastFrame = { lid, lift: weightLift(venting, t), safetyLift, lockLift };
    const lapse = (T.lapses || []).find((l) => t >= l.from && t < l.until);
    // Pressure in kg/cm², the unit Indonesian listings print (1 bar = 1.02 kg/cm²).
    const kgcm = bar * 1.0197;
    const clock = lapse ? `+${Math.max(0, Math.round((simT - lapse.s0) / 60))} menit` : sealed ? `${comma(kgcm, kgcm < 0.095 ? 2 : 1)} kg/cm²` : "terbuka";
    const alarm = runName === "clog" && !safety ? 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 4) : 0;
    return {
      value: comma(st.T),
      hot: alarm ? 0.55 + 0.45 * alarm : smooth(100.5, 119, st.T),
      clock,
      spark: { s: runName === "clog" ? 7200 : simT, v: st.T, mode: st.T > 121 ? "hot" : st.T > 100.4 ? "warn" : st.T > 99 ? "ok" : "idle" },
      info: { run: runName, simT: +simT.toFixed(1), T: +st.T.toFixed(2), bar: +bar.toFixed(3), venting: +venting.toFixed(2), safety: +safety.toFixed(2), soft: +soft.toFixed(3), lid: +lid.toFixed(1) },
    };
  },
  // Where each name tag points: side -1 puts the tag left of the point ("PEMBERAT →"), 1 right of it.
  anchor(name) {
    const lid = lastFrame.lid;
    const deg = (phi, r, z) => [r * Math.cos(phi * DEG), r * Math.sin(phi * DEG), z];
    const sk = fishSkeleton();
    const bone = (s) => fishWorld(s, sk.spineAt(s), FISH.z0 + 12);
    const table = {
      hard: [bone(-30), -1],
      soft: [bone(-30), -1],
      collagen: [bone(8), -1, -34],
      steam: [[-30, -60, 150], 1],
      gasket: [lidPoint(deg(DATA.CUT.to, 131, 184), lid), -1],
      weight: [lidPoint(deg(DATA.CUT.to + 40, 12.5, WEIGHT.z0 + 10 + lastFrame.lift), lid), -1],
      safety: [lidPoint(deg(SAFETY.phi + 12, SAFETY.r, lidZ(SAFETY.r) + 9), lid), -1],
      lock: [lidPoint(deg(LOCK.phi - 3, LOCK.r + 3, lockParts(lastFrame.lockLift).pinTop - 1), lid), 1, -46],
    };
    const [p, side, dy = 0] = table[name];
    return { at: p, side, dy };
  },
};

// For capture scripts: window.__presto.render(frame) with hold = true freezes the tour.
window.__presto = { render, hold: false };
if (!document.querySelector("[data-film]")) startCard();
