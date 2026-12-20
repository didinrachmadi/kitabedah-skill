# Estimating the layers

The label gives the order, not the amounts. The film still shows amounts: each ingredient is a layer whose
volume is its estimated share of the formula. That stays honest under three conditions:

- every estimate obeys the hard limits below;
- the film says on screen that the proportions are estimates ("Proporsi = perkiraan dari urutan label");
- the narrator never speaks an estimated percentage. Speak the order and the legal caps instead.

## The hard limits

1. **Descending order.** Ingredients above 1 % are listed from most to least. So each layer is no bigger
   than the one listed before it, at least down to the 1 % point.
2. **The 1 % point.** Ingredients at or under 1 % may follow in any order. Once one ingredient is known to
   be at most 1 %, everything listed after it is also at most 1 %.
3. **A 1 % marker.** Phenoxyethanol is legally capped at 1.0 % (BPOM, EU), so it marks the line: everything
   from phenoxyethanol on is at most 1 %. Only use an ingredient whose cap is in the law. "Fragrance is
   usually small" is not a limit.
4. **Legal caps.** Each UV filter, preservative or restricted active has a maximum. An ingredient listed
   after a capped one is at most that cap. Example: ethylhexyl triazone (cap 5 %) at #6 puts every later
   ingredient at 5 % or less.

Ingredients *before* the marker are not necessarily above 1 %: an under-1 % ingredient may appear anywhere
in the free-order tail. Never say "this one is more than 1 %" from position alone.

## The method

1. **Number the current list** from your research, for example "1 Aqua, 2 Glycerin, ...".
2. **Mark the caps and the marker.** Write the cap beside each capped ingredient, and find the first
   1 %-capped one.
3. **Place the actives first.** Typical levels for each UV filter or headline active sit near the middle of
   their legal range, adjusted to the order. In the example, EHMC at #4 got 7 % (cap 10) and avobenzone at
   #5 got 3.5 % (cap 5). Filters in a chemical sunscreen usually add up to about 10-25 %.
4. **Fill the middle.** Each ingredient sits between its neighbours, never above the one before it.
5. **The tail.** Everything after the marker shares a few percent. Allow 0.1-0.5 % each and sum them into
   one group layer.
6. **Water is the remainder.** It must still be the largest when it is first. Gels are often 60-80 % water,
   and emulsions with oils and powders 40-60 %.
7. **Check:**
   - the order holds: no single ingredient is more than the one above it;
   - no cap is exceeded;
   - the tail is at most 1 % per ingredient;
   - the fractions sum to exactly 1.

   `node scripts/preflight.mjs` checks all four. A layer that sums several ingredients is marked
   `group: true`: it may be bigger than the single ingredient above it, as long as each of its members fits.
8. **Group for the drawing.**
   - A layer under about 2 % is a sliver on screen. Fold it into a group ("7 BAHAN PERAWATAN",
     "9 BAHAN ≤1%"), unless the script names it.
   - Ingredients the script names keep their own layer, even when small. In the example that was
     octocrylene at 2 %.
   - The group that starts at the marker carries `line: true`, which draws the raspberry dotted 1 % line
     at its bottom.

## Worked example: Azarine Hydrasoothe Sunscreen Gel SPF45

Current list: 1 Aqua, 2 Glycerin, 3 Propanediol, 4 Ethylhexyl Methoxycinnamate, 5 Butyl Methoxydibenzoylmethane,
6 Cucumber Extract, 7 Octocrylene, 8 Butylene Glycol, 9 Aloe Juice, 10 PMMA, 11 Portulaca, 12 Sodium
Hyaluronate, 13 Green Tea, 14 Ectoin, 15 Phenoxyethanol, then 8 more.

| Layer | List | Estimate | Why |
|---|---|---|---|
| AIR | 1 | 62 % | remainder; a water gel |
| GLYCERIN | 2 | 8 % | humectant, below water, above propanediol |
| PROPANEDIOL | 3 | 7.5 % | just below glycerin |
| EHMC | 4 | 7 % | cap 10 %; at or below propanediol, which is listed before it |
| AVOBENZONE | 5 | 3.5 % | cap 5 %; below EHMC |
| EKSTRAK TIMUN | 6 | 2 % | between avobenzone and octocrylene |
| OCTOCRYLENE | 7 | 2 % | cap 10 %, but the order puts it at or under cucumber; its own layer because the script names it |
| 7 BAHAN PERAWATAN | 8-14 | 5 % | about 0.7 % each (each at most octocrylene's 2 %); `group: true` |
| 9 BAHAN ≤1% | 15-23 | 3 % | from phenoxyethanol, the 1 % marker; `line: true`, `group: true` |

## Worked example: Beauty of Joseon Relief Sun

There is no phenoxyethanol, so there is no 1 % marker. The caps bound the tail instead: ethylhexyl triazone
(cap 5 %) at #6 holds every later ingredient at 5 % or less.

| Layer | List | Estimate |
|---|---|---|
| AIR | 1 | 46.5 % |
| DIBUTYL ADIPATE (light ester oil) | 2 | 9 % |
| PROPANEDIOL | 3 | 7 % |
| DHHB (UVA) | 4 | 7 % (cap 10) |
| POLYMETHYLSILSESQUIOXANE (silky powder) | 5 | 5 % |
| EHT (UVB) | 6 | 4 % (cap 5) |
| MBBT (UVA+UVB) | 7 | 4 % |
| NIACINAMIDE | 8 | 3.5 % |
| MINYAK + SILIKON | 9-10 | 6 % (3 % each, between niacinamide and DBT; `group: true`) |
| DBT (UVB) | 11 | 2.5 % |
| GLYCERIN | 12 | 2 % |
| 30 BAHAN LAIN | 13-42 | 3.5 % (`group: true`) |

## In `model.mjs`

Layers are listed bottom up, which is label order. The fractions must sum to 1.

```js
{ id: "ehmc", frac: 0.07, name: "EHMC", inci: "Ethylhexyl Methoxycinnamate", note: "filter UVB", look: "oil", uv: "UVB", cap: 10 },
{ id: "avo", frac: 0.035, name: "AVOBENZONE", inci: "Butyl Methoxydibenzoylmethane", note: "filter UVA", look: "powder", uv: "UVA", cap: 5, fragile: true },
{ id: "tiny", frac: 0.03, name: "9 BAHAN ≤1%", inci: "Phenoxyethanol, ...", note: "mulai phenoxyethanol", look: "specks", line: true, group: true },
```

| Field | Meaning |
|---|---|
| `id` | short, unique per product, lowercase letters and digits only; tags and keys use `<product>-<id>` |
| `frac` | volume fraction (0-1) |
| `name`, `note` | what tags and notes may show |
| `inci` | the real names, for your records |
| `look` | the texture (see `drawing.md`) |
| `uv` | `"UVA"`, `"UVB"` or `"UVA+UVB"`; gets a violet mark when the timeline lights the filters |
| `cap` | the legal maximum in %; preflight checks `frac` against it |
| `line` | draws the 1 % line at this layer's bottom |
| `group` | the layer sums several ingredients, so the order check skips it |
| `fragile` | gets the "damage" overlay that the rays/damage keys drive (the avobenzone beat); only for a sourced mechanism |

`layerBounds()` in `parts.mjs` turns fractions into heights by integrating the tube's oval cross-section. A
squeeze tube flattens toward the crimp, so a layer near the top is taller than the same volume near the
cap. This is correct, and it is one more reason never to read amounts off the drawing aloud.
