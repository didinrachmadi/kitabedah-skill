// Scaffold a film project: copies the anatomy kit and the film kit into DIR/kit, the inline-kit helper into
// DIR/scripts, and writes a starter voice/script.json. The figure itself (model, parts, view, build, live,
// figure.css, film/timeline.mjs) is authored per object: start from the closest example in ../examples.
//   node new.mjs DIR
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// The anatomy skill: $ANATOMY_SKILL, else next to this skill (a skills folder or a plugin), else ~/.claude/skills.
const ANATOMY = [process.env.ANATOMY_SKILL, join(SKILL, "..", "anatomy"), join(homedir(), ".claude", "skills", "anatomy")].find((p) => p && existsSync(join(p, "kit", "iso-kit.mjs")));
if (!ANATOMY) throw new Error("anatomy skill not found: install it next to anatomy-film or set ANATOMY_SKILL (see references/setup.md)");
const dir = resolve(process.argv[2] || ".");
for (const sub of ["kit", "scripts", "voice", "film", "out", "shots"]) mkdirSync(join(dir, sub), { recursive: true });
for (const file of ["iso-kit.mjs", "lathe.mjs", "gl.mjs", "tube.mjs", "audit.mjs"]) {
  const from = join(ANATOMY, "kit", file);
  if (existsSync(from)) copyFileSync(from, join(dir, "kit", file));
}
copyFileSync(join(ANATOMY, "scripts", "inline-kit.mjs"), join(dir, "scripts", "inline-kit.mjs"));
for (const file of ["film-kit.js", "film-page.mjs", "film-timeline.mjs", "film.css"]) copyFileSync(join(SKILL, "kit", file), join(dir, "kit", file));
const script = join(dir, "voice", "script.json");
if (!existsSync(script)) {
  writeFileSync(script, JSON.stringify({
    title: "Kok bisa …?",
    topic: "One or two sentences of the true science the film must get across, for the critic.",
    voice: "Sadachbia",
    narrator: "One consistent narrator for the whole script: a friendly young Indonesian guy explaining science on TikTok, casual Jakarta tone, curious and warm. Keep the same voice, pitch and energy from the first line to the last. Short natural pauses between sentences.",
    vocabulary: [],
    aliases: {},
    pauseMarkup: { "... klik!": " <short pause> klik!" },
    pauses: { sentence: 0.25, comma: 0.16, inner: 0.1, before: {}, after: {} },
    beats: [
      { id: "b0", tts: "Kamu pasti kenal bunyi ini.", caption: "Kamu pasti kenal bunyi ini." },
      { id: "b1", tts: "…", caption: "…" },
    ],
  }, null, 2));
}
console.log(`scaffolded ${dir}\n  next: write model.mjs, parts.mjs, view.mjs, build.mjs, live.js, figure.css and film/timeline.mjs (copy the closest example), then fill voice/script.json`);
