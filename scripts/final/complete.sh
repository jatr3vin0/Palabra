#!/usr/bin/env bash
# This was the runner of the final review (29 Dec 2026). Every one of its parts is now a check of the permanent quality system: quality/README.md
echo "Use: node quality/run.mjs full   (or quick, deep; --only <name>). Old part -> new names:
  logic    types, words, word-check, sim-*, after-the-end, bank, signs, ghost-cards
  workers  *-w1, w1-*, w3-*, w4-*, journeys-*, rewards-*, updates
  worker2  w2-*
  app      the pages, keep, players, pwa, no-signal-*, campfire-*, screens-*, plates-*, …
  games    game-*      roads  road-*      voice  voice"
exit 2
