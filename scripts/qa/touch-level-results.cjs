// Usage: RETRY=cases.json node scripts/qa/touch-level-results.cjs first.log retests.log > results.csv
// Supply attempts in order. Missing cases, timeouts, and losses must remain visible.
const fs = require("node:fs");
const { roster } = require("./game-contract.cjs");
const key = ({ id, level, view }) => id + "@" + level + view;
const cases = roster.flatMap((id) =>
  Array.from({ length: 10 }, (_, i) => ["p", "l"].map((view) => ({ id, level: i + 1, view }))).flat(),
);
const history = new Map(cases.map((s) => [key(s), []]));
if (history.size !== 1100) throw Error("Unexpected roster");
for (const file of process.argv.slice(2)) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const row = JSON.parse(line),
      h = history.get(key(row));
    if (!h) throw Error("Unknown run " + key(row));
    h.push(row);
  }
}
function outcome(r) {
  if (!r) return "missing";
  if (r.errors?.length) return "error";
  if (!r.done) return r.reason === "timeout" ? "timeout" : "interrupted";
  if (!r.win) return "loss";
  if (r.blocked) return "blocked";
  if (r.wrong) return "wrong";
  if (r.id === "defensor" && !r.testedCarry) return "untested-pickup";
  if (!r.hits?.every((t, i) => t > 0 && t <= r.seconds && (!i || t > r.hits[i - 1]))) return "clock";
  if (!(
    r.goal > 0 &&
    r.progress >= r.goal &&
    r.correct >= r.goal &&
    r.downs > 0 &&
    r.frames > 0 &&
    r.wall > 0 &&
    r.seconds > 0 &&
    r.hits?.length >= r.goal &&
    r.pass
  ))
    return "invalid";
  return "win";
}
const fields =
  "id level view browser outcome goal progress correct wrong lives seconds wall downs moves blocked frames p95 stalls testedCarry hits history timingHistory renderGapMs nativeTapMs".split(
    " ",
  );
const emit = (row) => console.log(fields.map((k) => row[k] ?? "").join(","));
console.log(fields.join(","));
let wins = 0,
  missing = 0,
  seconds = 0,
  attempts = 0;
const retry = [],
  timing = [];
for (const spec of cases) {
  const h = history.get(key(spec)),
    r = h.at(-1),
    status = outcome(r);
  attempts += h.length;
  if (status === "win") {
    wins++;
    seconds += r.wall;
    if (!Number.isFinite(r.p95) || !Number.isFinite(r.stalls) || r.p95 > 33 || r.stalls > 0 || r.renderGapMs > 100)
      timing.push(spec);
  } else {
    retry.push(spec);
    if (!r) missing++;
  }
  emit({
    ...spec,
    browser: r ? process.env.LEGACY_BROWSER || "unknown" : "",
    ...r,
    outcome: status,
    hits: r?.hits?.join(" "),
    history: h.map(outcome).join(" "),
    timingHistory: h.map((a) => [a.p95 ?? "-", a.stalls ?? "-"].join("/")).join(" "),
  });
}
console.error({
  wins,
  missing,
  failed: retry.length - missing,
  attempts,
  seconds: Math.round(seconds),
  timing: timing.length,
});
if (process.env.RETRY) fs.writeFileSync(process.env.RETRY, JSON.stringify(retry));
if (process.env.TIMING) fs.writeFileSync(process.env.TIMING, JSON.stringify(timing));
if (retry.length) process.exitCode = 1;
