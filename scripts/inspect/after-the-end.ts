// @ts-nocheck: a small tool run by bun, not a part of the app
/** What the big button offers after the last stop: 2,000 games in a row, for one who wins, one who never wins one certain game, and one with every star from the start. bun scripts/inspect/after-the-end.ts */
import * as st from "../../src/quest/store";
import { nextStep, nextLevel } from "../../src/quest/loop";
import { STATIONS, STATION_COUNT } from "../../src/quest/stations";
import { LEVELS, stationGames, stationLevelKey } from "../../src/quest/kits";
const all = new Set(STATIONS.flatMap((s) => stationGames(s))); let bad = 0;
// Check every missing prerequisite, including old saves with later stars on either side of a gap.
st.resetAll();
const progress = st.S().cleared = {};
for (const [i, stop] of STATIONS.entries()) for (const game of stationGames(stop)) {
  const key = n => stationLevelKey(stop.id, game, n);
  for (let n = 1; n <= LEVELS; n++) progress[key(n)] = 1;
  for (let n = 1; n <= LEVELS; n++) {
    delete progress[key(n)];
    if (nextLevel(i, game) !== n) throw Error("Skipped " + key(n));
    progress[key(n)] = 1;
  }
}
for (const who of ["wins", "never wins simon", "every star won"]) {
  st.resetAll(); const s = st.S(); s.route = STATION_COUNT - 1; s.stops = Object.fromEntries(STATIONS.map((x) => [x.id, 3])); s.cleared = {}; let now = Date.UTC(2027, 0, 9);
  if (who[0] === "e") for (const x of STATIONS) for (const g of stationGames(x)) for (let l = 1; l <= LEVELS; l++) s.cleared[stationLevelKey(x.id, g, l)] = 3;
  const seen = [], count = {}, keys = new Set(); let near = Infinity, wrong = 0;
  for (let k = 0; k < 2000; k++) {
    const n = nextStep(), m = nextStep(); if (n.kind !== "game" || n.level > nextLevel(n.i, n.game) || JSON.stringify(n) !== JSON.stringify(m) || !stationGames(STATIONS[n.i]).includes(n.game)) { wrong++; break; }
    const back = seen.lastIndexOf(n.game); if (back >= 0) near = Math.min(near, seen.length - back); seen.push(n.game); count[n.game] = (count[n.game] ?? 0) + 1; keys.add(n.i + n.game + n.level);
    s.last[n.game] = now += 9e4; s.plays[n.game] = (s.plays[n.game] ?? 0) + 1; if (!(who[0] === "n" && n.game === "simon")) s.cleared[stationLevelKey(STATIONS[n.i].id, n.game, n.level)] = 2;
  }
  const c = Object.values(count), open = STATIONS.flatMap((x) => stationGames(x).map((g) => Array.from({ length: LEVELS }, (_, l) => s.cleared[stationLevelKey(x.id, g, l + 1)] ? 0 : 1).reduce((a, b) => a + b, 0))).reduce((a, b) => a + b, 0);
  const ok = !wrong && near > 12 && c.length === all.size; if (!ok) bad++;
  console.log(ok ? "ok  " : "BAD ", who, "| different games", c.length, "of", all.size, "| the same game again after at least", near, "| most", Math.max(...c), "least", Math.min(...c), "| levels seen", keys.size, "| levels without a star at the end", open);
}
process.exit(bad ? 1 : 0);
