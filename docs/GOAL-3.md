# The prompt that builds version 3

Paste this into a new cloud session on this repository, in auto mode.

```
/goal Version 3 of Happy Valley is built as docs/SPEC-3.md describes, by working through milestones T1 to T7 in docs/PLAN-3.md in order. Start with `git fetch origin && git switch version-3`: the plan and all earlier work are on that branch. Before writing code, read CLAUDE.md, docs/SPEC-3.md, docs/PLAN-3.md, docs/BIG-SCREEN.md, docs/GLOSSARY.md and the end of docs/PROGRESS.md, look at docs/reference/names-*.jpg, and run `node next/call-race.mjs zh valley1200 44`.

The goal is met only when ALL of these are visible in this conversation, from commands run after the last code change:
1. The output of `npm run verify`: a PASS line for every one of the 22 checks in docs/PLAN-3.md, none skipped or weakened. A check that failed only because this machine stalled may be run again alone, without changing code, with both outputs shown.
2. `sha256sum -c acceptance/checksums.txt` reports OK for every file, so the race rules, the caller's judgement and the recorded race results are unchanged.
3. Screenshots from the built game have been opened, looked at beside docs/reference/names-*.jpg, and any fault found was fixed: joining, waiting room, runners, race, result, standings, the spectator's pick and running order, all six jacket patterns in 3D, the podium, and the big screen's race and result, in English and Traditional Chinese.
4. docs/PROGRESS.md shows T1 to T7 done with their proof, lists the choices made, and says plainly what was not tested. docs/PLAYTEST.md has a short version 3 checklist. docs/ROADMAP.md and docs/BIG-SCREEN.md are up to date.
5. `git ls-remote origin backup-2026-12-24` shows commit c3c08be, the game as it was before this build.
6. The work is merged to main. `git status` is clean and `git log origin/main -1` shows the same commit as HEAD.

Rules while working:
- main is the live game: every push to it is published to players. Commit and push each finished milestone to the branch version-3, not to main. Only when points 1 to 5 are met, merge to main and push. I approve that final push to main, and its automatic publishing to Cloudflare. If pushing to version-3 is refused, use this session's own branch. If the push to main is refused, say so, and point 6 then applies to the branch.
- Never force-push. Never change, merge or delete the branches backup-2026-12-24 and version-1. Do not change the Worker's name or the migrations in wrangler.jsonc, so that Cloudflare can still roll back.
- Do not change the race rules, the difficulty or the cup's points. Do not edit prototype/, next/ or acceptance/. Do not reword the caller's lines.
- The caller uses only the browser's own voice. No key, no account, no paid service, no sound files, and nothing listed for later in docs/ROADMAP.md.
- Text on the screens goes in src/client/text.js in English and Traditional Chinese. It says what to do next, never what the player did wrong. The caller's words stay in their own file.
- The repository is public: no keys, tokens, personal names or private data, and no racing club's name or emblem.
- Do not stop to ask me questions. Take the simplest choice that fits the spec and record it in docs/PROGRESS.md.
- Never report something as tested on a real phone or a real television, or as sounding or feeling good. Only I can judge that.
- If a check fails three times for the same reason, write down what you know, try a different approach, and keep the other work moving.

Stop after 200 turns even if unfinished. In that case push what works to version-3, leave main alone, and list exactly what is left in docs/PROGRESS.md.
```

If the session pauses at a usage limit, send `continue` when the limit resets. If the goal ended at its turn limit, paste the prompt again: finished milestones are recorded in `docs/PROGRESS.md` on the `version-3` branch.

To go back to the game as it was: in the Cloudflare dashboard open the Worker's **Deployments** and roll back to the version before, or ask for `backup-2026-12-24` to be put back on `main` with a new commit.
