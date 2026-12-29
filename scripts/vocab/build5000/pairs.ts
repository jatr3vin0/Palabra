/** Can the look-alike pairs of docs/WORD-CHECK.csv still meet on one board? Asks the very rule the game uses (clash.ts). Prints the pairs that can. */
import { clash } from "../../../src/quest/clash";
import { ALL_WORDS } from "../../../src/quest/words";
import list from "./lookalike-pairs.json";
const by = new Map(ALL_WORDS.map((w) => [w.es, w])), pairs = [...(list as string[][]), ["atrás", "adelante"], ["taza", "café"], ["conde", "rey"], ["trueno", "relámpago"]];
const meet: string[] = [], gone: string[] = [];
for (const [a, b] of pairs) { const x = by.get(a), y = by.get(b); if (!x || !y) gone.push(`${a}/${b}`); else if (!clash(x, y)) meet.push(`${a}/${b}`); }
console.log(JSON.stringify({ pairs: pairs.length, meet, gone }));
