#!/usr/bin/env bash
# Logical regressions. No browser, pre-built site, writes, or network.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export TZ=UTC CHECK=1
node scripts/inspect/learning/action-art.cjs
for test in actions deck evidence scheduling all forms exams challenge return probes inference; do
  node scripts/inspect/independent-b/run.cjs "../learning/$test"
  echo "ok $test"
done
echo "Learning checks complete"
