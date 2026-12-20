// Motor matic film timeline (v6, plain words): every key hangs off a spoken word of the one-take narration.
//   node film/timeline.mjs  ->  film/timeline.json (then node build.mjs writes film/film.html)
// Story in three shots: (1) a split screen, a motor bebek's gear pedal in a card on top (the rider's toe clicking
// up two gears, "cetek, cetek") over the BeAT parked below; (2) on "Motor matic?" the card slides away and the
// BeAT takes the frame, where that pedal would be is struck out, it pulls away, "ngeeeng"; "Kita bedah" pushes
// into the CVT cover and cuts to (3) the cutaway: two pulleys and a belt; pulling away the belt runs small in
// front and big behind (like first gear); the six rollers fly out and squeeze the slanted front pulley so the
// belt climbs, and since it cannot stretch it sinks behind, the spring giving way (like top gear); the revs
// hold while the speed climbs; "Beda sama..." brings back the split screen, so the loop restarts there.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNarration, shrink, hit } from "../kit/film-timeline.mjs";
import { BEAT, simulate, launch, at as sample } from "../model.mjs";
import { FD, FR, FW, pt } from "../parts.mjs";
import { boxOf, PS } from "../view.mjs";
import { SCOOTER_POINTS } from "../exterior.mjs";
import { iso } from "../kit/iso-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ASPECT = 540 / 460;
const { beats, B, word, narration } = loadNarration(ROOT, { firstWordAt: 0.25 });
const run = simulate(BEAT, launch(1), 40);
const duration = +(B.b8.speechEnd + 0.3).toFixed(2);

// Model moments: throttle at sim 1.0; the clutch locks; the belt starts to climb.
const GO = 1.0;
const LOCK = run.find((r) => r.locked).t;
const SHIFT = run.find((r) => r.x > 0.005).t;
const simAtX = (x) => run.find((r) => r.t > SHIFT && r.x >= x).t;

const w = (id, text, nth = 0, d = 0) => word(id, text, nth).start + d;
const end = (id, text, nth = 0) => word(id, text, nth).end;
// b0: the bebek
const bebek = w("b0", "bebek");
const oper = w("b0", "oper");
const cetek1 = w("b0", "cetek");
const cetek2 = w("b0", "cetek", 1);
// b1: the matic
const matic = B.b1.at;
const pedal = w("b1", "pedal");
const gas = w("b1", "gas");
const ngeng = w("b1", "ngeeeng");
const kok = w("b1", "kok");
const kita = w("b1", "kita");
const bedah = w("b1", "bedah");
// b2: two pulleys and a belt
const b2 = B.b2.at;
const dua = w("b2", "dua");
const disambung = w("b2", "disambung");
const puliD = w("b2", "puli", 1);
const puliB = w("b2", "puli", 2);
const roda = w("b2", "roda");
// b3: pulling away
const pas = B.b3.at;
const depan3 = w("b3", "depan");
const kecil3 = w("b3", "kecil");
const besar3 = w("b3", "besar");
const gigi1 = w("b3", "gigi");
const kuat = end("b3", "kuat");
// b4: the rollers
const makin = B.b4.at;
const enam = w("b4", "enam");
const roller4 = w("b4", "roller");
const kelempar = w("b4", "kelempar");
const komidi = w("b4", "komidi");
const rollerIni = w("b4", "roller", 1);
const ngerapatin = w("b4", "ngerapatin");
// b5: slanted faces, the belt climbs; it cannot stretch, so it sinks behind
const b5 = B.b5.at;
const pulinya = B.b5.speechStart;
const jadi5 = w("b5", "jadi");
const naik = w("b5", "naik");
const lingkaran = w("b5", "lingkarannya");
const membesar = end("b5", "membesar");
const molor = w("b5", "molor");
const belakang5 = w("b5", "belakang");
const turun = w("b5", "turun");
const ngalah = w("b5", "ngalah");
// b6: like top gear
const b6 = B.b6.at;
const besar6 = w("b6", "besar");
const kecil6 = w("b6", "kecil");
const gigi4 = w("b6", "gigi");
const mulus = w("b6", "mulus");
const tanpa = w("b6", "tanpa");
// b7: the revs hold
const makanya = B.b7.at;
const suara = w("b7", "suara");
const nahan = w("b7", "nahan");
const motornya = w("b7", "motornya");
// b8: and back to the bebek
const giginya = B.b8.at;
const beda = w("b8", "beda");

// ---------------------------------------------------------------- cameras
const ring = (F, s, r, n = 24) => Array.from({ length: n }, (_, i) => pt(F, s, r, (i / n) * 360));
const nudge = (b, f = 0.05) => [+(b[0] + b[2] * f).toFixed(2), b[1], b[2], b[3]];
const scooterBox = boxOf(SCOOTER_POINTS, ASPECT, 0.0, PS);
// For the split screen: the same scooter, smaller, in the lower part of the band (the inset covers the top).
const splitBox = (() => {
  const flat = SCOOTER_POINTS.map((p) => iso(p, PS));
  const xs = flat.map((p) => p[0]);
  const ys = flat.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const h = (Math.max(...ys) - Math.min(...ys)) * 1.78;
  // a little right of centre, so the MOTOR MATIC chip clears the left mirror
  return [+(cx - (h * ASPECT) * 0.545).toFixed(2), +(cy - 0.64 * h).toFixed(2), +(h * ASPECT).toFixed(2), +h.toFixed(2)];
})();
const coverBox = boxOf([...ring(FD, 40, 84), ...ring(FR, 40, 90)], ASPECT, 0.12, PS);
const drive = nudge(boxOf([...ring(FD, -50, 56), ...ring(FD, 28, 56)], ASPECT, 0.06), 0.04);
const rollers = nudge(boxOf([pt(FD, -40, 0, 0), pt(FD, -30, 52, 60), pt(FD, -30, 52, 120), pt(FD, -30, 52, 180), pt(FD, 10, 30, 120)], ASPECT, 0.16), 0.04);
const driven = nudge(boxOf([...ring(FR, -20, 70), ...ring(FR, 100, 62)], ASPECT, 0.04), 0.04);
const both = nudge(boxOf([...ring(FD, -50, 60), ...ring(FR, 100, 66), ...ring(FR, -20, 72)], ASPECT, 0.03), 0.03);
const whole = nudge(boxOf([...ring(FD, 20, 84), ...ring(FD, -60, 84), ...ring(FR, 100, 62), ...ring(FR, -60, 90), pt(FW, 0, 259, 70)], ASPECT, 0.06), 0.0);

const view = [
  // split screen: the bebek's pedal in the inset above, the BeAT below; on "Motor matic?" the BeAT takes over
  { t: 0, box: splitBox },
  { t: matic - 0.05, box: shrink(splitBox, 0.98), ease: "linear" },
  { t: matic + 0.45, box: scooterBox },
  { t: ngeng, box: shrink(scooterBox, 0.97), ease: "linear" },
  { t: kita - 0.05, box: shrink(scooterBox, 0.95), ease: "linear" },
  { t: b2 - 0.02, box: coverBox },
  { t: b2, box: both, ease: "hold" },
  { t: puliD, box: shrink(both, 0.97), ease: "linear" },
  { t: pas, box: shrink(both, 0.95), ease: "linear" },
  { t: kuat, box: shrink(both, 0.93), ease: "linear" },
  { t: makin + 0.4, box: drive },
  { t: enam + 0.5, box: rollers },
  { t: komidi, box: shrink(rollers, 0.95), ease: "linear" },
  { t: rollerIni + 0.3, box: drive },
  { t: lingkaran, box: shrink(drive, 0.95), ease: "linear" },
  { t: molor, box: both },
  { t: belakang5 + 0.3, box: driven },
  { t: ngalah + 0.3, box: shrink(driven, 0.96), ease: "linear" },
  { t: b6 + 0.3, box: both },
  { t: w("b6", "gigi") - 0.05, box: shrink(both, 0.97), ease: "linear" },
  { t: w("b6", "gigi") + 0.35, box: shrink(both, 0.9) },
  { t: makanya - 0.02, box: shrink(both, 0.88), ease: "linear" },
  // "Makanya": back outside, the BeAT riding off while the revs hold and the speed climbs
  { t: makanya, box: shrink(scooterBox, 1.04), ease: "hold" },
  { t: beda - 0.02, box: shrink(scooterBox, 0.94), ease: "linear" },
  // back to the split screen: the loop starts on this frame
  { t: beda + 0.4, box: splitBox },
  { t: duration, box: splitBox, ease: "linear" },
];

// ---------------------------------------------------------------- model time
// Idle until "gas", then the pull-away in real time. Inside, idle again for the tour, then pulling away
// slowly (the belt still low: like first gear), then from "Makin" the belt's climb spread evenly to "besar"
// (slow motion, labelled), and "Makanya" replays the pull-away in real time so the revs visibly hold.
const xFrom = makin + 0.2;
const xTo = besar6 + 0.2;
const sim = [
  { t: 0, s: 0.05 },
  { t: gas - 0.05, s: GO - 0.02, ease: "linear" },
  { t: b2 - 0.001, s: GO - 0.02 + (b2 - 0.001 - (gas - 0.05)), ease: "linear" },
  { t: b2, s: 0.05, ease: "hold" },
  { t: pas - 0.05, s: GO - 0.04, ease: "linear" },
  { t: xFrom, s: SHIFT, ease: "linear" },
];
for (let i = 1; i <= 20; i++) {
  const f = i / 20;
  sim.push({ t: +(xFrom + (xTo - xFrom) * f).toFixed(3), s: +simAtX(Math.min(0.995, 0.995 * f)).toFixed(3), ease: "linear" });
}
sim.push({ t: mulus, s: +simAtX(0.9995).toFixed(3), ease: "linear" });
sim.push({ t: makanya - 0.001, s: +simAtX(0.9995).toFixed(3), ease: "linear" });
// the replay joins the pull-away just as the revs settle, so they hold through "nahan" while the speed climbs
const REPLAY = GO + 1.9;
sim.push({ t: makanya, s: REPLAY, ease: "hold" });
sim.push({ t: duration, s: REPLAY + (duration - makanya), ease: "linear" });

// ---------------------------------------------------------------- what the page shows
const inset = [{ t: 0, v: 1 }, { t: matic - 0.05, v: 1, ease: "hold" }, { t: matic + 0.3, v: 0 }, { t: beda - 0.05, v: 0, ease: "hold" }, { t: beda + 0.3, v: 1 }];
// While the split screen is up the caption sits in the free band under the title (the readout is hidden), so it
// covers neither bike; over the whole BeAT it sits lower (650, still in the safe zone) so the struck-out pedal
// stays clear; inside it is back at 592. Each move happens as the caption text changes, never under a caption.
const capTop = [
  { t: 0, v: 182 },
  { t: matic - 0.02, v: 650, ease: "hold" },
  { t: B.b2.speechStart - 0.03, v: 592, ease: "hold" },
  { t: beda - 0.02, v: 182, ease: "hold" },
];
const hud = [{ t: 0, v: 0 }, { t: matic - 0.01, v: 0, ease: "hold" }, { t: matic, v: 1, ease: "hold" }, { t: beda - 0.01, v: 1, ease: "hold" }, { t: beda, v: 0, ease: "hold" }];
// The toe presses the pedal's front pad twice; the stamp shows the gear it reached.
const tap = (t0) => [{ t: t0 - 0.13, v: 0, ease: "hold" }, { t: t0 - 0.03, v: 1 }, { t: t0 + 0.09, v: 1, ease: "hold" }, { t: t0 + 0.3, v: 0 }];
const press = [{ t: 0, v: 0 }, ...tap(cetek1), ...tap(cetek2)];
// Speed streaks behind the scooter: after "ngeeeng" in the hook, and all through "Makanya".
const speed = [{ t: 0, v: 0 }, { t: ngeng - 0.05, v: 0, ease: "hold" }, { t: ngeng + 0.3, v: 1 }, { t: kita - 0.1, v: 1, ease: "hold" }, { t: kita + 0.3, v: 0 }, { t: makanya - 0.01, v: 0, ease: "hold" }, { t: makanya + 0.4, v: 1 }, { t: beda - 0.05, v: 1, ease: "hold" }, { t: beda + 0.25, v: 0 }];
// The BeAT's struck-out pedal shows from the first frame (the split screen's contrast) and pops on "pedal".
const ghostPedal = [{ t: 0, v: 1 }, { t: kok, v: 1, ease: "hold" }, { t: kok + 0.3, v: 0 }, { t: beda - 0.05, v: 0, ease: "hold" }, { t: beda + 0.3, v: 1 }];
const ghostPulse = [{ t: 0, v: 0 }, { t: pedal - 0.05, v: 0, ease: "hold" }, { t: pedal + 0.1, v: 1 }, { t: pedal + 0.55, v: 0 }];
const focus = [
  { t: 0, part: "" },
  { t: oper, part: "gear-pedal" },
  { t: matic, part: "" },
  { t: dua, part: "front-pulley rear-pulley" },
  { t: disambung, part: "belt" },
  { t: puliD, part: "front-pulley" },
  { t: puliB, part: "rear-pulley" },
  { t: pas, part: "" },
  { t: enam, part: "roller" },
  { t: rollerIni, part: "front-pulley" },
  { t: naik, part: "belt" },
  { t: belakang5, part: "rear-pulley" },
  { t: ngalah, part: "rear-pulley spring" },
  { t: b6, part: "" },
];
// Yellow rings trace the circle the belt rides on each pulley while its size is the point.
const rings = [{ t: 0, v: 0 }, { t: depan3 - 0.1, v: 0, ease: "hold" }, { t: depan3 + 0.2, v: 1 }, { t: kuat + 0.3, v: 1, ease: "hold" }, { t: makin + 0.3, v: 0 }, { t: lingkaran - 0.2, v: 0, ease: "hold" }, { t: lingkaran + 0.1, v: 1 }, { t: ngalah + 0.6, v: 1, ease: "hold" }, { t: b6 + 0.1, v: 1 }, { t: mulus, v: 1, ease: "hold" }, { t: makanya, v: 0 }];
// The side view of the slanted pulley halves: on "Pulinya kan miring", squeezed on "jadi belt kedorong naik".
const card = [{ t: 0, v: 0 }, { t: pulinya - 0.15, v: 0, ease: "hold" }, { t: pulinya + 0.1, v: 1 }, { t: lingkaran + 0.4, v: 1, ease: "hold" }, { t: membesar + 0.15, v: 0 }];
const squeeze = [{ t: 0, v: 0 }, { t: jadi5, v: 0, ease: "hold" }, { t: lingkaran + 0.1, v: 1 }];
const clock = [{ t: 0, kind: "kmh" }, { t: depan3 - 0.1, kind: "ratio" }, { t: makin, kind: "kmh" }, { t: b6, kind: "ratio" }, { t: makanya, kind: "kmh" }];
const ghost = [{ t: 0, v: 0 }, { t: enam - 0.1, v: 0, ease: "hold" }, { t: enam + 0.25, v: 1 }, { t: kelempar, v: 1, ease: "hold" }, { t: kelempar + 0.4, v: 0 }];
const force = [{ t: 0, v: 0 }, { t: kelempar - 0.2, v: 0, ease: "hold" }, { t: kelempar + 0.3, v: 1 }, { t: ngerapatin + 0.5, v: 1, ease: "hold" }, { t: ngerapatin + 0.9, v: 0 }];
const titles = [
  { t: 0, text: "Kok motor matic nggak pernah *oper gigi*?" },
  { t: b2 + 0.05, text: "Di dalam CVT: *dua puli* + belt" },
  { t: pas + 0.05, text: "Mulai jalan: depan *kecil*, belakang *besar*" },
  { t: makin + 0.05, text: "Makin kencang, *6 roller* kelempar" },
  { t: b5 + 0.05, text: "Puli *miring*: belt *naik* di depan" },
  { t: molor - 0.1, text: "Panjang belt tetap: di belakang *turun*" },
  { t: b6 + 0.05, text: "Depan *besar*, belakang *kecil*: *gigi atas*" },
  { t: makanya + 0.05, text: "Gas pol: mesin *nahan*, motor makin kencang" },
  { t: giginya + 0.05, text: "Giginya *pindah sendiri*" },
  { t: beda, text: "Kok motor matic nggak pernah *oper gigi*?" },
];
// The mode chip says when the film runs slower than life.
const modes = [
  { t: 0, text: "", kind: "ok" },
  { t: matic, text: "STASIONER", kind: "ok" },
  { t: gas + 0.05, text: "GAS POL", kind: "hot" },
  { t: b2, text: "STASIONER", kind: "ok" },
  { t: pas, text: "GAS POL", kind: "hot" },
  { t: pas + 0.3, text: "GERAK LAMBAT", kind: "warn" },
  { t: makanya, text: "GAS POL", kind: "hot" },
  { t: beda, text: "", kind: "ok" },
];
const stamps = [
  { t: cetek1, size: 0.9, text: "GIGI 2", x: 70, y: 38, dur: cetek2 - cetek1 },
  { t: cetek2, size: 0.9, text: "GIGI 3", x: 70, y: 38, dur: matic - cetek2 },
  { t: ngeng + 0.05, size: 1.0, text: "NGEEENG!", x: 52, y: 50 },
  { t: w("b3", "kayak"), size: 0.8, text: "≈ GIGI 1", kind: "info", x: 50, y: 38 },
  { t: w("b6", "kayak"), size: 0.8, text: "≈ GIGI 4", kind: "info", x: 50, y: 38 },
];
const tagList = [
  { name: "frontPulley", label: "← PULI DEPAN" },
  { name: "rearPulley", label: "PULI BELAKANG →" },
  { name: "ringFrontSmall", label: "← KECIL" },
  { name: "ringRearBig", label: "BESAR →" },
  { name: "ringFrontBig", label: "← BESAR" },
  { name: "ringRearSmall", label: "KECIL →" },
  { name: "roller", label: "ROLLER →" },
  { name: "belt", label: "BELT →" },
  { name: "beltRear", label: "← BELT" },
  { name: "spring", label: "PER CVT →" },
];
const tags = [
  { t: 0, names: "" },
  { t: puliD, names: "frontPulley" },
  { t: puliB, names: "rearPulley" },
  { t: roda + 0.6, names: "" },
  { t: kecil3 - 0.1, names: "ringFrontSmall" },
  { t: besar3 - 0.1, names: "ringFrontSmall ringRearBig" },
  { t: kuat + 0.2, names: "" },
  { t: roller4, names: "roller" },
  { t: kelempar + 0.6, names: "" },

  { t: turun - 0.1, names: "beltRear" },
  { t: ngalah - 0.2, names: "beltRear spring" },
  { t: b6, names: "" },
  { t: besar6 - 0.1, names: "ringFrontBig" },
  { t: kecil6 - 0.1, names: "ringFrontBig ringRearSmall" },
  { t: mulus, names: "" },
];
const guides = [
  { t: 0, name: "" },
  { t: matic, name: "1700" },
  { t: gas + 0.3, name: "" },
  { t: b2, name: "1700" },
  { t: pas + 0.4, name: "" },
  { t: suara, name: "nahan" },
  { t: giginya, name: "" },
];

const t1 = hit(cetek1 - 0.02, { punch: 0.04, shake: 0.012, decay: 0.12, flash: 0 });
const t2 = hit(cetek2 - 0.02, { punch: 0.04, shake: 0.012, decay: 0.12, flash: 0 });
const h1 = hit(ngeng + 0.05, { punch: 0.1, shake: 0.03, decay: 0.2, flash: 1.0 });
const h4 = hit(w("b6", "gigi"), { punch: 0.07, shake: 0.02, decay: 0.18, flash: 0.5 });
const punch = [{ t: 0, v: 0 }, ...t1.punch, ...t2.punch, ...h1.punch, ...h4.punch];
const shake = [t1.shake, t2.shake, h1.shake, h4.shake, { t: kelempar + 0.2, a: 0.01, decay: 0.15 }];
const pulse = (t0, v, len = 0.35) => [{ t: t0 - 0.01, v: 0, ease: "hold" }, { t: t0 + 0.03, v, ease: "linear" }, { t: t0 + len, v: 0 }];
const flash = [{ t: 0, v: 0 }, ...h1.flash, ...pulse(b2, 1.3, 0.4), ...h4.flash];
const endCard = [{ t: 0, v: 0 }];

// ---------------------------------------------------------------- sound
// The bebek's engine screams up to each shift and drops as the gear goes in; the matic's follows the model's
// revs frame by frame (mix.py "engine"), louder in the hook and when the revs hold, quieter under the tour.
const bebekCurve = [
  [0, 5600, 1, 30, 0.85],
  [cetek1 - 0.04, 7700, 1, 40, 0.95],
  [cetek1 + 0.06, 5500, 0.3, 40, 0.8],
  [cetek1 + 0.16, 5700, 1, 41, 0.9],
  [cetek2 - 0.04, 7300, 1, 48, 0.95],
  [cetek2 + 0.06, 5600, 0.3, 48, 0.8],
  [cetek2 + 0.16, 5800, 1, 49, 0.9],
  [matic + 0.3, 6600, 1, 54, 0.6],
];
const level = (t) => (t < gas ? 0.45 : t < b2 ? 1 : t < pas ? 0.4 : t < makanya ? 0.5 : t < beda ? 1 : 0.5);
const curve = [];
for (let t = matic - 0.1; t <= duration + 0.3; t += 0.02) {
  const s = interpolate(sim, Math.min(t, duration));
  const st = sample(run, s);
  curve.push([+t.toFixed(2), +st.rpm.toFixed(0), +st.throttle.toFixed(2), +st.kmh.toFixed(1), level(t)]);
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
const sfx = [
  { t: 0, kind: "room", until: duration, gain: 0.35 },
  { t: 0, kind: "engine", until: matic + 0.25, curve: bebekCurve, gain: 0.5 },
  { t: cetek1 - 0.02, kind: "thunk", gain: 0.55 },
  { t: cetek1 - 0.02, kind: "klik", pitch: 0.7, gain: 0.35 },
  { t: cetek2 - 0.02, kind: "thunk", gain: 0.55 },
  { t: cetek2 - 0.02, kind: "klik", pitch: 0.75, gain: 0.35 },
  { t: matic - 0.08, kind: "whoosh", dur: 0.5, gain: 0.25 },
  { t: matic - 0.1, kind: "engine", until: duration + 0.3, curve, gain: 0.5 },
  { t: pedal + 0.05, kind: "snap", gain: 0.3 },
  { t: ngeng + 0.05, kind: "impact", gain: 0.4 },
  { t: kita - 0.05, kind: "riser", until: b2, gain: 0.25 },
  { t: b2 - 0.03, kind: "snap", gain: 0.4 },
  { t: puliD - 0.05, kind: "whoosh", dur: 0.5, gain: 0.15 },
  { t: makin + 0.3, kind: "whoosh", dur: 0.6, gain: 0.22 },
  { t: enam, kind: "klik", pitch: 1.3, gain: 0.25 },
  { t: pulinya - 0.1, kind: "whoosh", dur: 0.5, gain: 0.2 },
  { t: molor - 0.05, kind: "whoosh", dur: 0.6, gain: 0.2 },
  { t: b6 + 0.2, kind: "whoosh", dur: 0.6, gain: 0.2 },
  { t: w("b6", "gigi") - 0.02, kind: "impact", gain: 0.3 },
  { t: w("b6", "gigi") - 0.3, kind: "riser", until: w("b6", "gigi"), gain: 0.18 },
  { t: makanya - 0.08, kind: "whoosh", dur: 0.8, gain: 0.3 },
  { t: beda - 0.25, kind: "whoosh", dur: 0.5, gain: 0.25 },
];
const bed = { pad: 0.38, groove: 0.42, arp: 0.24, duck: 0.4, fadeIn: 0.05, from: 0.05 };

const timeline = {
  narration, duration, fps: 30, beats,
  sim, force, clock, ghost, hud, inset, capTop, press, ghostPedal, ghostPulse, rings, card, squeeze, speed,
  view, focus, titles, modes, stamps, tags, tagList, guides, punch, shake, flash, endCard, sfx, bed,
  spark: { w: 170, h: 52, lo: 0, hi: 8000, end: 9, guides: [{ value: 1700, name: "1700", label: "1.700" }, { value: 6600, name: "nahan", label: "nahan" }] },
  marks: { bebek, oper, cetek1, cetek2, matic, pedal, gas, ngeng, kita, b2, puliD, puliB, pas, kecil3, besar3, makin, enam, kelempar, rollerIni, pulinya, naik, lingkaran, molor, turun, ngalah, b6, besar6, kecil6, gigi4, makanya, nahan, giginya, beda },
  model: { GO, LOCK, SHIFT },
};
writeFileSync(join(HERE, "timeline.json"), JSON.stringify(timeline));
console.log("duration", duration, "· model", timeline.model);
console.log("marks", Object.fromEntries(Object.entries(timeline.marks).map(([k, v]) => [k, +v.toFixed(2)])));
