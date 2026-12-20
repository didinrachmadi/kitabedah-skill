const svg = document.querySelector(".mt-svg");
const stage = svg.closest(".iso-stage");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const q = (sel) => svg.querySelector(sel);
const qa = (sel) => [...svg.querySelectorAll(sel)];
const PP = DATA.P;
const scr = (p) => iso(p, PP);
const pts = (list) => (list.length > 1 ? "M" + list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");
const NS = "http://www.w3.org/2000/svg";
const make = (tag, cls, parent) => {
  const e = document.createElementNS(NS, tag);
  if (cls) e.setAttribute("class", cls);
  parent.appendChild(e);
  return e;
};

// The truth model's run: idle at a red light, full throttle at 1 s, held. Cumulative turns for the spin
// marks come from integrating the run.
const RUN = simulate(BEAT, launch(1), 40);
{
  let crank = 0;
  let wheel = 0;
  let belt = 0;
  let pulley = 0;
  const dt = RUN[1].t - RUN[0].t;
  for (const r of RUN) {
    r.crankTurns = crank;
    r.wheelTurns = wheel;
    r.pulleyTurns = pulley;
    r.beltMm = belt;
    crank += (r.rpm / 60) * dt;
    wheel += (r.wheel / 60) * dt;
    pulley += (r.pulley / 60) * dt;
    belt += (r.rpm / 60) * 2 * Math.PI * r.r1 * dt;
  }
}

const driveMove = q("[data-drive-move]");
const driveCavity = q("[data-drive-cavity]");
const drivenMove = q("[data-driven-move]");
const drivenSleeve = q("[data-driven-sleeve]");
const rollers = qa("[data-roller]").map((e) => ({ e, a: +e.dataset.roller }));
const shoes = qa("[data-shoe]").map((e) => ({ e, a: +e.dataset.shoe }));
const springs = ["back", "front", "win"].map((name) => ({ name, paths: [...q(`[data-spring="${name}"]`).querySelectorAll("path")] }));
const belts = qa("[data-belt-layer]").map((g) => ({
  inCut: g.dataset.beltLayer === "in",
  inside: [...g.querySelectorAll(".mt-belt-in")],
  cogs: g.querySelector(".mt-cog"),
  back: [...g.querySelectorAll(".mt-belt-out")],
  side: g.querySelector("[data-belt-side]"),
  edge: g.querySelector("[data-belt-edge]"),
}));
const tread = q("[data-tread]");
const spokes = q("[data-wheel-spokes]");
const forcesG = q("[data-forces]");
const ghostG = q("[data-ghosts]");
const ghosts = qa("[data-ghost-roller]").map((e) => ({ e, a: +e.dataset.ghostRoller }));
// Film-only parts: the bebek's pedal poses, the struck-out pedal on the matic, the whole-scooter shot's wheels
// (drawn through its own camera DATA.PS), the rings that trace the belt's circles and the side-view card.
const poses = [...document.querySelectorAll("[data-bebek-pose]")];
const inset = document.querySelector("[data-inset]");
const insetChip = document.querySelector("[data-inset-chip]");
const captionEl = document.querySelector("[data-caption]");
const ghostPedalEl = q("[data-ghost-pedal]");
const ringsG = q("[data-rings]");
const ringPaths = ringsG ? [make("path", "mt-ring", ringsG), make("path", "mt-ring", ringsG)] : [];
const card = document.querySelector("[data-squeeze-card]");
const cardEl = (name) => card && card.querySelector(`[data-card-${name}]`);
const scrS = (p) => iso(p, DATA.PS || PP);
const treadExt = q("[data-tread-ext]");
const treadFront = q("[data-tread-front]");
const speedG = q("[data-speed]");
const streakEls = qa("[data-streak]");

// Spin marks: short arcs that turn with the part (slowed, so they read as turning, not as flicker).
function spinSet(group, F, s, radii, phaseShift = 0) {
  return group ? radii.map((r, i) => ({ e: make("path", "mt-spin", group), F, s, r, shift: phaseShift + i * 47 })) : [];
}
const SPIN = {
  drive: spinSet(q('[data-spin="drive"]'), FD, 26.5, [33, 41, 48]),
  bell: spinSet(q('[data-spin="bell"]'), FR, Q_BELL_FACE(), [26, 36, 46]),
  wheel: spinSet(q('[data-spin="wheel"]'), FW, 40, [120, 150]),
  rearExt: spinSet(q('[data-spin="wheel-ext"]'), FW, 40, [120, 150]),
  frontExt: spinSet(q('[data-spin="front"]'), FF, 36, [110, 140]),
};
function Q_BELL_FACE() {
  return BELL.s1 + 0.4;
}
function spinMarks(set, angle, strength, keep, project = scr) {
  for (const m of set) {
    if (strength <= 0.02) {
      m.e.setAttribute("d", "");
      continue;
    }
    const d = [];
    for (let k = 0; k < 3; k++) {
      const a0 = angle + m.shift + k * 120;
      const span = 18 + 40 * strength;
      const list = [];
      for (let j = 0; j <= 12; j++) {
        const a = a0 - (span * j) / 12;
        const aa = ((a % 360) + 360) % 360;
        if (keep && aa > CUT.from && aa < CUT.to) {
          if (list.length > 1) d.push(pts(list));
          list.length = 0;
          continue;
        }
        list.push(project(pt(m.F, m.s, m.r, a)));
      }
      if (list.length > 1) d.push(pts(list));
    }
    m.e.setAttribute("d", d.join(""));
    m.e.style.opacity = (0.25 + 0.6 * strength).toFixed(2);
  }
}

// Outward pull on the rollers inside the cut, as arrows (length ∝ force: 10 mm per 100 N).
const ARROWS = rollers.filter((r) => r.a >= CUT.from && r.a <= CUT.to).map((r) => ({ a: r.a, line: make("path", "mt-force", forcesG), head: make("path", "mt-force-head", forcesG) }));
function forces(show, newton, rc) {
  for (const f of ARROWS) {
    if (show <= 0.01) {
      f.line.setAttribute("d", "");
      f.head.setAttribute("d", "");
      continue;
    }
    const len = (newton / 10) * show;
    const r0 = rc + DRIVE.rollerR + 1.5;
    const tip = scr(pt(FD, DRIVE.rollerS, r0 + len, f.a));
    const base = scr(pt(FD, DRIVE.rollerS, r0, f.a));
    const dir = [tip[0] - base[0], tip[1] - base[1]];
    const n = Math.hypot(dir[0], dir[1]) || 1;
    const u = [dir[0] / n, dir[1] / n];
    const w = [-u[1], u[0]];
    const hs = Math.min(5.5, n * 0.5);
    const back = [tip[0] - u[0] * hs, tip[1] - u[1] * hs];
    f.line.setAttribute("d", pts([base, back]));
    f.head.setAttribute("d", pts([tip, [back[0] + w[0] * hs * 0.6, back[1] + w[1] * hs * 0.6], [back[0] - w[0] * hs * 0.6, back[1] - w[1] * hs * 0.6]]) + "Z");
  }
}

function setBelt(x, phase) {
  for (const layer of belts) {
    const b = beltShapes(x, scr, DATA.V, DATA.L, phase, layer.inCut);
    layer.inside.forEach((e, i) => e.setAttribute("d", b.inside[i] || ""));
    layer.back.forEach((e, i) => e.setAttribute("d", b.back[i] || ""));
    layer.cogs.setAttribute("d", b.cogs);
    layer.side.setAttribute("d", b.side);
    layer.edge.setAttribute("d", b.outer + b.inner);
  }
}

// Draw the figure for one state.
//   x: variator position (0 = 2.52:1, 1 = 0.82:1); gap: clutch shoe gap (1 = clear of the drum, 0 = gripping)
//   crank, pulley, wheel: turns since the start; beltMm: belt travel; rpm, kmh for the spin marks;
//   force: 0..1 shows the roller arrows; focus: a part name to tint
let lastX = -1;
let lastPhase = -1;
function render(f) {
  const p = pulleys(f.x);
  const front = translateAlong(PP, [0, p.front, 0]);
  driveMove.setAttribute("transform", front);
  driveCavity.setAttribute("transform", front);
  const rear = translateAlong(PP, [0, p.rear, 0]);
  drivenMove.setAttribute("transform", rear);
  drivenSleeve.setAttribute("transform", rear);
  const dr = p.roller - BEAT.rollerIn;
  for (const r of rollers) r.e.setAttribute("transform", translateAlong(PP, [Math.cos(r.a * DEG) * dr, 0, Math.sin(r.a * DEG) * dr]));
  for (const g of ghosts) g.e.setAttribute("transform", translateAlong(PP, [Math.cos(g.a * DEG) * dr, 0, Math.sin(g.a * DEG) * dr]));
  ghostG.style.opacity = (f.ghost ?? 0).toFixed(2);
  const out = SHOE.travel * (1 - f.gap);
  for (const s of shoes) s.e.setAttribute("transform", translateAlong(PP, [Math.cos(s.a * DEG) * out, 0, Math.sin(s.a * DEG) * out]));
  const sp = springPaths(p.rear, scr, DATA.V);
  for (const g of springs) g.paths.forEach((e) => e.setAttribute("d", sp[g.name]));
  const phase = ((f.beltMm / 260) % 1000) + 0;
  if (Math.abs(f.x - lastX) > 1e-4 || Math.abs(phase - lastPhase) > 0.05) {
    setBelt(f.x, phase);
    lastX = f.x;
    lastPhase = phase;
  }
  const wheelDeg = -(f.wheel * 360) / 50;
  tread.setAttribute("d", treadPath(wheelDeg, scr, DATA.V));
  const c = scr(pt(FW, 0, 0, 0));
  spokes.setAttribute("transform", "");
  spinMarks(SPIN.drive, -(f.crank * 360) / 200, Math.min(1, f.rpm / 7000), true);
  spinMarks(SPIN.bell, -(f.bellTurns * 360) / 100, f.kmh > 0.3 ? Math.min(1, f.kmh / 60) : 0, true);
  spinMarks(SPIN.wheel, wheelDeg, f.kmh > 0.3 ? Math.min(1, f.kmh / 60) : 0, false);
  forces(f.force ?? 0, f.newton ?? 0, p.roller);
  focus(f.focus || "");
}

// The whole-scooter shot's wheels turn with the road speed (slowed like the cutaway's).
function extWheels(st) {
  const rear = -(st.wheelTurns * 360) / 50;
  const front = rear * (WHEEL.R / FRONT_WHEEL.R);
  const VS = DATA.VS || DATA.V;
  if (treadExt) treadExt.setAttribute("d", treadOf(FW, WHEEL.R + 0.3, rear, scrS, VS));
  if (treadFront) treadFront.setAttribute("d", treadOf(FF, FRONT_WHEEL.R + 0.3, front, scrS, VS, { count: 58, half: 16 }));
  const strength = st.kmh > 0.3 ? Math.min(1, st.kmh / 60) : 0;
  spinMarks(SPIN.rearExt, rear, strength, false, scrS);
  spinMarks(SPIN.frontExt, front, strength, false, scrS);
}
// Yellow rings on the circle the belt rides round each pulley.
function drawRings(v, x) {
  if (v <= 0.01) {
    ringPaths.forEach((e) => e.setAttribute("d", ""));
    return;
  }
  const b = beltState(x);
  const circle = (F, r) => pts(Array.from({ length: 73 }, (_, i) => scr(pt(F, b.sb, r, i * 5))));
  ringPaths[0].setAttribute("d", circle(FD, b.r1));
  ringPaths[1].setAttribute("d", circle(FR, b.r2));
  ringPaths.forEach((e) => (e.style.opacity = v.toFixed(3)));
}
// The side-view card: the fixed half stays, the moving half slides in by up to 24 px (squeeze 0..1) and the
// belt, whose sides match the 14-degree faces, rides up the narrowing groove.
function drawCard(sq) {
  const slope = 0.25;
  const top = 26;
  const hub = 200;
  const xL = 150;
  const off = 24 * sq;
  const g = 30 - off;
  const xR = xL + g;
  const poly = (list) => "M" + list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
  const fixed = poly([[24, top], [xL - (hub - top) * slope, top], [xL, hub], [24, hub]]);
  const move = poly([[xR + (hub - top) * slope, top], [306 - off, top], [306 - off, hub], [xR, hub]]);
  const yb = hub - (34 - g) / (2 * slope);
  const yt = yb - 24;
  const xc = (xL + xR) / 2;
  const set = (name, d) => cardEl(name) && cardEl(name).setAttribute("d", d);
  set("fixed", fixed);
  set("fixed-hatch", fixed);
  set("move", move);
  set("move-hatch", move);
  set("belt", poly([[xc - 17, yb], [xc + 17, yb], [xc + 23, yt], [xc - 23, yt]]));
  const ax = xR + 96;
  set("push", `M${ax.toFixed(1)} 112H${(ax - 46).toFixed(1)}M${(ax - 36).toFixed(1)} 102L${(ax - 47).toFixed(1)} 112L${(ax - 36).toFixed(1)} 122`);
  const ux = xc - 52;
  set("up", `M${ux.toFixed(1)} ${(yb + 6).toFixed(1)}V${(yt - 4).toFixed(1)}M${(ux - 9).toFixed(1)} ${(yt + 7).toFixed(1)}L${ux.toFixed(1)} ${(yt - 5).toFixed(1)}L${(ux + 9).toFixed(1)} ${(yt + 7).toFixed(1)}`);
  const label = cardEl("up-label");
  if (label) {
    label.setAttribute("x", (ux - 84).toFixed(1));
    label.setAttribute("y", (yt - 10).toFixed(1));
    label.style.opacity = sq > 0.05 ? "1" : "0";
  }
  const moveLabel = cardEl("move-label");
  // under the moving half, but never past the card's right edge
  if (moveLabel) moveLabel.setAttribute("x", Math.min((xR + 306 - off) / 2, 228).toFixed(1));
}

let focused = "";
function focus(name) {
  if (name === focused) return;
  focused = name;
  // the whole page: the bebek's pedal lives in the hook's inset
  for (const e of document.querySelectorAll("[data-on]")) e.removeAttribute("data-on");
  if (!name) return;
  for (const part of name.split(" ")) for (const e of document.querySelectorAll(`[data-part="${part}"]`)) e.setAttribute("data-on", "");
}

// Physical state at sim time s.
function stateOf(s) {
  const st = at(RUN, s);
  return { ...st, bellTurns: st.wheelTurns * BEAT.final };
}

const comma = (v, digits = 1) => v.toFixed(digits).replace(".", ",");
const thousands = (v) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function startCard() {
  const readout = document.querySelector("[data-readout]");
  let s = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (!window.__matic.hold && !still.matches) s += dt * (s < 1 ? 1 : 0.5);
    if (s > 18) s = 0;
    const st = stateOf(s);
    render({ ...st, crank: st.crankTurns, wheel: st.wheelTurns, force: 0 });
    const text = `${thousands(st.rpm)} rpm · ${Math.round(st.kmh)} km/h`;
    if (readout && readout.textContent !== text) readout.textContent = text;
    frame = visible ? requestAnimationFrame(tick) : 0;
  }
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }, { rootMargin: "120px 0px" }).observe(stage);
  if (still.matches) s = 6;
  const st = stateOf(s);
  render({ ...st, crank: st.crankTurns, wheel: st.wheelTurns, force: 0 });
}

// Film hook (see kit/film-kit.js). The timeline maps film time to the run's sim time ("sim" keys); the
// focus, force arrows and slow-motion note come from keys; everything else comes from the model.
const clockEl = document.querySelector("[data-clock]");
const TRACE = [];
for (let s = 0; s <= 40; s += 0.05) TRACE.push([s, at(RUN, s).rpm]);
let lastFrame = { x: 0, gap: 1 };
let lastPose = 0;
const FIGURE = {
  series: TRACE,
  frame(t, K) {
    const T = TIMELINE;
    const simT = K.interp(T.sim, t, "s");
    const st = stateOf(simT);
    const force = T.force ? K.interp(T.force, t, "v") : 0;
    const ghost = T.ghost ? K.interp(T.ghost, t, "v") : 0;
    render({ ...st, crank: st.crankTurns, wheel: st.wheelTurns, force, ghost, newton: st.force, focus: K.pick(T.focus, t).part });
    lastFrame = { x: st.x, gap: st.gap, roller: st.roller };
    if (poses.length && T.press) {
      const n = Math.round(K.interp(T.press, t, "v") * (poses.length - 1));
      if (n !== lastPose) {
        poses.forEach((e, i) => (e.style.opacity = i === n ? "1" : "0"));
        lastPose = n;
      }
    }
    if (inset && T.inset) {
      const v = K.interp(T.inset, t, "v");
      inset.style.opacity = v.toFixed(3);
      inset.style.transform = `translateY(${(-(1 - v) * 60).toFixed(1)}px)`;
      if (insetChip) insetChip.style.opacity = v.toFixed(3);
    }
    if (captionEl && T.capTop) captionEl.style.top = `${K.interp(T.capTop, t, "v").toFixed(0)}px`;
    if (ghostPedalEl && T.ghostPedal) ghostPedalEl.style.opacity = K.interp(T.ghostPedal, t, "v").toFixed(3);
    if (ghostPedalEl && T.ghostPulse) ghostPedalEl.style.transform = `scale(${(1 + 0.3 * K.interp(T.ghostPulse, t, "v")).toFixed(3)})`;
    if (ringPaths.length && T.rings) drawRings(K.interp(T.rings, t, "v"), st.x);
    if (card && T.card) {
      const v = K.interp(T.card, t, "v");
      card.style.opacity = v.toFixed(3);
      if (v > 0.01) drawCard(K.interp(T.squeeze, t, "v"));
    }
    const M = T.marks || {};
    const riding = (t >= M.matic - 0.05 && t < M.b2) || (t >= M.makanya - 0.05 && t < M.beda);
    if (riding) extWheels(st);
    // parked in the split screen at both ends, so the last frame matches the first
    else if (t < M.matic - 0.05 || t >= M.beda) extWheels({ wheelTurns: 0, kmh: 0 });
    if (speedG && T.speed) {
      const v = K.interp(T.speed, t, "v");
      speedG.style.opacity = v.toFixed(3);
      // streaks run back past the scooter at a pace that grows with road speed
      if (v > 0.01) streakEls.forEach((e, i) => e.style.strokeDashoffset = (-(t * (60 + st.kmh * 9)) - i * 37).toFixed(1));
    }
    const kmh = Math.round(st.kmh);
    const clockKind = T.clock ? K.pick(T.clock, t).kind : "kmh";
    if (clockEl && clockEl.dataset.kind !== clockKind) clockEl.dataset.kind = clockKind;
    return {
      value: thousands(Math.round(st.rpm / 10) * 10),
      hot: smooth(5000, 7500, st.rpm),
      clock: clockKind === "ratio" ? `${comma(st.ratio, 2)} : 1` : `${kmh} km/h`,
      spark: { s: simT, v: st.rpm, mode: st.rpm > 6000 ? "hot" : st.rpm > 2500 ? "warn" : "ok" },
      info: { simT: +simT.toFixed(2), rpm: Math.round(st.rpm), kmh: +st.kmh.toFixed(1), x: +st.x.toFixed(3), ratio: +st.ratio.toFixed(3), gap: +st.gap.toFixed(2), force: Math.round(st.force) },
    };
  },
  // Where each name tag points: side -1 puts the tag left of the point ("ROLLER →"), 1 right of it.
  anchor(name) {
    const p = pulleys(lastFrame.x);
    const sb = beltState(lastFrame.x).sb;
    const table = {
      ringFrontSmall: [pt(FD, sb, p.r1, 35), 1, -10],
      ringFrontBig: [pt(FD, sb, p.r1, 35), 1, -10],
      ringRearBig: [pt(FR, sb, p.r2, 145), -1, 10],
      ringRearSmall: [pt(FR, sb, p.r2, 145), -1, 10],
      roller: [pt(FD, DRIVE.rollerS, p.roller, 120), -1],
      ramp: [pt(FD, -26 + p.front, 44, 60), 1],
      belt: [pt(FD, 2, p.r1 + 2, 106), -1],
      beltRear: [pt(FR, 2, p.r2 + 2, 75), 1],
      shoe: [pt(FR, 71, SHOE.lining + SHOE.travel * (1 - lastFrame.gap), 95), -1],
      bell: [pt(FR, 91, BELL.rOut, 365), -1],
      spring: [pt(FR, 50, SPRING.r + 2, 90), -1],
      frontPulley: [pt(FD, -12 + p.front, 50, 30), 1],
      rearPulley: [pt(FR, 12 + p.rear, 66, 112), -1],
    };
    const [at3, side, dy = 0] = table[name];
    return { at: at3, side, dy };
  },
};

// For capture scripts: window.__matic.render(frame) with hold = true freezes the tour; pt, iso and the
// frames let a probe find where a world point lands on screen.
window.__matic = { render, stateOf, hold: false, pt, iso, F: { FD, FR, FW }, BELL, SPRING, SHOE, P: DATA.P };
if (!document.querySelector("[data-film]")) startCard();
