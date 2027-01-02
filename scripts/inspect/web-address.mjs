// The finished folder as Cloudflare Pages takes it (docs/DEPLOY-CLOUDFLARE.md): not too many files, none too big, an own page for "not found", nothing in it that does not belong to the game.
// Found on 30 Dec 2026, before the first release: without 404.html Pages answers every missing file with the start page and "200 all right". A page that waits for its program during an update then loads itself again and again.
//   node scripts/inspect/web-address.mjs [dist-quest]
import { createHash } from "node:crypto";
import fs from "node:fs"; import path from "node:path";
const D = path.resolve(process.argv[2] ?? "dist-quest"), all = [], walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : all.push([path.relative(D, f), fs.statSync(f).size]); } }; walk(D);
let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", text); }, has = (f) => all.some(([x]) => x === f), text = (f) => (has(f) ? fs.readFileSync(path.join(D, f), "utf8") : "");
const big = all.reduce((a, b) => (b[1] > a[1] ? b : a)), tops = [...new Set(all.map(([f]) => f.split("/")[0]))];
say(all.length > 10000 && all.length <= 19000, `${all.length} files (the free plan takes 20,000; from 19,000 on this check warns)`);
say(big[1] < 25 * 1048576, `the biggest file has ${(big[1] / 1048576).toFixed(1)} MB (25 allowed): ${big[0]}`);
say(/http-equiv="refresh" content="0;url=\/"/.test(text("404.html")) && !/quest-/.test(text("404.html")), "404.html is there: a missing file is said to be missing, a mistyped address leads to the game");
const missing = ["index.html", "sw.js", "app.webmanifest", "_headers", "favicon.png", "icons/apple-180.png", "voice-clips/manifest.json"].filter((f) => !has(f)); say(!missing.length, "page, helper for playing without signal, icon, list of recordings: " + (missing.length ? "MISSING " + missing.join(", ") : "all there"));
const rules = text("_headers").split("\n").filter((l) => l.startsWith("/")), empty = rules.filter((r) => !all.some(([f]) => (r.endsWith("*") ? ("/" + f).startsWith(r.slice(0, -1)) : "/" + f === r))); say(rules.length > 5 && !empty.length, `_headers: ${rules.length} rules, each for something that exists${empty.length ? ", NOT: " + empty.join(", ") : ""}`);
// This directory combines Vite output and copied media. Only accept a complete,
// referenced set. In particular an absent folder must fail too.
function adventure() {
  const dir = path.join(D, "secret");
  if (!fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) return "missing directory";
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = new Set(entries.map(e => e.name));
  for (const entry of entries) {
    if (!entry.isFile() || fs.statSync(path.join(dir, entry.name)).size > 5 * 1048576) return entry.name;
  }
  const app = all.filter(([f]) => /^assets\/quest-[\w-]+\.js$/.test(f)).map(([f]) => text(f)).join("\n");
  const take = (stem, ext, owner) => {
    const file = [...files].find(f => new RegExp(`^${stem}-[\\w-]{8}\\.${ext}$`).test(f));
    if (!file || !owner.includes("secret/" + file)) return;
    files.delete(file);
    return file;
  };
  const script = take("Crossing", "js", app);
  if (!script || !take("Crossing", "css", app)) return "missing or unreferenced adventure code or styles";
  const bundle = text("secret/" + script);
  const models = { heroes: ["boy", "girl", "armor", "grip"], villains: ["goblin", "bat", "slime", "wyvern", "sea-serpent", "stone-golem", "stone-gargoyle", "giant-spider", "dragon", "chimera", "werewolf", "sand-worm", "fire-dragon", "minotaur", "ogre", "ghost-knight"], places: ["rolled-scroll", "twisted-dead-oak"] };
  for (const [group, names] of Object.entries(models)) {
    for (const name of names) {
      const file = take(name, "glb", bundle);
      const source = new URL(`../../src-art/secret/ready/${group}/${name}.glb`, import.meta.url);
      if (!file || !fs.readFileSync(path.join(dir, file)).equals(fs.readFileSync(source))) return name;
    }
  }
  const media = { jpg: ["earth", "relief", "rock", "stones", "peaks", "hollow", "fair", "gorge"], mp3: ["guide", "mateo", "prompts", "salmo", "peregrinos", "peregrinas", "efesios", "rutas"] };
  for (const [ext, names] of Object.entries(media)) {
    for (const name of names) {
      const file = take(name, ext, bundle);
      if (!file) return name;
      const bytes = fs.readFileSync(path.join(dir, file));
      const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
      const source = new URL("../../public/secret/" + file, import.meta.url);
      if (file !== `${name}-${hash}.${ext}` || !fs.existsSync(source) || !bytes.equals(fs.readFileSync(source))) return file;
    }
  }
  return [...files].join(", ");
}
const fault = adventure();
say(!fault, "exact adventure files referenced by the game, matching models and recordings and textures" + (fault ? ", check " + fault : ""));
const KNOWN = ["404.html", "_headers", "app.webmanifest", "assets", "favicon.png", "hero", "icons", "index.html", "music", "pictos", "sfx", "sw.js", "voice-clips"], strange = tops.filter((t) => !KNOWN.includes(t) && (t !== "secret" || !!fault)), maps = all.filter(([f]) => /\.map$|(^|\/)\.|\.(ts|tsx|py|sh|env)$/.test(f)); say(!strange.length && !maps.length, "nothing else in the folder" + (strange.length + maps.length ? ", BUT: " + [...strange, ...maps.map((m) => m[0])].slice(0, 6).join(", ") : ""));
const keys = all.filter(([f]) => /\.(js|html|json|webmanifest|css)$|^_/.test(f)).filter(([f]) => /AIza[\w-]{30}|\bhf_[A-Za-z]{30}|\bgh[pousr]_[A-Za-z0-9]{30}|\bsk-[a-z]+-[\w-]{20}|BEGIN [A-Z ]*PRIVATE KEY|@privaterelay\./.test(fs.readFileSync(path.join(D, f), "utf8"))); say(!keys.length, "no key, password or private address in it" + (keys.length ? ", BUT in " + keys.map((k) => k[0]).join(", ") : ""));
console.log(`web address: 8 looks, ${bad} faults`); process.exit(bad ? 1 : 0);
