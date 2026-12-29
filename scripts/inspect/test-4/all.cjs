// Several files side by side in ONE browser: node all.cjs storage players ...   (ONLY=name,name  WIDTH=6)
const K = require("./kit.cjs"), files = process.argv.slice(2), list = {}; for (const f of files) for (const [n, g] of Object.entries(require(`./${f}.cjs`).list)) list[n] = g; K.run(files.length === 1 ? files[0] : "all-" + files.join("+"), list);
