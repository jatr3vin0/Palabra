// Every Spanish word that has one of our own paintings -> its token (used by emo.py)
import { readFileSync } from "fs";
import { ALL_WORDS } from "../../src/quest/words";
import { isOwn } from "../../src/quest/pictos";
const o: Record<string, string> = {}; for (const w of ALL_WORDS) if (isOwn(w.emoji)) { const k = w.es.toLowerCase().trim(); o[k] ??= w.emoji; const b = k.replace(/^(el|la|los|las|un|una)\s+/, ""); o[b] ??= w.emoji; }
// ~name = a picture of scripts/pics/orders.txt (what the roads say and the 5,000 words do not have)
readFileSync(new URL("../pics/orders.txt", import.meta.url), "utf8").split("\n").filter((l) => l && l[0] !== "#").forEach((l, i) => { o["~" + l.split("|")[0]] = `pic:${5200 + Math.floor(i / 12)}:${i % 12}`; });
console.log(JSON.stringify(o));
