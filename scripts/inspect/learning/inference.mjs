// No sound, no Spanish, no option index or unseen question. Each choice
// uses just the current visible labels and green feedback on earlier screens.
import { examForm, EXAMS } from "~/quest/examForm";
import { rng, assert } from "../independent-b/model.mjs";
function choose(labels, history, pattern) {
  const possible = new Set(labels);
  for (const { green } of history) possible.delete(green);
  if (pattern)
    for (const { visible, green } of history) {
      const common = labels.filter((x) => visible.includes(x));
      if (common.includes(green)) {
        if (common.length === 2) common.forEach((x) => possible.delete(x));
      } else if (common.length) {
        for (const x of labels) if (!common.includes(x)) possible.delete(x);
      }
    }
  return possible.size ? [...possible] : pattern ? choose(labels, history, false) : labels;
}
const shuffle = (a, r) => {
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor((i + 1) * r());
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
};
function preferFrequent(visible, seen) {
  const remaining = choose(visible, seen, false);
  const n = (x) => seen.filter((item) => item.visible.includes(x)).length;
  const best = Math.max(...remaining.map(n));
  return remaining.filter((x) => n(x) === best);
}
const result = {};
const runs = Number(process.env.RUNS || 128);
assert(Number.isInteger(runs) && runs > 0);
for (const band of ["A2", "B1", "B2"]) {
  let sum = 0,
    plain = 0,
    passes = 0,
    forced = 0,
    frequent = 0,
    hits = 0;
  for (let i = 1; i <= runs; i++) {
    const r = rng(i * 92663 + 3),
      seen = [];
    const seed = Math.floor(r() * 2 ** 32);
    const ids = shuffle(
      EXAMS[band].items.map((_, j) => j),
      r,
    );
    const bank = examForm(band, (i % 2) + 1, seed, Number(process.env.FORM_VERSION || 3), ids);
    const items = ids.map((j) => bank[j]);
    let correct = 0,
      other = 0;
    for (const item of items) {
      const visible = shuffle([...(item.meanings || item.options)], r);
      const picks = choose(visible, seen, true),
        simpler = choose(visible, seen, false);
      const choice = picks[Math.floor(r() * picks.length)];
      const ranked = preferFrequent(visible, seen);
      const green = item.meanings?.[item.options.indexOf(item.es)] ?? item.es;
      seen.push({ visible, green });
      frequent += Number(ranked.includes(green)) / ranked.length;
      if (ranked[0] === green) other++;
      if (picks.includes(green)) {
        sum += 1 / picks.length;
        if (picks.length === 1) forced++;
      }
      plain += Number(simpler.includes(green)) / simpler.length;
      if (choice === green) correct++;
    }
    if (correct >= 32) passes++;
    if (other >= 32) hits++;
  }
  const average = (n) => +(n / runs).toFixed(2);
  result[band] = {
    runs,
    ignoreGreen: average(plain),
    intersections: average(sum),
    singleCorrect: average(forced),
    passes,
    frequent: average(frequent),
    frequentPasses: hits,
  };
}
console.log(JSON.stringify(result));
if (process.env.CHECK)
  for (const row of Object.values(result)) {
    assert(row.intersections < 22);
    assert.equal(row.passes, 0);
    assert(row.frequent < 22);
    assert.equal(row.frequentPasses, 0);
  }
