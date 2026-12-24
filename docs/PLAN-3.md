# Version 3 build plan

Work in order. A milestone is done when its proof has been run and shown, `docs/PROGRESS.md` is updated, and the work is pushed to the branch `version-3`. `main` is the live game: it changes once, at the end. What to build is in `docs/SPEC-3.md`.

| | Build | Proof |
|---|---|---|
| **T1** | A jockey and a horse for every runner: the stable, the draw, the messages. Coats follow the horse | `acceptance/results.test.mjs` still passes. Unit tests: no jockey or horse twice in a race, the horse always fits the style, a cup keeps its rivals, all phones and screens are told the same |
| **T2** | Choosing a jacket, keeping it, wearing it in 3D and as an icon | Screenshots of all six patterns in 3D from behind and from the side, by day and at night, looked at closely. Same jacket in the race, replay, photo, podium and big screen. Budget and smoothness checks pass |
| **T3** | The new screens, phones and big screen | Each screen beside its picture in `docs/reference/names-*.jpg`, both languages, all four sizes, with names of twelve letters and of twelve Chinese characters. No horse names on a phone in the race or in the standings |
| **T4** | Ride or watch: joining, the pick, the running order, points | Unit tests for every rule in section 4, including that results are the same with and without a spectator. Browser: two riders, one spectator and a big screen play a cup of three; a spectator who drops and returns; one who never picks; a spectator as host |
| **T5** | The Cantonese caller: judgement and words copied from `next/`, the voice, the dip in the crowd, the key and the button, the note about Edge | `acceptance/caller.test.mjs` on the copies. Browser, with a stand-in for `speechSynthesis` that records every sentence and when it was spoken: see check 22 |
| **T6** | The English caller, and changing language | The same browser check in English. A change counts from the next race, *off* at once |
| **T7** | The backup confirmed. Full verify. `docs/PLAYTEST.md`, `docs/BIG-SCREEN.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md` and `CLAUDE.md` up to date. Then merge to `main` | `git ls-remote origin backup-2026-12-24` shows `c3c08be`. The points in `docs/GOAL-3.md` |

## What verify must run
The 17 checks of today stay, none skipped or weakened; update them where a screen has changed on purpose. Add:

18. **Results unchanged:** `node --test acceptance/results.test.mjs`
19. **The caller's judgement:** `node --test acceptance/caller.test.mjs` on `src/`
20. **Browser, names and jackets:** choose a jacket, reload, it is still there; four phones, two of them in the same jacket; long names; the right jacket on the right rider on every phone and the big screen
21. **Browser, spectator:** the cases in T4
22. **Browser, caller:** a race with a photo finish and a cup, both languages. Every sentence is one the caller chose, none overlaps, `cut` works, nothing names the winner before the photo, crowd volume dips and returns. Then: no Cantonese voice (the note appears, the race runs), only a Mandarin voice (it is not used), a voice that never starts, a voice that never ends, sound off, and phones that never download the caller

`npm run verify` runs everything. Let it also take numbers (`npm run verify -- 20 22`) to run only those.

## Working at a sensible speed
This machine has two slow cores and no graphics card: a full verify takes about an hour and a half. So:
- During a milestone run only the checks that the change can affect. Run the full verify once, at the end.
- Start the full verify in the background, write its output to a file, and look at the file every few minutes. Do not start a second heavy job beside it.
- If a check fails only because the machine stalled (the output shows a long gap, and nothing in the code explains it), run that one check again without changing code, and show both outputs. If the code or the check had to change, run again every check that change can affect.

## Only people can judge
Whether the voice sounds right, whether the Cantonese is natural and the names are said well, whether it helps or annoys after ten races, whether jackets can be told apart from the sofa, whether watching is fun, and whether a real phone stays smooth. List these in `docs/PLAYTEST.md`, never as done.
