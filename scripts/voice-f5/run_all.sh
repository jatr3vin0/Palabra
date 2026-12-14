#!/usr/bin/env bash
# Supervisor: runs the F5 workers until every line is done, restarting them if the machine/sandbox interrupts them, and installing
# the verified clips every few minutes so nothing is lost. Used by scripts/voice.sh for big runs.
#   SHARDS=2 THREADS=2 bash scripts/voice-f5/run_all.sh <python> <out-dir>
set -u
cd "$(dirname "$0")/../.."
PY=${1:-.venv-f5/bin/python}; OUT=${2:-.voice-f5-out}; SHARDS=${SHARDS:-2}; THREADS=${THREADS:-2}
export HF_HUB_DISABLE_XET=${HF_HUB_DISABLE_XET:-1}
mkdir -p "$OUT"
while true; do
  pids=()
  for ((k=0; k<SHARDS; k++)); do
    $PY scripts/voice-f5/f5_clips.py --manifest public/voice-clips/manifest.json --orig public/voice-clips --out "$OUT" \
      --state public/voice-clips/f5-state.json --skip-fallback --shard $k/$SHARDS --threads $THREADS >> "$OUT/worker-$k.log" 2>&1 & pids+=($!)
  done
  ( while kill -0 "${pids[0]}" 2>/dev/null; do sleep 600; $PY scripts/voice-f5/f5_install.py --out "$OUT" >> "$OUT/install.log" 2>&1; done ) &
  for p in "${pids[@]}"; do wait $p; done
  $PY scripts/voice-f5/f5_install.py --out "$OUT" >> "$OUT/install.log" 2>&1
  # finished when a pass finds nothing left to do
  if grep -q "^done 0 clips" "$OUT/worker-0.log" 2>/dev/null && tail -n 3 "$OUT/worker-0.log" | grep -q "^done 0 clips"; then echo "all lines done"; break; fi
  sleep 5
done
