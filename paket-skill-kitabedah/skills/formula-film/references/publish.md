# Delivering and posting

## Deliverables

`sh scripts/mux.sh . <name>-vN` writes three files to `out/`:

| File | For |
|---|---|
| `<name>-vN.mp4` | the master: 1080x1920, CRF 16, AAC 192k |
| `<name>-vN-phone.mp4` | under 30 MB; send this one to preview and to chat apps |
| `<name>-vN-nomusic.mp4` | narration and effects only, to add a trending sound inside TikTok or Instagram |

Make the cover: both labels half peeled, the opening title, no captions, no readout.

```bash
node scripts/record.mjs --project . --stills 1.8 --dir out --name cover --eval 'window.__fr.setRip("<a>",0.55);window.__fr.setRip("<b>",0.55);document.querySelector("[data-caption]").style.display="none";document.querySelector(".film-readout").style.opacity="0";"ok"'
```

Then rename `out/cover-1.80.png` to `out/cover.png`.

## The caption (`out/caption-id.txt`)

The caption carries what the film does not say aloud:
- the method behind the estimates;
- the sources;
- the full facts per product;
- the question that invites comments.

Template (Indonesian):

```text
<Hook question, the price gap>? 🧴

Labelnya kita kupas, isinya kita susun dari yang paling banyak. Proporsinya perkiraan: bahan di label wajib ditulis
dari kadar terbesar, dan yang di bawah 1% urutannya boleh bebas.

Tips baca label: <the tip from the film, with its regulation>.

Bedanya bukan "bagus" vs "jelek":
• <Product A> (±<price>): <base/texture>. <actives>. <the mechanism, positively framed>.
• <Product B> (±<price range, where>): <base/texture>. <actives>.
<the advice that holds for both>.

Sumber: <where the lists, prices and rules came from> (dicek <date>). Kemasan kamu bisa beda versi, cek labelnya ya. Video ini tidak berafiliasi dengan brand yang disebut.

Mau label skincare apa lagi yang dikupas? Tulis di komentar 👇

#<category> #skincare #skincareindonesia #<brandA> #<brandB> #ingredients #bacalabel
```

The example's caption is `examples/sunscreen-azarine-vs-boj/out/caption-id.txt`.

## Before posting: the checklist

1. **The packs in hand match.** Compare the lists on the user's own tubes with the lists the film used.
   Lists change between batches and markets. If they differ, fix the film or the caption.
2. **Registration numbers are verified** on the official database (cekbpom.pom.go.id) before any is quoted.
3. **No brand photos.** The tubes in the film are redrawn illustrations. Pack shots and product photos
   belong to the brands. For real footage, the user films packs they own.
4. **Brand names are for identification only.** The names and redrawn packs say which products are compared;
   nothing may suggest the brands made, sponsored or approved the film. The caption says the video is not
   affiliated with them. A paid or sponsored post needs the platform's paid-partnership label as well.
5. **The judge is not a lawyer.** Its brand-safety notes catch tone and unsourced claims. They are not legal
   clearance. If a brand objects, or the stakes are high, get real advice before posting.
6. **AI labelling.** TikTok and Instagram ask creators to label realistic AI-generated content. An AI
   narrator may count. Check each platform's current rule and use its AI label when in doubt; it costs
   little and protects the account's trust.
7. **Music.** The bed is synthesised and free to use. To add a trending sound, post the `-nomusic` file and
   add it in the app.
8. **Pinned comment (optional).** Sources and the estimate method, for anyone who asks "dari mana angkanya?".

## Offer the real-footage upgrade

Every all-illustration cut gets called "AI-looking" by critics. Offer the user to film 2-3 s of their own
hands with the real packs, a squeeze of each product onto the back of a hand (gel against cream), or the
label being peeled for real. Cut it into the hook or the texture beat. Use ffmpeg to cut it in at the right
time, scaled and cropped to 1080x1920.
