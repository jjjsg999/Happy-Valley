# The prompt that builds version 2

Paste this into a new cloud session on this repository, in auto mode.

```
/goal Version 2 of Happy Valley is built as docs/SPEC-2.md describes, by working through milestones N1 to N8 in docs/PLAN-2.md in order. Before writing code, read CLAUDE.md, docs/SPEC-2.md, docs/PLAN-2.md, next/README.md, docs/ROADMAP.md, docs/SPEC.md, docs/PROGRESS.md and docs/GLOSSARY.md, and look at every picture in docs/reference/. If a branch named version-2 exists, continue from it.

The goal is met only when ALL of these are visible in this conversation, from commands run after the last code change:
1. The full output of `npm run verify`: exit code 0, a PASS line for every one of the 15 checks under "What verify must run" in docs/PLAN-2.md, none skipped or weakened, ending with "VERIFY: ALL PASSED".
2. `sha256sum -c acceptance/checksums.txt` reports OK for every file, so the tuned rules in next/ and the acceptance tests are unchanged.
3. Screenshots from the built game have been opened, looked at beside docs/reference/, and any fault found was fixed: all four courses (start, bend, sprint post, finish, and Happy Valley's dip), a full Heart being burned, the slow-motion replay, a photo for 1st, 2nd and 3rd, coaching and the report, and every cup screen (opening, pick, reveal, table, podium), in portrait and landscape, in English and Traditional Chinese.
4. docs/PROGRESS.md shows N1 to N8 done with their proof, lists the choices made, and says plainly what was not tested. docs/PLAYTEST.md has a short version 2 checklist for real phones. docs/ROADMAP.md is up to date.
5. The work is merged to main. `git status` is clean and `git log origin/main -1` shows the same commit as HEAD.

Rules while working:
- main is the live game: every push to it is published to players. Commit and push each finished milestone to a branch named version-2, not to main. Only when points 1 to 4 are met, merge to main and push. I approve that final push to main, and its automatic publishing. Never force-push. If pushing to version-2 is refused, use this session's own branch. If the push to main is refused, say so, and point 5 then applies to the branch.
- Every bend turns right. Races always run in real time. The white line appears only in the photo. Nothing spans the track.
- Do not change the numbers or behaviour of the rules copied from next/. Do not edit prototype/, next/ or acceptance/. Do not build anything listed under Later in docs/ROADMAP.md, including rain.
- All text for players goes in src/client/text.js in English and Traditional Chinese, using docs/GLOSSARY.md. It says what to do next, never what the player did wrong.
- Do not create accounts, use paid services, add sound files (allowed since 24 December 2026 for the big screen's commentary only: see `CLAUDE.md`), use any racing club's name or emblem, or put secrets or personal details in this public repository.
- Do not stop to ask me questions. Take the simplest choice that fits the spec and record it in docs/PROGRESS.md.
- Never report something as tested on a real phone, or as sounding or feeling good. Only I can judge that.
- If a check fails three times for the same reason, write down what you know, try a different approach, and keep the other work moving.

Stop after 150 turns even if unfinished. In that case push what works to version-2, leave main alone, and list exactly what is left in docs/PROGRESS.md.
```

If the session pauses at a usage limit, send `continue` when the limit resets. If the goal ended at its turn limit, paste the prompt again: finished milestones are recorded in `docs/PROGRESS.md` on the `version-2` branch.
