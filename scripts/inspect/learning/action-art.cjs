// Collect the existing pictures used anywhere in each loop, including the
// second object in toca and the other person's poses. Run from the repo root.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const output = "src/quest/data/action-art.json";

async function main() {
  const code = await esbuild.build({
    stdin: {
      contents:
        'export {drawAction, actionPlayer} from "./src/quest/actions"; export {actionNames} from "./src/quest/actionWords";',
      resolveDir: process.cwd(),
    },
    format: "cjs",
    bundle: true,
    write: false,
    plugins: [
      {
        name: "record-action-art",
        setup(build) {
          // Real pose selection and motion. Only the final image calls are replaced.
          build.onResolve({ filter: /^\.\/(art|hero|pictos)$/ }, ({ path }) => ({
            path,
            namespace: "record",
          }));
          build.onLoad({ namespace: "record", filter: /.*/ }, ({ path }) => ({
            resolveDir: process.cwd() + "/src/quest",
            contents: {
              "./art":
                'export function artPic(a){record(a);return {naturalWidth:100,naturalHeight:100}};export const drawArt=(g,n)=>!!artPic("art/"+n)',
              "./hero":
                'export {running,POSES} from "./hero.ts"; export const paintHero=(g,p,l)=>{record((l.who===actor()?"me":"peer")+"-"+p.view);return true}; export const paintActivity=(g,l,view,i)=>{recordPose(view,i);return paintHero(g,{view},l)}; export const paintWalk=(g,l)=>paintHero(g,{view:"walk"},l)',
              "./pictos":
                'export function checkedCell(a,i){record("pic:"+a+":"+i);return {}};export const picWanted=()=>{}',
            }[path],
          }));
        },
      },
    ],
  });
  // First appearances in playback order. A reversed pair is a different
  // story, even if it uses exactly the same art and has the same duration.
  const stories = {
    brotar: ["nature", 0, 1, 2, 3], crece: ["nature", 2, 3],
    florecer: ["nature", 4, 5, 6, 7],
    crecer: ["change", 0, 1], fuga: ["change", 2, 3],
    cura: ["change", 4, 5], repara: ["change", 6, 7],
    esconder: ["pastime", 0, 1], bañar: ["pastime", 2, 3],
    desayunar: ["pastime", 4, 5], almorzar: ["pastime", 6, 7],
    coser: ["craft", 0, 1], inflar: ["craft", 2, 3],
    atar: ["craft", 4, 5], arrastrar: ["craft", 6, 7],
    rema: ["friends", 0, 1], abrazar: ["friends", 2, 3],
    besar: ["friends", 4, 5], gritar: ["friends", 6, 7],
    sonreír: ["voice", 0, 1], estornudar: ["voice", 2, 3],
    soplar: ["voice", 4, 5], susurrar: ["voice", 6, 7],
  };
  const poses = new Set();
  const assets = new Set(),
    mod = { exports: {} };
  const g = new Proxy(
    { canvas: { width: 192 }, globalAlpha: 1 },
    { get: (t, k) => t[k] ?? (() => {}) },
  );
  const document = { createElement: () => ({ getContext: () => g }) };
  let who;
  require("node:vm").runInNewContext(code.outputFiles[0].text, {
    module: mod,
    document,
    actor: () => who,
    recordPose: (sheet, index) => poses.add(sheet + "/" + index),
    record: (a) => assets.add(a),
  });
  const api = mod.exports,
    names = api.actionNames();
  assert.equal(names.size, 219);
  for (const word in stories) assert(names.has(word), word);
  const manifest = {};
  api.actionPlayer(() => ({ who }));
  for (const word of [...names].sort()) {
    assets.clear();
    for (who of ["boy", "girl"]) {
      poses.clear();
      for (let i = 0; i < 180; i++) assert(api.drawAction(g, word, 0, 0, 192, i * 34), word);
      if (stories[word]) {
        const [sheet, ...cells] = stories[word];
        assert.deepEqual([...poses], cells.map(i => sheet + "/" + i), who + " / " + word);
        assert.deepEqual([...assets], ["me-" + sheet], word + " must use only its painting");
      }
    }
    assert(word === "explota" || [...assets].some((a) => a.startsWith("me-")), word);
    manifest[word] = [...assets].sort().join(" ");
  }
  assert.equal(manifest.camina, "me-walk", "camina must use the painted walking sheet");
  assert.equal(manifest.corre, "me-side", "keep the original running sheet");
  for (const [sheet, words] of Object.entries({
    meal: ["come", "bebe", "llama", "cenar"],
    wash: ["lava", "moja", "respira", "seca"],
    ride: ["maneja", "frena"],
    teach: ["preguntar", "explicar"],
    feel: ["asustar", "acostarse", "desmayarse", "celebrar"],
    kind: ["consolar", "ayuda", "responder"],
    work: ["cosechar", "abriga", "cuelga"],
    garden: ["cava", "riega", "alimenta"],
    kitchen: ["batir", "freír", "cocinar", "cortar"],
    hobby: ["recortar", "limpiar", "clavar", "dibujar"],
    hand: ["ponte", "busca", "canta"],
    sport: ["patear", "entrenar", "pescar", "fotografiar"],
    care: ["acariciar", "oler", "lavarse", "peinar"],
    school: ["corrige", "completa", "bailar"],
    daily: ["seca", "mira", "pinta", "escribir"],
    express: ["dormir", "llorar", "reír", "aplaudir"],
  }))
    for (const name of words) assert(manifest[name]?.includes("me-" + sheet), name);
  assert.equal(manifest.responder, "me-kind");
  assert.equal(manifest.explota, "art/bomb art/e-boom");
  assert(!manifest.rema.includes("pic:"));
  assert(manifest.frena.includes("r-fence"));
  assert(manifest.toca.includes("art/ballred"));
  if (process.argv.includes("--write"))
    fs.writeFileSync(output, JSON.stringify(manifest, null, 2) + "\n");
  else
    assert.deepEqual(
      manifest,
      JSON.parse(fs.readFileSync(output, "utf8")),
      "Refresh offline props with node scripts/inspect/learning/action-art.cjs --write",
    );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
