// Exercise the shipping deck with real data, independent of browser randomness.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
require.extensions[".ts"] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
    f,
  );
const {
  chambers,
  letterName,
  chamberCall,
  letters,
} = require("../../src/quest/games/templeDeck.ts");
const vocab = require("../../src/quest/data/vocab5000.json");
const clips = require("../../dist-quest/voice-clips/manifest.json").clips
  .narrator;
const cases =
  "es-tre-lla ser-pien-te san-tua-rio ma-ri-po-sa puen-te gue-rra gui-ta-rra hie-lo fue-go que-so" +
  " vien-to he-la-do gue-rre-ro pin-güi-no ca-rre-te-ra puer-ta a-é-re-o pa-í-ses ra-í-ces" +
  " a-hí-ja-do pro-hí-be ve-hí-cu-lo a-ho-ra mu-cha-cho trans-por-te cons-truir tra-ba-jo bra-zo bai-le o-í-do pá-ja-ro ma-ña-na que-ri-do cuán-to ár-bol a-pre-cio vio-lín mur-cié-la-go a-bra-zo ca-mión";
const missing = new Map();
let total = 0,
  spoken = 0,
  rooms = 0;
for (const item of cases.split(" ")) {
  const word = item.replaceAll("-", "");
  assert.deepEqual(
    chambers(word),
    word.length <= 4 ? [word] : item.split("-"),
    word,
  );
}
for (const w of vocab) {
  const word = letters(w);
  if (!word || w.es.includes(" ")) continue;
  const parts = chambers(word);
  assert.equal(parts.join(""), word);
  assert.ok(
    parts.every((p) => p.length > 0 && p.length <= 6),
    word + " " + parts,
  );
  total++;
  for (const ch of word) assert.ok(letterName(ch), word);
  if (parts.length === 1) continue;
  for (const p of parts) {
    rooms++;
    const call = chamberCall(p);
    if (call) {
      assert.equal(call, p === "trón" ? "tron" : p);
      assert.ok(clips[call], p);
      spoken++;
    } else {
      const row = missing.get(p) ?? {
        section: p,
        occurrences: 0,
        example: parts.join("-"),
        inManifest: Boolean(clips[p]),
      };
      row.occurrences++;
      missing.set(p, row);
    }
  }
}
if (process.argv[2]) {
  const rows = [...missing.values()].sort(
    (a, b) => b.occurrences - a.occurrences,
  );
  fs.writeFileSync(
    process.argv[2],
    [
      "Section,Occurrences,Example,Possible existing clip",
      ...rows.map((r) =>
        [r.section, r.occurrences, r.example, r.inManifest].join(","),
      ),
    ].join("\n") + "\n",
  );
}
console.log(
  JSON.stringify({
    total,
    rooms,
    spoken,
    distinctMissing: missing.size,
    cases: cases.split(" ").length,
  }),
);
