# Putting Palabra on a web address (Cloudflare Pages)

**Use Cloudflare Pages** (not Workers). The game is a fully static page: HTML, code, paintings, music and 11,000+ recorded clips.
There is **no server, no database and no API**, so no bindings (D1 / KV / R2) are needed. Progress is saved in the player's browser (`localStorage`), with the two safety copies and the file/code copies described in the bible (§3, "saves").

**The address: https://palabra-f4g.pages.dev** (since 30 Dec 2026; `NODE_USE_ENV_PROXY=1 node scripts/inspect/live.mjs https://palabra-f4g.pages.dev dist-quest`: 14 looks, 0 faults).

## The project (done on 30 Dec 2026 by the owner: it needs his Cloudflare account)
Workers & Pages → Create application → **Pages** → **Connect to Git** → GitHub → repo `jatr3vin0/Palabra` → Begin setup. (A project made by uploading files can never be joined to GitHub later: always take Connect to Git.)
From then on nobody has to do anything: every push to `master` appears at the address some minutes later.

| Setting | Value |
|---|---|
| Project name | any free name (it becomes `<name>.pages.dev`); do not reuse an existing project |
| Production branch | `master` (the owner approved the merge on 30 Dec 2026) |
| Framework preset | None |
| **Build command** | `bash scripts/build-static.sh` |
| **Build output directory** | `dist-quest` |
| Root directory | *(leave blank)* |
| Environment variables | none needed. The build image brings node 22 and bun 1.4.4, the versions the checks use |
| After the first build: Settings → Builds → Branch control | Preview branches: **None**, else every push of a worker to any branch builds the game again (500 builds a month are free) |

Cloudflare installs the dependencies itself (`bun.lock` → bun). An own address (for example palabra.app) is added under *Custom domains*.
**The address must not change afterwards:** the browser keeps the players' progress per address, and the icon on the home screen points to it.

## Size (measured 30 Dec 2026)
14,860 files (20,000 allowed on the free plan), 308 MB in all, biggest single file 4.6 MB (25 MiB allowed). The check `web-address` turns red from 19,000 files on. Voices 177 MB, paintings 90 MB, music 23 MB, code 4 MB.
**Traffic:** a project without Functions (ours has none) has free and unlimited requests for its files, so a family of 15 players is no question. The "10 GB free" of Cloudflare belongs to its storage service R2, which this game does not use (asked by the owner, 30 Dec 2026).
A player does not load all that: only what his screen, road or game needs (measured by `scripts/inspect/slow.cjs`).

## What the build does
`scripts/build-static.sh` → `vite build -c vite.quest.config.ts` (entry `quest.html`, becomes `index.html`), copies `public/` (voice-clips, hero, pictos, music, sfx, icons), and writes
- `_headers`: assets with a hash in their name are kept for a year; clips, paintings and music are kept but asked again, so **a better recording reaches every player**; `index.html`, `sw.js`, `app.webmanifest` and the clip list are always fresh;
- `404.html`: without it Cloudflare answers every missing file with the start page and "200 all right" (F-46);
- `app.webmanifest` + `sw.js`: the game can be put on the home screen and played without signal (checked by `scripts/inspect/pwa.cjs`).

## Before every release
`python3 scripts/voice-check.py --strict` must pass: every spoken line is one of our own recordings; there is no other voice to fall back on.
The names on the credits page (settings, ⓘ) must stay: check `credits`. `npm run check:full` must be green for exactly this version.

## After every release
`node scripts/inspect/live.mjs https://<name>.pages.dev dist-quest` looks at the real address: page, program, 40 recordings, the answer to a missing file. Then ten minutes on a real iPhone (`quality/HUMAN.md`, H05).
Something is wrong at the address: Cloudflare → the project → Deployments → an older one → "Rollback to this deployment". The progress of the players is not touched by it.

## Not for this project
The older full site (`bun run build`, `serve.ts`, Eldoria at `/adventure`) needs a server and is NOT what this project deploys.
