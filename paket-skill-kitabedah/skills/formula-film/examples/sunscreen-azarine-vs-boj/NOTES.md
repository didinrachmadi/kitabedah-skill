# Formula Rahasia ep. 1: "Sunscreen 70 ribu vs hampir 200 ribu: isinya beda apa?"

42 s, Indonesian, narrator Aoede (Gemini TTS) at 1.06x. Azarine Hydrasoothe Sunscreen Gel SPF45 (±Rp70k) against
Beauty of Joseon Relief Sun SPF50+ (±Rp180k). Made for a new account aimed at women 18-30, as a warm, smart
friend who reads skincare labels.

The look is its own:
- a real bathroom counter;
- two real tubes;
- an editorial serif title;
- raspberry as the accent, violet only for UV filters.

An earlier pastel mockup with sparkles, a podium and a badge was rejected as "too AI generated". Keep it
grounded.

## The idea

The printed label rips down the middle (SREEK) and peels back to show a clear tube. Inside, the ingredients
are stacked as layers by estimated volume, each drawn as the raw material looks (water with bubbles, glycerin
as syrup, EHMC as a pale yellow oil, avobenzone as an off-white crystalline powder, Tinosorb M as a milky
dispersion, niacinamide as needles...). At the end both labels zip shut, so the loop restarts on the first tear.

## Truth (research 2026-10-15; sources in the research report)

- Label order (PerBPOM 18/2024, Lampiran I d): descending by concentration; under 1 % in any order after
  those above 1 %; INCI names; "(nano)" for nanomaterials. Caps (PerBPOM 25/2025, in force 3 Oct 2025):
  EHMC 10 %, avobenzone 5 %, octocrylene 10 %, phenoxyethanol 1 %, DHHB 10 %, EHT 5 %, DBT 10 %, MBBT 10 %.
- Azarine Hydrasoothe Sunscreen Gel SPF45 PA++++, BPOM NA18221701516 (mirror data), Rp65-75k for 50 ml.
  Newest list (Skincarisma, updated Jun 2026; Watsons ID 110 ml; INKEEDecoder 2023): Aqua, Glycerin,
  Propanediol, EHMC, avobenzone, cucumber, octocrylene (#7), butylene glycol, aloe, PMMA, portulaca, sodium
  hyaluronate, green tea, ectoin, phenoxyethanol (#15), then 8 more. Older 2021 lists put octocrylene right
  after phenoxyethanol: do not say "octocrylene under 1 %" for the current tube.
- Beauty of Joseon Relief Sun: BPOM NA26220100560 as "Sunscreen : Rice + Probiotics" (registrant PT Style
  Korean Indonesia); renamed "Rice + Niacinamide" globally, formula unchanged per the brand's FAQ. About
  Rp165-190k from Indonesian online sellers (StyleKorean ID Rp187,500); Rp329,000 is the global site's IDR
  display, not a local price. Four filters per the FAQ: DHHB, EHT, MBBT, DBT; no avobenzone. The current list
  has rice extract 20th; older lists print "Rice Extract (30%)" 2nd. The film does not mention rice (agy
  flagged the #20 line as a brand-safety risk).
- Photostability: avobenzone degrades in UV unless stabilised (Gonzalez 2007; Gholap 2023); EHMC + avobenzone
  is a destabilising pair (Sayre 2005); octocrylene stabilises avobenzone (Dutta and Wang 2018). EHT and the
  triazines are photostable; DHHB and MBBT only by manufacturer claims, so the film does not call BOJ's
  filters "stable" or "newer".
- Amounts are estimates inside those rules; the film says "Proporsi = perkiraan dari urutan label".

## Files

| File | What it holds |
|---|---|
| `model.mjs` | `TUBES` (each pack's shape, cap, place, seeds, tag side) and `FORMULAS` (layers, sources) |
| `art.mjs` | both labels redrawn from the brands' pack shots in art space (55 x 100); `node art.mjs` rasterises them to `film/art-<name>.png` (one image per label, so the mapped triangles have no seams) |
| `parts.mjs` | the oval-to-flat section, the label mesh, the rip (`ripState`, `ripRows`, `attachedArt`), layer bounds by volume |
| `build.mjs` | the room, caps (flip and screw), tubes, gel textures, UV highlights, rays, the label mesh; writes `stills/still.html` (`?azarine=0.5&rival=0.9&uv=1&box=...`) and `film/film.html` |
| `live.js` | the per-frame rip (flaps curl, shadows, white torn fibres), UV marks, rays, damage, the estimate note, tag anchors |
| `film/timeline.mjs` | the story as keys on spoken words |
| `voice/` | `script.json` (the beats), `words.json` and `vo-full.wav` (the edited take, so the film renders without TTS) |
| `research/report.md` | the facts and sources everything above rests on |
| `film/critique-v1..v3.json` | the judge's verdicts |
| `out/` | the cover and the caption |

## For publishing

- Product photos and pack shots belong to the brands: for posts, film the backs of packs you own.
- Check the tubes in hand: the printed lists can be older versions (octocrylene position, rice extract).
- BPOM numbers came from mirror sites; confirm on cekbpom.pom.go.id before quoting them.

## Critique history (agy)

- Draft 1 (36 s, provisional facts): hook 7, overall 7, female appeal 7; brand-safety HIGH RISK on "rice
  extract #20"; "lebih awet" vs "ulang tiap 2 jam" read as a paradox; BOJ tags in the rail.
- v2 (41.9 s, verified facts, Aoede at 1.06x = 15.6 chars/s): brand safety "very high"; hook 6, overall 6.
- v3 (stronger avobenzone/octocrylene climax, "anti-flek / anti-gosong" notes (reworded to "UVA (flek)" / "UVB (gosong)" in this example after a review: a tag names the rays, not a promise), louder bed): brand safety
  "100%", views estimate 8-25k; still 6/10. Remaining asks: real footage and swatches, a human voice,
  more time on BOJ (25 s Azarine vs 9 s BOJ), visible estimated percentages. agy also keeps asking for claims
  we cannot source ("next-gen European filters that don't sting eyes"): do not add them.
