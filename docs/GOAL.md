# The prompt that builds version 1

Paste this into a new cloud session on this repository, in auto mode.

```
/goal Version 1 of Happy Valley is built as docs/SPEC.md describes, by working through milestones M1 to M5 in docs/PLAN.md in order. Before writing code, read CLAUDE.md, docs/SPEC.md, docs/PLAN.md, docs/PROGRESS.md, spike/README.md and prototype/README.md, and look at the pictures in docs/reference/.

The goal is met only when ALL of these are visible in this conversation, from commands run after the last code change:
1. The full output of `npm run verify`: exit code 0, a PASS line for every one of the 10 checks under "What verify must run" in docs/PLAN.md, none skipped or weakened, ending with "VERIFY: ALL PASSED".
2. `sha256sum -c acceptance/checksums.txt` reports OK for every file, so the playtested prototype and the acceptance tests are unchanged.
3. Screenshots of home, lobby, countdown, race (portrait and landscape) and result, taken from the built game with four phones in one room, have been opened and compared with docs/reference/, and any fault found was fixed.
4. docs/PROGRESS.md shows M1 to M5 done with their proof, lists the choices made, and says plainly what was not tested. docs/PLAYTEST.md has a short checklist for real phones.
5. `git status` is clean and `git log origin/main -1` shows the same commit as HEAD.

Rules while working:
- Commit and push to main after every milestone whose checks pass. I approve pushing to main in this repository. Never force-push. If a push to main is refused, push to this session's branch, say so, and point 5 then applies to that branch.
- Do not change the race rules, edit prototype/ or acceptance/, or add anything listed under "Not in version 1".
- Do not deploy, create accounts, use paid services, or put secrets or personal details in this public repository.
- Do not stop to ask me questions. Take the simplest choice that fits the spec and record it in docs/PROGRESS.md.
- Never report something as tested on a real phone. Only I can do that.
- If a check fails three times for the same reason, write down what you know, try a different approach, and keep the other work moving.

Stop after 80 turns even if unfinished. In that case push what works and list exactly what is left in docs/PROGRESS.md.
```

If the session pauses at a usage limit, send `continue` when the limit resets. If the goal ended at its turn limit, paste the prompt again: finished milestones are recorded in `docs/PROGRESS.md`.
