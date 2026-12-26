# Putting Palabra on a web address (Cloudflare Pages)

**Use Cloudflare Pages** (not Workers). The game is a fully static page: HTML, code, paintings, music and 11,000+ recorded clips.
There is **no server, no database and no API**, so no bindings (D1 / KV / R2) are needed. Progress is saved in the player's browser (`localStorage`), with the two safety copies and the file/code copies described in the bible (§3, "saves").

## The project (once, by the owner: it needs his Cloudflare account)
Workers & Pages → Create → **Pages** → **Connect to Git** → repo `jatr3vin0/Palabra`.

| Setting | Value |
|---|---|
| Project name | any free name (it becomes `<name>.pages.dev`); do not reuse an existing project |
| Production branch | `path-link` (the finished game) until the owner has approved the merge to `master`, then `master` |
| Framework preset | None |
| **Build command** | `bash scripts/build-static.sh` |
| **Build output directory** | `dist-quest` |
| Root directory | *(leave blank)* |
| Environment variable | `NODE_VERSION` = `20` |

Cloudflare installs the dependencies itself (`bun.lock` → bun). An own address (for example palabra.app) is added under *Custom domains*.
**The address must not change afterwards:** the browser keeps the players' progress per address, and the icon on the home screen points to it.

## Size (measured 26 Dec 2026)
About 14,100 files (20,000 allowed on the free plan), 295 MB in all, biggest single file under 3 MB (25 MiB allowed). Voices 177 MB, paintings 90 MB, music 23 MB, code 4 MB.
A player does not load all that: only what his screen, road or game needs (measured by `scripts/inspect/slow.cjs`).

## What the build does
`scripts/build-static.sh` → `vite build -c vite.quest.config.ts` (entry `quest.html`, becomes `index.html`), copies `public/` (voice-clips, hero, pictos, music, sfx, icons), and writes
- `_headers`: assets with a hash in their name are kept for a year; clips, paintings and music are kept but asked again, so **a better recording reaches every player**; `index.html`, `sw.js`, `app.webmanifest` and the clip list are always fresh;
- `app.webmanifest` + `sw.js`: the game can be put on the home screen and played without signal (checked by `scripts/inspect/pwa.cjs`).

## Before every release
`python3 scripts/voice-check.py --strict` must pass: every spoken line is one of our own recordings; there is no other voice to fall back on.
The credit line of the music (Kevin MacLeod, CC BY 4.0) must stay in the settings page.

## Not for this project
The older full site (`bun run build`, `serve.ts`, Eldoria at `/adventure`) needs a server and is NOT what this project deploys.
