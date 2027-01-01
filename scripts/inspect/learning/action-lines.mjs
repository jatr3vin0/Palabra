import assert from "node:assert/strict";
import { ladder, pieces } from "~/quest/gloss";
import { actionFor, similarActions } from "~/quest/actionWords";

import fs from "node:fs";
import { createHash } from "node:crypto";
import { questLines } from "~/quest/corpus";
import { ALL_WORDS, PHRASES, allSentences } from "~/quest/words";
import { clash } from "~/quest/clash";
import raw from "~/quest/data/gloss.json";
import paths from "~/quest/data/path-lines.json";
import ui from "~/quest/data/ui-lines.json";
import app from "~/quest/data/app-lines.json";
import { trainMaterial, lineArt } from "~/quest/lesson";
export function checkLines(bank, commands, games, roads) {
  // These meanings come from the card glosses, independently of the
  // renderer. In particular a leaking barrel is never an escape.
  const card = (es) => ALL_WORDS.find((w) => w.es === es);
  assert.equal(card("fuga").en, "leak");
  for (const [es, scene] of Object.entries({
    fuga: "fuga", huir: "huye", brotar: "brotar", florecer: "florecer",
    crecer: "crecer", crecimiento: "crecer", crece: "crece",
    curar: "cura", reparar: "repara", remar: "rema", plantar: "planta",
    gritar: "gritar", gritó: "gritar", sonreír: "sonreír", beso: "besar",
    abrazar: "abrazar", susurrar: "susurrar", esconder: "esconder",
    bañar: "bañar", desayunar: "desayunar", almorzar: "almorzar",
    coser: "coser", inflar: "inflar", atar: "atar", arrastrar: "arrastrar",
    soplar: "soplar", estornudar: "estornudar",
  })) assert.equal(actionFor(card(es).emoji), scene, es);
  for (const es of ["cura", "planta", "fruto", "baño", "escondite", "amarrar"])
    assert(!actionFor(card(es).emoji), es + " must keep its own reading");
  for (const [line, scene] of [
    ["Haz crecer la planta. Toma agua.", "crece"],
    ["Riega el brote que crece.", "crece"],
    ["La planta crece en la tierra.", "crece"],
    ["La venda cura la herida.", "cura"],
    ["A veces él también almuerza ahí.", "almorzar"],
    ["Desayuno chilaquiles con huevo.", "desayunar"],
    ["Ella me lo susurró al oído.", "susurrar"],
    ["Ellos gritaron tan fuerte como pudieron.", "gritar"],
    ["Ellos se escondieron en las sombras.", "esconder"],
    ["Así es como él me sonrió.", "sonreír"],
    ["¿Alguna vez abrazaste a un extraño?", "abrazar"],
  ]) assert(pieces(line).some(p => actionFor(p.pic) === scene), line);
  for (const [a, b] of [["fruto","toca"], ["planta","cava"], ["desayuno","almorzar"], ["cena","come"], ["almuerzo","desayunar"]]) {
    assert(clash(card(a), card(b)) && clash(card(b), card(a)), a + " / " + b);
  }
  // Independent expectations. On the first road, the order alone is spoken.
  for (const [line, cue] of [
    ["Abriga al bebé.", "abriga"],
    ["Arrastra el saco.", "arrastrar"],
    ["Frena el carro.", "frena"],
    ["Moja la ropa.", "moja"],
    ["Usa tu honda.", "usa"],
    ["Llama por teléfono.", "llama"],
    ["Sube a la piedra.", "sube"],
    ["Pasa la puerta.", null],
    ["Baja el volumen, por favor.", null],
    ["Baja la palanca.", null],
    ["¡Sube el agua!", null],
    ["Llama al barco.", null],
  ]) {
    const short = ladder(line, () => true);
    assert(!short.whole, line);
    for (const part of [pieces(line)[0], short.show.find((p) => !p.silent)])
      assert.equal(actionFor(part.pic) ?? null, cue, line + " / " + part.es);
  }
  for (const [line, wrong] of [
    ["El cuadro cuenta una historia.", "cuenta"],
    ["Mi confianza en la próxima generación crece.", "crece"],
    ["¿Te has dejado crecer barba alguna vez?", "crecer"],
    ["Busquemos otro sitio donde esconder esto.", "esconder"],
    ["Cuidado, le arrastra el abrigo.", "arrastrar"],
    ["El viento sopla en la colina.", "soplar"],
    ["La fortuna sonríe a los valientes.", "sonreír"],
    ["Compré una nueva máquina de coser.", "coser"],
    ["El globo sube al cielo.", "sube"],
    ["La marea está subiendo.", "sube"],
    ["La llama come.", "llama"],
    ["Se llama Juan.", "llama"],
    ["Ella me llamó muchas cosas terribles.", "llama"],
    ["¿Puedo llamar a mi primer testigo?", "llama"],
    ["La llamada de los discípulos", "llama"],
    ["¡Toca la puerta y llama!", "llama"],
    ["El tulipán abre en primavera.", "abre"],
    ["El bicho sigue con vida.", "sigue"],
  ]) {
    for (const p of [...pieces(line), ...ladder(line, () => true).show])
      assert.notEqual(actionFor(p.pic || p.word?.emoji), wrong, line);
  }
  assert.equal(
    actionFor(pieces("La niña contesta la pregunta.")[1].pic),
    "responder",
  );
  assert.equal(
    actionFor(
      pieces("Ella le tocó el hombro.").find((p) => p.key === "tocó").pic,
    ),
    "toca",
  );
  assert(
    !pieces("Ella tocó el piano bastante bien.").some(
      (p) => actionFor(p.pic) === "toca",
    ),
  );

  const train = trainMaterial();
  assert(
    !actionFor(
      train.find((row) => row.p.es === "Baja el volumen, por favor.").parts[0]
        .emoji,
    ),
  );
  // Check identities, not just totals. Each source includes its still and
  // text-only decisions, so losing an item while adding another also fails.
  const report = process.argv.includes("--report")
    ? process.argv[process.argv.indexOf("--report") + 1]
    : "";
  const totals = {},
    columns = [
      "source",
      "id",
      "Spanish",
      "part",
      "cue",
      "English",
      "picture",
      "scene",
      "status",
    ];
  const rows = [];
  const route = (type, id, line, index, es, en, pic, candidate = false) => {
    const scene = actionFor(pic);
    const status = scene
      ? "clip"
      : candidate
        ? "review"
        : pic
          ? "still"
          : "text";
    return [type, id, line, index, es, en, pic || "", scene || "", status];
  };
  function group(name, list) {
    const sha = createHash("sha256").update(JSON.stringify(list)).digest("hex");
    totals[name] = [list.length, list.filter((r) => r[7]).length, sha];
    if (report) rows.push(...list);
  }
  group(
    "cards",
    ALL_WORDS.map((w) =>
      route(
        "card",
        w.id,
        w.es,
        w.st,
        w.es,
        w.enLong || w.en,
        w.emoji,
        bank.has(w),
      ),
    ),
  );
  // First descriptions of unlabeled clips. Check the actual picture keys
  // used by cards and by spoken orders, including order-only scenes.
  const pictures = new Map();
  for (const pic of [
    ...ALL_WORDS.map((w) => w.emoji),
    ...[...commands].map((name) => pieces(name)[0].pic),
  ]) {
    const scene = actionFor(pic);
    if (scene) pictures.set(scene, pic);
  }
  for (const [left, right] of [
    ["brotar", "orar"], ["florecer", "orar"], ["aplaudir", "orar"],
    ["cava", "planta"], ["cava", "busca"], ["parar", "espera"],
    ["huye", "asustar"], ["jugar", "toma"], ["rodar", "empuja"],
    ["rodar", "recoge"], ["fruto", "toca"], ["agáchate", "recoge"],
    ["desayunar", "almorzar"], ["desayunar", "cenar"], ["desayunar", "come"],
    ["almorzar", "cenar"], ["almorzar", "come"], ["crecer", "brotar"],
    ["inflar", "soplar"], ["gritar", "susurrar"], ["sonreír", "reír"],
    ["abrazar", "consolar"], ["bañar", "cura"], ["arrastrar", "jala"],
    ["peinar", "saluda"],
    ["ilumina", "descubre"],
    ["izquierda", "esquiva"],
    ["derecha", "esquiva"],
    ["cenar", "dormir"],
    ["jugar", "devuelve"],
    ["habla", "repite"],
    ["responder", "preguntar"],
    ["responder", "explicar"],
    ["explicar", "preguntar"],
  ]) {
    const a = pictures.get(left), b = pictures.get(right);
    assert(a && b && similarActions(a, b) && similarActions(b, a), left + " / " + right);
  }
  const motionCards = ALL_WORDS.filter((w) => actionFor(w.emoji));
  for (const [i, a] of motionCards.entries())
    for (const b of motionCards.slice(i + 1)) {
      if (similarActions(a.emoji, b.emoji))
        assert(clash(a, b) && clash(b, a), a.es + " / " + b.es);
    }
  const forms = [...commands].sort();
  const orders = (type, pairs) =>
    group(
      type,
      pairs.flatMap(([id, words]) =>
        words.map((name, index) => {
          const p = pieces(name)[0];
          return route(type, id, name, index + 1, p.es, p.en, p.pic, true);
        }),
      ),
    );
  orders("orders", [["all", forms]]);
  orders("games", games);
  orders("roads", roads);
  const lines = questLines().sort(),
    corpus = new Set(lines);
  const sets = {
    examples: allSentences(),
    paths,
    ui,
    app,
    phrases: PHRASES.map((p) => p.es),
    hand: Object.keys(raw.line),
  };
  for (const [name, list] of Object.entries(sets)) {
    group(
      name,
      list.map((line, i) => {
        if (name !== "hand") assert(corpus.has(line), line);
        return [name, i + 1, line];
      }),
    );
  }
  const full = [],
    short = [],
    gaps = new Map();
  for (const [i, line] of [...new Set([...lines, ...sets.hand])].entries()) {
    const ps = pieces(line),
      told = ladder(line, () => true);
    const record = (p, j) =>
      route("line", i + 1, line, j + 1, p.es, p.en, p.pic, p.order);
    full.push(...ps.map(record));
    // Round-trip every split, including unillustrated and hand-cut text.
    const letters = (t) => t.toLowerCase().replace(/[^\p{L}\d]/gu, "");
    assert.equal(letters(ps.map((p) => p.es).join(" ")), letters(line), line);
    for (const p of ps)
      if (!actionFor(p.pic) && p.key && !p.pic)
        gaps.set(p.key, (gaps.get(p.key) || 0) + 1);
    if (told.whole) continue;
    const lead = told.show.filter((p) => !p.silent);
    assert.equal(lead.length, 1, line);
    const original = ps.find((p) => p.order);
    if (told.say === original.key)
      assert.equal(lead[0].pic, original.pic, line);
    short.push(
      route(
        "beginner",
        i + 1,
        line,
        1,
        told.say,
        lead[0].en,
        lead[0].pic,
        true,
      ),
    );
  }
  group("pieces", full);
  group("beginner", short);
  group(
    "train",
    train.flatMap(({ p, parts }) => [
      route("train", p.id, p.es, 0, p.es, p.en, lineArt(p, parts)),
      ...parts.map((w, i) =>
        route("cargo", p.id, p.es, i + 1, w.es, w.en, w.emoji),
      ),
    ]),
  );
  if (report) {
    fs.mkdirSync(report, { recursive: true });
    const tsv = (name, rs) =>
      fs.writeFileSync(
        report + "/" + name + ".tsv",
        rs
          .map((r) =>
            r.map((x) => String(x ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"),
          )
          .join("\n") + "\n",
      );
    tsv("routes", [
      columns,
      ...rows.filter((r) => r.length === columns.length),
    ]);
    tsv("sources", [
      ["source", "id", "line"],
      ...rows.filter((r) => r.length === 3),
    ]);
    tsv("review", [columns, ...rows.filter((r) => r[8] === "review")]);
    tsv("unpictured", [["form", "occurrences"], ...[...gaps].sort()]);
    fs.writeFileSync(
      report + "/coverage.json",
      JSON.stringify(totals, null, 2) + "\n",
    );
  }
  assert.deepEqual(
    totals,
    JSON.parse(
      fs.readFileSync("scripts/inspect/learning/action-coverage.json", "utf8"),
    ),
    "Action routes changed. Inspect --report output by source, sense and scene before refreshing the reviewed coverage.",
  );
}
