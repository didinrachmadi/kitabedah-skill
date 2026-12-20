# Anatomy Studio

Three Claude Code skills for making "cut-open" short videos: vertical, 35-45 seconds, made for TikTok,
Instagram Reels and YouTube Shorts. Claude does all of it: the research, a detailed drawing of the real
product, an AI narrator, karaoke captions, synthesised sound and music, and a critique loop where an AI judge
watches each cut.

| | |
|---|---|
| ![magic com](skills/anatomy-film/examples/magic-com/out/cover.png) | ![sunscreen](skills/formula-film/examples/sunscreen-azarine-vs-boj/out/cover.png) |
| **anatomy-film**: "Kok magic com tahu nasinya matang?" | **formula-film**: "Sunscreen 70 ribu vs hampir 200 ribu, isinya beda apa?" |

## What's inside

| Skill | What it makes | Examples |
|---|---|---|
| **formula-film** | Product ingredient films. The printed label rips off real products, and every ingredient is stacked inside as a layer sized by its estimated amount, drawn as the raw material looks. Usually a cheap product against a pricey one. | `sunscreen-azarine-vs-boj` (42 s) |
| **anatomy-film** | Explainer films of a real machine cut open, where the moving part *is* the explanation: a thermostat clicking, a breaker tripping, a scooter's CVT. | `magic-com`, `mcb-jeglek`, `presto`, `matic` |
| **anatomy** | The drawing engine: crafted, detailed isometric figures of real objects (SVG, WebGL, 3D). Both film skills build on it. | 8 interactive figures |

`anatomy` is by [wheresryan22](https://github.com/wheresryan22/anatomy) (MIT). It is included unmodified at
the commit in `skills/anatomy/.upstream-commit`. The film skills are in Indonesian by default, but every
script, voice and rule can be switched to another language and market.

## What you need

- [Claude Code](https://claude.com/claude-code)
- Node.js 22 or newer (the recorder uses Node's built-in WebSocket)
- Python 3.10+ with numpy installed for the interpreter itself: `brew install numpy` with Homebrew Python,
  or a virtual environment. The scripts run as `python3 -I`, which ignores `pip install --user`.
- ffmpeg
- Google Chrome
- Poppler (`brew install poppler`; Ubuntu: `poppler-utils`), so Claude Code can read the pages of the PDF guide
- **A Google Cloud project with Vertex AI.** The narrator is Gemini TTS. A film costs very little: a few
  40-second takes plus transcription.
- **For the AI judge:** a Gemini model on Vertex that can watch video, in the same Google Cloud project
  (`JUDGE=vertex` and `JUDGE_MODEL=<model>`). The `agy` CLI (Google Antigravity) also works if you have it.
- **Windows:** run everything inside WSL2 with Ubuntu 24.04, using the Linux steps. The PDF guide has the
  Windows setup side by side with the Mac one.

Step-by-step setup is in `skills/anatomy-film/references/setup.md`. After installing, check your machine:

```bash
python3 skills/anatomy-film/scripts/doctor.py
```

## Install

**Option A: as a plugin (recommended).** Unzip, then in a terminal:

```bash
claude plugin marketplace add ./paket-skill-kitabedah
```

```bash
claude plugin install anatomy-studio@anatomy-studio
```

Restart Claude Code, or run `/reload-plugins`. The skills are then `/anatomy-studio:formula-film`,
`/anatomy-studio:anatomy-film` and `/anatomy-studio:anatomy`. Claude also picks them up by itself when you
describe the video you want. If this folder is on GitHub, use `claude plugin marketplace add OWNER/REPO`
instead of the local path.

**Option B: as plain skills.**

```bash
mkdir -p ~/.claude/skills && cp -R paket-skill-kitabedah/skills/* ~/.claude/skills/
```

Choose one option, not both, or every skill loads twice.

## First run: render the presto example (no cloud calls)

The anatomy-film skill ships a finished film with its recorded narration: the pressure cooker ("Kenapa duri
bandeng presto bisa lunak?", 43 s). Rendering it calls no paid service and proves Node, Chrome, ffmpeg and
Python work:

```text
Copy the presto example from the anatomy-film skill to ~/films/presto-demo, then build and render it without calling any paid service.
```

Or by hand, from the folder you unzipped in `~/films` (the same for option A and option B):

```bash
S=~/films/paket-skill-kitabedah/skills/anatomy-film/scripts
cp -R $S/../examples/presto ~/films/presto-demo
cd ~/films/presto-demo
node film/timeline.mjs && node build.mjs
node $S/record.mjs --project .
python3 -I $S/mix.py --project .
sh $S/mux.sh . presto-demo
```

The video lands in `out/`.

## Make your own

Just ask, in your own words. For example:

```text
Bikin video kupas label: sunscreen Skintific vs La Roche-Posay. Target cewek 18-30, gaya teman yang suka baca label.
```

```text
Make a formula film comparing a drugstore niacinamide serum with The Ordinary's, in English for US TikTok.
```

```text
Bikin anatomy film: kenapa dispenser air bisa panas dan dingin sekaligus?
```

Claude will:
- agree on the angle with you;
- research the facts (current ingredient lists, local prices, legal limits, sources);
- draw the real packs, write and record the script, build the timeline;
- render the film and have the judge critique it.

It sends you a phone-ready cut, a cover and a caption. Expect an hour or two for a first film.

## Use it responsibly

- **Every on-screen fact needs a source.** The skills research first and drop any claim they cannot source,
  even when the AI judge suggests it.
- **The amounts in a formula film are estimates**, and the film says so on screen ("Proporsi = perkiraan
  dari urutan label").
- **Be fair to brands.** Read what each product is; don't name winners and losers, and don't mock anyone.
  Critical reviews can draw defamation complaints.
- **Brand names are for identification only.** Nothing may suggest a brand made, sponsored or approved the
  video; the caption template says it is not affiliated. The AI judge's brand-safety notes are a second
  reader, not legal clearance.
- **The packs are redrawn illustrations.** Don't post brand photos; film your own packs for real footage.
- **Follow each platform's rules for labelling AI-generated content.** The narrator is an AI voice.

## Credits and license

- `anatomy`: © wheresryan22, MIT (see `skills/anatomy/LICENSE`).
- `anatomy-film`, `formula-film` and the packaging: MIT (see `LICENSE`).
