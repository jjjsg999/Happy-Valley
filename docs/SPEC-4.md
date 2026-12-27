# Version 4: the jockey career

**State: approved by the owner on 27 December 2026 and published on 28 December 2026.** The version before it: branch `backup-2026-12-28-before-career`. The approved drawings: `docs/reference/career-phones.jpg` and `docs/reference/career-tv.jpg` (names in them are made up).

## Agreed with the owner, 27 December 2026
1. **The family season leads.** The personal ladder and the trophies come second.
2. **Looks only.** Nothing in a career makes a horse faster or changes a race. Moving up opens new jacket patterns.
3. **A season is a calendar month.** The rider with the most points is Champion Jockey for the next month, and is shown on the big screen before each race.
4. **Saved on each phone, with a safe copy for the family.** Safari may erase what a site has saved after seven days of use without a visit. So a group's own people (`#g.<key>`) also have a copy in the game's own Durable Object, under their number in the group and never under a name. A guest's career stays on the guest's phone.
5. **Races against the computer alone do not count.** Not for the month's table and not for the rank: a race counts when at least two people have a horse at the start. So also no trophies and no figures.
6. **Level on points at the end of a month: more wins is champion.** If the wins are level too, more second places, then third places, and so on.
7. **The caller greets the champion later,** not in this version. It needs new clips from the owner's laptop.

## What counts
| Race | Rank, figures, trophies | Month's table |
|---|---|---|
| Alone against the computer | no | no |
| Two or more people, fewer than two of them from the group | yes | no |
| Two or more of the group's own people | yes | yes, for the group's people |

- People are counted at the off. Someone whose phone drops later still took part. Spectators are not riders.
- After a race alone, the screen looks as it does today, with no career card. The career page says what to do: ride with someone to earn points.
- A month begins and ends at midnight, Hong Kong time.
- A month in which nobody in the group raced together has no champion, and nobody wears the gold cloth in the next one.


## The ladder
Points are the cup's (12, 9, 7, 5, 4, 3, 2, 1, 0, 0), also for a single race. Named after the weight allowance of Hong Kong's apprentices.

| Rank | Points | Opens |
|---|---|---|
| Apprentice −10 · 見習騎師 −10 | 0 | the six patterns of today |
| Apprentice −7 · 見習騎師 −7 | 60 | Diamonds |
| Apprentice −5 · 見習騎師 −5 | 160 | Quarters |
| Senior jockey · 正式騎師 | 300 | Stars |
| Star jockey · 星級騎師 | 700 | the gold jacket |

Why points and not wins: with four people in Normal everybody earns about 8 points a race (240 simulated races). So the steps come after about 8, 20, 38 and 88 races together. Expert is harder to score in; look at real results before changing anything for it.

## The career page
In this order: who you are, the rank and what is next, three figures (races, wins, in the first three), the month's table, twelve trophies, how you ride (one friendly line, races by type of horse, something to try next), and your record against each member of the family.

Trophies: Champion Jockey, a cup won, first win, won by a nose, came from behind, a win on each of the four courses, a win with each of the three types of horse, a win in Expert, a cup of five.

## Found while drawing
- **The champion's mark is a gold number cloth on the horse.** A gold cap was tried first, but yellow is already one of the cap colours that anyone can choose. The cloth shows in the race, on the big screen and in the photo, and leaves the rider's own jacket and cap alone. It is a colour in the horse's one material: no new mesh.
- After a race the card shows what changed (points, a new trophy, the place in the table) and never holds up the next race.

## What changed from the drawings, and why
- **"From last to first" became "Came from behind"** (後來居上 stays). In 1,000 simulated races with four people in Normal nobody ever won from last at the orange sign, so the trophy could not have been won. It now asks for a win from 15 m or more behind the leader at the sign, which in another 640 simulated races somebody did in about one of eight. "Won by a nose" is as rare as it sounds: about one race of fifty, whoever wins it.
- **"How you ride" goes by where somebody is at the orange sign**, not by how many they pass after it: passing two horses in most races hardly ever happens in Normal. More than half their races first or second: from the front. More than half 8 m or more behind: with patience. Otherwise: close to the pace. Shown after three races.
- **After a cup there is one screen for the whole cup,** after the podium. Between its races there is one line on the result, so that nothing holds up the next race. The cup's final counts double in the cup and once in the career.
- **When last month's champion rides and a big screen is on, the countdown is 4 seconds longer,** for the introduction. Without a big screen nothing changes.
- A trophy can be tapped to see how to win it.

## In the code
- `src/shared/career.js`: every rule above. `Book` is a group's careers and tables, `factsOf` what one race was for each rider. Nothing in it changes a race: `acceptance/results.test.mjs` still passes unchanged.
- `src/shared/room.js`, under *careers*: who was riding at the off, where each was at the sprint sign, and telling the phones (`career`) and big screens (`season`). A phone that was away is told when it is back.
- `src/worker/index.js`: the book is kept in the Durable Object's own storage under the key `book`, one small write after each race that counts. No change to `wrangler.jsonc`. `/career/<room>/<number>` gives one person's career; a phone leaves its own part there, and the longer copy stands. If the stored book cannot be read it is neither shown nor written over.
- `src/client/career.js`: the copy on the phone, what is news since it was last looked at, and the three screens. `trophies.js` has the drawings. `src/client/tv/tv.js`: `intro` and `month`.
- **Names are never on the server.** Each phone and big screen remembers, in its own storage, the names it has met by number. Somebody it has not met yet is "Rider 3".
- The number a phone gives is taken on trust, as it has been since groups were added. A guest's phone is given no numbers and sends none.
- `tests/unit/career.test.mjs`, `tests/browser/career.mjs` (check 24).

## Not planned
How a career moves to a new phone for a guest. Two people on one phone each have a career of their own, if they come by their own links.
