#!/usr/bin/env bash
# THE voice pipeline — run this after adding or changing any spoken line (src/quest/spoken.ts, corpus.ts, words, dialogue…).
#   1. gen-voice-clips.ts   corpus -> manifest + a quick Kokoro "draft" clip for every NEW line (also the length prior for F5)
#   2. f5_clips.py          every line not yet F5-verified is spoken by F5 (Alex reference voice) and checked with Whisper
#   3. f5_install.py        verified clips go into public/voice-clips, state in f5-state.json
#   4. voice-check.py       fails if any line is missing, silent, or not F5-verified
# Env: SHARDS=2 THREADS=2 (parallel workers). See docs/VOICE.md.
set -e
cd "$(dirname "$0")/.."
export HF_HUB_DISABLE_XET=${HF_HUB_DISABLE_XET:-1}
bun scripts/gen-voice-clips.ts
bash scripts/voice-f5/setup.sh
mkdir -p .voice-f5-out
SHARDS=${SHARDS:-2}; THREADS=${THREADS:-2}; pids=()
for ((k=0; k<SHARDS; k++)); do
  .venv-f5/bin/python scripts/voice-f5/f5_clips.py --manifest public/voice-clips/manifest.json --orig public/voice-clips --out .voice-f5-out \
    --state public/voice-clips/f5-state.json --shard $k/$SHARDS --threads $THREADS & pids+=($!)
done
for p in "${pids[@]}"; do wait $p; done
.venv-f5/bin/python scripts/voice-f5/f5_install.py --out .voice-f5-out
python3 scripts/voice-check.py --strict
