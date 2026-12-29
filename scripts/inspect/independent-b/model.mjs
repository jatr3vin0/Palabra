import * as st from "~/quest/store";
import { resetEngage, setClock } from "~/quest/engage/state";
import { beginGame } from "~/quest/engage/bridge";
import { Session } from "~/quest/engine";
import { GAME_BY_ID } from "~/quest/games";
import { lessonFor } from "~/quest/lesson";
import { Pack } from "~/quest/pack";
import { strict as assert } from "node:assert";
export const day = 864e5,
  epoch = Date.UTC(2027, 0, 4, 12);
let now = epoch;
export const clock = (t) => {
    now = t;
  },
  tick = (ms) => {
    now += ms;
  };
Date.now = () => now;
setClock(() => now);
export function rng(n = 1) {
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
export const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
export function reset(seed = 17, route = 1) {
  Math.random = rng(seed);
  clock(epoch);
  st.resetAll();
  resetEngage();
  st.setNoNew(false);
  Object.assign(st.S(), { gender: "girl", route, basics: 1 });
  st.beginPractice("entry", false);
}
export const introduce = (l) => {
  for (const w of [...l.basics, ...l.items]) st.introduceForm(w);
};
export function session(id, pack, level = 1, raw = false) {
  const def = GAME_BY_ID[id];
  beginGame(id, !!def.exam);
  const log = { prompt: null, result: null };
  const hooks = {
    hud() {},
    prompt(p) {
      log.prompt = p;
    },
    finish(r) {
      log.result = r;
    },
  };
  const engine = {
    held() {
      return false;
    },
    ptr: { x: 360, y: 500, down: false },
    setScene() {},
  };
  const s = new Session(
    engine,
    raw ? def : { ...def, make: () => ({}) },
    hooks,
    null,
    level,
    pack?.words,
    pack,
  );
  return { s, log };
}
export { st, Pack, lessonFor, assert };

// Port of Meet.tsx:249–256,327–332,360–379,524–525,559–577.
// The caller scores a response and returns {ok,guided?}; order and feedback are live.
import { shuffle } from "~/quest/draw";
export function practice(pack, respond, randomNext = false) {
  const cards = pack.fresh;
  const deck =
    cards.length === 1 ? [...cards, ...pack.words.filter((w) => !cards.includes(w)).slice(0, 1)] : cards;
  const quiz = deck.length >= 2 ? shuffle([...cards]) : [];
  let prev = [];
  for (let i = 0; i < quiz.length; i++) {
    assert(i < 2000);
    const w = quiz[i],
      n = Math.min(deck.length, i < 2 ? i + 2 : deck.length);
    const opts = shuffle([w, ...shuffle(deck.filter((v) => v !== w)).slice(0, n - 1)]);
    if (opts.every((v, j) => v === prev[j])) opts.push(opts.shift());
    prev = opts;
    const { ok, guided } = respond("find", w, opts, n, i);
    if (guided) pack.shown.add(w.es);
    else pack.practice(w, ok, n);
    if (!ok) quiz.push(w);
  }
  if (pack.words.length <= cards.length) return;
  const line = shuffle([...pack.review]),
    seats = shuffle([...line, ...pack.words.filter((w) => !line.includes(w))].slice(0, 6));
  for (let i = 0; i < line.length; i++) {
    assert(i < 2000);
    if (randomNext) {
      // experimental: shuffle future prompts within the window currently on screen
      const j = pick(
        line.flatMap((t, k) =>
          k >= i && (i >= pack.review.length || k < pack.review.length) && seats.includes(t) ? [k] : [],
        ),
      );
      [line[i], line[j]] = [line[j], line[i]];
    }
    const w = line[i],
      n = seats.filter((t) => line.includes(t, i)).length;
    assert(seats.includes(w));
    const { ok, guided } = respond("recap", w, [...seats], n, i);
    if (guided) pack.shown.add(w.es);
    else pack.practice(w, ok, n);
    if (!ok) line.push(w);
    const rest = line.slice(i + 1);
    const refill =
      rest.find((t) => !seats.includes(t)) ??
      (rest.includes(w) ? undefined : pack.words.find((t) => !seats.includes(t)));
    if (refill) seats[seats.indexOf(w)] = refill;
  }
}
export const hosts = ["aviones", "escuadron", "vuelo", "misiles"];
export const round2 = (n) => +n.toFixed(2);
export const avg = (a) => round2(a.reduce((s, n) => s + n, 0) / Math.max(1, a.length));
