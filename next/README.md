# next/: the proven parts of version 2

Frozen reference. Copy these files into `src/shared/` and build on the copies. `acceptance/rules2.test.mjs` checks that the game still behaves exactly like them.

| File | What it is |
|---|---|
| `race.js` | Version 2 race rules and the four courses |
| `cup.js` | Cup rules: horses left, tiredness, gates, points, standings, podium |
| `track.js` | The shape of each course in 3D: rail, height, slope, and the stretch to draw |
| `tune.mjs`, `tune-cup.mjs` | Play thousands of races or cups and print the balance |

## What changed from version 1, and why
Version 1 was measured after the owner said Heart had little effect. Two faults were found.

| Fault | Measured in version 1 | Now |
|---|---|---|
| Heart did nothing: its extra speed drained Stamina | A full Heart gained 0.03 s and no places | 0.4 to 0.6 s and 2 to 5 places |
| Inside gates won | Gate 1 won 44% of races, gate 5 won 1% | Every gate wins 6 to 14% |

- **Heart** now powers the kick by itself. A fuller Heart kicks harder, and what is left carries a tired horse home.
- **Gates.** The cause was not lost ground: AI horses drawn wide never found shelter. They now tuck in behind others. The first 8 seconds are cheap and bump-free, and wide gates get a few points of Stamina.
- **Ability.** AI horses range from strong to weak. With ten equal horses, a casual rider always finished last. `RANGE` in `race.js` is the one number to change if the game is too hard or too easy.
- **Hills.** Pushing uphill holds your speed, and easing downhill rests the horse. The reverse costs a careful rider six places or more.

## The balance, from `node next/tune.mjs 200`
Wins per horse in all-AI races; 10% is even.

| Course | Winner's time | Leader | Stalker | Closer | Suits |
|---|---|---|---|---|---|
| Classic 1000 m | 61 s | 9% | 9% | 12% | nobody |
| Dash 800 m | 49 s | **14%** | 7% | 10% | Leader |
| Hill 1200 m | 74 s | 7% | **14%** | 8% | Stalker |
| Long 1800 m | 112 s | 7% | 7% | **16%** | Closer |

A careful scripted rider averages 1.5th to 3.6th, a careless one 3.5th to 8th. Flat out all the way never wins.

Cups, from `node next/tune-cup.mjs 200`, four careful scripted riders:
- Matching horses to courses won 44% of cups. The opposite order won 16%.
- When three riders chose the obvious order, the one who went against them scored as well as they did.
- The double-points final changed the leader in 52 to 68% of three-race cups. All four riders could still win going into it.

## Facts for the build
- **Prediction works with these rules.** Four simulated phones on `wrangler dev`, hill course, 60 to 90 ms one-way: same result on all four, own horse 99% within 0.25 m, rivals 0.39 m. At 150 to 210 ms: 0.68 m and 1.20 m. It needed three changes: add `kick` to `FIELDS` in `room.js`; send `ability`, `tired` and the course with the roster; and on the phone call `makeRace` with `human: true` (no AI) and `person` set to whether the horse is a person's.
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
