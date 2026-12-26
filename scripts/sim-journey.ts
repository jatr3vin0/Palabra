// bun scripts/sim-scenarios.ts journey [days] [seed]. Repeat the first six stops
// (one new road a week), then keep playing there. The original 5k stress tests run separately.
import { curves, rng } from "./sim-srs";
import * as st from "../src/quest/store";
import { lessonFor, roadPlan } from "../src/quest/lesson";
import { SPELLED, type Word } from "../src/quest/words";
import { startSession } from "../src/quest/engage/director";
import { isNew } from "../src/quest/srs";

const profiles = { steady: 10, quick: 10, slow: 10, age5: 10, guess: 10, fiveMin: 5, hour: 60, breaks: 10, sameGame: 10 };
const DAY = 86400000;
type Memory = { last: number; strength: number; days: Set<number>; games: Set<string>; previous: number };
export function journey(days: number, seed: number) {
  console.log("player model day new/day met work learned right% gap fast% recall80 peak asked badge both");
  for (const [player, minutes] of Object.entries(profiles)) for (const [model, curve] of Object.entries(curves)) {
    if (process.env.PLAYER && !process.env.PLAYER.split(",").includes(player)) continue;
    st.resetAll();
    const R = rng(seed);
    Math.random = rng(seed + 31);
    const speed = player === "quick" ? 1.6 : player === "slow" ? 0.55 : player === "age5" ? 0.75 : 1;
    const mem = new Map<string, Memory>();
    let now = 0, total = 0, right = 0, gap = 0, fast = 0, peak = 0, played = 0, games = 0;
    Date.now = () => now;
    const show = (w: Word) => {
      st.markSeen(w.id);
      if (!mem.has(w.id)) mem.set(w.id, { last: now, strength: .45 * speed, days: new Set(), games: new Set(), previous: -1 });
    };
    const recall = (m: Memory, time: number) => player === "guess" ? 0 : curve((time - m.last) / DAY / m.strength);
    const work = () => [...mem.keys()].filter(id => {
      const c = st.rec(id);
      return c.box < 2 && !(c as typeof c & { parked?: boolean }).parked;
    }).length;
    for (let day = 1; day <= days; day++) {
      const morning = Date.UTC(2026, 0, day, 17);
      now = morning;
      const end = morning + minutes * 60000;
      const away = player === "breaks" && ((day > 7 && day <= 14) || (day > 30 && day <= 60));
      const ask = (w: Word, game: string) => {
        if (isNew(st.rec(w.id)) || st.stageOf(w.id) === 0) { show(w); return; } // unscored meeting
        const m = mem.get(w.id)!;
        const age = (now - m.last) / DAY;
        const read = player === "age5" && (!w.emoji || st.stageOf(w.id) === 3);
        const p = read ? 0 : recall(m, now) * (m.previous < 0 ? Math.min(.94, .52 * speed) : .96);
        const ok = R() < .25 + .75 * p;
        if (m.previous >= 0) {
          const between = total - m.previous - 1;
          if (between < 3) fast++;
          if (st.rec(w.id).box < 2) gap = Math.max(gap, between);
        }
        if (ok) { right++; m.days.add(day); m.games.add(game); }
        // Small gain from repetition, larger after sleep. Feedback teaches after a miss.
        m.strength = ok ? Math.min(365, m.strength * (age > .4 ? 1 + 1.5 * speed : 1.25)) : Math.max(.65 * speed, m.strength * .6);
        m.previous = total++; m.last = now;
        st.record(w.id, ok);
      };
      const lesson = (id: string, road?: number) => {
        const l = lessonFor(id, { road });
        if (l) for (const w of [...l.basics, ...l.items]) show(w);
        if (l?.basics.length) st.S().basics = 1;
        startSession(id, {available: [id], pool: st.pool().map(w => w.id)}, now);
      };
      if (!away) {
        const k = played++ / 7;
        if (Number.isInteger(k) && k < 6 && player !== "sameGame") {
          st.S().route = k;
          const game = "camino-" + (k + 1);
          lesson(game, k);
          const road = roadPlan(k).words.map(es => SPELLED.get(es)).filter((w): w is Word => !!w);
          road.forEach((w, i) => {
            // Hold time and all eight questions constant. In the control only
            // the eight tested objects are shown during the four-minute road.
            if (!process.env.SHORT_ROAD || (i + 3 < road.length && (i % 6 === 1 || i % 6 === 2))) show(w);
            now += 240000 / road.length;
            if (i % 6 === 4 || i % 6 === 5) ask(road[i - 3], game);
          });
          peak = Math.max(peak, work());
        }
        while (now < end - 1000) {
          const game = player === "sameGame" ? "simon" : ["simon","piedras","aviones"][games++ % 3];
          lesson(game);
          const recent: string[] = [];
          for (let i = 0; i < 10 && now < end - 1000; i++, now += 15000) {
            const w = st.pickWords(4, st.pool(), recent.slice(-4))[0];
            if (!w) throw Error("empty game");
            recent.push(w.id); ask(w, game);
          }
          peak = Math.max(peak, work());
        }
      }
      if (![1,7,30,365,days].includes(day)) continue;
      let learned = 0, both = 0, retained = 0, longest = gap;
      for (const [id,m] of mem) {
        const c = st.rec(id);
        if (m.days.size >= 2 && m.games.size >= 2 && c.right >= 3 && c.box >= 2) { learned++; if (recall(m, morning + DAY) >= .8) both++; }
        if (recall(m, morning + DAY) >= .8) retained++;
        if (m.previous >= 0 && c.box < 2) longest = Math.max(longest, total - m.previous - 1);
      }
      console.log(player, model, day, (mem.size/day).toFixed(1), mem.size, work(), learned, (100*right/total).toFixed(1), longest, (100*fast/total).toFixed(1), retained, peak, total, st.learnedCount(), both);
    }
  }
}
