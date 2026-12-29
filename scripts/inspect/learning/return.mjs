// Independent follow-up. The controlled learner can recognise a known
// word. Only the time since help or another use changes between visits.
import { st, assert, session, reset, clock, day, epoch, Pack, lessonFor } from "../independent-b/model.mjs";
import { wx } from "~/quest/engage/mastery";
import { howWords, orderWords, roadPlan, words } from "~/quest/lesson";
import { GAMES } from "~/quest/games";
import { BY_ID, SPELLED } from "~/quest/words";
import { pathId, linkPath } from "~/quest/paths/link";
import { beginGame } from "~/quest/engage/bridge";
import { maybeDrop, setRng } from "~/quest/engage/rewards";
import { readFileSync } from "node:fs";

const bank = words("derecha, izquierda, salta, abre, casa, pan, rojo, manzana"),
  w = bank[0];
const games = ["aviones", "vuelo", "carrera", "simon"],
  base = epoch + day;
function play(i, t, road = false) {
  clock(t);
  const id = road ? pathId(1) : games[i % games.length];
  st.beginPractice(id, road);
  const p = new Pack(8, bank, []);
  p.practice(w, true, 5);
  if (road) {
    beginGame(id, false);
    linkPath(1, [], () => {}, null, p).config.host.report(w.id, true, false);
    return 1;
  }
  const { s } = session(id, p);
  s.answer(true, 0, 0, w, false, 4);
  return s.progress;
}
function trial(ms) {
  reset(126);
  bank.forEach(st.introduceForm);
  let progress = 0;
  for (let i = 0; i < 4; i++) progress += play(i, base + ms * i);
  const x = wx(w.id);
  return [progress, st.rec(w.id).right, x.c, x.pk];
}
function interval(mode, road) {
  reset(53);
  bank.forEach(st.introduceForm);
  for (let i = 0; i < 4; i++) play(i, base + i * day);
  assert.equal(wx(w.id).pk, 3);
  const end = base + 18 * day;
  // The child keeps visiting other words, so no holiday refresher.
  clock(end - 2 * day);
  st.record(bank[3].id, true, false, 4);
  st.beginPractice("aviones", false);
  const p = new Pack(8, bank, []);
  if (mode !== "game") clock(end - 120000);
  if (mode === "eye") p.help(w);
  if (mode === "bag") p.practice(w, true, 5);
  if (mode === "miss") p.practice(w, false, 5);
  if (mode === "retry") {
    p.missed.add(w.es);
    p.again().practice(w, true, 5);
  }
  if (mode === "game") {
    p.practice(w, true, 5);
    clock(end - 120000);
    const { s } = session("aviones", p);
    s.answer(false, 0, 0, w, false, 4);
  }
  play(0, end, road);
  const x = wx(w.id);
  return [x.c, x.pk, x.ret, x.r14];
}
const checks = {};
for (const ms of [0, 15000, 59999, 60000, 60001]) checks[ms] = trial(ms);
const gaps = {};
for (const mode of ["control", "eye", "bag", "miss", "retry", "game"])
  gaps[mode] = [false, true].map((road) => interval(mode, road));

// Can a taught command return with exactly the same sense and art in
// another game? Isolate each command from competing overdue words.
const sources = new Map();
for (const { id } of GAMES) for (const v of howWords(id)) sources.set(v.id + " " + v.es, v);
for (let k = 0; k < 40; k++)
  for (const v of orderWords(roadPlan(k).orders.join(", "))) sources.set(v.id + " " + v.es, v);
const clips = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
const orders = [...sources.values()].filter((v) => v.cat === "orden");
const missing = {};
for (const mode of ["introduced", "missed", "holiday"]) {
  const lost = [];
  for (const v of orders) {
    assert(clips[v.es], v.es);
    reset(315, 40);
    st.introduceForm(v);
    if (mode !== "introduced") st.record(v.id, false, false, 4);
    clock(epoch + (mode === "holiday" ? 8 : 1) * day);
    const l = lessonFor("parejas", { level: 5 });
    const match = (x) => x.id === v.id && x.es === v.es && x.en === v.en && x.emoji === v.emoji;
    const returned = l.pack.words.find(match);
    if (!returned || l.pack.fresh.some(match) || (mode === "holiday" && v.emoji && !l.items.some(match)))
      lost.push(v.es);
    if (!BY_ID[v.id]) {
      setRng(() => 0);
      assert(!maybeDrop(v.id));
      assert.equal(st.metCount(), 0);
      const noun = SPELLED.get(v.es);
      if (noun && noun.id !== v.id) assert(!st.introduced(noun));
    }
  }
  missing[mode] = lost;
}
const result = {
  checks,
  gaps,
  forms: orders.length,
  special: orders.filter((v) => !BY_ID[v.id]).length,
  missing,
};
console.log(JSON.stringify(result));
if (process.env.CHECK) {
  assert.equal(orders.length, 72);
  assert.equal(result.special, 27);
  for (const [ms, data] of Object.entries(checks))
    assert.deepEqual(data, ms < 60000 ? [4, 1, 1, 2] : [4, 4, 4, 3]);
  for (const [mode, both] of Object.entries(gaps))
    for (const data of both) assert.deepEqual(data, mode === "control" ? [5, 4, 1, 1] : [5, 3, 0, 0], mode);
  for (const lost of Object.values(missing)) assert.deepEqual(lost, []);
}
