// Every word's picture, checked without a browser:  bun scripts/inspect/pictures.ts
// NOT ENOUGH = a word that cannot find 5 answers beside it that are not look-alikes (at its own stop, with what a player knows there). Must be 0.
// UNCLEAR    = a picture on the list of pictures that do not say their word (data/pics-unclear.txt) that is still shown. Must be 0.
import { readFileSync } from "node:fs";
import { ALL_WORDS } from "../../src/quest/words";
import { clash } from "../../src/quest/clash";
const pics = ALL_WORDS.map((w, i) => ({ w, i })).filter((x) => x.w.emoji);
let few = 0, pairs = 0; const freq = new Map<string, number>();
for (const { w, i } of pics) {
  const near = pics.filter((x) => x.i <= Math.max(i, 24) && x.w !== w).map((x) => x.w);
  let out = [w]; for (const o of near) { if (out.length >= 6) break; if (!out.some((p) => clash(p, o))) out.push(o); }
  const c = near.filter((o) => clash(o, w)).length; pairs += c; freq.set(w.es, c);
  if (out.length < 6) { few++; console.log("NOT ENOUGH", w.es, out.length); }
}
const seen = new Map<string, string[]>(); for (const { w } of pics) seen.set(w.emoji, [...(seen.get(w.emoji) ?? []), w.es]);
let unclear: string[] = []; try { unclear = readFileSync(new URL("../../src/quest/data/pics-unclear.txt", import.meta.url), "utf8").split("\n").filter((l) => l && !l.startsWith("#")); } catch { /* none yet */ }
const un = new Map(unclear.map((l) => { const [es, e] = l.split("|"); return [es, e]; })), still = pics.filter(({ w }) => un.has(w.es) && un.get(w.es) === w.emoji);
console.log(pics.length, "pictures ·", ALL_WORDS.length - pics.length, "words without one ·", pairs, "pairs kept apart · same picture on two words:", [...seen.values()].filter((v) => v.length > 1).length, "· most kept apart:", [...freq].sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x.join(" ")).join(", "));
console.log("NOT ENOUGH", few, "· UNCLEAR still shown", still.length, still.slice(0, 20).map(({ w }) => w.es).join(", "));
process.exit(few || still.length ? 1 : 0);
