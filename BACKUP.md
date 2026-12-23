# Version 1, kept as a fallback

This branch is version 1 exactly as it was live on 23 December 2026 (commit `f34180d`), before version 2. Do not build on it or merge it.

The only differences are this file and the Worker's name in `wrangler.jsonc`: `happy-valley-v1`, so that it can have an address of its own beside the main game.

**To make version 1 the main game again:** in Cloudflare, open the Worker `happy-valley`, then *Deployments*, and roll back to the last version from before version 2. Or, in git, restore the game's files on `main` from `f34180d` and push.
