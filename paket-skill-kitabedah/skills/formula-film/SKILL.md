---
name: formula-film
description: Make a 35-45 second vertical video (TikTok, Instagram Reels, YouTube Shorts; 1080x1920) that rips the printed label off real products and shows what is inside - every ingredient stacked as a layer sized by its estimated amount (from the label's order and the legal maximums) and drawn as the raw material really looks - usually a cheap product against a pricey one, with one warm AI narrator, karaoke captions, paper-tear sound design and an AI critique loop. Use it whenever someone wants an ingredient or INCI breakdown video, a "kupas label" / "isinya apa sih" / "murah vs mahal" / dupe-vs-original skincare comparison, a sunscreen, serum, moisturizer or cleanser formula reveal, a "read the label with me" short, or says "make a video like the sunscreen one", even if they never say "formula" or "film".
license: MIT
compatibility: Claude Code with Node 22+, Python 3 with numpy, ffmpeg, Google Chrome, and gcloud logged in to a Google Cloud project with Vertex AI (Gemini narration). The agy CLI is optional as the judge. Needs the anatomy and anatomy-film skills installed next to this one (same skills folder or plugin).
---

# Formula film

The printed label tears down the middle with a *sreek*, curls back like real paper, and the tube underneath
is clear. Inside, the formula is stacked bottom to top in label order. There is water with bubbles, glycerin as
a syrup, the UV filters as a pale oil and a crystalline powder, and the tiny actives as specks above a dotted
line where everything is 1 % or less. A warm narrator reads the label like a friend. Then the second product
tears open and the difference shows itself: three filters against four, a gel against a cream.

One finished episode ships as the reference: `examples/sunscreen-azarine-vs-boj/` (42 s, Indonesian). It
compares Azarine Hydrasoothe (±Rp70k) with Beauty of Joseon Relief Sun (±Rp180k). Read its `NOTES.md`
before you start: it has every fact with its source, the critique history v1-v3, and the decisions.

This skill builds on two others:
- **`anatomy-film`** provides the film pipeline: narration, timeline kit, recorder, mixer, critique.
- **`anatomy`** provides the isometric camera and page kit.

You do not need to read them to make a formula film. Everything you run is copied into the project.

## Why it works, and what kills it

- **Curiosity first.** "Sunscreen 70 ribu vs 180 ribu, isinya beda apa?" is a question people already have.
  The rip is the payoff, so it happens in the first second.
- **Trust is the product.** These accounts often sell something later. One wrong or unfair claim about a
  brand costs more than any viral hit is worth. Every on-screen fact needs a source. Estimates are labelled
  as estimates. The verdict is fair to both products.
- **It must not look AI-made.** Viewers have rejected pastel gradients, sparkles, podiums and episode
  badges as "too AI generated". What reads as real:
  - the actual packs, redrawn faithfully;
  - a plain bathroom counter;
  - raw materials that look like themselves;
  - an editorial serif title with one accent colour.
- **Plain words.** Say what an ingredient does ("UVA, yang bikin flek") and put the INCI name on the tag.

## Quick start

New machine? Check it first:

```bash
python3 ${CLAUDE_SKILL_DIR}/../anatomy-film/scripts/doctor.py
```

Install what it reports missing (see `../anatomy-film/references/setup.md`).

See the pipeline work before making anything new. The demo renders the finished example and makes no cloud calls:

```bash
node ${CLAUDE_SKILL_DIR}/scripts/new.mjs ~/films/sunscreen-demo --demo
```

Then follow the printed commands.

Start a new film. The project starts as a copy of the example's code and products, which you replace:

```bash
node ${CLAUDE_SKILL_DIR}/scripts/new.mjs ~/films/<short-name>
```

Every later command runs inside the project folder. The project carries its own copies of the kits and
scripts, so it never depends on where the skills are installed.

## The pipeline

| Step | What | Read |
|---|---|---|
| 0. Agree on the film | the pair, the market and language, the persona, the angle | below |
| 1. Research | current ingredient lists, local prices, legal caps, sources for every claim | `references/research.md` |
| 2. Layers | estimate each ingredient's share from label order and caps | `references/layers.md` |
| 3. Draw | each label redrawn from its pack shot; each tube's real shape and cap; textures | `references/drawing.md` |
| 4. Check the drawing | stills of the closed, torn, peeling and open states | below |
| 5. Script | ten beats, hook to loop, every claim sourced | `references/script.md` |
| 6. Narration | cast the voice, record one take per call, judge, tighten, pace | below |
| 7. Timeline | every key hangs off a spoken word | `references/timeline.md` |
| 8. Film page and sweep | stills of each beat, tag sweep | below |
| 9. Render, mix, mux | frames to video, sound, deliverables | below |
| 10. Critique loop | the judge watches; fix what is real, refuse what is unsourced | `references/critique.md` |
| 11. Deliver | phone cut, cover, caption, posting checklist | `references/publish.md` |

The rip itself (how the label tears, curls and casts shadows, and how to tune it) is in `references/rip.md`.
Every problem hit so far, with its fix, is in `references/lessons.md`. Skim it before step 3.

## 0. Agree on the film

Settle these with the user. Pick sensible defaults rather than asking about everything:

- **The pair.** Two products of the same kind, one cheap and one pricier, both popular where the audience
  lives. If the user names only one, choose the rival yourself: a well-known pricier product that is
  officially sold in that market. Say why you chose it.
- **The exact variants.** Brands sell many near-identical names (Gel, Essence, Serum, SPF45 or SPF50+, old
  and new packaging). Pin each product to its full name, SPF and pack size, and say it back to the user.
- **Photos, if the user has the packs.** Ask for a straight-on photo of each front and of each ingredient
  list. The list printed on the pack in hand is the best source there is, and the front photo is the best
  reference for the drawing. Everything still works without them.
- **Market and language.** These decide the regulations, the prices and the narrator. The defaults are
  Indonesia, Indonesian, BPOM and rupiah.
- **Persona.** The default is a warm, smart friend in her twenties who reads labels for her friends. She is
  never salesy, never a doctor, and never mocks a brand. It goes in `voice/script.json` (`persona`,
  `voicePersona`, `audience`).
- **Angle.** One question the film answers, such as "what does the extra money buy?". The verdict must be
  fair: what each product is, not which one is "bad".

## 1. Research before anything else

**No browser?** The research and the pack measurements are easiest in a browser (the built-in browser pane or
Claude in Chrome). Without one, use WebSearch and WebFetch for the ingredient lists, prices and regulations,
and ask the user for photos of both packs (front and back) to draw from.

Facts change the film. In the example, research found three things:
- the cheap product had been reformulated: a third UV filter had moved above the 1 % line;
- the "official" price was a global-store currency display, not a local price;
- a juicy "rice extract is only #20" reveal was a brand-safety trap.

Do the research before writing the script or drawing the labels. Brief a research subagent with the
template in `references/research.md`. Ask it to mark anything it could not confirm, and put nothing
unconfirmed on screen. Collect:

1. **The current ingredient list of each exact variant.** Use the brand's site, a retailer page that shows
   the registration number, and an INCI database with an upload date. Note every version you find, and
   prefer the user's photo of the pack over all of them.
2. **Local prices** as a range from real shops, plus the pack size.
3. **The legal maximum for every capped ingredient** in that market. In Indonesia that is
   PerBPOM 25/2025. Also the label-order rule (PerBPOM 18/2024).
4. **A source for every mechanism you will say aloud.** For example: "avobenzone breaks down in sunlight
   unless stabilised; octocrylene stabilises it". A mechanism about a product is only true if that product
   lists the ingredient it depends on (here, the stabiliser).
5. **A clear pack shot of each product** to redraw (the brand's product page, viewed in the browser).

Write it all into `NOTES.md` ("Truth" section), with sources and the date you read them.

## 2. Estimate the layers

Labels give the order, not the amounts. The film estimates the amounts inside hard limits:
- ingredients are listed from most to least;
- anything under 1 % may come in any order;
- a preservative capped at 1 % (phenoxyethanol) marks the line after which everything is at most 1 %;
- each UV filter or active has a legal maximum.

The method, the sanity checks and the worked example are in `references/layers.md`. Write the result into
`FORMULAS` in `model.mjs`: one layer per ingredient or group, with `frac`, `name`, `note`, `look`, and `uv`,
`line` or `group` where they apply. The film always shows "Proporsi = perkiraan dari urutan label".
`node scripts/preflight.mjs` checks the sums, the order and the caps.

## 3. Draw the products

Everything product-specific lives in two files:
- **`model.mjs`**: `TUBES` (each pack's real shape, cap, place on the counter, tag side and seeds) and
  `FORMULAS`.
- **`art.mjs`**: each label, redrawn in art space from the pack shot.

Product ids (the keys of `TUBES`, `FORMULAS` and `ARTS`) are lowercase letters and digits only, such as
`azarine` or `lrp`: tags and keys are written `<product>-<layer>`. Run `node art.mjs` to rasterise each label to
`film/art-<id>.png`. The page maps that one image onto the
tube's curved front, so the label has no seams. Recipes for measuring a pack shot, rotated text, brush
logos, new cap kinds and new textures are in `references/drawing.md`, along with what to change for bottles
and jars.

## 4. Check the drawing

```bash
node art.mjs
```

```bash
node build.mjs
```

```bash
node scripts/still.mjs --query "azarine=0&rival=0" --out shots/closed.png
```

```bash
node scripts/still.mjs --query "azarine=0.1&rival=0.35" --out shots/tearing.png
```

```bash
node scripts/still.mjs --query "azarine=0.9&rival=0.9&uv=1" --out shots/open.png
```

Use your own product ids as the query keys (`still.mjs` warns about a key it does not know). Then run
`node scripts/preflight.mjs`. Read every PNG and zoom into the label, the torn edge and each
texture. Ask yourself: is it instantly the real product? Does each layer look like its raw material? Is the
tear paper, not a glitch? The rip states are 0 (closed), 0.18 (the tear has run top to bottom) and 0.9
(fully peeled). Add `box=x,y,w,h` to look through a close-up camera.

## 5. Write the script

Ten beats in `voice/script.json`, 95-110 words. The full guide, with the example annotated line by line, is
in `references/script.md`.

- **b0, the hook.** The label tears at 0.3 s, both products are in view by 1.6 s, the question lands by about
  4 s and "Kita kupas!" at about 5 s.
- **b1-b4, product A.**
  - what it mostly is, and so what texture it has;
  - its actives, each with what it does in plain words;
  - one surprising, sourced mechanism (the climax of this half). The example's "sunlight breaks avobenzone,
    octocrylene guards it" works only because the product lists octocrylene and both halves have a source;
    it shows damage and then recovery. Without a sourced mechanism, use another climax (see
    `references/script.md`);
  - a label-reading tip the viewer can use on any pack.
- **b5-b7, product B.** It tears open on its own "Kupas!". Then its actives, the one difference that
  matters, and its texture.
- **b8, the fair verdict.** What the extra money buys, plus the advice that holds for both.
- **b9, the loop line.** A last line that runs back into the hook. No spoken call to action; that goes in
  the caption.

Write `tts` the way it is said and `caption` the way it is written, and map spoken forms to written ones in
`aliases`. Put a held pause after each "kupas" (`"pauses": {"hold": {"kupas": 0.85}}`) so the label has time
to peel.

## 6. Narration: one take, one narrator

Record the whole script in one TTS call. Line-by-line takes drift in pitch and energy and sound like
different people.

1. **Cast the voice once per account.** This records one full take per candidate Gemini voice and has the
   judge compare them for native sound and persona fit (`judge_voices.py`):

   ```bash
   python3 -I scripts/audition.py --project . Aoede Leda Laomedeia Sulafat
   ```

   Set the winner as `"voice"`. The example cast **Aoede** (10/10 native, 10/10 persona fit) over Leda,
   Laomedeia and Sulafat.
2. **Record takes** in the chosen voice:

   ```bash
   python3 -I scripts/take.py --project . --takes 3 --paces brisk
   ```

3. **Pick the best take:**

   ```bash
   python3 -I scripts/judge_takes.py --project . voice/single/brisk-*.wav
   ```

4. **Tighten it.** Sentence pauses go to 0.27 s and comma pauses to 0.17 s, holds are padded, clicks
   silenced, and the take is sliced into beats:

   ```bash
   python3 -I scripts/edit_take.py --project . voice/single/<best>.wav
   ```

5. **Set the pace by speech rate, not by length.** The speech rate is the characters of the spoken words
   divided by the time spent speaking them (pauses excluded):

   ```bash
   python3 -I scripts/pace.py --project .
   ```

   Approved films speak at about 15.5-16.5 characters per second. If the take is slower, nudge it, for example:

   ```bash
   python3 -I scripts/tempo.py --project . 1.06
   ```

   Never go above about 1.1x: the original author found 1.15x too fast on a phone, even when the judge called
   it just right.

Model names change. Check Google's current Vertex docs and set `TTS_MODEL` and `TRANSCRIBE_MODEL` if newer
models exist (see the setup guide).

## 7. Timeline

`film/timeline.mjs` turns the narration into keys. Every key hangs off a spoken word through `word(id, text)`.

| Key | What it drives |
|---|---|
| `rip` | per product: 0 → 0.18 tears (with the *sreek*), → 0.9 peels open, back to 0 to zip it shut at the end |
| `uvmark` | violet marks on the filter layers, per product or per layer |
| `rays` / `damage` | sunlight hitting a fragile filter, which dulls and then recovers (only for a sourced mechanism) |
| `note` | the "perkiraan" pill |
| `readout` / `modes` | price and product chip |
| `view` | the camera |
| `titles` / `tags` / `stamps` | the text on screen |
| `sfx` / `bed` | sound |

The example's timeline is the template. It takes the product ids from `model.mjs` (`ONE`, `TWO`), and every
per-product key carries every product. Rewrite its STORY parts (the spoken moments, camera boxes, titles,
tags, stamps and sounds) for your script. The rules that came out of the critiques are in
`references/timeline.md`:
- big camera moves happen in the pauses between sentences, after the tags have cleared;
- close-ups are lifted so their tags sit above the captions;
- tags sit on the side away from the like/comment rail;
- the film ends on the opening camera and title while both labels zip shut, so the loop is seamless.

## 8. Film page, stills, sweep

```bash
node film/timeline.mjs && node build.mjs
```

```bash
node scripts/preflight.mjs
```

Preflight checks that every per-product key carries every product, that every tag points at a real layer,
that nothing is stale, and that no text from the example is left in a new film. Fix every ERROR.

```bash
node scripts/record.mjs --project . --stills 0.6,2,6,10,14,19,21,24,27,30,33,36,40
```

```bash
node scripts/record.mjs --project . --stills 0 --dir /tmp/sweep --eval "$(cat scripts/sweep-tags.js)"
```

Read every still. The sweep must print `[]`, meaning no tag or stamp leaves the frame or reaches into the
rail at any 0.1 s step. If something is out, nudge or lift the camera box, shorten the tag, or give it `dy`.

## 9. Render, mix, mux

Render the frames (about 2-5 minutes for 42 s):

```bash
node scripts/record.mjs --project .
```

To look at one stretch, render it alone with `--from 12 --to 18`. A partial render goes to
`film/video-part.mp4`, so it never replaces the full `film/video.mp4`, and `mux.sh` refuses a video shorter
than the sound.

Mix the sound (-14 LUFS, rip/peel/klik/whoosh and the bed):

```bash
python3 -I scripts/mix.py --project .
```

Write the deliverables:

```bash
sh scripts/mux.sh . <name>-v1
```

`mux.sh` writes three files to `out/`:
- `<name>-v1.mp4`: the master;
- `<name>-v1-phone.mp4`: under 30 MB, to send and preview;
- `<name>-v1-nomusic.mp4`: for adding a trending sound in the app.

Check sync around each hit with a frame strip:

```bash
ffmpeg -ss T -t 0.9 -i out/<name>-v1.mp4 -vf "fps=10,scale=270:-1,tile=9x1" -frames:v 1 strip.png
```

## 10. Critique loop

```bash
python3 -I scripts/critique.py --project . out/<name>-v1.mp4 [--before film/critique-<prev>.json]
```

The judge (agy, or Gemini on Vertex) scores the hook, clarity, pace, legibility, sound and loop. It also
answers whether the film looks AI-made, how much the audience would want to finish and share it, and whether
any claim is unfair to a brand.

- **Fix what is real:** clarity, safe zones, dead moments, brand-safety flags.
- **Refuse claims it suggests that you cannot source.** In the example it pushed "next-gen European filters
  that don't sting eyes".
- **The user's ear outranks its pace verdict.**
- **Its brand-safety score is not legal clearance.** It catches tone and unsourced claims; it is not a
  lawyer.
- **It always asks for live-action footage.** Offer the user a 2-3 s clip of their own hands with the real
  packs, or a swatch of gel against cream, to cut into the hook or the texture beat. Read
  `references/critique.md` for the example's v1 → v3 history.

## 11. Deliver

Make a cover: a still with both labels half peeled, captions hidden and the readout hidden.

```bash
node scripts/record.mjs --project . --stills 1.8 --dir out --name cover --eval 'window.__fr.setRip("<a>",0.55);window.__fr.setRip("<b>",0.55);document.querySelector("[data-caption]").style.display="none";document.querySelector(".film-readout").style.opacity="0";"ok"'
```

Then write `out/caption-id.txt` (template in `references/publish.md`), send the phone cut, and give the user
the posting checklist:
- check that the packs in hand match the lists you used;
- verify registration numbers on the official database;
- use no brand photos;
- the brands are named for identification only; the film must not suggest a partnership or endorsement;
- follow the platform's AI-content labelling rules.

## Project layout

| File | What it is |
|---|---|
| `model.mjs` | **per film**: `TUBES` (pack shapes, caps, placement, seeds, tag side) and `FORMULAS` (layers, sources) |
| `art.mjs` | **per film**: each label redrawn in art space; `node art.mjs` writes `film/art-<id>.png` |
| `film/timeline.mjs` | **per film**: the story as keys on spoken words |
| `voice/script.json` | **per film**: beats (`tts`, `caption`), persona, voice, aliases, pauses |
| `NOTES.md`, `research/` | **per film**: facts, sources, decisions, critique history |
| `parts.mjs` | geometry: tube sections, the label mesh, the rip (`ripState`, `ripRows`, `attachedArt`), layer bounds |
| `build.mjs` | the room, caps, tubes, gel textures, UV marks, rays; writes `stills/still.html` and `film/film.html` |
| `live.js` | per frame: the rip, flaps, shadows, UV marks, rays, damage, the note, tag anchors |
| `view.mjs` | the camera, `boxOf()`, `tubePts()` |
| `figure.css`, `film-figure.css` | the drawing's colours; the film's look (serif title, raspberry accent, violet UV) |
| `scripts/` | the pipeline (copied from anatomy-film) plus `mix.py`, `critique.py`, `audition.py`, `judge_voices.py`, `still.mjs`, `preflight.mjs`, `pace.py` |
| `kit/` | the anatomy iso kit and the film kit |
