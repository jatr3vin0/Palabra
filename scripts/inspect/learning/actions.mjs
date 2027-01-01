import { strict as assert } from "node:assert";
import fs from "node:fs";
import { pilot, original, actionFor } from "~/quest/actionWords";
import { pieces, orderWord, LEADS } from "~/quest/gloss";
import raw from "~/quest/data/gloss.json";
import { ALL_WORDS } from "~/quest/words";
import { BASICS, HOW, roadPlan } from "~/quest/lesson";
import { clash } from "~/quest/clash";

assert.equal(pilot[0], "toca");
assert.equal(new Set(pilot).size, 20);
assert.equal(new Set([...pilot, ...original]).size, 33);
for (const name of [...pilot, ...original]) {
  assert.equal(actionFor(orderWord(name).emoji), name);
  assert.equal(actionFor(pieces(name)[0].pic), name);
}
for (const [a, b] of [
  ["empuja", "jala"],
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
const commands = new Set([...marked, ...LEADS, ...BASICS, ...original, ...pilot]);
const games = Object.entries(HOW).map(([id, how]) => [id, how.split(", ").filter((f) => commands.has(f))]);
const roads = Array.from({ length: 40 }, (_, i) => [i + 1, roadPlan(i).orders]);
for (const [, orders] of roads) for (const f of orders) commands.add(f);
const cards = ALL_WORDS.filter((w) => w.en.includes("!") && !["muy bien", "vaya"].includes(w.es));
for (const w of cards) commands.add(w.es);
const infinitives = ALL_WORDS.filter(
  (w) => w.es !== "al" && (/^to /.test(w.en) || ["deber", "regular", "despedirse", "despertarse"].includes(w.es)),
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
const table = (rows) => rows.map((row) => "| " + row.join(" | ") + " |").join("\n");
const list = (words) => table(words.map((w) => [w.es, w.en, w.st ?? "–"]));
const text =
  [
    "# Palabra action inventory",
    "Generated from the learning engine with `node scripts/inspect/independent-b/run.cjs ../learning/actions --write`. Counts overlap. A command, its infinitive and a conjugated card can describe one action. Text embedded only in example sentences is outside this list.",
    "## Preview · 20 new actions",
    "| Spanish | Meaning |\n|---|---|\n" + table(pilot.map((f) => [f, orderWord(f).en])),
    "## Existing demonstrations · 13",
    original.join(", "),
    "## Teaching commands and directions · " + commands.size,
    "Includes the " +
      LEADS.length +
      " leading commands, marked instruction forms including attached pronouns, starter commands, and the two original direction cues. The last two columns identify where the engine schedules each form. A dash means the form is available in the vocabulary or instruction glossary.",
    "| Form | Meaning | Games (" +
      games.length +
      ") | Roads (" +
      roads.length +
      ") |\n|---|---|---|---|\n" +
      table(
        sort(commands).map((f) => [
          f,
          raw.w[f]?.[0] || orderWord(f)?.en || "–",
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
      "| Spanish | Gloss | Station |\n|---|---|---|\n" + list(words),
    ]),
  ].join("\n\n") + "\n";
const file = "docs/ACTION-WORDS.md";
if (process.argv.includes("--write")) fs.writeFileSync(file, text);
else assert(fs.readFileSync(file, "utf8") === text, "Refresh the action inventory");
