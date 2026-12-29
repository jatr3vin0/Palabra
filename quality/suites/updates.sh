#!/usr/bin/env bash
# From the real older programs (v02 to v07, built out of the history) to today's, and from today's to the next one.   bash quality/suites/updates.sh <finished build> <results folder>
set -eu; cd "$(dirname "$0")/../.."; W=$(realpath -m "${QUALITY_DIR:-.quality}"); O=$(realpath -m "$2"); OLD=${OLD:-$W/old}; T=scripts/inspect/test-4
[ -d "$OLD/v07" ] || { for c in da8a8478d 880ab66db bad083754 272cfa746 01af6d6ba e495c3eb4; do git cat-file -e $c^{commit} 2>/dev/null || { echo "the history is not here: git fetch --unshallow origin"; exit 9; }; done; bash $T/old-builds.sh "$OLD" > "$O/old-builds.txt" 2>&1; }
bash $T/next.sh "$1" "$O/next" > "$O/next.txt" 2>&1; BUILD="$1" PWA="$OLD" NEXT="$O/next" node $T/updates.cjs
