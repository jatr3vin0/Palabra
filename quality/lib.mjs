// Small helpers of the quality system: fingerprints of what is being tested, the static server, reading results.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const WORK = process.env.QUALITY_DIR ? path.resolve(process.env.QUALITY_DIR) : path.join(ROOT, ".quality");
export const at = (...p) => path.join(ROOT, ...p);
export const sha = (x) => createHash("sha1").update(x).digest("hex");
export const readJson = (f, other) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return other; } };
export const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
export const walk = (dir, out = []) => { if (fs.existsSync(dir)) for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (!/^(node_modules|__pycache__|\.git)$/.test(e.name)) walk(p, out); } else out.push(p); } return out; };

/** "src/quest/games/**", "src/quest/{keep,box}.ts", "docs/*.md" against a path from the root of the repository. */
const braces = (g) => { const m = /\{([^{}]*)\}/.exec(g); return m ? m[1].split(",").flatMap((x) => braces(g.slice(0, m.index) + x + g.slice(m.index + m[0].length))) : [g]; };
export const matches = (file, glob) => braces(glob).some((g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\0/g, ".*") + "$").test(file));

/** Fingerprint of folders and files as they lie on the disk now (not as they are committed). */
const seen = new Map();
export function printOf(paths) {
  const key = paths.join("|"); if (seen.has(key)) return seen.get(key);
  const h = createHash("sha1");
  for (const p of paths) for (const f of (fs.existsSync(at(p)) && fs.statSync(at(p)).isDirectory() ? walk(at(p)).sort() : [at(p)])) h.update(path.relative(ROOT, f) + "\0" + (fs.existsSync(f) ? sha(fs.readFileSync(f)) : "missing") + "\n");
  const r = h.digest("hex").slice(0, 16); seen.set(key, r); return r;
}

/** The finished program in three parts, so that a new recording does not send all 550 levels round again: program (code, page, data), pictures, sounds (with the list that says which recording belongs to which line).
 *  The number of the build in index.html and sw.js is left out: two builds of the same source are the same program. */
export function siteParts(site) {
  const worker = path.join(site,"sw.js");
  const build = fs.existsSync(worker) && fs.readFileSync(worker,"utf8").match(/const BUILD = "([a-f0-9]{10})"/)?.[1];
  const parts = { program: createHash("sha1"), pictures: createHash("sha1"), sounds: createHash("sha1") }; let files = 0;
  for (const f of walk(site).sort()) {
    const rel = path.relative(site, f); let body = fs.readFileSync(f); files++;
    // Only a matching pair may vary between equivalent builds. A mixed
    // upload writes to the wrong shell even if every asset is identical.
    if (build && rel === "sw.js") body = body.toString().replace('const BUILD = "' + build + '"', "BUILD");
    if (build && rel === "index.html") body = body.toString().replace("shell-" + build, "shell");
    parts[/\.(webp|png|jpg|svg)$/.test(rel) ? "pictures" : /\.(mp3|bin|ogg|m4a)$|^voice-clips\/.*\.json$/.test(rel) ? "sounds" : "program"].update(rel + "\0" + sha(body) + "\n");
  }
  return { ...Object.fromEntries(Object.entries(parts).map(([k, h]) => [k, h.digest("hex").slice(0, 16)])), files };
}

/** Every file a test is made of: the script and, from there on, each file of this repository it names. A changed helper makes the old result worthless. */
export function filesOf(cmd) {
  const todo = [], done = new Set(), add = (p) => { if (fs.existsSync(p) && fs.statSync(p).isFile() && !done.has(p) && p.startsWith(ROOT) && !p.includes("node_modules")) { done.add(p); todo.push(p); } };
  for (const w of cmd.split(/[\s"'=]+/)) if (/\.(cjs|mjs|js|ts|mts|py|sh|tsv|json)$/.test(w)) { add(at(w)); for (const p of [...done]) for (const d of [path.dirname(p), path.dirname(path.dirname(p))]) add(path.resolve(d, w)); }
  while (todo.length) {
    const f = todo.pop(); if (/\.(tsv|json|txt|md)$/.test(f)) continue; const text = fs.readFileSync(f, "utf8").replace(/^\s*(\/\/|\*|\/\*|#).*$/gm, "").replace(/\s\/\/ .*$/gm, ""), dir = path.dirname(f); // files that are only talked about do not count
    for (const [, s] of text.matchAll(/["'`/ ]((?:\.{0,2}\/)?[\w@./-]*[\w-]+\.(?:cjs|mjs|ts|mts|py|sh|tsv))\b/g)) for (const base of [dir, ROOT, at("scripts/inspect"), at("scripts/qa")]) add(path.resolve(base, s));
    for (const [, s] of text.matchAll(/(?:from|require\(|import) ?["'](\.[^"']+)["']/g)) for (const x of ["", ".ts", ".mts", ".cjs", ".mjs", "/index.ts"]) add(path.resolve(dir, s + x));
    if (/\.py$/.test(f)) for (const [, s] of text.matchAll(/\bimport ([\w, ]+)/g)) for (const m of s.split(/[ ,]+/)) add(path.join(dir, m + ".py"));
  }
  return [...done].filter((p) => !p.startsWith(at("src") + path.sep)).sort();
}

const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", mp3: "audio/mpeg", webmanifest: "application/manifest+json", woff2: "font/woff2", svg: "image/svg+xml" };
/** A plain web server for one folder. */
export const serve = (dir, port) => new Promise((ok, no) => {
  const s = http.createServer((q, r) => {
    let f; try { f = path.join(dir, decodeURIComponent(q.url.split("?")[0])); } catch { r.writeHead(400); return r.end(); }
    if (f.endsWith("/")) f += "index.html"; if (!f.startsWith(dir) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end("not found"); }
    r.writeHead(200, { "Content-Type": TYPES[f.split(".").pop()] ?? "application/octet-stream", "Content-Length": fs.statSync(f).size, "Last-Modified": fs.statSync(f).mtime.toUTCString() }); if (q.method === "HEAD") return r.end(); fs.createReadStream(f).pipe(r);
  });
  s.on("error", no); s.listen(port, "127.0.0.1", () => ok({ port: s.address().port, close: () => { s.closeAllConnections?.(); s.close(); } }));
});

// ---- what a test says ----------------------------------------------------------------------------------------------
export const FAILS = /^\s*(BAD|BROKE|UNDONE|NOT OK|FAIL(ED|URE)?|✗|STUCK)\b.*|^\s*FAULTS?:? (?!0\b)\S.*|.*"pass":false.*|.*"ok":false.*|^\s*\w*Error: .*|^.*UnhandledPromise.*/gm;
export const DONE = /^\s*ok\b|\bOK\b|"pass":true|"ok":true|^\s*PASS\b/gm;
/** How many cases the output proves. `cases` = a pattern to count, or one whose first group is a number (they are added up). */
export function countCases(text, cases = DONE) {
  let n = 0; for (const m of text.matchAll(cases)) n += m.length > 1 && /^[\d,]+$/.test(m[1] ?? "") ? +m[1].replace(/,/g, "") : 1; return n;
}
/** The verdict on one run. A test that ends with 0 is not green yet: it must have come to its end, looked at every case it is known to have, and found nothing. */
export function judge(check, run, expected) {
  const text = run.text, cases_ = check.cases === "exit" ? +(run.code === 0) : null, bad = [...text.matchAll(check.fails ?? FAILS)].map((m) => m[0].trim().slice(0, 400)), cases = cases_ ?? countCases(text, check.cases), want = expected?.cases?.[check.id];
  if (run.timeout) return { status: "TIMEOUT", cases, want, why: `not finished after ${check.limit} s`, bad };
  if (check.blocked && run.code === check.blocked) return { status: "BLOCKED", cases, want, why: text.trim().split("\n").pop(), bad };
  if (bad.length) return { status: "FAIL", cases, want, why: bad[0], bad, silent: run.code === 0 || undefined };
  if (run.code !== 0) return { status: check.review && run.code === 3 ? "REVIEW" : "FAIL", cases, want, why: (check.review && run.code === 3 && text.split("\n").find((l) => /not what was approved|nobody has approved|^LOOK/.test(l))) || text.trim().split("\n").slice(-3).join(" / ").slice(-400) || `ended with ${run.code} and said nothing`, bad };
  if (check.end && !check.end.test(text)) return { status: "INCOMPLETE", cases, want, why: "ended with 0 before its last line: " + check.end, bad };
  const own = check.verify?.(text, expected); if (own) return { status: "FAIL", cases, want, why: own, bad: [own] };
  if (want === undefined) return { status: "INCOMPLETE", cases, want, why: "nobody has written down how many cases this check has: node quality/run.mjs accept cases " + check.id, bad };
  if (!Number.isSafeInteger(want) || want <= 0 || !Number.isSafeInteger(cases))
    return { status: "INCOMPLETE", cases, want, why: "case counts must be positive whole numbers", bad };
  if (cases < want) return { status: "INCOMPLETE", cases, want, why: `${cases} cases done, ${want} expected`, bad };
  // A number that was never raised protects nothing: "hud-full" did 330 cases and 1 was written down, so a run that looked at a single game would have been green (30 Dec 2026).
  if (cases > want * 1.5 && cases > want + 5) return { status: "INCOMPLETE", cases, want, why: `${cases} cases done, but only ${want} are written down, so half a run would be green too: node quality/run.mjs accept cases ${check.id}`, bad };
  return { status: "PASS", cases, want, bad };
}
