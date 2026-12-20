# Setup: everything a new machine needs

The film skills (`anatomy-film`, `formula-film`) drive a real toolchain:
- headless Chrome renders every frame;
- ffmpeg encodes;
- numpy synthesises the sound;
- Gemini on Google Cloud (Vertex AI) speaks and transcribes the narration;
- a model that can watch video judges each cut.

Do this once per machine, then run `python3 <anatomy-film>/scripts/doctor.py`. It checks every item below and says what is missing.

Tested on macOS (Apple silicon). Linux works the same way. On Windows, use WSL.

## 1. Tools

| Tool | Why | macOS (Homebrew) |
|---|---|---|
| Claude Code | runs the skills | https://claude.com/claude-code |
| Node.js 22+ | builds the drawing, records the film (uses Node's built-in WebSocket) | `brew install node` |
| Python 3.10+ with numpy | narration helpers, the sound mixer | `brew install python numpy` (see the note below) |
| ffmpeg (with libx264) | video and audio encoding | `brew install ffmpeg` |
| Google Chrome | renders stills and frames headless | `brew install --cask google-chrome` |
| Google Cloud CLI (`gcloud`) | auth for Gemini TTS and transcription | `brew install --cask google-cloud-sdk` |
| Poppler (`pdftoppm`) | lets Claude Code's Read tool open PDF pages, such as the guide's Runbook | `brew install poppler` (Ubuntu: `sudo apt install poppler-utils`) |

Chrome is found automatically in its usual places on macOS, Linux and Windows. Anywhere else, set `CHROME_PATH=/path/to/chrome`.

**numpy and `python3 -I`.** Every script runs as `python3 -I`, which ignores your user site-packages. So
numpy must be installed for the interpreter itself. Two ways:
- With Homebrew Python: `brew install numpy`.
- With a virtual environment: `python3 -m venv ~/.venvs/film && ~/.venvs/film/bin/pip install numpy`, then
  `source ~/.venvs/film/bin/activate` before running the scripts.

`pip install --user numpy` will look installed but fail under `-I`. Newer Pythons also refuse a plain
`pip install` ("externally managed").

## 2. Google Cloud (narration)

The narrator is Gemini TTS, and word timings come from Gemini transcription, both through Vertex AI. You need a Google Cloud project with billing turned on. One film costs very little: a few TTS takes of about 40 s each, plus their transcriptions.

```bash
gcloud auth login
```

```bash
gcloud config set project YOUR_PROJECT_ID
```

```bash
gcloud services enable aiplatform.googleapis.com
```

The scripts call `gcloud auth print-access-token` for every request, so you only need to stay logged in. To use a different project without changing gcloud's default, set `VERTEX_PROJECT=...`.

**Models change often.** `scripts/vertex.py` names the TTS and transcription models (`TTS_MODEL`, `TRANSCRIBE_MODEL`). Before a new film, check Google's current Vertex AI model docs, and override with environment variables if newer models exist:

```bash
export TTS_MODEL=gemini-3.8-flash-tts
```

```bash
export TRANSCRIBE_MODEL=gemini-3.5-transcribe-preview
```

If a model returns 404, it was renamed or retired: read the docs and set the new name. If you get 403, the Vertex AI API is not enabled or your account lacks access. `VERTEX_LOCATION` defaults to `global`.

**Other languages.** Transcription defaults to Indonesian (`id-ID`). For another language, set
`"languageCode"` in the project's `voice/script.json`, for example `"en-US"`. The TTS reads the script in
whatever language it is written in.

## 3. The judge (optional but recommended)

Two steps ask a multimodal model for an opinion. `judge_takes.py` listens to the narration takes and picks the best one. `critique.py` watches a rendered cut and returns a blunt short-form critique.

- **Default: `agy`** (the Google Antigravity CLI, Gemini 3.8 Flash). If `agy` is on your PATH and signed in, it is used headless with the flags in `scripts/agy.py`.
- **Without agy:** set `JUDGE_MODEL` to a current Gemini model on Vertex that accepts audio and video (for example `gemini-3.8-flash`). The same prompts go to Vertex, with the files attached inline. A video over 18 MB is swapped for its `-phone.mp4` copy. Set `JUDGE=vertex` to force this route even when agy is installed.
- **Neither:** skip the judge steps. Pick the take by ear and watch the cut yourself on a phone.

The judge samples about one frame per second. It cannot see a 0.4 s shake or punch-in, and it always asks for live-action footage. Treat its pacing, clarity, legibility and brand-safety notes as the valuable part.

## 4. Fonts

The drawings use macOS system fonts: Avenir Next, Optima, Baskerville, Helvetica Neue, AppleMyungjo, and New York (`ui-serif`). On Linux, install similar fonts, for example `fonts-noto` and `fonts-noto-cjk`, or edit the font stacks in the project's CSS and `art.mjs`. Otherwise Chrome falls back to its defaults and the labels look different.

## 5. Shells

Run commands with `bash`, or quote carefully in zsh:
- zsh treats a bare `===` as a command (`echo ===` fails).
- zsh does not split `$var` into words in a `for` loop.

## Environment variables

| Variable | Default | What it does |
|---|---|---|
| `VERTEX_PROJECT` | `gcloud config get-value project` | Google Cloud project for TTS and transcription |
| `VERTEX_LOCATION` | `global` | Vertex AI location |
| `TTS_MODEL`, `TRANSCRIBE_MODEL` | see `vertex.py` | Model names: check the docs before each film |
| `JUDGE` | (unset) | `vertex` forces the Vertex judge even when agy exists |
| `JUDGE_MODEL` | (unset) | Gemini model for the Vertex judge |
| `CHROME_PATH` | auto | Chrome or Chromium binary |
| `ANATOMY_SKILL` | next to anatomy-film | Where the `anatomy` skill lives, if not alongside |
