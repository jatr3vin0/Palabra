#!/usr/bin/env bash
# The real older programs v02 to v07, built from the history of this repository, for updates.cjs (final review, 29 Dec 2026).
#   bash scripts/inspect/test-4/old-builds.sh <folder>      then: OLD=<folder> node quality/run.mjs deep --only updates
set -u; cd "$(dirname "$0")/../../.."; R=$PWD; O=$(node -p 'require("path").resolve(process.argv[1])' -- "${1:?folder}"); mkdir -p "$O"; export ALLOW_MISSING_VOICE=1; bad=0
while read -r v c; do [ -d "$O/$v/assets" ] && continue; W="$O/src-$v"; git worktree add -f --no-checkout --detach "$W" "$c" -q || { bad=1; continue; }
  cd "$W"; git sparse-checkout set --no-cone '/*' '!/docs' '!/src-art' '!/data-src' > /dev/null; git checkout -q; ln -s "$R/node_modules" node_modules
  timeout 300 bash scripts/build-static.sh > "$O/$v.log" 2>&1
  if [ -f dist-quest/index.html ]; then mkdir -p "$O/$v"; for x in index.html assets sw.js _headers app.webmanifest hero; do [ -e "dist-quest/$x" ] && cp -r "dist-quest/$x" "$O/$v/"; done; echo "$v ok"; else echo "$v NOT BUILT: $(tail -1 "$O/$v.log")"; bad=1; fi
  cd "$R"; git worktree remove --force "$W"
done <<'L'
v02 da8a8478d
v03 880ab66db
v04 bad083754
v05 272cfa746
v06 01af6d6ba
v07 e495c3eb4
L
exit $bad
