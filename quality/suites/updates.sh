#!/usr/bin/env bash
# From the real older programs (v02 to v07, built out of the history) to today's, and from today's to the next one.   bash quality/suites/updates.sh <finished build> <results folder>
set -eu; full_commit() {
  case "$1" in
    da8a8478d) echo da8a8478d54c2af840590747cb2ce95d6f32a5b1 ;;
    880ab66db) echo 880ab66db652ccb7c4e7645a6a6bdb977f83a71a ;;
    bad083754) echo bad083754e6c0cfd8a05ce03f036be865b22c6cc ;;
    272cfa746) echo 272cfa746efccdd51c64480fc31362dbbb564cc7 ;;
    01af6d6ba) echo 01af6d6ba74066cfb424f5ec23ad856e86246a87 ;;
    e495c3eb4) echo e495c3eb46347353e8144610cb2e43b319fbcdef ;;
    *) return 1 ;;
  esac
}
cd "$(dirname "$0")/../.."; W=$(node -p 'require("path").resolve(process.argv[1])' -- "${QUALITY_DIR:-.quality}"); O=$(node -p 'require("path").resolve(process.argv[1])' -- "$2"); OLD=${OLD:-$W/old}; T=scripts/inspect/test-4
[ -d "$OLD/v07" ] || { for c in da8a8478d 880ab66db bad083754 272cfa746 01af6d6ba e495c3eb4; do git cat-file -e $c^{commit} 2>/dev/null || git fetch -q --depth 1 origin $(git rev-parse -q --verify $c || full_commit "$c") || { echo "the history is not here: git fetch --unshallow origin"; exit 9; }; done; bash $T/old-builds.sh "$OLD" > "$O/old-builds.txt" 2>&1; }
bash $T/next.sh "$1" "$O/next" > "$O/next.txt" 2>&1; # OLD enables the save migrations. PWA alone enables only the worker updates.
BUILD="$1" OLD="$OLD" PWA="$OLD" NEXT="$O/next" SHOTS="$O" node $T/updates.cjs
# A normal run must leave its ledger beside its own output.
if [ -z "${ONLY:-}" ] && [ ! -s "$O/updates.json" ]; then echo "Missing update ledger" >&2; exit 1; fi
