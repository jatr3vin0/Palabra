import { MATERIALS, PIECES } from "./armor";
import { NPCS, ZONES } from "./hub";
import { EXAM_GAMES, GAMES } from "./games";
import exams from "./data/exams.json";
import { HERO_STAGES, stageLine } from "./herostage";
import { allSentences, ALL_WORDS, NUMBERS, PHRASES, UNITS } from "./words";
import { VILLAGES } from "./villageData";
import { LEADS } from "./gloss";
import { STATIONS } from "./stations";
import { ALL_MISSIONS, missionLines } from "./missions";
import { LEVELS_PER_WORLD, WORLDS, levelName } from "./games/platformer";
import uiLines from "./data/ui-lines.json";
import pathLines from "./data/path-lines.json";
import appLines from "./data/app-lines.json";
import { HOOK, VIS, RAR_ES, STATE_ES } from "./engage/lines";
import { NAMES, TITLES } from "./engage/league";
import { EXAM_TASKS, SAY_AS_LINES, T, chestLine, howLine, npcLine, pieceLine, touchLine, upgradeLine, winLine } from "./spoken";

/** Every distinct line the quest can speak (coins 0–60 covers any win). */
export function questLines(): string[] {
  const out = new Set<string>(Object.values(T));
  for (const u of UNITS) out.add(u.title); // "Mi camino" lists every unit
  for (const l of SAY_AS_LINES) out.add(l); // texts with a number in them, said as a sentence
  for (const l of appLines) out.add(l); // menus, shop, results: every written text of the app itself
  for (const l of pathLines as string[]) out.add(l); // the 40 El Camino paths (copied by scripts/build-paths.sh)
  for (const l of uiLines as string[]) out.add(l); // every visible UI text (collected by scripts/ui-audit.cjs)
  for (const w of [...ALL_WORDS, ...NUMBERS]) out.add(w.es);
  for (const l of LEADS) out.add(l); // the order alone, for a beginner (gloss.ts, ladder)
  // engagement layer: visitors, hooks, ghost pilgrims, titles, states (docs/DESIGN-ENGAGEMENT.md)
  for (const v of Object.values(VIS)) { out.add(v.es); out.add(v.line); out.add(`${v.es}. ${v.line}`); out.add(v.go); }
  for (const h of Object.values(HOOK)) out.add(h[1]);
  for (const n of NAMES) out.add(`Peregrino ${n}`);
  for (const t of TITLES) out.add(t.es);
  for (const x of [...Object.values(RAR_ES), ...STATE_ES]) out.add(x);
  for (const x of allSentences()) out.add(x); // the example sentence shown with each word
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
  for (const st of STATIONS) out.add(st.es); // the 41 station names
  for (let c = 0; c <= 60; c++) out.add(winLine(c));
  for (const p of PIECES) for (const m of MATERIALS) { out.add(pieceLine(p.es, m.es)); out.add(upgradeLine(p.es, m.es)); out.add(chestLine(p.es, m.es)); }
  for (const v of VILLAGES) {
    out.add(v.title.es);
    out.add(v.intro.es);
    for (const o of v.objs) {
      out.add(o.es);
      out.add(o.say);
      out.add(touchLine(o.es, o.say));
    }
  }
  for (let n = 1; n <= HERO_STAGES.length; n++) out.add(stageLine(n));
  for (const m of ALL_MISSIONS) for (const t of missionLines(m)) out.add(t);
  out.add("Aventura del Peregrino"); for (const w of WORLDS) out.add(w.es);
  for (let w = 0; w < WORLDS.length; w++) for (let n = 0; n < LEVELS_PER_WORLD; n++) out.add(levelName(w, n));
  for (const t of Object.values(EXAM_TASKS)) if (t) out.add(t);
  for (const g of EXAM_GAMES) { out.add(g.name.es); out.add(g.howto.es); out.add(howLine(g.howto.es)); }
  // the official exams: every line they speak (listening items, verses, the gap-fill answers, reading passages)
  for (const ex of Object.values(exams as unknown as Record<string, { items: Array<{ type: string; say?: string; sentence?: string; es?: string; passage?: string; question?: string }> }>)) {
    for (const it of ex.items) {
      if (it.say) out.add(it.say);
      if (it.type === "gap-fill" && it.sentence) { out.add(it.sentence.replace("___", "…")); out.add(it.sentence.replace("___", it.es ?? "")); }
      if (it.type === "reading-item") out.add(`${it.passage} ${it.question}`);
    }
  }
  for (const u of UNITS) if (u.verse) out.add(u.verse.text);
  return [...out];
}
