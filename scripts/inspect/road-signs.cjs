// bun scripts/inspect/road-signs.cjs : THE SIGNS OF THE 40 PATHS (29 Dec 2026, worker 1: the bar wrote "tengo" and the two signs "yo" and "tengo": a child matches letters and learns no Spanish).
// Every word that a path can ask and that has no painting: both signs show a meaning, never a Spanish word; the two meanings differ; the right one is the meaning of the word asked; and it can be read on a small phone.
globalThis.Image = class {}; require("./road-picture-store.cjs")();
const { linkPath, BY_ES } = require("../../src/quest/paths/link"), { pathWords } = require("../../src/quest/paths/road.gen.mjs"), { meaning } = require("../../src/quest/draw"), { ALL_WORDS } = require("../../src/quest/words");
let looked = 0, bad = 0; const longest = {}; const say = (...a) => { bad++; console.log("FAULT", ...a); };
const none = ALL_WORDS.filter((w) => !w.emoji && !/ /.test(w.es));
for (let k = 0; k < 40; k++) {
  const own = pathWords(k).filter((es) => BY_ES.get(es) && !BY_ES.get(es).emoji), more = none.filter((_, i) => i % 40 === k).map((w) => w.es); // its own words, and strangers from the backpack
  const list = [...new Set([...own, ...more])]; for (let i = 0; i < list.length; i += 6) { const row = list.slice(i, i + 6); if (row.length < 2) row.push(list[0]);
    const { config } = linkPath(k, row, () => {}, pathWords); for (const es of row) for (let n = 0; n < 4; n++) { const o = config.host.pair(es, "", row); looked++;
      if (o.length !== 2) { say(k + 1, es, "signs:", o.length); continue; } const right = o.find((x) => x.right), wrong = o.find((x) => !x.right), w = BY_ES.get(es);
      if (!right?.label) { if (!w.emoji) say(k + 1, es, "no writing"); continue; } if (right.label !== meaning(w.en)) say(k + 1, es, "shows", right.label, "not", meaning(w.en));
      if (right.label.toLowerCase() === wrong.label?.toLowerCase()) say(k + 1, es, "two equal signs", right.label);
      for (const x of o) if (x.label && !row.some((v) => meaning(BY_ES.get(v).en) === x.label)) say(k + 1, es, "a sign that is no meaning:", x.label);
      if (right.label.length > 15) longest[es] = right.label; } } }
console.log(looked, "pairs of signs on 40 paths, faults:", bad, "| longest:", Object.entries(longest).slice(0, 12).map((x) => x.join(" = ")).join(", ")); process.exit(bad ? 1 : 0);
