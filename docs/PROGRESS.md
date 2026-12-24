# Progress

| Milestone | State | Proof |
|---|---|---|
| Version 1 (prototype, spike, M1 to M5, Traditional Chinese) | Done, live | Playtested as a prototype; its checks are now part of the version 2 checks |
| Version 2 rules, courses, cup, coach, photo finish and scene | Proven in `next/` | See `docs/PLAN-2.md` |
| N1 rules, room and prediction | Done | `acceptance/rules2.test.mjs` on `src/shared/`; `tests/network.mjs` on Happy Valley 1200 m and 1650 m; `tests/unit/` |
| N2 courses and steering | Done | `tests/browser/controls.mjs` (right moves right, by touch and key); all four courses screenshotted from start to finish beside `docs/reference/` |
| N3 Heart, sound, no 3D | Done | `tests/browser/feel.mjs`, `tests/browser/trouble.mjs`; screenshots with a full, burning and empty Heart |
| N4 replay and photo finish | Done | `tests/browser/feel.mjs`: forced close finish for 1st, 2nd and 3rd on two phones; screenshots beside `docs/reference/` |
| N5 coaching and report | Done | `tests/browser/feel.mjs` (on and off), `tests/browser/language.mjs`, `tests/unit/text.test.mjs` |
| N6 the cup | Done | `tests/unit/` cup and room rules; `tests/browser/cup.mjs`, a cup of three on four phones |
| N7 podium, final arch, cup of five, random order | Done | `tests/browser/cup.mjs`, `tests/browser/alone.mjs`; podium screenshots in portrait and landscape |
| N8 trouble and screen sizes | Done | `tests/browser/cup-trouble.mjs`; screens at 320x568, 390x844, 844x390 and 932x430 in both languages; `docs/PLAYTEST.md` |
| Polish after the first real-phone playtest | Done on branch `polish-1` | See below |
| Big screen, phase 1 | Done on branch `big-screen` | `tests/unit/screen.test.mjs`, `tests/browser/screen.mjs`; every wide and close camera photographed all the way round the four courses |

`npm run verify` runs the 15 checks listed in `docs/PLAN-2.md`, `tests/browser/smooth.mjs` and `tests/browser/screen.mjs`. `node scripts/shots-sizes.mjs` retakes the screen-size screenshots into `test-results/shots/`.

Measured in the last version 2 run: on Happy Valley 1200 m and 1650 m, own horse 99% within 0.26 m and rivals within 0.38 m at 60 to 90 ms one-way delay; own horse within 0.69 m at 150 to 210 ms; about 10.7 KB/s to each phone; at most 134 draw calls and 0.87 million triangles on any home straight, replay, photo or podium (limits 160 and 1.2 million).

## After the first real-phone playtest (one player, iPhone, sound off)
- **The picture stopped for half a second to a second, twice, in the first race.** The big screen, the finish and the replay were drawn for the first time in mid-race, and the phone had to prepare about ten shaders at 400 m to go. Now everything is prepared behind the menu (`View.prepare`, `View.warm`). `tests/browser/smooth.mjs` fails if anything is prepared between the gates and the line.
- **No photo for a win by 0.06 s.** The limit was a head (0.028 s) for every place. It is now half a length (0.075 s) for a win that involves a person, and a head for 2nd and 3rd. New margins: neck and half a length.
- **The menus showed only towers.** Horses now gallop in slow motion behind them. The horses wear red bridles and breastplates and have striped silks.
- **The surroundings were dull and all alike.** Both courses were rebuilt from photos, and both now race by day and at night.

## The big screen: faults found and fixed, and what is not tested
- On the first time past the stands over 1650 m, the back of the course's own screen filled the picture. The wide camera now sees past it and past the lamp posts inside the track, and stands above the trees.
- The close camera pointed at empty grass when one horse was well clear. It now follows the best bunch, and prefers people's horses.
- With nobody riding, the predictor took the first AI horse for its own.
- **Not tested:** a real laptop, a television, the frame rate with four riders in the split screen, how it sounds in a room, or whether everything can be read from a sofa. See `docs/PLAYTEST.md`.

## Faults found in screenshots and fixed (version 2)
- Pressing right moved the horse left.
- A hill stood on the Sha Tin 1600 m course at the start; horizon hills now keep clear of every course.
- The photo's margin covered the horses in landscape, and the crest covered the board.
- The podium stood behind a hedge, and the big screen behind it was a black rectangle.
- The champion walked up to the block through the runner-up’s horse.
- A phone on its side hid the course pictures in the lobby and Normal or Expert on the list of runners.
- A slow phone opening a shared link could say the server was unreachable while it was still building the 3D picture.

## Faults found in screenshots and fixed (version 1)
- The *Join* code row showed before *Join a race* was tapped.
- Friends' name tags were deleted on the countdown screen.
- A stray "false" printed in the lobby, and riders who came by link could not give a name.
- *Start* was below the fold in the lobby of a phone on its side.
- Two button labels wrapped at 320 px.
- Name tags hid each other or sat under the speech bubble.

## Version 2: not tested
- **No real phone at all.** Nothing about how it sounds or feels, whether Heart is strong enough, whether the horse's advice helps, whether Normal is enjoyable, Expert fair or the cup fun, or whether the photo is a thrill or a delay. See `docs/PLAYTEST.md`.
- Sounds were rendered offline and checked for level only. Nobody has heard them.
- Frame rate on any course, at the finish and on the podium; heat and battery. The test machine has no graphics card.
- Cups over a real network, and an old page on a real phone (the test builds version 1 and runs it in Chromium).
- Version 2 is not tested against the live Cloudflare site.
- A cup of five in the room with several phones. It is covered by the room's unit tests and by a cup of five alone.

## Version 2: choices made
- The opening screen adds 12 s to the first 30 s pick. The table moves on 35 s after the result, which leaves time for a photo.
- *Another cup* or *Back to lobby* from any one rider moves everyone.
- A rider who drops in a cup keeps their points; their horse is picked for them and ridden by the AI.
- A host who drops briefly stays host.
- *Ride alone* runs the same room code on the phone itself, so it works offline.
- The pick and table screens have a *Home* button, so a cup can be left.
- A version 1 page left open is shown a lobby whose rider names say to reload, the only thing it can display.
- The coach says less with a style after two good races with it, remembered on the phone.
- The world for the cup final is built while horses are picked, so that its start is not late.
- A first join waits longer for the server's answer, because a slow phone can be busy drawing.
- Sha Tin's hills are moved where needed so that none stands on a course.
- A test-only server variable, `HV_TEST`, lets tests run races faster and force a close finish. The published Worker does not set it.
- The podium's budget is measured through the `?test=1` hook.

## Version 1: not tested
- **No real phone, no iPhone Safari, no Android Chrome.** All browser tests used headless desktop Chromium with phone-sized windows and emulated touch.
- Frame rate, heat, battery, touch feel, Safari's address bar, the notch and home bar, screen wake lock and really locking a phone. The automatic quality reduction has not been checked on a slow phone.
- No real network. Delay was simulated in Node; packet loss and Wi-Fi to mobile hand-over were not.
- Published on Cloudflare since 23 December 2026, but no automated test runs against the live site. Free-plan usage is not measured.
- Scanning the QR code with a camera, and the *Copy link* button against a real clipboard.
- At 150 to 210 ms in version 1, rivals were about 1.2 m out at the 99th percentile. The plan sets no limit for that.

## Version 1: choices made
- The first visit asks for a language and a name before anything else, also when arriving by a shared link. People who played before Chinese was added are asked once, with their name filled in.
- A rider with no name is "Rider" or 騎師 in each phone's own language.
- Chinese display letters are a 79 KB cut of Chiron GoRound TC. Names typed by players use the phone's own Chinese font.
- The server drops a racing phone after 1.6 s of silence; a hidden or closed page is handed to the AI at once. A waiting or lobby phone is removed after 45 s, so a host can switch apps to send the link.
- If every phone drops without leaving, the race is kept for 10 s so a lone phone can return. If everyone taps Home, it is forgotten at once.
- A shared link opens the room even if it has emptied. A typed code that nobody holds is refused, to catch typing mistakes.
- Someone who arrives by link with no saved name can type one in the lobby; until then they are "Rider".
- *Race again* from any one rider returns everyone on the result screen to the lobby.
- The result is shown when all ten horses have finished, a second or two after your own.
- *Ride alone* has a small lobby of its own for choosing a style.
- AI horses have invented names (in `src/client/text.js`).
- Effort starts at Drive for a Leader, Press for a Stalker and Settle for a Closer, as in the prototype. It can be changed during 3, 2, 1; the whip cannot.
- Behind the menus is a still picture of a race, not a moving one, to save battery.
- Fonts (Titan One, Nunito) are bundled, so the page needs no other site and *Ride alone* works offline.
- Only the Arcade horse mesh is shipped (`src/client/horses.js`).
- There is no way to quit in mid-race except closing the page; the prototype had none either.
