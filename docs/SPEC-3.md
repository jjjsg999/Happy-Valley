# Version 3: names, jackets, spectators and a race caller

Agreed with the owner on 24 December 2026. Everything in `docs/SPEC.md`, `docs/SPEC-2.md` and `docs/BIG-SCREEN.md` still holds unless this page changes it. `docs/PLAN-3.md` has the order of work and the proof.

**What must not change:** the race rules, the difficulty, the cup's points, the courses and the controls. `acceptance/results.test.mjs` replays races from the game as it was live that day and must keep giving the same results. Anything new that is drawn at random (horses, computer jockeys, suggested jackets) uses random numbers of its own, never the room's `rnd`.

## 1. A jockey and a horse for every runner
- Every runner has a **jockey** and a **horse**, each with a name of its own, in single races, cups and *Ride alone*. A horse's name no longer goes with its gate.
- A person is the jockey, under the name they typed. Computer jockeys are the nine rivals already in `text.js`. A single race draws them at random, without repeats. In a cup `ai0` to `ai8` stay who they are today.
- The horses are a stable of twelve, four for each style. A horse's name, coat and style always go together, so *Night Ferry* is a Stalker every time. Each race draws them at random, without repeats, from the horses of the style each runner rides. Four of each style are always enough.

| Style | Horses |
|---|---|
| Leader | Jade Lantern 翡翠燈籠, Lucky Plum 幸運梅, Dragon Boat 龍舟, Firecracker 炮仗 |
| Stalker | Copper Kettle 銅壺, Night Ferry 夜渡輪, Red Envelope 紅封包, Bamboo Flyer 翠竹飛馬 |
| Closer | Morning Star 晨星, Silver Wok 銀鑊, Harbour Mist 海港薄霧, Paper Kite 紙鳶 |

- Keep the ten coats, which go to the ten old names, and add two. The number on the cloth is still the gate.
- The room decides who rides which horse, so every phone and screen agrees.

**The player's name always comes first and the horse's name second.**

## 2. Your jacket
Chosen with your name, kept on the phone, worn in every race. Two players may choose the same jacket: names tell them apart.

- **Jacket:** Red `#c9342a`, Orange `#ff8a2a`, Yellow `#ffc93c`, Green `#17795a`, Blue `#1f63c4`, Purple `#6a4bd1`, Pink `#b23a7c`, Black `#26303f`.
- **Cap and pattern:** White `#ffffff`, and the same colours without Purple. If it would match the jacket, the cap turns white.
- **Pattern:** Plain, Hoops, Stripes, Sash, Chevron, Spots. Text on Orange and Yellow is dark (`#2b1f3f`), on the others white.
- A first-time player is offered one at random. *Change jacket* is in the waiting room.
- It is seen on the rider in 3D (race, replay, photo, podium, landing and result pictures, big screen), as an icon on the screens, and as the colour of a person's bar, name tag, dot and strip mark, in place of today's four rider colours.
- Computer jockeys each have a fixed jacket: Captain Koi `#6a4bd1` `#ffb62e` Hoops, Auntie Plum `#1f63c4` `#ffd23f` Stripes, Uncle Tram `#ff8a2a` `#26303f` Chevron, Miss Lantern `#ef6fae` `#ffffff` Spots, Professor Abacus `#26303f` `#ff8a2a` Hoops, Old Anchor `#ffffff` `#2f7fe0` Stripes, Doctor Dumpling `#7fc93f` `#6a4bd1` Chevron, Lucky Lam `#1aa6a6` `#ffc93c` Sash, Young Comet `#9fd3f2` `#c9342a` Spots.

**In 3D.** Today's stripes are cut into the mesh across the back, which suits only hoops. For all six patterns, give each silk vertex its place on the jacket (along the back and across it, or down the sleeve) as an attribute, and let the horses' shared material work out the pattern for each pixel from the pattern's number and second colour, also attributes. That keeps one program, adds no draw calls and gives clean edges. The program must be ready before the race: nothing is prepared in mid-race. Riders are mostly seen from behind, crouching, so the patterns must read from there. Sleeves take a cuff in the second colour, as in the mock-up.

## 3. The screens
Follow the approved mock-ups: `docs/reference/names-joining.jpg`, `names-rooms.jpg`, `names-race.jpg`, `names-big-result.jpg`. Exact sizes and the jacket icon are in `mock/names/`.

- **People get a full bar in their jacket's colour:** the icon on a cream tile, the name in Titan One at 20px, the horse's name at 13px under it. **Computer runners get one small plain line.** Your own bar has a dark outline.
- Horse names appear on *The runners*, the result and the spectator's pick. They do **not** appear on a phone during the race, or in cup standings.
- Big screen, running order: number, jacket, jockey, horse. People's tiles are larger and in their colour. Computer jockeys use a short name in English (Koi, Plum, Tram, Lantern, Abacus, Anchor, Dumpling, Lam, Comet) and the full name in Chinese. These tiles have no room for two languages: they use the one chosen for the caller (section 5), also when the caller is off. The result board shows both languages where they fit.
- A name of twelve letters or twelve Chinese characters must fit everywhere: shrink it first, and only then cut it with an ellipsis.
- Everything still works at 320x568, 390x844, 844x390 and 932x430, in both languages.

## 4. Ride or watch
Keep this simple: it will not be used in a big way.

- On joining, a person chooses **Ride** or **Watch**. Ride is the default, remembered on the phone, and can be changed in the waiting room. Four people at most in a room, spectators included. Big screens are still not counted.
- A spectator types a name but has no jacket. The first person in a room is the host, riding or not. A race needs at least one rider who is ready; spectators never hold up the start.
- **The pick.** When the runners are drawn, spectators see *Who will do best?* with all ten: jockey first, horse second. If a spectator is here, the countdown before the race is 20 seconds instead of 7, and drops to 7 as soon as every spectator has picked. The room tells every phone and big screen the new countdown. Riders see *The runners* meanwhile. Without spectators nothing changes: it stays 7.
- No pick in time: they stay with the jockey they had last time, or the first person in gate order. The screen just says who they are with.
- **During the race** the phone shows a simple running order: place, jacket and name for ten runners, their pick highlighted, and the metres to go. No 3D and no sound. While a photo decides, the two runners concerned show *Photo!* in place of a number, for as long as the riders' replay and photo take.
- **Points.** A spectator earns the cup points their runner earns, doubled in the final like everyone's. Below the standings a dashed row says who they picked and their points. Spectators are not in the riders' order or on the podium; the final standings show their total.
- Coming back, going away and leaving work as for riders. A spectator who is away keeps earning from the runner they are with. If the last rider leaves, the room does what it does today.
- Spectators never see or change anything that affects the race, and are never told what riders picked before the draw.

**Messages** (version 5). Join adds `role` (`jockey` or `spectator`; left out means jockey) and `jacket` (`[jacket 0-7, cap 0-7, pattern 0-5]`; left out or malformed means a ready-made one). New from a phone: `role`, `jacket`, and `pick {runner}` from a spectator. `start` adds jockey, horse and jacket for each runner. Check every field as `protocol.js` does now. An older page is told to reload, as now.

## 5. The race caller, on the big screen only
A voice that calls the race as Hong Kong broadcasts do: it picks the story, speaks briefly, speeds up near the line, and knows when to be quiet.

**The judgement is already written and tested: `next/caller.js`. The words are in `next/calls.js`.** Copy them to `src/shared/caller.js` and `src/client/tv/calls.js`. `node next/call-race.mjs zh valley1200 44` prints a whole race. Do not change the judgement. `acceptance/caller.test.mjs` proves it on 384 races.

- **The words are the owner's.** Cantonese is spoken Cantonese, on purpose, and English is written separately: neither translates the other. These lines are spoken, never shown, so they stay out of `text.js`, the glossary and the display font. The owner approved the first set (24 December 2026): do not reword them. Version 3.1 added more, see the end of this section. Give each race's speaker the number of races called before it (`turn`), so that lines heard once in a race vary from race to race.
- It calls **jockeys** by name: "Ben", "電車伯". The horse's name is said for the winner, and once in a race for each person (version 3.1). In a name that a player typed, leave out emoji and symbols for speech; if nothing is left, say the gate number (`三號` / `number three`).
- One language in a race. The **C** key and a button change it: Cantonese, English, off. Cantonese at first; remembered on that computer; a change counts from the next race, and *off* at once.

**The voice** (`src/client/tv/voice.js`, never downloaded by phones) uses the browser's own speech, `speechSynthesis`: free, no key, no sound files.
- Cantonese: a voice whose language is `zh-HK`, `yue` or `yue-HK`. In Microsoft Edge prefer WanLung, then HiuGaai, then HiuMaan. **Never read Cantonese with a Mandarin voice** (`zh-CN`, `zh-TW`, or plain `zh`). English: prefer a natural `en-GB` voice, then any `en`.
- The list of voices may arrive late: wait for `voiceschanged`. Edge's natural voices ignore pitch, so excitement comes from speed: `RATE` in `calls.js`, for the caller's three levels.
- Ask `caller.look()` about ten times a second. *Busy* lasts from asking for a sentence until its `end` or `error`. If a sentence has not started within 1.5 seconds, drop it: it would be out of date. If `end` never comes, stop waiting after `seconds()` and a bit. Three failures in a row: no voice for the rest of that race.
- A call marked `cut` stops the sentence being spoken (`speechSynthesis.cancel()`).
- Only the server decides who has crossed the line. The caller already waits a moment before it names the places.
- **After a close finish:** nothing during the replay; `settled()` once the photo has been up for about two seconds; `result()` with the board. Without a photo, `result()` with the board. In a cup, `table()` with the standings and `champion()` as the winner steps up. Nothing it says may name a winner before the picture does.
- The crowd and hooves dip to half while it speaks, and come back slowly, because his pauses are short. The bell and the gate do not dip. The sound key (**M**) silences the voice too. It is quiet when the page is hidden.
- **No Cantonese voice on that computer:** the race carries on with its usual sounds, and the waiting screen says, in both languages, *To hear the caller, open this page in Microsoft Edge.*

Keep the voice behind a small interface (`speak(text, level)`, `stop()`, `busy`), so that the next version can replace it with acted clips without touching the caller.

**Version 3.1 (24 December 2026).** The owner heard the first version: it touched on the right points, but a real caller speaks about twice as fast.
- Cantonese is spoken at 1.7, 1.85 and 2 times the voice's ordinary speed, English at 1.35, 1.48 and 1.62. **S** or a button changes it on the spot: relaxed (0.65 of that, close to the first version), race, flat out (1.2). Remembered on that computer.
- Speed alone would leave him silent more than half of the time, so there is more to say: a run through the whole field in three or four parts, twice or three times in a race; how far a person is behind the leader; two horses side by side; which horse a person rides; the last fifty metres; the name in front right up to the line. He talks for about 75% of a race instead of 61%, in about 45 sentences instead of 27, and is never silent for as long as four seconds. Every runner is named in practically every race.
- The greeting by name now fits before every race, the cup final too.
- "Last 200 metres" and "last 100 metres" are only said within about 30 metres of the mark.

## 6. Chinese for the screens
Standard written style, like the rest of the game. Add these to `docs/GLOSSARY.md` and `text.js`.

| English | Chinese |
|---|---|
| Ride / Watch | 策騎 / 觀戰 |
| Jacket | 彩衣 |
| Cap and pattern | 帽與圖案 |
| Plain / Hoops / Stripes / Sash / Chevron / Spots | 淨色 / 橫間 / 直間 / 斜帶 / 人字 / 圓點 |
| Red / Orange / Yellow / Green / Blue / Purple / Pink / Black / White | 紅 / 橙 / 黃 / 綠 / 藍 / 紫 / 粉紅 / 黑 / 白 |
| Change jacket | 更換彩衣 |
| Spectator / Watching | 觀眾 / 觀戰中 |
| Who will do best? | 你看好哪一位？ |
| You earn the same points as your runner. | 你選中的騎師得多少分，你就得多少分。 |
| Before each race, pick the runner you think will do best. You earn the same points it does. | 每場賽事前，選出你最看好的騎師。騎師得多少分，你就得多少分。 |
| You are with Ann | 你看好 Ann |
| picked Ann | 看好 Ann |
| Caller: Cantonese / English / Off | 評述：粵語 / 英語 / 關 |
| To hear the caller, open this page in Microsoft Edge. | 用 Microsoft Edge 開啟此頁，即可聽到評述。 |

## 7. A photo more often (added 24 December 2026)
A win by 0.10 s had no photo, and the owner asked for a more relaxed limit, but not in more than about 40% of races. Measured over 3,200 simulated races with 1 to 4 people:

| Limit for the win | Races with a photo |
|---|---|
| 0.075 s (before) | 30% |
| **0.12 s (chosen by the owner)** | **39%** (49% with four people) |
| 0.15 s | 46% |
| 0.3 s (first asked for) | 71% |

- 1st place: 0.12 s, whoever is in it. 2nd or 3rd: a short head (0.014 s), and only when a person is involved. **One photo at most**, however many horses finish together, with all of them in it.
- The first number of `CLOSE` in `src/shared/photo.js` is the one to change after more playtests (and the same line in `next/photo.js`). Margins up to 0.3 s have names, and the photo widens to keep both horses in it.

## Not in this version
Acted voice clips and anything that needs a key, the jockey career, weather, cheering or chat for spectators, more than four people, and any change to difficulty. See `docs/ROADMAP.md`.
