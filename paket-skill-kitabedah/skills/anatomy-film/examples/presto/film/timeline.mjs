// Panci presto film timeline: every key hangs off a spoken word of the one-take narration.
//   node film/timeline.mjs  ->  film/timeline.json (then node build.mjs writes film/film.html)
// Story: the hook shows hard bones in an open pot, drops the lid, hisses on the spoken "pssst" and softens
// the bones in a time-lapse; "Kita bedah" resets to the open pot at 100 °C; the lid seals, the steam is
// trapped and the boiling point climbs to 120 °C; the bones soften in 90 minutes; the weight lifts on the
// second "pssst"; a clogged vent sends the pressure on until the safety valve opens; the lock pin rises with
// the first kPa; the three safety parts are checked off; the punchline runs on into the first line.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNarration, shrink, hit } from "../kit/film-timeline.mjs";
import { PRESTO, simulate, at as sample } from "../model.mjs";
import { DEG, FISH, WEIGHT, SAFETY, LOCK, CUT, lidZ, fishWorld } from "../parts.mjs";
import { boxOf } from "../view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
// View keys are subject boxes for the band the kit places them in (540 x 460 CSS px of the full-screen page).
const ASPECT = 540 / 460;
const { beats, B, word, narration } = loadNarration(ROOT, { firstWordAt: 0.25 });
const run = simulate();
const duration = +(B.b8.speechEnd + 0.3).toFixed(2);

// Model moments (main run): the pot boils at ~582 s, the lid goes on at 660 s, the weight lifts at ~850 s,
// the flame is turned down at 900 s, the bones are edible ~84 min later.
const LIFT = run.rows.find((r) => r.sealed && r.venting > 0).t;
const SOFT = run.rows.find((r) => r.soft >= 1).t;
const softAt = (s) => Math.min(1, sample(run, s).soft);

// Spoken moments.
const w = (id, text, nth = 0, d = 0) => word(id, text, nth).start + d;
const end = (id, text, nth = 0, d = 0) => word(id, text, nth).end + d;
const keras = w("b0", "keras");
const durinya = w("b0", "durinya");
const masuk = w("b0", "masuk");
const prestoEnd = end("b0", "presto");
const pssst1 = w("b0", "pssst");
const lunak1 = w("b0", "durinya", 1);
const kok = w("b1", "kok");
const kita = w("b1", "kita");
const bedah = w("b1", "bedah");
const di2 = B.b2.speechStart;
const mentok = w("b2", "mentok");
const seratus = w("b2", "100");
const presto3 = B.b3.speechStart;
const rapat = w("b3", "rapat");
const uap3 = w("b3", "uap");
const tekanan3 = w("b3", "tekanan");
const titik = w("b3", "titik");
const sekitar3 = w("b3", "sekitar");
const dua4 = B.b4.speechStart;
const lunak4 = w("b4", "lunak");
const kolagen = w("b4", "kolagen");
const jam4 = end("b4", "jam");
const berjam = w("b4", "berjam");
const tekanannya = B.b5.speechStart;
const pemberat5 = w("b5", "pemberat");
const lewat = w("b5", "lewat");
const terangkat = w("b5", "terangkat");
const pssst2 = w("b5", "pssst");
const uap5 = w("b5", "uap");
const kalau = B.b6.speechStart;
const mampet = w("b6", "mampet");
const katup = w("b6", "katup");
const buka = w("b6", "buka");
const selama = w("b6", "selama");
const pengunci = w("b6", "pengunci");
const naik6 = w("b6", "naik");
const tutup6 = w("b6", "tutup", 1);
const sebelum = B.b7.speechStart;
const cek = w("b7", "cek");
const tiga = w("b7", "3");
const pengaman7 = w("b7", "pengaman");
const jangan = w("b7", "jangan");
const paksa = w("b7", "paksa");
const bukan = B.b8.speechStart;
const dikunci = w("b8", "dikunci");
const kalau8 = w("b8", "kalau");

// Camera boxes. nudge shifts a box right so the drawing sits left, clear of the like/comment rail.
const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
const ring = (r, z, cx = 0, cy = 0, n = 24) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI), z]);
const radial = (r, phi, z) => [r * Math.cos(phi * DEG), r * Math.sin(phi * DEG), z];
const nudge = (b, f = 0.05) => [+(b[0] + b[2] * f).toFixed(2), b[1], b[2], b[3]];
const whole = nudge(boxOf([...box(-150, -140, -96, 150, 140, -30), ...ring(135, 0), ...ring(135, 205), [0, 0, 250], radial(272, -50, 160), radial(272, -50, 198), radial(196, 130, 172)], ASPECT, 0.02), 0.03);
const pot = nudge(boxOf([...ring(136, -18), ...ring(136, 210), [0, 0, 252]], ASPECT, 0.05), 0.04);
const fishPts = [];
for (let s = -95; s <= 95; s += 10) for (const wv of [-34, 40]) fishPts.push(fishWorld(s, wv, FISH.z0 + 12));
const fish = nudge(boxOf(fishPts, ASPECT, 0.02), 0.03);
const weightBox = nudge(boxOf([...ring(30, lidZ(30) - 6), ...ring(16, 252)], ASPECT, 0.12), 0.02);
const [scx, scy] = [SAFETY.r * Math.cos(SAFETY.phi * DEG), SAFETY.r * Math.sin(SAFETY.phi * DEG)];
const safetyBox = nudge(boxOf([...ring(20, lidZ(SAFETY.r) - 12, scx, scy), ...ring(20, lidZ(SAFETY.r) + 24, scx, scy)], ASPECT, 0.1), -0.06);
const [lcx, lcy] = [LOCK.r * Math.cos(LOCK.phi * DEG), LOCK.r * Math.sin(LOCK.phi * DEG)];
const lockBox = nudge(boxOf([...ring(15, lidZ(LOCK.r) - 5, lcx, lcy), ...ring(15, lidZ(LOCK.r) + 13, lcx, lcy)], ASPECT, 0.12), 0.12);
// The lid's long handle with the lock pin beside it: "jangan pernah paksa buka tutupnya".
const handleBox = nudge(boxOf([...ring(26, lidZ(LOCK.r) - 4, lcx, lcy), radial(230, LOCK.phi, 172), radial(230, LOCK.phi, 196), radial(150, LOCK.phi, 160)], ASPECT, 0.08), 0.02);
// The lid top with all three safety parts, room left for the checklist card.
const potCheck = nudge(boxOf([...ring(136, 160), ...ring(110, 206), [0, 0, 252]], ASPECT, 0.03), -0.12);
const rimBox = nudge(boxOf([...ring(22, 168, 126 * Math.cos(CUT.to * DEG), 126 * Math.sin(CUT.to * DEG)), ...ring(22, 196, 126 * Math.cos(CUT.to * DEG), 126 * Math.sin(CUT.to * DEG))], ASPECT, 0.1), -0.04);
const potTop = nudge(boxOf([...ring(70, lidZ(70) - 4), ...ring(40, 256)], ASPECT, 0.06), 0.02);

const view = [
  { t: 0, box: shrink(fish, 1.02) },
  { t: masuk - 0.05, box: shrink(fish, 0.96), ease: "linear" },
  { t: masuk + 0.4, box: pot },
  { t: pssst1, box: shrink(pot, 0.96), ease: "linear" },
  { t: lunak1 - 0.15, box: shrink(pot, 0.95), ease: "linear" },
  { t: lunak1 + 0.4, box: fish },
  { t: kita - 0.02, box: shrink(fish, 0.92), ease: "linear" },
  { t: kita, box: whole, ease: "hold" },
  { t: di2, box: shrink(whole, 0.97), ease: "linear" },
  { t: mentok + 0.2, box: pot },
  { t: presto3, box: shrink(pot, 0.97), ease: "linear" },
  { t: rapat + 0.1, box: shrink(pot, 0.96), ease: "linear" },
  { t: rapat + 0.45, box: rimBox },
  { t: uap3 + 0.1, box: shrink(rimBox, 0.94), ease: "linear" },
  { t: uap3 + 0.55, box: pot },
  { t: B.b3.speechEnd, box: shrink(pot, 0.94), ease: "linear" },
  { t: dua4 + 0.5, box: fish },
  { t: lunak4, box: shrink(fish, 0.92), ease: "linear" },
  { t: B.b4.speechEnd, box: shrink(fish, 0.74) },
  { t: tekanannya + 0.45, box: weightBox },
  { t: pssst2, box: shrink(weightBox, 0.86), ease: "linear" },
  { t: pssst2 + 0.6, box: shrink(weightBox, 0.86), ease: "hold" },
  { t: uap5 + 0.4, box: potTop },
  { t: kalau, box: shrink(potTop, 0.96), ease: "linear" },
  { t: kalau + 0.4, box: weightBox },
  { t: katup - 0.1, box: shrink(weightBox, 0.94), ease: "linear" },
  { t: katup + 0.35, box: safetyBox },
  { t: selama - 0.05, box: shrink(safetyBox, 0.9), ease: "linear" },
  { t: selama + 0.35, box: lockBox },
  { t: B.b6.speechEnd, box: shrink(lockBox, 0.9), ease: "linear" },
  { t: sebelum + 0.5, box: potCheck },
  { t: jangan - 0.05, box: shrink(potCheck, 0.96), ease: "linear" },
  { t: jangan + 0.45, box: handleBox },
  { t: B.b7.speechEnd, box: shrink(handleBox, 0.92), ease: "linear" },
  { t: bukan + 0.4, box: pot },
  { t: kalau8 - 0.2, box: shrink(pot, 0.96), ease: "linear" },
  { t: duration, box: shrink(fish, 1.02) },
];

// Model time. run: which run; sim: its time. The hook squeezes ten minutes into a second; b3 runs the
// heat-up to pressure in real proportion; b4's and the hook's time-lapses show the 90 minutes.
const runs = [
  { t: 0, name: "main" },
  { t: kalau - 0.1, name: "clog" },
  { t: selama, name: "main" },
  { t: sebelum, name: "main" },
];
const sim = [
  { t: 0, s: 610 },
  { t: prestoEnd, s: 655, ease: "linear" },
  { t: prestoEnd + 0.01, s: 662, ease: "hold" },
  { t: pssst1 - 0.02, s: LIFT - 1.5, ease: "linear" },
  { t: pssst1 + 0.12, s: LIFT + 2, ease: "linear" },
  { t: lunak1 - 0.1, s: LIFT + 6, ease: "linear" },
  { t: lunak1 + 0.9, s: SOFT + 60, ease: "linear" },
  { t: kita - 0.001, s: SOFT + 90, ease: "linear" },
  { t: kita, s: 610, ease: "hold" },
  { t: rapat, s: 659, ease: "linear" },
  { t: rapat + 0.01, s: 662, ease: "hold" },
  { t: tekanan3, s: 690, ease: "linear" },
  { t: sekitar3 + 0.3, s: LIFT - 2, ease: "linear" },
  { t: B.b3.speechEnd + 0.2, s: LIFT - 1, ease: "linear" },
  { t: kolagen - 0.1, s: LIFT + 40, ease: "linear" },
  { t: jam4 + 0.2, s: SOFT + 30, ease: "linear" },
  { t: tekanannya - 0.001, s: SOFT + 40, ease: "linear" },
  { t: tekanannya, s: LIFT - 4, ease: "hold" },
  // the model's rows are 0.5 s apart, so venting starts interpolating one row early: stay a row below
  { t: lewat, s: LIFT - 1.6, ease: "linear" },
  { t: pssst2 - 0.03, s: LIFT - 0.6, ease: "linear" },
  { t: pssst2 + 0.15, s: LIFT + 1.5, ease: "linear" },
  { t: kalau - 0.1 - 0.001, s: LIFT + 30, ease: "linear" },
  // clog run: starts at 1 bar with the vent blocked; the valve opens near 1.7 bar
  { t: kalau - 0.1, s: 0, ease: "hold" },
  { t: buka - 0.1, s: CLOG_OPEN() - 1, ease: "linear" },
  { t: buka + 0.4, s: CLOG_OPEN() + 3, ease: "linear" },
  { t: selama - 0.001, s: CLOG_OPEN() + 12, ease: "linear" },
  // back to the main run, at the moment the lid has just sealed: the first kPa lift the lock pin
  { t: selama, s: 661, ease: "hold" },
  { t: naik6 - 0.1, s: 663.5, ease: "linear" },
  { t: naik6 + 0.15, s: 676, ease: "linear" },
  { t: sebelum - 0.001, s: 700, ease: "linear" },
  { t: sebelum, s: SOFT + 120, ease: "hold" },
  { t: duration, s: SOFT + 240, ease: "linear" },
];
function CLOG_OPEN() {
  const clog = simulate(PRESTO, [{ t: 0, sealed: true, power: PRESTO.burnerW, clog: true }], 600, 0.5, 120.5);
  return clog.rows.find((r) => r.safety).t;
}
const lapses = [
  { from: pssst1 + 0.3, until: kita, s0: LIFT },
  { from: kolagen - 0.2, until: tekanannya, s0: LIFT },
];

// The lid: lifted off in the open-pot shots, dropped on at "presto" (hook) and "rapat" (b3).
const lid = [
  { t: 0, v: 230 },
  { t: masuk + 0.1, v: 230, ease: "hold" },
  { t: prestoEnd, v: 0 },
  { t: kita - 0.001, v: 0, ease: "hold" },
  { t: kita, v: 330, ease: "hold" },
  { t: presto3 + 0.05, v: 330, ease: "hold" },
  { t: rapat, v: 0 },
];
const xray = [
  { t: 0, v: 1 },
  { t: masuk, v: 1, ease: "hold" },
  { t: masuk + 0.35, v: 0 },
  { t: lunak1 - 0.1, v: 0, ease: "hold" },
  { t: lunak1 + 0.3, v: 1 },
  { t: kita - 0.001, v: 1, ease: "hold" },
  { t: kita, v: 0, ease: "hold" },
  { t: dua4 + 0.2, v: 0, ease: "hold" },
  { t: dua4 + 0.7, v: 1 },
  { t: tekanannya, v: 1, ease: "hold" },
  { t: tekanannya + 0.4, v: 0 },
  { t: dikunci, v: 0, ease: "hold" },
  { t: dikunci + 0.6, v: 1 },
];
// Bones: the model's softness at the sim time while the story is about the bones (the hook and b4); from
// the weight on, the fish has cooked, so they stay soft.
const soft = [];
for (let t = 0; t <= duration + 1e-9; t += 0.1) {
  const v = t >= tekanannya ? 1 : softAt(interpolate(sim, t));
  soft.push({ t: +t.toFixed(2), v: +v.toFixed(3), ease: "linear" });
}
function interpolate(keys, t) {
  if (t <= keys[0].t) return keys[0].s;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t < b.t) {
      if (b.ease === "hold") return a.s;
      const x = (t - a.t) / (b.t - a.t);
      const f = b.ease === "linear" ? x : x * x * (3 - 2 * x);
      return a.s + (b.s - a.s) * f;
    }
  }
  return keys[keys.length - 1].s;
}
const clog = [{ t: 0, v: 0 }, { t: kalau - 0.1, v: 0, ease: "hold" }, { t: mampet + 0.1, v: 1 }];
// "Kita bedah": the whole pot for a beat, then its front wedge lifts out.
const open = [{ t: 0, v: 1 }, { t: kita, v: 0, ease: "hold" }, { t: bedah, v: 0, ease: "hold" }, { t: bedah + 0.7, v: 1 }];
const flame = [{ t: 0, v: 1 }];
const steamGain = [{ t: 0, v: 1 }, { t: dua4 + 0.3, v: 1, ease: "hold" }, { t: dua4 + 0.8, v: 0.35 }, { t: tekanannya, v: 0.35, ease: "hold" }, { t: tekanannya + 0.4, v: 1 }, { t: bukan, v: 1, ease: "hold" }, { t: duration - 0.6, v: 0.35 }];

const focus = [
  { t: 0, part: "bones" },
  { t: masuk, part: "" },
  { t: lunak1, part: "bones" },
  { t: kita, part: "" },
  { t: rapat, part: "gasket" },
  { t: uap3 + 0.3, part: "" },
  { t: dua4, part: "bones" },
  { t: tekanannya, part: "weight" },
  { t: mampet, part: "pipe" },
  { t: katup, part: "safety-body" },
  { t: selama, part: "lock" },
  { t: sebelum, part: "" },
  { t: cek, part: "weight" },
  { t: tiga + 0.25, part: "weight safety-body" },
  { t: pengaman7 + 0.25, part: "weight safety-body lock" },
  { t: jangan, part: "lock" },
  { t: bukan, part: "" },
];
const titles = [
  { t: 0, text: "Kenapa duri bandeng presto bisa *lunak*?" },
  { t: B.b2.at + 0.05, text: "Panci biasa: mentok di *100 °C*" },
  { t: B.b3.at + 0.05, text: "Uap dikurung, titik didih *naik*" },
  { t: B.b4.at + 0.05, text: "Sekitar 120 °C: duri lunak ±*1,5 jam*" },
  { t: B.b5.at + 0.05, text: "*Pemberat*: penjaga tekanan" },
  { t: B.b6.at + 0.05, text: "Mampet? *Katup pengaman* buka" },
  { t: selama - 0.1, text: "Bertekanan = tutup *terkunci*" },
  { t: B.b7.at + 0.05, text: "Cek *3 pengaman* sebelum beli" },
  { t: jangan - 0.1, text: "Masih bertekanan? *Jangan dibuka*" },
  { t: B.b8.at + 0.05, text: "Bukan sulap: *uap yang dikunci*" },
];
const modes = [
  { t: 0, text: "MENDIDIH", kind: "ok" },
  { t: prestoEnd, text: "BERTEKANAN", kind: "hot" },
  { t: kita, text: "MENDIDIH", kind: "ok" },
  { t: rapat, text: "BERTEKANAN", kind: "hot" },
  { t: kalau, text: "MAMPET!", kind: "hot" },
  { t: buka, text: "KATUP BUKA", kind: "warn" },
  { t: selama, text: "BERTEKANAN", kind: "hot" },
  { t: naik6 + 0.15, text: "TERKUNCI", kind: "hot" },
  { t: sebelum, text: "AMAN", kind: "ok" },
  { t: jangan, text: "BERTEKANAN", kind: "hot" },
];
const stamps = [
  { t: pssst1, size: 1.0, text: "PSSST!", x: 28, y: 55 },
  { t: berjam, size: 0.62, text: "BERJAM-JAM", kind: "info" },
  { t: pssst2, size: 1.15, text: "PSSST!", x: 30, y: 56 },
  { t: mampet, size: 0.6, text: "MAMPET!", kind: "danger", x: 26, y: 35 },
  { t: buka, size: 0.7, text: "PSSST!", kind: "info" },
  { t: tutup6, size: 0.75, text: "TERKUNCI", kind: "danger", x: 34, y: 34 },
  { t: paksa, size: 0.78, text: "JANGAN DIPAKSA!", kind: "danger", x: 50, y: 36 },
];
const tagList = [
  { name: "hard", label: "DURI KERAS →" },
  { name: "soft", label: "DURI LUNAK →" },
  { name: "collagen", label: "KOLAGEN LARUT →" },
  { name: "steam", label: "← UAP TERKURUNG" },
  { name: "gasket", label: "KARET PERAPAT →" },
  { name: "weight", label: "PEMBERAT →" },
  { name: "safety", label: "KATUP PENGAMAN →" },
  { name: "lock", label: "← PENGUNCI TUTUP" },
];
const tags = [
  { t: 0, names: "" },
  { t: durinya, names: "hard" },
  { t: masuk, names: "" },
  { t: lunak1 + 0.25, names: "soft" },
  { t: kita, names: "" },
  { t: rapat + 0.4, names: "gasket" },
  { t: uap3 + 0.45, names: "steam" },
  { t: titik, names: "" },
  { t: dua4 + 0.55, names: "hard" },
  { t: kolagen, names: "collagen" },
  { t: lunak4 + 0.1, names: "soft" },
  { t: tekanannya, names: "" },
  { t: pemberat5, names: "weight" },
  { t: lewat, names: "" },
  { t: katup + 0.3, names: "safety" },
  { t: selama, names: "" },
  { t: pengunci, names: "lock" },
  { t: sebelum, names: "" },
];
// "Cek sebelum beli": the three parts tick on as they are counted, each tinted in the drawing as it ticks.
const checklist = {
  title: "Cek sebelum beli",
  items: ["Pemberat", "Katup pengaman", "Pengunci tutup"],
  keys: [{ t: 0, n: 0 }, { t: cek, n: 1 }, { t: tiga + 0.25, n: 2 }, { t: pengaman7 + 0.25, n: 3 }, { t: jangan + 0.3, n: 0 }],
};
const guides = [
  { t: 0, name: "100" },
  { t: prestoEnd, name: "120" },
  { t: kita, name: "100" },
  { t: titik, name: "120" },
  { t: mampet, name: "" },
  { t: selama, name: "100" },
  { t: sebelum, name: "120" },
];

// Hits: punch-in, shake (7.5/9.2 Hz in the kit) and flash, in time order.
const h1 = hit(pssst1, { punch: 0.08, shake: 0.03, decay: 0.18, flash: 1.0 });
const h2 = hit(pssst2, { punch: 0.14, shake: 0.04, decay: 0.24, flash: 1.4 });
const h3 = hit(buka, { punch: 0.06, shake: 0.022, decay: 0.16, flash: 0.8 });
const punch = [{ t: 0, v: 0 }, ...h1.punch, ...h2.punch, ...h3.punch];
const shake = [h1.shake, h2.shake, { t: mampet, a: 0.014, decay: 0.16 }, h3.shake].sort((a, b) => a.t - b.t);
const pulse = (t0, v, len = 0.35) => [{ t: t0 - 0.01, v: 0, ease: "hold" }, { t: t0 + 0.03, v, ease: "linear" }, { t: t0 + len, v: 0 }];
const flash = [{ t: 0, v: 0 }, ...h1.flash, ...pulse(kita, 1.3, 0.32), ...h2.flash, ...h3.flash, ...pulse(paksa, 0.6, 0.3)];
const endCard = [{ t: 0, v: 0 }];

// Sound: an open boil, the lid's thunk, the weight's hiss and rattle, the safety valve's hiss, the pin's klik.
const sfx = [
  { t: 0, kind: "room", until: duration, gain: 0.45 },
  { t: 0, kind: "boil", until: prestoEnd, gain: 0.22 },
  { t: masuk, kind: "whoosh", dur: 0.5, gain: 0.25 },
  { t: prestoEnd - 0.02, kind: "thunk", gain: 0.9 },
  { t: pssst1 - 0.02, kind: "hiss", dur: 0.9, gain: 0.55 },
  { t: pssst1, kind: "rattle", dur: 1.1, rate: 8, gain: 0.35 },
  { t: lunak1 - 0.05, kind: "whoosh", dur: 0.7, gain: 0.25 },
  { t: kita - 0.3, kind: "whoosh", dur: 0.6, gain: 0.35 },
  { t: bedah, kind: "whoosh", dur: 0.8, gain: 0.32 },
  { t: bedah + 0.02, kind: "snap", gain: 0.3 },
  { t: kita, kind: "boil", until: rapat, gain: 0.22 },
  { t: presto3, kind: "whoosh", dur: 0.6, gain: 0.2 },
  { t: rapat - 0.02, kind: "thunk", gain: 1.0 },
  { t: tekanan3, kind: "riser", until: sekitar3 + 0.4, gain: 0.08 },
  { t: lunak4 - 0.5, kind: "whoosh", dur: 0.7, gain: 0.25 },
  { t: lewat, kind: "riser", until: pssst2 - 0.05, gain: 0.16 },
  { t: pssst2 - 0.02, kind: "hiss", dur: 1.6, gain: 0.75 },
  { t: pssst2, kind: "rattle", dur: 2.4, rate: 8.5, gain: 0.45 },
  { t: pssst2 + 0.01, kind: "impact", gain: 0.45 },
  { t: kalau, kind: "riser", until: buka - 0.05, gain: 0.15 },
  { t: mampet - 0.1, kind: "snap", gain: 0.4 },
  { t: mampet, kind: "buzz", until: buka, gain: 0.12 },
  { t: buka - 0.02, kind: "hiss", dur: 1.4, gain: 0.6 },
  { t: buka, kind: "relay", gain: 0.25 },
  { t: naik6 + 0.1, kind: "klik", pitch: 1.2, gain: 0.55 },
  { t: tutup6, kind: "press", gain: 0.6 },
  { t: cek, kind: "klik", pitch: 1.4, gain: 0.3 },
  { t: tiga, kind: "klik", pitch: 1.5, gain: 0.3 },
  { t: pengaman7, kind: "klik", pitch: 1.6, gain: 0.3 },
  { t: jangan, kind: "whoosh", dur: 0.6, gain: 0.25 },
  { t: paksa - 0.01, kind: "press", gain: 0.55 },
  { t: duration - 0.5, kind: "whoosh", dur: 0.55, gain: 0.24 },
];
const bed = { pad: 0.4, groove: 0.4, arp: 0.2, duck: 0.42, fadeIn: 0.05, from: 0.05, dropFrom: lewat, dropTo: pssst2 + 0.45 };

const timeline = {
  narration, duration, fps: 30, beats,
  run: runs, sim, lid, xray, soft, clog, open, flame, steamGain, lapses,
  view, focus, titles, modes, stamps, tags, tagList, checklist, guides, punch, shake, flash, endCard, sfx, bed,
  spark: { w: 170, h: 52, lo: 90, hi: 134, end: 7200, guides: [{ value: 100, name: "100", label: "100" }, { value: 120, name: "120", label: "120" }] },
  marks: { masuk, pssst1, lunak1, kita, rapat, tekanan3, dua4, lunak4, tekanannya, lewat, pssst2, mampet, buka, selama, naik6, sebelum, jangan, paksa, bukan, kalau8 },
  boxes: { whole, pot, fish, weightBox, safetyBox, lockBox, rimBox, potTop, potCheck, handleBox },
};
writeFileSync(join(HERE, "timeline.json"), JSON.stringify(timeline, null, 1));
console.log("duration", duration, "s · weight lifts at sim", LIFT, "· bones soft at sim", SOFT, "· clog valve opens at", CLOG_OPEN());
console.log("marks", Object.fromEntries(Object.entries(timeline.marks).map(([k, v]) => [k, +v.toFixed(2)])));
