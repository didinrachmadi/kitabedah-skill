# The script

Ten beats, 95-110 words, about 40 s. Write it after the research, and before the timeline, because every key
hangs off a spoken word.

## The persona

The narrator is a person the audience trusts with their skin.
- **Default:** a warm, smart woman in her twenties who reads labels for her friends. She is curious and a
  little playful, and confident.
- **She is not:** a doctor, a salesperson, a news reader, or someone who mocks a brand.
- **How she talks:** "aku/kamu", short sentences, plain words first and the INCI name on the tag.

Record the persona in `voice/script.json`. The judge and the critic read it from there:

```json
"language": "Indonesian",
"platform": "Indonesian TikTok and Instagram Reels",
"audience": "Indonesian women 18-30",
"persona": "a warm, smart friend who reads skincare labels",
"voicePersona": "a warm, smart Indonesian woman in her twenties who reads skincare labels for her friends; casual Jakarta tone, curious, a little playful, confident, never salesy and never like an advert or a news reader",
"voice": "Aoede",
"narrator": "One consistent narrator for the whole script: a warm, smart young Indonesian woman in her twenties who reads skincare labels for her friends, talking to camera on TikTok. Casual Jakarta tone, friendly, a little playful and curious, confident, never salesy. Keep exactly the same voice, pitch, energy and mic distance from the first line to the last. Short natural pauses between sentences."
```

The `narrator` string goes to Gemini TTS as the style for the whole single take. Keep "the same voice,
pitch, energy and mic distance from the first line to the last", which is what keeps one narrator.

## The structure, with the example

The example's final script (v2/v3), beat by beat. **tts** is what the narrator says; **caption** is what the
screen shows.

| Beat | Line (caption) | Job | Why it works |
|---|---|---|---|
| b0 | Sunscreen 70 ribu, sama yang hampir 200 ribu. Isinya beda apa? Kita kupas! | hook | The price gap is the viewer's own question. "Kupas!" lands the first peel. The tear already happened at 0.3 s. |
| b1 | Yang 70 ribu: paling banyak air, terus glycerin sama propanediol. Makanya gel. | product A, base | The first three ingredients explain a texture the viewer knows. |
| b2 | Filternya tiga. EHMC buat UVB yang bikin gosong, avobenzone buat UVA yang bikin flek. | product A, actives | Each filter says what it does in everyday words: UVB burns, UVA spots. |
| b3 | Avobenzone gampang rusak kena matahari, dan octocrylene ini penjaganya. | the climax of half one | A sourced mechanism, shown with rays and damage, and good news for the product. |
| b4 | Tips: semua yang ditulis setelah phenoxyethanol, kadarnya maksimal 1%. | label tip | A tool the viewer can use on any pack. This is what gets saved and shared. |
| b5 | Sekarang, yang hampir 200 ribu. Kupas! | product B | Its own tear and peel. "Kupas!" again, with a held pause. |
| b6 | Filternya empat, dan nggak ada avobenzone sama sekali. | product B, actives | A plain, checkable difference. |
| b7 | Dia pakai minyak ringan, makanya krim, bukan gel. | product B, base | It closes the loop opened in b1: gel against cream. |
| b8 | Bedanya di filter sama tekstur. Tapi sunscreen apa pun luntur kena keringat: pakai cukup, ulang tiap dua jam. | the fair verdict | It names what the money buys and resolves "then why reapply?". |
| b9 | Jadi, kamu pilih yang mana? | loop | It runs straight back into "Sunscreen 70 ribu..." on the next play. |

What changed between drafts, and why:
- **"Filter klasik, udah dipakai puluhan tahun" was dropped** for time. It is true, with avobenzone in use
  since the late 1970s.
- **"Yang mahal, bayar filter yang lebih awet" became "Bedanya di filter sama tekstur".** "More durable"
  clashed with "reapply every two hours". The critic called it a paradox, and it is not sourced for these
  products.
- **"Ekstrak berasnya? Di urutan 20" was cut** as a brand-safety risk (see `research.md`).
- **"Octocrylene, di bawah 1 %" was cut.** It is wrong for the current formula.

## Rules

- **The hook moves before it talks.** The label tears at 0.3 s, before the first word, so the first frame is
  already moving. Both products are in view by 1.6 s, the question (the price gap) lands by about 4 s, and
  the first "kupas" at about 5 s.
- **Plain words first, the INCI name on the tag.** "UVA yang bikin flek" is spoken, and the tag shows
  "AVOBENZONE" with "UVA (flek)": which rays it filters, not a promise about skin. Avoid "anti-..." words on
  tags; they read as a claim the film cannot test.
- **One mechanism per product at most,** and only with a source (see the brand-safety ladder in
  `research.md`). The climax is a mechanism the viewer can see, not a number. A mechanism about a product
  needs the product to list what it depends on: the avobenzone beat works because this product also lists
  octocrylene, its stabiliser, and it ends on the recovery.
- **Never speak an estimated percentage.** Speak the order ("paling banyak air") and the legal limits
  ("maksimal 1 %").
- **A fair verdict.** Say what each product is and what the money buys, then give advice that holds for
  both. No winner, no loser.
- **No spoken call to action.** "Follow", "komen di bawah" and "link di bio" kill the loop. Put the
  question in the caption instead.
- **The last line runs back into the first.** The film ends on the opening camera and title.

## Other climaxes and tips

Most pairs have no avobenzone and stabiliser. Pick a climax (b3) the drawing can show and a source can back:
- **The base explains the texture:** alcohol high on the list evaporates, so the gel dries fast and feels
  light; a silicone powder (polymethylsilsesquioxane) gives the silky, matte finish. Show the layer, then
  its look.
- **Mineral against chemical filters:** zinc oxide and titanium dioxide are white mineral powders that sit
  on the skin, which is where a white cast comes from. Show the white powder layer.
- **What is not there:** "no fragrance" or "no alcohol", read straight off the list. Say it as a fact, not
  as better or worse.
- **One active in both, at different places on the list,** for example niacinamide third against twelfth.
  Say only the order, never a percentage, and never as a gotcha about the brand's marketing.

Label tips (b4) that hold for any pack, each from the label rules or a standard:
- everything after a 1 %-capped preservative (phenoxyethanol) is 1 % or less;
- under 1 %, the order is free, so the tail of the list says little about amounts;
- "(nano)" after a name means a nanomaterial, which the label must declare;
- SPF rates protection from UVB; PA+ to PA++++ (or "broad spectrum") rates UVA;
- check the registration number on the regulator's database (cekbpom.pom.go.id in Indonesia).

## tts and caption

- **`tts` is spelled the way it is said:** "tujuh puluh ribu", "hampir dua ratus ribu", "satu persen".
- **`caption` is how it is written:** "70 ribu", "hampir 200 ribu", "1%".
- **`aliases` map spoken forms to written forms,** so the transcript and the captions line up:
  `{"tujuh puluh": "70", "dua ratus": "200", "satu persen": "1%", "gliserin": "glycerin", "uva": "UVA"}`.
- **`vocabulary` lists the hard terms** for the transcriber: `["sunscreen", "gliserin", "propanediol",
  "EHMC", "avobenzone", "octocrylene", "phenoxyethanol", "UVA", "UVB"]`. Keep it short, because every
  entry biases recognition.
- **The transcriber may hear "kena" as "karena".** That is harmless. Captions come from `caption`, and the
  timeline looks words up in the caption text.

## Pauses

```json
"pauses": { "sentence": 0.27, "comma": 0.17, "inner": 0.1, "before": {}, "after": {}, "hold": { "kupas": 0.85 } }
```

- **0.27 s and 0.17 s** after sentences and commas is the pace users approved on phones.
- **`hold`** pads the pause after a word to an exact length. After "kupas" that is 0.85 s, so each label
  peels while nothing is said.

## Length and pace

- **95-110 words gives about 40-44 s** at natural speed, before any tempo change.
- **Judge pace by speech rate:** the characters of the spoken words divided by the time spent speaking
  them, pauses excluded. `python3 -I scripts/pace.py --project .` prints it for the narration, or for raw
  takes (`voice/single/*.json`). Approved films speak at 15.5-16.5 characters per second.
- **Nudge a slow take with `tempo.py`** (1.03-1.1x), never more. The original author found 1.15x too fast on
  a phone, even though the AI judge called it "just right".

## In English

The structure works in any language. The same film in English:

> "A seven-dollar sunscreen and an eighteen-dollar one. What's actually inside? Let's peel it! The cheap one:
> mostly water, then glycerin and propanediol. That's why it's a gel. Three filters: EHMC for UVB, the
> burning rays, avobenzone for UVA, the spot-making ones. Avobenzone breaks down in sunlight, and octocrylene
> is its bodyguard. Tip: anything listed after phenoxyethanol is one percent or less. Now the pricey one. Peel
> it! Four filters, and no avobenzone at all. It uses a light oil, so it's a cream, not a gel. The difference
> is filters and texture. But any sunscreen sweats off: use enough, and reapply every two hours. So, which
> one would you pick?"

Change `language`, `platform`, `audience`, `voicePersona` and `narrator` to match, and set
`"languageCode": "en-US"` (any BCP-47 code) so the transcriber listens for that language; it defaults to
Indonesian (`id-ID`). Cast the voice again with `audition.py`, and research that market's rules and prices.
