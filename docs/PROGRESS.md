# Progress

| Milestone | State | Proof |
|---|---|---|
| Prototype | Playtested on phones by the owner and friends, one player | Arcade look preferred by all; rules accepted for version 1 |
| Shared-race spike | Works | Four simulated phones, same result, see `spike/README.md` |
| M1 project and Ride alone | Done | Rules test on `src/shared/race.js` (an exact copy of the prototype's); portrait and landscape screenshots compared with `docs/reference/` |
| M2 room and messages | Done | 16 unit tests for the lobby and "When things go wrong" rules |
| M3 shared race | Done | `tests/browser/four.mjs`: four phones, same finishing order, race again with the same code. `tests/network.mjs`: within limits |
| M4 trouble | Done | `tests/browser/trouble.mjs`: one test each for drop and return, reload, app switch, host change, late arrival, fifth person, unreachable server, bad input, leaving |
| M5 finish | Done | `npm run verify` passes all 10 checks (`VERIFY: ALL PASSED`); home, lobby, countdown, race (portrait and landscape) and result with four phones in one room compared with `docs/reference/`; screen sizes 320x568, 430x932, 667x375 and 932x430 reviewed; `docs/PLAYTEST.md` |
| Traditional Chinese | Done | `tests/browser/language.mjs`: first visit, home switch, Chinese and English phones in one race. Unit tests catch missing or untranslated text and missing letters |
| Version 2 rules, with Normal and Expert | Proven, not in the game yet | `RULES=../next node --test acceptance/rules2.test.mjs` passes; balance and network figures in `next/README.md` |
| Version 2 N1 rules, room, prediction | Done | `acceptance/rules2.test.mjs` on `src/shared/`; network on Classic and Hill within limits; unit test that a dropped person keeps horse and bonus |
| Version 2 N2 four courses in 3D, maps, lobby choices | Done | Screenshots of each course at start, bend and straight, and the hill up and down, looked at beside `docs/reference/` |
| Version 2 N3 Heart, sound, no-3D message | Done | `tests/browser/feel.mjs`: full, burning and empty Heart; each sound rendered offline, neither silent nor clipped. `trouble.mjs`: no 3D and lost 3D, in both languages |
| Version 2 N4 photo finish | Done | `feel.mjs`: forced close finish on two phones, same order as the result, a tap skips it |
| Version 2 N5 cup in the room and in *Ride alone* | Done | `tests/unit/cup.test.mjs`, including that a pick reaches no other phone before the reveal |
| Version 2 N6 cup screens | Done | `tests/browser/cup.mjs`: four phones, a whole cup of three at real speed |
| Version 2 N7 podium, cup of five with tired horses | Done | `tests/browser/alone.mjs` (offline); podium screenshots with people and AI riders in portrait and landscape |
| Version 2 N8 trouble in a cup, screen sizes, checklist | Done | `tests/browser/cup-trouble.mjs`; screens reviewed at 320x568, 390x844, 844x390 and 932x430; `docs/PLAYTEST.md` |

`npm run verify` runs every check. `node scripts/shots-sizes.mjs` retakes the screen-size screenshots into `test-results/shots/`.

Measured in the last version 2 run (`VERIFY: ALL PASSED`, 15 checks): own horse 99% within 0.26 m and rivals within 0.41 m at 60 to 90 ms one-way delay; own horse within 0.73 m at 150 to 210 ms; about 10.7 KB/s to each phone; at most 121 draw calls and 0.86 million triangles on any home straight (the hill), 64 and 0.71 million on the podium.

## Read this first: this branch is not merged
- This branch builds the Version 2 plan as it stood when the work started. All 15 checks of **that** plan pass here.
- While it was being built, commit `f34180d` put a newer Version 2 plan on `main` (new spec, rules, acceptance tests, checksums and reference pictures).
- So it was **not** merged or published: it does not meet the newer plan. The newer acceptance test cannot even load here, as `src/shared/coach.js` does not exist.
- Left to do, for the newer plan (`docs/SPEC-2.md` and `docs/PLAN-2.md` on `main`). Start from this branch and merge `main` into it first; only `docs/PROGRESS.md` conflicts. None of the items below is done. Where this branch has the older form of something, it is named.

| Milestone | Left to do | This branch has |
|---|---|---|
| N1 | Copy the new `race.js`, `cup.js`, `track.js`, `coach.js`, `photo.js`; room, messages and prediction carry course, mode, ability, person, `kick`; network test on Happy Valley 1200 m and 1650 m; pass the new `acceptance/rules2.test.mjs` | The older rules and four made-up courses; no `coach.js` |
| N2 | Happy Valley (night, apartment towers, dip) and Sha Tin (day) from `next/scene.js`; every bend turns right, with `STEER` for keys and buttons; mirrored radar and name tags; finish arch, winning post, sprint post, big screen, crest, course strip and maps; OpenStreetMap credit; test that right moves right | Left-hand courses and their maps |
| N3 | New Heart states (`h.near`) and banner words; recheck the sounds and no-3D message against the new scene | Heart bar, banner, sounds, sound switch, no-3D message |
| N4 | `contested()` for 1st, 2nd and 3rd; *Photo!* in the places; `Recorder` replay; striped photo with the white line; tap twice to skip; test for each place | A simpler photo finish for first place or a pair of people |
| N5 | All coaching: pre-race job, lines in the race, report after it, fading, Normal only; remove the lines the spec rules out; test of player text | A one-line tip in Normal |
| N6 | Free pick every race (no tiredness); fixed or random order; new course list; table waits 35 s after the result; six to nine lasting AI riders as the new `cup.js` sets them | Cup screens and room with one run per style and tired horses |
| N7 | *CUP FINAL* arch; podium by the new finish line; cup of five; random order | Podium and cup of five |
| N8 | Trouble tests and size review for every new screen; budget counted with shadow and big-screen passes; `docs/PLAYTEST.md` and `docs/ROADMAP.md`; the 15 checks as now worded; merge to `main` | The same for the older plan |

## Faults found in screenshots and fixed
- The *Join* code row showed before *Join a race* was tapped.
- Friends' name tags were deleted on the countdown screen.
- A stray "false" printed in the lobby, and riders who came by link could not give a name.
- *Start* was below the fold in the lobby of a phone on its side.
- Two button labels wrapped at 320 px.
- Name tags hid each other or sat under the speech bubble.

## Version 2: not tested
- **No real phone at all.** Nothing about how it sounds or feels, whether Heart is strong enough, whether Normal is enjoyable, whether Expert is fair or the cup is fun. See `docs/PLAYTEST.md`.
- Sounds were rendered offline and checked for level only. Nobody has heard them.
- Frame rate on the hill, the long course and the podium, heat and battery.
- Cups over a real network, and a real old page on a real phone (the test builds version 1 and runs it in Chromium).
- Version 2 is not tested against the live Cloudflare site.

## Version 2: choices made
- The opening screen lasts 12 s before the 30 s pick starts. The table moves on after about 20 s, and the result goes to the table by itself.
- *Another cup* or *Back to lobby* from any one rider moves everyone.
- A rider who leaves a cup keeps their points; their horse is picked for them and ridden by the AI.
- A host who drops briefly stays host.
- A photo finish between two people further back freezes when the one ahead of that pair touches the line, and names the margin between them.
- *Ride alone* runs the same room code on the phone itself, so it works offline.
- The pick and table screens have a *Home* button, so a cup can be left.
- A version 1 page left open is shown a lobby whose rider names say to reload, the only thing it can display.
- A test-only server variable, `HV_TEST`, lets tests run races faster and force a close finish. The published Worker does not set it.
- The podium's triangle budget is measured through the `?test=1` hook.

## Not tested
- **No real phone, no iPhone Safari, no Android Chrome.** All browser tests used headless desktop Chromium with phone-sized windows and emulated touch.
- Frame rate, heat, battery, touch feel, Safari's address bar, the notch and home bar, screen wake lock and really locking a phone. The automatic quality reduction has not been checked on a slow phone.
- No real network. Delay was simulated in Node; packet loss and Wi-Fi to mobile hand-over were not.
- Published on Cloudflare since 23 December 2026, but no automated test runs against the live site. Free-plan usage is not measured.
- Scanning the QR code with a camera, and the *Copy link* button against a real clipboard.
- At 150 to 210 ms, rivals were about 1.2 m out at the 99th percentile. The plan sets no limit for that.

## Choices made while building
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
