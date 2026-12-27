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

| T1 a jockey and a horse for every runner | Done | `acceptance/results.test.mjs`: 28 races and cups give the same results as the game that was live on 24 December 2026; `tests/unit/names.test.mjs` |
| T2 jackets | Done | All six patterns looked at in 3D from behind, from the side, by day and at night; `tests/browser/names.mjs`; budget and smoothness checks |
| T3 the new screens | Done | `node scripts/shots-names.mjs [en or zh] [long]` photographs them at four sizes, with the longest names; compared with `docs/reference/names-*.jpg` |
| T4 ride or watch | Done | `tests/unit/names.test.mjs` (results are the same with and without spectators); `tests/browser/spectator.mjs` |
| T5, T6 the race caller | Done | `acceptance/caller.test.mjs` on 384 races; `tests/browser/caller.mjs` with a stand-in voice |
| A photo for any win by 0.12 s | Done, asked for on 24 December | `acceptance/rules2.test.mjs`, `tests/unit/photo.test.mjs`; section 7 of `docs/SPEC-3.md` |

`npm run verify` runs 25 checks: the 15 listed in `docs/PLAN-2.md`, `smooth.mjs`, `screen.mjs`, the five added in `docs/PLAN-3.md`, a group's race, the recorded caller and the career. `npm run verify -- 20 21` runs only those. `node scripts/shots-sizes.mjs` retakes the screen-size screenshots into `test-results/shots/`.

Measured in the last version 2 run: on Happy Valley 1200 m and 1650 m, own horse 99% within 0.26 m and rivals within 0.38 m at 60 to 90 ms one-way delay; own horse within 0.69 m at 150 to 210 ms; about 10.7 KB/s to each phone; at most 134 draw calls and 0.87 million triangles on any home straight, replay, photo or podium (limits 160 and 1.2 million).

## Version 4: the jockey career (27 December 2026)

Built as the owner approved it, and published on 28 December 2026 on the owner's word. The version before it: branch `backup-2026-12-28-before-career`. Rules, reasons and what differs from the drawings: `docs/SPEC-4.md`.

**Looked at in screenshots:** the career page, the screen after a race and the new rank at 390x844, 375x667, 320x568 and 844x390, in both languages; the two big-screen pictures at 1280x720, with four and with six people; the four earned patterns from the side and from behind; the gold cloth in the race.

**Proven by tests:** two of the family and a guest; alone nothing counts; one of the family with a guest; a phone that drops in mid-race and comes back; a cup; a new month and a new champion; no names in what the server keeps; a phone that has forgotten everything gets its career back; the careers are still there after the server restarts; race results unchanged.

**A fault found on the way, also in the version that is live: an empty picture for a moment on a slower phone.** A phone that struggles lowers its picture quality, up to five times. It did so just after drawing, and a change of size wipes the picture, so the phone showed only the background until the next one. In 56 screenshots of races on this slow machine 2 were empty; with the change made before drawing instead, none of 56. (`draw` in `src/client/view.js`.)

**Verify, 27 December 2026: all 25 checks have passed on this version, not all in one run.** 1 to 14 passed in one run and 15 to 19, 21 and 23 to 25 in the next. 20 waited for the last table where a phone now first shows what the cup was worth: its test goes on past that screen now. 22 failed for three reasons, none of them in the game: one line of the call is only a rider's name, and with the name Ann there is no Chinese in it; this machine once drew too few pictures; and the next point. After the tests were corrected, 1, 3, 4, 16 and 19 to 25 passed again. No game code changed after the build that 1 to 14 ran on, apart from a comment.

**The grey Start button of 26 December is explained: it was the test, not the game.** Twice a test had said that nobody could start although everybody was ready, and nobody could make it happen again. It came back in check 22, also with the version that is live, and this time the test said what the phone showed: the button was not grey. Helper phones draw only a few pictures a second, and that trick gave every turn to the game's own drawing, so a test that waits for its turn never got to look (6 of 6 times in a small experiment; 0 of 6 now). See `pictures` in `tests/browser/lib.mjs`.

**Not tested:** on real phones or a real television; how it feels over a month; whether the steps of the ladder suit how often this family races.

## Cameras that were cut off (26 December 2026)

The owner, on a television: "a screen was stuck in a prior camera angle for half a second while it was flickering". Found and filmed here, on the branch `camera-cuts`:
- **Happy Valley 1650 m, in 53% of 150 simulated races:** the closer picture came on less than a second before the camera at the bend took over (at worst 0.02 s). A blend lasts 0.42 s and holds a still of the picture before, so two blends ran into each other: ghosts, then a frozen close picture over the new camera. No other course had it.
- **Both Happy Valley courses, in every race:** the head-on camera had only 1.1 to 1.4 s before the one in the stands, so two blends followed at once.
- **Now** no picture comes on with less than 75 m (`ROOM`, about 4.5 s) before the next fixed camera, and at Happy Valley the camera at the bend stays on until the stands take over. Sha Tin keeps its head-on camera. Every camera has at least three seconds: `tests/unit/director.test.mjs`, which fails on the old rules.
- **Not the cause:** poor Wi-Fi. In 720 races replayed through the game's own prediction, with gaps of up to 1.2 s, no camera flipped back. Nor does a new camera load anything: the graphics programs, textures and shapes are the same before and after.

## The recorded caller: the game's side (25 December 2026)
Built on the branch `recorded-voice`. The clips were made on the owner's laptop (`docs/VOICE-FULL.md`) and are in the game since 26 December 2026.

**26 December 2026, the real clips:** 714 of 714, 5.6 MB (`src/client/tv/pack/caller-pack.zip`). 621 passed the laptop's own check, 93 are doubtful, most of them because a recogniser misheard 拋離 or 郁喇. The owner heard three races made from them: good enough to use, not yet top class. What sounded least like a person was the same name two or three times in one sentence.
- **No name twice in a sentence.** 「X！X！仲係 X！」 is now 「仲係 X！」, and 「最後五十米！X！X！」 is 「最後五十米！X 帶住頭！」. In Cantonese a sentence also avoids beginning with the name that ended the one before; just before the line he may say 「頂住呀！」 alone. In 480 simulated races, a name was heard twice in a row 1,326 times before and 188 times now, never within a sentence. All of it uses clips that were already recorded. The rule is in `Speaker` and in `acceptance/caller.test.mjs`.
- **He is slower than planned:** about 6 characters a second, where the plan said 7 to 8.5. Measured on 160 races with the real lengths: he talks 80% of the time, the calls at 200, 100 and 50 m are nearly always there, and the line is called within 0.1 s. The tests now use the real lengths (`seconds` in `voice/clips.json`).
- **Loudness:** 8 to 14 dB above the crowd and the hooves, measured. `LEVEL` stays 1.
- **A fault found:** in a browser that cannot play Ogg Opus (an old Safari) he would have said nothing at all. Now the browser's own voice goes on.
- **Checks, 26 December 2026: each of the 24 has passed with the real clips, not all in one run.** 19 (names and jackets), 21 (a group's own race) and 22 (the browser-voice caller) failed at first, and the live version's own code failed them too. Measured: a phone opens in 5 to 9 s alone and in up to 82 s beside two phones in a race, because everything here shares two processors. These tests now wait long enough, note short moments when they happen, and let helper phones draw less (`pictures` in `tests/browser/lib.mjs`). What they check is the same.
- **Not explained:** in two runs of 21, *Start race* stayed off for the whole wait (30 s, then 120 s) after both phones had tapped *I am ready*. It did not come back in two later runs, nor in 36 taps made at nearly the same moment. `readyAll` now prints what every phone sees if it happens again. **If a player reports a Start button that stays grey, look here first.**
- **Ids are for good.** `voice/list.mjs` used to number the clips by how often they are used, so a change of wording would have renumbered them. Now a recorded piece keeps its id.
| Part | State | Proof |
|---|---|---|
| Sentences from clips, joined to the millisecond | Done | `tests/unit/recorded.test.mjs`, with tones exactly as long as the clips. 48 whole races, cup finals too: nothing missing, the riders greeted before every one, talking 81% of the time, never silent for more than 3.0 s |
| Our own names, kept on one computer | Done | `tests/browser/recorded.mjs`: no request leaves the page, and the names are in neither the page nor its local storage |
| As before without the clips | Done | The same test, and `tests/browser/caller.mjs` |

**Verify.** 21 of 24 checks passed in one run. The other three passed after these changes, together with 3, 4, 16 and 24 again:
- 21 (a group's own race): the test read the page while it was reloading.
- 22 (caller): it counted 15 sentences where it wanted more than 15. The caller looks up once a picture, so the test now goes by how many pictures this machine draws.
- 23 (recorded caller): the sound stood still on this slow machine and the caller waited for it. **A change in the game:** a sentence that takes one and a half times as long as it should is given up, as with the browser's voice.

How the joins, the loudness beside the crowd and the names sound on the owner's own loudspeakers can only be judged by ear.

## A group's own race, from J Games Library (25 December 2026)
One private link for a group of friends. They choose a name once in the library, and a tap on the card goes straight into the group's race.
- **Only added to.** On a phone that has never opened a group's link, every screen, address and message was compared step by step with the version before (codes, QR code, links, *Ride alone*, big screen): no difference. A phone that has opened one gets three extra things: *Join our race* and *All games* on the front page, and on a computer *Show our race*.
- From the library you ride by default. Riding or watching, the jacket and the name can be changed in the waiting room, as before. The first visit still asks for a language.
- The QR code in the group's waiting room, *Copy link*, the big screen's QR code and the address bar hold a **guest link**, `#r.<the room's name>`. A friend who scans it is asked for a name and a jacket, then joins. The link does not contain the group's key and the key cannot be worked out from it. Nothing about the group or its library is stored or shown on a guest's phone.
  - Until later on 25 December 2026 all four held the key itself, and a guest's phone kept it and showed *All games*. A phone that scanned one of those still has the key.
  - A phone of the group that opens the guest link joins as the person it knows. A phone of another group is a guest here and keeps its own group.
  - The guest link stays the same for as long as the group keeps its key, so it also works for later races.
  - A guest who leaves, or who is told that the race is full, scans the code again.
- The same person on a second phone takes their horse along, and the first phone is told. Phones that came by the QR code have no number, so they are recognised only by the phone, as before.
- Whoever opens the race starts with their own last choices of course and mode.
- The room keeps nothing: when everyone has gone, the next person finds a fresh one.
- `backup-2026-12-25-before-library` is the version before this. `backup-2026-12-25-before-guest-link` has the family race, but still shares the key.
- The guest link: 22 of the 23 checks passed in one run. 22 (caller) counted 15 sentences in the first minute, one too few, on this slow machine, and passed when run again without a change, with 27 in the race. `tests/valley.py` from the library's repository passes too. The new `tests/browser/group.mjs` fails on the version before, as it should.
- Not tested: real phones, and a real television.

## Version 3: not tested
- **Nobody has heard the caller.** The tests replace the browser's voice with one that writes down each sentence and when it was said. Whether Microsoft Edge offers its Cantonese voices on the laptop that will be used, how they sound, how they say typed names, and how long they take to start can only be found out there.
- No real phone, television or home network. Frame rate with the new jackets, and heat and battery on a spectator's phone.
- Four people in one room of whom several watch: covered by unit tests, and by one spectator in the browser tests.

## Version 3.1 (24 December 2026)
| Part | State | Proof |
|---|---|---|
| The ambulance and the van follow the ground | Done | They were one stiff piece that never tilted. Each now stands on its own wheels. Looked at on the way down, in the dip, on the way up and on a bend: tilted by 6.2°, 0.9° and 6.2°, the same as the road |
| A call about twice as fast, with more in it | Done | `acceptance/caller.test.mjs`, raised to the new standard, on 384 races; section 5 of `docs/SPEC-3.md` |
| The greeting by name in the cup final | Done | Solved by the speed: the welcome takes 2.6 s instead of 4.7 s. In the same test, for every kind of race |
| The speed of the call, on the big screen | Done | `tests/browser/caller.mjs`. Not asked for: added because only the owner can hear which speed is right |

**Verify, 24 December 2026.** All 22 checks have passed on this version: 18 of them in one full run, and 7, 10, 15 and 19 after their tests were changed. No game code changed after the full run. In that run those four looked for something in a race, a replay or a page and came too late. The machine had been restarted and was slower than before: the version that was live, which had passed 7 and 15 the same morning, now failed them in the same places, and both versions drew 5.3 pictures a second. So:
- 7 (trouble) and 19 (names) use the longest race, 7 also closes phones that are done: eight idle pages left none of the drawing time to the ninth.
- 15 (feel) slows the race clock whenever it looks around.
- 10 (budget): the page itself keeps the dearest frame of each screen.

Not tested: how the faster voice sounds, and whether Edge's voices accept twice their ordinary speed on that computer. If a voice is slower than asked, the caller waits for it and says less.

## Version 3: the full verify on 24 December 2026
19 of 22 passed in one run. The other three:
- 6 (four phones) and 8 (controls): the tests read the page after the moment they had waited for. The list of runners is up for four seconds, and the first phone had gone on to the race before the slowest one had shown it; the whip's label follows one picture after the whip. Both now read at the right moment, with the same requirements, and so does 12 (cup). Run again after that.
- 21 (caller), first run: the greeting by name was skipped, because this machine was slow to start the race. Measured apart from the test: the big screen draws one or two pictures a second here, so the greeting's two-second slot holds two or three chances, and one slow picture can miss it. It was said in all five races measured. The check allows it to be missing only if the welcome really ended less than 3.6 s before the off.
- 21, second run without a change: the greeting was there, but with a voice that never reports its end there was one sentence in 14 s, not two. That race was started at five times its speed. Measured apart from the test, at both speeds and in five races, the caller went on after 7 to 10 s every time. The check now runs that race at its real speed, with the same requirement.

All 22 checks have passed on this version, 19 of them in one run and three after their tests were corrected. No game code changed in between. The version that was live before is the branch `backup-2026-12-24` (`c3c08be`).

## Version 3: choices made
- The horses are a stable of twelve, four for each style, with two new names: Dragon Boat 龍舟 and Firecracker 炮仗.
- Your own row in the waiting room leads to your jacket, and to *Ride or watch*. That keeps the buttons that matter in view.
- *Join a race* and a shared link lead to the screen with your name and jacket. A reload during a race does not: it goes straight back in.
- Typed Chinese names are shown in the device's own letters, because the display font has only the game's own words.
- The list of runners shows cup points for people only: with a jockey and a horse on one line there was no room for the computer's runners. The standings show everybody's.
- The result on the big screen shows the English name with the Chinese one under it.
- The main red became `#c9342a`, as in the approved mock-ups.
- The first sentence of a race may take three seconds to start instead of 1.5, because Edge may have to fetch the voice first.
- If the replay starts before there was a moment to ask who won, the caller asks it over the start of the replay.
- If the last rider leaves a cup, any spectators return to the waiting room.
- A spectator may change the pick until the off.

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
