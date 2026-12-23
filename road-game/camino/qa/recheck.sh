#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
for game in $(seq -w 1 "${1:-40}");do
  echo "Game $game"
  for t in full 'full.mjs --first' profiles passage;do
    if [[ "$t" = *--first ]]; then node "qa/$game/full.mjs" --first
    elif test -e "qa/$game/$t.mjs"; then node "qa/$game/$t.mjs"
    fi
  done
done
