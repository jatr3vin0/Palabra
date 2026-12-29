#!/usr/bin/env bash
# Worker 4B's played proofs, one after the other in one folder: the "gates" at the end read what the others have written and compare it with the rules.
#   bash quality/suites/rewards.sh <results folder>      needs the program at QUEST_URL and the same folder at 127.0.0.1:8215 (quality/run.mjs does both)
set -u; cd "$(dirname "$0")/../.."; O=$(realpath -m "${1:?results folder}"); T=scripts/inspect/test-4b; mkdir -p "$O"; export OUT="$O"; bad=0
one() { local n=$1; shift; if timeout 600 "$@" > "$O/$n.txt" 2>&1; then echo "ok   $n"; else bad=1; echo "BAD  $n (ended with $?): $(grep -m1 'Error' "$O/$n.txt" | cut -c1-200)"; fi; }
for f in second/rollback second/through second/correction second/placement repair/return repair/end second/finishSet calendar dailyGear held identity second/loss second/rescue; do one "${f#*/}" bash $T/repair/run.sh $f.cjs; done; one exam bash $T/repair/run.sh exam.mts
PLAN='[[0,0,211],[1,0,218],[0,1,225]]' OUTPUT=finalRestore one finalRestore bash $T/repair/run.sh second/rollback.cjs
OUTPUT=direct PLANS='[[0,2340,true,165,"direct"],[0,240,true,169,"direct"],[0,2370,true,171,"direct"],[0,2400,true,178,"direct"]]' one lateStore bash $T/repair/run.sh second/lateStore.cjs
for g in rollback finalRestore input end chest wins direct gear; do one "gate-$g" bash -c "cd '$O' && node '$PWD/$T/repair/check.cjs' $g"; done
exit $bad
