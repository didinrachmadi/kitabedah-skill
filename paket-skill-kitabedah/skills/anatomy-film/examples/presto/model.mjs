// Truth model of a stovetop pressure cooker ("panci presto") cooking bandeng, pure functions of time.
//
// Steam: saturation pressure from the Antoine equation for water (valid 99-374 °C):
//   log10(P / mmHg) = 8.14019 - 1810.94 / (244.485 + T)   ->  100 °C: 101.9 kPa, 120 °C: 198 kPa.
// Weighted valve: the weight lifts when the steam force on the vent bore beats its weight,
//   p_gauge = m g / A  ->  72 g on a 3.0 mm bore holds 1.0 bar (about 1 kg/cm², what Indonesian listings
//   quote), where water boils at about 120 °C. No Indonesian maker publishes its weight or bore, so the film
//   shows neither; the pair only sets the model's pressure.
// Heat: one lumped mass (water, fish, pot and lid) heated by the burner and losing heat from its skin; while
//   the weight rocks, everything above the losses leaves as steam (latent heat 2257 kJ/kg).
// Bones: softening runs at a rate that grows Q10-fold per 10 °C, calibrated so bandeng bones are edible after
//   about 90 minutes at 120 °C (bandeng presto studies: 60-90 min, UGM 2011, Undip 2016). Q10 2.4 puts 100 °C at
//   about 8.6 hours: no controlled test at 100 °C exists, so the film only says "berjam-jam".
export const PRESTO = {
  waterKg: 1.2,
  fishKg: 0.6,
  potKg: 1.6,
  lidKg: 0.7,
  ambient: 30,
  burnerW: 1200, // absorbed by the pot from a ~2.4 kW household LPG burner
  simmerW: 380, // flame turned down once the weight rocks
  skinW: 2.6, // W per kelvin above ambient lost from the pot and lid surfaces
  weightG: 72,
  boreMm: 3.0,
  safetyBar: 1.7, // spring valve, 1.5-2x the working pressure as IS 2347 asks of a resettable relief valve
  lockKPa: 5, // lid-lock pin rises
  softMinutes: 90, // bones edible at 120 °C
  q10: 2.4,
};

export const ATM = 101.325;
export const LATENT = 2257e3;
export const Psat = (T) => 0.133322 * 10 ** (8.14019 - 1810.94 / (244.485 + T)); // kPa absolute
export const Tsat = (kPa) => 1810.94 / (8.14019 - Math.log10(kPa / 0.133322)) - 244.485;
export const setBar = (M = PRESTO) => ((M.weightG / 1000) * 9.81) / (Math.PI * (M.boreMm / 2000) ** 2) / 1e5;
export const heatCapacity = (M = PRESTO) => M.waterKg * 4186 + M.fishKg * 3500 + (M.potKg + M.lidKg) * 900;
export const softRate = (T, M = PRESTO) => (T < 60 ? 0 : (1 / (M.softMinutes * 60)) * M.q10 ** ((T - 120) / 10));
export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// One cooking session. schedule: [{ t, sealed?, power?, clog? }] applied in order.
// Returns rows every dt: T (°C), bar (gauge), venting (W of steam through the weight), safety (0/1),
// steamKg (water lost), soft (0..1+), sealed, power.
export function simulate(M = PRESTO, schedule = defaultSchedule(M), seconds = 7200, dt = 0.5, T0 = M.ambient) {
  const C = heatCapacity(M);
  const pSet = setBar(M);
  let T = T0;
  let soft = 0;
  let steamKg = 0;
  let sealed = false;
  let power = 0;
  let clog = false;
  let safety = false;
  let k = 0;
  const rows = [];
  for (let t = 0; t <= seconds + 1e-9; t += dt) {
    while (k < schedule.length && schedule[k].t <= t + 1e-9) {
      const ev = schedule[k++];
      if (ev.sealed !== undefined) sealed = ev.sealed;
      if (ev.power !== undefined) power = ev.power;
      if (ev.clog !== undefined) clog = ev.clog;
    }
    const loss = M.skinW * (T - M.ambient);
    let net = power - loss;
    let venting = 0;
    let bar = sealed ? Math.max(0, (Psat(T) - ATM) / 100) : 0;
    if (!sealed && T >= 100 && net > 0) {
      venting = net; // open pot: boils at 100 °C, all extra heat leaves as steam
      net = 0;
      T = 100;
    } else if (sealed) {
      const limit = clog ? M.safetyBar : pSet;
      if (bar >= limit && net > 0) {
        venting = net; // the weight (or the backup valve) holds the pressure at its limit
        net = 0;
      }
      safety = clog && bar >= M.safetyBar - 0.01;
    }
    rows.push({ t: +t.toFixed(2), T, bar, venting, safety, steamKg, soft, sealed, power });
    T += (net * dt) / C;
    if (sealed) T = Math.min(T, Tsat(ATM + (clog ? M.safetyBar : pSet) * 100) + 0.05);
    steamKg += (venting * dt) / LATENT;
    soft += softRate(T, M) * dt;
  }
  return { rows, dt, pSet, C };
}

// The default session: an open pot brought to the boil, the lid locked on, full flame to pressure, then
// turned down to keep the weight rocking for 90 minutes.
export function defaultSchedule(M = PRESTO) {
  return [
    { t: 0, sealed: false, power: M.burnerW },
    { t: 660, sealed: true },
    { t: 900, power: M.simmerW },
  ];
}

export function at(run, t) {
  const i = Math.max(0, Math.min(run.rows.length - 2, Math.floor(t / run.dt)));
  const a = run.rows[i];
  const b = run.rows[i + 1];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
  const mix = (x, y) => x + (y - x) * f;
  return { ...a, t, T: mix(a.T, b.T), bar: mix(a.bar, b.bar), venting: mix(a.venting, b.venting), soft: mix(a.soft, b.soft), steamKg: mix(a.steamKg, b.steamKg) };
}

// Minutes of cooking at a steady temperature until the bones are edible.
export const minutesToSoft = (T, M = PRESTO) => 1 / softRate(T, M) / 60;
