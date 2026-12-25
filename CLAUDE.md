# Happy Valley: working notes

A phone web game. 1 to 4 people ride in one shared ten-horse race, each on their own phone. Version 3 is built (`docs/SPEC.md`, `docs/SPEC-2.md`, `docs/BIG-SCREEN.md`, `docs/SPEC-3.md`; what was proven is in `docs/PLAN-3.md` and `docs/PROGRESS.md`). `docs/ROADMAP.md` lists what waits: do not build it.

## Fixed
- `prototype/`, `next/` and `acceptance/` are frozen. Never edit them. `sha256sum -c acceptance/checksums.txt` must stay OK.
- Version 1's race rules are `prototype/race.js`, proven by `acceptance/rules.test.mjs`. Version 2 replaces them with the tuned rules in `next/`, proven by `acceptance/rules2.test.mjs`. Copy them into `src/shared/`; do not change their numbers or behaviour.
- Version 3 adds two frozen things: the race caller's judgement and words (`next/caller.js`, `next/calls.js`; `src/shared/caller.js` and `src/client/tv/calls.js` are exact copies, proven by `acceptance/caller.test.mjs`), and race results recorded from the live game (`acceptance/results.test.mjs`), which names, jackets and spectators must not change.
- **The player's name comes first, the horse's name second**, on every screen and in the caller's words.
- The Arcade look is the only look.
- **Every bend turns right**, as in Hong Kong. The rail is on the rider's right. The rules steer by distance from the rail: use `STEER` from `track.js`.
- Races run in real time, always. The replay and the photo come afterwards, and the white line is only in the photo.
- What the game says to a player tells them what to do next, never what they did wrong.
- **Sound files are allowed for the big screen's spoken commentary only** (decided 24 December 2026; before that there were none). Only the big screen loads them, never a phone. Every file is made for this game: no broadcaster's or racing club's recordings, and no real person's voice without their consent. All other sounds stay made in code (`src/client/sound.js`).
- The repository is public. No keys, tokens, personal names or private data in files or commits.
- Free services only. **`main` is the live game:** Cloudflare publishes every push to it (`docs/DEPLOY.md`). Work on a branch until everything passes. Never change or delete the backups `backup-2026-12-24` and `version-1`.

## Shape of the code
- `src/shared/`: rules, room and prediction. Plain JavaScript with no browser, Three.js or Cloudflare code, so Node can test it.
- `src/worker/`: a thin Cloudflare Worker and Durable Object around the shared room.
- `src/client/`: screens, controls and the Three.js scene. All player-facing text lives in `text.js`, in English and Traditional Chinese. Every new line needs both; after changing the Chinese, run `scripts/font-zh.sh`. The one exception is what the race caller says, which is spoken and never shown: it has a file of its own under `tv/`, in spoken Cantonese and in English, and its wording is the owner's.
- **A group's own race.** `#g.<key>` is a permanent room for one group, with no code: the first to arrive opens it. `#g.<key>.<number>.<name>` goes straight in as that person, `#g.<key>.tv` opens the big screen. **These three hold the group's key, which also opens its library: never show, share or log them.** What is shared is the guest link `#r.<the room's name after g/>` (`.tv` for a big screen), made by `address()` in `src/client/group.js`: it leads to the race and to nothing else. QR codes, *Copy link* and the address bar hold only that. A guest's phone keeps nothing of the group (`ours` is null: use `isOurs(code)`), and a phone of the group that opens the guest link still joins as that person. J Games Library (`jjjsg999/j-games-library`) sends people here that way, and its server asks the `Library` entrypoint in `src/worker/index.js` who is there. The room is named `g/<hash of the key>` (`src/shared/group.js`). **The library depends on this game, never the other way round:** nothing here may call it or wait for it, `Library` only looks, and races with a code must stay exactly as they are. Test: `tests/browser/group.mjs`, and `tests/valley.py` in the library's repository.
- `src/client/tv/`: the big screen, a computer that only watches (`docs/BIG-SCREEN.md`). Loaded only there: never import it from a file that phones use.

## Working
- After each milestone: run the checks it can affect, update `docs/PROGRESS.md`, commit and push. `npm run verify` runs everything and takes about an hour and a half here: run it once, at the end, in the background with its output in a file. Unpushed work is lost when the cloud machine is reclaimed.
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
- Phones that a test has finished with go on drawing. Close them: with eight open, a ninth page may never be drawn, and Playwright's waits hang although the page is fine.
- If checks that used to pass start to come too late, run the same checks on `main` in a second worktree before blaming the change or the machine.
- A test that finds a server already running reuses it. Stop your own `wrangler dev` before running the browser or network tests.
- Never draw anything for the first time in mid-race: on a phone that stops the picture for up to a second. Add it to `View.warm`, and do not switch shadows or lights on or off during a race, because that remakes every shader.
- Buildings are blocks in one mesh with windows drawn by a shader (`surround.js`). Add to it rather than adding meshes: each mesh costs a draw call in the race and another on the big screen.
- Anything new that is drawn at random in the room (horses, jockeys) uses `looks`, never `rnd`: one more number from `rnd` changes every race after it.
- Jackets are painted by the shader in `horseMaterial` (`scene.js`), so a new pattern costs no mesh and no draw call. Every horse must use that one material, or a second program is prepared in mid-race.
- Our Chinese display font has only the game's own words. A name typed by a player goes in the device's own letters (class `han`).
- The caller's lines mention people and rivals in long runs. A test that looks for the winner's announcement must look at the start of the sentence (`^頭馬`): 「離頭馬三個馬位」 is about distance.
- After any change to the Cantonese lines in `calls.js`, run `node voice/list.mjs`: it lists the clips that the recorded voice needs, and fails if a sentence cannot be put together. A new piece has to be recorded on the owner's laptop. `our-names-pack.zip` never belongs in this repository.
- On the big screen a browser's voice may never start, never finish or arrive late. Ask `Voice.busy`, never the browser.
- Do not run the horses' AI on phones. Phones replay the rules with each rival's last known steering and effort.
