// MCB "jeglek": PLN's 1-pole 4 A current-limiting miniature circuit breaker on a DIN rail in a meter box, with its
// near side cover off. node build.mjs writes mcb.html and mcb-dark.html (interactive card) and, when
// film/timeline.json exists, film/film.html.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { kitScript } from "./scripts/inline-kit.mjs";
import { filmPage } from "./kit/film-page.mjs";
import { MCB, LOADS, simulate } from "./model.mjs";
import { BODY, COIL, slabSvg, rect, band, planeX, planeY, matrixAttr, fix } from "./parts.mjs";
import { W, H, P } from "./view.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => (d ? k.lineSvg(d, style) : "");
const block = (poly, s0, s1, mat, tone = "mid") => slabSvg(P, poly, s0, s1, `mat-${mat}`, tone);
const rod = (axis, o, s0, s1, r, mat, tone = "mid") => `<g class="mat-${mat}">${S(G.solidOf([[s0, r], [s1, r]], G.frameAlong(o, axis), P), { tone })}</g>`;
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];
const MID = BODY.mid;
const WIDTH = BODY.width;
const w = BODY.wall;

// The back panel of the meter box and a 35 mm top-hat rail (7.5 mm deep) screwed to it.
const TOPHAT = [[0, 55], [0, 62], [-13, 62], [-13, 118], [0, 118], [0, 125], [-2, 125], [-2, 120], [-15, 120], [-15, 60], [-2, 60], [-2, 55]];
function mounting() {
  const out = [block(rect(-22, -34, -15, 236), -54, 96, "plate", "lo")];
  for (const [y, z] of [[-40, 214], [70, 214], [-40, -14], [70, -14]]) out.push(`<path class="mb-hole" d="${k.pathOf(k.circleRing(0, 0, 2.2, 16).map(([u, v]) => at([-15, y + u, z + v])), true)}"/>`);
  out.push(block(TOPHAT, -54, 96, "rail"));
  // Slots along the rail web, every 25 mm, where they are not behind the breaker.
  for (const y of [-44, -8, 48, 84]) {
    const pts = [[y - 6, 86], [y + 6, 86], [y + 6, 94], [y - 6, 94]].map(([u, v]) => at([-13, u, v]));
    if (y < 0 || y > WIDTH) out.push(`<path class="mb-hole" d="${k.pathOf(pts, true)}"/>`);
  }
  for (const y of [-40, 78]) {
    out.push(rod(X, [0, y, 90], -13, -10.6, 4.4, "steel"));
    const m = matrixAttr(planeX(P, -10.6));
    out.push(`<g transform="${m}"><path class="iso-line" data-tone="mid" d="M${fix(y - 4.4)} 90H${fix(y + 4.4)}M${y} 85.6V94.4" style="vector-effect:non-scaling-stroke"/></g>`);
  }
  return out.join("");
}

// The housing: the far side wall and the perimeter walls of a 17.5 mm module, near side cover removed.
const OUTLINE = [[3, 0], [85, 0], [88, 3], [88, 45], [133, 45], [136, 48], [136, 132], [133, 135], [88, 135], [88, 177], [85, 180], [3, 180], [0, 177], [0, 3]];
const FAR_WALLS = [rect(0, 3, w, 177), rect(3, 0, 85, w), rect(88, 45, 133, 45 + w)];
const NEAR_WALLS = [
  ["top", rect(3, 180 - w, 85, 180)],
  ["shoulder-top", rect(88 - w, 135, 88, 177)],
  ["neck-top", rect(88, 135 - w, 133, 135)],
  ["neck-front-high", rect(136 - w, 103, 136, 132)],
  ["shoulder-low", rect(88 - w, 3, 88, 45)],
  ["neck-front-low", rect(136 - w, 48, 136, 77)],
];
function housingBack() {
  const out = [block(OUTLINE, 0, w, "housing", "lo")];
  for (const r of FAR_WALLS) out.push(block(r, 0, WIDTH, "housing", "lo"));
  // Moulded ribs and the two shelves that box in the arc chute.
  out.push(block(rect(w, 118.6, 44, 120.4), w, WIDTH - 2, "housing"));
  out.push(block(rect(w, 78.4, 46, 80.2), w, WIDTH - 2, "housing"));
  out.push(block(rect(60, 146.8, 88 - w, 148.6), w, WIDTH - 2, "housing"));
  // Rivets that hold the two half-shells together.
  for (const [x, z] of [[20, 30], [22, 160], [124, 120], [124, 58]]) {
    out.push(rod(Y, [x, 0, z], w, WIDTH - 1.6, 2.4, "housing"));
    out.push(`<path class="mb-hole" d="${k.pathOf(k.circleRing(0, 0, 1.1, 14).map(([u, v]) => at([x + u, WIDTH - 1.6, z + v])), true)}"/>`);
  }
  // DIN clip: a sliding latch on the back with its pull tab below the case and a spring above it.
  out.push(block(rect(2.6, -7, 9.8, 26), 8, 27, "dark"));
  out.push(block(rect(4.4, -10, 8, -7), 12, 23, "dark"));
  out.push(block(rect(3.2, 41.6, 9.2, 44.2), 13, 22, "housing"));
  const spring = Array.from({ length: 13 }, (_, i) => [i === 0 || i === 12 ? 6.1 : i % 2 ? 7.6 : 4.6, 26 + (i * 15.6) / 12]);
  out.push(L(k.pathOf(spring.map(([x, z]) => at([x, MID, z]))), { tone: "mid" }));
  out.push(k.dotsSvg([at([6.1, MID, 26]), at([6.1, MID, 41.6])], { size: 0.55, tone: "mid" }));
  return out.join("");
}

function nearWalls() {
  const out = [];
  for (const [name, r] of NEAR_WALLS) out.push(`<g data-wall="${name}">${block(r, 0, WIDTH, "housing")}</g>`);
  // The toggle window in the neck front: wall either side of an 18-unit slot (the near side is drawn
  // after the toggle, which passes behind it).
  out.push(block(rect(136 - w, 77, 136, 103), 0, 8.4, "housing"));
  out.push(frontLabel());
  return out.join("");
}
const slotNear = () => block(rect(136 - w, 77, 136, 103), 26.6, WIDTH, "housing");

// Print on the neck front (x = 136), in a plane where u runs left to right across the module.
function frontLabel() {
  const { sinA, cosA, sinE, cosE, k: s } = k.cameraOf(P);
  const [x0, y0] = at([136, WIDTH, 0]);
  const m = matrixAttr([cosA * s, -sinA * sinE * s, 0, -cosE * s, x0, y0]);
  const text = (u, v, size, body, weight = 600, anchor = "middle") => `<text class="mb-print" x="${u}" y="${-v}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" transform="scale(1 -1)">${body}</text>`;
  // PLN's limiter: the rating big, its type and standard small (no breaking capacity: PLN's is unpublished).
  const t = [
    text(17.5, 119.6, 10.5, "4A", 800),
    text(17.5, 111.4, 3.4, "CL · 230V~"),
    text(17.5, 72, 2.8, "ON ▲  ▼ OFF", 700),
    `<rect class="mb-printbox" x="7" y="${-66}" width="21" height="7" transform="scale(1 -1)"/>`,
    text(17.5, 60.6, 3.6, "PLN", 800),
    text(17.5, 53.6, 2.6, "SPLN 108"),
    `<rect class="mb-window" data-indicator x="28.2" y="${-97}" width="4.6" height="12" rx="0.8" transform="scale(1 -1)"/>`,
  ];
  return `<g class="mb-label" transform="${m}">${t.join("")}</g>`;
}

// The arc chute: nine steel splitter plates between two copper runners, on a fibre holder.
function chute() {
  const out = [block(rect(6, 82, 42, 118), 3.4, 6, "fiber", "lo")];
  out.push(block(band([[51.4, 100.4], [42, 84.2], [8.6, 83.2]], 1.6), 9, 26, "copper"));
  for (let i = 0; i < 9; i++) {
    const z0 = 85.4 + i * 3.4;
    out.push(`<g data-part="chute">${block(rect(8.4, z0, 40, z0 + 1.2), 6, 29, "chute")}</g>`);
    const top = z0 + 1.2;
    out.push(L(k.pathOf([at([40, 6, top]), at([40, 29, top])]) + k.pathOf([at([40, 11, top]), at([33.6, MID, top]), at([40, 24, top])]), { tone: "lo" }));
  }
  out.push(block(band([[44.6, 115.4], [30, 117], [8.6, 117.4]], 1.6), 9, 26, "copper"));
  return out.join("");
}

// Terminals: a box clamp around each wire, the copper terminal plate the wire is pressed against, and the
// screw that pulls the cage toward the front.
function terminal(z0, z1, screwZ, name) {
  const out = [];
  out.push(block(rect(62, z0 + 2, 64.4, z1 - 2), 9, 26, "copper"));
  out.push(rod(Z, [70, MID, 0], z0 + 2, z1 - 2, 1.6, "copper", "mid"));
  const bars = [rect(56, z0, 82, z0 + 3.4), rect(56, z1 - 3.4, 82, z1), rect(56, z0 + 3.4, 60, z1 - 3.4), rect(78, z0 + 3.4, 82, z1 - 3.4)];
  for (const r of bars) out.push(block(r, 6, 29, "steel"));
  out.push(rod(X, [0, MID, screwZ], 82, 86, 1.8, "steel"));
  return `<g data-part="${name}">${out.join("")}</g>`;
}
function screwHead(z) {
  const head = rod(X, [0, MID, z], 86, 89.4, 4.4, "steel");
  const m = matrixAttr(planeX(P, 89.4));
  return head + `<g transform="${m}"><path class="iso-line" data-tone="mid" d="M${fix(MID - 4.4)} ${z}H${fix(MID + 4.4)}M${MID} ${z - 4.4}V${z + 4.4}" style="vector-effect:non-scaling-stroke"/></g>`;
}

// The thermal path: the bimetal's clamp block with its calibration screw, and the strip to the load terminal.
function bimetalBlock() {
  const out = [];
  out.push(block(band([[79.4, 33], [74, 29.4], [70, 26.6]], 3.2), 12, 23, "copper"));
  out.push(`<g data-part="clamp">${block(rect(72, 32, 86, 42), 6, 29, "brass")}</g>`);
  out.push(k.dotsSvg([at([75.4, 29, 37]), at([82.6, 29, 37])], { size: 0.9, tone: "mid" }));
  out.push(rod(Z, [83, MID, 0], 42, 44.4, 2.2, "steel"));
  out.push(L(k.pathOf([at([83 - 1.6, MID - 1.6, 44.4]), at([83 + 1.6, MID + 1.6, 44.4])]), { tone: "mid" }));
  return out.join("");
}

// The magnetic path: the coil on its bobbin, its leads, and the fixed contact under it.
function coil() {
  const F = G.frameAlong([COIL.x, MID, 0], Z);
  const out = [];
  out.push(`<g class="mat-dark">${S(G.solidOf([[122.6, 8.8], [124, 8.8]], F, P), { tone: "mid" })}</g>`);
  out.push(`<g class="mat-copper" data-part="coil">${S(G.solidOf([[124, 7.4], [148.8, 7.4]], F, P), { tone: "mid", inner: Array.from({ length: 20 }, (_, i) => L(G.arcOf(F, 125 + i * 1.2, 7.4, P), { tone: "lo" })).join("") })}</g>`);
  out.push(`<g class="mat-dark">${S(G.solidOf([[148.8, 8.8], [150.2, 8.8]], F, P), { tone: "mid" })}</g>`);
  return out.join("");
}
function fixedContact() {
  const bracket = [[44, 113.6], [58.4, 113.6], [58.4, 123.4], [55.6, 123.4], [55.6, 116.4], [44, 116.4]];
  return `<g data-part="fixed">${block(bracket, 11.5, 23.5, "copper")}${block(rect(45, 112.2, 54.2, 113.6), 12.5, 22.5, "silver")}</g>`;
}
function topStrip() {
  return block(band([[63, 155], [58.6, 153], [55.8, 150.6]], 2.6), 12, 23, "copper");
}

// Wires: black PVC insulation outside the case, stripped copper inside the clamps.
const wireTop = () => `<g data-part="wire">${rod(Z, [70, MID, 0], 180, 266, 3.4, "wire", "mid")}</g>`;
const wireBottom = () => `<g data-part="wire">${rod(Z, [70, MID, 0], -86, 0, 3.4, "wire", "mid")}</g>`;
const togglePin = () => rod(Y, [TOGGLE_PIVOT[0], 0, TOGGLE_PIVOT[1]], 8.6, 26.4, 2, "steel");
const TOGGLE_PIVOT = [112, 90];

const run = simulate();

const svgBody = [
  mounting(),
  housingBack(),
  chute(),
  terminal(6, 28, 17, "terminal-load"),
  bimetalBlock(),
  `<g data-dyn="bimetal" data-part="bimetal"></g>`,
  `<g data-dyn="braid" data-part="braid"></g>`,
  `<g data-dyn="link"></g>`,
  rod(Y, [76, 0, 100], 3.4, 31.4, 1.5, "steel"),
  `<g data-dyn="arm" data-part="arm"></g>`,
  rod(Y, [81, 0, 121.5], w, 19.8, 1.6, "housing"),
  `<g data-dyn="spring" data-part="spring"></g>`,
  `<g data-dyn="striker" data-part="striker"></g>`,
  fixedContact(),
  coil(),
  topStrip(),
  terminal(150.6, 173.4, 162, "terminal-line"),
  rod(Y, [92, 0, 86], 18.6, 28.4, 1.3, "steel"),
  `<g data-dyn="latch" data-part="latch"></g>`,
  `<g data-dyn="trip" data-part="trip"></g>`,
  `<g data-dyn="arc" class="mb-arc"></g>`,
  `<g data-dyn="flow-in" class="mb-flow"></g>`,
  nearWalls(),
  screwHead(162),
  screwHead(17),
  togglePin(),
  `<g data-dyn="toggle" data-part="toggle"></g>`,
  slotNear(),
  wireTop(),
  wireBottom(),
  `<g data-dyn="flow-out" class="mb-flow"></g>`,
];

const DATA = { P, W, H, MCB, LOADS, trippedAt: run.trippedAt, mid: MID, flowY: 24 };
const label = "Potongan sebuah MCB 1 kutub 4 A pembatas arus PLN pada rel DIN di kotak meteran, tutup sampingnya dibuka. Arus masuk dari kabel atas, lewat kumparan magnet, kontak, lengan kontak, kabel serabut tembaga, bilah bimetal, lalu keluar ke kabel bawah. Kalau arus terlalu besar terlalu lama, bimetal memanas dan melengkung sampai mendorong tuas pemicu; pengunci lepas, pegas membuka kontak, busur api dipadamkan di ruang pemadam, dan tuas jatuh ke OFF.";
const svg = `<svg class="iso-svg mb-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${svgBody.join("")}</svg>`;

const FIGURE_CSS = readFileSync(join(HERE, "figure.css"), "utf8");
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const script = kitScript() + "\n" + strip("model.mjs") + "\n" + strip("parts.mjs") + "\nconst DATA = " + JSON.stringify(DATA) + ";\n" + readFileSync(join(HERE, "live.js"), "utf8");

function cardPage(theme) {
  const body = k.plateHtml({
    fig: "Fig 2",
    title: "MCB 4 A",
    hint: "Spasi menaikkan tuas · ← → waktu",
    readout: "0.7 A · aman",
    keys: [
      { mark: "lit", label: "Bilah bimetal: melengkung kalau dipanasi arus" },
      { mark: "red", label: "Arus lewat MCB, merah kalau melebihi 4 A" },
      { mark: "raised", label: "Ruang pemadam busur: 9 pelat baja" },
    ],
    caption: `MCB 4 A, pembatas arus PLN (tipe CL, SPLN 108) untuk rumah 900 VA (4 A × 220 V ≈ 880 W). Lampu, TV dan kulkas 150 W, lalu magic com 400 W, setrika 350 W dan dispenser 350 W: 1250 W ÷ 220 V = 5,7 A. Arus yang lewat memanaskan bilah bimetal; di atas sekitar 1,2 × arus pengenal ia terus memanas sampai melengkung cukup jauh untuk mendorong tuas pemicu. Di sini itu terjadi ${Math.round(run.trippedAt - 120)} detik setelah dispenser menyala. Kalau korsleting, kumparan langsung menyentak: kontak terbuka dalam sekitar 0,5 milidetik.`,
    body: `<div class="iso-stage mb-stage" tabindex="0" role="slider" aria-label="MCB: Spasi menaikkan tuas, panah kiri dan kanan memajukan atau memundurkan waktu" aria-valuemin="0" aria-valuemax="400" aria-valuenow="0">${svg}</div><div class="mb-live" aria-live="polite"></div>`,
  });
  return k.pageHtml({ title: "MCB", theme, body: `<style>${FIGURE_CSS}</style>${body}`, script, width: 640 });
}

if (!process.argv.includes("--film-only")) {
  writeFileSync(join(HERE, "mcb.html"), cardPage("light"));
  writeFileSync(join(HERE, "mcb-dark.html"), cardPage("dark"));
  console.log("wrote mcb.html, mcb-dark.html", (svg.length / 1024).toFixed(0) + " KB svg");
}
const timelinePath = join(HERE, "film", "timeline.json");
if (existsSync(timelinePath)) {
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  const filmCss = existsSync(join(HERE, "film-figure.css")) ? readFileSync(join(HERE, "film-figure.css"), "utf8") : "";
  writeFileSync(join(HERE, "film", "film.html"), filmPage({ svg, script, timeline, css: FIGURE_CSS + filmCss, unit: "A", spark: timeline.spark, tags: timeline.tagList || [], title: "MCB film" }));
  console.log("wrote film/film.html");
}
