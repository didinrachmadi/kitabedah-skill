// Scaffold a formula film project: a self-contained folder with the drawing code, both kits and every pipeline
// script, so all commands run from inside the project (no paths back into the skills).
//   node new.mjs DIR            a new film: the example's code and products as a starting point, a starter script
//   node new.mjs DIR --demo     the finished sunscreen example with its narration: renders as-is, no cloud calls
//   --example NAME              start from another folder in ../examples (default sunscreen-azarine-vs-boj)
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const dir = resolve(args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--example") || ".");
const demo = args.includes("--demo");
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const find = (envName, name, probe) =>
  [process.env[envName], join(SKILL, "..", name), join(homedir(), ".claude", "skills", name)].find((p) => p && existsSync(join(p, probe)));
const FILM = find("ANATOMY_FILM_SKILL", "anatomy-film", join("scripts", "record.mjs"));
const ANATOMY = find("ANATOMY_SKILL", "anatomy", join("kit", "iso-kit.mjs"));
if (!FILM || !ANATOMY) throw new Error("the anatomy and anatomy-film skills must be installed next to formula-film (or set ANATOMY_SKILL / ANATOMY_FILM_SKILL)");
const EXAMPLE = join(SKILL, "examples", flag("--example", "sunscreen-azarine-vs-boj"));
if (!existsSync(EXAMPLE)) throw new Error(`no example at ${EXAMPLE}`);
if (existsSync(join(dir, "build.mjs"))) throw new Error(`${dir} already has a build.mjs: pick an empty folder`);

for (const sub of ["kit", "scripts", "voice", "film", "out", "shots", "stills", "research"]) mkdirSync(join(dir, sub), { recursive: true });
const copy = (from, to) => {
  if (!existsSync(from)) throw new Error(`missing ${from}`);
  copyFileSync(from, to);
};
// kits: the anatomy kit's core (iso camera, solids, page) and the film kit (captions, titles, tags, camera)
copy(join(ANATOMY, "kit", "iso-kit.mjs"), join(dir, "kit", "iso-kit.mjs"));
copy(join(ANATOMY, "scripts", "inline-kit.mjs"), join(dir, "scripts", "inline-kit.mjs"));
for (const f of ["film-kit.js", "film-page.mjs", "film-timeline.mjs", "film.css"]) copy(join(FILM, "kit", f), join(dir, "kit", f));
// the pipeline: narration (Vertex), judge (agy or Vertex), recorder, muxer
for (const f of ["vertex.py", "agy.py", "take.py", "judge_takes.py", "edit_take.py", "tempo.py", "squeeze.py", "record.mjs", "mux.sh", "sweep-tags.js"]) copy(join(FILM, "scripts", f), join(dir, "scripts", f));
// this skill's own scripts: the mixer with rip/peel sounds, the persona critique, voice casting, stills, the
// pre-render checks and the speech-rate meter
for (const f of ["mix.py", "critique.py", "judge_voices.py", "audition.py", "still.mjs", "preflight.mjs", "pace.py"]) copy(join(SKILL, "scripts", f), join(dir, "scripts", f));
// the drawing: generic code plus the example's products as the starting point
for (const f of ["art.mjs", "build.mjs", "figure.css", "film-figure.css", "live.js", "model.mjs", "parts.mjs", "view.mjs"]) copy(join(EXAMPLE, f), join(dir, f));
copy(join(EXAMPLE, "film", "timeline.mjs"), join(dir, "film", "timeline.mjs"));
for (const f of readdirSync(join(EXAMPLE, "film")).filter((f) => f.startsWith("art-") && f.endsWith(".png"))) copy(join(EXAMPLE, "film", f), join(dir, "film", f));

if (demo) {
  for (const f of ["script.json", "words.json", "words-1x.json", "vo-full.wav"]) copy(join(EXAMPLE, "voice", f), join(dir, "voice", f));
  copy(join(EXAMPLE, "NOTES.md"), join(dir, "NOTES.md"));
  copy(join(EXAMPLE, "research", "report.md"), join(dir, "research", "report.md"));
  for (const f of readdirSync(join(EXAMPLE, "film")).filter((f) => f.startsWith("critique-"))) copy(join(EXAMPLE, "film", f), join(dir, "film", f));
  for (const f of ["cover.png", "caption-id.txt"]) copy(join(EXAMPLE, "out", f), join(dir, "out", f));
  console.log(`demo project at ${dir}
  cd ${dir}
  node build.mjs && node film/timeline.mjs && node build.mjs       # stills page, timeline, film page
  node scripts/preflight.mjs                                      # checks the model, keys and tags
  node scripts/still.mjs --query "azarine=0.5&rival=0.9&uv=1" --out shots/check.png
  node scripts/record.mjs --project .                             # about 2-5 min for 42 s
  python3 -I scripts/mix.py --project . && sh scripts/mux.sh . sunscreen-demo`);
} else {
  const example = JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(join(EXAMPLE, "voice", "script.json"), "utf8")));
  const starter = {
    title: "TODO: the question the film answers",
    topic: "TODO: the true facts the film must get across, with the key numbers and their sources (the critic reads this).",
    language: example.language || "Indonesian",
    languageCode: example.languageCode || "id-ID",
    platform: example.platform || "Indonesian TikTok and Instagram Reels",
    audience: example.audience || "Indonesian women 18-30",
    persona: example.persona || "a warm, smart friend who reads skincare labels",
    voicePersona: example.voicePersona,
    voice: example.voice,
    narrator: example.narrator,
    vocabulary: [],
    aliases: {},
    pauseMarkup: {},
    pauses: example.pauses,
    beats: [
      { id: "b0", tts: "TODO hook: the price gap and the question, ending on the peel word.", caption: "TODO" },
      { id: "b1", tts: "TODO product A: what most of it is, and what that makes it (gel, cream...).", caption: "TODO" },
      { id: "b2", tts: "TODO product A: its actives, each with what it does in plain words.", caption: "TODO" },
      { id: "b3", tts: "TODO product A: one surprising, sourced mechanism (the climax of this half).", caption: "TODO" },
      { id: "b4", tts: "TODO a label-reading tip the viewer can use on any pack.", caption: "TODO" },
      { id: "b5", tts: "TODO now product B, ending on the peel word.", caption: "TODO" },
      { id: "b6", tts: "TODO product B: its actives, and the one difference that matters.", caption: "TODO" },
      { id: "b7", tts: "TODO product B: what its base makes it (texture), in plain words.", caption: "TODO" },
      { id: "b8", tts: "TODO the fair verdict: what the extra money buys, and the advice that holds for both.", caption: "TODO" },
      { id: "b9", tts: "TODO a last line that runs back into the hook.", caption: "TODO" },
    ],
  };
  writeFileSync(join(dir, "voice", "script.json"), JSON.stringify(starter, null, 2));
  writeFileSync(join(dir, "NOTES.md"), `# TODO film title

## The idea

## Truth (sources for every number and claim; date read)

## Layers (how each amount was estimated: label order, caps, markers)

## Critique history

## For publishing
`);
  console.log(`new film at ${dir}
It starts as a copy of the sunscreen example's code and products. Replace, in this order:
  1. research/      facts and sources for both products (references/research.md)
  2. model.mjs      TUBES (each pack's shape and cap) and FORMULAS (layers by estimated amount)
  3. art.mjs        each label redrawn from its pack shot, then: node art.mjs
  4. node build.mjs and node scripts/still.mjs ... to check the drawing; node scripts/preflight.mjs
  5. voice/script.json, then the narration steps in SKILL.md (python3 -I scripts/pace.py for the speech rate)
  6. film/timeline.mjs (rewrite its STORY parts around your script's words), preflight, render, mix, critique`);
}
