#!/usr/bin/env bash
# [PAGE=cost.js] add.sh <finished site>: makes the page that measures one phone (measure.js, or cost.js: what one of each kind of painting costs) the start page of this site. Only for a preview with an address of its own (branch "medir"), never for the version the family plays.
# Such a preview goes WITHOUT scripts/pwa: the keeper of the game (sw.js) answers every page of its address with the game, so the measuring page came once and never again (30 Dec 2026: "it opened a game").
set -euo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$1"
[ ! -e "$D/sw.js" ] || { echo "add.sh: this site keeps itself in the phone (sw.js); the measuring page would only come once"; exit 1; }
node - "$H" "$D" <<'N'
const fs = require("fs"), path = require("path"), [, , H, D] = process.argv, at = path.join(D, "index.html"); let h = fs.readFileSync(at, "utf8");
if (/serviceWorker\.register/.test(h)) throw Error("add.sh: the page still registers a keeper");
h = h.replace("<head>", () => "<head>\n<script>" + fs.readFileSync(path.join(H, process.env.PAGE || "measure.js"), "utf8").replace(/^\/\*[\s\S]*?\*\/\s*/, "") + "</script>"); fs.rmSync(at); fs.writeFileSync(at, h);
N
echo "the measuring page is the start page"
