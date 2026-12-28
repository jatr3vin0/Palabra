/**
 * THE NEXT PIECE OF THE ROAD IS ALREADY IN THE PHONE. While he looks at the map, everything the stop he stands at and the next one need is fetched quietly, one file after the other:
 * the paintings of their words, their recordings (the word and its sentence), the paintings of their games and of the road in between. Without signal nothing is missing then.
 * (Worker 1, 28 Dec 2026: without signal a small child saw the written word "casa" where the picture of the house belongs.)
 *  - Only where something keeps it: the service worker of the web address (scripts/pwa/sw.js). Not when the phone saves data, not during a game, a road or a lesson.
 * Check: scripts/inspect/no-signal.cjs
 */
import { clipAddress } from "~/lib/voice";
import { artAddress } from "./art";
import gameArt from "./data/gameart.json";
import levelArt from "./data/levelart.json";
import { nextLevel, nextStep } from "./loop";
import { stationGames } from "./kits";
import { musicAddress, musicOn, piecesOf } from "./music";
import { picAddress, sheetUrl } from "./pictos";
import { roadPictures } from "./roadart";
import { STATION_COUNT, STATIONS, stationWords } from "./stations";
import { controls, mostUrgent, orderWords, roadPlan, words } from "./lesson";
import { rec, S } from "./store";
import { ALL_WORDS, pictureOf, sentenceOf } from "./words";

/** What stop `i` needs, the most important first. */
export function needs(i: number): string[] {
  if (i < 0 || i >= STATION_COUNT) return [];
  const mine = stationWords(i), out: string[] = [...[0, 1, 2, 3].map((p) => sheetUrl("emo", p)), sheetUrl("signs")];
  const plan = roadPlan(i), games = stationGames(STATIONS[i]), show = (ws: { es: string; emoji: string }[]) => { for (const w of ws) out.push(picAddress(w.emoji || pictureOf(w.es)), clipAddress(w.es)); };
  show([...orderWords(plan.orders.join(", ")), ...mine, ...words(plan.words.join(", ")), ...controls]); // controls: the orders of all games
  // The last stop has no road behind it. (It asked for a 41st one: from stop 40 on nothing was fetched for a day without signal; found by the family year, 28 Dec 2026.)
  if (i < STATION_COUNT - 1) { const road = roadPictures(i); for (const n of [...road.all, ...road.soon]) out.push(artAddress(n)); }
  // the things of each game, and the land of the level he plays next in it (measured: scripts/inspect/level-art.cjs)
  for (const g of games) for (const n of [...((levelArt as Record<string, string[]>)[g]?.[nextLevel(i, g) - 1] ?? "").split(" "), ...((gameArt as Record<string, string[]>)[g] ?? [])]) if (n) out.push(artAddress(n));
  for (const n of ["star", "chest", "chestopen", "coin"]) out.push(artAddress(`art/${n}`));
  if (S().gender) out.push(artAddress(`stand/${S().gender}-r`)); // he himself, on the page after a game
  if (musicOn()) for (const n of [...piecesOf(`road:${i}`), ...piecesOf("map")]) out.push(musicAddress(n));
  for (const w of mine) { const s = sentenceOf(w.id); if (s) out.push(clipAddress(s.es)); }
  return [...new Set(out.filter(Boolean))];
}
/** What he knows and will be asked for next: the most urgent of his old words (on a new phone they were never shown yet). */
export function old(): string[] {
  const known = mostUrgent(ALL_WORDS.filter((w) => { const c = rec(w.id); return c.right + c.wrong > 0; })).slice(0, 80);
  return [...new Set(known.flatMap((w) => [picAddress(w.emoji), clipAddress(w.es)]).filter(Boolean))];
}
const have = new Set<string>();
/** Starts (or goes on) after a moment; the returned function stops it at once. */
export function lookAhead(route: number): () => void {
  let on = true; const line = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (!line.serviceWorker?.controller || line.connection?.saveData) return () => {};
  const run = async (): Promise<void> => {
    const n = nextStep(), next = n.kind === "game" && n.i !== route ? needs(n.i) : []; // after the last stop the big button leads back to the level with the fewest stars
    for (const u of [...next, ...needs(route), ...old(), ...needs(route + 1)]) {
      if (!on || !line.onLine) return; if (have.has(u)) continue;
      try { const r = await fetch(u, { priority: "low" } as RequestInit); await r.arrayBuffer(); if (r.ok) have.add(u); } catch { return; } // the signal is gone: next time
    }
  };
  const t = window.setTimeout(() => void run(), 5000); return () => { on = false; window.clearTimeout(t); };
}
