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

## Done: version 3 (`docs/SPEC-3.md`)
Passing automated checks. Not yet tried on real phones or a real television. Balance and difficulty were left as they were, until people have played this version together.

| Area | What |
|---|---|
| Names | Every runner has a jockey and a horse, each with a name of its own. The player's name comes first on every screen |
| Jackets | Eight colours, a cap and pattern colour, six patterns, kept on the phone and worn in every race |
| Ride or watch | A spectator picks a runner before each race, follows the running order on the phone and earns the runner's points |
| Race caller | On the big screen, in Cantonese with a voice recorded for this game, or in English with the browser's own voice |
| Photo finish | For any win by 0.12 s or less, one photo at most |

**Version 3.1** (24 December 2026): the ambulance follows the ground, and the call is about twice as fast with more in it. See section 5 of `docs/SPEC-3.md`.

## Next, in this order
| Step | What | Decided |
|---|---|---|
| 1 | A recorded voice for the caller | Made on the owner's laptop with VoxCPM2 (open, free, no key), from a written description and never from a real person's voice. **First a trial:** `docs/VOICE-TRIAL.md`, ten lines in three voices. The owner chose the voice of A's clip 10, the classic television caller (25 December 2026); the other clips of A sounded like somebody else. In round two (`docs/VOICE-TRIAL-2.md`) all lines were made in that voice, and the owner accepted them, names joined to a sentence too. The full set, 714 clips (`docs/VOICE-FULL.md`), was recorded and put into the game on 26 December 2026. **Later, if wanted:** record the pieces again that sound least natural. The owner finds it good enough to use, not yet top class |
| 2 | Jockey career | Saved on each phone: name, colours, trophy shelf, favourite kind of horse, career statistics, and a description of how the person rides. Being designed with the owner: `docs/SPEC-4.md`. Do not build it yet |
| 3 | Weather | **Do more research and design before building it.** The owner wants more realism and depth. The weather ideas under *Later* are a good start, not the finished design |

## Later: interesting, kept out to keep the design simple
| Idea | Notes |
|---|---|
| Wet grass | Pushing costs more and everyone is a little slower, so Closers gain. First trial: at Happy Valley a Leader's chance of winning fell from about 17% to 13% and a Closer's rose from 6% to 11%; at Sha Tin a Closer's rose from 13% to 18%. In the trial everyone was 2.5% slower, and shelter was worth a little more |
| Drying ground | The rain stops during a cup and the edge returns to Leaders race by race |
| Horses that love rain | An umbrella marks two or three runners, and one of your own three styles in each cup. Shown, never hidden |
| Fast lane after rain | A strip of lighter grass is quicker. The horse points it out in Normal; in Expert you have to spot it |
| The caller greets the champion | The recorded Cantonese voice names last month's Champion Jockey before a race. After the jockey career; needs a few new clips from the owner's laptop |
| Weather forecast | Shown before the pick. Certain in Normal, a chance in Expert |
| Sha Tin dirt track | Sheltering behind costs you because of flying dirt. Leaders were far too strong in the first trial (24 to 33% of wins each) |
| Wet dirt | Leaders gain a lot. Needs the dirt track first |
| Music, two new styles (runaway, late starter), riders' names on their breeches | Ideas |
