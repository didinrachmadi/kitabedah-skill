// Render the drawing's still page (stills/still.html, written by build.mjs) at one rip state and camera, with
// headless Chrome at 2x. Use it to look at the drawing before there is a narration or a timeline.
//   node scripts/still.mjs --query "azarine=0.5&rival=0.9&uv=1" --out shots/rip.png
//   node scripts/still.mjs --query "azarine=0.9&rival=0.9&box=310,269,170,303" --out shots/close.png --scale 1
// Query keys: each product id from model.mjs (0..1: 0 closed, 0.18 torn, 0.9 fully peeled), uv (0..1 violet
// filter marks), box (an SVG viewBox "x,y,w,h" in the page's 540x960 units). The Chrome CLI is used on purpose:
// CDP capture at widths under 600 px emulates a phone and draws the page at half scale.
import { execFileSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const project = resolve(flag("--project", "."));
const page = resolve(flag("--page", join(project, "stills", "still.html")));
const out = resolve(flag("--out", join(project, "shots", "still.png")));
const query = flag("--query", "");
const scale = flag("--scale", "2");
if (!existsSync(page)) throw new Error(`${page} not found: run node build.mjs first`);

// a misspelt product id is silently ignored by the page (that tube stays closed), so name it here
const model = join(project, "model.mjs");
if (query && existsSync(model)) {
  const { TUBES } = await import(pathToFileURL(model).href);
  const known = [...Object.keys(TUBES || {}), "uv", "box"];
  for (const key of new URLSearchParams(query).keys()) {
    if (!known.includes(key)) console.warn(`warning: query key "${key}" is not a product id in model.mjs or uv/box (known: ${known.join(", ")})`);
  }
}

const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found: install Google Chrome or set CHROME_PATH");
mkdirSync(dirname(out), { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "formula-still-"));
const started = Date.now() - 1000;
const fresh = () => existsSync(out) && statSync(out).size > 0 && statSync(out).mtimeMs >= started;
// Chrome logs to a file, not a pipe: its crash handler can outlive it and hold a pipe open
const logFile = join(profile, "chrome.log");
const log = openSync(logFile, "w");
try {
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--force-device-scale-factor=${scale}`, "--window-size=540,960", "--virtual-time-budget=5000", `--user-data-dir=${profile}`, `--screenshot=${out}`, `${pathToFileURL(page).href}${query ? "?" + query : ""}`], { stdio: ["ignore", "ignore", log], timeout: 90000 });
} catch (err) {
  // Chrome sometimes exits non-zero after writing the screenshot (GPU or sandbox noise): keep a fresh PNG
  const stderr = readFileSync(logFile, "utf8").trim();
  if (!fresh()) {
    console.error(`Chrome failed (${err.status ?? err.signal ?? err.code}) and wrote no screenshot.`);
    if (stderr) console.error(stderr.split("\n").slice(-15).join("\n"));
    process.exitCode = 1;
  } else if (stderr) console.warn(`Chrome exited with an error, but the screenshot was written. Its last message:\n${stderr.split("\n").slice(-3).join("\n")}`);
} finally {
  closeSync(log);
  rmSync(profile, { recursive: true, force: true });
}
if (fresh()) console.log("wrote", out);
