# Happy Valley

A horse racing game for 1 to 4 phones. Everyone opens the same link, picks a horse, and rides in one shared race of ten horses, each seen from right behind their own horse on their own phone.

**Status:** version 3 is built and passes its automated checks: your own jacket, riding or watching, a race caller in Cantonese and English on the big screen, Happy Valley and Sha Tin, a cup of three or five, coaching and a photo finish. Not yet tried on real phones. English and Traditional Chinese. See [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/PLAYTEST.md](docs/PLAYTEST.md).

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
| [docs/SPEC-2.md](docs/SPEC-2.md), [docs/PLAN-2.md](docs/PLAN-2.md) | Version 2: Hong Kong's courses, the cup, coaching and the photo finish |
| [docs/SPEC-3.md](docs/SPEC-3.md), [docs/PLAN-3.md](docs/PLAN-3.md) | Version 3: names, jackets, spectators and the race caller |
| [docs/BIG-SCREEN.md](docs/BIG-SCREEN.md) | A computer that only watches, for a television in the same room |
| [docs/ROADMAP.md](docs/ROADMAP.md) | What is done, next and later |
| [docs/GOAL-2.md](docs/GOAL-2.md) | The prompt that builds version 2 |
| [next/](next/) | Version 2's rules, coach, photo finish and scene, tuned and tested |
| [docs/GLOSSARY.md](docs/GLOSSARY.md) | Chinese terms |
| [docs/RESEARCH.md](docs/RESEARCH.md) | Where the design came from |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Putting it online so phones can open it |
| [prototype/](prototype/) | The playtested game. Frozen: the reference for feel and look |
| [spike/](spike/) | Working proof that four phones can share one race |

Try the prototype: `npx serve prototype` and open the address it prints.

The shapes of the version 2 courses were traced from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, available under the Open Database Licence. This is a personal project with no connection to any racing club.
