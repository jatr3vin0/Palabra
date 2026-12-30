/**
 * THE LOOP (bible §12, step 1): run a road → win three short games at the stop → the next road opens.
 * Every screen that offers "what now?" (map, result card, road card) asks nextStep(), so they can never disagree.
 */
import { LEVELS, stationGames, stationLevelKey } from "./kits";
import { GAMES_PER_STOP, canTravelOn, commit, route, S } from "./store";
import { STATION_COUNT, STATIONS } from "./stations";

export type Next = { kind: "road"; k: number } | { kind: "game"; i: number; game: string; level: number };

/** Games won at a stop since the pilgrim first arrived, 0..3 (more wins do not count further). */
export const winsAt = (i: number): number => Math.min(GAMES_PER_STOP, S().stops?.[STATIONS[i].id] ?? 0);
export function countWin(i: number): void {
  const st = (S().stops ??= {}), id = STATIONS[i].id;
  st[id] = Math.min(GAMES_PER_STOP, (st[id] ?? 0) + 1);
  commit();
}
/** The first level of this game at this stop that has no star yet (the last one when all are done). */
export function nextLevel(i: number, game: string): number {
  for (let lv = 1; lv < LEVELS; lv++) if (!S().cleared?.[stationLevelKey(STATIONS[i].id, game, lv)]) return lv;
  return LEVELS;
}
/** Stars won with one game at one stop, 0..10. */
const starsAt = (i: number, game: string): number => { let n = 0; for (let lv = 1; lv <= LEVELS; lv++) if (S().cleared?.[stationLevelKey(STATIONS[i].id, game, lv)]) n++; return n; };
/**
 * ONE THING TO DO AT A TIME (owner, 30 Dec 2026: "How do I know whether I should go to the arrow or pick one of the three options" ... "gray out the other two, and only make the first one visible").
 * At every stop, the first one too: the first game is open; each of the other two opens when a level of the one before it is won; three wins open the road, and then everything here is free.
 * The map's arrow, the big button and the card of the stop all ask here. Test: scripts/inspect/one-by-one.cjs
 */
export function gameOpen(i: number, game: string): boolean {
  const games = stationGames(STATIONS[i]), k = games.indexOf(game);
  return k <= 0 || canTravelOn(i) || starsAt(i, game) > 0 || starsAt(i, games[k - 1]) > 0;
}
/** So many different games come between two rounds of the same one, once the journey is over. */
const REST = 12;
/**
 * He stands in the Celestial City and there is no road left. The journey does not stop there: before, the big button simply vanished and nobody told the
 * player what to do for the rest of the year. Now it leads back to the stops with the fewest stars, so every stop gets its ten levels and the learned words keep coming back.
 * Never the same game again and again: the last twelve games rest. (With every star won the button always chose the first game of the list: the 8-year-old of the family year was sent
 * to Conecta 275 times in ten weeks. 28 Dec 2026.) When all stars are won: the game he has not played for the longest time.
 * Check: bun scripts/inspect/after-the-end.ts
 */
function afterTheEnd(): Next {
  const last = S().last ?? {}, spots: { i: number; game: string }[] = [];
  for (let i = 0; i < STATION_COUNT; i++) for (const game of stationGames(STATIONS[i])) spots.push({ i, game });
  const known = [...new Set(spots.map((s) => s.game))].filter((g) => last[g]).sort((a, b) => last[b] - last[a]), rest = new Set(known.slice(0, REST));
  let best: { i: number; game: string; n: number } | undefined;
  for (const s of spots) {
    if (rest.has(s.game)) continue;
    const n = starsAt(s.i, s.game);
    if (!best || n < best.n || (n === best.n && (last[s.game] ?? 0) < (last[best.game] ?? 0))) best = { ...s, n };
  }
  if (best && best.n < LEVELS) return { kind: "game", i: best.i, game: best.game, level: nextLevel(best.i, best.game) };
  const game = best?.game ?? known[known.length - 1] ?? spots[0].game, mine = spots.filter((s) => s.game === game), turn = S().plays?.[game] ?? 0;
  return { kind: "game", i: mine[turn % mine.length].i, game, level: LEVELS - (turn % 4) }; // another place each time, and one of its four hardest levels
}
/** Is the next game one of the three that light the lamps of the stop where he stands? */
export const lamps = (): boolean => route() < STATION_COUNT - 1 || winsAt(route()) < GAMES_PER_STOP;
export function nextStep(): Next {
  const i = route();
  if (i >= STATION_COUNT - 1 && winsAt(i) >= GAMES_PER_STOP) return afterTheEnd();
  if (i < STATION_COUNT - 1 && canTravelOn(i)) return { kind: "road", k: i }; // no road leads on from the Celestial City, however many of its words he knows
  const games = stationGames(STATIONS[i]), game = games.find((g) => !starsAt(i, g)) ?? games[winsAt(i) % games.length]; // three wins, three different games
  return { kind: "game", i, game, level: nextLevel(i, game) };
}
/** Buttons appear when they start to mean something: a new player sees one thing to do, not seven. */
export const shows = (what: "map" | "album" | "missions" | "league"): boolean => route() >= { map: 1, album: 1, missions: 2, league: 3 }[what];
