# Roadmap

The owner's working copy is a spreadsheet. This page is the summary kept with the code. *Done* means live and passing automated checks; what only real phones can prove is in `docs/PLAYTEST.md`.

## Done: version 1, live
Races for 1 to 4 phones in real time, joining by code, link or QR code, Ride alone, three riding styles, AI horses, touch controls, dropped phones return to their horse, English and Traditional Chinese, automatic publishing.

## Done: version 2 (`docs/SPEC-2.md`)
Passing automated checks. Not yet tried on a real phone.

| Area | What |
|---|---|
| Racing | Heart that matters and can be seen |
| Courses | Happy Valley 1200 m and 1650 m, Sha Tin 1600 m and 1000 m straight, all turning right |
| Look | Both courses by day and at night, each with its own skyline, grandstand and infield, arch beside the right-hand rail, our own crest, cup final arch |
| Photo finish | Slow-motion replay after a close race, then the striped photo for 1st, 2nd or 3rd; numbers on the saddlecloths |
| Difficulty | Normal and Expert, with gates evened out in Normal and true to life in Expert |
| Learning | Coaching from the horse, and a short report |
| Cup | Three or five races, any horse every time, fixed or random order, gate choice, steady AI rivals, table, podium |
| Feel | Sounds with a switch, a clear message when a phone cannot show 3D |
| Big screen | A computer joins a room only to watch, for a television in the living room: TV view or split screen (`docs/BIG-SCREEN.md`) |

## Next build: version 3 (planned 24 December 2026, `docs/SPEC-3.md`)
Balance and difficulty stay as they are until people have played this version together.

| What | Decided |
|---|---|
| Names kept apart | Every runner has a jockey and a horse, each with a name of its own. The player's name comes first and the horse's name is secondary, so that screens stay easy to read. Mock-ups approved |
| Jackets | You choose the colours and the pattern with your name, and wear them in every race. Two players may choose the same |
| Ride or watch | Everyone who joins chooses; riding is the default. A spectator picks a runner before each race and earns its points. Four people in a room at most, for now; the big screen is not one of them. Kept simple: this will not be used in a big way |
| Race caller on the big screen | Cantonese and English, with the browser's own voice. The judgement and the words are written and tested in `next/caller.js` and `next/calls.js` |

## After that, in this order
| Step | What | Decided |
|---|---|---|
| 1 | Acted voice clips for the caller | Made with an AI voice service, whose key must never be in this repository. The owner will be guided through the key when this starts. Open: how a clip says a name that a player typed |
| 2 | Jockey career | Saved on each phone: name, colours, trophy shelf, favourite kind of horse, career statistics, and a description of how the person rides. Design it in depth first |
| 3 | Weather | **Do more research and design before building it.** The owner wants more realism and depth. The weather ideas under *Later* are a good start, not the finished design |

## Later: interesting, kept out to keep the design simple
| Idea | Notes |
|---|---|
| Wet grass | Pushing costs more and everyone is a little slower, so Closers gain. First trial: at Happy Valley a Leader's chance of winning fell from about 17% to 13% and a Closer's rose from 6% to 11%; at Sha Tin a Closer's rose from 13% to 18%. In the trial everyone was 2.5% slower, and shelter was worth a little more |
| Drying ground | The rain stops during a cup and the edge returns to Leaders race by race |
| Horses that love rain | An umbrella marks two or three runners, and one of your own three styles in each cup. Shown, never hidden |
| Fast lane after rain | A strip of lighter grass is quicker. The horse points it out in Normal; in Expert you have to spot it |
| Weather forecast | Shown before the pick. Certain in Normal, a chance in Expert |
| Sha Tin dirt track | Sheltering behind costs you because of flying dirt. Leaders were far too strong in the first trial (24 to 33% of wins each) |
| Wet dirt | Leaders gain a lot. Needs the dirt track first |
| Music, two new styles (runaway, late starter), riders' names on their breeches | Ideas |
