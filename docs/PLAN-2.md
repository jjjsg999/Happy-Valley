# Version 2 build plan

Work in order. A milestone is done when its proof has been run and shown, `docs/PROGRESS.md` is updated, and the work is pushed to the branch `version-2`. `main` is the live game: it changes once, at the end.

| | Build | Proof |
|---|---|---|
| **N1** | `next/` rules copied into `src/shared/`. Room, messages and prediction carry course, mode, ability, tired and `kick`. Any course can be raced, alone or together | `acceptance/rules2.test.mjs`. Network test on Classic and Hill. A person whose phone drops and returns keeps the same horse and bonus |
| **N2** | The four courses in 3D, the course strip and maps, the lobby choices (course, cup, Normal or Expert) | Screenshots of each course at the start, mid-race, bend and finish beside `docs/reference/`. No floating trees, gaps or flicker |
| **N3** | Heart you can see, sound, the no-3D message | Screenshots with a full and an empty Heart. Each sound rendered offline: not silent, not clipped |
| **N4** | Photo finish | A forced close finish on two phones: same order as the result, and skipping works |
| **N5** | The cup in the room and in *Ride alone* | Unit tests for every rule in the spec's cup section, including that a pick never reaches another phone before the reveal |
| **N6** | Cup screens: opening, pick, reveal, table, next race | Four phones finish a cup of three |
| **N7** | Podium. The cup of five with tired horses | Screenshots of the podium in portrait and landscape, with people and with AI riders on it |
| **N8** | Everything that can go wrong in a cup. Review every new screen at 320x568, 390x844, 844x390 and 932x430 in both languages. `docs/PLAYTEST.md` for version 2 | Full verify. Then merge to `main` |

## What verify must run
`npm run verify` keeps its form: one `PASS` or `FAIL` line for each, non-zero exit on any failure, ending `VERIFY: ALL PASSED`. Nothing may be skipped or weakened.

1. `sha256sum -c acceptance/checksums.txt`
2. `node --test acceptance/rules2.test.mjs` on `src/shared/` (replaces the version 1 rules test, which described the old rules)
3. Unit tests, including the cup in the room
4. Production build, and `wrangler deploy --dry-run`
5. **Network:** the version 1 limits, on Classic and on Hill
6. **Browser, four phones:** a single race on a course the host chose, in Normal, then race again in Expert. Every phone and the room use the mode the host chose
7. **Browser, trouble:** as in version 1, plus an old page and no 3D
8. **Browser, controls:** as in version 1
9. **Browser, languages:** as in version 1, plus the pick, table and podium screens in both
10. **Budget:** at most 160 draw calls and 1.2 million triangles on every course's home straight and on the podium
11. **Browser, cup:** four phones play a whole cup of three. Picks stay secret, the points match `cup.js`, all four podiums are the same, and *Another cup* works
12. **Browser, cup trouble:** one phone drops while picking and another between races, both return; the host leaves; a late arrival waits
13. **Browser, alone:** a cup of five, with a tired horse, played offline
14. **Feel:** sounds, sound switch, Heart display and photo finish
15. No page errors in any browser test, and no secrets in the repository

A test-only way to run races faster is fine for 12 to 14 if the published game cannot reach it. Check 11 runs in real time.

## Only real phones can prove
How it sounds, whether Heart now feels strong, whether a first-time player enjoys Normal, whether Expert is a fair challenge, whether the cup is fun and fair, smoothness on the hill and the podium, and battery. The iPhone's silent switch also mutes a web page's sound. List these in `docs/PLAYTEST.md`, never as done.
