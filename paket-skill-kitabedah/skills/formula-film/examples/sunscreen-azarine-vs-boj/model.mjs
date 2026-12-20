// The two formulas as layers, bottom up, each a volume fraction of the tube. Labels give the order, not the
// amounts: ingredients are listed from most to least (below 1 % in any order), a few have legal maximums
// (PerBPOM 25/2025: ethylhexyl methoxycinnamate 10 %, avobenzone 5 %), and a preservative capped at 1 % (phenoxyethanol) marks the
// line after which everything is 1 % or less. The fractions are estimates inside those rules; the film says
// "perkiraan" on screen. Single ingredients never grow down the list (each frac is at most the one before it);
// group: true marks a layer that sums several ingredients, which may be bigger than the single one above it.
// Check with: node scripts/preflight.mjs
//
// look: how the raw material really looks, drawn as the layer's texture (water clear, glycerin a thick clear
// syrup, ethylhexyl methoxycinnamate a pale yellow oil, avobenzone an off-white crystalline powder, ...).
// Each tube from its real pack, in millimetres. body: shoulder (z 0) to the crimp; the section runs from
// a0 x b0 at the shoulder (oval, or round when a0 = b0) to a flat a1 x 0.35 at the crimp. The cap stands on the
// counter: "flip" (an oval flip-top) or "screw" (a round ribbed cap). cx: place along the counter (mm).
// seed: the tear's zigzag; texSeed: where the texture bits fall; tagSide: -1 tags left of the tube, 1 right.
// Ids (the keys here and in FORMULAS, and art-<id>.png) are lowercase letters and digits only. The first id is
// the product shown first (the timeline reads them in this order).
export const TUBES = {
  azarine: { cx: -40, body: 93, a0: 24, a1: 27.5, b0: 13.5, cap: { h: 20, rx: 20, ry: 12.5, kind: "flip" }, seed: 3, texSeed: 31, tagSide: -1 },
  rival: { cx: 38, body: 130, a0: 15, a1: 27.5, b0: 15, cap: { h: 24, rx: 15, ry: 15, kind: "screw" }, seed: 7, texSeed: 57, tagSide: -1 },
};

export const FORMULAS = {
  azarine: {
    name: "Azarine Hydrasoothe Sunscreen Gel SPF45 PA++++",
    price: "±70 ribu (Rp65-75 ribu, 50 ml)",
    // newest list (Skincarisma, data updated Jun 2026; Watsons 110 ml page with BPOM NA18221701516; INKEEDecoder
    // 2023): octocrylene is #7, before phenoxyethanol (#15). Older 2021 lists had it after phenoxyethanol.
    source: "Skincarisma (updated Jun 2026), Watsons ID, INKEEDecoder 2023; caps PerBPOM 25/2025 (EHMC 10 %, avobenzone 5 %, octocrylene 10 %, phenoxyethanol 1 %)",
    layers: [
      { id: "aqua", frac: 0.62, name: "AIR", inci: "Aqua", note: "pelarut", look: "water" },
      { id: "glyc", frac: 0.08, name: "GLYCERIN", inci: "Glycerin", note: "pelembap", look: "syrup" },
      { id: "prop", frac: 0.075, name: "PROPANEDIOL", inci: "Propanediol", note: "pelembap", look: "clear" },
      { id: "ehmc", frac: 0.07, name: "EHMC", inci: "Ethylhexyl Methoxycinnamate", note: "filter UVB", look: "oil", uv: "UVB", cap: 10 },
      { id: "avo", frac: 0.035, name: "AVOBENZONE", inci: "Butyl Methoxydibenzoylmethane", note: "filter UVA", look: "powder", uv: "UVA", cap: 5, fragile: true },
      { id: "cuc", frac: 0.02, name: "EKSTRAK TIMUN", inci: "Cucumis Sativus (Cucumber) Fruit Extract", note: "perawatan", look: "cucumber" },
      { id: "octo", frac: 0.02, name: "OCTOCRYLENE", inci: "Octocrylene", note: "filter UVB, penjaga avobenzone", look: "amber", uv: "UVB", cap: 10 },
      { id: "care", frac: 0.05, name: "7 BAHAN PERAWATAN", inci: "Butylene Glycol, Aloe Barbadensis Leaf Juice, Polymethyl Methacrylate, Portulaca Oleracea Extract, Sodium Hyaluronate, Camellia Sinensis Leaf Extract, Ectoin", note: "aloe, HA, ectoin...", look: "bits", group: true },
      { id: "tiny", frac: 0.03, name: "9 BAHAN ≤1%", inci: "Phenoxyethanol, Acrylates/C10-30 Alkyl Acrylate Crosspolymer, Royal Jelly, Centella Asiatica Extract, Allantoin, Panthenol, Resveratrol, Lecithin, Disodium EDTA", note: "mulai phenoxyethanol", look: "specks", line: true, group: true },
    ],
  },
  rival: {
    name: "Beauty of Joseon Relief Sun : Rice + Niacinamide SPF50+ PA++++",
    price: "±180 ribu (Rp165-190 ribu online; Rp329.000 on the global site)",
    source: "ingredient list and UV-filter FAQ: beautyofjoseon.com product page, read 2026-10-15 (renamed from Rice + Probiotics, BPOM NA26220100560; the brand says the formula is unchanged); same order on INKEEDecoder Nov 2025",
    // caps (PerBPOM 25/2025): DHHB 10 %, ethylhexyl triazone 5 %, MBBT 10 %, DBT 10 %. EHT at #6
    // puts everything after it at 5 % or less.
    layers: [
      { id: "aqua", frac: 0.465, name: "AIR", inci: "Aqua", note: "pelarut", look: "water" },
      { id: "dbad", frac: 0.09, name: "DIBUTYL ADIPATE", inci: "Dibutyl Adipate", note: "minyak ringan", look: "thinoil" },
      { id: "prop", frac: 0.07, name: "PROPANEDIOL", inci: "Propanediol", note: "pelarut", look: "clear" },
      { id: "dhhb", frac: 0.07, name: "DHHB", inci: "Diethylamino Hydroxybenzoyl Hexyl Benzoate", note: "filter UVA", look: "granules", uv: "UVA", cap: 10 },
      { id: "pmss", frac: 0.05, name: "BUBUK SILIKON", inci: "Polymethylsilsesquioxane", note: "rasa halus", look: "spheres" },
      { id: "eht", frac: 0.04, name: "EHT", inci: "Ethylhexyl Triazone", note: "filter UVB", look: "crystals", uv: "UVB", cap: 5 },
      { id: "mbbt", frac: 0.04, name: "MBBT", inci: "Methylene Bis-Benzotriazolyl Tetramethylbutylphenol (nano)", note: "filter UVA + UVB", look: "milk", uv: "UVA+UVB", cap: 10 },
      { id: "nia", frac: 0.035, name: "NIACINAMIDE", inci: "Niacinamide", note: "perawatan", look: "needles" },
      { id: "emol", frac: 0.06, name: "MINYAK + SILIKON", inci: "Coco-Caprylate/Caprate, Caprylyl Methicone", note: "tekstur", look: "silicone", group: true },
      { id: "dbt", frac: 0.025, name: "DBT", inci: "Diethylhexyl Butamido Triazone", note: "filter UVB", look: "fine", uv: "UVB", cap: 10 },
      { id: "glyc", frac: 0.02, name: "GLYCERIN", inci: "Glycerin", note: "pelembap", look: "syrup" },
      { id: "rest", frac: 0.035, name: "30 BAHAN LAIN", inci: "1,2-Hexanediol ... Oryza Sativa (Rice) Extract (#20) ... Saccharomyces/Rice Ferment Filtrate", note: "termasuk ekstrak beras", look: "specks", group: true },
    ],
  },
};
