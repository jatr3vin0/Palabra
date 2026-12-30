#!/usr/bin/env bash
# The page "there is a new version" (scripts/pwa/update.js) in the engine of an old iPhone:   bash quality/suites/old-update.sh <finished site inside the repository>
# The next version is made out here, because the old container has only an old node. What needs Chromium (a phone without room) stays in the check update-page.
set -euo pipefail; cd "$(dirname "$0")/../.."; B=$(realpath "${1:?finished site}"); export NEXT="$B-next" BUILD="$B" ONLY="${ONLY:-ask,voice,load,broken,wrong,late,back,same}"
trap 'rm -rf "$NEXT"' EXIT; bash scripts/inspect/test-4/next.sh "$B" "$NEXT"; bash quality/old-engine.sh scripts/inspect/update-page.cjs
