/**
 * The journey: 41 stations on ONE required route (data/stations.json), 40 stretches between them. The word list is split evenly over the
 * stations IN TEACHING ORDER, whatever its size (858 words today → ~21 per station; 5,000 → ~122) — so growing the vocabulary needs no code change.
 * Pure data + helpers (no store import: store.ts imports this).
 */
import data from "./data/stations.json";
import { ALL_WORDS, type Word } from "./words";

export type Station = {
  route: number; id: string; es: string; en: string; kind: "existing" | "new"; part: 1 | 2;
  visual: string; game: string; twist: string; words: [number, number]; band: string; pal: string; icon: string;
};
export const STATIONS = (data as unknown as { stations: Station[] }).stations;
export const STATION_COUNT = STATIONS.length; // 41
export const STRETCHES = STATION_COUNT - 1; // 40
/** [from, to) indices into ALL_WORDS for station i. */
export function stationRange(i: number): [number, number] {
  const n = ALL_WORDS.length;
  return [Math.floor((i * n) / STATION_COUNT), Math.floor(((i + 1) * n) / STATION_COUNT)];
}
export const stationWords = (i: number): Word[] => ALL_WORDS.slice(...stationRange(Math.max(0, Math.min(STATION_COUNT - 1, i))));
/** Every word introduced up to and including station `route`. */
export const unlockedWords = (route: number): Word[] => ALL_WORDS.slice(0, stationRange(Math.max(0, Math.min(STATION_COUNT - 1, route)))[1]);
export function stationOfWordIndex(idx: number): number {
  for (let i = 0; i < STATION_COUNT; i++) if (idx < stationRange(i)[1]) return i;
  return STATION_COUNT - 1;
}
/** Which of the 32 platformer levels the stretch from station k to k+1 is played on (spread over the road so it gets harder). */
export function roadLevelFor(k: number): { world: number; level: number } {
  const d = Math.min(31, Math.floor((k * 32) / STRETCHES));
  return { world: Math.floor(d / 4), level: d % 4 };
}
