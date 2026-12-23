# Happy Valley: working notes

A phone web game. 1 to 4 people ride in one shared ten-horse race, each on their own phone. Read `docs/SPEC.md` for what to build and `docs/PLAN.md` for the order and the proof required.

## Fixed
- `prototype/` and `acceptance/` are frozen. Never edit them. `sha256sum -c acceptance/checksums.txt` must stay OK.
- The race rules are playtested. `src/shared/race.js` starts as an exact copy of `prototype/race.js`, and its numbers and behaviour do not change in version 1. `acceptance/rules.test.mjs` proves it.
- The Arcade look is the only look in version 1.
- The repository is public. No keys, tokens, personal names or private data in files or commits.
- Free services only. Do not deploy: the owner connects Cloudflare (`docs/DEPLOY.md`).

## Shape of the code
- `src/shared/`: rules, room and prediction. Plain JavaScript with no browser, Three.js or Cloudflare code, so Node can test it.
- `src/worker/`: a thin Cloudflare Worker and Durable Object around the shared room.
- `src/client/`: screens, controls and the Three.js scene. All player-facing text lives in `text.js`, in English and Traditional Chinese. Every new line needs both; after changing the Chinese, run `scripts/font-zh.sh`.
- Start from `spike/` for the network code and `prototype/scene.js` for the scene. Both already work. Copy them, then improve the copy.

## Working
- After each milestone: run `npm run verify`, update `docs/PROGRESS.md`, commit and push. Unpushed work is lost when the cloud machine is reclaimed.
- `gh` has no valid login here. Use `git`.
- If something is unclear, take the simplest choice that fits the spec and note it in `docs/PROGRESS.md`.

## Learned the hard way
- WebGL in headless Chromium needs `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. There is no graphics card here, so frames are slow. Let tests read game state from a `?test=1` hook and use small windows. Never judge frame rate from this machine.
- Pin `three` to 0.187.0, the version that was playtested.
- `wrangler dev` runs the real Durable Object code offline. Set `WRANGLER_SEND_METRICS=false`.
- Inside a Worker the clock only moves between events. Count fixed steps, as `spike/worker.js` does.
- A running `setInterval` keeps a Durable Object awake and uses the free allowance. Run it only during a race.
- Do not run the horses' AI on phones. Phones replay the rules with each rival's last known steering and effort.
