# Happy Valley

A horse racing game for 1 to 4 phones. Everyone opens the same link, picks a horse, and rides in one shared race of ten horses, each seen from right behind their own horse on their own phone.

**Status:** version 1 is built and passes its automated checks. English and Traditional Chinese. See [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/PLAYTEST.md](docs/PLAYTEST.md).

## Run it

```
npm install
npm run dev      # builds, then serves the game at http://localhost:8787
npm run verify   # every check; needs Chromium for Playwright
```

| Read | For |
|---|---|
| [docs/SPEC.md](docs/SPEC.md) | What version 1 is, and what it is not |
| [docs/PLAN.md](docs/PLAN.md) | Milestones and what must be proven |
| [docs/GOAL.md](docs/GOAL.md) | The prompt that built version 1 |
| [docs/SPEC-2.md](docs/SPEC-2.md), [docs/PLAN-2.md](docs/PLAN-2.md) | Version 2: feel, courses and the cup. Not built yet |
| [docs/GOAL-2.md](docs/GOAL-2.md) | The prompt that builds version 2 |
| [next/](next/) | Version 2's race and cup rules, tuned and tested |
| [docs/GLOSSARY.md](docs/GLOSSARY.md) | Chinese terms |
| [docs/RESEARCH.md](docs/RESEARCH.md) | Where the design came from |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Putting it online so phones can open it |
| [prototype/](prototype/) | The playtested game. Frozen: the reference for feel and look |
| [spike/](spike/) | Working proof that four phones can share one race |

Try the prototype: `npx serve prototype` and open the address it prints.
