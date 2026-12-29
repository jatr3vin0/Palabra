// A deliberately mixed panel. All spellings are taught before the exposure study.
// Store cards and all prompt/foil selection come from the checkout.
import {
  st,
  lessonFor,
  session,
  reset,
  practice,
  epoch,
  day,
  clock,
  hosts,
  assert,
  tick,
  rng,
} from "./model.mjs";
import { SPELLED, sentenceOf, pictureOf, PHRASES } from "~/quest/words";
import { orderWord } from "~/quest/gloss";
import { words } from "~/quest/lesson";
import { questionRuns, pathId } from "~/quest/paths/link";
import { learned } from "~/quest/srs";
import exams from "~/quest/data/exams.json";
import { readFileSync } from "node:fs";
const select = (s) => SPELLED.get(s) ?? orderWord(s) ?? words(s)[0];
const sample =
  "manzana,casa,caza,hola,ola,pan,agua,perro,pero,caro,carro,rojo,blanco,grande,pequeño,derecha,izquierda,dos,doce,docena,gira,salta,cae,pueblo,el pueblo,fuente,la fuente,deber,el deber,tengo,tiene,soy,está,verdad,esperanza,libertad,capacidad,yo,abre"
    .split(",")
    .map(select);
const clips = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips;
const voiced = (es) => Object.values(clips).some((d) => d[es]);
assert(sample.every((w) => w && voiced(w.es)));
assert(new Set(sample.map((w) => w.id)).size === sample.length);
const panel = sample.map((w) => ({
  es: w.es,
  id: w.id,
  en: w.en,
  pic: w.emoji,
  example: sentenceOf(w.id)?.es ?? null,
  exam: Object.entries(exams).flatMap(([k, ex]) =>
    ex.items.filter((it) => it.es === w.es).map((x) => k + " " + x.type),
  ),
  recap: 0,
  eligible: 0,
  hosts: new Set(),
  pictures: new Set(),
  positions: new Set(),
  foils: new Set(),
  modes: {},
  games: 0,
  paths: new Set(),
  sentences: new Set(),
}));
const row = (w) => panel.find((r) => r.es === w.es);
const keys = ["parejas", "conecta", "burbujas"];
function prepare(seed, deck = sample) {
  reset(seed, 40);
  st.setNoNew(true);
  for (const w of deck) st.introduceForm(w);
}
prepare(128);
const conflicts = [];
const ambiguity = (w, opts) =>
  [
    ["ola", "hola"],
    ["casa", "caza"],
  ].some((a) => a.includes(w.es) && opts.some((t) => w !== t && a.includes(t.es)));
function logOpts(w, opts) {
  const r = row(w);
  r.positions.add(opts.indexOf(w) + 1);
  r.foils.add(
    opts
      .filter((t) => t !== w)
      .map((t) => t.es)
      .sort()
      .join("|"),
  );
  if (w.emoji) r.pictures.add(w.emoji);
}
for (let i = 0; i < 120; i++) {
  clock(epoch + i * day);
  const id = hosts[i % hosts.length],
    p = lessonFor(id).pack;
  assert(!p.fresh.length);
  practice(p, (phase, w, opts, n) => {
    const r = row(w);
    r.recap++;
    r.eligible += +(n >= 2);
    if (ambiguity(w, opts)) conflicts.push({ visit: i + 1, word: w.es, visible: opts.map((t) => t.es) });
    logOpts(w, opts);
    tick(3100);
    return { ok: true };
  });
  const { s } = session(id, p);
  while (!s.over) {
    const r = s.round(3, { speak: false }),
      w = r.target,
      d = row(w);
    d.modes[r.mode] = (d.modes[r.mode] ?? 0) + 1;
    d.hosts.add(id);
    d.games++;
    logOpts(w, r.options);
    s.answer(true, 0, 0);
    tick(8000);
    s.tick(9);
  }
  s.tick(1);
}
const outcomes = { met: st.metCount(), learned: st.learnedCount(), strong: st.strongCount() };
for (const w of sample)
  Object.assign(row(w), { box: st.rec(w.id).box, learned: learned(st.rec(w.id)), ear: !!st.rec(w.id).ear });
const shared = {
  form: "caer",
  presented: st.introduced(select("caer")),
  sameCard: select("caer").id === select("cae").id,
  learned: learned(st.rec(select("caer").id)),
};
// Independent opportunity tests, not additional exposures in the same history.
prepare(305);
const onRoad = [];
for (const k of [0, 1, 2, 10, 22, 32, 39]) {
  clock(epoch + k * day);
  const p = lessonFor(pathId(k), { road: k }).pack;
  const seq = questionRuns(
    k,
    p.words.map((w) => w.es),
    true,
  ).flat();
  for (const name of new Set(seq)) row(select(name))?.paths.add(k + 1);
  onRoad.push({ path: k + 1, planned: seq });
}
prepare(172);
const trains = [];
for (let i = 0; i < 6; i++) {
  const p = lessonFor("frases").pack;
  trains.push(p.sentences.map((a) => a.line.es));
  for (const a of p.sentences) {
    for (const w of a.parts) row(w)?.sentences.add(a.line.es);
    st.builtLine(a.line.es);
  }
}
// Positive control. Add the other tokens of existing starter lines.
for (const ph of PHRASES)
  for (const w of ph.es
    .toLowerCase()
    .split(" ")
    .map((s) => SPELLED.get(s))
    .filter(Boolean))
    st.introduceForm(w);
const expanded = [];
for (let i = 0; i < 4; i++) {
  const p = lessonFor("frases").pack;
  expanded.push(p.sentences.map((a) => a.line.es));
  for (const a of p.sentences) st.builtLine(a.line.es);
}
const lines = [...new Set([...trains.flat(), ...expanded.flat()])].map((es) => ({ es, audio: voiced(es) }));
const pairs = [
  "hola|ola",
  "casa|caza",
  "perro|pero",
  "caro|carro",
  "doce|docena",
  "pueblo|el pueblo",
  "fuente|la fuente",
  "deber|el deber",
  "abre|abrir",
  "salta|saltar",
  "caer|cae",
].map((line) => {
  const [a, b] = line.split("|").map(select);
  return {
    forms: [a.es, b.es],
    clash: st.clash(a, b),
    same: a.id === b.id,
    pictures: [a.emoji, b.emoji],
    labels: [a.en, b.en],
  };
});
// Can two alternative existing pictures support a new cue without adding artwork?
const alternates = ["abre|abrir", "salta|saltar", "fuente|la fuente", "cae|caer", "llave|la llave"].map(
  (pair) => {
    const [a, b] = pair.split("|").map(select);
    return {
      pair,
      samePic: !!a.emoji && a.emoji === b.emoji,
      sharedGrade: a.id === b.id,
      lookup: [pictureOf(a.es, a.emoji), pictureOf(b.es, b.emoji)],
    };
  },
);
// A controlled homophone exposure. The same alternating six pictured forms
// remain the only eligible words. Listen-only recap gives no semantic context.
prepare(974, ["hola", "ola", "casa", "caza", "rojo", "pan"].map(select));
const small = lessonFor("parejas").pack,
  paired = [];
practice(small, (phase, w, opts, n) => {
  if (ambiguity(w, opts)) paired.push({ target: w.es, choices: n, visible: opts.map((w) => w.es) });
  return { ok: true };
});
// Identical pre-game recognition screen. No in-game answer, reward, or win.
function recapOnly(single, blind, seed) {
  const deck = "derecha,izquierda,salta,abre,casa,pan,rojo,manzana,hola,corre,escucha,mira"
    .split(",")
    .map(select);
  prepare(seed, deck);
  let first = 0,
    correct = 0,
    scored = 0,
    firstFull = 0,
    asked = 0;
  const rand = rng(seed + 456),
    stats = [];
  for (let i = 0; i < 60; i++) {
    clock(epoch + i * day);
    const p = lessonFor(keys[single ? 0 : i % 3]).pack;
    assert(!p.fresh.length && p.words.length === 12);
    const remembered = [];
    practice(p, (phase, w, opts, n, j) => {
      // Observe the hand or a correct tap AFTER choosing.
      const seat = j < 6 ? Math.floor(rand() * opts.length) : remembered[j - 6];
      const ok = !blind || opts[seat] === w;
      remembered.push(opts.indexOf(w));
      tick(3300);
      asked++;
      if (j < 12) {
        first++;
        correct += +ok;
        scored += +(ok && n >= 2);
      }
      return j >= 12 ? { ok: true, guided: true } : { ok };
    });
    if (!firstFull && st.strongCount() === deck.length) firstFull = i + 1;
    if ([4, 14, 29, 59].includes(i)) stats.push([i + 1, st.learnedCount(), st.strongCount()]);
  }
  return {
    single,
    blind,
    seed,
    first,
    correct,
    scored,
    asked,
    firstFull,
    stats,
    example: st.rec(deck[0].id),
  };
}
const backpack = [
  recapOnly(true, false, 90),
  recapOnly(false, false, 90),
  ...[20, 40, 90, 177, 521].map((seed) => recapOnly(false, true, seed)),
];
console.log(
  JSON.stringify(
    {
      panel,
      outcomes,
      shared,
      conflicts,
      onRoad,
      trains,
      expanded,
      lines,
      pairs,
      alternates,
      paired,
      backpack,
    },
    (k, v) => (v instanceof Set ? [...v] : v),
  ),
);
