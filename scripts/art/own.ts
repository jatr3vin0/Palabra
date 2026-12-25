// Every Spanish word that has one of our own paintings -> its token (used by emo.py)
import { ALL_WORDS } from "../../src/quest/words";
import { isOwn } from "../../src/quest/pictos";
const o: Record<string, string> = {}; for (const w of ALL_WORDS) if (isOwn(w.emoji)) { const k = w.es.toLowerCase().trim(); o[k] ??= w.emoji; const b = k.replace(/^(el|la|los|las|un|una)\s+/, ""); o[b] ??= w.emoji; }
console.log(JSON.stringify(o));
