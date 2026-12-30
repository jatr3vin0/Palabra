/**
 * THE ENGINE OF AN OLD IPHONE. Loaded before a test (node -r) inside the container of Playwright 1.22, whose WebKit is that of iOS 15.4 (quality/old-engine.sh).
 * "playwright" is then the old one, every browser is its WebKit, and what that build already knew before the real iPhones did (roundRect came with iOS 16.0) is taken away again.
 */
const Module = require("node:module"), load = Module._load, http = require("node:http");
if (!globalThis.fetch) globalThis.fetch = (u) => new Promise((ok, no) => http.get(u, (r) => { const b = []; r.on("data", (d) => b.push(d)); r.on("end", () => { const t = Buffer.concat(b).toString(); ok({ ok: r.statusCode < 400, status: r.statusCode, text: async () => t, json: async () => JSON.parse(t) }); }); }).on("error", no));
// It paints without a graphics chip here: half a second for one picture of the map, and the browser then never came to the clocks of the page (the lesson waited for ever for a voice that was over). So every picture is followed by a rest.
const old = () => { let n = 0; const go = new Map(); window.requestAnimationFrame = (f) => { const id = ++n; go.set(id, setTimeout(() => { go.delete(id); f(performance.now()); }, 40)); return id; }; window.cancelAnimationFrame = (id) => { clearTimeout(go.get(id)); go.delete(id); }; for (const c of [CanvasRenderingContext2D, Path2D]) if (/native code/.test(String(c.prototype.roundRect))) delete c.prototype.roundRect; };
let engine;
Module._load = function (id, ...rest) {
  if (id !== "playwright" && id !== "@playwright/test") return load.call(this, id, ...rest);
  if (engine) return engine;
  const pw = load.call(this, process.env.OLD_PLAYWRIGHT || "/old/node_modules/playwright-core", ...rest), type = pw.webkit, launch = type.launch.bind(type);
  const own = async () => { const b = await launch(), context = b.newContext.bind(b); b.newContext = async (o = {}) => { const x = await context(o); await x.addInitScript(old); return x; }; b.newPage = async (o) => (await b.newContext(o)).newPage(); return b; };
  const one = { name: () => "webkit 15.4", launch: own, executablePath: () => type.executablePath() };
  return (engine = { ...pw, webkit: one, chromium: one, devices: pw.devices });
};
