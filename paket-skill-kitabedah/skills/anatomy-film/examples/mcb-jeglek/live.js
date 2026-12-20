const svg = document.querySelector(".mb-svg");
const stage = svg.closest(".iso-stage");
const RUN = simulate();
const TRIP_AT = RUN.trippedAt;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dyn = (name) => svg.querySelector(`[data-dyn="${name}"]`);
const D = { spring: dyn("spring"), toggle: dyn("toggle"), link: dyn("link"), latch: dyn("latch"), trip: dyn("trip"), arm: dyn("arm"), braid: dyn("braid"), bimetal: dyn("bimetal"), striker: dyn("striker"), arc: dyn("arc"), flowIn: dyn("flow-in"), flowOut: dyn("flow-out") };
const indicator = svg.querySelector("[data-indicator]");
const P = DATA.P;
const piece = (poly, layer, mat, tone = "mid") => slabSvg(P, poly, LAYER[layer][0], LAYER[layer][1], `mat-${mat}`, tone);
const between = (poly, y0, y1, mat, tone = "mid") => slabSvg(P, poly, y0, y1, `mat-${mat}`, tone);
const screen = (x, y, z) => iso([x, y, z], P);
const pathFrom = (pts) => (pts.length > 1 ? "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");

// Arc: born between the opening contacts, blown back along the runners, then chopped into short arcs
// between the splitter plates where it cools and dies. phase 0..1 over the opening.
function arcPaths(phase, engage, seed) {
  if (phase <= 0 || phase >= 1) return "";
  const r = rng(seed);
  const tip = armPoly(engage).tip;
  const jag = (a, b, n, amp) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const wob = i === 0 || i === n ? 0 : (r() - 0.5) * amp;
      pts.push([a[0] + (b[0] - a[0]) * f + wob, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * amp * 0.4]);
    }
    return pts;
  };
  const paths = [];
  if (phase < 0.62) {
    const travel = smooth(0.12, 0.62, phase);
    const upper = [FIXED[0] - 2 - travel * 20, 114.6 + travel * 2.4];
    const lower = [tip[0] - travel * 14, tip[1] - travel * 15];
    const bow = [Math.min(upper[0], lower[0]) - 3 - travel * 6, (upper[1] + lower[1]) / 2];
    paths.push([...jag(upper, bow, 4, 2.2), ...jag(bow, lower, 4, 2.2).slice(1)]);
  }
  if (phase > 0.45) {
    const fade = 1 - smooth(0.45, 1, phase);
    for (let i = 0; i < 8; i++) {
      if (r() > 0.35 + fade * 0.65) continue;
      const z0 = 85.4 + i * 3.4 + 1.2;
      const x = 35 + (r() - 0.5) * 6;
      paths.push(jag([x, z0], [x + (r() - 0.5) * 2, z0 + 2.2], 2, 1.4));
    }
  }
  const strength = phase < 0.5 ? 1 : 1 - smooth(0.5, 1, phase);
  return paths.map((pts) => {
    const d = pathFrom(pts.map(([x, z]) => screen(x, DATA.mid, z)));
    return `<path class="glow" d="${d}" style="stroke-opacity:${(0.35 * strength).toFixed(3)}"/><path class="core" d="${d}" style="opacity:${strength.toFixed(3)}"/>`;
  }).join("");
}

// Flow of current along the conductors, split where the wires pass through the case walls.
function flowPaths(bend) {
  const pts = currentPath(bend);
  const inside = [];
  const top = [];
  const bottom = [];
  for (const [x, z] of pts) {
    if (z > 180) top.push([x, z]);
    else if (z < 0) bottom.push([x, z]);
    else inside.push([x, z]);
  }
  const map = (list, y) => pathFrom(list.map(([x, z]) => screen(x, y, z)));
  return { inside: map([[70, 180], ...inside, [70, 0]], DATA.flowY), outside: map([...top, [70, 180]], DATA.mid) + map([[70, 0], ...bottom], DATA.mid) };
}

let focused = "";
function focus(names) {
  if (names === focused) return;
  for (const e of svg.querySelectorAll("[data-on]")) e.removeAttribute("data-on");
  for (const name of names ? names.split(" ") : []) for (const e of svg.querySelectorAll(`[data-part="${name}"]`)) e.setAttribute("data-on", "");
  focused = names;
}

// One frame of the drawing. engage: 1 = on, 0 = tripped; bend: bimetal 0..1 (1 = trip point);
// released: latch let go; arc: 0..1 through the opening; strike: coil plunger 0..1; amps: for the flow.
function render(f) {
  const t = togglePoly(f.engage);
  const grip = t.grip.map(([p0, p1]) => k_line([p0[0], LAYER.toggle[1], p0[1]], [p1[0], LAYER.toggle[1], p1[1]])).join("");
  D.toggle.innerHTML = between(t.lug, 9.5, 14, "dark") + piece(t.handle, "toggle", "dark") + between(t.hub, 8.8, 26.2, "dark") + `<path class="iso-line" data-tone="mid" d="${grip}"/>`;
  D.link.innerHTML = piece(linkPoly(f.engage), "link", "steel");
  D.latch.innerHTML = piece(latchPoly(f.released), "latch", "steel");
  const tp = tripPoly(f.bend, f.released);
  D.trip.innerHTML = piece(tp.bar, "trip", "dark") + between(tp.pad, 13, 27, "dark") + between(tp.hub, 19, 28, "dark");
  const a = armPoly(f.engage);
  D.arm.innerHTML = piece(a.body, "arm", "copper") + between(a.hub, 11, 24, "steel") + between(a.pad, 12.5, 22.5, "silver");
  const sp = springPaths(P, f.engage);
  D.spring.innerHTML = `<path class="iso-line mb-spring" data-tone="lo" d="${sp.back}"/><path class="iso-line mb-spring" data-tone="hi" d="${sp.front}"/>` + dotsSvg([sp.pin], { size: 0.75, tone: "hi" });
  const braid = band(braidLine(f.bend, f.engage), 3.2);
  const fine = braidLine(f.bend, f.engage, 22);
  const weave = fine.slice(1, -1).map(([x, z], j) => {
    const i = j + 1;
    const [ax, az] = fine[i - 1];
    const [bx, bz] = fine[i + 1];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const [tx, tz] = [(bx - ax) / len, (bz - az) / len];
    const [nx, nz] = [-tz, tx];
    const lean = (i % 2 ? 1 : -1) * 0.7;
    return k_line([x - nx * 1.6 - tx * lean, LAYER.braid[1], z - nz * 1.6 - tz * lean], [x + nx * 1.6 + tx * lean, LAYER.braid[1], z + nz * 1.6 + tz * lean]);
  }).join("");
  D.braid.innerHTML = piece(braid, "braid", "copper") + `<path class="iso-line" data-tone="lo" d="${weave}"/>`;
  // split pulls the two metals apart (the film shows "dua logam yang direkatkan"), 0 = bonded.
  const bm = bimetalPolys(f.bend);
  const gap = (f.split ?? 0) * 3.2;
  D.bimetal.innerHTML = piece(shift(bm.back, -gap, 0), "bimetal", "brass") + piece(bm.front, "bimetal", "invar");
  D.bimetal.style.setProperty("--hot", (f.hot ?? 0).toFixed(3));
  const drop = COIL.stroke * (f.strike ?? 0);
  D.striker.innerHTML = piece(rect(48.8, 116.8 - drop, 51.2, 123 - drop), "striker", "steel");
  D.arc.innerHTML = arcPaths(f.arc ?? 0, f.engage, Math.floor((f.clock ?? 0) * 30));
  const flows = flowPaths(f.bend);
  const amps = f.amps ?? 0;
  const live = f.engage > 0.5 && amps > 0.05;
  const color = amps > SAFE ? `color-mix(in srgb, #ff3b14 ${(40 + 60 * clamp((amps - SAFE) / 1.1, 0, 1)).toFixed(0)}%, #ff9a3c)` : amps > 3.9 ? "#ec9a12" : "#2f7df6";
  const offset = (-((f.clock ?? 0) * (8 + Math.min(amps, 11) * 4)) % 900).toFixed(1);
  for (const [g, d] of [[D.flowIn, flows.inside], [D.flowOut, flows.outside]]) {
    g.innerHTML = live ? `<path class="flow-glow" d="${d}"/><path class="flow-dash" d="${d}" style="stroke-dashoffset:${offset}"/>` : "";
    g.style.setProperty("--flow", color);
    g.dataset.flood = amps > 20 ? "1" : "";
  }
  if (indicator) indicator.dataset.state = f.engage > 0.5 ? "on" : "off";
  focus(f.focus || "");
}
const k_line = (a, b) => pathOf([screen(...a), screen(...b)]);

// Past SAFE amps (1.15 In) the limiter will trip if the load lasts; the flow and readout turn red. Between
// 3.9 A and SAFE it is at its limit ("mepet") but holds.
const SAFE = 4.6;
const modeOf = (amps, closed) => (!closed ? "padam" : amps > SAFE ? "beban lebih" : amps > 3.9 ? "mepet" : "aman");

function startCard() {
  const readout = document.querySelector("[data-readout]");
  const liveRegion = document.querySelector(".mb-live");
  let t = 0;
  let clock = 0;
  let engage = 1;
  let held = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let touring = !still.matches;
  let idle = 0;
  const reset = () => {
    t = 0;
    engage = 1;
    held = 0;
  };
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    clock += dt;
    const tripped = t >= TRIP_AT;
    if (!tripped) t = Math.min(TRIP_AT, t + dt * (t < 110 ? 18 : 30));
    else {
      engage = Math.max(0, engage - dt / 0.12);
      held += dt;
      if (touring && held > 3.2) reset();
    }
    const st = at(RUN, Math.min(t, TRIP_AT - 0.01));
    const bend = tripped ? Math.max(0, 1 - held * 0.08) : st.bend;
    render({ engage: still.matches ? (tripped ? 0 : 1) : engage, bend, released: tripped, hot: smooth(0.35, 1, bend), arc: tripped ? clamp(held / 0.35, 0, 1) : 0, amps: tripped ? 0 : st.amps, clock: still.matches ? 0 : clock, focus: "bimetal" });
    const text = tripped ? `0 A · padam · tuas turun` : `${st.amps.toFixed(1)} A · ${modeOf(st.amps, true)} · ${st.watts} W`;
    if (readout.textContent !== text) readout.textContent = text;
    stage.setAttribute("aria-valuenow", String(Math.round(t)));
    liveRegion.textContent = tripped ? "jeglek: bimetal mendorong tuas pemicu, kontak terbuka" : st.amps > DATA.MCB.rated ? "lebih dari 4 ampere, bimetal memanas" : "arus aman";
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
    reset();
  });
  stage.addEventListener("keydown", (event) => {
    let handled = true;
    if (event.key === " " || event.key === "Enter" || event.key === "Home") reset();
    else if (event.key === "ArrowRight") t = Math.min(TRIP_AT, t + 20);
    else if (event.key === "ArrowLeft") t = Math.max(0, t - 20);
    else handled = false;
    if (handled) {
      event.preventDefault();
      hold();
    }
  });
  if (still.matches) t = 200;
  render({ engage: 1, bend: 0, released: false, hot: 0, arc: 0, amps: 0.7, clock: 0, focus: "bimetal" });
}

// Film hook (see kit/film-kit.js): the timeline drives sim time, the mechanism and the phenomena.
const bounce = (age) => (age < 0.035 ? 1 - (age / 0.035) ** 2 : -0.07 * Math.exp(-(age - 0.035) / 0.06) * Math.sin(((age - 0.035) * 2 * Math.PI) / 0.11));
function engageAt(events, t) {
  let value = 1;
  for (const ev of events) {
    if (t < ev.t) break;
    const age = t - ev.t;
    if (ev.kind === "hold") value = ev.v;
    else if (ev.kind === "trip") value = age < ev.dur ? 1 - (age / ev.dur) ** 1.6 : bounce(age - ev.dur + 0.035);
    else if (ev.kind === "reset") value = smooth(0, ev.dur, age);
  }
  return value;
}
const TRACE = [];
for (let s = 0; s <= TRIP_AT + 30; s += 0.5) TRACE.push([s, s < TRIP_AT ? at(RUN, s).amps : 0]);
const comma = (v, digits = 1) => v.toFixed(digits).replace(".", ",");
let lastBend = 0;
const FIGURE = {
  series: TRACE,
  frame(t, K) {
    const T = TIMELINE;
    const simT = K.interp(T.sim, t, "s");
    const st = at(RUN, Math.min(simT, TRIP_AT - 0.01));
    const engage = engageAt(T.engage, t);
    const short = K.interp(T.short, t, "v");
    const closed = engage > 0.5;
    const amps = closed ? st.amps + short * 200 : 0;
    const cool = K.interp(T.cool, t, "v");
    // demo: the explainer bends the strip by hand ("kalau panas... melengkung") without running the clock.
    const bend = clamp(Math.max(st.bend * (1 - cool), K.interp(T.demo, t, "v")), 0, 1);
    lastBend = bend;
    const split = T.split ? K.interp(T.split, t, "v") : 0;
    render({ engage, bend, split, released: K.interp(T.released, t, "v") > 0.5, hot: smooth(0.3, 1, bend), arc: K.interp(T.arc, t, "v"), strike: K.interp(T.strike, t, "v"), amps, clock: t, focus: K.pick(T.focus, t).part });
    // During the short circuit the clock shows real time in milliseconds: the film runs it in slow motion.
    const ms = T.msClock;
    const slow = ms && t >= ms.keys[0].t && t < ms.until;
    const lapse = T.lapse && t >= T.lapse.from && t < T.lapse.until;
    const minutes = lapse ? Math.max(0, simT - T.lapse.s0) : 0;
    const clock = slow ? `${comma(K.interp(ms.keys, t, "v"), 2)} ms` : lapse ? `+${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, "0")} menit` : `${closed ? st.watts : 0} W`;
    return {
      value: amps >= 10 ? Math.round(amps).toString() : comma(amps),
      hot: smooth(SAFE, 5.6, amps),
      clock,
      spark: { s: simT, v: amps, mode: amps > SAFE ? "hot" : amps > 3.9 ? "warn" : "ok" },
      info: { simT: +simT.toFixed(2), amps: +amps.toFixed(2), bend: +bend.toFixed(3), engage: +engage.toFixed(3) },
    };
  },
  // Where each name tag points: side -1 puts the tag left of the point ("BIMETAL →"), 1 right of it.
  anchor(name) {
    const strip = bimetalLine(lastBend, 10);
    const on = (f) => strip[Math.round(f * 10)];
    const table = {
      bimetal: [[on(0.55)[0] - 0.3, LAYER.bimetal[1], on(0.55)[1]], -1],
      hot: [[on(0.68)[0] + BIMETAL.thick * 0.25, LAYER.bimetal[1], on(0.68)[1]], -1],
      cold: [[on(0.32)[0] + BIMETAL.thick * 0.85, LAYER.bimetal[1], on(0.32)[1]], 1],
      coil: [[COIL.x - COIL.r, DATA.mid, 137], -1],
      trip: [[95, LAYER.trip[1], 91], 1],
      spring: [[SPRING.post[0] + SPRING.r, SPRING.y, 109], 1],
      chute: [[8, 29, 104], -1],
      label: [[136, 2, 119.6], 1],
    };
    const [at3, side] = table[name];
    return { at: at3, side };
  },
};

if (!document.querySelector("[data-film]")) startCard();
