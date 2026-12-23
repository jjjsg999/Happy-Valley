# Happy-Valley: setup handoff (2026-12-23)

## State in one line
The cloud environment and repository are ready. The game is specified in `docs/SPEC.md`, and version 1 is ready to build from `docs/PLAN.md`.

## Repository
- URL: https://github.com/jjjsg999/Happy-Valley
- Branch: `main`. Start with `README.md`, which lists everything here
- Visibility: **public**, so commit no secrets or private data
- Push access: GitHub lists push permission and `git push --dry-run` succeeded. This file was added by the first push.
- Clone path in the setup session: `/home/user/happy-valley` (shallow clone)

## Cloud environment: `Happy-Valley`
- Personal Anthropic cloud environment, unrestricted network
- No setup script, environment variables, network secrets or saved repository list
- 4 CPUs, 15 GB RAM, no swap, about 60 GB free disk
- Python 3.13, Node 22, Go 1.27, Rust 1.97, Java 21, Ruby 3.3, PHP 8.3
- git, uv, pnpm, bun, Maven, gcc, make, cmake, jq, ripgrep, psql, redis-server
- Docker works, but the daemon must be started first (`dockerd &`)

## Known limits
- `gh auth status` reports an invalid token. Use `git` for clone and push; `gh` commands may fail.
- A new session needs this repository selected (or attached) when it starts.
- Files that are not pushed are lost when the cloud container is reclaimed.

## Decided since
- **Project:** a horse racing game for 1 to 4 phones in one shared race. See `docs/SPEC.md`.
- **Stack:** Three.js in the browser, a Cloudflare Worker with Durable Objects for the race rooms, plain JavaScript, Vite.
- **Done means:** `npm run verify` passes everything listed in `docs/PLAN.md`.

## Still open
- Whether the repository stays public.
- Connecting Cloudflare to the repository. See `docs/DEPLOY.md`.
