// What the game itself shows for every word (the same table the games and roads read):  bun scripts/pics/shown.ts > shown.json
import { ALL_WORDS } from "../../src/quest/words";
console.log(JSON.stringify(ALL_WORDS.map((w, i) => ({ n: i, id: w.id, es: w.es, en: w.enLong ?? w.en, cat: w.cat, st: w.st, pic: w.emoji }))));
