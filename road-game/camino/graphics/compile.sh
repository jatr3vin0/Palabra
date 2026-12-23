#!/bin/sh
set -eu
# Working directory is camino. Use a temporary folder to keep distributions offline.
prefix="${CAMINO_TOOLS:-/tmp/lens}"
if [ ! -x "$prefix/node_modules/.bin/esbuild" ]; then
 npm install --prefix "$prefix" three@0.174.0 esbuild@0.25.4 --no-audit --no-fund
fi
NODE_PATH="$prefix/node_modules" "$prefix/node_modules/.bin/esbuild" graphics/world.js --bundle --minify --global-name=CaminoWorld --outfile=graphics/render.js
