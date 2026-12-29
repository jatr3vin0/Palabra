// First-hour content bounds. Assume one success for each planned slot.
// These are budgets for comparison, NOT real durations or a playable trajectory.
import { st, reset, practice, epoch, clock, tick, lessonFor, introduce, session } from "./model.mjs";
import { questionRuns, pathId } from "~/quest/paths/link";
import { STATIONS } from "~/quest/stations";
import { reviewOnly, stationLevelKey, levelBoost } from "~/quest/kits";
import { countWin, nextStep } from "~/quest/loop";
import { howWords } from "~/quest/lesson";
function trace(roadMinutes, gameMinutes) {
  reset(45, 0);
  st.S().basics = 0;
  const result = [],
    all = new Set(),
    hits = new Map(),
    seen = new Map();
  let minutes = 0;
  while (minutes < 60) {
    clock(epoch + minutes * 60000);
    const step = nextStep(),
      k = st.route(),
      place = STATIONS[k],
      road = step.kind === "road";
    const id = road ? pathId(k) : step.game;
    st.setNoNew(!road && reviewOnly(place));
    const l = lessonFor(id, { road: road ? k : undefined, level: road ? 1 : step.level + levelBoost(place) }),
      p = l.pack;
    const length = road ? roadMinutes : gameMinutes;
    const fresh = p.fresh.map((w) => w.es),
      deck = p.words.map((w) => w.es);
    const gaps = deck.filter((w) => seen.has(w)).map((w) => [w, minutes - seen.get(w)]);
    introduce(l);
    for (const w of p.fresh) all.add(w.id);
    if (l.basics.length) st.S().basics = 1;
    if (l.how.length) st.S().told = { ...st.S().told, [id]: 1 };
    const counters = { find: 0, recap: 0, cold: 0 };
    practice(p, (phase, w, opts, n) => {
      counters[phase]++;
      counters.cold += +(!p.fresh.includes(w) && n >= 2);
      tick(2400);
      return { ok: true };
    });
    let slots = road
      ? questionRuns(k, deck, true).flat()
      : Array.from({ length: p.room }, (_, i) => deck[i % deck.length]);
    if (road) st.startRoadBank(p.words);
    if (p.sentences.length) {
      const { s } = session(id, p);
      slots = [];
      while (!s.over) {
        const r = s.round(3, { from: s.pool(), speak: false });
        slots.push(r.target.es);
        s.answer(true, 0, 0, r.target, undefined, 3);
        tick(6800);
        s.tick(9);
      }
      s.tick(1);
    } else
      for (const es of slots) {
        const w = p.find(es);
        st.record(w.id, true, p.answer(w, true), road ? 2 : 3, !!w.emoji);
        tick(4800);
      }
    for (const name of deck) {
      seen.set(name, minutes);
      hits.set(name, (hits.get(name) ?? 0) + 1);
    }
    const omitted = road
      ? []
      : howWords(id)
          .filter((w) => !st.introduced(w))
          .map((w) => w.es);
    if (road) st.S().route = k + 1;
    else {
      (st.S().cleared ??= {})[stationLevelKey(place.id, id, step.level)] = 1;
      countWin(k);
    }
    result.push({
      minutes,
      end: minutes + length,
      place: place.es,
      id,
      fresh,
      deck,
      how: l.how.map((w) => w.es),
      omitted,
      unpictured: p.words.filter((w) => !w.emoji).map((w) => w.es),
      gaps,
      ...counters,
      slots: slots.length,
      sequence: road || p.sentences.length ? slots : undefined,
      distinct: all.size,
      met: st.metCount(),
      learned: st.learnedCount(),
    });
    minutes += length;
  }
  return { roadMinutes, gameMinutes, result, packsByWord: Object.fromEntries(hits) };
}
console.log(JSON.stringify([trace(6, 2), trace(8, 4)]));
