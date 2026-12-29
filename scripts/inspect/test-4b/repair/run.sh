#!/usr/bin/env bash
# Keep every pre-repair observation immutable. Each run gets its own scratch tree.
set -euo pipefail
export TZ=UTC
root=$(cd "$(dirname "$0")/../../../.." && pwd)
dest=${OUT:-$(mktemp -d /tmp/palabra4b.XXXXXX)}
mkdir -p "$dest/docs/test-evidence-4b/second"
cd "$dest"
cp "$root/docs/test-evidence-4b/second/trainChanged.webp" docs/test-evidence-4b/second/
test -L dist-quest || ln -s "$(realpath -m "${BUILD:-$root/dist-quest}")" dist-quest
for x in src public; do test -L "$x" || ln -s "$root/$x" .; done
echo "Observations under $PWD/docs/test-evidence-4b"
for test in "$@"; do
  case "$test" in
    *.mts) exe=bun ;;
    *.cjs) exe=node ;;
    *) exit 2 ;;
  esac
  "$exe" "$root/scripts/inspect/test-4b/$test"
done
