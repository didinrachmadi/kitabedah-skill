# Panci presto: "Kenapa duri bandeng presto bisa lunak?"

The third anatomy film (Oct 2026, v3 43 s) and the first for kitabedah.id ("Kita Bedah · Anatomi Produk"). An 8 L
aluminium presto on a one-burner gas stove, with a 100° wedge cut out of the side facing the camera; inside, a
bandeng on a banana leaf on the steaming rack over the water. Between the explainer and the looping punchline sits
a safety beat: "cek tiga pengaman ini" with a ticked checklist, then "jangan pernah paksa buka tutupnya".

Versions: v1 and v2 had a 540x420 stage with hard edges and a "Yang lolos bedah, link di bio" line. The account is
not selling yet (Oct 2026), so v3 dropped every link and affiliate line, re-recorded the narration (collagen
explained in b4, "Kalau nggak dikunci..." as the loop line) and went full screen: the drawing fills the 540x960
page and fades out under the title (`band` 256-716, `.film-fade`), with view boxes as subject boxes (540/460).

- `model.mjs`: one lumped heat capacity on a 1.2 kW burner (turned down to 380 W once the weight lifts), steam
  from the Antoine equation, the weight lifting at m g / A = 1.0 bar (about 1 kg/cm², what Indonesian listings
  quote; no maker publishes its weight or bore, so the film shows neither), a spring safety valve at 1.7 bar
  (1.5-2x the working pressure, IS 2347's window for resettable valves) and bone softening with Q10 2.4,
  calibrated to 90 min at 120 °C (Undip 2016: 120 °C / 1.5 h). 100 °C would take about 8.6 h; no controlled
  test exists, so the film only says "berjam-jam".
- `parts.mjs`: the profiles (pot, lid with lugs and channel, gasket, vent pipe, weight, spring safety valve, lock
  pin), the fish (outline, fins, a 44-vertebra skeleton with ribs, spines and the intermuscular "Y" bones) and
  plane matrices for any half-plane through the axis (`planeAt(P, θ)`), the top plane and the fish's flank.
- `build.mjs`: the wedge cutaway (screen-space hull clips per part, as in the magic com) with these additions:
  `convex()` draws the slivers a thin part on the axis keeps (a clipped lathe of a 4.5 mm pipe looked like a
  white vase); `halfOut()` clips a part centred on a cut face (the safety valve); cut faces of parts that stand
  above the lid are drawn after the lid's outside, or the lid paints over them; the pot body's "in" clip is kept
  as the wedge that "Kita bedah" lifts out.
- The fish lies on its side, so its flank is a half-ellipse in cross-section; the skin is projected onto that
  dome, but the x-ray skeleton is drawn in the mid-plane, where bones are, so it reads as a side-view skeleton.
  `--xray` fades the skin to pink flesh; `--soft` cross-fades crisp white bones into limp cream ones while
  collagen specks drift off them.
- `live.js`: flames per burner port, bubbles and ripples, steam dots in the sealed headspace (count from the
  vapour's density, 0.6 kg/m³ at 100 °C, 1.1 at 120 °C), open-pot wisps, jets as puffs (steam on a light
  background needs blue-grey puffs, not strokes), the safety valve's plunger and spring in section, the lock pin,
  the sliding wedge, and the film hook (`run` main/clog, `sim`, `lid`, `xray`, `soft`, `clog`, `open`).
- `film/timeline.mjs`: every key off a spoken word, including both untranscribed "pssst!" hisses (see
  `pauses.sound` in `voice/script.json`). The readout's clock shows kg/cm² (agy: viewers know the listings' unit,
  not bar), a time-lapse clock for the 90 minutes, and an alarm (riser, buzz, pulsing red readout) while the
  clogged vent builds pressure.
- `film/critique-presto-v1.json`: agy 8/10, hook 7/10, pace "just right", narrator uniform. `voice/v2/` keeps the v2
  narration; v3 is fast-1 (agy delivery 9), pauses 0.3/0.2 s, 42.9 s.

Rebuild: `node film/timeline.mjs && node build.mjs`, then the skill's `record.mjs`, `mix.py` and `mux.sh` with
`--project` pointing here. Line check: `lines.mjs presto.html` and `presto-dark.html` both 0.

Product claims, for later: no Indonesian product page verified all three safety parts on one model (research,
Oct 2026). If the account starts linking products, link only one whose own page or manual names a pressure
regulator, a backup safety valve and a self-rising cover lock.
