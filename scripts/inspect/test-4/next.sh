#!/usr/bin/env bash
# next.sh <built site> <folder>: the same program once more as if it were the NEXT build (other names, other service worker), so the way from today's program to the next one can be tried.
set -euo pipefail; D="$(cd "$1" && pwd)"; N="$2"; rm -rf "$N"; cp -al "$D" "$N"
for f in "$N"/assets/quest-*.js "$N"/assets/road.gen-*.js; do b=$(basename "$f" .js); { cat "$f"; echo "/* next */"; } > "$N/assets/${b}N.js"; rm "$f"; echo "$b"; done > "$N/.names"
for f in "$N"/assets/*N.js "$N/index.html"; do t=$(cat "$f"; echo x); while read -r b; do t="${t//$b.js/${b}N.js}"; done < "$N/.names"; rm "$f"; printf %s "${t%x}" > "$f"; done; rm "$N/.names"
for f in index.html sw.js app.webmanifest; do cp "$N/$f" "$N/$f.x"; rm "$N/$f"; mv "$N/$f.x" "$N/$f"; done
python3 - "$N/index.html" <<'P'
import re,sys
p=sys.argv[1]; s=open(p).read(); s=re.sub(r'\s*<link rel="manifest"[^>]*>\s*<script>/\* The page keeps.*?</script>','',s,flags=re.S); open(p,'w').write(s)
P
bash "$(cd "$(dirname "$0")" && pwd)/../../pwa/add.sh" "$N"
