#!/usr/bin/env bash
# next.sh <built site> <folder>: the same program once more as if it were the NEXT build (other names, other service worker), so the way from today's program to the next one can be tried.
set -euo pipefail; D="$(cd "$1" && pwd)"; N="$2"; rm -rf "$N"; cp -al "$D" "$N"
for f in "$N"/assets/quest-*.js "$N"/assets/road.gen-*.js; do b=$(basename "$f" .js); { cat "$f"; echo "/* next */"; } > "$N/assets/${b}N.js"; rm "$f"; echo "$b"; done > "$N/.names"
# Bash 3.2 on macOS can take longer than the entire browser test to substitute
# names in a multi-megabyte bundle. Replace literal bytes, breaking hard links
# before writing so today's installed copy stays untouched.
python3 - "$N/.names" "$N"/assets/*N.js "$N/index.html" <<'PY'
from pathlib import Path
import sys
manifest = Path(sys.argv[1])
names = manifest.read_bytes().splitlines()
for path in map(Path, sys.argv[2:]):
    data = path.read_bytes()
    for name in names:
        data = data.replace(name + b'.js', name + b'N.js')
    path.unlink()
    path.write_bytes(data)
manifest.unlink()
PY
for f in index.html sw.js app.webmanifest; do cp "$N/$f" "$N/$f.x"; rm "$N/$f"; mv "$N/$f.x" "$N/$f"; done
python3 - "$N/index.html" <<'P'
import re,sys
p=sys.argv[1]; s=open(p).read(); s=re.sub(r'\s*<link rel="manifest"[^>]*>\s*<script>/\* The page keeps.*?</script>','',s,flags=re.S); open(p,'w').write(s)
P
bash "$(cd "$(dirname "$0")" && pwd)/../../pwa/add.sh" "$N"
