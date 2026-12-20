// Truth model for the motor matic film: a Honda BeAT (110 cc) pulling away from a red light.
//
// Published (AHM owner's manual 00X3H-K1A-N000, and the 2023 brochure): V-Matic ratio 2.52:1 to 0.82:1,
// final reduction 10.625, idle 1,700 ± 100 rpm, 6.6 kW at 7,500 rpm, 9.3 N·m at 5,500 rpm, a dry
// centrifugal clutch, 90/90-14 rear tyre, 89 kg. Media and workshops: six 15 g rollers; belt 18.5 mm wide,
// about 795 mm long. The Vario 125 workshop manual: three clutch shoes held by springs, rollers 20 mm across.
//
// Modelled, because no maker publishes them: the torque curve between the two published points, where the
// clutch starts to grip, the variator's shift line, the pulley radii, drag and the rider (65 kg). The film
// shows none of these as a claim; they only move the parts and the readouts.
export const BEAT = {
  iLow: 2.52, // V-Matic, launch
  iHigh: 0.82, // V-Matic, top
  final: 10.625, // fixed gears, driven pulley to rear axle
  idle: 1700, // rpm
  powerRpm: 7500, // 6.6 kW
  torqueRpm: 5500, // 9.3 N·m
  tyre: 1.626, // m per turn, 90/90-14 (nominal)
  mass: 89 + 65 + 4, // bike, rider, the wheel and gears as an equivalent mass (kg)
  rollers: 6,
  rollerG: 15,
  rollerD: 18,
  // Modelled.
  centre: 255, // mm, crankshaft to driven shaft
  r1Min: 25, // mm, belt pitch radius on the front pulley at 2.52:1
  sheave: 14, // degrees, each pulley face from the radial plane
  clutchIn: 2400, // engine rpm at 2.52:1 where the shoes reach the drum
  clutchFull: 4600, // engine rpm where the clutch can hold full torque at 2.52:1
  rollerIn: 27, // mm, roller centre at 2.52:1
  rollerOut: 41, // mm, roller centre at 0.82:1
  inertia: 0.006, // kg m², crank, flywheel and front pulley
  crr: 0.015,
  cda: 0.5, // m², bike and rider
  eta: 0.88, // belt and gears
};

const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const rpmOf = (w) => (w * 60) / TAU;
export const radOf = (rpm) => (rpm * TAU) / 60;

// Open-belt pitch length for radii r1, r2 at centre distance C (mm).
export function beltLength(r1, r2, C = BEAT.centre) {
  const d = r2 - r1;
  return 2 * Math.sqrt(C * C - d * d) + Math.PI * (r1 + r2) + 2 * d * Math.asin(d / C);
}
// The belt's length is fixed, so the rear radius follows the front one.
export const BELT = beltLength(BEAT.r1Min, BEAT.r1Min * BEAT.iLow);
export function rearRadius(r1) {
  let lo = 5;
  let hi = 120;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (beltLength(r1, mid) > BELT) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}
// Front radius at 0.82:1 (solved once).
export const R1_MAX = (() => {
  let lo = BEAT.r1Min;
  let hi = 70;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (rearRadius(mid) / mid > BEAT.iHigh) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
})();
export const R2_MAX = BEAT.r1Min * BEAT.iLow;
export const R2_MIN = rearRadius(R1_MAX);

// Variator position x: 0 at 2.52:1 (belt low in front), 1 at 0.82:1 (belt high in front).
export function pulleys(x) {
  const r1 = BEAT.r1Min + clamp(x, 0, 1) * (R1_MAX - BEAT.r1Min);
  const r2 = rearRadius(r1);
  const k = 2 * Math.tan((BEAT.sheave * Math.PI) / 180);
  return {
    r1,
    r2,
    ratio: r2 / r1,
    // axial travel of the moving faces (mm): front closes, rear opens
    front: (r1 - BEAT.r1Min) * k,
    rear: (R2_MAX - r2) * k,
    roller: BEAT.rollerIn + clamp(x, 0, 1) * (BEAT.rollerOut - BEAT.rollerIn),
  };
}

// Full-throttle torque (N·m) through the two published points (9.3 at 5,500, 6.6 kW = 8.4 at 7,500).
const CURVE = [[0, 3.5], [1000, 5.0], [1700, 6.0], [3000, 7.4], [4500, 8.7], [5500, 9.3], [6500, 9.0], [7500, 8.4], [8500, 7.1], [9500, 5.0], [10200, 0]];
export function torqueWot(rpm) {
  if (rpm <= CURVE[0][0]) return CURVE[0][1];
  for (let i = 1; i < CURVE.length; i++) {
    const [r0, t0] = CURVE[i - 1];
    const [r1, t1] = CURVE[i];
    if (rpm <= r1) {
      return t0 + ((t1 - t0) * (rpm - r0)) / (r1 - r0);
    }
  }
  return 0;
}
const friction = (rpm) => 0.55 + 0.00015 * rpm;

// Where the variator settles (engine rpm) for a position x and engine torque: rollers against the rear
// spring and torque cam. Modelled so full throttle holds about 6,300-7,000 rpm while the belt climbs and
// light throttle shifts up by about 3,000-3,600 rpm (40 km/h at 0.82:1 is 3,570 rpm).
export const shiftLine = (x, torque) => 2050 + 472 * Math.max(0, torque) + 650 * x;

// Clutch: three shoes on the driven pulley. Capacity grows with the square of its speed above the point
// where the shoes reach the drum.
const W_IN = radOf(BEAT.clutchIn / BEAT.iLow);
const W_FULL = radOf(BEAT.clutchFull / BEAT.iLow);
const K_CLUTCH = (torqueWot(BEAT.clutchFull) * BEAT.iLow) / (W_FULL * W_FULL - W_IN * W_IN);
export const clutchCapacity = (wPulley) => K_CLUTCH * Math.max(0, wPulley * wPulley - W_IN * W_IN);
export const clutchGap = (wPulley) => 1 - smooth(W_IN * 0.93, W_IN, wPulley);

const R_W = BEAT.tyre / TAU;
const G = 9.81;

// Throttle and brake schedule: steps [{ t, throttle, brake }], each eased over 0.15 s.
function inputAt(schedule, t) {
  let throttle = 0;
  let brake = 0;
  for (const step of schedule) {
    if (t < step.t) break;
    const k = smooth(step.t, step.t + 0.15, t);
    throttle = throttle + ((step.throttle ?? throttle) - throttle) * k;
    brake = brake + ((step.brake ?? brake) - brake) * k;
  }
  return { throttle, brake };
}

// Simulate: engine speed, road speed, variator position, clutch slip. dt in seconds; one row per `every`.
export function simulate(M = BEAT, schedule = [{ t: 0, throttle: 0 }], seconds = 30, { dt = 0.0005, every = 0.01, v0 = 0, rpm0 = M.idle, x0 = 0 } = {}) {
  let we = radOf(rpm0);
  let v = v0;
  let x = x0;
  let locked = false;
  const rows = [];
  const steps = Math.round(seconds / dt);
  const each = Math.round(every / dt);
  for (let n = 0; n <= steps; n++) {
    const t = n * dt;
    const { throttle, brake } = inputAt(schedule, t);
    const rpm = rpmOf(we);
    const idleHold = clamp(0.12 + 1.5 * ((M.idle - rpm) / M.idle), 0, 0.4);
    const open = Math.max(throttle, idleHold);
    // the published torque is the engine's net output at full throttle; closed, the engine drags
    const Te = open * torqueWot(rpm) - (1 - open) * friction(rpm);
    const pull = pulleys(x);
    const i = pull.ratio;
    const wp = we / i;
    const wb = (v / R_W) * M.final;
    const cap = clutchCapacity(wp);
    const Jv = (M.mass * R_W * R_W) / (M.final * M.final);
    const drag = M.crr * M.mass * G * (v > 0.05 ? 1 : v / 0.05) + 0.5 * 1.2 * M.cda * v * v + (v > 0.05 ? brake * 0.45 * M.mass * G : 0);
    const dragT = (drag * R_W) / M.final;
    // variator: rollers against the rear spring
    const target = shiftLine(x, Te);
    const dx = clamp((rpm - target) / 450 / 0.35, -2.5, 2.5) * dt;
    const xNext = clamp(x + dx, 0, 1);
    const di = (pulleys(xNext).ratio - i) / dt;
    let Tc;
    if (locked) {
      Tc = (i * Te + (M.inertia * i * i * dragT) / Jv - M.inertia * i * wb * di) / (1 + (M.inertia * i * i * M.eta) / Jv);
      if (Math.abs(Tc) > cap) locked = false;
    }
    if (!locked) Tc = cap * Math.tanh((wp - wb) / 0.5);
    if (n % each === 0) {
      rows.push({
        t: +t.toFixed(3),
        rpm: +rpm.toFixed(1),
        kmh: +(v * 3.6).toFixed(2),
        x: +x.toFixed(4),
        ratio: +i.toFixed(4),
        r1: +pull.r1.toFixed(2),
        r2: +pull.r2.toFixed(2),
        roller: +pull.roller.toFixed(2),
        clutch: +clamp(Math.abs(Tc) / Math.max(1e-6, torqueWot(BEAT.clutchFull) * BEAT.iLow), 0, 1).toFixed(3),
        gap: +clutchGap(wp).toFixed(3),
        slip: +(rpmOf(wp) - rpmOf(wb)).toFixed(1),
        locked,
        throttle: +throttle.toFixed(3),
        brake: +brake.toFixed(3),
        torque: +Te.toFixed(2),
        force: +((M.rollerG / 1000) * we * we * (pull.roller / 1000)).toFixed(1), // N per roller, outward
        pulley: +rpmOf(wp).toFixed(1), // driven pulley rpm
        wheel: +rpmOf(v / R_W).toFixed(1),
      });
    }
    // integrate
    if (locked) {
      const dwb = (Tc * M.eta - dragT) / Jv;
      v = Math.max(0, v + ((dwb * R_W) / M.final) * dt);
      x = xNext;
      we = ((v / R_W) * M.final) * pulleys(x).ratio;
    } else {
      we = Math.max(radOf(600), we + ((Te - Tc / i) / M.inertia) * dt);
      const dv = ((Tc * M.eta - dragT) / Jv) * (R_W / M.final) * dt;
      v = Math.max(0, v + dv);
      x = xNext;
      const wb2 = (v / R_W) * M.final;
      const wp2 = we / pulleys(x).ratio;
      if (Math.abs(wp2 - wb2) < 0.4 && clutchCapacity(wp2) > Math.abs(Tc) + 1) {
        locked = true;
        we = wb2 * pulleys(x).ratio;
      }
    }
  }
  return rows;
}

// The film's run: idle at a red light, full throttle at `go`, held for the rest.
export const launch = (go = 1) => [{ t: 0, throttle: 0 }, { t: go, throttle: 1 }];

// Linear interpolation of a run at time t.
export function at(run, t) {
  const dt = run[1].t - run[0].t;
  const f = clamp(t / dt, 0, run.length - 1);
  const i = Math.floor(f);
  const j = Math.min(run.length - 1, i + 1);
  const u = f - i;
  const a = run[i];
  const b = run[j];
  const out = {};
  for (const key in a) out[key] = typeof a[key] === "number" ? a[key] + (b[key] - a[key]) * u : a[key];
  return out;
}
