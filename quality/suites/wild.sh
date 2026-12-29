#!/usr/bin/env bash
# Wild fingers on four phones side by side, four minutes each: a small one, a big one, sideways, at the beginning, in the middle and near the end of the road.   bash quality/suites/wild.sh <results folder>
set -u; mkdir -p "$1"; n=0; bad=0; pids=()
for a in "393x750 240 1 1" "741x323 240 2 8" "320x568 240 3 20" "430x932 240 4 35"; do n=$((n + 1)); SHOTS="$1" node scripts/inspect/wild-fingers.cjs $a > "$1/$n.txt" 2>&1 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p" || bad=1; done
for i in 1 2 3 4; do grep -v "^$" "$1/$i.txt" | head -20; [ -s "$1/$i.txt" ] || { echo "FAULT phone $i said nothing"; bad=1; }; done
exit $bad
