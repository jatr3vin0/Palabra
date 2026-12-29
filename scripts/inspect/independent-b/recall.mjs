import {
  day,
  epoch,
  clock,
  tick,
  practice,
  lessonFor,
  Pack,
  reset,
  session,
  st,
  rng,
  assert,
  hosts,
} from "./model.mjs";
import { learned } from "~/quest/srs";
import { countAtLeast, wx } from "~/quest/engage/mastery";
import { ALL_WORDS } from "~/quest/words";
// First pass only: a blind learner notices changing illustrations. The
// six initially present are unordered; use the new arrivals FIFO after that.
function queue(size, rotate) {
  let first = 0,
    hits = 0,
    hard = 0,
    late = 0,
    blindLate = 0;
  const n = 200,
    deck = ALL_WORDS.filter((w) => w.emoji).slice(0, size);
  assert(new Set(deck.map((w) => w.emoji)).size === size);
  for (let seed = 1; seed <= n; seed++) {
    reset(2129 * seed);
    const rand = rng(seed * 1831);
    deck.forEach(st.introduceForm);
    st.beginPractice("parejas", false);
    let previous = [],
      line = [];
    function guess(pictures, i) {
      if (i) line.push(...pictures.filter((icon) => !previous.includes(icon)));
      previous = pictures;
      const guessed = i < 6 ? null : line.shift();
      return guessed && pictures.includes(guessed) ? guessed : pictures[Math.floor(rand() * pictures.length)];
    }
    const p = new Pack(size, deck, []);
    practice(
      p,
      (phase, w, opt, count, i) => {
        const result = guess(
          opt.map((v) => v.emoji),
          i,
        );
        if (i >= size) return { ok: true, guided: true };
        const ok = result === w.emoji;
        if (!p.first.has(w.es)) {
          hits += +ok;
          first++;
          hard += +(ok && count >= 4);
          if (i >= 6) {
            late++;
            blindLate += +ok;
          }
        }
        return { ok };
      },
      rotate,
    );
  }
  return { size, rotate, n, first, hits, hard, late, blindLate };
}
// New profile, normal lessonFor, no route advancement. Player retains nothing
// between visits. Only demonstrated/corrected pairings are cached during play.
function test(days, seed, permanent) {
  reset(seed, 1);
  const rand = rng(seed * 411),
    heard = new Map(),
    forms = new Map();
  const ids = new Set(),
    prior = new Set(),
    cold = new Set(),
    shownSuccess = new Set();
  let wins = 0,
    shown = 0,
    shownCredit = 0,
    coldCorrect = 0,
    checks = 0,
    hits = 0,
    game = 0,
    aids = 0;
  const log = [];
  for (let i = 0; i < 18; i++) {
    clock(epoch + days * i * day);
    if (!permanent) {
      heard.clear();
      forms.clear();
    }
    const id = hosts[i % 4],
      l = lessonFor(id),
      p = l.pack;
    const reheated = new Set(l.items.filter((w) => !p.fresh.includes(w)));
    const card = (w) => w.emoji || w.en;
    function teach(w) {
      heard.set(w.es, card(w));
      forms.set(card(w), w.es);
    }
    function choose(visible, desired) {
      const j = visible.indexOf(desired);
      return j >= 0 ? j : Math.floor(rand() * visible.length);
    }
    for (const w of l.items) {
      ids.add(w.id);
      st.introduceForm(w);
      teach(w);
      tick(4700);
    }
    const presented = new Set(l.items);
    practice(p, (phase, w, opts, n, step) => {
      const guided = step >= 14;
      const j = guided ? opts.indexOf(w) : choose(opts.map(card), heard.get(w.es));
      const ok = opts[j] === w;
      if (guided) aids++;
      if (!p.first.has(w.es) && !guided && n >= 2) {
        if (reheated.has(w)) {
          shown++;
          if (ok) {
            shownCredit++;
            shownSuccess.add(w.id);
          }
        }
        if (!presented.has(w) && prior.has(w.id)) {
          checks++;
          if (ok) {
            coldCorrect++;
            cold.add(w.id);
          }
        }
      }
      heard.set(w.es, card(w));
      if (!ok) forms.set(card(w), w.es);
      tick(3200);
      return { ok, guided };
    });
    const { s, log: res } = session(id, p);
    while (!s.over) {
      const r = s.round(3, { speak: false }),
        w = r.target;
      const j =
        r.mode === "p2w"
          ? choose(
              r.options.map((t) => t.es),
              forms.get(card(w)),
            )
          : choose(r.options.map(card), heard.get(w.es));
      const ok = r.options[j] === w;
      hits += +ok;
      game++;
      s.answer(ok, 0, 0);
      if (s.correcting) s.advanceCorrection(10);
      teach(w);
      tick(8500);
      s.tick(9);
    }
    s.tick(1);
    wins += +res.result.win;
    for (const w of p.words) prior.add(w.id);
    const live = [...ids].filter((x) => learned(st.rec(x)));
    if ([0, 1, 2, 4, 6, 10, 17].includes(i)) {
      const target = [...ids][0],
        c = st.rec(target);
      log.push({
        visit: i + 1,
        ids: ids.size,
        learned: live.length,
        strong: st.strongCount(),
        peak4: countAtLeast(4),
        coldSubset: live.filter((x) => cold.has(x)).length,
        shownOnly: live.filter((x) => !cold.has(x) && shownSuccess.has(x)).length,
        witness: [target, c.box, c.right, c.wrong, wx(target).pk, wx(target).ret],
      });
    }
  }
  return { seed, days, permanent, wins, shown, shownCredit, checks, coldCorrect, hits, game, aids, log };
}
const rows = [];
for (const days of [1, 6, 7, 8, 15])
  for (const permanent of [false, true])
    for (const seed of [53, 89, 131]) rows.push(test(days, seed, permanent));
console.log(JSON.stringify({ rows, queue: [8, 12, 16].flatMap((n) => [queue(n, false), queue(n, true)]) }));
