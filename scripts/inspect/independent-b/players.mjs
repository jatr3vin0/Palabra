// Fixed-content discrimination test. Observations use opaque sensory tokens.
// No strategy sees target position, option IDs, authored order, grade, or remaining answers.
import {
  reset,
  st,
  session,
  Pack,
  day,
  clock,
  epoch,
  tick,
  rng,
  pick,
  practice,
  assert,
  hosts,
} from "./model.mjs";
import { words } from "~/quest/lesson";
import { comeback } from "~/quest/bag";
import { countWin, winsAt } from "~/quest/loop";
import { countAtLeast, wx } from "~/quest/engage/mastery";
import { learned } from "~/quest/srs";
const bank = words("derecha, izquierda, salta, abre, casa, pan, rojo, manzana");
assert(bank.length === 8 && new Set(bank.map((w) => w.emoji)).size === 8 && bank.every((w) => w.emoji));
const sound = new Map(shuffleFor(72).map((w, i) => [w, "audio" + i]));
const print = new Map(shuffleFor(44).map((w, i) => [w, "glyph" + i]));
const art = new Map(shuffleFor(206).map((w, i) => [w, "tile" + i]));
function shuffleFor(seed) {
  const r = rng(seed);
  return bank
    .map((w) => [r(), w])
    .sort((a, b) => a[0] - b[0])
    .map((p) => p[1]);
}
// Knowledge is a lookup from a percept to a response, never an option slot.
const dictionary = new Map(
  bank.flatMap((w) => [
    [sound.get(w), art.get(w)],
    [print.get(w), art.get(w)],
    [art.get(w), print.get(w)],
  ]),
);
function player(type, r) {
  const memory = new Map(),
    locations = new Map(),
    familiar = new Set();
  function key(o) {
    return type === "F" ? JSON.stringify([o.host, o.phase, o.audio, [...o.options].sort()]) : o.audio;
  }
  function feedback(o, green) {
    if (type === "F" || (!o.image && ["C", "C+", "session", "recent"].includes(type)))
      memory.set(key(o), green);
    if (type === "seat") locations.set(o.audio, o.options.indexOf(green));
    if (type === "B" && !o.image) {
      familiar.delete(green);
      familiar.add(green);
      if (familiar.size > 3) familiar.delete(familiar.values().next().value);
    }
  }
  function choose(o) {
    if (type === "first") return 0;
    if (type === "seat" && locations.get(o.audio) < o.options.length) return locations.get(o.audio);
    if (type === "B") {
      const old = o.options.filter((a) => familiar.has(a));
      if (old.length) return o.options.indexOf(pick(old, r));
    }
    let token;
    if (type === "D" || type === "E")
      token = dictionary.get(o.text ?? o.image ?? (type === "E" ? o.audio : null));
    if (type === "C" || type === "F" || type === "session" || type === "recent" || type === "C+")
      token = memory.get(key(o));
    if ((type === "C+" || type === "recent") && o.image) token = o.learnedShapes.get(o.audio); // exact shapes paired at demonstration
    const j = o.options.indexOf(token);
    return j >= 0 ? j : Math.floor(r() * o.options.length);
  }
  return {
    choose,
    feedback,
    begin: () => {
      if (type === "session" || type === "recent") memory.clear();
    },
  };
}
function run(type, seed, single = false, spacing = false) {
  reset(seed);
  const who = player(type, rng(seed + 88)),
    observedShapes = new Map();
  for (const w of bank) {
    st.introduceForm(w);
    observedShapes.set(sound.get(w), print.get(w));
    // One sound–tile presentation per word, no grade. F stores it in "teach" only.
    who.feedback({ phase: "teach", host: "demo", audio: sound.get(w), options: [art.get(w)] }, art.get(w));
  }
  let asked = 0,
    right = 0,
    recap = 0,
    clean = 0,
    aids = 0,
    wins = 0,
    coins = 0,
    stars = 0,
    firstOpen = 0,
    firstLearn = 0;
  const samples = [],
    cues = new Map(bank.map((w) => [w, new Set()]));
  const o = (id, phase, w, opts, mode = "w2p", printed = false) => ({
    host: id,
    phase,
    audio: sound.get(w),
    image: mode === "p2w" ? art.get(w) : undefined,
    text: printed ? print.get(w) : undefined,
    options: opts.map((t) => (mode === "p2w" ? print : art).get(t)),
    learnedShapes: observedShapes,
  });
  for (let i = 0; i < 30; i++) {
    who.begin();
    if (type === "recent") observedShapes.clear();
    clock(epoch + (spacing ? i * 8 : i) * day);
    const id = hosts[single ? 0 : i % hosts.length];
    st.beginPractice(id, false);
    const pack = new Pack(8, bank, []);
    for (const w of bank)
      if (st.rec(w.id).refresh) {
        st.introduceForm(w);
        observedShapes.set(sound.get(w), print.get(w));
        who.feedback(o(id, "teach", w, [w]), art.get(w));
      }
    practice(pack, (phase, w, opts, n, step) => {
      const v = o(id, phase, w, opts),
        guided = step >= 14 || type === "eye";
      const j = guided ? v.options.indexOf(art.get(w)) : who.choose(v);
      const ok = opts[j] === w;
      if (guided) aids++;
      else {
        recap++;
        clean += +ok;
      }
      // All misses show the correct tile. Guided choices have no scheduler grade.
      who.feedback(v, art.get(w));
      tick(3100);
      return { ok, guided };
    });
    const { s, log } = session(id, pack);
    while (!s.over) {
      const r = s.round(3, { speak: false }),
        w = r.target;
      const v = o(id, "game", w, r.options, r.mode, r.mode === "w2p");
      const mode = r.mode === "p2w" ? "shape" : v.text ? "sound+shape" : "sound";
      cues.get(w).add(mode);
      const j = who.choose(v);
      const ok = r.options[j] === w;
      asked++;
      right += +ok;
      s.answer(ok, 0, 0);
      if (ok || r.mode === "w2p") who.feedback(v, v.options[r.options.indexOf(w)]);
      if (s.correcting) s.advanceCorrection(10);
      tick(7500);
      s.tick(9);
    }
    s.tick(1);
    const a = log.result;
    if (a.win) {
      wins++;
      countWin(1);
    }
    comeback(id, a.win);
    coins += a.coins;
    stars += a.stars;
    if (!firstOpen && st.canTravelOn(1)) firstOpen = i + 1;
    if (!firstLearn && st.learnedCount()) firstLearn = i + 1;
    if (seed === 41 && [0, 1, 2, 4, 7, 14, 29].includes(i)) {
      const w = bank[0],
        c = st.rec(w.id),
        x = wx(w.id);
      samples.push([i + 1, id, c.box, c.right, c.wrong, +learned(c), x.pk, x.ret, c.otherGame ?? false]);
    }
  }
  return {
    type,
    seed,
    single,
    spacing,
    recap,
    clean,
    aids,
    asked,
    right,
    wins,
    stars,
    coins,
    lamps: winsAt(1),
    firstOpen,
    firstLearn,
    met: st.metCount(),
    learned: st.learnedCount(),
    strong: st.strongCount(),
    peak3: countAtLeast(3),
    peak4: countAtLeast(4),
    band: st.cefrNow().cefr,
    exams: st.S().exams?.length ?? 0,
    noShapeGame: bank.filter((w) => learned(st.rec(w.id)) && ![...cues.get(w)].includes("shape")).length,
    samples,
  };
}
const out = [];
for (const seed of [41, 97, 134, 762, 981]) {
  for (const k of ["A", "B", "C", "C+", "D", "E", "F", "first", "seat", "session", "eye"])
    out.push(run(k, seed));
  out.push(
    run("E", seed, true),
    run("C+", seed, false, true),
    run("session", seed, false, true),
    run("recent", seed, false, true),
  );
}
console.log(JSON.stringify({ bank: bank.map((w) => w.es), out }));
