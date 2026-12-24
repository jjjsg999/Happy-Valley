# The big screen

A computer, usually a laptop connected to a television, that only watches, so that people in the same room can follow the race. Phase 1 is described here. Phase 2, spoken commentary, is at the end: agreed in outline, not to be built until the owner says so.

## How it joins
- On a computer the front page has **Watch on this screen**. Phones are not offered it.
- **Show a code to scan** opens a room. The screen shows a QR code, the address and the four letters. The first phone to join is the host.
- Or type the code of a room that is already open. This works at any moment, also in mid-race.
- `?screen=CODE` in the address brings a reloaded computer back to its room.
- A screen takes no riding place. It sends nothing that can change a race: the room ignores everything from it except `away`, `leave` and `ping`. At most four screens watch one room.
- *Ride alone* runs only on the phone, so it cannot be watched. To be watched alone, create a race and start it with one rider.

## What it shows
| When | What |
|---|---|
| Waiting | QR code, code, course, who has joined and who is ready |
| Cup, between races | The next course, the programme, who has picked (never what), and the time left |
| Race, **TV view** | As Hong Kong race broadcasts film it: the starting gate, the jump, wide and close pictures from inside the track, the last bend, head-on, then one camera high in the stands. That camera stops with the line, the winning post and the arch in the middle while every horse runs past. Race time, section times, a map and the running order. No words over the last 70 m |
| Race, **Split screen** | Every rider's own view with place, Stamina and Heart. With one or three riders the spare space shows the TV view |
| Close finish | The slow-motion replay, then the photo, as on the phones |
| After | The result, then in a cup the standings, the podium and the final standings |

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

## Phase 2: spoken commentary (agreed in outline on 24 December 2026, not built)
1. **A good caller, with the browser's own voice.** It picks the story worth telling, speaks in short lines, speeds up near the line, does not repeat itself, and knows when to stay quiet. In a photo finish it does not give the winner away. Free, no sound files, and it can say any name. Best in Microsoft Edge, which has Cantonese voices.
2. **Then acted clips**, made in advance in a calm, a building and a shouting version, which the same caller joins together. These are sound files, loaded only by the big screen.

Keep what the caller decides to say apart from how it is spoken, so that the second step replaces only the voice. Keep the words of each language in a table of their own: Cantonese is written first and is not a translation of English. One language in a race, chosen on the computer.

Still open: whether English is built at the same time as Cantonese; the service that makes the clips, and its key, which must never be in this repository; how clips say a name that a player has typed.
