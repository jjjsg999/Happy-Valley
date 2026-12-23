# The playtested prototype (frozen)

One player against nine AI horses. This is the reference for feel, controls and look. Copy from it; do not edit it.

- `race.js`: the rules, with no graphics
- `scene.js`: track, scenery, horses and lighting for three looks. Version 1 uses `arcade` only
- `horses.js`: generated models. `mesh.py` makes them (needs numpy and scikit-image). Version 1 needs only the `arcade` mesh, which halves the download
- `index.html`: page, controls and game loop. Loads Three.js 0.187.0 from a CDN; version 1 bundles it
- `bench.mjs`: `node prototype/bench.mjs 200` races simulated riders and prints win rates
