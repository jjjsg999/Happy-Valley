# Version 2 build plan

Work in order. A milestone is done when its proof has been run and shown, `docs/PROGRESS.md` is updated, and the work is pushed to the branch `version-2`. `main` is the live game: it changes once, at the end.

| | Build | Proof |
|---|---|---|
| **N1** | `race.js`, `cup.js`, `track.js`, `coach.js` and `photo.js` copied from `next/` into `src/shared/`. Room, messages and prediction carry course, mode, ability, person and `kick`. Any course can be raced, alone or together | `acceptance/rules2.test.mjs`. Network test on Happy Valley 1200 m and 1650 m. A person whose phone drops and returns keeps the same horse and bonus |
| **N2** | Both racecourses in 3D from `next/scene.js`, right-hand steering, radar, course strip and maps, lobby choices (course, cup, order, Normal or Expert) | Pressing right moves the horse right on screen, by touch and by key. Screenshots of all four courses at the start, bend, dip, sprint post and finish beside `docs/reference/courses.jpg`. No floating trees, gaps, flicker or anything spanning the track |
| **N3** | Heart you can see, sound, the no-3D message | Screenshots with a full and an empty Heart. Each sound rendered offline: not silent, not clipped |
| **N4** | Replay and photo finish | A forced close finish for 1st, 2nd and 3rd on two phones: race clock never slowed, no white line outside the photo, same order as the result, skipping works. Screenshots beside `docs/reference/finish-and-photo.jpg` |
| **N5** | Coaching and the report | Lines shown in a race in both languages; none in Expert; the report after it; a unit test that no text for players contains the words the spec rules out |
| **N6** | The cup in the room and in *Ride alone*, with its screens: opening, pick, reveal, table, next race | Unit tests for every rule in the spec's cup section, including that a pick never reaches another phone before the reveal. Four phones finish a cup of three |
| **N7** | Podium, cup final arch, cup of five, random order | Screenshots of the podium in portrait and landscape, with people and with AI riders on it |
| **N8** | Everything that can go wrong in a cup. Review every new screen at 320x568, 390x844, 844x390 and 932x430 in both languages. `docs/PLAYTEST.md` for version 2 | Full verify. Then merge to `main` |

## What verify must run
`npm run verify` keeps its form: one `PASS` or `FAIL` line for each, non-zero exit on any failure, ending `VERIFY: ALL PASSED`. Nothing may be skipped or weakened. Raise the time limit for a check that needs longer than 10 minutes.

1. `sha256sum -c acceptance/checksums.txt`
2. `node --test acceptance/rules2.test.mjs` on `src/shared/` (about 3 minutes; replaces the version 1 rules test, which described the old rules)
3. Unit tests, including the cup in the room, and text in both languages for every line in `docs/GLOSSARY.md`
4. Production build, and `wrangler deploy --dry-run`
5. **Network:** the version 1 limits, on Happy Valley 1200 m and 1650 m
6. **Browser, four phones:** a single race on a course the host chose, in Normal, then race again in Expert. Every phone and the room use the mode the host chose
7. **Browser, trouble:** as in version 1, plus an old page and no 3D
8. **Browser, controls:** as in version 1, plus left and right the right way round
9. **Browser, languages:** as in version 1, plus the pick, photo, report, table and podium screens in both
10. **Budget:** at most 160 draw calls and 1.2 million triangles in any frame, counting the shadow and big-screen passes, on every course's home straight, in the replay, the photo and on the podium
11. **Browser, cup:** four phones play a whole cup of three. Picks stay secret, the points match `cup.js`, all four podiums are the same, and *Another cup* works
12. **Browser, cup trouble:** one phone drops while picking and another between races, both return; the host leaves; a late arrival waits
13. **Browser, alone:** a cup of five in random order, played offline
14. **Feel:** sounds, sound switch, Heart display, coaching on and off, replay and photo
15. No page errors in any browser test, and no secrets in the repository

A test-only way to run races faster, or to force a close finish, is fine for 12 to 14 if the published game cannot reach it. Check 11 runs in real time.

## Only real phones can prove
How it sounds, whether Heart now feels strong, whether the horse's advice helps or annoys, whether a first-time player enjoys Normal, whether Expert is a fair challenge, whether the cup is fun, whether the photo is a thrill or a delay, smoothness at the finish and on the podium, and battery. The iPhone's silent switch also mutes a web page's sound. List these in `docs/PLAYTEST.md`, never as done.
