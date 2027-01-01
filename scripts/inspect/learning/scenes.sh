#!/usr/bin/env bash
# Against an isolated static Quest site. Pass a private receipts folder.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export TZ=UTC CHECK=1 FULL=1 SEED="${SEED:-941}"
export LEARNING_OUTPUT="${1:-$(mktemp -d)}/"
mkdir -p "$LEARNING_OUTPUT"
D=scripts/inspect/independent-b
for test in early reveal cues action-clips cargo commands render; do
  node "scripts/inspect/learning/$test.cjs"
  echo "ok $test"
done
node "$D/retake.cjs"
node "$D/retake.cjs" --green-only
node "$D/retake.cjs" --overlap
CELLS='^(carrera/6/1/(fast|late)|flipper/6/1/(fast|tap|late)|bandejas/6/1/(slip|fast))$' SEED=101 RECEIPT=motor.json node "$D/motor.cjs" 6
CELLS='^(flipper/(1|6|10)/1/cue|carrera/10/1/fast|bandejas/10/1/slip)$' SEED=6703 RECEIPT=additional.json node "$D/motor.cjs" 3 --explicit
node scripts/inspect/learning/outcomes.cjs
echo "Learning scenes complete"
