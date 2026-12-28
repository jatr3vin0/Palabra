// bun scripts/inspect/road-words.ts : does every word of the 40 roads count for the right card, with its picture and its recording? Prints what does not.
import { BY_ES } from "../../src/quest/paths/link";
import { isPic } from "../../src/quest/pictos";
import { orderWord } from "../../src/quest/gloss";
import { lessonFor } from "../../src/quest/lesson";
import teach from "../../src/quest/data/roads-teach.json";
import manifest from "../../public/voice-clips/manifest.json";
import { readFileSync } from "node:fs";
const clips = (manifest as any).clips.narrator as Record<string, string>, bad: string[] = [], seen = new Set<string>(), plain = new Set<string>();
const T = teach as any; let n = 0, spelled = 0;
const rows: any[] = Array.isArray(T) ? T : Object.values(T);
for (let k = 0; k < 40; k++) {
  const r = rows[k]; if (!r) { bad.push(`road ${k + 1}: no lesson data`); continue; }
  const list = Object.values(r).flat().filter((x): x is string => typeof x === "string");
  for (const es of list) { n++; seen.add(es); const w = ((r.orders as string[]).includes(es) ? orderWord(es) : undefined) ?? BY_ES.get(es) ?? BY_ES.get(es.replace(/^(el|la|los|las) /, "")); if (!w) bad.push(`road ${k + 1}: ${es} has no card`); else { if (w.es !== es) spelled++; if (!isPic(w.emoji)) plain.add(es); } if (!clips[es]) bad.push(`road ${k + 1}: ${es} no recording`); }
}
console.log(`${n} places, ${seen.size} different words on 40 roads, ${spelled} spelled differently from the list but found; ${plain.size} are words without a picture on purpose (también, sin embargo); problems: ${bad.length}`); for (const b of new Set(bad)) console.log("  ", b);
