# next/: the proven parts of version 2

Frozen reference. Copy the first five files into `src/shared/` and build on the copies. `acceptance/rules2.test.mjs` checks that the game still behaves exactly like them.

| File | What it is |
|---|---|
| `race.js` | Race rules, the four courses, Normal and Expert |
| `cup.js` | The cup: courses, free picks, gates, points, standings, podium |
| `track.js` | The shape of each course in 3D, turning right: rail, height, slope, the stretch to draw, which way to steer |
| `coach.js` | What the horse says in Normal, and the report after the race |
| `photo.js` | When a finish needs a photo, the replay recorder, and where each nose stands in the photo |
| `scene.js` | Both racecourses, numbered horses, the replay camera and the photo, in Three.js. Copy it to `src/client/` |
| `look.html`, `look.js`, `look.mjs` | Show the scene with a real race in it and take pictures: `node next/look.mjs [folder] [names]` |
| `tune.mjs`, `tune-cup.mjs`, `tune-coach.mjs` | Play thousands of races or cups and print the balance |

## What changed from version 1, and why
| Fault | Measured in version 1 | Now |
|---|---|---|
| Heart did nothing: its extra speed drained Stamina | A full Heart gained 0.03 s and no places | 0.35 to 0.6 s: 2 to 3 places in Expert, about 1 in Normal |
| Inside gates won | Gate 1 won 44% of races, gate 5 won 1% | See the table below |
| Every race turned left | | Hong Kong turns right |

- **Heart** powers the kick by itself. A fuller Heart kicks harder, and what is left carries a tired horse home.
- **Gates.** The cause was not lost ground: AI horses drawn wide never found shelter. They now tuck in behind others. The first 8 seconds are cheap and bump-free, and wide gates get a few points of Stamina.
- **Hills.** Pushing uphill holds your speed, and easing downhill rests the horse.
- What a horse says is now a key (`early`, `go`, `tired`, `fast`, `bump`), so that the client chooses the words.

## Balance, from `node next/tune.mjs`
| Course | Winner's time | Wins by gate in Expert: inside / middle / outside | The same with Normal's gates | Wins per horse: Leader / Stalker / Closer | Suits |
|---|---|---|---|---|---|
| Happy Valley 1200 m | 74 s | **15** / 10 / 5% | 11 / 10 / 10% | **17** / 8 / 6% | Leader |
| Happy Valley 1650 m | 103 s | **12** / 10 / 7% | 10 / 10 / 10% | 11 / **13** / 6% | Stalker |
| Sha Tin 1600 m | 99 s | **13** / 10 / 7% | 10 / 10 / 10% | 8 / 9 / **13**% | Closer |
| Sha Tin 1000 m | 61 s | 10 / 10 / 10% | 10 / 10 / 10% | 9 / 11 / 10% | anyone |

**Normal and Expert.** `MODES` in `race.js` holds every difference. Normal has a few real rivals and a pack that people should beat, helps a tired horse that has fallen behind, and forgives bumps and early whips. Measured with a scripted beginner who steers little and badly, changes effort at random and whips at any time:

| | Normal | Expert |
|---|---|---|
| Beginner alone: average place | 2.2 to 3.7 | 8 to 10 |
| Beginner alone: in the first five | 98 to 100% | 0 to 18% |
| Beginner with three careful friends: in the first five | 98 to 100% | 0 to 3% |
| The same, but flat out from start to finish, alone | 71 to 100% | never |
| Four beginners: a person wins the race | 85 to 100% | 1 to 13% |
| Four careful people: a person wins the race | 100% | 80 to 86% |
| Careful person alone: wins | 27 to 73% | 23 to 61% |

Ideas tried and dropped: making speed cheaper for people, or giving every tired horse a faster minimum, made holding Press all the way the best plan. Letting that minimum replace Heart made Heart weak again. Slowing AI rivals who are clear of every person changed nothing.

**Cups**, from `node next/tune-cup.mjs`, four careful people:

| Points in a cup of 3 | Normal | Expert |
|---|---|---|
| Always Leader / always Stalker / always Closer | 33 / 34 / 34 | 29 / 31 / 28 |
| Reads the course, against the worst pick for each course | 37 against 32 | 31 against 26 |
| The final changes the leader | about 55% | about 56% |

So a beginner who likes one style can stay with it, and learning the courses still pays. An earlier cup, where each horse could run only once and tired horses were penalised, had one obvious best order and was dropped.

**The coach**, from `node next/tune-coach.mjs`: the same beginner, reacting 0.8 s late and missing one line in four. Average place without and with the horse's advice, in Normal:

| | Leader | Stalker | Closer |
|---|---|---|---|
| Happy Valley 1200 m | 2.4 → 1.4 | 3.3 → 3.0 | 3.3 → 2.9 |
| Happy Valley 1650 m | 3.2 → 1.5 | 3.5 → 2.7 | 3.7 → 2.9 |
| Sha Tin 1600 m | 2.8 → 1.5 | 3.7 → 3.3 | 3.6 → 2.8 |
| Sha Tin 1000 m | 2.2 → 1.5 | 3.4 → 2.6 | 3.5 → 2.5 |

The first coach made Stalkers and Closers finish worse: *drop back* and *move up* chased each other. Two things fixed it: judging by metres behind the leader as well as by place, and *steady*, which says when to stop.

**Photos.** With half a length as the limit, 80% of races between four good riders needed one. With a head, a rider who won by 0.06 s got none, and that felt like a fault. So it is half a length for the win and a head for 2nd and 3rd: about 25 to 37% of races for a good rider alone, 12% for a beginner alone, 27 to 63% for four people.

## Facts for the build
- **Prediction works with these rules.** Four simulated phones on `wrangler dev`, on an earlier hilly course, Normal, 60 to 90 ms one-way: same result on all four, own horse 99% within 0.26 m, rivals 0.39 m. At 150 to 210 ms: 0.74 m and 1.13 m. It needed three changes: add `kick` to `FIELDS` in `room.js`; send `ability`, the course and the mode with the roster; and on the phone call `makeRace` with `human: true` (no AI) and `person` set to whether the horse is a person's.
- `whip(R, h)` takes the race first. `TRACK` is gone: use `R.course`. The race that `Shared.frame` hands to the screen must also carry `course`, `mode` and `pace`, and its `order` must hold the same horse objects as `horses`: `coach.look` uses all of them.
- Keep every horse object the same shape. Mixed fields made the rules five times slower.
- **Feeding the recorder:** every snapshot on a shared race, about 15 states a second when riding alone. It stops by itself once four horses are home.
- **Scene.** `new World(renderer, course, { final, words })`. One World at a time: call `dispose()` before making the next. In the last measurement, 78 to 107 draw calls and up to 0.75 million triangles for most of a race; 151 calls and 1.12 million at the finish with the big screen drawn. Still to do there: names of the friends, the course strip, and the podium.
  - At true height, a hill is invisible from behind the horse, so `track.js` draws it 2.4 times steeper. The camera must stay nearly level: it takes only 35% of the height difference.
  - Where the course dips below flat ground, the ground needs a hole, or it covers the track. Trees, hedges and lamps beside a hill stand on `ground(s, x)`, not on the track's height.
  - Happy Valley 1650 m is more than a lap. Draw it only over `span(course)`: drawing it twice makes it flicker.
  - `poseAt` and `photo` move each horse back by `nose()`, because the rules time the middle of the horse.
  - The arch must stay beside the rail. An arch across the track was tried and the owner asked for it to go.
  - The crowd was the costliest thing on screen. People in the stands are 50 triangles each; only those at the rail are rounder.
