# next/: the proven parts of version 2

Frozen reference. Copy these files into `src/shared/` and build on the copies. `acceptance/rules2.test.mjs` checks that the game still behaves exactly like them.

| File | What it is |
|---|---|
| `race.js` | Version 2 race rules, the four courses, and Normal and Expert |
| `cup.js` | Cup rules: horses left, tiredness, gates, points, standings, podium |
| `track.js` | The shape of each course in 3D: rail, height, slope, and the stretch to draw |
| `tune.mjs`, `tune-cup.mjs` | Play thousands of races or cups and print the balance |

## What changed from version 1, and why
Version 1 was measured after the owner said Heart had little effect. Two faults were found.

| Fault | Measured in version 1 | Now |
|---|---|---|
| Heart did nothing: its extra speed drained Stamina | A full Heart gained 0.03 s and no places | 0.3 to 0.6 s: 2 to 5 places in Expert, 1 to 2 in Normal, where the field is more spread out |
| Inside gates won | Gate 1 won 44% of races, gate 5 won 1% | Every gate wins 8 to 13% |

- **Heart** now powers the kick by itself. A fuller Heart kicks harder, and what is left carries a tired horse home.
- **Gates.** The cause was not lost ground: AI horses drawn wide never found shelter. They now tuck in behind others. The first 8 seconds are cheap and bump-free, and wide gates get a few points of Stamina.
- **Normal and Expert.** See below. Expert is a hard, even race. Normal is the default.
- **Hills.** Pushing uphill holds your speed, and easing downhill rests the horse. The reverse costs a careful rider six places or more.

## Normal and Expert
The owner's aim for Normal: a badly ridden horse still finishes 4th or 5th or better most of the time, and people, not AI horses, decide the race.

`MODES` in `race.js` holds every difference:
- **AI horses.** Expert has nine evenly matched horses. Normal has a few real rivals and a pack that people should beat. The more people ride, the fewer and weaker the rivals.
- **Mistakes.** In Normal, a tired horse that has fallen behind gets some help home, bumps cost less, and an early whip is only wasted. A tired horse in front gets no help.

Measured with a scripted beginner who steers little and badly, changes effort at random and whips at any time:

| | Normal | Expert |
|---|---|---|
| Beginner alone: average place | 1.7 to 3.8 | 7.0 to 10 |
| Beginner alone: in the first five | 98 to 100% | 0 to 29% |
| Beginner with three careful friends: in the first five | 97 to 100% | 0 to 3% |
| The same, but flat out from start to finish | 76 to 100% | almost never |
| Four beginners: a person wins the race | 77 to 100% | 0 to 17% |
| Four careful people: a person wins the race | 100% | 80 to 85% |
| Careful person alone: wins | 23 to 82% | 19 to 73% |

The weakest case is riding flat out for the whole Long Run, alone: in the first five 53 to 78% of the time. For comparison, the same beginner averages 8th to 9th in version 1, and starting in gate 10 instead of gate 1 costs almost three places there.

Three ideas were tried and dropped. Making speed cheaper for people, or giving every tired horse a faster minimum, made holding Press all the way the best plan. Letting that minimum replace Heart instead of adding to it made Heart weak again. Slowing AI rivals who are clear of every person changed nothing.

## The balance, from `node next/tune.mjs`
Wins per horse in all-AI Expert races; 10% is even.

| Course | Winner's time | Leader | Stalker | Closer | Suits |
|---|---|---|---|---|---|
| Classic 1000 m | 61 s | 10% | 9% | 11% | nobody |
| Dash 800 m | 49 s | **14%** | 8% | 9% | Leader |
| Hill 1200 m | 74 s | 8% | **14%** | 6% | Stalker |
| Long 1800 m | 112 s | 9% | 8% | **14%** | Closer |

**Gates, for a person.** Inside, middle and outside gates differ by a third of a place or less, averaged over the courses, except a careful Closer in Expert (2.7, 2.3, 3.0). Leaders do slightly better inside.

**Cups**, from `node next/tune-cup.mjs`, four careful people unless stated:

| | Normal | Expert |
|---|---|---|
| Matching horses to courses wins the cup | 60% | 45% |
| The opposite order wins the cup | 6% | 16% |
| The double-points final changes the leader | 45 to 60% | 47 to 65% |
| Points for one beginner among three careful friends | 21 against about 37 | 1 against about 30 |

## Facts for the build
- **Prediction works with these rules.** Four simulated phones on `wrangler dev`, hill course, Normal, 60 to 90 ms one-way: same result on all four, own horse 99% within 0.26 m, rivals 0.39 m. At 150 to 210 ms: 0.74 m and 1.13 m. It needed three changes: add `kick` to `FIELDS` in `room.js`; send `ability`, `tired`, the course and the mode with the roster; and on the phone call `makeRace` with `human: true` (no AI) and `person` set to whether the horse is a person's.
- `whip(R, h)` now takes the race first. `TRACK` is gone: use `R.course`.
- Keep every horse object the same shape. Mixed fields made the rules five times slower.
- **Scene.** `rail` in `track.js` matches version 1's exactly on the Classic course. In a trial copy, `at()` and `rail()` in `scene.js` were pointed at `track.js` and all scenery followed: 58 to 132 draw calls, 1.17 million triangles. Lessons from that trial (see `docs/reference/courses-spike.jpg`):
  - At true height, a hill is invisible from behind the horse. `track.js` therefore draws it 2.4 times steeper.
  - The camera must stay nearly level. Take only 35% of the height difference between the horse and the camera's position and target. Then the ground rises ahead and the crest hides what is beyond it.
  - Pitch the horse by `-slope`, with rotation order `YXZ`.
  - The hill needs sloping sides from the edge of the course to flat ground. A cosine fall over 55 m looked right.
  - Trees and hedges beyond the edge must stand on that slope. In the trial they floated.
  - Draw the long course only over `span(course)`: it is a 1600 m lap, and drawing it twice makes it flicker.
  - Grandstands, distance poles and flowers were placed with fixed numbers for 1000 m. Place them from `course.len`.
