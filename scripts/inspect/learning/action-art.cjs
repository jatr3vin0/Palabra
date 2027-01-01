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
          build.onResolve(
            { filter: /^\.\/(art|hero|pictos)$/ },
            ({ path }) => ({ path, namespace: "record" }),
          );
          build.onLoad({ namespace: "record", filter: /.*/ }, ({ path }) => ({
            resolveDir: process.cwd() + "/src/quest",
            contents: {
              "./art":
                'export function artPic(a){record(a);return {naturalWidth:100,naturalHeight:100}};export const drawArt=(g,n)=>!!artPic("art/"+n)',
              "./hero":
                'export {running,POSES} from "./hero.ts"; export const paintHero=(g,p,l)=>{record((l.who==="girl"?"me":"peer")+"-"+p.view);return true}; export const paintWalk=(g,l)=>paintHero(g,{view:"walk"},l)',
              "./pictos":
                'export function checkedCell(a,i){record("pic:"+a+":"+i);return {}};export const picWanted=()=>{}',
            }[path],
          }));
        },
      },
    ],
  });
  const assets = new Set(),
    mod = { exports: {} };
  const g = new Proxy(
    { canvas: { width: 192 }, globalAlpha: 1 },
    { get: (t, k) => t[k] ?? (() => {}) },
  );
  const document = { createElement: () => ({ getContext: () => g }) };
  require("node:vm").runInNewContext(code.outputFiles[0].text, {
    module: mod,
    document,
    record: (a) => assets.add(a),
  });
  const api = mod.exports,
    names = api.actionNames();
  assert.equal(names.size, 142);
  const manifest = {};
  api.actionPlayer(() => ({ who: "girl" }));
  for (const word of [...names].sort()) {
    assets.clear();
    for (let i = 0; i < 180; i++)
      assert(api.drawAction(g, word, 0, 0, 192, i * 34), word);
    manifest[word] = [...assets].sort().join(" ");
  }
  assert.equal(manifest.camina, "me-walk", "camina must use the painted walking sheet");
  assert.equal(manifest.corre, "me-side", "keep the original running sheet");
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
