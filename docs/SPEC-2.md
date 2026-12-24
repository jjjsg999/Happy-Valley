# Version 2: Hong Kong's courses, the cup, coaching and the photo finish

Adds to `docs/SPEC.md`. Where the two differ, this file wins. Everything not mentioned stays as it is, including the Arcade look, the controls, 1 to 4 phones, both languages, and what happens when a phone drops. What is done, next and later is in `docs/ROADMAP.md`.

## Decided by the owner
| Decision | |
|---|---|
| Heart must matter, and be seen | "The effect of the heart didn't seem very pronounced" |
| Sound: hooves, crowd, starting gate, whip | No music |
| Real courses: Happy Valley and Sha Tin, **turning right** | They replace the version 1 course |
| Normal evens out the gates. Expert mirrors real life | |
| Normal must not punish new players | A badly ridden horse still finishes 4th or 5th or better most of the time |
| People decide a multiplayer race, not AI horses | In Normal |
| Every race runs in real time. Only a close finish gets a slow-motion replay afterwards, then a photo for 1st, 2nd or 3rd | The thin white line is **only** in the photo |
| The yellow arch stands only beside the right-hand rail | Nothing spans the track |
| Any horse, freely, before every race of a cup. Repeats allowed | No tiredness, no penalty |
| Fixed course order at first, with an option to randomise | |
| Beginners learn from coaching during the race and a short report after it | No points for it. Nothing that punishes the player |
| A podium for 1st, 2nd and 3rd | |
| Rain waits | Do not build it. The PC big screen, which waited too, is now `docs/BIG-SCREEN.md` |

## Rules
`next/race.js`, `cup.js`, `track.js`, `coach.js` and `photo.js` are tuned and proven: read `next/README.md`. Copy them to `src/shared/`. Their numbers and behaviour do not change.

| Course | English | Chinese | Suits |
|---|---|---|---|
| `valley1200` | Happy Valley 1200 m | 跑馬地 1200 米 | Leader |
| `valley1650` | Happy Valley 1650 m | 跑馬地 1650 米 | Stalker |
| `shatin1600` | Sha Tin 1600 m | 沙田 1600 米 | Closer |
| `shatin1000` | Sha Tin 1000 m, straight | 沙田 1000 米直路 | Anyone |

**Turning right.** The rail is on the rider's right. The rules steer by distance from the rail, so the left button and key send `STEER.left` (+1) and the right ones `STEER.right` (-1). The pack radar and name tags are mirrored to match.

## 1. The courses
`next/scene.js` is a working scene for both racecourses, within budget. Start from it and match `docs/reference/courses.jpg`.
- **Surroundings** (`src/client/surround.js`, drawn from the owner's photos, which are not in the repository). **Happy Valley:** a long curved grandstand with a lit balcony on every floor, tents on the lawn, sports pitches and a long low building inside the track, homes and low blocks close by, offices straight ahead on the way home, hills behind; a dip in the back straight. **Sha Tin:** the river with mountains across it, long rows of matching towers, deep packed terraces under one leaning roof, a dirt track and a park with ponds inside the turf. Signs carry invented names only.
- **Day and night** at both courses. In a single race the host picks (sun or moon on the course card); another place starts at its usual time, night at Happy Valley and day at Sha Tin. A cup sets the time of each race by itself (`cupTimes`): the final is always at night. It changes nothing in the rules.
- **Behind the menus** the field gallops in slow motion on the course that comes next, filmed from four places in turn; after a race, the winner leads. It stops after 90 seconds, on a slow phone, and for people who ask their phone for less motion.
- **Finish:** the yellow and navy arch beside the right-hand rail, turned partly towards the riders; dark red winning post, flower beds, hedge, crowd with phones. **Sprint point:** an orange post on the right, with the word in the player's language.
- **Big screen** beyond the finish: this race and its running order. Draw it about 8 times a second, only over the last 400 m and in the replay.
- **The last race of a cup** has the navy *CUP FINAL 跑馬地盃決賽* arch.
- Our own crest is a red paper lantern holding a golden horseshoe. No racing club's name or emblem, no sponsors, no odds.
- A strip along the top of the race shows the course from the side: hills, sprint point, your horse and your friends. Every picture of a course (lobby, cup, countdown) is a small map drawn from `track.js`, with its length and the style it suits.
- Small print on the home screen: *Course shapes © OpenStreetMap contributors* (required by its licence).

## 2. Feel
**Heart you can see.** The Heart bar glows and beats while the horse is happy, more gently when it is nearly happy (`h.near`), and is still otherwise. At the sprint point a banner names the kick waiting: *Big Heart!* from 70, *Heart ready!* from 35, *Let's go!* below that. While Heart burns at Drive, streaks of speed, a wider view and a stronger gallop show it, in proportion to `h.kick`; they stop when it runs out.

**Sound.** Made in code with Web Audio, with no sound files. (Since 24 December 2026 the big screen's spoken commentary may use them: see `docs/BIG-SCREEN.md`.)
- Hooves: your own horse in time with its legs (`h.ph`), the nearest three quieter and to their side.
- Crowd: a murmur that swells over the last 400 m and roars at the finish. Starting gate: a bell and a clang at the off. Whip: a crack.
- Starts after the first tap, as phones require. Stops when the page is hidden. A sound switch on the home screen and in the race is remembered on the phone.

**No 3D.** If the browser cannot start 3D, or loses it and cannot get it back, say so plainly in the player's language and suggest Safari or Chrome, up to date. Never show an empty background.

## 3. Photo finish
The race is never slowed, paused or cut. All of this comes after your own horse is home. Logic: `next/photo.js`. Pictures: `World.beside`, `poseAt` and `photo` in `next/scene.js`. Match `docs/reference/finish-and-photo.jpg` and `finish-upright.jpg`.
1. **When.** `contested()`: 0.12 s or less for any win (most of a length), or a short head or less (0.014 s) for 2nd or 3rd when a person is involved. Never more than one photo in a race. (The owner relaxed this on 24 December 2026, from 0.075 s; see section 7 of `docs/SPEC-3.md`.) It can be asked once four horses are home, so there is no need to wait for the last one. Until it is settled, the two horses' places read *Photo!* everywhere on screen.
2. **Replay.** From the stands beside the line, at a quarter of the speed, about 5 seconds. `Recorder` keeps the finish; it is fed every server snapshot. No white line here. If this phone missed part of the finish (`covers()` is false), go straight to the photo.
3. **Photo.** Cut to the striped photo: green stripes, the board along the top with the course in both languages, race number and date, white cloths with big blue numbers, a blue frame. The thin white line slides in and stops at the nose of the horse that takes the place. Beside it: the crest and *Photo for 1st*, *2nd* or *3rd*, clear of the horses. Then the winner's name and the margin: nose, short head or head.
4. A tap skips to the photo, and another to the result. Each phone plays its own; nobody waits for anybody.

Nose, not body: the rules time a horse by its position, so the replay and the photo shift each horse by `nose()`. Everything is placed from the server's finishing times, so the picture can never disagree with the result.

## 4. Normal, Expert and coaching
The host chooses **Normal** or **Expert**. Normal at first, everywhere, including *Ride alone*.
- One line each. Normal: *For everyone. Your horse helps you.* Expert: *Real gate odds. Every mistake costs.*
- Everyone in the lobby sees the choice, and it is shown again on the entry list. It holds for a whole cup, and the phone remembers it for next time.
- Every difference in the rules is in `MODES` in `race.js`. Add no others.

**Coaching** is on in Normal and off in Expert. It is private to each phone, changes nothing in the race and earns no points. `next/coach.js` decides what to say; the words are in `docs/GLOSSARY.md`.
- **Before the race:** under the countdown, the one job of your horse's style, and one line about the course.
- **During it:** the horse says one short line at a time in its speech bubble. When it has nothing to say, the bubble shows only *Happy here*, *Boxed in!*, *Let me go!*, *Flying!* or *Hold on…*.
- **After it**, under the result, three lines: your best moment, your Heart at the sprint, and one thing to try.
- **It fades.** The phone counts good races for each style (`report().good`). After two, only the timing lines are left.
- **Tone, everywhere in the game and in both modes:** say what to do next, never what went wrong. No score for riding, no comparison with friends, no "too soon", "too fast" or "wrong". The old lines *Too fast!*, *Too soon!*, *Too far back for me* and *I'm finished…* go. In Expert the bubble shows only the five words above.

## 5. The cup
In the lobby the host chooses *Single race* (and a course; Happy Valley 1200 m at first), *Cup of 3* or *Cup of 5*, and for a cup *Fixed order* or *Random order*. *Ride alone* offers the same. In a cup nobody chooses a style in the lobby. Rules in `next/cup.js`:
- **Fixed order.** Three races: Happy Valley 1200, Sha Tin 1600, Happy Valley 1650. Five: Sha Tin 1000, Happy Valley 1200, Sha Tin 1600, Happy Valley 1200, Happy Valley 1650. **Random order** is drawn when the cup starts, and shown.
- Every person picks any style before every race.
- Points by place: 12, 9, 7, 5, 4, 3, 2, 1, 0, 0. **The final counts double.** Ties: more wins, then the better place in the last race.
- Six to nine AI riders stay for the whole cup, each with one name and a steady ability, so that rivals emerge.

**The order of screens**
1. **Opening** (first race only). The courses in order, and how the cup works in three short lines.
2. **Pick**, 30 seconds. This course's map; the three styles, with *Suits this course* on one of them; the job of the style you tap; inside, middle, outside or any gate. **Picks are secret:** the room sends other phones only that a friend has picked. Everyone picked, or time up: the race starts. A rider who did not pick, or whose phone has dropped, gets `autoPick`.
3. **Reveal and countdown.** The entry list, now with each rider's points. The person with the fewest points gets the gate they asked for first.
4. **Race**, photo finish if there is one, and result with points won.
5. **Table.** All ten riders, moving from the old order to the new, with people highlighted. *Next race* when every person has tapped it, or 35 seconds after the result, which leaves time for a photo.
6. **Podium** after the last race.

**Podium.** A 3D scene by the finish line with three blocks. Third, then second, then first ride up, each with name, colour and points counting up. Then confetti and the crowd. Every phone shows the same three. An AI rider can be there. Someone who missed out also sees their own final place. About 12 seconds, a tap moves on, then the full table with *Another cup* and *Back to lobby*.

**When things go wrong**
- A phone that drops: the AI rides, and picks if need be. The rider keeps their points and gets their horse back on return, at any stage, on the right screen.
- A rider who leaves: their place in the cup is ridden on by the AI, under the same name.
- The host leaving never stops a cup. A host whose phone only drops for a moment keeps the role; it passes on when they leave, or are still gone when the lobby or the next pick opens.
- A late arrival waits and sees which race of how many is running.
- Between races no 30-a-second timer runs. One deadline timer is enough. If every phone is gone for 60 seconds, forget the cup.
- A page older than the server (left open since version 1) is told to reload, or reloads itself once.

## Not in version 2
Everything under *Later* in `docs/ROADMAP.md`: any rain or wet ground, the dirt track, music, new styles, a named horse of your own, riders' names on their breeches. Also no accounts, leaderboards, chat, or betting of any kind.
