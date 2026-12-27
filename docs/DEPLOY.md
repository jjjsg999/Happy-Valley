# Putting it online

The game runs as one Cloudflare Worker: it serves the page and hosts the race rooms (Durable Objects). Cloudflare can build it from this repository, so no key is ever stored here.

## Connect once (owner, about five steps)
Do this after milestone M1 is on `main`; with nothing to build, the first build fails.
1. Cloudflare dashboard, **Workers & Pages**, create, and import a Git repository.
2. Choose `Happy-Valley`. Allow access to this repository only.
3. Name: `happy-valley`. It must match `name` in the Wrangler file.
4. Build command `npm run build`. Deploy command `npx wrangler deploy`. Production branch `main`.
5. Deploy, then open the `workers.dev` address on a phone.

Every later push to `main` updates the game. Preview addresses for other branches are not generated for Workers that use Durable Objects, so `main` is the version to test.

## Cost
The free plan includes 100,000 Durable Object requests and 13,000 GB-seconds a day. By our estimate that is far more than family use: at the usual 128 MB per room, roughly 28 hours of racing a day. If a limit is reached, rooms stop until 00:00 UTC; nothing is charged. *Ride alone* does not use rooms.

Sources: [Git builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [preview addresses](https://developers.cloudflare.com/changelog/post/2025-07-23-workers-preview-urls/)

## What the server keeps
Since version 4 a group's room keeps its careers in the Durable Object's storage (`docs/SPEC-4.md`): numbers only, a few kilobytes for a family. It was already declared with storage, so `wrangler.jsonc` did not change and Cloudflare can still roll back to an older version. An older version does not look at the careers; they are there again when the newer one is back.
