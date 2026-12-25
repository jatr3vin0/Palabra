#!/usr/bin/env bash
# Rebuilds every chest, belt and pair of boots the hero wears (8 armors, 56 poses) from the owner's drawings in src-art/hero-armor/.
#   bash scripts/hero-art/armor/run.sh          → public/hero/pose/{chest,belt,boots}-*.webp (about 4 minutes)
#   bash scripts/hero-art/armor/run.sh feet     → first matches the feet again (after the hero's body sheets changed)
# A body sheet = src-art/hero-armor/body/; bare = the same figures without armor, to see what is armor and what is body.
# Look before you ship: zoom.py <out.png> <tiers> x0 y0 x1 y1 <pose…> (close-up) and full.py <out.png> <boy> <tier> <views…>, run from the work folder.
# Helmets and hero-anchors.json still come from ../bake.py. Needs python3 with pillow, numpy, scipy.
set -euo pipefail
export PALABRA="$(cd "$(dirname "$0")/../../.." && pwd)"; W="${WORK:-$(mktemp -d)}"; mkdir -p "$W/arm"; cd "$W"
cp "$PALABRA"/scripts/hero-art/armor/{*.py,feet.pkl} arm/; cp "$PALABRA"/src-art/hero-armor/body/*.png .; cp "$PALABRA/src/quest/data/hero-anchors.json" anchors.json
[ "${1:-}" = feet ] && { python3 arm/boots.py; cp arm/feet.pkl "$PALABRA/scripts/hero-art/armor/"; }
python3 arm/bake.py arm/out/; cp arm/out/*.webp "$PALABRA/public/hero/pose/"; echo "96 layers done; work folder: $W"
