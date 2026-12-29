// Trace grade provenance. Probe exactly one post-lesson board per condition,
// holding the words, elapsed time, visible choices and the response constant.
import {
  reset,
  st,
  Pack,
  tick,
  session,
  assert,
  epoch,
  clock,
  day,
  lessonFor,
  practice,
  hosts,
} from "./model.mjs";
import { words } from "~/quest/lesson";
import { countWin, winsAt } from "~/quest/loop";
import { comeback } from "~/quest/bag";
import { wx } from "~/quest/engage/mastery";
const deck = words("derecha, izquierda, salta, abre, pan, casa, rojo, manzana");
function snapshot(w) {
  const c = st.rec(w.id),
    x = wx(w.id);
  return {
    right: c.right,
    wrong: c.wrong,
    ear: !!c.ear,
    challenge: !!c.challenge,
    box: c.box,
    gameCorrect: x.c,
    peak: x.pk,
  };
}
function test(condition) {
  reset(334, 2);
  st.beginPractice(hosts[0], false);
  deck.forEach(st.introduceForm);
  const p = new Pack(8, deck, []);
  for (const w of deck) {
    if (condition === "missed") {
      p.practice(w, false, 6);
      p.practice(w, true, 6);
    } else if (condition === "clean") p.practice(w, true, 6);
    else p.shown.add(w.es); // actual eye handling in Meet.tsx
  }
  tick(3600);
  const { s } = session(hosts[0], p);
  const r = s.round(3, { speak: false }),
    w = r.target;
  const prior = snapshot(w);
  if (condition === "eye+light") assert(s.useHint());
  s.answer(true, 0, 0);
  return {
    condition,
    es: w.es,
    mode: r.mode,
    prior,
    after: snapshot(w),
    progress: s.progress,
    points: s.score,
  };
}
// After a break, perfect copying of the presentation only. Stop at the
// first genuinely unrefreshed pre-game check. No answer is fabricated for it.
function rehearse(days) {
  reset(533, 2);
  st.setNoNew(true);
  deck.forEach(st.introduceForm);
  const history = [];
  for (let i = 0; i < 9; i++) {
    clock(epoch + i * days * day);
    const l = lessonFor(hosts[i % 4]),
      p = l.pack;
    const seen = i ? l.items : deck; // baseline: perfect response after one full lesson.
    if (p.words.some((w) => !seen.includes(w))) break;
    l.items.forEach(st.introduceForm);
    const map = new Map(seen.map((w) => [w.es, w.emoji]));
    practice(p, (phase, w, opts, n) => {
      const answer = opts.map((t) => t.emoji).indexOf(map.get(w.es));
      assert(answer >= 0);
      tick(2900);
      return { ok: opts[answer] === w };
    });
    const { s } = session(hosts[i % 4], p);
    // Restrict to listening->picture. No print lookup and no hints.
    while (!s.over) {
      const r = s.round(3, { mode: "w2p", speak: false });
      const j = r.options.map((t) => t.emoji).indexOf(map.get(r.target.es));
      assert(j >= 0);
      s.answer(r.options[j] === r.target, 0, 0);
      tick(8100);
      s.tick(9);
    }
    s.tick(1);
    history.push({
      visit: i + 1,
      presented: seen.length,
      learned: st.learnedCount(),
      strong: st.strongCount(),
      peak4: deck.filter((w) => wx(w.id).pk >= 4).length,
    });
  }
  return { days, history };
}
// Three immediate replays after one loss to hazards only. Same deck, same
// ability, no rank reset. Compare leaving the retry loop and taking a new pack.
function retry(again) {
  reset(773, 1);
  deck.forEach(st.introduceForm);
  const rows = [];
  let previous;
  for (let i = 0; i < 4; i++) {
    const id = "aviones";
    st.setNoNew(!i);
    const l = lessonFor(id, { level: 6, replay: again ? previous : undefined }),
      p = l.pack;
    for (const w of l.items) st.introduceForm(w);
    practice(p, () => ({ ok: true }));
    const { s, log } = session(id, p, 6),
      lives = s.lives;
    if (!i) for (let j = 0; j < 10 && !s.over; j++) s.hurt(20, 20);
    else
      while (!s.over) {
        s.round(3, { speak: false });
        s.answer(true, 0, 0);
        tick(8500);
        s.tick(9);
      }
    s.tick(1);
    if (log.result.win) countWin(1);
    comeback(id, log.result.win);
    const cards = st.metForms().map((v) => st.rec(v.id));
    rows.push({
      run: i + 1,
      review: p.review.length,
      deck: p.words.map((w) => w.es),
      lives,
      won: log.result.win,
      right: s.correct,
      totalRights: cards.reduce((n, c) => n + c.right, 0),
      totalErrors: cards.reduce((n, c) => n + c.wrong, 0),
      lamps: winsAt(1),
      open: st.canTravelOn(1),
      paid: log.result.coins,
    });
    previous = p;
    tick(30000);
  }
  return rows;
}
console.log(
  JSON.stringify(
    {
      retries: retry(true),
      redraws: retry(false),
      assistance: ["clean", "missed", "eye", "eye+light"].map(test),
      warm: [6, 8, 15, 100].map(rehearse),
    },
    null,
    2,
  ),
);
