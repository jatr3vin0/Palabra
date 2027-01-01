/**
 * THE NEXT PIECE OF THE ROAD IS ALREADY IN THE PHONE. While he looks at the map, everything the stop he stands at and the next one need is fetched quietly, one file after the other:
 * the paintings of their words, their recordings (the word and its sentence), the paintings of their games and of the road in between. Without signal nothing is missing then.
 * (Worker 1, 28 Dec 2026: without signal a small child saw the written word "casa" where the picture of the house belongs.)
 *  - Only where something keeps it: the service worker of the web address (scripts/pwa/sw.js). Not when the phone saves data, not during a game, a road or a lesson.
 * Check: scripts/inspect/no-signal.cjs
 */
import { clipAddress } from "~/lib/voice";
import { actionFor } from "./actionWords";
import actionArt from "./data/action-art.json";
import { heroSource } from "./heroSheets";
import { artAddress } from "./art";
import gameArt from "./data/gameart.json";
import levelArt from "./data/levelart.json";
import { nextLevel, nextStep } from "./loop";
import { stationGames } from "./kits";
import { musicAddress, musicOn, piecesOf } from "./music";
import { picAddresses, sheetUrl } from "./pictos";
import { roadPictures } from "./roadart";
import { STATION_COUNT, STATIONS, stationWords } from "./stations";
import { controls, howWords, longWaiting, mostUrgent, reviewWords, orderWords, roadPlan, trainAhead, words } from "./lesson";
import { S } from "./store";
import { pictureOf, sentenceOf } from "./words";

// An instruction may change props halfway through a loop, or show a second
// pilgrim. Keep all parts for both the next lesson and its delayed reviews.
function actionFiles(picture: string): string[] {
  const word = actionFor(picture);
  if (!word || typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return [];
  const me = S().gender || "boy", peer = me === "boy" ? "girl" : "boy";
  const paths: string[] = [];
  for (const piece of actionArt[word].split(" ")) {
    if (piece.startsWith("pic:")) paths.push(...picAddresses(piece));
    else if (piece.startsWith("me-") || piece.startsWith("peer-")) {
      const [role, view] = piece.split("-"), who = role === "me" ? me : peer;
      paths.push(heroSource(`pose/${who}-${view}.webp`));
      if (who === "girl") paths.push(heroSource("pose/braid.webp"));
    } else paths.push(artAddress(piece));
  }
  return paths;
}

/** What stop `i` needs, the most important first. */
export function needs(i: number): string[] {
  if (i < 0 || i >= STATION_COUNT) return [];
  const mine = stationWords(i), out: string[] = [...[0, 1, 2, 3].map((p) => sheetUrl("emo", p)), sheetUrl("signs")];
  const plan = roadPlan(i), games = stationGames(STATIONS[i]), motions = new Set<string>();
  const show = (ws: { es: string; emoji: string }[]) => {
    for (const w of ws) {
      const picture = w.emoji || pictureOf(w.es);
      out.push(...picAddresses(picture), clipAddress(w.es));
      if (actionFor(picture)) motions.add(picture);
    }
  };
  show([...orderWords(plan.orders.join(", ")), ...mine, ...words(plan.words.join(", ")), ...controls]); // controls: the orders of all games
  // The last stop has no road behind it. (It asked for a 41st one: from stop 40 on nothing was fetched for a day without signal; found by the family year, 28 Dec 2026.)
  if (i < STATION_COUNT - 1) { const road = roadPictures(i); for (const n of [...road.all, ...road.soon]) out.push(artAddress(n)); }
  // the things of each game, and the land of the level he plays next in it (measured: scripts/inspect/level-art.cjs)
  for (const g of games) for (const n of [...((levelArt as Record<string, string[]>)[g]?.[nextLevel(i, g) - 1] ?? "").split(" "), ...((gameArt as Record<string, string[]>)[g] ?? [])]) if (n) out.push(artAddress(n));
  for (const n of ["star", "chest", "chestopen", "coin"]) out.push(artAddress(`art/${n}`));
  if (S().gender) out.push(artAddress(`stand/${S().gender}-r`)); // he himself, on the page after a game
  if (musicOn()) for (const n of [...piecesOf(`road:${i}`), ...piecesOf("map")]) out.push(musicAddress(n));
  if (games.includes("frases")) for (const { line, parts } of trainAhead(nextLevel(i, "frases"))) { out.push(clipAddress(line.es)); show([line, ...parts]); } // the train chooses whole sentences by itself
  for (const w of mine) { const s = sentenceOf(w.id); if (s) out.push(clipAddress(s.es)); }
  // Give the station's own pictures and audio priority over animation props.
  for (const picture of motions) out.push(...actionFiles(picture));
  return [...new Set(out.filter(Boolean))];
}
/** What he knows and will be asked for next. First the words of this very place, in the form in which he knows them: a road that orders "da", "cierra" or "cae" lets the backpack ask for "dar", "cerrar" and "caer"
 *  (only "da" was fetched, and without signal the backpack asked for "dar" without a voice; 29 Dec 2026). Then the most urgent of his old words (on a new phone they were never shown yet),
 *  and those that wait the longest: after two weeks away the lesson keeps places for them.
 *  Urgent now, and urgent in a quarter of an hour: a word he has just missed rests for ten minutes and then stands in front. */
export function old(i: number): string[] {
  const plan = roadPlan(i), place = i < STATION_COUNT ? [...stationWords(i), ...stationGames(STATIONS[i]).flatMap(howWords)] : [];
  const here = new Set([...orderWords(plan.orders.join(", ")), ...words(plan.words.join(", ")), ...controls, ...place].map((w) => w.id)), all = reviewWords();
  const urgent = mostUrgent(all), { overdue, waiting } = longWaiting(urgent);
  const known = [...all.filter((w) => here.has(w.id)), ...urgent.slice(0, 80), ...mostUrgent(all, Date.now() + 15 * 60000).slice(0, 80), ...overdue.slice(0, 40), ...waiting.slice(0, 40)];
  return [...new Set(known.flatMap((w) => [...picAddresses(w.emoji), clipAddress(w.es), ...actionFiles(w.emoji)]).filter(Boolean))];
}
const have = new Set<string>();
/** The service worker keeps what is fetched. On the very first visit it takes over a moment after the page has opened. */
const keeper = async (): Promise<boolean> => { for (let i = 0; i < 40; i++) { if (navigator.serviceWorker?.controller) return true; if (!navigator.serviceWorker) return false; await new Promise((ok) => window.setTimeout(ok, 500)); } return false; };
const get = async (u: string): Promise<boolean> => { if (have.has(u)) return true; try { const r = await fetch(u, { priority: "low" } as RequestInit); await r.arrayBuffer(); if (r.ok) have.add(u); return true; } catch { return false; } };
/** As soon as the app is open (he still chooses his pilgrim, or looks at the map): the paintings and the recordings of the very next little lesson, three at a time. A small child whose
 *  signal is gone after the first minute sees the house, not the written word (worker 1, 28 Dec 2026: 3 of 3 phones with slow pictures). Once for each start of the app; few files, so nothing stops it. */
let looked = false;
export async function firstLook(route: number): Promise<void> {
  if (looked || route >= STATION_COUNT) return; looked = true;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData || !(await keeper())) return;
  const plan = roadPlan(route), ws = [...orderWords(plan.orders.join(", ")), ...words(plan.words.join(", ")), ...stationWords(route)].slice(0, 30);
  const list = [...new Set([...ws.flatMap((w) => picAddresses(w.emoji || pictureOf(w.es))), sheetUrl("signs"), ...ws.map((w) => clipAddress(w.es))].filter(Boolean))];
  await Promise.all([0, 1, 2].map(async () => { for (;;) { const u = list.shift(); if (!u || !(await get(u))) return; } }));
}
/** Starts (or goes on) after a moment; the returned function stops it at once. */
export function lookAhead(route: number): () => void {
  let on = true; const line = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (!line.serviceWorker || line.connection?.saveData) return () => {};
  const run = async (): Promise<void> => {
    if (!(await keeper())) return;
    const n = nextStep(), next = n.kind === "game" && n.i !== route ? needs(n.i) : []; // after the last stop the big button leads back to the level with the fewest stars
    for (const u of [...next, ...needs(route), ...old(route), ...needs(route + 1), ...old(route + 1)]) {
      if (!on || !line.onLine || !(await get(u))) return; // the signal is gone: next time
    }
  };
  const t = window.setTimeout(() => void run(), 5000); return () => { on = false; window.clearTimeout(t); };
}
