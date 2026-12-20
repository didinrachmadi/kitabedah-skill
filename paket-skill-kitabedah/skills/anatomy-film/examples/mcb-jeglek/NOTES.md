# MCB "jeglek": "Kenapa listrik jeglek kalau banyak alat nyala?"

The second anatomy film (Oct 2026, 39.3 s, final cut v5) and the first built on the shared kit: copy this
one. PLN's 4 A household breaker (a "CL" current limiter to SPLN 108, for a 900 VA house) cut open on its DIN
rail. The hook switches the magic com, setrika and dispenser on as they are named (stamps, readout 2,5 -> 4,1
-> 5,7 A, current turning amber then red) and trips on the spoken "jeglek!"; the room dims and flickers;
"Kita bedah" switches it back on. Then the bimetal (its two metals pull apart and bond again, heat bends it),
the same load with its numbers (1250 W ÷ 220 V ≈ 5,7 A), a time-lapse ("+2:21 menit") to the real jeglek with
the arc dying in the chute, the short circuit in slow motion with a millisecond clock, and the punchline
"...bukan rusak. Justru dia lagi kerja, tiap kali..." that runs on into the first line, so the loop is one sentence.

- `model.mjs`: first-order bimetal model calibrated to SPLN 108's CL test points (no trip at 1.05 In, 10 min
  at 1.2 In, 2.3 min at 1.5 In); the evening's loads (150 + 400 + 350 + 350 W).
- `parts.mjs`: every moving part as an x-z profile extruded along y (`slab`, concave-safe), kinematics
  (toggle, link, arm, latch, trip bar, bimetal, braid, striker, main spring) shared by build and page.
- `live.js`: `render(frame)`, the arc and current-flow phenomena, the card tour, and the film hook
  (`FIGURE.frame` reads sim, engage, released, arc, strike, short, demo, split, lapse, msClock).
- `film/timeline.mjs`: every key off a spoken word; `steadyBend` maps film time so the strip bends at a steady
  rate; hits, flicker, tags (including the "← PUNYAMU BERAPA A?" comment bait) and the sound list.
- `film/critique-mcb-jeglek-v1..v4.json`: agy's notes (6/10 -> 8/10). v5 was judged by the user, not agy:
  v3/v4 at 1.15x were "too fast" on a phone; v5 is the same take at 1.0x with 0.27/0.17 s pauses.
- `voice/`: script (tts/caption/aliases/pauses incl. `hold` for the zap gap), words and the final narration.

Rebuild: `node film/timeline.mjs && node build.mjs`, then the skill's `record.mjs`, `mix.py` and `mux.sh`
with `--project` pointing here. Line check: `lines.mjs mcb.html` and `mcb-dark.html` both 0.
