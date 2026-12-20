// Check a formula film project before you render: the mistakes that otherwise fail quietly (a tube that never
// rips, a tag that never shows, a layer stack that breaks the label order, the example's brand names left in).
//   node scripts/preflight.mjs            (from the project folder; or --project DIR)
// Exits 1 on an error; warnings alone exit 0.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const i = args.indexOf("--project");
const ROOT = resolve(i >= 0 ? args[i + 1] : ".");
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const at = (...p) => join(ROOT, ...p);
const load = async (f) => import(pathToFileURL(at(f)).href);
const mtime = (f) => (existsSync(at(f)) ? statSync(at(f)).mtimeMs : 0);
const ID = /^[a-z0-9]+$/;
const LOOKS = (() => {
  // the looks build.mjs can draw: the keys of its LOOK_FILL table
  const src = existsSync(at("build.mjs")) ? readFileSync(at("build.mjs"), "utf8") : "";
  const m = src.match(/const LOOK_FILL = \{([\s\S]*?)\n\};/);
  return m ? [...m[1].matchAll(/^\s*([a-z0-9_]+):/gm)].map((x) => x[1]) : null;
})();

if (!existsSync(at("model.mjs"))) {
  console.error(`no model.mjs in ${ROOT}: run this from the project folder or pass --project DIR`);
  process.exit(1);
}
const { TUBES = {}, FORMULAS = {} } = await load("model.mjs");
const ids = Object.keys(TUBES);
const arts = existsSync(at("art.mjs")) ? Object.keys((await load("art.mjs")).ARTS || {}) : [];

// 1. ids: lowercase letters and digits, the same in TUBES, FORMULAS and ARTS, with a rasterised label each
if (ids.length !== 2) warn(`TUBES has ${ids.length} products (${ids.join(", ")}); the example timeline and camera expect two`);
for (const id of ids) if (!ID.test(id)) err(`product id "${id}": use lowercase letters and digits only (no "-", "_" or capitals); tags and keys are "<product>-<layer>"`);
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
if (!same(ids, Object.keys(FORMULAS))) err(`TUBES (${ids.join(", ")}) and FORMULAS (${Object.keys(FORMULAS).join(", ")}) must have the same ids`);
if (arts.length && !same(ids, arts)) err(`TUBES (${ids.join(", ")}) and ARTS in art.mjs (${arts.join(", ")}) must have the same ids`);
for (const id of ids) {
  const png = `film/art-${id}.png`;
  if (!existsSync(at(png))) err(`${png} is missing: run node art.mjs`);
  else if (mtime("art.mjs") > mtime(png)) warn(`${png} is older than art.mjs: run node art.mjs ${id}`);
}

// 2. layers: fractions sum to 1; single ingredients follow the label order; legal caps; the 1 % line
for (const id of ids) {
  const F = FORMULAS[id];
  if (!F || !Array.isArray(F.layers)) continue;
  const L = F.layers;
  const sum = L.reduce((s, x) => s + x.frac, 0);
  if (Math.abs(sum - 1) > 0.002) err(`${id}: layer fractions sum to ${sum.toFixed(4)}, not 1`);
  const seen = new Set();
  let prev = null;
  let afterLine = false;
  const lines = L.filter((x) => x.line).length;
  if (lines > 1) err(`${id}: ${lines} layers have line: true; the 1 % line is one layer`);
  for (const x of L) {
    const where = `${id}.${x.id}`;
    if (!ID.test(x.id || "")) err(`${where}: layer ids are lowercase letters and digits only`);
    if (seen.has(x.id)) err(`${where}: duplicate layer id`);
    seen.add(x.id);
    if (!(x.frac > 0)) err(`${where}: frac must be above 0`);
    if (x.cap != null && x.frac > x.cap / 100 + 1e-9) err(`${where}: frac ${x.frac} is over its legal cap of ${x.cap} %`);
    if (x.uv && !["UVA", "UVB", "UVA+UVB"].includes(x.uv)) err(`${where}: uv must be "UVA", "UVB" or "UVA+UVB"`);
    if (LOOKS && !LOOKS.includes(x.look)) err(`${where}: look "${x.look}" is not in build.mjs LOOK_FILL (${LOOKS.join(", ")})`);
    // the line layer starts at the 1 % marker; what comes after it is 1 % or less each, in any order
    const beforeLine = !afterLine;
    if (x.line) afterLine = true;
    if (x.group) continue;
    if (!beforeLine && x.frac > 0.01 + 1e-9) err(`${where}: listed after the 1 % marker, so at most 0.01 each (or mark a summed layer group: true)`);
    if (beforeLine && prev && x.frac > prev.frac + 1e-9) {
      err(`${where}: ${x.frac} is more than ${prev.id} (${prev.frac}) above it on the label. Labels list single ingredients from most to least; mark a layer that sums several ingredients with group: true`);
    }
    prev = x;
  }
  if (L.some((x) => x.fragile)) warn(`${id}: has a fragile layer. Its damage/rays beat needs a source for the breakdown AND for the stabiliser this product lists (references/script.md)`);
}

// 3. the timeline: every per-product key carries every product; tags point at real layers
const layerOf = (name) => {
  const id = ids.filter((p) => name === p || name.startsWith(p + "-")).sort((a, b) => b.length - a.length)[0];
  if (!id) return { ok: false, why: `does not start with a product id (${ids.join(", ")})` };
  const rest = name.slice(id.length + 1);
  const layers = FORMULAS[id]?.layers || [];
  if (rest === "") return { ok: true, id };
  if (rest === "line") return layers.some((x) => x.line) ? { ok: true, id } : { ok: false, why: `${id} has no layer with line: true` };
  return layers.some((x) => x.id === rest) ? { ok: true, id, layer: rest } : { ok: false, why: `${id} has no layer "${rest}" (has: ${layers.map((x) => x.id).join(", ")})` };
};
const T = existsSync(at("film/timeline.json")) ? JSON.parse(readFileSync(at("film/timeline.json"), "utf8")) : null;
if (!T) warn("no film/timeline.json yet: run node film/timeline.mjs after the narration (the timeline checks are skipped)");
else {
  for (const f of ["model.mjs", "voice/words.json", "film/timeline.mjs"]) if (mtime(f) > mtime("film/timeline.json")) warn(`film/timeline.json is older than ${f}: run node film/timeline.mjs`);
  if (mtime("film/film.html") < mtime("film/timeline.json")) warn("film/film.html is older than film/timeline.json: run node build.mjs");
  for (const key of ["rip", "uvmark", "rays", "damage"]) {
    const list = T[key];
    if (!Array.isArray(list) || !list.length) {
      if (key === "rip") err("timeline has no rip keys: the labels never tear");
      continue;
    }
    list.forEach((k, n) => {
      for (const id of ids) if (!Number.isFinite(k[id])) err(`timeline ${key}[${n}] (t ${k.t}) has no number for "${id}": every ${key} key carries every product`);
      for (const f of Object.keys(k)) {
        if (f === "t" || f === "ease" || ids.includes(f)) continue;
        const r = layerOf(f);
        if (!r.ok) err(`timeline ${key}[${n}] field "${f}" ${r.why}`);
      }
    });
    if (key === "rip" && !ids.every((id) => list.some((k) => k[id] >= 0.5))) err(`timeline rip never opens ${ids.filter((id) => !list.some((k) => k[id] >= 0.5)).join(", ")} (0.9 is fully peeled)`);
  }
  const listed = new Set((T.tagList || []).map((x) => x.name));
  for (const x of T.tagList || []) {
    const r = layerOf(x.name);
    if (!r.ok) err(`tagList "${x.name}" ${r.why}`);
  }
  for (const k of T.tags || []) for (const n of String(k.names || "").split(/\s+/).filter(Boolean)) if (!listed.has(n)) err(`tags at t ${k.t} names "${n}", which is not in tagList`);
  if (T.duration && T.beats?.length) {
    const end = T.beats[T.beats.length - 1].speechEnd ?? T.beats[T.beats.length - 1].end;
    if (end && T.duration < end) err(`timeline duration ${T.duration} s ends before the last word (${end} s)`);
  }
}

// 4. the example's brand text left in a new film: a brand counts as replaced once no FORMULAS name mentions it
const EXAMPLE_BRANDS = [
  { brand: /azarine/i, text: /azarine|hydrasoothe|70 ?rb/i },
  { brand: /joseon/i, text: /beauty of joseon|joseon|relief sun|조선미녀|180 ?rb/i },
];
const names = Object.values(FORMULAS).map((F) => F.name || "").join(" | ");
const gone = EXAMPLE_BRANDS.filter((e) => !e.brand.test(names));
if (gone.length) {
  for (const f of ["art.mjs", "film/timeline.mjs", "voice/script.json", "NOTES.md", "out/caption-id.txt", "model.mjs"]) {
    if (!existsSync(at(f))) continue;
    const hits = [];
    readFileSync(at(f), "utf8").split("\n").forEach((line, n) => {
      const m = gone.map((e) => line.match(e.text)).find(Boolean);
      if (m) hits.push([n + 1, m[0]]);
    });
    if (hits.length) warn(`${f}: ${hits.length} line(s) still have the example's text, e.g. "${hits[0][1]}" (lines ${hits.slice(0, 6).map((h) => h[0]).join(", ")}${hits.length > 6 ? ", ..." : ""})`);
  }
}

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(errors.length ? `preflight: ${errors.length} error(s), ${warnings.length} warning(s)` : `preflight passed (${warnings.length} warning(s)): ${ids.join(", ")}`);
process.exit(errors.length ? 1 : 0);
