const NS = "http://www.w3.org/2000/svg";
const svg = document.querySelector(".mc-svg");
const stage = svg.closest(".iso-stage");
const RUN = simulate();
const TRIP = RUN.trippedAt;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const q = (sel) => svg.querySelector(sel);
const qa = (sel) => [...svg.querySelectorAll(sel)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (x) => smooth(0, 1, x);
const make = (tag, cls, parent) => {
  const e = document.createElementNS(NS, tag);
  if (cls) e.setAttribute("class", cls);
  parent.appendChild(e);
  return e;
};
const PX = DATA.planeX;
const PY = DATA.planeY;
const mat = (m) => `matrix(${m.map((v) => +v.toFixed(5)).join(" ")})`;
const topMat = (h) => mat(planeMatrix(DATA.P, "top", h));

const planes = ["x", "y"].map((which) => ({
  which,
  water: q(`[data-water="${which}"]`),
  bed: q(`[data-bed="${which}"]`),
  line: q(`[data-waterline="${which}"]`),
  grains: (which === "x" ? DATA.grainsX : DATA.grainsY).map(([u, v, a, s]) => ({ e: make("ellipse", "mc-grain", q(`[data-grains="${which}"]`)), u, v, a, s })),
  bubbles: Array.from({ length: 22 }, (_, i) => ({ e: make("circle", "mc-bubble", q(`[data-bubbles="${which}"]`)), seed: rng(97 + i * 13 + (which === "x" ? 0 : 500)) })).map((b) => ({ ...b, u: 6 + b.seed() * 70, rate: 0.55 + b.seed() * 0.6, phase: b.seed(), size: 0.8 + b.seed() * 1.0 })),
}));

const surface = q("[data-surface]");
const riceTop = make("g", "", surface);
const ricePlate = make("path", "mc-rice-top", riceTop);
ricePlate.setAttribute("d", sectorPath(POT.wall));
const topGrains = DATA.topGrains.map(([x, y, a, s]) => ({ e: make("ellipse", "mc-grain", riceTop), x, y, a, s }));
const waterTop = make("g", "", surface);
const waterPlate = make("path", "mc-water-top", waterTop);
waterPlate.setAttribute("d", sectorPath(POT.wall));
const ripples = Array.from({ length: 10 }, (_, i) => {
  const r = rng(300 + i);
  const rad = 12 + Math.sqrt(r()) * 60;
  const ang = (95 + r() * 260) * DEG;
  return { e: make("ellipse", "mc-ripple", waterTop), x: rad * Math.cos(ang), y: rad * Math.sin(ang), rate: 0.7 + r() * 0.8, phase: r() };
});

const springBack = q('[data-spring="back"]');
const springSide = q('[data-spring="side"]');
const springWedge = q('[data-spring="wedge"]');
const springLines = [springBack, springSide, springWedge].map((g, i) => {
  const p = make("path", "iso-line", g);
  p.setAttribute("data-tone", i === 0 ? "lo" : "mid");
  return p;
});
const movers = { rod: qa('[data-move="rod"]'), holder: qa('[data-move="holder"]') };
const lever = q("[data-lever]");
const leaf = q("[data-leaf]");
const leafDot = q("[data-leafdot]");
const button = q("[data-button]");
const buttonFull = q("[data-button-full]");
const stem = q("[data-stem]");
const heat = qa("[data-heat]");
const glow = { cook: q('[data-glow="cook"]'), warm: q('[data-glow="warm"]') };
const lens = { cook: q('[data-lens="cook"]'), warm: q('[data-lens="warm"]') };
const wedge = q("[data-wedge]");
const steamGroup = q("[data-steam]");
const wisps = Array.from({ length: 7 }, (_, i) => ({ e: make("path", "", steamGroup), phase: i / 7, drift: (i % 2 ? 1 : -1) * (0.5 + 0.22 * i) }));
const field = q("[data-field]");
const fieldLines = field ? [...field.querySelectorAll("path")] : [];
const vent = iso(DATA.vent, DATA.P);
const scale = cameraOf(DATA.P).k;

function contents(state, clock) {
  const lv = levels(state);
  const bed = POT.bottom + lv.bedHeight;
  const water = POT.bottom + lv.waterHeight;
  const hasWater = lv.waterHeight > 0.15;
  const above = hasWater && water > bed + 0.4;
  const rx = 2.3 + 0.95 * lv.swell;
  const ry = 0.78 + 0.62 * lv.swell;
  for (const plane of planes) {
    plane.bed.setAttribute("d", contentsPath(bed));
    plane.water.setAttribute("d", hasWater ? contentsPath(water) : "");
    plane.line.setAttribute("d", hasWater ? `M0 ${fix(water)}L${fix(potRadiusAt(water) - 0.3)} ${fix(water)}` : "");
    for (const g of plane.grains) {
      const v = POT.bottom + 0.9 + g.v * (lv.bedHeight - 1.8);
      const a = rx * g.s;
      const u = Math.min(g.u, potRadiusAt(v) - a - 0.6);
      g.e.setAttribute("cx", fix(u));
      g.e.setAttribute("cy", fix(v));
      g.e.setAttribute("rx", fix(a));
      g.e.setAttribute("ry", fix(ry * g.s));
      g.e.setAttribute("transform", `rotate(${g.a} ${fix(u)} ${fix(v)})`);
    }
    const n = Math.round(lv.boiling * plane.bubbles.length);
    plane.bubbles.forEach((b, i) => {
      if (i >= n || !hasWater) {
        b.e.setAttribute("r", 0);
        return;
      }
      const life = (clock * b.rate + b.phase) % 1;
      const from = above ? bed : POT.bottom + 1;
      const v = from + (water - from) * life;
      const r = b.size * (0.6 + 0.6 * life) * (above ? 1 : 0.7);
      b.e.setAttribute("cx", fix(Math.min(b.u + Math.sin((clock + b.phase * 7) * 3) * 0.8, potRadiusAt(v) - 2)));
      b.e.setAttribute("cy", fix(Math.min(v, water - r)));
      b.e.setAttribute("r", fix(r * (1 - smooth(0.88, 1, life))));
    });
  }
  riceTop.setAttribute("transform", topMat(bed));
  for (const g of topGrains) {
    g.e.setAttribute("cx", g.x);
    g.e.setAttribute("cy", g.y);
    g.e.setAttribute("rx", fix(rx * g.s));
    g.e.setAttribute("ry", fix(ry * g.s));
    g.e.setAttribute("transform", `rotate(${g.a} ${g.x} ${g.y})`);
  }
  waterTop.style.display = above ? "" : "none";
  waterTop.setAttribute("transform", topMat(water));
  ripples.forEach((r, i) => {
    const life = (clock * r.rate + r.phase) % 1;
    const on = i < Math.round(lv.boiling * ripples.length);
    r.e.setAttribute("cx", fix(r.x));
    r.e.setAttribute("cy", fix(r.y));
    r.e.setAttribute("rx", on ? fix(0.6 + life * 3.2) : 0);
    r.e.setAttribute("ry", on ? fix(0.6 + life * 3.2) : 0);
    r.e.style.opacity = on ? fix(1 - life) : 0;
  });
  return lv;
}

function mechanism(engage) {
  const lift = rodLift(engage);
  const move = translateAlong(DATA.P, [0, 0, lift]);
  for (const e of [...movers.rod, ...movers.holder]) e.setAttribute("transform", move);
  const coil = helix(DATA.P, 9.4, 34.3 + lift, DATA.springSeat, 4.5, 28 * DEG);
  springLines[0].setAttribute("d", coil.back);
  springLines[1].setAttribute("d", coil.side);
  springLines[2].setAttribute("d", coil.wedge);
  lever.setAttribute("transform", `rotate(${fix(leverAngle(engage))} ${PIVOT[0]} ${PIVOT[1]})`);
  const b = buttonLift(engage);
  const bm = translateAlong(DATA.P, [0, 0, b]);
  button.setAttribute("transform", bm);
  if (buttonFull) buttonFull.setAttribute("transform", bm);
  stem.setAttribute("transform", `translate(0 ${fix(b)})`);
  const closed = clamp((engage - 0.55) / 0.4, 0, 1);
  leaf.setAttribute("d", leafPath(closed));
  leafDot.setAttribute("cy", fix(11.2 + (1 - closed) * 1.9));
}

function lamps(cook, warm) {
  glow.cook.style.opacity = fix(cook * 0.9);
  glow.warm.style.opacity = fix(warm * 0.9);
  if (lens.cook) lens.cook.style.fillOpacity = fix(0.12 + cook * 0.88);
  if (lens.warm) lens.warm.style.fillOpacity = fix(0.12 + warm * 0.88);
}

function steam(amount, clock) {
  wisps.forEach((w, i) => {
    const life = (clock * 0.42 + w.phase) % 1;
    const strength = amount * smooth(0, 0.18, life) * (1 - smooth(0.55, 1, life));
    if (strength < 0.02) {
      w.e.setAttribute("d", "");
      return;
    }
    const pts = [];
    const rise = 6 + life * 70;
    for (let j = 0; j <= 12; j++) {
      const f = j / 12;
      const h = rise - f * 26;
      if (h < 0) break;
      const sway = Math.sin(h * 0.11 + clock * 1.3 + i) * (1.2 + h * 0.09) + w.drift * h * 0.12;
      pts.push([vent[0] + sway * scale * 0.55, vent[1] - h * scale * 0.55]);
    }
    w.e.setAttribute("d", pts.length > 1 ? pathOf(pts) : "");
    w.e.style.opacity = fix(strength);
    w.e.style.strokeWidth = `${fix(1.6 + life * 3.2)}px`;
  });
}

function heater(level) {
  for (const e of heat) e.style.opacity = fix(level * (e.dataset.heat === "element" ? 0.9 : 0.03));
}

let focused = [];
function focus(names) {
  const list = names ? names.split(" ") : [];
  if (list.join() === focused.join()) return;
  for (const e of qa("[data-on]")) e.removeAttribute("data-on");
  for (const name of list) for (const e of qa(`[data-part="${name}"]`)) e.setAttribute("data-on", "");
  focused = list;
}

function cutaway(open) {
  if (!wedge) return;
  if (open >= 0.999) {
    wedge.style.display = "none";
    return;
  }
  wedge.style.display = "";
  const f = ease(open);
  wedge.setAttribute("transform", translateAlong(DATA.P, DATA.wedgeMove.map((v) => v * f * 1.6)));
  wedge.style.opacity = fix(1 - smooth(0.25, 1, open));
}

// The ferrite holds the magnet until it nears its Curie point; the hold fades and flickers out
// over the last two degrees. The glow marks the plate running hotter than boiling water allows.
function fieldOf(sensor, engage, clock) {
  if (engage < 0.5) return 0;
  const f = 1 - smooth(102.25, 103, sensor);
  return f < 0.75 ? f * (0.7 + 0.3 * Math.sin(clock * 43) * Math.sin(clock * 17 + 1)) : f;
}
const hotOf = (sensor, heat) => smooth(100.7, 103, sensor) * clamp(heat, 0, 1);

function magnetism(strength, hot, clock) {
  svg.style.setProperty("--hot", fix(hot));
  if (!field) return;
  field.style.opacity = fix(clamp(strength, 0, 1));
  const offset = fix(-((clock * 2.6) % 40));
  for (const line of fieldLines) line.style.strokeDashoffset = offset;
}

function render(frame) {
  const state = frame.state;
  const lv = contents(state, frame.clock);
  mechanism(frame.engage);
  lamps(frame.cook, frame.warm);
  heater(frame.heat);
  steam(frame.steam ?? lv.boiling, frame.clock);
  focus(frame.focus || "");
  cutaway(frame.open ?? 1);
  magnetism(frame.field ?? fieldOf(state.sensor, frame.engage, frame.clock), frame.hot ?? hotOf(state.sensor, frame.heat), frame.clock);
  return lv;
}

function stateAt(t, ready) {
  const s = at(RUN, Math.max(0, t));
  return ready ? { ...s, phase: "ready", watts: 0 } : s;
}

const minutes = (t) => `menit ${Math.floor(Math.max(0, t) / 60)}`;
function modeOf(state, engage) {
  if (state.phase === "ready") return "siap";
  if (state.phase === "warm" || engage < 0.5) return "hangat · 45 W";
  if (state.free <= 0) return "air habis · 400 W";
  if (state.water >= 99.9) return "mendidih · 400 W";
  return "masak · 400 W";
}

function startCard() {
  const readout = document.querySelector("[data-readout]");
  const liveRegion = document.querySelector(".mc-live");
  let t = 0;
  let ready = true;
  let engage = 0;
  let engageV = 0;
  let heat = 0;
  let clock = 0;
  let touring = !still.matches;
  let tourClock = 0;
  let visible = false;
  let frame = 0;
  let last = 0;
  let idleTimer = 0;
  let phaseSaid = "";
  const say = (text) => {
    if (text !== phaseSaid) {
      phaseSaid = text;
      liveRegion.textContent = text;
    }
  };
  const press = () => {
    if (ready) {
      ready = false;
      t = 0;
    }
  };
  const reset = () => {
    ready = true;
    t = 0;
  };
  const speedAt = (time) => (time < TRIP - 150 ? 95 : time < TRIP + 4 ? 26 : 140);
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const calm = still.matches;
    clock += dt;
    if (touring) {
      tourClock += dt;
      if (ready && tourClock > 1.4) press();
      if (!ready && t > TRIP + 600) {
        reset();
        tourClock = 0;
      }
    }
    if (!ready) t += dt * speedAt(t);
    const state = stateAt(t, ready);
    const target = !ready && state.phase === "cook" ? 1 : 0;
    if (calm) {
      engage = target;
      engageV = 0;
    } else if (target > engage) {
      engage = Math.min(1, engage + dt / 0.28);
      engageV = 0;
    } else if (target < engage || Math.abs(engageV) > 1e-3 || engage < 0) {
      for (let i = 0; i < 4; i++) {
        engageV += (-(engage) * 2600 - engageV * 34) * (dt / 4);
        engage += engageV * (dt / 4);
      }
      if (Math.abs(engage) < 1e-3 && Math.abs(engageV) < 1e-2) {
        engage = 0;
        engageV = 0;
      }
    }
    const watts = ready ? 0 : state.phase === "cook" ? 400 : state.warmHeater ? 45 : 0;
    heat = calm ? watts / 400 : heat + (watts / 400 - heat) * (1 - Math.exp(-dt / 0.9));
    const lv = render({ state, engage, heat, field: fieldOf(state.sensor, engage, calm ? 0 : clock), hot: hotOf(state.sensor, heat), cook: !ready && state.phase === "cook" ? 1 : 0, warm: ready || state.phase !== "cook" ? 1 : 0, clock: calm ? 0 : clock, focus: "magnet", steam: !ready ? smooth(88, 100, state.water) * (state.phase === "cook" ? 1 : 0.35) : 0 });
    const mode = modeOf(state, engage);
    const text = `${state.sensor.toFixed(1)} °C · ${mode}${ready ? "" : " · " + minutes(t)}`;
    if (readout.textContent !== text) readout.textContent = text;
    stage.setAttribute("aria-valuenow", String(Math.round(t / 60)));
    say(ready ? "siap: beras dan air dingin" : state.phase === "warm" ? "klik: ferit melewati titik Curie, mode hangat" : state.free <= 0 ? "air habis, suhu naik" : lv.boiling > 0.5 ? "air mendidih, suhu tertahan sekitar 100 derajat" : "memasak");
    frame = visible ? requestAnimationFrame(tick) : 0;
  }
  const run = () => {
    if (!frame && visible) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  const hold = () => {
    touring = false;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      touring = !still.matches;
      tourClock = 0;
    }, 3600);
  };
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) run();
  }, { rootMargin: "120px 0px" }).observe(stage);
  stage.addEventListener("pointerdown", () => {
    hold();
    if (ready) press();
    else if (stateAt(t).phase === "warm") reset();
  });
  stage.addEventListener("pointerenter", hold);
  stage.addEventListener("focus", hold);
  stage.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 300 : 60;
    let handled = true;
    if (event.key === " " || event.key === "Enter") {
      if (ready) press();
      else if (stateAt(t).phase === "warm") reset();
    } else if (event.key === "ArrowRight") {
      if (ready) press();
      t = Math.min(TRIP + 1500, t + step);
    } else if (event.key === "ArrowLeft") t = Math.max(0, t - step);
    else if (event.key === "Home" || event.key === "Escape") reset();
    else if (event.key === "End") {
      ready = false;
      t = TRIP - 40;
    } else handled = false;
    if (handled) {
      event.preventDefault();
      hold();
    }
  });
  if (still.matches) {
    ready = false;
    t = RUN.boilAt + 300;
  }
  render({ state: stateAt(t, ready), engage: ready ? 0 : 1, heat: 0, cook: ready ? 0 : 1, warm: ready ? 1 : 0, clock: 0, focus: "magnet" });
}

function startFilm(T) {
  document.documentElement.classList.add("filming");
  const el = (sel) => document.querySelector(sel);
  const title = el("[data-title]");
  const temp = el("[data-temp]");
  const mode = el("[data-mode]");
  const clockEl = el("[data-clock]");
  const caption = el("[data-caption]");
  const end = el("[data-end]");
  const tempBox = el("[data-temp-box]");
  const readoutRow = el(".film-readout");
  const tags = [...document.querySelectorAll("[data-tag]")].map((e) => ({ e, name: e.dataset.tag }));
  const cam = cameraOf(DATA.P);
  const stamp = el("[data-stamp]");
  const spark = el("[data-spark]");
  const sparkLine = spark.querySelector("[data-spark-line]");
  const sparkDot = spark.querySelector("[data-spark-dot]");
  const sparkGuides = [...spark.querySelectorAll("[data-guide]")];
  const sx = (s) => 2 + (clamp(s, 0, SPARK.end) / SPARK.end) * (SPARK.w - 26);
  const sy = (c) => SPARK.h - 5 - ((clamp(c, SPARK.lo - 3, SPARK.hi) - SPARK.lo) / (SPARK.hi - SPARK.lo)) * (SPARK.h - 10);
  const trace = [];
  for (let s = 0; s <= SPARK.end; s += 8) trace.push([s, at(RUN, s).sensor]);
  function sparkTo(simT, sensor, ready, warm) {
    const pts = [];
    if (!ready) {
      for (const [s, c] of trace) {
        if (s >= simT) break;
        pts.push([sx(s), sy(c)]);
      }
      pts.push([sx(simT), sy(sensor)]);
    }
    sparkLine.setAttribute("d", pts.length > 1 ? "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");
    const [x, y] = ready ? [sx(0), sy(sensor)] : pts[pts.length - 1];
    sparkDot.setAttribute("cx", x.toFixed(1));
    sparkDot.setAttribute("cy", y.toFixed(1));
    sparkDot.dataset.mode = ready ? "idle" : warm ? "warm" : "cook";
  }
  const markup = (text) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  let titleText = null;
  const groups = [];
  for (const beat of T.beats) {
    const byGroup = new Map();
    for (const w of beat.words) {
      if (!byGroup.has(w.group)) byGroup.set(w.group, []);
      byGroup.get(w.group).push(w);
    }
    for (const list of byGroup.values()) {
      const line = document.createElement("div");
      line.className = "film-line";
      const pill = document.createElement("span");
      pill.className = "film-pill";
      line.appendChild(pill);
      const spans = list.map((w, i) => {
        const span = document.createElement("span");
        span.className = "film-word";
        span.textContent = w.text;
        pill.appendChild(span);
        if (i < list.length - 1) pill.appendChild(document.createTextNode(" "));
        return { span, start: w.start, end: w.end };
      });
      caption.appendChild(line);
      groups.push({ line, spans, start: list[0].start, end: list[list.length - 1].end });
    }
  }
  groups.forEach((g, i) => (g.until = i + 1 < groups.length ? Math.min(g.end + 0.7, groups[i + 1].start - 0.02) : g.end + 0.9));
  const lerp = (a, b, f) => a + (b - a) * f;
  const pick = (list, t) => {
    let current = list[0];
    for (const item of list) if (item.t <= t) current = item;
    return current;
  };
  const interp = (keys, t, field) => {
    if (t <= keys[0].t) return keys[0][field];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a.t && t < b.t) {
        const x = (t - a.t) / (b.t - a.t);
        const f = b.ease === "hold" ? 0 : b.ease === "linear" ? x : ease(x);
        if (Array.isArray(a[field])) return a[field].map((v, j) => lerp(v, b[field][j], f));
        return lerp(a[field], b[field], f);
      }
    }
    return keys[keys.length - 1][field];
  };
  const bounce = (age) => (age < 0.035 ? 1 - (age / 0.035) ** 2 : -0.09 * Math.exp(-(age - 0.035) / 0.06) * Math.sin(((age - 0.035) * 2 * Math.PI) / 0.11));
  function engageAt(t) {
    let value = 0;
    for (const ev of T.engage) {
      if (t < ev.t) break;
      const age = t - ev.t;
      if (ev.kind === "hold") value = ev.v;
      else if (ev.kind === "snap") value = bounce(age);
      else if (ev.kind === "press") value = smooth(0, ev.dur, age);
      else if (ev.kind === "fall") {
        const span = ev.until - ev.t;
        value = t < ev.until ? 1 - Math.pow(age / span, 2.4) : bounce(t - ev.until + 0.035);
      }
    }
    return value;
  }
  const isReady = (t) => T.ready.some(([a, b]) => t >= a && t < b);
  window.__film = {
    duration: T.duration,
    fps: T.fps,
    seek(t) {
      const simT = interp(T.sim, t, "s");
      const engage = engageAt(t);
      const ready = isReady(t);
      const state = stateAt(simT, ready);
      const view = interp(T.view, t, "box");
      const punch = 1 - interp(T.punch, t, "v");
      let cx = view[0] + view[2] / 2;
      let cy = view[1] + view[3] / 2;
      for (const s of T.shake) {
        const age = t - s.t;
        if (age < 0 || age > 0.9) continue;
        const amp = s.a * view[2] * Math.exp(-age / (s.decay || 0.12));
        // 7–9 Hz stays under the 15 Hz a 30 fps frame can show, so the shake reads as a shake and not as jitter.
        cx += amp * Math.sin(age * 2 * Math.PI * 7.5 + 0.4);
        cy += amp * 0.75 * Math.sin(age * 2 * Math.PI * 9.2 + 1.3);
      }
      const box = [cx - (view[2] * punch) / 2, cy - (view[3] * punch) / 2, view[2] * punch, view[3] * punch];
      svg.setAttribute("viewBox", box.map((v) => v.toFixed(2)).join(" "));
      // Name tags sit just outside the field loops, beside the part they name, in the screen plane through the axis.
      const named = pick(T.tags, t).names.split(" ");
      for (const tag of tags) {
        const on = named.includes(tag.name);
        tag.e.style.opacity = on ? "1" : "0";
        if (!on) continue;
        const side = -1;
        const z = tag.name === "magnet" ? 43.6 + rodLift(engageAt(t)) : 48.9;
        const [ux, uy] = iso([side * 15 * cam.sinA, -side * 15 * cam.cosA, z], DATA.P);
        const px = ((ux - box[0]) / box[2]) * 540;
        const py = ((uy - box[1]) / box[3]) * 420;
        tag.e.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(${side < 0 ? "-100%" : "0"}, -50%)`;
      }
      const on = engage > 0.5;
      const heatLevel = interp(T.heat, t, "v");
      render({ state, engage, heat: heatLevel, cook: on ? 1 : 0, warm: on ? 0 : 1, clock: t, focus: pick(T.focus, t).part, steam: interp(T.steam, t, "v"), open: interp(T.open, t, "v"), field: fieldOf(state.sensor, engage, t) * interp(T.fieldGain, t, "v") });
      temp.textContent = state.sensor.toFixed(1);
      tempBox.style.setProperty("--t-hot", smooth(100.7, 103, state.sensor).toFixed(3));
      sparkTo(simT, state.sensor, ready, !on);
      const guide = pick(T.guides, t).name;
      for (const g of sparkGuides) g.classList.toggle("on", g.dataset.guide === guide);
      let shownStamp = null;
      for (const s of T.stamps) if (t >= s.t && t < s.t + 1) shownStamp = s;
      if (shownStamp) {
        const age = t - shownStamp.t;
        if (stamp.textContent !== shownStamp.text) stamp.textContent = shownStamp.text;
        stamp.dataset.kind = shownStamp.kind || "";
        const grow = age < 0.09 ? 1.55 - 0.55 * ease(age / 0.09) : 1 + 0.025 * Math.exp(-(age - 0.09) / 0.2) * Math.sin((age - 0.09) * 40);
        stamp.style.opacity = (1 - smooth(0.62, 0.92, age)).toFixed(3);
        stamp.style.transform = `translate(-50%, -50%) rotate(-8deg) scale(${(grow * shownStamp.size).toFixed(3)})`;
      } else stamp.style.opacity = "0";
      const m = pick(T.modes, t);
      mode.textContent = m.text;
      mode.dataset.mode = m.kind;
      clockEl.textContent = minutes(simT);
      const nextTitle = pick(T.titles, t).text;
      if (nextTitle !== titleText) {
        titleText = nextTitle;
        title.innerHTML = markup(nextTitle);
      }
      let shown = null;
      for (const g of groups) if (t >= g.start - 0.06 && t < g.until) shown = g;
      for (const g of groups) {
        const visible = g === shown;
        g.line.classList.toggle("show", visible);
        if (!visible) continue;
        for (const s of g.spans) {
          s.span.classList.toggle("on", t >= s.start && t < s.end + 0.05);
          s.span.classList.toggle("past", t >= s.end + 0.05);
        }
      }
      const ending = interp(T.endCard, t, "v");
      end.style.opacity = ending.toFixed(3);
      readoutRow.style.opacity = (1 - ending).toFixed(3);
      document.documentElement.style.setProperty("--flash", interp(T.flash, t, "v").toFixed(3));
      return { simT, sensor: state.sensor, mode: m.text, engage };
    },
  };
  window.__film.seek(0);
  document.documentElement.dataset.ready = "1";
}

if (!document.querySelector("[data-film]")) startCard();
