#!/usr/bin/env bash
# From repository root. No voice generation or writes to the baseline report.
set -eu
T=scripts/inspect/test-1
L=$T/local
mkdir -p "$L"
bun scripts/check-words.ts
TZ=UTC bun "$T/credit-repair.ts"
bun "$T/visual-guards.ts"
python3 "$T/shortcut-repair.py"
bun "$T/follow-up.ts"
TZ=UTC LEARNING_OUT="$L/learning.json" bun "$T/learning.ts"
bun scripts/sim-srs.ts > "$L/srsfinal.log"
bun "$T/access.ts"
bun "$T/associations.ts"
printf '{"extends":"../../../../tsconfig.json","include":["../../../../src/quest/**/*","../../../../src/vite-env.d.ts"]}\n' > "$L/tsconfig.json"
node_modules/.bin/tsc -p "$L/tsconfig.json"
echo "SUITE COMPLETE"
