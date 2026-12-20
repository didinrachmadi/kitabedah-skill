// The printed labels, redrawn from the real packs, in art space: 55 wide (left seam to right seam, around
// the front half) by 100 tall (crimp top 0 to the shoulder 100). node art.mjs rasterises each to
// film/art-<name>.png (the page maps the PNG onto the tube, so the label is one image, no seams).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const f = (v) => +v.toFixed(3);
const T = (x, y, text, { size, len, fill = "#ffffff", weight = 800, family = "'Avenir Next',sans-serif", anchor = "middle", spacing = 0 }) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" font-weight="${weight}" font-family="${family}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${spacing}"${len ? ` textLength="${len}" lengthAdjust="spacingAndGlyphs"` : ""}>${text}</text>`;

// Azarine Hydrasoothe Sunscreen Gel SPF 45 PA++++, from the brand's own pack shot.
function azarine() {
  const TEAL = "#3fb0a0";
  const YEL = "#f3bf1c";
  const INK = "#1c2626";
  const out = [`<rect x="-3" y="-3" width="61" height="106" fill="#ffffff"/>`];
  const cx = 27.5;
  const cy = 47.2;
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + 0.02;
    const a1 = a0 + ((Math.PI * 2) / n) * 0.58;
    out.push(`<path d="M${cx} ${cy}L${f(cx + 140 * Math.cos(a0))} ${f(cy + 140 * Math.sin(a0))}L${f(cx + 140 * Math.cos(a1))} ${f(cy + 140 * Math.sin(a1))}Z" fill="${i % 2 ? YEL : TEAL}"/>`);
  }
  out.push(`<rect x="11.3" y="14.3" width="32.4" height="75.2" fill="${TEAL}"/>`);
  out.push(`<rect x="-3" y="89.4" width="61" height="13.6" fill="${YEL}"/>`);
  out.push(T(27.3, 21.7, "azarine", { size: 5.4, len: 20.6, weight: 400, family: "Optima,'Avenir Next',serif", spacing: 0.2 }));
  out.push(T(38.9, 19.4, "®", { size: 1.4, weight: 500 }));
  out.push(T(27.4, 34.1, "HYDRASOOTHE", { size: 4.9, len: 22.8, fill: YEL, family: "'Avenir Next Condensed','Avenir Next',sans-serif", weight: 800 }));
  out.push(T(27.4, 39.5, "SUNSCREEN", { size: 5.6, len: 21.9, family: "'Avenir Next',sans-serif", weight: 800 }));
  out.push(T(27.5, 44.4, "GEL", { size: 5.6, len: 8.2, family: "'Avenir Next',sans-serif", weight: 800 }));
  out.push(`<circle cx="27.5" cy="55.3" r="9.3" fill="#ffffff"/><circle cx="27.5" cy="55.3" r="8.55" fill="none" stroke="${YEL}" stroke-width=".62"/>`);
  out.push(T(27.5, 52.0, "TOTAL", { size: 2.35, len: 8.8, fill: TEAL, weight: 600 }));
  out.push(T(23.2, 56.6, "SPF", { size: 2.3, len: 3.9, fill: TEAL, weight: 700 }));
  out.push(T(29.6, 60.2, "45", { size: 8.7, len: 8.7, fill: TEAL, weight: 700 }));
  out.push(T(27.3, 62.5, "PA ++++", { size: 2.0, len: 8.6, fill: TEAL, weight: 700 }));
  out.push(T(27.5, 75.9, "No Whitecast", { size: 2.05, len: 12.6, weight: 700 }));
  out.push(`<rect x="24.6" y="78.2" width="5.8" height=".2" fill="#ffffff"/>`);
  out.push(T(27.5, 82.3, "Daily Skin Protection", { size: 1.8, len: 17.4, weight: 600 }));
  out.push(T(27.5, 85.0, "for the Sunscreen Haters", { size: 1.8, len: 18.2, weight: 600 }));
  out.push(T(27.5, 95.9, "+BLUE LIGHT PROTECTION", { size: 2.1, len: 28.4, fill: INK, weight: 800, spacing: 0.1 }));
  return out.join("");
}

// A brush stroke: a polygon around a slightly bent line, thick in the middle, tapered at both ends.
function brush([x0, y0], [x1, y1], w, { bend = 0.12, head = 0.25, tail = 0.5 } = {}) {
  const n = 14;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const L = [];
  const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = bend * len * 4 * t * (1 - t);
    const px = x0 + dx * t + nx * off;
    const py = y0 + dy * t + ny * off;
    // pressed at the start, a full body, lifting off at the end
    const ww = (w / 2) * Math.min(1, 0.35 + t / head) * Math.min(1, 0.2 + (1 - t) / tail);
    L.push([px + nx * ww, py + ny * ww]);
    R.push([px - nx * ww, py - ny * ww]);
  }
  return "M" + [...L, ...R.reverse()].map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + "Z";
}
// The 조선미녀 brush logo, drawn as strokes in two lines (조선 / 미녀), each syllable in a 10 x 10 box.
function joseonLogo() {
  const S = {
    조: [[[2, 1.6], [7.6, 1.2], 1.1], [[5, 1.7], [1.7, 5.3], 1.25], [[4.4, 3.1], [7.9, 5.2], 1.2], [[4.9, 5.4], [4.9, 7.2], 1.1], [[0.6, 7.7], [9.3, 7.3], 1.35]],
    선: [[[3.1, 0.9], [0.5, 5.6], 1.3], [[2.6, 2.9], [5.1, 5.3], 1.15], [[8.1, 0.5], [8.0, 6.9], 1.3], [[5.5, 3.4], [7.9, 3.3], 1.0], [[2.0, 6.7], [2.1, 9.1], 1.15], [[2.1, 9.1], [8.8, 8.8], 1.2]],
    미: [[[1.0, 1.4], [1.3, 8.0], 1.2], [[1.0, 1.5], [5.7, 1.2], 1.1], [[5.6, 1.3], [5.4, 7.8], 1.15], [[1.3, 7.9], [5.4, 7.7], 1.05], [[8.1, 0.4], [7.9, 9.6], 1.4]],
    녀: [[[1.3, 1.4], [1.2, 7.5], 1.2], [[1.2, 7.5], [5.3, 7.1], 1.1], [[8.2, 0.4], [8.0, 9.6], 1.4], [[5.5, 3.0], [8.0, 2.9], 1.0], [[5.5, 5.6], [8.0, 5.5], 1.0]],
  };
  const glyph = (ch, ox, oy) => S[ch].map(([a, b, w], i) => `<path d="${brush([a[0] + ox, a[1] + oy], [b[0] + ox, b[1] + oy], w, { bend: i % 2 ? -0.1 : 0.12 })}"/>`).join("");
  return `<g fill="#1f1b18">${glyph("조", 0, 0)}${glyph("선", 10.5, 0)}${glyph("미", 0, 11)}${glyph("녀", 10.5, 11)}</g>`;
}

// Beauty of Joseon Relief Sun : Rice + Niacinamide SPF50+ PA++++, from the brand's own pack shot: a cream
// tube, four lines printed up its length (read bottom to top), the 조선미녀 brush mark and its red seal.
// Drawn in millimetres (55 across the front half, 137 from the crimp top to the shoulder), then squeezed
// into art space, where 7..100 is the 130 mm body.
function rival() {
  const CREAM = "#ece5d7";
  const INK = "#3a3430";
  const out = [`<rect x="-3" y="-3" width="61" height="106" fill="${CREAM}"/>`];
  const body = [];
  const up = (x, y, text, opts) => `<g transform="translate(${f(x)} ${f(y)}) rotate(-90)">${T(0, 0, text, { anchor: "start", ...opts })}</g>`;
  // baselines sit right of each line's centre: rotated text grows toward -x
  body.push(up(20.3 + 0.62, 79.2, "Beauty of Joseon", { size: 1.9, len: 18, fill: "#4a443e", weight: 400, family: "'Baskerville','Times New Roman',serif" }));
  body.push(up(26.0 + 0.6, 79.4, "맑은쌀 선크림", { size: 1.8, len: 15.2, fill: "#4a443e", weight: 400, family: "AppleMyungjo,serif" }));
  body.push(up(30.0 + 0.95, 79.4, "Relief Sun : Rice + Niacinamide", { size: 2.75, len: 42.7, fill: INK, weight: 400, family: "'Baskerville','Times New Roman',serif" }));
  body.push(up(35.4 + 1.05, 79.1, "SPF 50+ PA++++", { size: 3.0, len: 24.4, fill: "#34302c", weight: 700, family: "'Helvetica Neue',Helvetica,Arial,sans-serif" }));
  // the brush mark, its two lines turned to read up the tube, and the seal beside 녀
  body.push(`<g transform="translate(19.2 105.2) rotate(-90) scale(.72)">${joseonLogo()}</g>`);
  body.push(`<g transform="translate(34.9 90.6) rotate(-90)"><rect x="-1.15" y="-1.15" width="2.3" height="2.3" rx=".35" fill="#c8312b"/><path d="M-.6 -.55H-.08V.6M.12 -.55H.6M.36 -.55V.6M.12 .05H.6" stroke="#f6e9e2" stroke-width=".22" fill="none"/></g>`);
  out.push(`<g transform="translate(0 7) scale(1 ${f(93 / 130)}) translate(0 -7)">${body.join("")}</g>`);
  return out.join("");
}

export const ARTS = { azarine, rival };
export function artSvg(name, px = 20) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${55 * px}" height="${100 * px}" viewBox="0 0 55 100">${ARTS[name]()}</svg>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"].find((p) => p && existsSync(p));
  if (!chrome) throw new Error("Chrome not found: install Google Chrome or set CHROME_PATH");
  const tmp = join(HERE, "film", "art");
  mkdirSync(tmp, { recursive: true });
  for (const name of Object.keys(ARTS).filter((n) => !process.argv[2] || n === process.argv[2])) {
    const html = join(tmp, `${name}.html`);
    writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}svg{display:block}</style></head><body>${artSvg(name)}</body></html>`);
    const png = join(HERE, "film", `art-${name}.png`);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1100,2000", "--virtual-time-budget=1500", `--screenshot=${png}`, `file://${html}`], { stdio: "ignore" });
    console.log("wrote", png);
  }
}
