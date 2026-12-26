#!/usr/bin/env bash
# Build the quest-only static site into dist-quest/ (host it anywhere: Cloudflare Pages, Netlify, GitHub Pages…).
set -euo pipefail
cd "$(dirname "$0")/.."
# works with bun or plain npm/node (Cloudflare Pages build images)
if command -v bunx >/dev/null 2>&1; then RUN="bunx"; else RUN="npx --no-install"; fi
# The standard: every word has a picture and a spoken clip (docs/VOICE.md). Fails the build otherwise.
if command -v bun >/dev/null 2>&1; then bun scripts/check-words.ts; else echo "(bun not found: skipping the word check)"; fi
$RUN vite build -c vite.quest.config.ts
mv dist-quest/quest.html dist-quest/index.html
cp -r public/voice-clips public/icons public/hero public/pictos public/sfx public/music public/favicon.png dist-quest/
# Cloudflare Pages: long cache for the hashed bundle and the (immutable, hash-named) voice clips; always-fresh html + manifest
cat > dist-quest/_headers <<'H'
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/voice-clips/manifest.json
  Cache-Control: no-cache
/voice-clips/*
  Cache-Control: public, max-age=31536000, immutable
/index.html
  Cache-Control: no-cache
H
echo "built dist-quest: $(find dist-quest -type f | wc -l) files, $(du -sh dist-quest | cut -f1)"
