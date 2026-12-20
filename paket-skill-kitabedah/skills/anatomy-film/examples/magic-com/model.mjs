export const MODEL = {
  cookWatts: 400,
  warmWatts: 45,
  volts: 220,
  hertz: 50,
  efficiency: 0.9,
  lossPerKelvin: 0.9,
  ambient: 28,
  riceGrams: 600,
  waterGrams: 860,
  absorbMax: 780,
  absorbK: 0.0035,
  potJoulesPerKelvin: 900,
  riceHeat: 1800,
  waterHeat: 4186,
  latent: 2257,
  boil: 100,
  superheat: 0.6,
  curie: 103,
  dryRise: 2.4,
  warmOn: 66,
  warmOff: 74,
  potArea: 380,
  bedRaw: 720,
  bedCooked: 1870,
  grainSolid: 414,
};

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function simulate(M = MODEL, seconds = 3600, dt = 1) {
  const rows = [];
  let water = M.ambient;
  let sensor = M.ambient;
  let absorbed = 0;
  let evaporated = 0;
  let phase = "cook";
  let warmHeater = false;
  let trippedAt = null;
  let dryAt = null;
  let boilAt = null;
  for (let t = 0; t <= seconds; t += dt) {
    const free = Math.max(0, M.waterGrams - absorbed - evaporated);
    const watts = phase === "cook" ? M.cookWatts : warmHeater ? M.warmWatts : 0;
    const heatIn = watts * M.efficiency;
    const loss = M.lossPerKelvin * (water - M.ambient);
    const capacity = M.potJoulesPerKelvin + M.riceGrams / 1000 * M.riceHeat + (M.waterGrams - evaporated) / 1000 * M.waterHeat;
    const gel = smooth(62, 96, water);
    const take = Math.min(free, (M.absorbK ?? 0.0016) * (M.absorbMax - absorbed) * gel * dt * (phase === "cook" ? 1 : 0.15));
    absorbed += take;
    if (phase === "cook" && free > 0 && water >= M.boil) {
      water = M.boil;
      const steam = Math.max(0, (heatIn - loss) * dt / M.latent);
      evaporated += Math.min(steam, Math.max(0, M.waterGrams - absorbed - evaporated));
      if (boilAt === null) boilAt = t;
    } else {
      water += (heatIn - loss) * dt / capacity;
    }
    const stillFree = Math.max(0, M.waterGrams - absorbed - evaporated);
    if (phase === "cook") {
      if (stillFree > 0) {
        sensor = Math.min(water + 1.4, M.boil + M.superheat * smooth(M.boil - 4, M.boil, water));
        if (water >= M.boil) sensor = M.boil + M.superheat;
      } else {
        if (dryAt === null) dryAt = t;
        sensor = M.boil + M.superheat + (t - dryAt) * M.dryRise / 60;
        water = Math.min(sensor - 1.2, water + 0.02 * dt);
      }
      if (sensor >= M.curie) {
        phase = "warm";
        trippedAt = t;
      }
    } else {
      const lag = Math.exp(-dt / 90);
      sensor = water + (sensor - water) * lag;
      if (water <= M.warmOn) warmHeater = true;
      if (water >= M.warmOff) warmHeater = false;
    }
    rows.push({ t, water, sensor, free: stillFree, absorbed, evaporated, watts, phase, warmHeater });
  }
  return { rows, boilAt, dryAt, trippedAt, dt };
}

export function at(run, t) {
  const { rows, dt } = run;
  if (t <= 0) return rows[0];
  const i = Math.min(rows.length - 2, Math.floor(t / dt));
  const a = rows[i];
  const b = rows[i + 1];
  const f = Math.min(1, Math.max(0, (t - a.t) / dt));
  const mix = (key) => a[key] + (b[key] - a[key]) * f;
  return { ...a, t, water: mix("water"), sensor: mix("sensor"), free: mix("free"), absorbed: mix("absorbed"), evaporated: mix("evaporated") };
}

export function levels(state, M = MODEL) {
  const swell = Math.min(1, state.absorbed / M.absorbMax);
  const bed = M.bedRaw + (M.bedCooked - M.bedRaw) * swell;
  const grains = M.grainSolid + state.absorbed;
  const voids = Math.max(1, bed - grains);
  const bedHeight = bed / M.potArea * 10 / 1.4;
  const waterHeight = state.free <= voids ? bedHeight * state.free / voids : bedHeight + (state.free - voids) / M.potArea * 10 / 1.4;
  const boiling = state.phase === "cook" ? smooth(92, 100, state.water) * smooth(0, 60, state.free) : 0;
  return { swell, bedHeight, waterHeight, boiling };
}
