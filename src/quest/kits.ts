/**
 * Game kits → the games that play them. A station's kit (data/stations.json) names its game; kits not built yet borrow the closest adult-friendly game
 * until their own is made (docs/PLAN-STATIONS.md). Every game takes a LEVEL (1…LEVELS): faster, longer rounds; any game can teach the whole vocabulary.
 */
import type { Station } from "./stations";
export const LEVELS = 10;
export const KIT_GAMES: Record<string, string[]> = {
  balloons: ["globos"], stepping: ["piedras"], match: ["parejas", "conecta"], lanes: ["carriles", "calle"], climb: ["escalada"], maze: ["laberinto"],
  "memory-seq": ["simon"], memory: ["parejas", "simon"], catch: ["cesta"], platformer: ["aventura"], village: ["conecta"], boss: ["escuadron", "invasores"],
  runner: ["carrera", "carriles"], sweep: ["conecta", "deletrea"], choice: ["bandejas", "frases"], match3: ["parejas", "conecta"], stealth: ["simon", "calle"],
  fog: ["laberinto", "simon"], court: ["frases", "deletrea"], mine: ["deletrea", "bandejas"], feast: ["bandejas", "parejas"], market: ["frases", "bandejas"],
  escape: ["laberinto", "empuja"], telescope: ["conecta", "frases"], "rest-review": ["parejas", "ahorcado"], story: ["parejas"], finale: ["frases", "parejas"],
};
/** Adult-friendly games offered as alternatives at every station (the player can always switch to one they enjoy). */
const ALT = ["parejas", "conecta", "deletrea", "frases", "piedras", "escalada", "carriles", "laberinto", "empuja", "comecocos", "invasores", "aventura", "serpiente", "ladrillos", "bandejas", "simon", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies"];
/** Up to 3 games for a station: its own kit first, then rotating alternatives. */
export function stationGames(st: Station): string[] {
  const out = [...(KIT_GAMES[st.game] ?? [])];
  for (let k = 0; out.length < 3 && k < ALT.length; k++) { const g = ALT[(st.route * 3 + k) % ALT.length]; if (!out.includes(g)) out.push(g); }
  return out.slice(0, 3);
}
/** Stations whose kit is gentle review only (no new words). */
export const reviewOnly = (st: Station): boolean => st.game === "rest-review";
/** Existing explorable villages attached to stations (placeholders until each station gets its own). */
export const STATION_VILLAGE: Record<string, string> = {
  pantano: "pantano", puerta: "puerta", interprete: "interprete", colina: "colina", palacio: "palacio", humillacion: "valle", feria: "feria",
  "castillo-desesperacion": "castillo", montes: "montes", "aldea-moralidad": "puerta", "casa-mnason": "feria",
};
export const stationLevelKey = (stationId: string, game: string, level: number) => `${stationId}|${game}|${level}`;
