/**
 * THE LOOP (bible §12, step 1): run a road → win three short games at the stop → the next road opens.
 * Every screen that offers "what now?" (map, result card, road card) asks nextStep(), so they can never disagree.
 */
import { LEVELS, stationGames, stationLevelKey } from "./kits";
import { GAMES_PER_STOP, canTravelOn, commit, route, S } from "./store";
import { STATION_COUNT, STATIONS } from "./stations";

export type Next = { kind: "road"; k: number } | { kind: "game"; i: number; game: string; level: number } | { kind: "end" };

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
export function nextStep(): Next {
  const i = route();
  if (i >= STATION_COUNT - 1) return { kind: "end" };
  if (canTravelOn(i)) return { kind: "road", k: i };
  const games = stationGames(STATIONS[i]), game = games[winsAt(i) % games.length]; // three wins, three different games
  return { kind: "game", i, game, level: nextLevel(i, game) };
}
/** Buttons appear when they start to mean something: a new player sees one thing to do, not seven. */
export const shows = (what: "map" | "album" | "missions" | "league"): boolean => route() >= { map: 1, album: 1, missions: 2, league: 3 }[what];
