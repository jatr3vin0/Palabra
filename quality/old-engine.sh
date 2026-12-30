#!/usr/bin/env bash
# A test in the engine of an old iPhone (WebKit of iOS 15.4, from the container of Playwright 1.22):   bash quality/old-engine.sh scripts/inspect/old-phone.cjs first
# Needs docker (it is there on GitHub). Without docker: OLD_ROOT=<folder with the unpacked container, the repository mounted at /gr and playwright-core 1.22 at /old/node_modules>.
set -euo pipefail; cd "$(dirname "$0")/.."; V=1.22.0
for n in BUILD NEXT; do [ -z "${!n:-}" ] || export "$n=${!n/#"$PWD"//gr}"; done # a finished site inside the repository: in there it lies under /gr
RUN='cd /gr && exec node -r ./quality/old-engine.cjs -r ./quality/direct.cjs "$@"'
if [ -n "${OLD_ROOT:-}" ]; then exec chroot "$OLD_ROOT" env -i PATH=/usr/bin:/bin HOME=/root PLAYWRIGHT_BROWSERS_PATH=/ms-playwright QUEST_URL="${QUEST_URL:-}" SHOTS="${SHOTS:-}" ONLY="${ONLY:-}" BUILD="${BUILD:-}" NEXT="${NEXT:-}" PORT4="${PORT4:-}" OLD_PLAYWRIGHT="${OLD_PLAYWRIGHT:-}" bash -c "$RUN" _ "$@"; fi
docker info > /dev/null 2>&1 || { echo "the engine of the old iPhone needs docker on this computer"; exit 4; }
D="${TMPDIR:-/tmp}/palabra-old-$V"; if [ ! -d "$D" ]; then T=$(mktemp -d "$D.XXXX"); npm i --silent --no-save --ignore-scripts --prefix "$T" "playwright-core@$V" > /dev/null; mv -T "$T" "$D" 2> /dev/null || rm -rf "$T"; fi
exec docker run --rm --init --network host --ipc host -v "$PWD":/gr:ro -v "$D":/old:ro -e QUEST_URL -e ONLY -e BUILD -e NEXT -e PORT4 "mcr.microsoft.com/playwright:v$V-focal" bash -c "$RUN" _ "$@"
