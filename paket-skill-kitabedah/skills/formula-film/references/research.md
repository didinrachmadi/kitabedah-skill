# Research: facts before film

A formula film is only as good as its facts. In the example, research changed the film three times:

1. **The cheap product had been reformulated.** Octocrylene moved from below the 1 % line to #7, so the
   line "octocrylene di bawah 1 %" would have been wrong for every tube on sale.
2. **The pricey product's "official" price was not the local price.** Rp329,000 was the global web store
   showing rupiah. Indonesian shops sell it for about Rp165-190k.
3. **A reveal turned out to be a trap.** "Rice extract is only #20" sounded juicy, but older packs print
   "Rice Extract (30%)" second, and the brand says the formula never changed. The judge flagged it as a high
   brand-safety risk, and it was cut.

So research comes before the script and before the label art.

## Contents
- The research brief (give this to a subagent)
- The source ladder
- What to record
- Brand safety: green, yellow, red
- Indonesia (BPOM)
- Other markets
- Prices

## The research brief

Run research as a background subagent while you set up the project. Give it a brief like this one, filled in
for your pair, and ask for a report with URLs where every unconfirmed item is marked:

```text
Research two products for a short video that shows their ingredients. Market: <country>. Report with source
URLs for every fact, the date you read it, and mark anything you could not confirm as UNCONFIRMED.

1. <Product A, full name and size>: the CURRENT full ingredient list (INCI, in label order), every version
   you find (old/new packs, with dates), the registration number (<BPOM NA... / etc.>), typical local price
   for this size from several real shops (not a global store's currency display), and a description of the
   packaging (shape, colours, cap, printed text).
2. <Product B>: the same, plus whether it is officially sold in <country> and under which name.
3. The legal maximum concentration in <country> for every UV filter, preservative or active in either list
   (cite the regulation and the annex entry), and the rule for the order ingredients are listed in.
4. Sources (peer-reviewed where possible) for these claims I may say aloud: <list each claim>.
5. Anything that would make a claim about either brand unfair or misleading (formula changes, labelling
   differences, recalls, disputes).
Do not buy anything, sign in anywhere, or submit any form. Close newsletter pop-ups without entering anything.
```

The example's answer is in `examples/sunscreen-azarine-vs-boj/research/report.md`. Use it as the model for
the level of detail you want back.

## The source ladder

Use the highest rung you can reach, and record which rung each fact came from.

1. **The pack in hand.** The user's own tube or box, photographed by the user. It always wins, because
   lists differ between batches and markets.
2. **The brand's own site.** Product page, ingredient panel, FAQ. Read pop-up FAQ answers too. In the
   example they confirmed the four UV filters and the rename.
3. **The registration database and big retailers.** For Indonesia that is cekbpom.pom.go.id, then
   Watsons, Guardian, Sociolla and official marketplace stores whose page shows the registration number.
4. **INCI databases with dates.** INCIDecoder, Skincarisma and similar sites. They are useful for history,
   but they lag, so always note the upload or update date.
5. **Peer-reviewed papers** for mechanisms, such as photostability or what an ingredient does. Use PubMed or
   PMC.
6. **Trade and manufacturer sources** (Cosmetics & Toiletries, a supplier's data sheet) only for what the
   papers do not cover, labelled as such.

Never use a single blog, a TikTok or a reseller's listing as the only source for an on-screen fact.

## What to record

Put this in `NOTES.md` under "Truth", one block per product:

```text
- <Product>, <size>, <registration no.> (<where you saw it>), price <range> (<shops>, <date>).
  List (<source>, <date>): 1 Aqua, 2 ..., 15 Phenoxyethanol, ...
  Older lists: <what differs> (<source>). Do not say: <the claim the difference rules out>.
- Caps (<regulation>): <INCI> <max %>, ...
- Mechanisms said aloud: <claim> (<paper>, <year>).
```

## Brand safety: green, yellow, red

**Green: say it.** It reads straight off the label or the law, with a source.
- "Filternya tiga: EHMC, avobenzone, octocrylene." (its current list)
- "Semua yang ditulis setelah phenoxyethanol, kadarnya maksimal 1 %." (the cap plus the order rule)
- "Dia pakai minyak ringan, makanya krim, bukan gel." (its list, and the brand calls it creamy)

**Yellow: say it generally, with a source, never as a test of the product.** The source is peer-reviewed
work or an established formulation reference (a textbook, a supplier's technical data, a regulator's
opinion). Record which kind it is in `NOTES.md`.
- "Avobenzone gampang rusak kena matahari, dan octocrylene ini penjaganya." This is chemistry true of the
  ingredient, and it is good news for the product that contains both.
- "Sunscreen apa pun luntur kena keringat: pakai cukup, ulang tiap dua jam." This is general advice. The
  brands' own pages say to reapply.

**Red: do not say it.**
- Anything about a specific product's performance without test data ("yang murah cepat rusak", "yang
  mahal lebih awet").
- Gotchas that hinge on labelling nuances ("rice extract cuma #20").
- Superlatives ("terbaik", "paling aman").
- Medical claims.
- Accusations ("bohong", "menipu").
- Claims the judge suggests but you cannot source ("next-gen European filters that don't sting eyes").
- "Newer" or "more stable" claims for specific filters unless peer-reviewed data says so. In the example,
  only two of the four modern filters had peer-reviewed photostability data, so the film did not call them
  stable.

Critical product reviews can draw defamation complaints, in Indonesia and elsewhere. Stay factual, sourced
and fair, and never mock a brand.

## Indonesia (BPOM)

These rules were read on 2026-10-15. Before a number goes on screen, re-check it in the regulation's own
text (BPOM's legal database, JDIH BPOM) and check that the regulation is still current.

- **Technical requirements and maximums:** PerBPOM 25/2025 (in force 3 Oct 2025; replaces 23/2019 and
  17/2022). UV filters are in Lampiran IV and preservatives in Lampiran III. The entries carry the ASEAN
  Cosmetic Directive numbers.

  | INCI | Max in the finished product |
  |---|---|
  | Ethylhexyl Methoxycinnamate | 10 % |
  | Butyl Methoxydibenzoylmethane (avobenzone) | 5 % |
  | Octocrylene | 10 % |
  | Diethylamino Hydroxybenzoyl Hexyl Benzoate (DHHB) | 10 % |
  | Ethylhexyl Triazone | 5 % |
  | Diethylhexyl Butamido Triazone | 10 % |
  | Methylene Bis-Benzotriazolyl Tetramethylbutylphenol (MBBT), incl. nano | 10 % total |
  | Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine (bemotrizinol) | 10 % |
  | Phenoxyethanol (preservative) | 1.0 % |

- **Labelling:** PerBPOM 18/2024, Lampiran I, "Komposisi".
  - Ingredients are listed in descending order of concentration.
  - Those under 1 % (and colourants) may follow in any order.
  - Names are INCI.
  - Nanomaterials carry "(nano)".
  - The list must match the notified formula.
- **Registration:** look up the NA number on cekbpom.pom.go.id. Mirror sites exist, but their dates
  conflict, so do not put registration dates on screen.
- **Halal:** certification is due to become mandatory for cosmetics from 17 October 2026, phased by product
  type. Verify the current status and any delay before saying anything about it.

## Other markets

- **EU, UK and most ASEAN countries:**
  - The same full-INCI, descending-order rule, with ingredients under 1 % in any order.
  - UV filters and their maximums are in Annex VI of Regulation (EC) 1223/2009, and preservatives in
    Annex V. Phenoxyethanol is 1 % there too.
- **United States:** sunscreens are OTC drugs.
  - The Drug Facts box prints every active ingredient with its percentage, so use those numbers directly
    for the filters, with no estimate needed.
  - Check how the inactive-ingredient list is ordered on that pack before you apply the order rule to it.
  - The permitted filters and their maximums differ from the EU's. Read the current FDA monograph.
- **Korea and Japan:** full ingredient disclosure, with sunscreens as functional cosmetics or quasi-drugs.
  Read the local rules for the order and the caps.

## Prices

- **A local range, not one number.** Use several real shops, for the same pack size, on the date you read
  them. In the example that was "±Rp70rb" (Rp65-75k) and "±Rp180rb" (Rp165-190k).
- **Ignore global-store currency displays and placeholder prices.** One official marketplace store showed a
  placeholder Rp999,999.
- **Round in speech:** "tujuh puluh ribu", "hampir dua ratus ribu".
