// Exact random-choice probabilities and visible-cue attacks. No keys passed to decision rules.
import { EXAMS as exams, examForm } from "~/quest/examForm";
import { SPELLED, sentenceOf } from "~/quest/words";
import { strict as assert } from "node:assert";
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .match(/\p{L}+/gu) ?? [];
const conv = (a, b) => {
  const out = Array(a.length + b.length - 1).fill(0);
  a.forEach((p, i) => b.forEach((q, j) => (out[i + j] += p * q)));
  return out;
};
function stats(items, pass, floors, prob) {
  const scores = new Map();
  let mean = 0;
  for (const item of items) {
    const p = prob(item);
    mean += p;
    scores.set(item.type, conv(scores.get(item.type) ?? [1], [1 - p, p]));
  }
  let total = [1];
  for (const [type, s] of scores)
    total = conv(
      total,
      s.map((v, k) => (k < (floors[type] ?? 0) ? 0 : v)),
    );
  return [
    +mean.toFixed(3),
    +total
      .slice(pass)
      .reduce((s, v) => s + v, 0)
      .toPrecision(5),
  ];
}
const obj = {};
for (const [band, ex] of Object.entries(exams)) {
  const { pass, floors } = ex;
  const make = n => examForm(band,n,n).map((it) => {
    const raw = it.options ?? it.choices;
    const picture = it.type === "hear-act";
    const labels = it.meanings ?? (picture ? raw.map((o) => SPELLED.get(o)?.emoji || o) : raw);
    const key = labels[raw.indexOf(it.es ?? it.answer)];
    assert(key && new Set(labels).size === labels.length);
    // Canonical sorting erases authored slot. The green label was visible after the first choice.
    const screen = { labels: [...labels].sort(), picture, type: it.type };
    return { screen, key, type: it.type, audio: it.say || "", english: !!it.meanings };
  });
  const questions=make(2), training=make(1);
  const signature = ({ labels }) => JSON.stringify(labels);
  const book = new Map();
  const starts = new Map();
  function learn(m, id, green) {
    if (!m.has(id)) m.set(id, new Set());
    m.get(id).add(green);
  }
  const opening = (a) => norm(a).slice(0, 2).join(" ");
  // First attempt, model a player who remembers feedback including corrections.
  for (const x of training) {
    learn(book, signature(x.screen), x.key);
    if (x.audio) learn(starts, opening(x.audio), x.key);
  }
  const allGreens = new Set(training.map((x) => x.key));
  // Forget all sets and cues. Merely choose a label seen green before.
  const greenOnly = (x) => hit(x, (t) => +allGreens.has(t));
  // If ONE wrong label is changed after a retake, a more robust policy looks up
  // old sets sharing a pair. Reject any green labels absent from the new board.
  const oldSets = [...book].map(([k, a]) => ({ labels: JSON.parse(k), greens: a }));
  function partialPair(x) {
    const visible = x.screen.labels;
    const votes = new Map();
    for (const old of oldSets)
      if (old.labels.filter((l) => visible.includes(l)).length >= 2) {
        for (const t of old.greens) if (visible.includes(t)) votes.set(t, (votes.get(t) || 0) + 1);
      }
    return hit(x, (t) => votes.get(t) ?? 0);
  }
  function changed(x, f) {
    const others = x.screen.labels.filter((t) => t !== x.key);
    return others.reduce((s, l) => {
      const labels = x.screen.labels.map((v) => (v === l ? "[unseen foil]" : v)).sort();
      return s + f({ ...x, screen: { ...x.screen, labels } }) / others.length;
    }, 0);
  }
  const score = (f) => stats(questions, pass, floors, f);
  const hit = (x, rank) => {
    const marks = x.screen.labels.map(rank);
    const best = x.screen.labels.filter((_, j) => marks[j] === Math.max(...marks));
    return best.includes(x.key) ? 1 / best.length : 0;
  };
  const chance = (x) => 1 / x.screen.labels.length;
  const replay = (x, m = book, k = signature(x.screen)) => hit(x, (t) => Number(m.get(k)?.has(t) ?? false));
  const types = {};
  const units = {};
  const tags = {};
  for (const it of ex.items) {
    const t = it.type + (it.meanings ? "-EN" : "");
    types[t] = (types[t] ?? 0) + 1;
    units[it.unit ?? "-"] = (units[it.unit ?? "-"] ?? 0) + 1;
    const w = SPELLED.get(it.es);
    const tag = w ? (w.emoji ? "pictured" : "text") : "unmapped";
    tags[tag] = (tags[tag] ?? 0) + 1;
  }
  const same = ex.items.filter(
    (it) => it.es && it.say && sentenceOf(SPELLED.get(it.es)?.id ?? "")?.es === it.say,
  ).length;
  // Abstract counterfactual only: keep item counts and within-language keys,
  // use two other prior green labels. Does not test distractor plausibility.
  const balanced = questions.every((x) => x.type === "hear-choose")
    ? score((x) => {
        const pool = [...new Set(questions.filter((v) => v.english === x.english).map((v) => v.key))];
        const j = pool.indexOf(x.key);
        const labels = [0, 1, 2].map((i) => pool[(j + i) % pool.length]);
        assert(new Set(labels).size === 3);
        return greenOnly({ ...x, screen: { ...x.screen, labels: labels.sort() } });
      })
    : null;
  const length = (sign) => score((x) => (x.screen.picture ? chance(x) : hit(x, (t) => sign * t.length)));
  const failureCeiling = Object.fromEntries(
    Object.entries(floors).map(([k, f]) => [k, questions.filter((q) => q.type !== k).length + Number(f) - 1]),
  );
  obj[band] = {
    pass,
    floors,
    types,
    units,
    tags,
    same,
    failureCeiling,
    balanced,
    greenOnly: score(greenOnly),
    priorPairs: score(partialPair),
    oneChangePairs: score((x) => changed(x, partialPair)),
    oneChangeGreen: score((x) => changed(x, greenOnly)),
    random: score(chance),
    long: length(1),
    short: length(-1),
    sets: book.size,
    conflicts: [...book.values()].filter((v) => v.size > 1).length,
    silentRetake: score((x) => replay(x)),
    partialRetake: score((x) => 0.7 * replay(x) + 0.3 * chance(x)),
    firstTwo: score((x) => (x.audio ? replay(x, starts, opening(x.audio)) : chance(x))),
    example: { set: questions[0].screen.labels, feedback: questions[0].key },
    // Mechanism probe: change one visible foil per set to an unseen one.
    // An exact-set recognizer falls back to uniform guessing. No proposed text is shipped.
    unseenSet: score((x) => {
      const labels = [...x.screen.labels];
      labels[labels.findIndex((l) => l !== x.key)] = "[unseen foil]";
      const probe = { ...x, screen: { ...x.screen, labels: labels.sort() } };
      return book.has(signature(probe.screen)) ? replay(probe) : chance(probe);
    }),
  };
}
console.log(JSON.stringify(obj, null, 2));
