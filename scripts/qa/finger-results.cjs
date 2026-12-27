// node scripts/qa/finger-results.cjs baseline.jsonl reruns.jsonl ... > results.csv
// Files in chronological order. An attempted retest always replaces the
// original result (even if it failed) and leaves an audit trail in the CSV.
// RETEST=jobs.json writes missing, failed and slow cases for CASES=jobs.json.
const { roster } = require("./game-contract.cjs");
const fs = require("node:fs");
const key = ({ id, level, view }) => id + "@" + level + view;
const all = roster.flatMap((id) =>
  Array.from({ length: 10 }, (_, n) =>
    ["p", "l"].map((view) => ({ id, level: n + 1, view })),
  ).flat(),
);
const history = new Map(all.map((spec) => [key(spec), []]));
if (history.size !== 1100) throw Error("Unexpected game list");
const fields = [
  "id",
  "level",
  "view",
  "pass",
  "seconds",
  "frames",
  "p50",
  "p95",
  "max",
  "stalls",
  "latency",
  "travel",
  "native",
  "downs",
  "moves",
  "stuck",
  "answers",
  "lives",
  "progress",
  "fail",
  "errors",
  "history",
];
const emit = (cols) =>
  console.log(
    cols
      .map((x) =>
        x == null ? "" : '"' + String(x).replaceAll('"', '""') + '"',
      )
      .join(","),
  );
console.log(fields.join(","));
for (const file of process.argv.slice(2)) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (!history.has(key(r))) throw Error("Unknown case " + key(r));
    history.get(key(r)).push(r);
  }
}
const retest = [];
let missing = 0,
  failed = 0,
  slow = 0,
  frames = 0,
  moves = 0,
  worst = 0;
function flags(row) {
  if (
    !row.pass ||
    row.stuck ||
    row.errors?.length ||
    !(row.frames > 0) ||
    !(row.moves >= 5) ||
    !(row.native > 0) ||
    !row.answers?.length ||
    !row.answers.every(Boolean)
  )
    return "FAIL " + (row.fail || row.errors?.join("/") || row.answers);
  if (row.stalls > 0 || row.p95 > 33 || row.latency > 80)
    return "slow " + [row.p95, row.max, row.latency].join("/");
  return "pass";
}
for (const spec of all) {
  const attempts = history.get(key(spec)),
    row = attempts.at(-1);
  const flag = row ? flags(row) : "missing";
  if (flag !== "pass") retest.push(spec);
  if (!row) missing++;
  else if (flag.startsWith("FAIL")) failed++;
  else {
    if (flag.startsWith("slow")) slow++;
    frames += row.frames;
    moves += row.moves;
    worst = Math.max(worst, row.p95);
  }
  const result = {
    ...(row || spec),
    history: attempts.map(flags).join(" | ") || "missing",
  };
  emit(fields.map((k) => result[k]));
}
console.error({
  total: all.length,
  passed: all.length - missing - failed,
  missing,
  failed,
  slow,
  frames,
  moves,
  worstP95: worst,
});
if (process.env.RETEST)
  fs.writeFileSync(process.env.RETEST, JSON.stringify(retest));
if (retest.length) process.exitCode = 1;
