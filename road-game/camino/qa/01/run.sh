#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
node build.mjs
node qa/01/contacts.mjs
node qa/01/boundaries.mjs
node qa/01/passage.mjs
node qa/01/words.mjs >/tmp/g1words
node qa/01/profiles.mjs
node qa/01/full.mjs
node qa/01/full.mjs --first
node tests/yard.mjs
TEST_ARMOR=full node tests/yard.mjs
node journeys/01.mjs
node journeys/impacts.mjs
for t in qa/01/mobile journeys/main-touch journeys/dye-touch journeys/steer journeys/fuse journeys/crossing journeys/door journeys/rojo; do node "$t.cjs";done
DIR=/tmp/finalTimed node qa/01/visual.cjs
END=1 FLAT=1 node journeys/verify-ui.cjs
python qa/01/report.py
node qa/01/check-report.cjs
