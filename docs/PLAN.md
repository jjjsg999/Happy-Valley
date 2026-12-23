# Build plan

Work in order. A milestone is done when its proof has been run and shown, `docs/PROGRESS.md` is updated, and the work is pushed.

| | Build | Proof |
|---|---|---|
| **M1** | Project set-up (Vite, Wrangler, plain JavaScript). Rules, scene and controls moved from `prototype/` into `src/`. *Ride alone* works in the Arcade look, portrait and landscape | Rules test passes on `src/shared/race.js`. Screenshots beside `docs/reference/` |
| **M2** | Room and message format in `src/shared/`, wrapped by the Worker. Joining, ready, host, field filling, start, result, race again | Unit tests for every rule in the spec's lobby and "When things go wrong" sections that needs no screen |
| **M3** | Home, lobby, QR code, link, countdown with entry list, prediction, shared race, result | Four phone-sized browsers finish one race with the same order |
| **M4** | Dropping, returning, host change, late arrival, server unreachable, bad input, leaving | A browser test for each |
| **M5** | Name tags, friends strip, radar colours, result tips, screen awake, quality control. Review every screen on small and large phones. Deployment files | Full verify, screenshots of every screen, and `docs/PLAYTEST.md` for the owner |

## What verify must run
`npm run verify` runs all of these, prints one `PASS` or `FAIL` line for each, exits non-zero on any failure, and ends with `VERIFY: ALL PASSED`. Nothing may be skipped.

1. `sha256sum -c acceptance/checksums.txt`
2. `node --test acceptance/rules.test.mjs` against `src/shared/race.js`
3. Unit tests
4. Production build, and `wrangler deploy --dry-run`
5. **Network:** four simulated phones on `wrangler dev`. With 60 to 90 ms one-way delay: identical finishing orders, own horse error at most 0.4 m and rivals at most 0.7 m at the 99th percentile. With 150 to 210 ms: identical orders, own horse at most 1.0 m
6. **Browser, four phones:** create, join by code and by link, choose styles, ready, race, same result on all four, race again with the same code
7. **Browser, trouble:** one phone drops and returns mid-race and regains its horse; the host leaves; a fifth person is refused; a late arrival waits; the server is unreachable and *Ride alone* still works
8. **Browser, controls:** by touch in portrait (390x844) and landscape (844x390), steer and change effort at the same time, whip, and finish a solo race. No sideways scroll at 360 px wide
9. **Budget:** draw calls and triangles on the home straight within the spec
10. **Browser, languages:** first visit, home switch, and one race with Chinese and English phones (added after version 1)
11. No page errors in any browser test, and no secrets in the repository

## Only real phones can prove
Smoothness, heat, touch feel, Safari's address bar and locking the phone mid-race. List these in `docs/PLAYTEST.md` as a short checklist, never as done.
