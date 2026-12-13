import { GEAR } from "./store";
import { NPCS, ZONES } from "./hub";
import { GAMES } from "./games";
import { ALL_WORDS, NUMBERS, PHRASES, UNITS } from "./words";
import { VILLAGES } from "./villageData";
import { ALL_MISSIONS } from "./missions";
import { T, buyLine, touchLine, howLine, npcLine, wearLine, winLine } from "./spoken";

/** Every distinct line the quest can speak (coins 0–60 covers any win). */
export function questLines(): string[] {
  const out = new Set<string>(Object.values(T));
  for (const w of [...ALL_WORDS, ...NUMBERS]) out.add(w.es);
  for (const p of PHRASES) {
    out.add(p.es);
    p.es.split(" ").forEach((x) => out.add(x));
  }
  for (const n of NPCS) {
    out.add(npcLine(n.name, n.greet.es));
    out.add(n.greet.es);
  }
  for (const g of GAMES) {
    out.add(g.name.es);
    out.add(g.howto.es);
    out.add(howLine(g.howto.es));
  }
  for (const z of ZONES) out.add(z.say);
  for (let c = 0; c <= 60; c++) out.add(winLine(c));
  for (const g of GEAR) {
    out.add(wearLine(true, g.es));
    out.add(wearLine(false, g.es));
    out.add(buyLine(g.es));
  }
  for (const v of VILLAGES) {
    out.add(v.title.es);
    out.add(v.intro.es);
    for (const o of v.objs) {
      out.add(o.es);
      out.add(o.say);
      out.add(touchLine(o.es, o.say));
    }
  }
  for (const m of ALL_MISSIONS) out.add(m.es);
  for (const u of UNITS) if (u.verse) out.add(u.verse.text);
  return [...out];
}
