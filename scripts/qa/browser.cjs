// The Safari engine when this computer has it, otherwise Chromium: a check must never be skipped because one browser is missing.
const { chromium, webkit } = require("playwright"), fs = require("node:fs");
let has = false; try { has = fs.existsSync(webkit.executablePath()); } catch { /* not installed */ }
module.exports = { has, launch: (o) => (has ? webkit : chromium).launch(o) };
