<!-- Copy of anatomy-film/references/master-timeline.md as of 16 Oct 2026, with local paths removed. Put it in skills/anatomy-film/references/ . -->
# Master timeline: how a kitabedah film is built (16 Oct 2026; copied into the guide's extras)

Start every film from this sheet. It comes from the film that went viral, **motor matic v3**: 1.3M views on Instagram and 260K on TikTok, still climbing. Its plain-words rewrite, v4, got 66.9K and 224K on the same topic. The account owner's verdict: "it's hard to follow, but that got the most views, so viewers like that kind of style." The other posted films for scale:

| Film | Instagram | TikTok |
|---|---|---|
| matic v3 | 1.3M | 260K |
| magic com | 226K | 163K |
| presto | 209K | 400K |
| MCB jeglek | 191K | 81K |
| token PLN | 147K | 51.9K |
| matic v4 | 66.9K | 224K |

Matic v3 is one film, so read this sheet as what worked, not as proof of why. **The v3/v4 gap is confounded:** the account owner posted v3 first and v4 about an hour later, on a 1-day-old account that posted 10 films that day, so v4 met an audience that had just seen the same topic. On TikTok the two were close (260K vs 224K). v3 and v4 also differ in their hooks: v3 is a cold open on action and the engine sound, v4 a comparison card. Keep v3's hook and structure; treat its denser narration as a promising style to test, not a proven winner.

## The beat sheet (about 40-45 s, 95-115 words, one narrator, one take, 1.0x)

| Time | Beat | Matic v3's words | What the picture does |
|---|---|---|---|
| 0-3 s | **Hook**: the viewer's own moment, with the iconic sound in the first second | "Lampu ijo, gas pol… ngeeeng!" | The real product already moving, in a real setting. No title card, no comparison card |
| 3-6 s | **Question and promise** | "Nggak pernah oper gigi. Kok bisa? Kita bedah CVT-nya." | The cover comes off or the camera dives in **while this line is spoken**, never in a silence of its own |
| 6-13 s | **The familiar situation, at rest**, with real numbers | "Lampu merah: mesin muter 1.700 rpm, tapi motornya diem. Kampas gandanya belum nyentuh mangkok." | The mechanism at rest. Each part lights up and gets its tag **on its word, inside the sentence** |
| 13-16 s | **First movement** | "Digas, kampasnya terlempar keluar… dan menggigit." | The first thing moves, on the verb |
| 16-21 s | **Twist and hero part**: the question the viewer is already asking, then a surprising number | "Terus, giginya mana? Di sini: enam roller, masing-masing cuma 15 gram." | A spotlight on the hero part, with a number stamp |
| 21-32 s | **Cause and effect**, 2 beats of about 5 s, one analogy each | "Makin kencang mesin muter, makin kuat roller terlempar… kayak beban puluhan kilo!" / "Roller ngejepit puli depan, belt kedorong naik…" | Parts move on their words, readouts live from the model |
| 32-36 s | **Climax, the aha** | "Depan membesar, belakang mengecil: persis naik gigi, tapi mulus, tanpa jeda." | The iconic motion, then punch-in, flash and sound. The only hold, under 0.5 s |
| 36-40 s | **Payoff in the viewer's life** | "Makanya pas gas pol, suara mesinnya nahan, tapi motornya terus nambah kencang." | Back to the real world, the effect they know |
| 40-42 s | **Loop line**, running into the hook | "Giginya pindah sendiri, tiap kali…" | The hook's opening frame. No CTA, no end card |

A longer film adds **beats** (another cause-and-effect step, a second twist). It never adds silence.

## The narration style (matic v3's, which viewers chose)

- **Dense and specific.** Real numbers (1.700 rpm, 15 gram, puluhan kilo) and the real names of parts (kampas, mangkok, roller, puli, belt).
- **Each term is explained in the same breath** it is introduced, by what it does or by an analogy ("kayak beban puluhan kilo", "persis naik gigi"). Every number must still be sourced (`lessons.md`).
- **Continuous speech.** Normal pauses only: 0.27 s at a full stop, 0.17 s at a comma (approved; don't shrink them to pass a number). One hold of at most 0.5 s at the climax sound. Never a silence for the picture to catch up.
- **A list is said as a list.** "Tangki, pompa, pemanas, dan saringan" runs at the comma pause, and each part pops out on its own word. The account owner, on espresso v7's 0.85 s gaps: "it should be continous, no delay, like tangki, pompa etc. right now its tangki (sielnce, pompa, silence etc".

## The picture follows the words

- **Everything that happens lands on its word:** a part appears, moves or gets its tag as it is named. Tags stay on screen once named, until the view changes.
- **The top fades smoothly into the scene.** The kit's eased fade, and on a dark scene the band takes the scene's colour (tints above the fade, light `--ink` text), never a white strip with a visible edge (galon malam v7 to v8, 16 Oct).
- **The reveal plays under the speech.** A burst of 1 s with nothing named (espresso v3) and a silent 13 s take-apart (espresso v5) were both wrong. Pop each part on its word in a continuous sentence.
- **Camera:** calm glides with an even zoom (the kit's default) that may move while the narrator talks, plus a few deliberate hits (a punch-in, a whip) on the big sounds. Matic v3's frame-to-frame median is 0.0017 (3.4x the Corkcicle's 0.0005), presto's 0.0016. Espresso v3 at 0.0033 was "waaay too fast".

## Gates: run before every delivery

1. `python3 -I tempo_gate.py voice/vo-full.wav` must print PASS: no pause over 0.5 s except one climax hold, and silence at most 18 % of the narration with the approved 0.27 / 0.17 s pauses (a script of many short sentences sits near 16-17 %). Matic v3: 13 %, longest 0.46 s. The refined films of 16 Oct failed at 19-45 %, with pauses up to 6 s.
2. `python3 -I motion_profile.py <reference-film.mp4> out/<film>.mp4`: the median within about 0.0013-0.0020, with sustained spikes only on intended hits.
3. The line check, tag sweep and sound levels as before (SKILL.md, `lessons.md`).
   Also the top band at full size on the darkest and the lightest moment: no edge, no white strip on a dark scene.
4. `compare.py` side by side, both orders, against the previous cut.

agy prefers slow cuts and its timing judge always asks for more seconds. The gates and the account owner decide the tempo, not agy.
