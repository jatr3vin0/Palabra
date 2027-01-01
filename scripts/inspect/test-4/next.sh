#!/usr/bin/env bash
# next.sh <built site> <folder>: the same program once more as if it were the NEXT build (other names, other service worker), so the way from today's program to the next one can be tried.
set -euo pipefail; D="$(cd "$1" && pwd)"; N="$2"; rm -rf "$N"; cp -al "$D" "$N"
for f in "$N"/assets/quest-*.js "$N"/assets/road.gen-*.js; do b=$(basename "$f" .js); { cat "$f"; echo "/* next */"; } > "$N/assets/${b}N.js"; rm "$f"; echo "$b"; done > "$N/.names"
# macOS Bash 3 takes minutes searching multi-megabyte bundles. Replace
# the same literal names in bytes, unlinking each hard link before writing.
python3 - "$N" <<'SUB'
from pathlib import Path
import sys
p=Path(sys.argv[1])
names=p/'.names'
# An unchanged bundle can already end in N.js. Only rewrite files we renamed.
renamed=names.read_text().splitlines()
for f in [*(p/'assets'/(b+'N.js') for b in renamed),p/'index.html']:
    data=f.read_bytes()
    for name in renamed:
        b=name.encode()
        data=data.replace(b+b'.js',b+b'N.js')
    f.unlink()
    f.write_bytes(data)
names.unlink()
SUB
for f in index.html sw.js app.webmanifest; do cp "$N/$f" "$N/$f.x"; rm "$N/$f"; mv "$N/$f.x" "$N/$f"; done
python3 - "$N/index.html" <<'P'
import re,sys
p=sys.argv[1]; s=open(p).read(); s=re.sub(r'\s*<link rel="manifest"[^>]*>\s*<script>/\* The page keeps.*?</script>','',s,flags=re.S); open(p,'w').write(s)
P
bash "$(cd "$(dirname "$0")" && pwd)/../../pwa/add.sh" "$N"
