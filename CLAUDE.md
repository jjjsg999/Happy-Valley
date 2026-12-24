# Happy Valley: working notes

A phone web game. 1 to 4 people ride in one shared ten-horse race, each on their own phone. Version 1 is live (`docs/SPEC.md`). Version 2 is next: read `docs/SPEC-2.md` for what to build, `docs/PLAN-2.md` for the order and the proof required, and `next/README.md` for the parts already proven. `docs/ROADMAP.md` lists what waits: do not build it.

## Fixed
- `prototype/`, `next/` and `acceptance/` are frozen. Never edit them. `sha256sum -c acceptance/checksums.txt` must stay OK.
- Version 1's race rules are `prototype/race.js`, proven by `acceptance/rules.test.mjs`. Version 2 replaces them with the tuned rules in `next/`, proven by `acceptance/rules2.test.mjs`. Copy them into `src/shared/`; do not change their numbers or behaviour.
- The Arcade look is the only look.
- **Every bend turns right**, as in Hong Kong. The rail is on the rider's right. The rules steer by distance from the rail: use `STEER` from `track.js`.
- Races run in real time, always. The replay and the photo come afterwards, and the white line is only in the photo.
- What the game says to a player tells them what to do next, never what they did wrong.
- **Sound files are allowed for the big screen's spoken commentary only** (decided 24 December 2026; before that there were none). Only the big screen loads them, never a phone. Every file is made for this game: no broadcaster's or racing club's recordings, and no real person's voice without their consent. All other sounds stay made in code (`src/client/sound.js`).
- The repository is public. No keys, tokens, personal names or private data in files or commits.
- Free services only. **`main` is the live game:** Cloudflare publishes every push to it (`docs/DEPLOY.md`). Work on the branch `version-2` until everything passes.

## Shape of the code
- `src/shared/`: rules, room and prediction. Plain JavaScript with no browser, Three.js or Cloudflare code, so Node can test it.
- `src/worker/`: a thin Cloudflare Worker and Durable Object around the shared room.
- `src/client/`: screens, controls and the Three.js scene. All player-facing text lives in `text.js`, in English and Traditional Chinese. Every new line needs both; after changing the Chinese, run `scripts/font-zh.sh`.
- `src/client/tv/`: the big screen, a computer that only watches (`docs/BIG-SCREEN.md`). Loaded only there: never import it from a file that phones use.
- For version 2, start from `next/scene.js` for the scene, the replay and the photo. It already works. Copy it, then improve the copy.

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
- Keep every horse object the same shape. Mixed fields made the rules five times slower.
- A hill at its true height cannot be seen from behind the horse. `next/track.js` draws it steeper; see `next/README.md` for the camera and the ground around a dip.
- `renderer.info` counts one pass unless `autoReset` is off. Count the shadow and big-screen passes too.
- This machine can freeze a test phone for over 1.6 s in mid-race. The room then treats it as dropped and moves the host role. Tests must press Start on whichever phone is host.
- A test that finds a server already running reuses it. Stop your own `wrangler dev` before running the browser or network tests.
- Never draw anything for the first time in mid-race: on a phone that stops the picture for up to a second. Add it to `View.warm`, and do not switch shadows or lights on or off during a race, because that remakes every shader.
- Buildings are blocks in one mesh with windows drawn by a shader (`surround.js`). Add to it rather than adding meshes: each mesh costs a draw call in the race and another on the big screen.
- Do not run the horses' AI on phones. Phones replay the rules with each rival's last known steering and effort.
