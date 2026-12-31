#!/usr/bin/env bash
# The page is loaded again and the browser loses the request, for certain and in every moment of an update.   bash quality/suites/reload.sh <finished build> <results folder>
set -eu; cd "$(dirname "$0")/../.."; O=$(node -p 'require("path").resolve(process.argv[1])' -- "$2"); mkdir -p "$O"; bash scripts/inspect/test-4/next.sh "$1" "$O/next" > "$O/next.txt" 2>&1
BUILD="$1" NEXT="$O/next" SHOTS="$O" node scripts/inspect/test-4/reload-in-update.cjs; rm -rf "$O/next"
