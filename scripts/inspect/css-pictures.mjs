// EVERY PAINTING THAT A STYLE ASKS FOR GOES THROUGH cssUrl (pictos.ts). In the private phone link the paintings lie in packs; a bare url(…) finds nothing there: on the big map the 37 towns he has not reached yet
// were empty grey circles, for days, only in that link (F-65, 30 Dec 2026).      node scripts/inspect/css-pictures.mjs
import fs from "node:fs"; import path from "node:path";
let bad = 0, good = 0;
for (const f of fs.readdirSync("src/quest", { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join("src/quest", f))) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => {
  if (/url\(["'\\]*\$\{(?:artSrc|castSrc|heroSrc)|url\(["'\\]*\/?(?:hero|pictos)\//.test(l)) { bad++; console.log("BAD ", `${f}:${i + 1}`, l.trim().slice(0, 140)); }
  const n = f.endsWith("pictos.ts") ? 0 : (l.match(/\bcssUrl\(/g) ?? []).length; good += n; if (n) console.log("ok  ", `${f}:${i + 1}`, n);
});
console.log(`css pictures: ${good} through cssUrl, ${bad} faults`); process.exit(bad || good < 4 ? 1 : 0);
