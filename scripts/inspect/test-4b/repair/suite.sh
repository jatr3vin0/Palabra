#!/usr/bin/env bash
# Run from the repository root after building. Browser evidence is generated
# separately so a movement or load failure does not suppress other checks.
set -euo pipefail
export TZ=UTC OUT=${OUT:-$(mktemp -d /tmp/palabra4b.XXXXXX)}
P=scripts/inspect/test-4b/repair
for x in victory learning album; do bun "$P/$x.mts"; done
bash "$P/run.sh" second/credit.mts second/transfer.mts second/journey.mts second/examDebt.mts second/sets.mts second/catalog.mts second/orders.mts
node "$P/check.cjs" learning catalog
