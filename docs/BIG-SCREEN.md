# The big screen

A computer, usually a laptop connected to a television, that only watches, so that people in the same room can follow the race. Phase 1 is described here. Phase 2, spoken commentary, is at the end.

## How it joins
- On a computer the front page has **Watch on this screen**. Phones are not offered it.
- **Show a code to scan** opens a room. The screen shows a QR code, the address and the four letters. The first phone to join is the host.
- Or type the code of a room that is already open. This works at any moment, also in mid-race.
- `?screen=CODE` in the address brings a reloaded computer back to its room.
- A group's own race has no code. On a computer, the Happy Valley card in the group's J Games Library has a **Big screen** button (`#g.<key>.tv`). The address then changes to `#r.<the room's name>.tv`, without the key, because a television may show the address bar to the whole room. A computer that has used it once also has **Show our race** in the menu above.
- A screen takes no riding place. It sends nothing that can change a race: the room ignores everything from it except `away`, `leave` and `ping`. At most four screens watch one room.
- *Ride alone* runs only on the phone, so it cannot be watched. To be watched alone, create a race and start it with one rider.

## What it shows
| When | What |
|---|---|
| Waiting | QR code, code, course, who has joined and who is ready |
| Cup, between races | The next course, the programme, who has picked (never what), and the time left |
| Race, **TV view** | As Hong Kong race broadcasts film it: the starting gate, the jump, wide and close pictures from inside the track, the last bend, head-on (only where the straight is long enough: Sha Tin), then one camera high in the stands. Every camera stays on for at least three seconds. That camera stops with the line, the winning post and the arch in the middle while every horse runs past. Race time, section times, a map and the running order. No words over the last 70 m |
| Race, **Split screen** | Every rider's own view with place, Stamina and Heart. With one or three riders the spare space shows the TV view |
| Before a race, if last month's champion rides in it | **The champion**: their horse in its gold number cloth, with their points and wins of that month, for four seconds. Only for a group's own race (`docs/SPEC-4.md`) |
| Close finish | The slow-motion replay, then the photo, as on the phones |
| After | The result, then in a cup the standings, the podium and the final standings. In a group's own race, after each of these, **the family's table for the month** |

All words on the screen are in English and Chinese together. The white line across the turf is drawn here, as on television; on the phones it is still only in the photo.

## Controls, on the computer only
Move the mouse for the buttons. **V** changes the view, **F** full screen, **M** sound.

## Sound
While a screen is on, the race's sound comes only from it: phones go quiet and hide their sound button. They make their own sound again when the screen leaves or is hidden behind another window. A browser allows sound only after a click or a key, so a reloaded screen asks for one.

## In the code
- `src/shared/room.js`: `screens`, beside `members`. `src/shared/protocol.js`: the `watch` message.
- `src/client/tv/watch.js` decides what to show and when. `tv.js` draws it. `director.js` chooses and moves the cameras. `gate.js` is the starting gate and the vehicles that follow. It is a file of its own that phones never download.
- The screen shows each horse where the server last had it, moved on by the moment since (`Watched` in `sessions.js`). Phones look slightly ahead instead, so that their own horse answers at once.
- A computer that struggles gets a coarser picture first, then a thinner crowd and shadows every other time. The budgets for phones do not apply here.
- After 30 minutes with nobody riding, the screen closes its line, because an open one uses up the free allowance. Any key opens it again.
- `mock/bigscreen/` plays a race by itself, without a room, for looking at cameras.
- Tests: `tests/unit/screen.test.mjs`, `tests/browser/screen.mjs`.

## Phase 2: spoken commentary
1. **A good caller, with the browser's own voice:** built in version 3, in both languages. See section 5 of `docs/SPEC-3.md`. `src/shared/caller.js` decides what to say and when, `src/client/tv/calls.js` has the words, `voice.js` speaks them, and `commentator.js` keeps them in time with the pictures. **C** changes the caller: Cantonese, English, off.
   - **The recorded voice** (Cantonese only). If there is a zip file in `src/client/tv/pack/`, the big screen loads it in the waiting room and `recorded.js` says each sentence by joining clips: the names, and the pieces between them (`pieces.js`). The caller's judgement and words are the same. English, a browser that has not finished loading, and a build without the file use the browser's voice, and never both in one race. A sentence with a missing clip is said in another wording, or not at all.
   - **To put a new pack in:** `node voice/check.mjs caller-pack.zip`, copy it to `src/client/tv/pack/caller-pack.zip`, run checks 22 to 24.
   - **Our names.** The owner's own people are recorded in a second file, which never comes to this repository. On the big screen, *Our names* in the waiting room takes it. It stays in that browser (IndexedDB), is sent nowhere, and *Forget our names* removes it. Everybody else is called by a name from the common list, or by their horse's name.
   - **S** plays the clips at 0.85, 1 or 1.2 times their speed, at the same pitch.
2. **Then acted clips**, made in advance in a calm, a building and a shouting version, which the same caller joins together. These are sound files, loaded only by the big screen. A later build: they need a voice service and its key, which must never be in this repository.

Still open for the clips: how they say a name that a player has typed.
