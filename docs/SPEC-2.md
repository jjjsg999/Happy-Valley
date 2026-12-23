# Version 2: feel, courses and the cup

Adds to `docs/SPEC.md`. Where the two differ, this file wins. Everything not mentioned stays as it is, including the Arcade look, the controls, 1 to 4 phones, both languages, and what happens when a phone drops.

## Decided by the owner
| Decision | |
|---|---|
| Heart must matter | "The effect of the heart didn't seem very pronounced" |
| Sound: hooves, crowd, starting gate, whip | No music |
| Photo finish with a slow-motion replay | |
| Three courses that suit different styles, with hills that change when to push | The version 1 course stays as a fourth, neutral one |
| Cups of three and five races, decided by total points | |
| A podium celebration for 1st, 2nd and 3rd | |
| Normal mode and Expert mode | Normal must not punish new players: a badly ridden horse still finishes 4th or 5th or better most of the time |
| People decide a multiplayer race, not AI horses | In Normal |
| The big PC screen waits | Do not build it |

## Race rules
`next/race.js`, `next/cup.js` and `next/track.js` are tuned and proven: read `next/README.md`. Their numbers and behaviour do not change.

| Course | English | Chinese | Length | Suits |
|---|---|---|---|---|
| `classic` | The Classic | 經典賽 | 1000 m | Anyone |
| `dash` | The Dash | 短途賽 | 800 m | Leader |
| `hill` | The Hill | 山路賽 | 1200 m, up then down | Stalker |
| `long` | The Long Run | 長途賽 | 1800 m, a full lap | Closer |

## 1. Feel
**Heart you can see.** The Heart bar glows and beats while the horse is happy, more gently when it is nearly happy (`h.near`), and is still otherwise. At the sprint point a banner names the kick waiting: *Big Heart!* from 70, *Some Heart* from 35, *Little Heart* below that. While Heart burns at Drive, streaks of speed, a wider view and a stronger gallop show it, in proportion to `h.kick`; they stop when it runs out. The result shows each player's Heart at the sprint point.

**Sound.** Made in code with Web Audio, with no sound files.
- Hooves: your own horse in time with its legs (`h.ph`), the nearest three quieter and to their side.
- Crowd: a murmur that swells over the last 400 m and roars at the finish.
- Starting gate: a bell and a clang at the off. Whip: a crack.
- Starts after the first tap, as phones require. Stops when the page is hidden. A sound switch on the home screen and in the race is remembered on the phone.

**Photo finish.** When the first two finish within 0.05 s, or two people finish within 0.05 s of each other. Once your own race is over and the result has arrived: *Photo finish*, the last 25 m or so at quarter speed from beside the line, a freeze as the winner's nose touches it, then the margin in words (nose, short head, head, neck). Place horses from the server's finishing times, so that the picture can never disagree with the result. At most 6 seconds, and a tap skips it.

**No 3D.** If the browser cannot start 3D, or loses it and cannot get it back, say so plainly in the player's language and suggest Safari or Chrome, up to date. Never show an empty background.

## 2. Courses
- A strip along the top of the race shows the course from the side: hills, the sprint point, your horse and your friends.
- The horse speaks up on hills: push now on the way up, let me roll on the way down.
- Every picture of a course (lobby, cup, countdown) is a small map with its length, its hills and the style it suits.

## 3. What to ride
The host also chooses **Normal** or **Expert**. Normal at first, everywhere.
- Shown with one line each. Normal: *For everyone. Kind to mistakes.* Expert: *Every mistake costs.*
- Everyone in the lobby sees the choice, and it is shown again on the entry list. It holds for a whole cup, and the phone remembers it for next time.
- Every difference is in `MODES` in `race.js`. Add no others to the rules.
- In Normal, the line under the result starts with something the rider did well, then gives one tip.

In the lobby the host chooses *Single race* (and a course; The Classic at first), *Cup of 3* or *Cup of 5*. Everyone sees the choice. *Ride alone* offers the same. In a cup nobody chooses a style in the lobby.

## 4. The cup
Rules in `next/cup.js`:
- Every rider has three horses: a Leader, a Stalker and a Closer.
- **Three races** (Dash, Hill, Long Run): each horse runs once.
- **Five races** (Classic, Dash, Hill, Long Run, Classic): each horse runs once or twice. A horse that also ran the race before is tired and starts with 12 less Stamina.
- Points by place: 12, 9, 7, 5, 4, 3, 2, 1, 0, 0. **The last race counts double.**
- Six to nine AI riders play the whole cup by the same rules, each with one name and a steady ability, so that rivals emerge.
- Ties: more wins, then the better place in the last race.

**The order of screens**
1. **Opening** (first race only). All the courses in order, and how the cup works in three short lines.
2. **Pick**, 30 seconds. This course's map; your horses, with *suits this course*, *tired* or *already run* where true; inside, middle, outside or any gate; and which horses each friend has left. **Picks are secret:** the room sends other phones only that a friend has picked. Everyone picked, or time up: the race starts. A rider who did not pick, or whose phone has dropped, gets `autoPick`.
3. **Reveal and countdown.** The entry list, now with each rider's points. The person with the fewest points gets the gate they asked for first.
4. **Race**, photo finish if there is one, and result with points won.
5. **Table.** All ten riders, moving from the old order to the new, with people highlighted. *Next race* when every person has tapped it, or after 20 seconds.
6. **Podium** after the last race.

**Podium.** A 3D scene by the finish line with three blocks. Third, then second, then first ride up, each with name, colour and points counting up. Then confetti and the crowd. Every phone shows the same three. An AI rider can be there. Someone who missed out also sees their own final place. About 12 seconds, a tap moves on, then the full table with *Another cup* and *Back to lobby*.

**When things go wrong**
- A phone that drops: the AI rides, and picks if need be. The rider keeps their points and gets their horses back on return, at any stage, on the right screen.
- A rider who leaves: their place in the cup is ridden on by the AI, under the same name.
- The host leaving never stops a cup. A host whose phone only drops for a moment keeps the role; it passes on when they leave, or are still gone when the lobby or the next pick opens.
- A late arrival waits and sees which race of how many is running.
- Between races no 30-a-second timer runs. One deadline timer is enough. If every phone is gone for 60 seconds, forget the cup.
- A page older than the server (left open since version 1) is told to reload, or reloads itself once.

## Not in version 2
The big PC screen, music, wet ground, new styles, a stable of your own horses, accounts, leaderboards, chat, betting of any kind.
