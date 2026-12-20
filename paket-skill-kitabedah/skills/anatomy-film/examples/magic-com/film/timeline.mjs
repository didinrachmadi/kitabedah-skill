import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { simulate } from "../model.mjs";
import { boxOf } from "../view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const script = JSON.parse(readFileSync(join(ROOT, "voice", "script.json"), "utf8")).beats;
const heard = JSON.parse(readFileSync(join(ROOT, "voice", "words.json"), "utf8"));
const run = simulate();
const TRIP = run.trippedAt;
const DRY = run.dryAt;
const BOIL = run.boilAt;
const ASPECT = 540 / 420;

const norm = (s) => s.toLowerCase().replace(/magicom/g, "magic com").replace(/enggak/g, "nggak").replace(/derajat/g, "°c").replace(/[^a-z0-9°]+/g, " ").trim();

function align(captionText, words) {
  const caption = captionText.split(/\s+/).filter(Boolean);
  const said = words.flatMap((w) => norm(w.word).split(" ").filter(Boolean).map((piece, i, all) => ({ piece, start: w.start + ((w.end - w.start) * i) / all.length, end: w.start + ((w.end - w.start) * (i + 1)) / all.length })));
  const out = caption.map((text) => ({ text, key: norm(text), start: null, end: null }));
  let j = 0;
  for (const word of out) {
    const pieces = word.key.split(" ").filter(Boolean);
    if (!pieces.length) continue;
    for (let look = j; look < Math.min(said.length, j + 4); look++) {
      if (said[look].piece === pieces[0] || said[look].piece.startsWith(pieces[0].slice(0, 4)) || pieces[0].startsWith(said[look].piece.slice(0, 4))) {
        word.start = said[look].start;
        const last = Math.min(said.length - 1, look + pieces.length - 1);
        word.end = said[last].end;
        j = last + 1;
        break;
      }
    }
  }
  const first = words[0].start;
  const last = words[words.length - 1].end;
  for (let i = 0; i < out.length; i++) {
    if (out[i].start !== null) continue;
    let a = i - 1;
    while (a >= 0 && out[a].end === null) a--;
    let b = i + 1;
    while (b < out.length && out[b].start === null) b++;
    const from = a >= 0 ? out[a].end : first;
    const to = b < out.length ? out[b].start : last;
    const span = b - a - 1;
    const k = i - a;
    out[i].start = from + ((to - from) * (k - 1)) / span;
    out[i].end = from + ((to - from) * k) / span;
  }
  const phrases = [];
  let phrase = [];
  for (const w of out) {
    phrase.push(w);
    if (/[.,?!:…]$/.test(w.text)) {
      phrases.push(phrase);
      phrase = [];
    }
  }
  if (phrase.length) phrases.push(phrase);
  const items = [];
  let group = 0;
  for (const list of phrases) {
    const chunks = list.length <= 6 ? 1 : Math.ceil(list.length / 5);
    const size = Math.ceil(list.length / chunks);
    list.forEach((w, i) => {
      items.push({ text: w.text, start: w.start, end: w.end, group: group + Math.floor(i / size) });
    });
    group += chunks;
  }
  return items;
}

const GAP = { b1: 0.22, b2: 0.3, b3: 0.24, b4: 0.24, b5: 0.2, b6: 0.24, b7: 0.22, b8: 0.32 };
const COLD_CLICK = 0.42;
const beats = [];
let cursor = 0;
// Beats sliced from one continuous take keep the take's own spacing: each slice starts where the last ended.
const base = COLD_CLICK + 0.5 - heard.b0.words[0].start;
for (const beat of script) {
  const info = heard[beat.id];
  const lead = info.words[0].start;
  const fileStart = info.contiguous ? base + info.offset : beat.id === "b0" ? COLD_CLICK + 0.5 - lead : cursor + (GAP[beat.id] ?? 0.3) - lead;
  const words = align(beat.caption, info.words).map((w) => ({ ...w, start: +(fileStart + w.start).toFixed(3), end: +(fileStart + w.end).toFixed(3) }));
  beats.push({ id: beat.id, file: `voice/${info.file}`, at: +fileStart.toFixed(3), speechStart: words[0].start, speechEnd: words[words.length - 1].end, words });
  cursor = fileStart + info.words[info.words.length - 1].end;
}
const B = Object.fromEntries(beats.map((b) => [b.id, b]));
const word = (id, text, nth = 0) => {
  const list = B[id].words.filter((w) => norm(w.text).startsWith(norm(text)));
  if (!list[nth]) throw new Error(`no word ${text} in ${id}`);
  return list[nth];
};

const pressAt = word("b3", "ditekan").start + 0.05;
const boilVideo = word("b4", "mendidih").end;
const releaseAt = word("b7", "lepas").start;
const klikAt = word("b7", "klik").start;
const duration = +(B.b8.speechEnd + 0.3).toFixed(2);
// The hook opens on the hot sensor: the reading races to 103 °C while the magnet's hold flickers, then klik.
// It pulls straight out to the whole cooker, and "Kita bedah." flashes back to raw rice and cold water.
const openFrom = word("b1", "chip").start - 0.15;
const openTo = openFrom + 1.0;
const resetAt = B.b2.speechStart - 0.1;
const fading = word("b6", "magnet", 1).start;

const sim = [
  { t: 0, s: TRIP - 20 },
  { t: COLD_CLICK, s: TRIP + 0.02, ease: "linear" },
  { t: resetAt - 0.001, s: TRIP + 40, ease: "linear" },
  { t: resetAt, s: 0, ease: "hold" },
  { t: pressAt, s: 0, ease: "hold" },
  { t: B.b3.speechEnd, s: 760, ease: "linear" },
  { t: boilVideo + 0.1, s: BOIL + 10 },
  { t: B.b4.speechEnd, s: BOIL + 540, ease: "linear" },
  { t: B.b5.speechEnd, s: DRY + 26 },
  { t: fading, s: TRIP - 18, ease: "linear" },
  { t: releaseAt, s: TRIP - 0.01, ease: "linear" },
  { t: klikAt, s: TRIP + 0.4, ease: "linear" },
  { t: B.b8.at, s: TRIP + 30, ease: "linear" },
  { t: duration, s: TRIP + 420, ease: "linear" },
];
const ready = [[resetAt, pressAt]];

const engage = [
  { t: 0, kind: "hold", v: 1 },
  { t: COLD_CLICK, kind: "snap" },
  { t: pressAt, kind: "press", dur: 0.3 },
  { t: releaseAt, kind: "fall", until: klikAt },
];

const heat = [
  { t: 0, v: 1 },
  { t: COLD_CLICK, v: 1, ease: "hold" },
  { t: COLD_CLICK + 1.4, v: 0 },
  { t: pressAt, v: 0, ease: "hold" },
  { t: pressAt + 1.6, v: 1 },
  { t: klikAt, v: 1, ease: "hold" },
  { t: klikAt + 1.6, v: 0.06 },
];
const steam = [
  { t: 0, v: 0.9 },
  { t: COLD_CLICK + 1.2, v: 0.6 },
  { t: resetAt - 0.001, v: 0.5, ease: "linear" },
  { t: resetAt, v: 0, ease: "hold" },
  { t: boilVideo - 0.4, v: 0, ease: "hold" },
  { t: boilVideo + 0.8, v: 1 },
  { t: B.b5.speechEnd, v: 0.85 },
  { t: klikAt + 2, v: 0.35 },
];
const open = [{ t: 0, v: 1 }];

const whole = boxOf([[-101, 0, 0], [101, 0, 0], [0, -101, 0], [0, 101, 0], [0, -46, 214], [70, -70, 160], [-70, 70, 0]], ASPECT, 0.03);
const front = boxOf([[-16, 104, 6], [16, 104, 54], [-16, 104, 54], [16, 104, 6]], ASPECT, 0.55);
const plate = boxOf([[0, 46, 30], [46, 0, 30], [0, 46, 66], [46, 0, 66], [0, 0, 20]], ASPECT, 0.08);
const mechanism = boxOf([[0, -6, 2], [0, 110, 2], [0, 110, 58], [0, -6, 58], [22, 0, 50], [16, 0, 18]], ASPECT, 0.06);
const pot = boxOf([[0, 86, 44], [86, 0, 44], [0, 86, 150], [86, 0, 150], [0, 0, 158], [-60, -60, 150]], ASPECT, 0.03);
const thermo = boxOf([[0, 0, 17], [0, 0, 52], [0, 22, 30], [22, 0, 30], [0, 16, 50], [14, 0, 50]], ASPECT, 0.12);
const click = boxOf([[0, -4, 6], [0, 108, 6], [0, 108, 50], [0, -4, 50]], ASPECT, 0.04);

const shrink = (box, f) => [box[0] + (box[2] * (1 - f)) / 2, box[1] + (box[3] * (1 - f)) / 2, box[2] * f, box[3] * f];
const view = [
  { t: 0, box: shrink(thermo, 1.08) },
  { t: COLD_CLICK, box: thermo, ease: "linear" },
  { t: B.b0.speechEnd + 0.15, box: whole },
  { t: resetAt - 0.02, box: shrink(whole, 0.88), ease: "linear" },
  { t: word("b2", "pelat").start + 0.6, box: plate },
  { t: B.b3.at + 0.1, box: plate, ease: "hold" },
  { t: pressAt - 0.2, box: mechanism },
  { t: B.b3.speechEnd, box: shrink(mechanism, 0.94), ease: "linear" },
  { t: B.b4.speechStart + 0.9, box: pot },
  { t: B.b5.speechEnd, box: shrink(pot, 0.88), ease: "linear" },
  { t: word("b6", "ferit").start + 0.4, box: thermo },
  { t: releaseAt, box: shrink(thermo, 0.86), ease: "linear" },
  { t: klikAt, box: shrink(thermo, 0.8), ease: "linear" },
  { t: klikAt + 0.45, box: shrink(thermo, 0.8), ease: "hold" },
  { t: klikAt + 1.05, box: click },
  { t: klikAt + 1.9, box: click, ease: "hold" },
  { t: B.b7.speechEnd + 0.1, box: whole },
  { t: duration, box: shrink(whole, 0.94), ease: "linear" },
];

const focus = [
  { t: 0, part: "magnet ferrite" },
  { t: COLD_CLICK, part: "magnet" },
  { t: B.b1.speechStart, part: "button" },
  { t: word("b1", "tapi").start, part: "contents" },
  { t: word("b1", "kok").start, part: "" },
  { t: word("b2", "pelat").start, part: "plate element" },
  { t: word("b2", "sensor").start, part: "cap ferrite" },
  { t: word("b3", "magnet").start, part: "magnet" },
  { t: word("b3", "magnet", 1).start, part: "magnet lever" },
  { t: B.b4.speechStart, part: "contents" },
  { t: B.b6.speechStart, part: "magnet" },
  { t: word("b6", "ferit").start, part: "ferrite" },
  { t: fading, part: "magnet ferrite" },
  { t: releaseAt, part: "magnet" },
  { t: word("b7", "pegas").start, part: "spring magnet rod" },
  { t: klikAt - 0.05, part: "rod lever button" },
  { t: klikAt + 0.9, part: "lever button" },
  { t: B.b8.at, part: "" },
];

const titles = [
  { t: 0, text: "Nasi matang *TANPA timer & TANPA chip?!*" },
  { t: B.b2.at + 0.2, text: "1 · Sensor di tengah pelat" },
  { t: B.b3.at + 0.2, text: "2 · *Magnet* menahan tuas" },
  { t: B.b4.at + 0.2, text: "3 · Air mentok di *100 °C*" },
  { t: B.b6.at + 0.2, text: "4 · Titik Curie: ferit lepas di *±103 °C*" },
  { t: B.b7.at + 0.2, text: "5 · Magnet lepas, *klik!*" },
  { t: B.b8.at + 0.1, text: "Bukan timer. *Fisika.*" },
];
const modes = [
  { t: 0, text: "MASAK", kind: "cook" },
  { t: COLD_CLICK, text: "HANGAT", kind: "warm" },
  { t: resetAt, text: "SIAP", kind: "idle" },
  { t: pressAt, text: "MASAK", kind: "cook" },
  { t: boilVideo, text: "MENDIDIH", kind: "cook" },
  { t: B.b5.speechStart + 0.6, text: "AIR HABIS", kind: "cook" },
  { t: klikAt, text: "HANGAT", kind: "warm" },
];
// No end card: "Itu fisika." cuts straight back to the opening klik so the video loops; the comment prompt lives in the post caption.
const endCard = [{ t: 0, v: 0 }];
const punch = [
  { t: 0, v: 0 },
  { t: COLD_CLICK, v: 0, ease: "hold" },
  { t: COLD_CLICK + 0.04, v: 0.06, ease: "linear" },
  { t: COLD_CLICK + 0.45, v: 0 },
  { t: klikAt - 0.02, v: 0, ease: "hold" },
  { t: klikAt + 0.035, v: 0.15, ease: "linear" },
  { t: klikAt + 0.7, v: 0.05 },
  { t: klikAt + 1.5, v: 0 },
];
const shake = [{ t: COLD_CLICK, a: 0.022, decay: 0.16 }, { t: klikAt, a: 0.04, decay: 0.24 }];
const stamps = [{ t: COLD_CLICK, size: 0.9, text: "KLIK!" }, { t: word("b5", "habis").start, size: 0.62, text: "AIR HABIS!", kind: "info" }, { t: klikAt, size: 1.15, text: "KLIK!" }];
const fieldGain = [{ t: 0, v: 1 }];
const tags = [
  { t: 0, names: "" },
  { t: word("b3", "magnet").start, names: "magnet" },
  { t: B.b3.speechEnd + 0.2, names: "" },
  { t: B.b6.speechStart, names: "magnet" },
  { t: word("b6", "ferit").start, names: "magnet ferrite" },
  { t: word("b6", "kalau").start, names: "" },
];
const guides = [
  { t: 0, name: "" },
  { t: word("b4", "mentok").start - 0.1, name: "100" },
  { t: B.b5.speechEnd, name: "" },
  { t: word("b6", "103").start - 0.1, name: "103" },
  { t: klikAt + 1.2, name: "" },
];
const flash = [
  { t: 0, v: 0 },
  { t: COLD_CLICK, v: 0, ease: "hold" },
  { t: COLD_CLICK + 0.03, v: 1, ease: "linear" },
  { t: COLD_CLICK + 0.3, v: 0 },
  { t: resetAt - 0.06, v: 0, ease: "hold" },
  { t: resetAt, v: 1.3, ease: "linear" },
  { t: resetAt + 0.32, v: 0 },
  { t: klikAt, v: 0, ease: "hold" },
  { t: klikAt + 0.03, v: 1.4, ease: "linear" },
  { t: klikAt + 0.4, v: 0 },
];
const sfx = [
  { t: COLD_CLICK, kind: "klik", gain: 1.15 },
  { t: 0, kind: "room", until: duration, gain: 0.5 },
  { t: COLD_CLICK + 0.35, kind: "whoosh", gain: 0.2 },
  { t: resetAt - 0.24, kind: "whoosh", gain: 0.42 },
  { t: word("b7", "lampu").start - 0.05, kind: "relay", gain: 0.6 },
  { t: pressAt - 0.04, kind: "press", gain: 1.3 },
  { t: pressAt + 0.3, kind: "hum", until: klikAt - 0.1, gain: 0.04 },
  { t: boilVideo - 0.5, kind: "boil", until: B.b5.speechEnd + 0.4, gain: 0.72 },
  { t: word("b5", "habis").start - 0.03, kind: "relay", gain: 0.35 },
  { t: word("b6", "kepanasan").start, kind: "riser", until: klikAt - 0.16, gain: 0.14 },
  { t: klikAt - 0.07, kind: "klik", gain: 1.45 },
  { t: klikAt - 0.06, kind: "snap", gain: 1.0 },
  { t: klikAt + 0.02, kind: "impact", gain: 0.5 },
];

const timeline = {
  narration: Object.values(heard).every((h) => h.contiguous) ? { file: "voice/vo-full.wav", at: +base.toFixed(4) } : null,
  duration, fps: 30, beats, sim, ready, engage, heat, steam, open, view, focus, titles, modes, endCard, flash, sfx, punch, shake, stamps, fieldGain, guides, tags,
  sparkEnd: Math.round(TRIP + 420),
  marks: { coldClick: COLD_CLICK, openFrom, openTo, resetAt, pressAt, boilVideo, releaseAt, klikAt },
  boxes: { whole, front, plate, mechanism, pot, thermo, click },
};
writeFileSync(join(HERE, "timeline.json"), JSON.stringify(timeline, null, 1));
console.log("duration", duration, "s");
for (const b of beats) console.log(b.id, "file at", b.at.toFixed(2), "speech", b.speechStart.toFixed(2), "→", b.speechEnd.toFixed(2), "|", b.words.map((w) => w.text).join(" ").slice(0, 70));
console.log("marks", Object.fromEntries(Object.entries(timeline.marks).map(([k, v]) => [k, +v.toFixed(2)])));
