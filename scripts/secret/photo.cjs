// Photo sheet of 3D models: look at every model with your own eyes before it goes into the game.
//   node scripts/secret/photo.cjs <out.png> <columns> <model>[:<movement>[:<moment 0..1>[:<turn in degrees>]]] ...
// Example, one model from four sides:
//   node scripts/secret/photo.cjs /tmp/fire.png 4 fire-dragon:Breathe\ Fire:0.5:0 fire-dragon:Fly:0.3:90 fire-dragon:Bite:0.4:180 fire-dragon:Roar:0.5:270
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "../.."), ready = "src-art/secret/ready";
const [, , out, cols, ...models] = process.argv, size = 400;
const list = models.map((m) => {
  const [n, clip = "", at = "0.3", turn = "0"] = m.split(":");
  const file = [n, `${ready}/villains/${n}.glb`, `${ready}/heroes/${n}.glb`, `${ready}/places/${n}.glb`].find((f) => fs.existsSync(path.join(root, f)));
  if (!file) throw new Error("no such model: " + n);
  return [file, clip, +at, +turn];
});
const type = { ".js": "text/javascript", ".html": "text/html", ".glb": "model/gltf-binary" };
const server = http.createServer((q, a) => {
  const f = path.join(root, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(root)) return a.writeHead(404).end();
  fs.readFile(f, (e, b) => (e ? a.writeHead(404).end() : a.writeHead(200, { "content-type": type[path.extname(f)] ?? "application/octet-stream" }).end(b)));
}).listen(0, "127.0.0.1", async () => {
  const b = await chromium.launch(), rows = Math.ceil(list.length / +cols);
  const p = await b.newPage({ viewport: { width: size * +cols, height: size * rows } });
  p.on("pageerror", (e) => console.log("page error:", e.message));
  const u = new URLSearchParams({ list: JSON.stringify(list), cols, size });
  await p.goto(`http://127.0.0.1:${server.address().port}/scripts/secret/photo.html?${u}`);
  await p.waitForFunction("window.done", null, { timeout: 100000 });
  for (const r of await p.evaluate("window.done")) console.log(r.error ? `ERROR ${r.file} ${r.error}` : `${path.basename(r.file)}  ${r.triangles} triangles  ${r.meshes} parts  ${r.clips.join(" | ")}`);
  await p.screenshot({ path: out }); await b.close(); server.close();
});
