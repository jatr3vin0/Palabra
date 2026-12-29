#!/usr/bin/env bash
# One browser at a time. Preserve failures without interrupting independent groups.
set -u
cd "$(dirname "$0")/../../.."
: "${OUT:?Set OUT to a new results directory}"
export QUEST_URL="${QUEST_URL:-http://127.0.0.1:8212/}"
root="$OUT"
mkdir -p "$root"
rows=(invasores rayo zona bloques columnas gemas pildoras simon escuadron neon escalada defensor meteoros)
affected=("${rows[@]}" campanas justa nieve pompas excava comecocos laberinto ciempies hamburguesa arcoiris piramide aviones calle empuja misiles burbujas selva modulo bombas serpiente aventura capsulas buscaminas carriles barriles tuberias comando)
failed=0
function recordResult() {
  echo "$1=$2" | tee -a "$root/results.txt"
  if (( $2 )); then failed=1; fi
  date -u
}
function checkGame() {
  local file="$1"
  shift
  local folder="$root/round-$round/$file"
  mkdir -p "$folder"
  OUT="$folder" node "scripts/inspect/test-2/$file.cjs" "$@" >"$folder/check.jsonl"
  recordResult "round-$round/$file" "$?"
}
if [[ -z ${ROUNDS_ONLY:-} ]]; then
  mkdir -p "$root/hud" "$root/text"
  OUT="$root/hud" node scripts/inspect/hud-full.cjs >"$root/hud/check.txt"
  recordResult "hud" "$?"
  for view in p l; do
    PHOTO="$root/text" LEVELS=4,7 VIEW="$view" node scripts/inspect/plates-clear.cjs "${rows[@]}" >"$root/text/$view.txt"
    recordResult "text-$view" "$?"
    BROWSER=webkit VIEW="$view" JOBS=1 LEVELS=7 node scripts/qa/tap-check.cjs "${affected[@]}" >"$root/tap-$view.txt"
    recordResult "tap-$view" "$?"
  done
fi
for round in 1 2; do
  checkGame fuse
  checkGame notices
  checkGame long-card
  checkGame margins
  checkGame reach
  LEVELS=4 checkGame first-row rayo invasores simon zona bloques escuadron neon
  PHOTO=1 checkGame contact aventura
  checkGame ferry
  REPEAT=1 checkGame lock
  checkGame rails
  checkGame edge serpiente bombas buscaminas empuja
  SIZES=375x560,320x525,360x640,741x323 checkGame plate-touch misiles burbujas selva modulo
  checkGame evade
done
exit "$failed"
