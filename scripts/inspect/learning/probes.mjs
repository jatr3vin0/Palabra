import { lessonFor, st, reset, assert, epoch, clock, day } from "../independent-b/model.mjs";
import { ALL_WORDS, BY_ID, SPELLED } from "~/quest/words";
import { orderWords, roadPlan, howWords } from "~/quest/lesson";
import { GAMES } from "~/quest/games";
import { clash } from "~/quest/clash";
const collisions = [],
  pooled = [],
  times = [];
const orders = new Map();
for (const w of [
  ...GAMES.flatMap((g) => howWords(g.id)),
  ...Array.from({ length: 40 }, (_, i) => orderWords(roadPlan(i).orders.join(", "))).flat(),
])
  if (w.cat === "orden") orders.set(w.es, w);
for (const w of orders.values()) {
  const b = SPELLED.get(w.es),
    a = BY_ID[w.id];
  if (b && b.id !== w.id && a) {
    // Looking up the infinitive first must not pre-approve a homonym.
    const base = clash(a, b);
    if (!clash(w, b)) collisions.push([w.es, w.en, b.en, base]);
  }
}
const pictures = ALL_WORDS.slice(-400).filter((w) => w.emoji);
for (const w of pictures.slice(0, 2)) {
  reset(13, 1);
  st.introduceForm(w);
  pooled.push([w.es, st.pool().at(-1)?.es, st.introQueue().at(-1)?.es]);
}
for (const n of [0, 400]) {
  reset(15, n ? 22 : 1);
  ALL_WORDS.slice(0, n).forEach(st.introduceForm);
  clock(epoch + day);
  for (const id of ["aviones", "frases"]) {
    const x = [];
    let p;
    for (let i = 0; i < 14; i++) {
      const t = performance.now();
      p = lessonFor(id).pack;
      x.push(performance.now() - t);
    }
    times.push([
      id,
      n,
      +x
        .slice(3)
        .sort((a, b) => a - b)[5]
        .toFixed(2),
      p.words.map((w) => w.es).join(" "),
    ]);
  }
}
console.log(JSON.stringify({ collisions, pooled, times }));
if (process.env.CHECK) {
  assert.deepEqual(collisions, []);
  for (const [w, p, q] of pooled) assert(w === p && w === q);
  // A lesson begins at once: with 400 words known the word train once needed 125 ms, now 2 to 15. The limit is wide so that a busy computer is not blamed.
  assert.equal(times.length, 4);
  for (const [id, n, ms] of times) assert(ms < 60, `${id} with ${n} words needs ${ms} ms to begin`);
}
