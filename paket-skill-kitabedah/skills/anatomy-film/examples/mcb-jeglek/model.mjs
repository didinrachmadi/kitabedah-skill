// Truth model of a PLN household MCB: the 4 A current limiter (type CL, SPLN 108:1993) that PLN fits for a
// 900 VA house, pure functions of time.
//
// Thermal trip: the bimetal is a first-order heat store. Its heat h is measured in units of what the rated
// current holds forever, so the steady state under current I is (I/In)^2 and
//   dh/dt = ((I/In)^2 - h) / tau.
// It trips when h reaches k^2. SPLN 108 tests a CL breaker at 1.05 In (must hold 1 h) and 1.2 In (must trip
// within 10-59 min); bench tests of good units tripped at 1.5 In in 1-2 min. k = 1.192 and tau = 140 s give
// no trip at 1.05 In, 10.1 min at 1.2 In and 2.3 min at 1.5 In.
// Magnetic trip: a CL breaker trips at once above about 4-6 In; in a short circuit the plunger hits the
// moving contact, which opens in about 0.5 ms, and the arc is out within about 2.5 ms.
export const MCB = {
  rated: 4,
  volts: 220,
  tau: 140,
  k: 1.192,
  magnetic: [4, 6],
  ambient: 30,
  riseAtRated: 38,
  gapOpen: 6,
};

// The film's evening: what is already on, then the three things people switch on together.
export const LOADS = [
  { id: "base", name: "Lampu, TV, kulkas", watts: 150, on: 0 },
  { id: "magiccom", name: "Magic com", watts: 400, on: 30 },
  { id: "setrika", name: "Setrika", watts: 350, on: 75 },
  { id: "dispenser", name: "Dispenser", watts: 350, on: 120 },
];

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function wattsAt(t, loads = LOADS) {
  return loads.reduce((sum, load) => sum + (t >= load.on ? load.watts : 0), 0);
}

// Resistive loads (heater, iron, dispenser element): power factor about 1, so amps = watts / volts.
export const ampsOf = (watts, M = MCB) => watts / M.volts;

export function simulate(M = MCB, loads = LOADS, seconds = 600, dt = 0.05) {
  const rows = [];
  let h = (ampsOf(loads[0].watts, M) / M.rated) ** 2;
  let trippedAt = null;
  const limit = M.k * M.k;
  for (let t = 0; t <= seconds + 1e-9; t += dt) {
    const closed = trippedAt === null;
    const watts = closed ? wattsAt(t, loads) : 0;
    const amps = closed ? ampsOf(watts, M) : 0;
    const drive = (amps / M.rated) ** 2;
    rows.push({ t: +t.toFixed(3), watts, amps, h, bend: Math.min(1, h / limit), temp: M.ambient + M.riseAtRated * h, closed });
    h += ((drive - h) / M.tau) * dt;
    if (closed && h >= limit) trippedAt = +t.toFixed(3);
  }
  return { rows, trippedAt, dt, limit };
}

export function at(run, t) {
  const i = Math.max(0, Math.min(run.rows.length - 2, Math.floor(t / run.dt)));
  const a = run.rows[i];
  const b = run.rows[i + 1];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
  const mix = (x, y) => x + (y - x) * f;
  return { t, watts: f < 0.5 ? a.watts : b.watts, amps: f < 0.5 ? a.amps : b.amps, h: mix(a.h, b.h), bend: mix(a.bend, b.bend), temp: mix(a.temp, b.temp), closed: f < 0.5 ? a.closed : b.closed };
}

// Seconds for a cold MCB to trip at a steady multiple x of In (Infinity below k).
export function tripTime(x, M = MCB) {
  if (x <= M.k) return Infinity;
  return -M.tau * Math.log(1 - (M.k / x) ** 2);
}
