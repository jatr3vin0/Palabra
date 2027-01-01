import { checkLines } from "./action-lines.mjs";
import { execFileSync } from "node:child_process";
import { strict as assert } from "node:assert";
import fs from "node:fs";
import { aliases, original, actionFor } from "~/quest/actionWords";
import { pieces, orderWord, LEADS } from "~/quest/gloss";
import raw from "~/quest/data/gloss.json";
import { ALL_WORDS } from "~/quest/words";
import { BASICS, HOW, roadPlan } from "~/quest/lesson";
import { clash } from "~/quest/clash";

// Keep the offline scene inventory part of the actions worker. The quality
// runner also replays this worker list against a minimal fixture.
execFileSync(process.execPath, ["scripts/inspect/learning/action-art.cjs"], {
  stdio: "inherit",
});

const scheduled = new Set([
  ...BASICS,
  ...ALL_WORDS.filter(
    (w) => w.en.endsWith("!") && !["muy bien", "vaya"].includes(w.es),
  ).map((w) => w.es),
  ...Object.values(HOW)
    .flatMap((t) => t.split(", "))
    .filter((t) => raw.w[t]?.[2] || t === "une"),
  ...Array.from({ length: 40 }, (_, k) => roadPlan(k).orders).flat(),
]);
for (const name of scheduled) {
  const expected = aliases[name] ?? name;
  assert.equal(actionFor(orderWord(name)?.emoji), expected, name);
  assert.equal(actionFor(pieces(name)[0]?.pic), expected, name);
}
for (const [a, b] of [
  ["empuja", "jala"],
  ["camina", "corre"],
  ["abre", "cierra"],
  ["atrapa", "suelta"],
  ["apunta", "dispara"],
  ["enciende", "apaga"],
  ["recoge", "suelta"],
  ["sube", "baja"],
]) {
  assert(clash(orderWord(a), orderWord(b)));
  assert(clash(orderWord(b), orderWord(a)));
}
assert(!actionFor(pieces("toca el acordeón")[0].pic));
assert(!actionFor(ALL_WORDS.find((w) => w.es === "lanza").emoji));

const marked = Object.keys(raw.w).filter((k) => raw.w[k][2]);
const commands = new Set([
  ...marked,
  ...LEADS,
  ...BASICS,
  ...original,
  ...scheduled,
]);
const games = Object.entries(HOW).map(([id, how]) => [
  id,
  how.split(", ").filter((f) => commands.has(f)),
]);
const roads = Array.from({ length: 40 }, (_, i) => [i + 1, roadPlan(i).orders]);
for (const [, orders] of roads) for (const f of orders) commands.add(f);
const cards = ALL_WORDS.filter(
  (w) => w.en.includes("!") && !["muy bien", "vaya"].includes(w.es),
);
for (const w of cards) commands.add(w.es);
const motions = new Map();
for (const f of commands) {
  const pic = pieces(f)[0]?.pic;
  if (!pic) continue;
  const name = actionFor(pic);
  assert(name, "Missing scene for " + f);
  assert.equal(actionFor(orderWord(f)?.emoji), name, f);
  motions.set(f, name);
}
for (const es of [
  "lanza",
  "frío",
  "listo",
  "abrigo",
  "planta",
  "sal",
  "derrota",
  "freno",
]) {
  const noun = ALL_WORDS.find((w) => w.es === es && !w.en.includes("!"));
  if (noun) assert(!actionFor(noun.emoji), es);
}
assert(!actionFor(pieces("añade sal").at(-1).pic));
assert.equal(new Set(motions.values()).size, 142);
const infinitives = ALL_WORDS.filter(
  (w) =>
    w.es !== "al" &&
    (/^to /.test(w.en) ||
      ["deber", "regular", "despedirse", "despertarse"].includes(w.es)),
);
// The starter cards have no part of speech column. Keep their inflections
// separate from commands, especially homographs such as "come".
const forms = new Set(
  "disculpe|lo siento|creó|soy|vio|quiero|me llamo|eres|era|hace viento|tienes|hace frío|llueve|hay|me gusta|ora|hace calor|está|hace sol|tengo|dice|como|obedece|come|escribe|jugamos|voy|tiene|vamos|bebo|bebe|lee|tienen|vivo|señala|crece|vive|están|duermo|escoge|van|quieres|aprende|cree|me levanto|me acuesto|es|cuesta|te levantas|me lavo|me despierto|me duele|compro|se levanta|me visto|tenemos|te duele|vende|nos levantamos|me peino|le duele|salió|bajó|escuchó|ganó|llamó|volvió|lanzó|entró|llegué|celebró|llegaron|trabajó|cuestan|llegaste|oró|peleó|escucharon|se levantan|llegó|habló|cayó|gritó|respondió|subió|vas|da|va".split(
    "|",
  ),
);
const conjugated = ALL_WORDS.filter((w) => forms.has(w.es));
const sort = (xs) => [...xs].sort((a, b) => a.localeCompare(b, "es"));
const table = (rows) =>
  rows.map((row) => "| " + row.join(" | ") + " |").join("\n");
const list = (words) =>
  table(words.map((w) => [w.es, w.en, w.st ?? "–", actionFor(w.emoji) ?? "–"]));
const bankCards = new Set([...infinitives, ...conjugated, ...cards]);
const animatedCards = ALL_WORDS.filter((w) => actionFor(w.emoji));
const stills = [...bankCards].filter(
  (w) => w.emoji.startsWith("pic:") && !actionFor(w.emoji),
);
assert.equal(ALL_WORDS.length, 5000);
assert.equal(animatedCards.filter((w) => bankCards.has(w)).length, 336);
assert.equal(animatedCards.filter((w) => !bankCards.has(w)).length, 133);
checkLines(bankCards, commands, games, roads);
const text =
  [
    "# Palabra action inventory",
    "Generated from the learning engine with `node scripts/inspect/independent-b/run.cjs ../learning/actions --write`. Counts overlap. A command, its infinitive and a conjugated card can describe one action. To inspect individual phrases, run the same command with `--report /tmp/actions` in place of `--write`. See docs/ACTION-CLIPS.md.",
    "## All " + ALL_WORDS.length + " cards",
    animatedCards.length +
      " cards have motion. The animated cards outside the verb list include directions, related nouns and expressions. Each uses its own picture ID. Other cards retain the original picture or text.",
    "### Additional animated cards",
    "| Spanish | Gloss | Station | Scene |\n|---|---|---|---|\n" +
      list(animatedCards.filter((w) => !bankCards.has(w))),
    "### Verb candidates kept as still pictures · " + stills.length,
    "These cards need a clearer painted gesture or context beyond a silent loop. Text-only entries are excluded here.\n\n" +
      sort(stills.map((w) => w.es)).join(", "),
    "## Painted commands and directions · " + scheduled.size,
    "| Spanish | Meaning |\n|---|---|\n" +
      table([...scheduled].map((f) => [f, orderWord(f).en])),
    "## Illustrated instructions · " +
      motions.size +
      " forms, " +
      new Set(motions.values()).size +
      " scenes",
    "The scene column names the shared motion. A dash in that column means the instruction has no picture. The final tables also show which verb cards reuse these motions.",
    "## Original demonstrations · 13",
    original.join(", "),
    "## Teaching commands and directions · " + commands.size,
    "Includes the " +
      LEADS.length +
      " leading commands, marked instruction forms including attached pronouns, starter commands, and the two original direction cues. The last two columns identify where the engine schedules each form. A dash means the form is available in the vocabulary or instruction glossary.",
    "| Form | Meaning | Scene | Games (" +
      games.length +
      ") | Roads (" +
      roads.length +
      ") |\n|---|---|---|---|---|\n" +
      table(
        sort(commands).map((f) => [
          f,
          raw.w[f]?.[0] || orderWord(f)?.en || "–",
          motions.get(f) ?? "–",
          ...[games, roads].map(
            (rows) =>
              rows
                .filter(([, words]) => words.includes(f))
                .map(([id]) => id)
                .join(", ") || "–",
          ),
        ]),
      ),
    "## Verb cards in the " + ALL_WORDS.length + "-word bank",
    "This wider candidate list includes states, expressions and abstract verbs. Inclusion does not mean a motion alone can teach the meaning.",
    ...[
      ["Infinitives and verb phrases", infinitives],
      ["Inflections and expressions", conjugated],
      ["Command cards", cards],
    ].flatMap(([title, words]) => [
      "### " + title + " · " + words.length,
      "| Spanish | Gloss | Station | Scene |\n|---|---|---|---|\n" +
        list(words),
    ]),
  ].join("\n\n") + "\n";
const file = "docs/ACTION-WORDS.md";
if (process.argv.includes("--write")) fs.writeFileSync(file, text);
else
  assert(
    fs.readFileSync(file, "utf8") === text,
    "Refresh the action inventory",
  );

// Cover card senses that are independent of the command glossary.
const card = (es) => ALL_WORDS.find((w) => w.es === es);
for (const es of [
  "explicar",
  "explicación",
  "escribir",
  "bailar",
  "orar",
  "cocinar",
  "me peino",
  "patear",
  "patada",
  "pescar",
  "despedirse",
  "entrevistar",
  "amanecer",
  "dar la mano",
]) {
  assert(actionFor(card(es).emoji), "Missing vocabulary animation: " + es);
}
for (const es of ["oro", "planta", "sal", "lanza", "la escoba", "el reloj"]) {
  assert(!actionFor(card(es).emoji), "Unexpected action on a noun: " + es);
}
for (const pair of [
  ["escribir", "dibujar"],
  ["patada", "futbol"],
  ["cocinar", "freír"],
  ["entrar", "salir"],
  ["lavar", "mojar"],
  ["caminar", "despacio"],
  ["preguntar", "responder"],
  ["preguntar", "explicar"],
  ["explicar", "responder"],
  ["ayudar", "consolar"],
  ["dormir", "soñar"],
]) {
  assert(clash(...pair.map(card)), pair.join("/"));
}

// The train must still be able to teach these phrases as a whole.
for (const [a, b] of [
  ["corre", "rápido"],
  ["voy", "acompañar"],
]) {
  assert(!clash(card(a), card(b)), a + " " + b);
}
assert(
  !clash(card("derecha"), card("izquierda")),
  "Both direction cues belong in lesson one",
);
