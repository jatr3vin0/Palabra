#!/usr/bin/env bash
# Build the quest-only static site into dist-quest/ (host it anywhere: Cloudflare Pages, Netlify, GitHub Pages…).
set -euo pipefail
cd "$(dirname "$0")/.."
# works with bun or plain npm/node (Cloudflare Pages build images)
if command -v bunx >/dev/null 2>&1; then RUN="bunx"; else RUN="npx --no-install"; fi
# The standard: every word has a picture and a spoken clip (docs/VOICE.md). Fails the build otherwise.
if command -v bun >/dev/null 2>&1; then bun scripts/check-words.ts; else echo "(bun not found: skipping the word check)"; fi
# Verification builds stay separate from the supplied --site artifact.
D=dist-quest
if [[ ${1:-} == --quality ]]; then D=$(mktemp -d .quality/build-XXXXXXXX); fi
$RUN vite build -c vite.quest.config.ts --outDir "$D"
mv "$D/quest.html" "$D/index.html"
cp -r public/voice-clips public/icons public/hero public/pictos public/sfx public/music public/favicon.png "$D/"
# Cloudflare Pages: long cache for the hashed bundle and the (immutable, hash-named) voice clips; always-fresh html + manifest
cat > "$D/_headers" <<'H'
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/voice-clips/manifest.json
  Cache-Control: no-cache
# A recording keeps its name when it is made again: the phone asks every day whether there is a better one (and plays the one it has meanwhile).
/voice-clips/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/hero/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/pictos/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/sfx/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/music/*
  Cache-Control: public, max-age=2592000
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
H
# Without this page Cloudflare answers every missing file with the start page and "200 all right": an update that is only half there would look whole. A mistyped address leads to the game.
echo '<!doctype html><html lang="es"><head><meta charset="utf-8" /><title>Palabra</title><meta http-equiv="refresh" content="0;url=/" /></head><body style="background:#0f172a"></body></html>' > "$D/404.html"
# The app on the home screen, also without signal (scripts/pwa): only this build has it, not the private link and not the test builds.
bash scripts/pwa/add.sh "$D"
echo "built $D: $(find "$D" -type f | wc -l) files, $(du -sh "$D" | cut -f1)"

# Opt-in flight lab on its own preview origin. Never add its GPU code to the family's offline shell.
if [[ ${CF_PAGES_BRANCH:-} == codex-pacifico-3d || ${PACIFICO:-} == 1 ]]; then
  $RUN vite build -c pacifico/vite.config.ts
fi
