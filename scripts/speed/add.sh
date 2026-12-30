#!/usr/bin/env bash
# add.sh <finished site>: puts medir.html beside the game (only in a preview for one phone, never in the version the family plays)
set -euo pipefail; H="$(cd "$(dirname "$0")" && pwd)"; D="$1"
node - "$H" "$D" <<'N'
const fs = require("fs"), path = require("path"), [, , H, D] = process.argv; let h = fs.readFileSync(path.join(D, "index.html"), "utf8");
h = h.replace(/\s*<script data-update-page>[\s\S]*?<\/script>/, "").replace("<head>", () => "<head>\n<script>" + fs.readFileSync(path.join(H, "measure.js"), "utf8").replace(/^\/\*[\s\S]*?\*\/\s*/, "") + "</script>"); fs.writeFileSync(path.join(D, "medir.html"), h);
N
echo "medir.html is there"
