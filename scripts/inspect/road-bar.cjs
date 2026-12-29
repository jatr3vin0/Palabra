// bun scripts/inspect/road-bar.cjs : THE BAR OVER THE 40 PATHS (29 Dec 2026). After an answer it shows the card that was asked: the same picture, the same meaning. Orders are made from another word of the
// list ("sella" from "sellar") or are written like one ("lanza" = throw! and the spear), so the bar must take the card itself. Also every line of the paths in which the asked word is said.
globalThis.Image = class {}; require("./road-picture-store.cjs")();
const { barTile, says, tiles } = require("../../src/quest/paths/link"), { meaning } = require("../../src/quest/draw"), { roadPlan, orderWords, words } = require("../../src/quest/lesson"), LINES = require("../../src/quest/data/path-lines.json");
let looked = 0, bad = 0; const line = new Map(), say = (...a) => { bad++; console.log("FAULT", ...a); }, bare = (s) => s.toLowerCase().replace(/^to /, "").replace(/!/g, "").trim();
for (let k = 0; k < 40; k++) { const plan = roadPlan(k), orders = orderWords(plan.orders.join(", ")), own = [...orders, ...words(plan.words.join(", "))];
  for (const w of own) { looked++; const t = barTile(w.es, own.filter((v) => v === w || v.es !== w.es)); /* a backpack never holds two cards with one spelling (960 backpacks looked at) */ if (t.pic !== w.emoji) say(k + 1, w.es, "picture", t.pic, "not", w.emoji); if (t.en !== meaning(w.en) || !t.en) say(k + 1, w.es, "meaning", t.en, "not", meaning(w.en)); }
  for (const w of orders) for (const l of LINES) for (const g of tiles(l, 99).of) for (const t of g) if (says(t, w.es, w.emoji)) { looked++; if (t.pic && t.pic !== w.emoji) line.set(`${w.es} (${w.en}) in "${l}"`, [t.es, t.en, t.pic, w.emoji]); } }
for (const [a, b] of line) say("line", a, b.join(" | "));
console.log(looked, "bars looked at on 40 paths, faults:", bad); process.exit(bad ? 1 : 0);
