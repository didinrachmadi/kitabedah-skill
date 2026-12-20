// MCB "jeglek" film timeline (v2): every key hangs off a spoken word of the one-take narration.
//   node film/timeline.mjs  ->  film/timeline.json (then node build.mjs writes film/film.html)
// Story: the hook switches the three appliances on as they are named and trips at the spoken "jeglek";
// "Kita bedah" switches it back on; the bimetal explainer; the same load again with its numbers; a few
// minutes of overload in time-lapse to the real jeglek and the arc dying in the chute; the short circuit in
// slow motion with a millisecond clock; the punchline on the opening frame so the loop closes.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNarration, shrink } from "../kit/film-timeline.mjs";
import { simulate } from "../model.mjs";
import { boxOf } from "../view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ASPECT = 540 / 420;
const { beats, B, word, narration } = loadNarration(ROOT, { firstWordAt: 0.2 });
const run = simulate();
const TRIP = run.trippedAt;
const TOUCH = run.rows.find((r) => r.bend >= 0.85).t;
const duration = +(B.b7.speechEnd + 0.3).toFixed(2);

// Spoken moments.
const at = (id, text, nth = 0, d = 0) => word(id, text, nth).start + d;
const magic = at("b0", "magic");
const setrika = at("b0", "setrika");
const dispenser = at("b0", "dispenser");
const jeglek1 = at("b0", "jeglek");
const resetAt = at("b1", "kita");
const rumah = at("b2", "rumah");
const semua = at("b2", "semua");
const ini = at("b3", "ini");
const dua = at("b3", "dua");
const direkatkan = at("b3", "direkatkan");
const panas = at("b3", "panas");
const satu = at("b3", "satu");
const melengkung = at("b3", "melengkung");
const tiga = at("b4", "tiga");
const alat = at("b4", "alat");
const tadi = at("b4", "tadi");
const lewat = at("b4", "lewat");
const makin = at("b5", "makin");
const beberapa = at("b5", "beberapa");
const mendorong = at("b5", "mendorong");
const tuas = at("b5", "tuas");
const jeglek2 = at("b5", "jeglek");
const pegas = at("b5", "pegas");
const apinya = at("b5", "apinya");
const reset2 = B.b6.speechStart - 0.02;
const shortAt = word("b6", "korsleting").end + 0.03;
const kumparan = at("b6", "kumparan");
const strikeAt = at("b6", "menyentak", 0, 0.04);
const magTrip = strikeAt + 0.05;
const jadi = B.b7.speechStart;
const justru = at("b7", "justru");

// Camera boxes. nudge shifts a box right so the drawing sits left, clear of the like/comment rail.
const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
const nudge = (b, f = 0.05) => [+(b[0] + b[2] * f).toFixed(2), b[1], b[2], b[3]];
const whole = nudge(boxOf([...box(0, 0, -14, 136, 35, 194), [-15, -20, 120]], ASPECT, 0.03));
const hook = nudge(boxOf(box(44, 8, 40, 150, 27, 126), ASPECT, 0.05), 0.07);
const trip = nudge(boxOf(box(72, 11, 38, 108, 28, 104), ASPECT, 0.06));
const bimetal = boxOf(box(66, 9, 30, 96, 28, 80), ASPECT, 0.08);
const front = nudge(boxOf(box(132, 0, 50, 140, 35, 132), ASPECT, 0.1), 0.08);
const arcView = boxOf(box(4, 6, 80, 92, 30, 126), ASPECT, 0.05);
const chuteView = nudge(boxOf(box(4, 6, 80, 62, 30, 122), ASPECT, 0.06), -0.2);
const shortBox = boxOf(box(4, 6, 80, 90, 30, 158), ASPECT, 0.04);

const view = [
  { t: 0, box: shrink(hook, 1.05) },
  { t: jeglek1, box: shrink(hook, 0.97), ease: "linear" },
  { t: resetAt - 0.05, box: shrink(hook, 0.95), ease: "linear" },
  { t: resetAt + 0.6, box: whole },
  { t: rumah + 0.6, box: front },
  { t: semua - 0.05, box: shrink(front, 0.95), ease: "linear" },
  { t: semua + 0.55, box: whole },
  { t: ini + 0.45, box: bimetal },
  { t: B.b3.speechEnd, box: shrink(bimetal, 0.86), ease: "linear" },
  { t: tiga + 0.5, box: whole },
  { t: B.b4.speechEnd, box: shrink(whole, 0.93), ease: "linear" },
  { t: makin + 0.4, box: trip },
  { t: jeglek2, box: shrink(trip, 0.84), ease: "linear" },
  { t: jeglek2 + 0.3, box: shrink(trip, 0.84), ease: "hold" },
  { t: pegas + 0.55, box: arcView },
  { t: apinya + 0.3, box: chuteView },
  { t: reset2, box: shrink(chuteView, 0.95), ease: "linear" },
  { t: reset2 + 0.45, box: shortBox },
  { t: strikeAt, box: shrink(shortBox, 0.9), ease: "linear" },
  { t: jadi - 0.05, box: shrink(shortBox, 0.86), ease: "linear" },
  { t: jadi + 0.6, box: whole },
  { t: justru, box: shrink(whole, 0.96), ease: "linear" },
  { t: duration, box: shrink(hook, 1.05) },
];

// Model time: the appliances switch on as they are named, then the overload runs to the trip.
const bendAt = (s) => run.rows[Math.min(run.rows.length - 1, Math.round(s / run.dt))].bend;
const simAtBend = (b) => (b >= 1 ? TRIP - 0.01 : run.rows.find((r) => r.bend >= b).t);
function steadyBend(t0, s0, t1, b1, n = 6) {
  const b0 = bendAt(s0);
  return Array.from({ length: n }, (_, i) => {
    const f = (i + 1) / n;
    return { t: +(t0 + (t1 - t0) * f).toFixed(3), s: simAtBend(b0 + (b1 - b0) * f), ease: "linear" };
  });
}
const appliances = (t0, t1, t2) => [{ t: t0, s: 30.05, ease: "linear" }, { t: t1, s: 75.05, ease: "linear" }, { t: t2, s: 120.05, ease: "linear" }];
const magicOn = magic + 0.05;
const setrikaOn = setrika + 0.05;
const dispenserOn = dispenser + 0.05;
const magic2 = tiga + 0.05;
const setrika2 = alat + 0.05;
const dispenser2 = tadi + 0.05;
const sim = [
  { t: 0, s: 0 },
  ...appliances(magicOn, setrikaOn, dispenserOn),
  { t: jeglek1 - 0.03, s: TRIP - 0.01, ease: "linear" },
  { t: resetAt - 0.001, s: TRIP + 6, ease: "linear" },
  { t: resetAt, s: 0, ease: "hold" },
  { t: magic2 - 0.25, s: 0, ease: "hold" },
  ...appliances(magic2, setrika2, dispenser2),
  { t: B.b5.speechStart, s: 122, ease: "linear" },
  ...steadyBend(B.b5.speechStart, 122, mendorong, 0.85),
  ...steadyBend(mendorong, TOUCH, jeglek2 - 0.03, 1),
  { t: reset2 - 0.001, s: TRIP + 18, ease: "linear" },
  { t: reset2, s: 0, ease: "hold" },
];
const engage = [
  { t: 0, kind: "hold", v: 1 },
  { t: jeglek1, kind: "trip", dur: 0.06 },
  { t: resetAt, kind: "reset", dur: 0.12 },
  { t: jeglek2, kind: "trip", dur: 0.06 },
  { t: reset2, kind: "reset", dur: 0.12 },
  { t: magTrip, kind: "trip", dur: 0.04 },
];
const released = [
  { t: 0, v: 0 },
  { t: jeglek1 - 0.03, v: 1, ease: "hold" },
  { t: resetAt, v: 0, ease: "hold" },
  { t: jeglek2 - 0.03, v: 1, ease: "hold" },
  { t: reset2, v: 0, ease: "hold" },
  { t: magTrip - 0.01, v: 1, ease: "hold" },
];
const arcBurst = (t0, len) => [{ t: t0, v: 0, ease: "hold" }, { t: t0 + len, v: 1, ease: "linear" }, { t: t0 + len + 0.01, v: 0, ease: "hold" }];
// The climax arc is slowed so it is still dying in the plates while "apinya dipadamkan di sini" is said.
const arc = [{ t: 0, v: 0 }, ...arcBurst(jeglek1, Math.min(0.95, resetAt - jeglek1 - 0.05)), ...arcBurst(jeglek2, Math.max(1.8, apinya + 1.05 - jeglek2)), ...arcBurst(magTrip, 0.9)];
const strike = [{ t: 0, v: 0 }, { t: strikeAt - 0.02, v: 0, ease: "hold" }, { t: magTrip + 0.05, v: 1, ease: "linear" }, { t: magTrip + 0.45, v: 1, ease: "hold" }, { t: magTrip + 0.9, v: 0 }];
const short = [{ t: 0, v: 0 }, { t: shortAt, v: 0, ease: "hold" }, { t: shortAt + 0.03, v: 1, ease: "linear" }, { t: magTrip, v: 1, ease: "hold" }, { t: magTrip + 0.01, v: 0, ease: "hold" }];
const cool = [{ t: 0, v: 0 }];
// b3: the two metals pull apart on "dua logam" and snap back on "direkatkan"; then heat bends the strip.
const split = [{ t: 0, v: 0 }, { t: dua - 0.05, v: 0, ease: "hold" }, { t: dua + 0.35, v: 1 }, { t: direkatkan, v: 1, ease: "hold" }, { t: direkatkan + 0.12, v: 0, ease: "linear" }];
const demo = [{ t: 0, v: 0 }, { t: panas - 0.05, v: 0, ease: "hold" }, { t: melengkung + 0.45, v: 0.72 }, { t: B.b3.speechEnd + 0.15, v: 0.72, ease: "hold" }, { t: tiga + 0.4, v: 0 }];
const msClock = { keys: [{ t: shortAt, v: 0 }, { t: strikeAt, v: 0.3, ease: "linear" }, { t: magTrip, v: 0.5, ease: "linear" }, { t: magTrip + 0.9, v: 2.5, ease: "linear" }], until: B.b7.at };
const lapse = { from: B.b5.speechStart - 0.05, until: jeglek2 + 0.8, s0: 120 };

// The lights dim from the hook's jeglek until "Kita bedah" switches the breaker back on; a dim, not a
// blackout, so the tripped breaker stays in view and the frame never looks paused.
// Every flicker value stays above the kit's ink step (0.58), so the title stays white while the room flickers.
const flicker = [0.9, 0.62, 0.95, 0.64, 0.88, 0.66, 0.8, 0.62].map((v, i) => ({ t: +(jeglek1 + 0.1 + i * 0.08).toFixed(3), v, ease: "linear" }));
const dark = [{ t: 0, v: 0 }, { t: jeglek1 + 0.05, v: 0, ease: "hold" }, ...flicker, { t: resetAt, v: 0.62, ease: "hold" }, { t: resetAt + 0.08, v: 0, ease: "linear" }];

const focus = [
  { t: 0, part: "bimetal" },
  { t: dispenserOn, part: "bimetal trip" },
  { t: jeglek1, part: "toggle" },
  { t: resetAt, part: "" },
  { t: ini, part: "bimetal" },
  { t: tiga, part: "" },
  { t: B.b5.speechStart, part: "bimetal" },
  { t: mendorong, part: "bimetal trip" },
  { t: jeglek2, part: "trip latch toggle" },
  { t: pegas, part: "spring arm" },
  { t: apinya, part: "" },
  { t: reset2, part: "" },
  { t: kumparan, part: "coil striker" },
  { t: magTrip + 0.3, part: "arm" },
  { t: jadi, part: "" },
];
const titles = [
  { t: 0, text: "Kenapa listrik *jeglek* kalau banyak alat nyala?" },
  { t: B.b2.at + 0.05, text: "Semua arus lewat *MCB 4 A*" },
  { t: B.b3.at + 0.05, text: "*Bimetal*: dipanasi, melengkung" },
  { t: B.b4.at + 0.05, text: "1250 W ÷ 220 V ≈ *5,7 A*" },
  { t: B.b5.at + 0.05, text: "Beberapa menit kemudian: *jeglek!*" },
  { t: B.b6.at + 0.05, text: "Korsleting? *Kumparan* menyentak" },
  { t: B.b7.at + 0.05, text: "Jeglek bukan rusak. *Dia lagi kerja.*" },
];
const modes = [
  { t: 0, text: "AMAN", kind: "ok" },
  { t: setrikaOn, text: "MEPET", kind: "warn" },
  { t: dispenserOn, text: "BEBAN LEBIH", kind: "hot" },
  { t: jeglek1, text: "PADAM", kind: "off" },
  { t: resetAt, text: "AMAN", kind: "ok" },
  { t: setrika2, text: "MEPET", kind: "warn" },
  { t: dispenser2, text: "BEBAN LEBIH", kind: "hot" },
  { t: jeglek2, text: "PADAM", kind: "off" },
  { t: reset2, text: "AMAN", kind: "ok" },
  { t: shortAt, text: "KORSLETING", kind: "hot" },
  { t: magTrip, text: "PADAM", kind: "off" },
];
const plus = (t0, t1, t2) => [
  { t: Math.max(0, t0 - 0.06), size: 0.5, text: "+ MAGIC COM", kind: "info" },
  { t: t1 - 0.04, size: 0.5, text: "+ SETRIKA", kind: "info" },
  { t: t2 - 0.04, size: 0.5, text: "+ DISPENSER", kind: "info" },
];
const stamps = [
  ...plus(magic, setrika, dispenser),
  { t: jeglek1, size: 1.0, text: "JEGLEK!" },
  ...plus(tiga, alat, tadi),
  { t: lewat, size: 0.62, text: "LEWAT BATAS!", kind: "danger" },
  { t: beberapa, size: 0.6, text: "+2 MENIT", kind: "info" },
  { t: jeglek2, size: 1.15, text: "JEGLEK!" },
  { t: shortAt, size: 0.7, text: "KORSLETING!", kind: "danger" },
];
const tagList = [
  { name: "bimetal", label: "BIMETAL →" },
  { name: "hot", label: "MEMUAI BANYAK →" },
  { name: "cold", label: "← MEMUAI SEDIKIT" },
  { name: "coil", label: "KUMPARAN →" },
  { name: "trip", label: "← TUAS PEMICU" },
  { name: "spring", label: "← PEGAS" },
  { name: "chute", label: "PEMADAM API →" },
  { name: "label", label: "← PUNYAMU BERAPA A?" },
];
const tags = [
  { t: 0, names: "" },
  { t: at("b2", "4", 0, -0.05), names: "label" },
  { t: semua, names: "" },
  { t: at("b3", "bimetal"), names: "bimetal" },
  { t: satu, names: "hot cold" },
  { t: melengkung + 0.3, names: "bimetal" },
  { t: tiga, names: "" },
  { t: B.b5.speechStart, names: "bimetal" },
  { t: tuas, names: "trip" },
  { t: jeglek2 - 0.05, names: "" },
  { t: pegas + 0.2, names: "spring" },
  { t: apinya, names: "chute" },
  { t: reset2, names: "" },
  { t: kumparan, names: "coil" },
  { t: magTrip + 0.8, names: "" },
];
const guides = [
  { t: 0, name: "" },
  { t: at("b2", "4", 0, -0.1), name: "4A" },
  { t: semua, name: "" },
  { t: lewat - 0.1, name: "4A" },
  { t: jeglek2 + 0.6, name: "" },
];

// Hits: punch-in, shake (7.5/9.2 Hz in the kit) and flash, in time order.
const punch = [
  { t: 0, v: 0 },
  { t: jeglek1 - 0.02, v: 0, ease: "hold" }, { t: jeglek1 + 0.035, v: 0.08, ease: "linear" }, { t: jeglek1 + 0.6, v: 0 },
  { t: jeglek2 - 0.02, v: 0, ease: "hold" }, { t: jeglek2 + 0.035, v: 0.14, ease: "linear" }, { t: jeglek2 + 0.7, v: 0.05 }, { t: jeglek2 + 1.3, v: 0 },
  { t: shortAt - 0.02, v: 0, ease: "hold" }, { t: shortAt + 0.035, v: 0.05, ease: "linear" }, { t: shortAt + 0.6, v: 0 },
  { t: magTrip - 0.02, v: 0, ease: "hold" }, { t: magTrip + 0.035, v: 0.08, ease: "linear" }, { t: magTrip + 0.8, v: 0 },
];
const shake = [
  { t: jeglek1, a: 0.03, decay: 0.18 },
  { t: jeglek2, a: 0.04, decay: 0.24 },
  { t: shortAt, a: 0.022, decay: 0.2 },
  { t: magTrip, a: 0.03, decay: 0.18 },
];
const pulse = (t0, v, len = 0.35) => [{ t: t0 - 0.01, v: 0, ease: "hold" }, { t: t0 + 0.03, v, ease: "linear" }, { t: t0 + len, v: 0 }];
const flash = [{ t: 0, v: 0 }, ...pulse(jeglek1, 1.1, 0.3), ...pulse(resetAt, 1.3, 0.32), ...pulse(jeglek2, 1.4, 0.4), ...pulse(reset2, 1.1, 0.22), ...pulse(shortAt, 0.9, 0.3), ...pulse(magTrip, 1.0, 0.3)];
const endCard = [{ t: 0, v: 0 }];

// Sound: a loaded hum rising with each appliance, the jeglek (latch tick + toggle slam), power dying,
// the toggle going back up, a riser into the climax, a zap for the short circuit.
const chime = (t) => ({ t: t - 0.03, kind: "relay", gain: 0.26 });
const sfx = [
  { t: 0, kind: "room", until: duration, gain: 0.5 },
  { t: 0, kind: "hum", until: magicOn, gain: 0.03 },
  chime(magic), chime(setrika), chime(dispenser),
  { t: magicOn, kind: "buzz", until: setrikaOn, gain: 0.05 },
  { t: setrikaOn, kind: "buzz", until: dispenserOn, gain: 0.08 },
  { t: dispenserOn, kind: "buzz", until: jeglek1, gain: 0.13 },
  { t: jeglek1 - 0.01, kind: "jeglek", gain: 1.25 },
  { t: jeglek1 + 0.01, kind: "snap", gain: 0.55 },
  { t: jeglek1 + 0.02, kind: "arc", dur: 0.45, gain: 0.45 },
  { t: jeglek1 + 0.06, kind: "powerdown", dur: 1.0, gain: 0.5 },
  { t: resetAt - 0.3, kind: "whoosh", dur: 0.6, gain: 0.4 },
  { t: resetAt - 0.02, kind: "press", gain: 1.0 },
  { t: resetAt + 0.05, kind: "powerup", dur: 0.7, gain: 0.3 },
  { t: resetAt + 0.2, kind: "hum", until: magic2, gain: 0.03 },
  chime(tiga), chime(alat), chime(tadi),
  { t: magic2, kind: "buzz", until: setrika2, gain: 0.05 },
  { t: setrika2, kind: "buzz", until: dispenser2, gain: 0.08 },
  { t: dispenser2, kind: "buzz", until: jeglek2, gain: 0.12 },
  { t: makin, kind: "riser", until: jeglek2 - 0.1, gain: 0.17 },
  { t: jeglek2 - 0.01, kind: "jeglek", gain: 1.45 },
  { t: jeglek2 + 0.01, kind: "snap", gain: 0.75 },
  { t: jeglek2 + 0.02, kind: "impact", gain: 0.5 },
  { t: jeglek2 + 0.03, kind: "arc", dur: 1.4, gain: 0.5 },
  { t: reset2 - 0.25, kind: "whoosh", dur: 0.5, gain: 0.3 },
  { t: reset2 - 0.02, kind: "press", gain: 0.9 },
  { t: shortAt - 0.01, kind: "arc", dur: 0.25, gain: 1.2 },
  { t: shortAt, kind: "zap", dur: 0.7, gain: 1.7 },
  { t: shortAt, kind: "drop", dur: 0.8, gain: 1.4 },
  { t: shortAt + 0.01, kind: "impact", gain: 0.8 },
  { t: shortAt + 0.05, kind: "buzz", until: magTrip, gain: 0.2 },
  { t: magTrip - 0.01, kind: "jeglek", gain: 1.15 },
  { t: duration - 0.5, kind: "whoosh", dur: 0.55, gain: 0.26 },
  { t: magTrip + 0.02, kind: "arc", dur: 0.7, gain: 0.45 },
];
const bed = { pad: 0.4, groove: 0.42, arp: 0.2, duck: 0.42, fadeIn: 0.05, from: 0.05, dropFrom: makin, dropTo: jeglek2 + 0.45 };

const timeline = {
  narration, duration, fps: 30, beats,
  sim, engage, released, arc, strike, short, cool, demo, split, msClock, lapse,
  view, dark, focus, titles, modes, stamps, tags, tagList, guides, punch, shake, flash, endCard, sfx, bed,
  spark: { w: 170, h: 52, lo: 0, hi: 7, end: Math.round(TRIP + 20), guides: [{ value: 4, name: "4A", label: "4 A" }] },
  marks: { magic, setrika, dispenser, jeglek1, resetAt, rumah, ini, tiga, makin, mendorong, jeglek2, pegas, apinya, reset2, shortAt, strikeAt, magTrip, jadi },
  boxes: { whole, hook, trip, bimetal, front, arcView, chuteView, shortBox },
};
writeFileSync(join(HERE, "timeline.json"), JSON.stringify(timeline, null, 1));
console.log("duration", duration, "s · trip at sim", TRIP, "· bar touched at sim", TOUCH);
console.log("marks", Object.fromEntries(Object.entries(timeline.marks).map(([k, v]) => [k, +v.toFixed(2)])));
