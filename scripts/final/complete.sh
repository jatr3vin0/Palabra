#!/usr/bin/env bash
# THE COMPLETE CHECK (final review, 29 Dec 2026). One list, so that nothing can be left out: scripts/sim-engine.ts was red for a day because it stood in no list.
#   bash scripts/build-static.sh; bash scripts/final/complete.sh <results folder> [part ...]      parts: logic workers worker2 updates app games roads voice (none = all; several shells may run different parts at the same time)
#   It serves a COPY of dist-quest (so a new build cannot change what is being tested) on QUEST_PORT (8162) and writes one line per check to <results folder>/log: "name exit N". Everything must be 0.
#   No WebKit on this machine: NODE_OPTIONS="-r $PWD/scripts/final/chromium-for-webkit.cjs" lets the tests that ask for it use Chromium (say so in the report).
#   PATHS=<checkout of the road branch> for the two checks that read the road source.
set -u; cd "$(dirname "$0")/../.."; R=$(realpath -m "${1:?results folder}"); shift; mkdir -p "$R"; P=${QUEST_PORT:-8162}; export TZ=UTC NODE_PATH=${NODE_PATH:-$(npm root -g)} QUEST_URL=http://127.0.0.1:$P/ CHROMIUM=1 ENGINES=chromium CHROME=${CHROME:-/usr/bin/chromium}
[ -d "$R/site" ] || cp -r dist-quest "$R/site"; export BUILD="$R/site"
cmp -s dist-quest/index.html "$R/site/index.html" || { echo "$R holds the results of ANOTHER build: take a new folder"; exit 2; }
curl -sf -o /dev/null "$QUEST_URL" || { (cd "$R/site" && exec python3 -m http.server "$P" --bind 127.0.0.1 >/dev/null 2>&1) & sleep 1; }
curl -sf -o /dev/null http://127.0.0.1:8215/ || { (cd dist-quest && exec python3 -m http.server 8215 --bind 127.0.0.1 >/dev/null 2>&1) & sleep 1; } # worker 4B's proofs compare the served program with dist-quest
say() { echo "$*" >> "$R/log"; }; one() { local n=$1; shift; mkdir -p "$R/$n"; SHOTS="$R/$n" OUT="${OUTDIR:-$R/$n}" timeout "${LIMIT:-900}" "$@" > "$R/$n.txt" 2>&1; say "$n exit $?"; }
I=scripts/inspect
logic() { # the teaching rules and the shop of rewards, without a browser
  one types node_modules/.bin/tsc -p . --noEmit; one words bun scripts/check-words.ts
  for f in engine srs engage family guess journey scenarios; do one sim-$f bun scripts/sim-$f.ts; done
  one after-the-end bun $I/after-the-end.ts; one bank bun scripts/qa/backpack-bank.cjs; one signs bun $I/road-signs.cjs; one ghost-cards bun scripts/final/ghost-cards.mts; one word-check python3 scripts/vocab/build5000/word_check.py --strict; }
workers() { # what the five workers proved, proved again on the joined game
  one w1-suite bash $I/test-1/check-repairs.sh; one w4-heal bun $I/test-4/heal.ts; one w4b-suite bash $I/test-4b/repair/suite.sh; one w4b-integration bun $I/test-4b/repair/integration.mts; one w3-rules bun $I/test-3/rules.cjs
  mkdir -p $I/test-1/local $I/test-3/.work; for f in exam-repair resume replay-repair; do CAPTURE=1 one w1-$f node $I/test-1/$f.cjs; done
  one w3-stress node $I/test-3/stress.cjs; for s in family title town navigation games movement review golden loss exam; do WIDTHS=375,667,640 one w3-$s node $I/test-3/repairs.cjs $s; done; SILENT=1 one w3-road node $I/test-3/repairs.cjs road; one w3-papers node $I/test-3/papers.cjs
  for f in storage damaged players clock-rewards transactions prefix network first-ten more turned fewwords performance; do one w4-$f node $I/test-4/$f.cjs; done; for s in 27 34; do SEEDS=$s-$((s + 6)) LEN=40 one w4-combined$s node $I/test-4/combined.cjs; done
  T=$I/test-4b/repair; OUTDIR="$R/w4b"; export OUTDIR; mkdir -p "$OUTDIR"; for f in second/rollback second/through second/correction second/placement repair/return repair/end second/finishSet calendar dailyGear held identity second/loss second/rescue; do one w4b-${f#*/} bash $T/run.sh $f.cjs; done; one w4b-exam bash $T/run.sh exam.mts
  PLAN='[[0,0,211],[1,0,218],[0,1,225]]' OUTPUT=finalRestore one w4b-finalRestore bash $T/run.sh second/rollback.cjs
  OUTPUT=direct PLANS='[[0,2340,true,165,"direct"],[0,240,true,169,"direct"],[0,2370,true,171,"direct"],[0,2400,true,178,"direct"]]' one w4b-lateStore bash $T/run.sh second/lateStore.cjs
  for g in rollback finalRestore input end chest wins direct gear; do one w4b-gate-$g bash -c "cd '$OUTDIR' && node '$PWD/$T/check.cjs' $g"; done; unset OUTDIR; }
worker2() { # worker 2's own checks: nothing under the thumbs, every notice readable, the spent piece flashes, both bars of the race
  T=$I/test-2; mkdir -p "$R/w2"; w2() { local n=$1 f=$2; shift 2; one w2-$n node $T/$f.cjs "$@"; }
  w2 fuse fuse; w2 notices notices; w2 long-card long-card; w2 margins margins; EXTENDED=1 w2 margins-extended margins; EXTENDED=1 OUTER=1 w2 margins-outer margins; EXTENDED=1 OUTER=1 PULSE=1 w2 margins-pulse margins carrera zona invasores; w2 reach reach
  LEVELS=4 w2 first-row first-row rayo invasores simon zona bloques escuadron neon; PHOTO=1 w2 contact contact aventura; w2 ferry ferry; REPEAT=1 w2 lock lock; w2 rails rails; w2 edge edge serpiente bombas buscaminas empuja
  SIZES=375x560,320x525,360x640,741x323 w2 plate-touch plate-touch misiles burbujas selva modulo; w2 evade evade; w2 glow glow defensor justa selva; w2 guard-frame guard-frame; w2 road-guard road-guard; w2 race race; w2 staged-tap staged-tap defensor simon gemas burbujas; }
updates() { # from the real older programs v02 to v07 to today's, with and without signal. OLD=<folder with the old builds> (scripts/inspect/test-4/old-builds.sh)
  [ -d "${OLD:-}" ] || { say "w4-updates exit 99 (OLD is not set)"; return; }; bash $I/test-4/next.sh "$BUILD" "$R/next" > "$R/next.txt" 2>&1; PWA=$OLD NEXT="$R/next" one w4-updates node $I/test-4/updates.cjs; }
app() { # every page, every screen size, no signal, several children, updates
  one all-pictures node $I/all-pictures.cjs; one lesson-cards node $I/lesson-cards.cjs; one way-out node $I/way-out.cjs; one road-bar bun $I/road-bar.cjs
  for f in little-lesson backpack-guards backpack-watch result-screen; do LIMIT=1500 one $f node scripts/qa/$f.cjs; done; for f in keep players full-phone helping-hand clock dark-page silent-lesson; do one $f node $I/$f.cjs; done
  for k in 0 14 30 39 40; do one no-signal$k node $I/no-signal.cjs $k; done; for k in 1 20 40; do one campfire$k node $I/campfire.cjs $k; done; for f in armory network; do one family-$f node $I/family/$f.cjs "$R/family-$f"; done; one wire node $I/family/wire-retry.cjs "$R/wire"; one cue node $I/family/train-cue.cjs "$R/cue"
  one pwa node $I/pwa.cjs "$BUILD" 8216; one new-recording node $I/new-recording.cjs "$BUILD"; one exam-look node $I/exam-look.cjs; one chest-look node scripts/final/chest-look.cjs
  LIMIT=3000 one backpack-paths node scripts/qa/backpack-paths.cjs; for V in p l; do VIEW=$V LIMIT=1500 one no-giveaway-$V node $I/no-giveaway.cjs; VIEW=$V LEVELS=1,2,3,4,5,6,7,8,9,10 LIMIT=1500 one plates-$V node $I/plates-clear.cjs; done
  LIMIT=1500 one turn-black node $I/turn-black.cjs $(ids); LIMIT=1500 one hud-full node $I/hud-full.cjs; LIMIT=1700 one blanked node $I/blanked.cjs; LIMIT=900 one memory node $I/memory.cjs; }
ids() { bun -e 'import {GAMES} from "./src/quest/games/index"; console.log(GAMES.map((g) => g.id).join(" "))' 2>/dev/null; }
games() { # all ten levels of all 55 games, upright and sideways: 550 + 550, with every case of the contract
  mkdir -p "$R/ten"; for V in ${VIEWS:-p l}; do for g in ${GAMES_:-$(ids)}; do VIEW=$V LEVELS=1-10 timeout 900 node scripts/qa/game-contract.cjs "$g" > "$R/ten/$g-$V.log" 2>&1; a=$(grep -c '"pass":true' "$R/ten/$g-$V.log"); b=$(grep -c '"pass":false' "$R/ten/$g-$V.log"); [ "$b" = 0 ] && [ "$a" -gt 40 ] && x=0 || x=1; say "game-$g-$V exit $x ($a passed, $b failed)"; done; done; }
roads() { # the 40 paths, walked by the family's thumb from start to finish, both ways
  mkdir -p "$R/roads"; for Z in ${SIZES:-393x750 741x323}; do seq 40 | xargs -P "${LANES:-3}" -I{} sh -c "OUT='$R/roads' timeout 300 node scripts/final/road.cjs {} $Z 0.15 1 > '$R/roads/{}-$Z.txt' 2>&1; grep -q ' WON ' '$R/roads/{}-$Z.txt'; echo \"road-{}-$Z exit \$?\" >> '$R/log'"; done; }
voice() { one voice-check python3 scripts/voice-check.py --strict; }
for part in ${@:-logic workers worker2 updates app games roads voice}; do $part; done; say "END ${*:-everything}"
