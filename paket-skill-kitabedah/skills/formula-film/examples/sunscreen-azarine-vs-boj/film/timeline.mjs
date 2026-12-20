// Formula Rahasia ep. 1 timeline: every key hangs off a spoken word of the one-take narration.
//   node film/timeline.mjs  ->  film/timeline.json (then node build.mjs writes film/film.html)
//
// For a new film, keep the shape and rewrite the STORY parts: the spoken moments (the words of your script),
// the camera boxes (your layer ids), titles, readout, modes, stamps, tags and sounds. The product ids come from
// model.mjs (ONE is shown first, TWO second), so every per-product key (rip, uvmark, rays, damage) carries both
// products. Then run node scripts/preflight.mjs, which checks the keys, tags and leftover example text.
//
// Story: the Azarine label tears on the first frame (SREEK) and the camera pulls out to both tubes; "kupas"
// peels it open. Its layers are named bottom up (water, glycerin, propanediol: a gel); its three filters light
// violet; UV rays dull the avobenzone until octocrylene, its stabiliser, lights up and it recovers; the label
// tip points at phenoxyethanol and the 1 % line. The Beauty of Joseon label tears and peels: four filters, no
// avobenzone; a light oil makes it a cream. The verdict on the wide shot; on the last line both labels zip
// shut and the camera returns to the opening shot, so the loop restarts on the first tear.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNarration, shrink, hit } from "../kit/film-timeline.mjs";
import { CRIMP, layerBounds } from "../parts.mjs";
import { FORMULAS, TUBES } from "../model.mjs";
import { boxOf, tubePts } from "../view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ASPECT = 540 / 460;
const SREEK1 = 0.32;
// the two products, in model.mjs order: ONE is peeled first
const [ONE, TWO] = Object.keys(TUBES);
const { beats, B, word, narration } = loadNarration(ROOT, { firstWordAt: 0.95 });
const LAST = beats[beats.length - 1].id;
const duration = +(B[LAST].speechEnd + 0.35).toFixed(2);
const bands = Object.fromEntries(Object.keys(TUBES).map((n) => [n, Object.fromEntries(layerBounds(TUBES[n], FORMULAS[n].layers).map((b) => [b.id, b]))]));

// STORY: spoken moments, each a word of voice/script.json (word(beat, text) throws if it is not in the take).
const w = (id, text, nth = 0, d = 0) => word(id, text, nth).start + d;
const isinya = w("b0", "isinya");
const kupas = w("b0", "kupas");
const yang1 = B.b1.speechStart;
const air = w("b1", "air");
const gliserin = w("b1", "glycerin");
const propanediol = w("b1", "propanediol");
const filter2 = B.b2.speechStart;
const tiga = w("b2", "tiga");
const ehmc = w("b2", "ehmc");
const avobenzone = w("b2", "avobenzone");
const avo3 = B.b3.speechStart;
const rusak = w("b3", "rusak");
const matahari = w("b3", "matahari");
const octocrylene = w("b3", "octocrylene");
const penjaganya = w("b3", "penjaganya");
const tips = B.b4.speechStart;
const phenoxy = w("b4", "phenoxyethanol");
const sekarang = B.b5.speechStart;
const kupas2 = w("b5", "kupas");
const filter6 = B.b6.speechStart;
const empat = w("b6", "empat");
const dia = B.b7.speechStart;
const minyak = w("b7", "minyak");
const bedanya = B.b8.speechStart;
const tapi = w("b8", "tapi");
const ulang = w("b8", "ulang");
const jadi = B.b9.speechStart;

// STORY: camera boxes, from your layer ids. nudge shifts a box sideways (a fraction of its width): negative puts the tube right of centre,
// leaving room on its left for the tags. lift adds room below a close-up so its tags sit above the captions.
const nudge = (b, f) => [+(b[0] + b[2] * f).toFixed(2), b[1], b[2], b[3]];
const lift = (b, f = 0.3) => [b[0], b[1], b[2], +(b[3] * (1 + f)).toFixed(2)];
const S1 = TUBES[ONE];
const S2 = TUBES[TWO];
const L1 = bands[ONE];
const L2 = bands[TWO];
const oneTear = boxOf(tubePts(ONE, S1.body * 0.25, S1.body + CRIMP), ASPECT, 0.05);
const oneWhole = boxOf(tubePts(ONE), ASPECT, 0.06);
const twoWhole = boxOf(tubePts(TWO), ASPECT, 0.05);
const both = boxOf([...tubePts(ONE), ...tubePts(TWO)], ASPECT, 0.03);
const oneLow = nudge(boxOf(tubePts(ONE), ASPECT, 0.08), -0.16);
const oneFilters = lift(nudge(boxOf(tubePts(ONE, L1.prop.z0, L1.care.z1), ASPECT, 0.5), -0.25));
const oneTop = lift(nudge(boxOf(tubePts(ONE, L1.octo.z0, S1.body + CRIMP), ASPECT, 0.5), -0.3));
const twoFilters = lift(nudge(boxOf(tubePts(TWO, L2.dhhb.z0 - 2, L2.dbt.z1 + 2), ASPECT, 0.22), -0.17));
const twoLow = lift(nudge(boxOf(tubePts(TWO, -S2.cap.h, L2.dhhb.z1 + 4), ASPECT, 0.12), -0.18), 0.2);

// Big moves happen in the pauses between sentences, after that sentence's tags have cleared.
const view = [
  { t: 0, box: oneTear },
  { t: SREEK1 + 0.45, box: shrink(oneTear, 0.97), ease: "linear" },
  { t: 1.6, box: both },
  { t: isinya, box: shrink(both, 0.97), ease: "linear" },
  { t: kupas, box: shrink(both, 0.95), ease: "linear" },
  { t: kupas + 0.5, box: oneWhole },
  { t: yang1, box: shrink(oneWhole, 0.97), ease: "linear" },
  { t: air - 0.2, box: oneLow },
  { t: B.b1.speechEnd, box: shrink(oneLow, 0.96), ease: "linear" },
  { t: filter2 + 0.25, box: oneFilters },
  { t: B.b3.speechEnd, box: shrink(oneFilters, 0.96), ease: "linear" },
  { t: tips + 0.25, box: oneTop },
  { t: B.b4.speechEnd, box: shrink(oneTop, 0.95), ease: "linear" },
  { t: sekarang + 0.15, box: twoWhole },
  { t: kupas2 + 0.4, box: shrink(twoWhole, 0.97), ease: "linear" },
  { t: filter6 + 0.2, box: twoFilters },
  { t: B.b6.speechEnd, box: shrink(twoFilters, 0.95), ease: "linear" },
  { t: dia + 0.2, box: twoLow },
  { t: B.b7.speechEnd, box: shrink(twoLow, 0.95), ease: "linear" },
  { t: bedanya + 0.25, box: both },
  { t: ulang, box: shrink(both, 0.96), ease: "linear" },
  { t: jadi - 0.05, box: shrink(both, 0.96), ease: "hold" },
  { t: duration - 0.1, box: oneTear },
  { t: duration, box: oneTear, ease: "hold" },
];

// The rip, 0..1 per tube: the tear runs (0..0.18), the halves peel (..0.9, fully open). It runs back at the end.
const rip = [
  { t: 0, [ONE]: 0, [TWO]: 0 },
  { t: SREEK1, [ONE]: 0, [TWO]: 0, ease: "hold" },
  { t: SREEK1 + 0.42, [ONE]: 0.18, [TWO]: 0, ease: "linear" },
  { t: kupas - 0.05, [ONE]: 0.18, [TWO]: 0, ease: "hold" },
  { t: kupas + 1.45, [ONE]: 0.9, [TWO]: 0 },
  { t: sekarang + 0.05, [ONE]: 0.9, [TWO]: 0, ease: "hold" },
  { t: sekarang + 0.47, [ONE]: 0.9, [TWO]: 0.18, ease: "linear" },
  { t: kupas2 - 0.05, [ONE]: 0.9, [TWO]: 0.18, ease: "hold" },
  { t: kupas2 + 1.35, [ONE]: 0.9, [TWO]: 0.9 },
  { t: jadi + 0.05, [ONE]: 0.9, [TWO]: 0.9, ease: "hold" },
  { t: duration - 0.08, [ONE]: 0, [TWO]: 0 },
];
// Violet UV marks: per product, with ONE's octocrylene on its own field ("<product>-<layer>") so it can light alone.
const uv = (t, a, o, r, ease) => ({ t, [ONE]: a, [`${ONE}-octo`]: o, [TWO]: r, ...(ease ? { ease } : {}) });
const uvmark = [
  uv(0, 0, 0, 0),
  uv(tiga - 0.05, 0, 0, 0, "hold"),
  uv(tiga + 0.3, 1, 1, 0),
  uv(avo3, 1, 1, 0, "hold"),
  uv(avo3 + 0.35, 0.3, 0.3, 0),
  uv(octocrylene - 0.05, 0.3, 0.3, 0, "hold"),
  uv(octocrylene + 0.25, 0.3, 1, 0),
  uv(B.b3.speechEnd, 0.3, 1, 0, "hold"),
  uv(tips + 0.3, 0, 0, 0),
  uv(empat - 0.05, 0, 0, 0, "hold"),
  uv(empat + 0.3, 0, 0, 1),
  uv(B.b6.speechEnd, 0, 0, 1, "hold"),
  uv(dia + 0.3, 0, 0, 0),
  uv(bedanya, 0, 0, 0, "hold"),
  uv(bedanya + 0.35, 1, 1, 1),
  uv(jadi, 1, 1, 1, "hold"),
  uv(jadi + 0.4, 0, 0, 0),
];
// Sunlight on the avobenzone: rays come in, the layer dulls; octocrylene lights and the layer recovers.
// Every key carries both products; TWO stays 0 here (it has no fragile layer).
const both0 = (t, v, ease) => ({ t, [ONE]: v, [TWO]: 0, ...(ease ? { ease } : {}) });
const rays = [both0(0, 0), both0(avo3 - 0.1, 0, "hold"), both0(avo3 + 0.3, 1), both0(penjaganya, 1, "hold"), both0(penjaganya + 0.5, 0)];
const damage = [both0(0, 0), both0(avo3 + 0.2, 0, "hold"), both0(matahari, 1), both0(penjaganya - 0.1, 1, "hold"), both0(penjaganya + 0.45, 0)];
const note = [{ t: 0, v: 0 }, { t: kupas + 0.8, v: 0, ease: "hold" }, { t: kupas + 1.2, v: 1 }, { t: jadi, v: 1, ease: "hold" }, { t: jadi + 0.3, v: 0 }];

// STORY: the words on screen.
const OPENING = "Sunscreen *70rb* vs *±180rb*";
const titles = [
  { t: 0, text: OPENING },
  { t: yang1 - 0.05, text: "Air, gliserin, propanediol: *gel*" },
  { t: filter2 - 0.05, text: "Filternya *tiga*" },
  { t: avo3 - 0.05, text: "Avobenzone & *penjaganya*" },
  { t: tips - 0.05, text: "Tips: setelah phenoxyethanol, *maks 1%*" },
  { t: sekarang - 0.05, text: "Sekarang yang *±180rb*" },
  { t: filter6 - 0.05, text: "4 filter, *tanpa avobenzone*" },
  { t: dia - 0.05, text: "Minyak ringan: makanya *krim*" },
  { t: bedanya - 0.05, text: "Bedanya: *filter* & *tekstur*" },
  { t: tapi - 0.05, text: "Apa pun: *ulang tiap 2 jam*" },
  { t: jadi - 0.05, text: OPENING },
];
const readout = [
  { t: 0, value: "±Rp70rb", clock: "SPF45 · 50 ml" },
  { t: sekarang - 0.05, value: "±Rp180rb", clock: "SPF50+ · 50 ml" },
  { t: bedanya - 0.05, value: "70 vs 180", clock: "ribu rupiah" },
  { t: jadi - 0.05, value: "±Rp70rb", clock: "SPF45 · 50 ml" },
];
const modes = [
  { t: 0, text: "AZARINE", kind: "idle" },
  { t: sekarang - 0.05, text: "BEAUTY OF JOSEON", kind: "idle" },
  { t: bedanya - 0.05, text: "", kind: "idle" },
  { t: jadi - 0.05, text: "AZARINE", kind: "idle" },
];
const stamps = [
  { t: SREEK1, size: 0.9, text: "sreek!", x: 70, y: 31 },
  { t: rusak + 0.05, size: 0.62, text: "rusak!", kind: "spoil", x: 30, y: 33 },
  { t: penjaganya, size: 0.62, text: "dijaga!", kind: "uv", x: 30, y: 33 },
  { t: sekarang + 0.05, size: 0.85, text: "sreek!", kind: "accent", x: 34, y: 31 },
];
const tagList = [
  { name: `${ONE}-aqua`, label: "AIR", note: "paling banyak" },
  { name: `${ONE}-glyc`, label: "GLYCERIN", note: "pelembap" },
  { name: `${ONE}-prop`, label: "PROPANEDIOL", note: "pelembap" },
  { name: `${ONE}-ehmc`, label: "EHMC", note: "UVB (gosong)", uv: true },
  { name: `${ONE}-avo`, label: "AVOBENZONE", note: "UVA (flek)", uv: true },
  { name: `${ONE}-octo`, label: "OCTOCRYLENE", note: "penjaga", uv: true, dy: -9 },
  { name: `${ONE}-line`, label: "PHENOXYETHANOL", note: "maks 1%", line: true },
  { name: `${TWO}-dbad`, label: "DIBUTYL ADIPATE", note: "minyak ringan" },
  { name: `${TWO}-dhhb`, label: "DHHB", note: "UVA (flek)", uv: true },
  { name: `${TWO}-eht`, label: "EHT", note: "UVB (gosong)", uv: true, dy: 8 },
  { name: `${TWO}-mbbt`, label: "MBBT", note: "UVA+UVB", uv: true, dy: -8 },
  { name: `${TWO}-dbt`, label: "DBT", note: "UVB (gosong)", uv: true },
];
const tags = [
  { t: 0, names: "" },
  { t: air, names: `${ONE}-aqua` },
  { t: gliserin, names: `${ONE}-aqua ${ONE}-glyc` },
  { t: propanediol, names: `${ONE}-aqua ${ONE}-glyc ${ONE}-prop` },
  { t: B.b1.speechEnd - 0.05, names: "" },
  { t: ehmc, names: `${ONE}-ehmc` },
  { t: avobenzone, names: `${ONE}-ehmc ${ONE}-avo` },
  { t: B.b2.speechEnd - 0.05, names: `${ONE}-avo` },
  { t: octocrylene, names: `${ONE}-avo ${ONE}-octo` },
  { t: B.b3.speechEnd - 0.05, names: "" },
  { t: phenoxy, names: `${ONE}-line` },
  { t: B.b4.speechEnd - 0.05, names: "" },
  { t: empat + 0.1, names: `${TWO}-dhhb` },
  { t: empat + 0.45, names: `${TWO}-dhhb ${TWO}-eht` },
  { t: empat + 0.8, names: `${TWO}-dhhb ${TWO}-eht ${TWO}-mbbt` },
  { t: empat + 1.15, names: `${TWO}-dhhb ${TWO}-eht ${TWO}-mbbt ${TWO}-dbt` },
  { t: B.b6.speechEnd - 0.05, names: "" },
  { t: minyak, names: `${TWO}-dbad` },
  { t: B.b7.speechEnd - 0.05, names: "" },
];

// Hits: the two tears get a punch, a shake and a flash.
const h1 = hit(SREEK1, { punch: 0.06, shake: 0.02, decay: 0.16, flash: 0.7 });
const h2 = hit(sekarang + 0.05, { punch: 0.06, shake: 0.02, decay: 0.16, flash: 0.7 });
const punch = [{ t: 0, v: 0 }, ...h1.punch, ...h2.punch];
const shake = [h1.shake, h2.shake];
const flash = [{ t: 0, v: 0 }, ...h1.flash, ...h2.flash];
const endCard = [{ t: 0, v: 0 }];

// Sound: the tears, the peels, soft ticks as tags land, whooshes on the big camera moves, the sunlight and the
// rescue, and the zip at the end.
const tick = (t, pitch = 1.5) => ({ t, kind: "klik", pitch, gain: 0.18 });
const sfx = [
  { t: 0, kind: "room", until: duration, gain: 0.35 },
  { t: SREEK1 - 0.02, kind: "rip", dur: 0.48, gain: 1.0 },
  { t: 0.85, kind: "whoosh", dur: 0.6, gain: 0.16 },
  { t: kupas + 0.02, kind: "peel", dur: 1.45, gain: 0.75 },
  tick(air), tick(gliserin, 1.6), tick(propanediol, 1.7),
  { t: B.b1.speechEnd, kind: "whoosh", dur: 0.45, gain: 0.14 },
  tick(tiga, 1.25), tick(ehmc, 1.3), tick(avobenzone, 1.4),
  { t: rusak - 0.35, kind: "riser", until: matahari + 0.2, gain: 0.08 },
  { t: matahari + 0.05, kind: "powerdown", dur: 0.7, gain: 0.16 },
  { t: penjaganya - 0.05, kind: "powerup", dur: 0.6, gain: 0.18 },
  tick(octocrylene, 1.5),
  { t: B.b3.speechEnd, kind: "whoosh", dur: 0.45, gain: 0.14 },
  tick(phenoxy, 1.8),
  { t: sekarang - 0.15, kind: "whoosh", dur: 0.5, gain: 0.18 },
  { t: sekarang + 0.03, kind: "rip", dur: 0.48, gain: 1.0 },
  { t: kupas2 + 0.02, kind: "peel", dur: 1.4, gain: 0.75 },
  tick(empat + 0.1, 1.3), tick(empat + 0.45, 1.4), tick(empat + 0.8, 1.5), tick(empat + 1.15, 1.6),
  tick(minyak, 1.7),
  { t: bedanya, kind: "whoosh", dur: 0.55, gain: 0.18 },
  { t: jadi + 0.1, kind: "peel", dur: Math.max(0.6, duration - jadi - 0.2), gain: 0.5 },
  { t: duration - 0.12, kind: "press", gain: 0.35 },
];
const bed = { chords: "bright", pad: 0.42, groove: 0.38, arp: 0.27, duck: 0.4, fadeIn: 0.05, from: 0.05, bpm: 92 };

const timeline = {
  narration, duration, fps: 30, beats,
  rip, uvmark, rays, damage, note, readout, noteText: "Proporsi = perkiraan dari urutan label",
  view, titles, modes, stamps, tags, tagList, punch, shake, flash, endCard, sfx, bed, unit: "",
  marks: { isinya, kupas, air, tiga, ehmc, rusak, octocrylene, penjaganya, tips, phenoxy, sekarang, kupas2, empat, minyak, bedanya, tapi, jadi },
  boxes: { oneTear, oneWhole, twoWhole, both, oneLow, oneFilters, oneTop, twoFilters, twoLow },
};
writeFileSync(join(HERE, "timeline.json"), JSON.stringify(timeline, null, 1));
console.log("duration", duration, "s");
console.log("marks", Object.fromEntries(Object.entries(timeline.marks).map(([k, v]) => [k, +v.toFixed(2)])));
