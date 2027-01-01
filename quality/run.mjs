#!/usr/bin/env node
// THE QUALITY SYSTEM OF PALABRA. Read quality/README.md.
//   node quality/run.mjs quick            what is always checked + what the changed files can have broken (minutes)
//   node quality/run.mjs full             everything that must be green before joining or releasing
//   node quality/run.mjs deep             full + a year with a family, wild fingers, older programs, long runs
//   options:  --since <commit>  what counts as changed (default: where this branch left the main line, or the last commit, and everything not committed)
//             --only a,b*       only these checks          --fresh  use no older result       --lanes 3     --shard 2/4  one part of four (for several computers)
//             --site <folder>   test this finished build instead of building                  --plan        only say what would run
//   node quality/run.mjs merge <folder> [...]    puts the parts of --shard together and gives the one verdict
//   node quality/run.mjs accept inventory | cases <id,...>      after looking: writes today's games, words, recordings / numbers of cases into quality/expected/
//   ends with 0 only when every planned check ran to its end on exactly this version and is green · 1 something is broken · 2 something was not checked · 3 a person has to look
import { spawn, spawnSync, execSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { ROOT, WORK, at, sha, readJson, git, matches, printOf, siteParts, walk, filesOf, serve, judge } from "./lib.mjs";
const { checks: base, games, roads } = await import(process.env.QUALITY_CHECKS ? "file://" + process.env.QUALITY_CHECKS : "./checks.mjs"); // (another list only for quality/selftest.mjs)
import { AREAS } from "./areas.mjs";

const argv = process.argv.slice(2), cmd = argv[0], opt = (n, d) => { const i = argv.indexOf("--" + n); return i < 0 ? d : argv[i + 1]; }, has = (n) => argv.includes("--" + n);
const MODES = ["quick", "full", "deep"], EXP = process.env.QUALITY_EXPECTED || at("quality/expected"), EXPR = path.relative(ROOT, EXP), exp = () => ({ ...readJson(path.join(EXP, "things.json"), {}), ...readJson(path.join(EXP, "checks.json"), {}) });
const GOOD = "PASS", short = (s, n = 150) => String(s ?? "").replace(/\s+/g, " ").slice(0, n), mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const E = exp(), all = [...base, ...games(E.games ?? []), ...roads(E.roads ?? 0)];

// ---- what runs --------------------------------------------------------------------------------------------------------------------
/** The files that were changed, and the parts of the program they belong to. */
function changes() {
  // a commit nobody knows (the first push of a new line of work says 000000…) must not mean "nothing was changed": then everything of QUICK runs
  let since = opt("since"); const lost = since && !/^[0-9a-f]{40}$/.test(git("rev-parse", "-q", "--verify", `${since}^{commit}`)) ? since : ""; if (lost) since = ""; if (!since) { const up = ["origin/path-link", "origin/master"].map((b) => git("merge-base", "HEAD", b)).filter(Boolean); since = up.find((c) => c !== git("rev-parse", "HEAD") && +git("rev-list", "--count", `${c}..HEAD`) < 40) || git("rev-parse", "HEAD~1"); }
  const files = [...new Set([...git("-c", "core.quotepath=off", "diff", "--name-only", since || "HEAD").split("\n"), ...git("-c", "core.quotepath=off", "ls-files", "-o", "--exclude-standard").split("\n")])].filter(Boolean), areas = new Set(), strange = lost ? [`the commit ${short(lost, 12)} to compare with is not here`] : [];
  for (const f of files) { const a = Object.keys(AREAS).filter((k) => AREAS[k].files.some((g) => matches(f, g))); if (!a.length) strange.push(f); (a.some((k) => k !== "papers") ? a.filter((k) => k !== "papers") : a).forEach((k) => areas.add(k)); }
  return { since, files, areas, strange };
}
/** The games whose own file was changed (null = a shared file: all of them). */
function gamesOf(files) {
  const own = files.filter((f) => matches(f, "src/quest/games/**")), ids = new Set();
  for (const f of own) { if (AREAS.engine.files.some((g) => matches(f, g)) || !fs.existsSync(at(f))) return null; const t = fs.readFileSync(at(f), "utf8"), here = E.games.filter((g) => new RegExp(`id: ?"${g}"`).test(t)); if (!here.length) return null; here.forEach((g) => ids.add(g)); }
  return ids;
}
function plan() {
  let list = all, note = []; const only = opt("only");
  if (only) { const pats = only.split(","); list = all.filter((c) => pats.some((p) => matches(c.id, p))); const none = pats.filter((p) => !all.some((c) => matches(c.id, p))); if (none.length) throw Error("there is no check " + none.join(", ")); }
  else if (cmd === "quick") {
    const ch = changes(), wide = ch.strange.length > 0, shared = [...ch.areas].some((a) => AREAS[a].shared); note.push(`changed since ${short(ch.since, 9)}: ${ch.files.length} files in: ${[...ch.areas].join(", ") || "nothing"}`); if (wide) note.push("belongs to no part, so everything of QUICK runs: " + ch.strange.slice(0, 5).join(", "));
    const hit = (c) => c.when.includes("always") || wide || c.when.some((a) => ch.areas.has(a)); const gs = gamesOf(ch.files), tests = new Set(ch.files.filter((f) => /^scripts\//.test(f)).map((f) => at(f)));
    const RISK = [1, 3, 10, 15, 25, 29, 33, 40]; // roads that broke most often
    // A change to a check itself must also select it, including QUICK
    // checks and workers dispatched by a shell loop.
    const edited = c => c.inputs?.some(p => ch.files.some(f => f === p || f.startsWith(p + "/"))) ||
      (tests.size && filesOf(c.cmd).some(f => tests.has(f)));
    list = base.filter(c => c.mode !== "deep" && (edited(c) || (c.mode === "quick"
      ? hit(c) : wide || shared ? hit(c) : c.when.some(a => a !== "engine" && ch.areas.has(a)) && c.limit <= 900)));
    // Invasores and Neón also exercise three floors and three same-socket
    // cases at each stress level. verifyGame independently checks every key.
    if (wide || shared || (ch.areas.has("games") && gs === null)) { list.push(...games(E.games, true).filter((c) => (E.games.indexOf(c.game) % 2 ? /l$/ : /p$/).test(c.id)).map((c) => ({ ...c, id: c.id + "-quick", env: { ...c.env, LEVELS: "1,10" }, cases: c.cases, atLeast: ["invasores", "neon"].includes(c.game) ? 46 : 28 }))); note.push("a shared part was changed: all 55 games at all 10 levels, stress cases at 1, 5 and 10, one upright, the next sideways. Run FULL before joining."); }
    else if (gs?.size) list.push(...games([...gs]));
    if (wide || shared || ch.areas.has("roads")) { list.push(...roads(E.roads).filter((c) => RISK.includes(c.road) && (c.road % 2 ? /p$/ : /l$/).test(c.id))); note.push(`roads: ${RISK.length} of ${E.roads}, those that broke most often. Run FULL before joining.`); }
  } else if (cmd === "full") list = all.filter((c) => c.mode !== "deep");
  const ids = list.map((c) => c.id), twice = ids.filter((x, i) => ids.indexOf(x) !== i); if (twice.length) throw Error("twice in the plan: " + twice.join(", "));
  if (!only && cmd !== "quick") { const must = MODES.slice(0, MODES.indexOf(cmd) + 1).flatMap((m) => E.checks[m]), gone = must.filter((x) => !ids.includes(x)); if (gone.length) { note.push("MISSING from the list of checks: " + gone.join(", ")); list = [...list, ...gone.map((id) => ({ id, area: "tests", proves: "it stands in quality/expected/checks.json", gone: true, when: [], uses: [], limit: 1 }))]; } }
  const sh = /^(\d+)\/(\d+)$/.exec(opt("shard", "")); if (sh) { const parts = Array.from({ length: +sh[2] }, () => ({ n: 0, l: [] })); for (const c of [...list].sort((a, b) => (E.seconds?.[b.id] ?? 60) - (E.seconds?.[a.id] ?? 60))) { const p = parts.reduce((a, b) => (b.n < a.n ? b : a)); p.l.push(c); p.n += E.seconds?.[c.id] ?? 60; } list = parts[+sh[1] - 1].l; }
  return { list, note, planned: ids };
}

// ---- getting ready ----------------------------------------------------------------------------------------------------------------
function tools(list) { // what this computer needs; said in one go, with the way to get it
  const no = [], run = (c, a) => spawnSync(c, a, { encoding: "utf8" }), npmRoot = run("npm", ["root", "-g"]).stdout?.trim() || "", env = { ...process.env, TZ: "UTC", NODE_PATH: [process.env.NODE_PATH, at("node_modules"), npmRoot].filter(Boolean).join(path.delimiter) };
  if (list.some((c) => c.id === "voice") && run("ffmpeg", ["-version"]).status !== 0) no.push("ffmpeg, for the recordings: apt-get install ffmpeg (Mac: brew install ffmpeg)"); if (run("bun", ["--version"]).status !== 0) no.push("bun: https://bun.sh  (npm i -g bun)"); if (run("python3", ["-c", "import PIL, numpy"]).status !== 0) no.push("python3 with pillow and numpy: python3 -m pip install pillow numpy"); if (!fs.existsSync(at("node_modules"))) no.push("the packages: bun install --frozen-lockfile");
  if (list.some((c) => c.uses.includes("program"))) {
    const r = spawnSync("node", ["-e", "const p=require('playwright'),f=require('fs');console.log(JSON.stringify([p.chromium.executablePath(),p.webkit.executablePath()].map(x=>[x,f.existsSync(x)])))"], { env, encoding: "utf8" });
    const [c, w] = r.status === 0 ? JSON.parse(r.stdout) : []; const chrome = process.env.CHROME || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : c?.[0]);
    if (!c?.[1]) no.push("the test browser: npm i -g playwright && npx playwright install --with-deps chromium webkit"); env.CHROME = chrome; env.webkit = !!w?.[1];
    if (process.platform === "linux") { env.FONTCONFIG_FILE = at("quality/fonts.conf"); if (!/Inter/.test(spawnSync("fc-match", ["Trebuchet MS:bold"], { env, encoding: "utf8" }).stdout ?? "")) no.push("the letters of the tests, the same on every computer: apt-get install fonts-inter"); }
    if (!w?.[1]) { env.CHROMIUM = "1"; env.ENGINES = "chromium"; env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} -r ${at("scripts/final/chromium-for-webkit.cjs")}`.trim(); }
  }
  return { no, env };
}
function build() { // the finished program of exactly these files; built once per version
  const key = printOf(["src", "public", "scripts/pwa", "scripts/build-static.sh", "package.json", "bun.lock", "quest.html", "vite.quest.config.ts", "tsconfig.json"]), dir = path.join(WORK, "sites", key), proof = dir + ".json";
  if (fs.existsSync(path.join(dir, "index.html")) && JSON.stringify(readJson(proof)) === JSON.stringify(siteParts(dir))) {
    const now = new Date();
    fs.utimesSync(proof, now, now);
    return dir;
  }
  fs.mkdirSync(at(".quality"), { recursive: true });
  console.log("building the program …");
  const r = spawnSync("bash", ["scripts/build-static.sh", "--quality"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
  const built = r.stdout?.match(/^built (\.quality\/build-\w+):/m)?.[1];
  if (r.status !== 0 || !built) { console.log((r.stdout + r.stderr).split("\n").slice(-12).join("\n")); return null; }
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  fs.rmSync(dir, { recursive: true, force: true });
  try { fs.renameSync(at(built), dir); }
  catch (err) {
    if (err.code !== "EXDEV") throw err;
    fs.cpSync(at(built), dir, { recursive: true });
    fs.rmSync(at(built), { recursive: true, force: true });
  }
  fs.writeFileSync(proof, JSON.stringify(siteParts(dir)));
  // A program is about 308 MB here. Reclaim only this runner's old
  // generated copies. Other runs may still be serving recent versions.
  for (const name of fs.readdirSync(path.dirname(dir))) {
    if (!/^[0-9a-f]{16}\.json$/.test(name)) continue;
    const marker = path.join(path.dirname(dir), name), old = marker.slice(0,-5);
    if (old === dir || (opt("site") && path.resolve(opt("site")) === old)) continue;
    try {
      if (Date.now() - fs.statSync(marker).mtimeMs < 2 * 864e5 || !readJson(marker)?.program) continue;
      fs.rmSync(old, { recursive:true, force:true });
      fs.rmSync(marker, { force:true });
    } catch { /* a concurrent run may already have pruned it */ }
  }
  return dir;
}
/** A copy of the site for a test that changes it. Pictures and sounds are only linked (200 MB); everything that is written in place is really copied: pwa.cjs once rewrote the index.html of the program all the others were testing. */
const copy = (a, b) => { if (spawnSync("cp", ["-al", a, b]).status !== 0) { fs.rmSync(b, { recursive: true, force: true }); execSync(`cp -r '${a}' '${b}'`); } else for (const f of walk(b)) if (!/\.(mp3|bin|webp|png|jpg)$/.test(f)) { const body = fs.readFileSync(f); fs.unlinkSync(f); fs.writeFileSync(f, body); } };
function roadSource() { // the 40 roads are written on their own branch; two checks read that source, exactly the version this program was made from
  if (process.env.PATHS) return process.env.PATHS; const v = E.roadSource, dir = path.join(WORK, "roads-" + v.slice(0, 9)); if (fs.existsSync(path.join(dir, "road-game"))) return dir;
  for (let i = 0; i < 5 && !git("cat-file", "-t", v); i++) { if (i) execSync(`sleep ${5 * 2 ** (i - 1)}`); git("fetch", "-q", "--depth", "1", "origin", v); } /* one try was not enough: on 30 Dec 2026 the line was gone for a moment on one of eight computers */ if (!git("cat-file", "-t", v)) return ""; fs.mkdirSync(dir, { recursive: true }); return spawnSync("bash", ["-c", `git archive ${v} road-game | tar -x -C '${dir}'`], { cwd: ROOT }).status === 0 ? dir : "";
}

// ---- one check --------------------------------------------------------------------------------------------------------------------
let freePort = 8301; // a server of its own for each test that starts one ("{port}" in its env)
const kill = (p) => { try { process.kill(-p.pid, "SIGKILL"); } catch { /* gone */ } };
/** Browsers start in a group of their own and outlive the test that opened them; two or three of them eat the computer, and the next tests are late for no fault of the game (30 Dec 2026). Every test carries a sign, and whatever still carries it afterwards is ended. */
const sweep = (sign) => { if (process.platform !== "linux") return; for (const n of fs.readdirSync("/proc")) if (/^\d+$/.test(n) && +n !== process.pid) try { if (fs.readFileSync(`/proc/${n}/environ`, "utf8").includes(sign)) process.kill(+n, "SIGKILL"); } catch { /* gone, or not ours */ } };
function go(c, ctx, dir) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let own = "";
  if (c.cmd.includes("{ownsite}")) { own = path.join(dir, "site"); copy(ctx.site, own); }
  const sign = `QUALITY_SIGN=${process.pid}-${c.id}-${Date.now()}`, line = c.cmd.replace("{ownsite}", own).replace("{site}", ctx.site).replace("{out}", dir).replace("{games}", E.games.join(" ")), env = { ...ctx.env, QUEST_URL: ctx.url, BUILD: ctx.site, SHOTS: dir, OUT: dir, PATHS: ctx.roads, ...Object.fromEntries(Object.entries(c.env ?? {}).map(([k, v]) => [k, v === "{port}" ? String(freePort++) : v])), QUALITY_SIGN: sign.slice(13), ...(c.people || !fs.existsSync(path.join(ROOT, "quality/direct.cjs")) ? {} : { NODE_OPTIONS: `${ctx.env.NODE_OPTIONS ?? ""} --require ${path.join(ROOT, "quality/direct.cjs")}`.trim() }) }; if (process.platform === "darwin") env.NODE_OPTIONS = ((env.NODE_OPTIONS || "") + " --require " + JSON.stringify(at("quality/reap.cjs"))).trim();
  if (c.prepare) spawnSync("bash", ["-c", c.prepare], { cwd: ROOT });
  return new Promise((done) => {
    const t0 = Date.now(), p = spawn("bash", ["-c", line], { cwd: ROOT, env, detached: true, stdio: ["ignore", "pipe", "pipe"] }); let text = "", timeout = false; const eat = (b) => { text += b; if (text.length > 4e7) text = text.slice(-3e7); }; p.stdout.on("data", eat); p.stderr.on("data", eat);
    const clock = setTimeout(() => { timeout = true; kill(p); }, c.limit * 1000 * (ctx.slow || 1)); p.on("exit", () => { setTimeout(() => sweep(sign), 3000).unref(); setTimeout(() => { p.stdout.destroy(); p.stderr.destroy(); }, 15000).unref(); }); /* a leftover of the test that holds its output open would keep "close" away for ever */ p.on("close", (code) => { clearTimeout(clock); kill(p); sweep(sign); if (own) fs.rmSync(own, { recursive: true, force: true }); fs.writeFileSync(path.join(dir, "output.txt"), text); done({ code, text, timeout, seconds: Math.round((Date.now() - t0) / 1000), line, env: c.env }); });
  });
}
const assets = ["public/voice-clips", "public/pictos", "data-src/pictos-raw", "scripts/voice-f5", "scripts/pics", "scripts/vocab", "docs/WORD-CHECK.csv"];
const checker = ["quality/reap.cjs", "quality/checks.mjs", "quality/lib.mjs", "quality/run.mjs", "quality/areas.mjs"];
const dependencies = c => [...(c.inputs ?? []), ...filesOf(c.cmd).map(f => path.relative(ROOT, f))];
const keyOf = (c, ctx) => sha(JSON.stringify([
  c.id, c.cmd, c.env ?? {}, E.cases?.[c.id], printOf(checker), printOf(dependencies(c)),
  String(c.cases), String(c.end), String(c.fails), String(c.verify),
  c.uses.map(u => u === "src" ? printOf(["src", "tsconfig.json"]) : u === "assets" ? printOf(assets)
    : u === "roads" ? E.roadSource : ctx.parts?.[u]),
  c.id === "inventory" ? printOf([EXPR]) : "", ctx.env?.webkit ?? false
]));
// Check the inputs again after the last process exits, before writing
// evidence. The finished site is checked separately below.
function inputsOf(list) {
  const checks = list.filter(c => !c.gone);
  const paths = new Set(["src", "tsconfig.json", EXPR, ...checker, ...checks.flatMap(dependencies)]);
  if (checks.some(c => c.uses.includes("assets"))) for (const f of assets) paths.add(f);
  if (checks.some(c => c.id === "registry"))
    for (const f of ["quality", "docs/final-review/register.tsv", "docs/FAMILY-YEAR.md"]) paths.add(f);
  return [...paths];
}
// A matching cache key says which code ran. It does not prove that the
// saved verdict is complete, or that its reported minimum is still valid.
function completePass(r, minimum) {
  return r.status === GOOD && !r.bad?.length && !r.silent &&
    Number.isSafeInteger(minimum) && minimum > 0 &&
    Number.isSafeInteger(r.cases) && r.cases >= minimum &&
    (r.want === undefined || (Number.isSafeInteger(r.want) && r.cases >= r.want));
}
const again = (c, r) => `${Object.entries(c.env ?? {}).map(([k, v]) => `${k}='${v}' `).join("")}node quality/run.mjs full --only ${c.id.replace(/-quick$/, "")} --fresh`;

async function test() {
  const t0 = Date.now(), { list, note, planned } = plan(), commit = git("rev-parse", "HEAD"), dirty = git("status", "--porcelain", "-uno").split("\n").filter((l) => l && !/ docs\//.test(l)).length;
  note.forEach((n) => console.log("· " + n)); if (has("plan")) { list.forEach((c) => console.log(`${c.id.padEnd(26)} ${c.area.padEnd(9)} ${c.proves}`)); console.log(list.length, "checks"); return 0; }
  const { no, env } = tools(list); if (no.length) { console.log("NOT CHECKED. This computer still needs:\n  " + no.join("\n  ")); return 2; }
  const inputs = inputsOf(list), before = printOf(inputs);
  const pages = list.some((c) => c.uses.includes("program")); let site = "", server; const pending = [], results = new Map(), stamp = new Date().toISOString().replace(/[:T]/g, "-") + "-" + process.pid, runDir = path.join(WORK, "runs", `${stamp}-${cmd}${opt("shard") ? "-" + opt("shard").replace("/", "of") : ""}`), save = path.join(WORK, "evidence"); fs.mkdirSync(runDir, { recursive: true }); fs.mkdirSync(save, { recursive: true });
  const record = (c, r) => { results.set(c.id, { id: c.id, area: c.area, proves: c.proves, repeat: again(c), ...r }); const mark = r.status === GOOD ? "ok  " : r.status.padEnd(4); console.log(`${mark} ${c.id.padEnd(26)} ${r.reused ? "same version, checked " + r.when.slice(0, 16) : r.seconds + " s"}  ${r.cases ?? 0}${r.want ? " of " + r.want : ""} cases${r.second ? "  (only alone, at the second try)" : ""}${r.status === GOOD ? "" : "  → " + short(r.why)}`); };
  if (pages) { site = opt("site") ? path.resolve(opt("site")) : build(); if (!site) list.filter((c) => c.uses.includes("program")).forEach((c) => record(c, { status: "BLOCKED", why: "the program cannot be built", seconds: 0 })); else { server = await serve(site, 0); } }
  const ctx = { env, site, url: server ? `http://127.0.0.1:${server.port}/` : "", parts: site ? siteParts(site) : null, slow: +(process.env.SLOW || 1), roads: "" }; if (list.some((c) => c.uses.includes("roads") || c.area === "roads")) ctx.roads = roadSource();
  if (pages && opt("site") && !process.env.QUALITY_CHECKS) {
    const current = build();
    if (!current || JSON.stringify(siteParts(current)) !== JSON.stringify(ctx.parts)) {
      server?.close();
      console.log("NOT COMPLETE: supplied --site does not match the current production build");
      return 2;
    }
  }
  const version = { commit, changedNotCommitted: dirty, ...ctx.parts, source: printOf(["src"]), suite: printOf(["quality", "scripts", EXPR]), sounds_: printOf(["public/voice-clips"]), engine: !pages ? "No browser checks planned" : env.webkit ? "Chromium and WebKit" : "Chromium only (no WebKit on this computer)", machine: `${os.cpus().length} processors, ${os.platform()}`, started: new Date(t0).toISOString() };
  console.log(`version ${commit.slice(0, 9)}${dirty ? ` + ${dirty} files not committed` : ""}${ctx.parts ? ` · program ${ctx.parts.program}` : ""} · ${list.length} checks · ${version.engine}`);
  const WANT = env.webkit ? { ...E, engines: ["chromium", "webkit"] } : { ...E, engines: ["chromium"], cases: { ...E.cases, ...E.chromiumOnly } }; // tests that play in both browsers do fewer cases on a computer without WebKit
  const todo = []; for (const c of list) { if (results.has(c.id)) continue; if (c.gone) { record(c, { status: "INCOMPLETE", why: "the check itself is missing from quality/checks.mjs", seconds: 0 }); continue; } { const lost = dependencies(c).filter((p) => !fs.existsSync(at(p))); if (lost.length) { record(c, { status: "BLOCKED", why: "it names an input that does not exist, so a change there would go unseen: " + lost.join(", "), seconds: 0 }); continue; } }
    if (c.uses.includes("roads") && !ctx.roads) { record(c, { status: "BLOCKED", why: `the source of the roads (${E.roadSource}) could not be fetched; or set PATHS=<checkout of that commit>`, seconds: 0 }); continue; }
    const key = keyOf(c, ctx), old = readJson(path.join(save, c.id + ".json")); if (c.id !== "registry" && !has("fresh") && !old?.second && old?.key === key && completePass(old, c.atLeast ?? WANT.cases?.[c.id])) record(c, { ...old, reused: true }); else todo.push({ ...c, key }); }
  const lanes = +(opt("lanes") ?? Math.max(1, Math.min(4, Math.floor(os.cpus().length * 0.75)))), run = async (c) => { const dir = path.join(runDir, c.id), r = await go(c, ctx, dir), j = judge(c.atLeast ? { ...c } : c, r, c.atLeast ? { cases: { [c.id]: c.atLeast } } : WANT); return { c, dir, r, j }; };
  const keep = ({ c, dir, r, j }, second) => { const o = { key: c.key, status: j.status, cases: j.cases, want: j.want, why: j.why, bad: j.bad?.slice(0, 30), silent: j.silent, second, seconds: r.seconds, when: new Date().toISOString(), version: { commit, dirty, webkit: !!env.webkit, ...ctx.parts }, command: r.line, env: c.env, output: path.relative(ROOT, path.join(dir, "output.txt")) }; if (j.status === GOOD) { for (const f of fs.readdirSync(dir)) if (f !== "output.txt") fs.rmSync(path.join(dir, f), { recursive: true, force: true }); } if (!c.atLeast) pending.push([c.id, o]); record(c, o); };
  const queue = todo.filter((c) => !c.alone).sort((a, b) => (a.uses.includes("program") ? 1 : 0) - (b.uses.includes("program") ? 1 : 0) || (E.seconds?.[b.id] ?? 60) - (E.seconds?.[a.id] ?? 60)), retry = [], ports = new Set();
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { let i = queue.findIndex((c) => !c.port || !ports.has(c.port)); if (i < 0) { await new Promise((r) => setTimeout(r, 500)); continue; } const [c] = queue.splice(i, 1); if (c.port) ports.add(c.port); const x = await run(c); ports.delete(c.port); if (x.j.status !== GOOD && x.j.status !== "REVIEW" && !/^nobody has written down/.test(x.j.why ?? "") && c.uses.includes("program")) { retry.push(x); console.log(`…    ${c.id.padEnd(26)} ${x.j.status}: ${short(x.j.why, 110)}  → once more alone, at the end`); } else keep(x); } }));
  for (const c of todo.filter((c) => c.alone)) keep(await run(c));
  for (const x of retry) { fs.renameSync(x.dir, x.dir + "-first"); const y = await run(x.c); keep(y, y.j.status === GOOD ? { first: x.j.status, why: x.j.why, output: path.relative(ROOT, x.dir + "-first/output.txt") } : undefined); } // a busy computer makes slow tests red; both results are reported
  server?.close(); const changed = printOf_fresh(inputs) !== before || (site && JSON.stringify(siteParts(site)) !== JSON.stringify(ctx.parts) && "site");
  if (!changed) for (const [id, o] of pending) fs.writeFileSync(path.join(save, id + ".json"), JSON.stringify(o, null, 1));
  const rep = { mode: cmd, shard: opt("shard"), only: opt("only"), version, note, planned: opt("shard") || cmd === "quick" ? list.map((c) => c.id) : planned, seconds: Math.round((Date.now() - t0) / 1000), results: [...results.values()], changedMeanwhile: changed }; return finish(rep, runDir);
}
const printOf_fresh = (paths) => JSON.parse(spawnSync("node", ["--input-type=module", "-e", `import {printOf} from ${JSON.stringify("file://" + at("quality/lib.mjs"))}; console.log(JSON.stringify(printOf(${JSON.stringify(paths)})))`], { encoding: "utf8" }).stdout || '""');

// ---- the verdict ------------------------------------------------------------------------------------------------------------------
/** On GitHub the end of every output that is not green stands in the log itself: nobody has to download anything to see what happened. */
const showOutputs = (rep) => { if (!process.env.CI) return; for (const r of rep.results.filter((r) => (r.status !== GOOD && r.output && !/^nobody has written down/.test(r.why ?? "")) || r.second?.output)) for (const f of r.status === GOOD ? [r.second.output] : [r.output, r.output.replace(/\/output\.txt$/, "-first/output.txt")]) { const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue; const l = fs.readFileSync(p, "utf8").split("\n").filter((x) => x.trim()).map((x) => x.slice(0, 300)); console.log(`::group::${r.status === GOOD ? "FIRST TRY OF" : r.status} ${r.id}: ${f}`); console.log([...l.slice(0, 12), ...(l.length > 60 ? [`… ${l.length - 60} lines …`] : []), ...l.slice(12).slice(-48)].join("\n")); console.log("::endgroup::"); } };
function finish(rep, dir) {
  showOutputs(rep);
  const by = new Map(rep.results.map((r) => [r.id, r])), missing = rep.planned.filter((id) => !by.has(id)), n = (s) => rep.results.filter((r) => r.status === s).length, red = rep.results.filter((r) => ["FAIL", "TIMEOUT"].includes(r.status)), open = rep.results.filter((r) => ![GOOD, "FAIL", "TIMEOUT", "REVIEW"].includes(r.status)), look = rep.results.filter((r) => r.status === "REVIEW"), second = rep.results.filter((r) => r.second);
  const code = red.length ? 1 : missing.length || open.length || rep.changedMeanwhile ? 2 : look.length ? 3 : 0, word = ["GREEN: every planned check ran to its end and found nothing", "BROKEN: do not join, do not release", "NOT COMPLETE: something was not checked, so nobody knows", "A PERSON HAS TO LOOK, then approve (quality/HUMAN.md)"][code];
  const v = rep.version, md = [`# Quality check: ${rep.mode.toUpperCase()}${rep.only ? ` (only ${rep.only})` : ""}`, "", `**${word}**`, "", `Version ${v.commit}${v.changedNotCommitted ? ` + ${v.changedNotCommitted} files that are not committed` : ""} · program \`${v.program ?? "not built"}\` · pictures \`${v.pictures ?? ""}\` · sounds \`${v.sounds ?? ""}\` · ${v.engine} · ${v.machine} · ${v.started}`, "",
    `| Planned | Done | Green | Broken | Not finished or blocked | To be looked at | Same version, reused | Only green at the second try | Time |`, "|---:|---:|---:|---:|---:|---:|---:|---:|---:|", `| ${rep.planned.length} | ${rep.results.length} | ${n(GOOD)} | ${red.length} | ${open.length + missing.length} | ${look.length} | ${rep.results.filter((r) => r.reused).length} | ${second.length} | ${mmss(rep.seconds)} |`, "", `Cases: ${rep.results.reduce((a, r) => a + (r.cases ?? 0), 0).toLocaleString("en")}.`, ""];
  if (missing.length) md.push("## Never ran", "", missing.join(", "), ""); if (rep.changedMeanwhile) md.push(rep.changedMeanwhile === "site" ? "## A test changed the program that the others were testing" : "## The source was changed while the test ran", "", "The result belongs to no version. Run it again.", "");
  for (const r of [...red, ...open, ...look]) md.push(`## ${r.status}: ${r.id}`, "", `- **What must be true:** ${r.proves}`, `- **What happened:** ${short(r.why, 600)}${r.silent ? " (the test found this and still ended with 0)" : ""}`, `- **Expected / done:** ${r.want ?? "?"} cases without a fault / ${r.cases ?? 0} cases, ${r.bad?.length ?? 0} faults`, ...(r.bad ?? []).slice(1, 8).map((b) => `  - ${short(b, 260)}`), `- **Probably guilty:** ${r.area} (${AREAS[r.area]?.what}): ${AREAS[r.area]?.files.slice(0, 3).join(", ")}`, `- **Do it again:** \`${r.repeat}\``, `- **Evidence:** ${r.output ? `${r.output} and the pictures beside it` : "none"}`, "");
  if (second.length) md.push("## Green only alone, at the second try", "", "Read the first output (it is kept, and printed on GitHub) before you call it a busy computer. `no-signal-14` and `no-signal-30` stood here on 29 Dec 2026, and it was a real fault: words without a voice in a phone without signal.", "", ...second.map((r) => `- ${r.id}: first ${r.second.first}: ${short(r.second.why, 200)}`), "");
  if (rep.note?.length) md.push("## What was chosen", "", ...rep.note.map((x) => "- " + x), ""); md.push("## Every check", "", "| Check | Result | Cases | Seconds | What it proves |", "|---|---|---:|---:|---|", ...rep.results.map((r) => `| ${r.id} | ${r.status}${r.reused ? " (reused)" : ""} | ${r.cases ?? 0}${r.want ? " / " + r.want : ""} | ${r.seconds ?? 0} | ${r.proves} |`));
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "REPORT.md"), md.join("\n") + "\n"); fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify({ ...rep, code, word }, null, 1)); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join("\n").slice(0, 900000) + "\n");
  console.log(`\n${word}\n${rep.results.length} of ${rep.planned.length} checks done, ${n(GOOD)} green, ${red.length} broken, ${open.length + missing.length} not finished, ${look.length} to be looked at · ${mmss(rep.seconds)}\n${path.join(dir, "REPORT.md")}`); return code;
}
function merge() { // the parts of several computers: all must be of the same version, and together they must be the whole plan
  const dirs = argv.slice(1).filter((a) => !a.startsWith("--")), reps = dirs.map((d) => readJson(path.join(d, "report.json"))); if (!reps.length || reps.some((r) => !r)) { console.log("NOT COMPLETE: a part has no report:", dirs.filter((_, i) => !reps[i]).join(", ")); return 2; }
  const incomplete = why => { console.log("NOT COMPLETE: " + why); return 2; };
  const mode = reps[0].mode;
  if (!MODES.includes(mode) || reps.some(r => r.mode !== mode)) return incomplete("different or unknown modes");
  if (reps.some(r => !r.version?.commit || !Array.isArray(r.planned) || !Array.isArray(r.results) ||
      r.results.some(row => !row?.id))) return incomplete("malformed report");
  const same = new Set(reps.map(({version:v}) =>
    JSON.stringify([v.commit, v.source, v.suite, v.program, v.pictures, v.sounds, v.sounds_, v.engine])));
  if (same.size > 1) return incomplete("the parts are of different versions");
  const results = reps.flatMap(r => r.results), ids = results.map(r => r.id);
  const twice = ids.filter((x,i) => ids.indexOf(x) !== i);
  if (twice.length) return incomplete("done twice: " + twice.join(", "));
  if (reps.some(r => r.shard)) {
    const expected = new Set(reps.map((_,i) => (i+1) + "/" + reps.length));
    if (reps.some(r => !expected.delete(r.shard))) return incomplete("missing or inconsistent shards");
  }
  const must = MODES.slice(0, MODES.indexOf(mode) + 1).flatMap(m => E.checks[m]);
  for (const rep of reps) {
    const planned = new Set(rep.planned);
    if (rep.planned.length !== rep.results.length || rep.results.some(r => !planned.delete(r.id)))
      return incomplete("the results of a part do not match its plan");
    for (const r of rep.results) {
      if (!must.includes(r.id)) return incomplete("unexpected check: " + r.id);
      const minimum = r.version?.webkit === false && rep.version.engine?.startsWith("Chromium only")
        ? E.chromiumOnly?.[r.id] ?? E.cases?.[r.id] : E.cases?.[r.id];
      if (r.status === GOOD && !completePass(r, minimum))
        return incomplete("inconsistent passing evidence for " + r.id);
    }
  }
  return finish({ ...reps[0], shard: undefined, planned: must, results, seconds: Math.max(...reps.map((r) => r.seconds)), changedMeanwhile: reps.some((r) => r.changedMeanwhile) }, path.join(WORK, "runs", "merged-" + mode));
}

// ---- the checks that are part of the system -----------------------------------------------------------------------------------------
const now = () => JSON.parse(execSync("bun quality/inventory.ts", { cwd: ROOT, maxBuffer: 1 << 28, encoding: "utf8" }).trim().split("\n").pop()), lines = (f) => fs.readFileSync(path.join(EXP, f), "utf8").split("\n").filter(Boolean);
function inventory() {
  const n = now(); let bad = 0; const cmp = (name, have, want) => { const h = new Set(have), w = new Set(want), gone = want.filter((x) => !h.has(x)), extra = have.filter((x) => !w.has(x)), twice = have.filter((x, i) => have.indexOf(x) !== i); if (!gone.length && !extra.length && !twice.length && want.length) return console.log(`ok   ${name}: ${have.length} of ${want.length}`); bad++; console.log(`BAD  ${name}: ${have.length} of ${want.length}${gone.length ? ` · missing (${gone.length}): ${gone.slice(0, 12).join(", ")}` : ""}${extra.length ? ` · in no list, so tested by nobody (${extra.length}): ${extra.slice(0, 12).join(", ")}` : ""}${twice.length ? ` · twice: ${twice.slice(0, 12).join(", ")}` : ""}`); };
  const seq = (a) => Array.from({ length: a }, (_, i) => String(i + 1)); cmp("games", n.games, E.games); cmp("levels of each game", seq(n.levels), seq(E.levels)); cmp("exams", n.exams, E.exams); cmp("stops", n.stops, E.stops); cmp("roads", seq(n.roads), seq(E.roads)); cmp("words", n.words.map((w) => w.id), lines("words.txt").map((l) => l.split("\t")[0]));
  const pics = lines("words.txt").filter((l) => l.split("\t")[2] === "picture").map((l) => l.split("\t")[0]); cmp("words with a picture", n.words.filter((w) => w.pic).map((w) => w.id), pics); cmp("words with an example sentence", n.words.filter((w) => w.sentence).map((w) => w.id), lines("words.txt").filter((l) => l.split("\t")[3] === "sentence").map((l) => l.split("\t")[0]));
  cmp("recordings", n.recordings, lines("recordings.txt")); cmp("lines the game can say", n.lines, lines("lines.txt")); const man = new Set(n.recordings.map((r) => r.slice(r.indexOf("|") + 1))), silent = n.lines.filter((l) => !man.has(l)); if (silent.length) { bad++; console.log(`BAD  lines without a recording: ${silent.slice(0, 8).join(" · ")}`); } else console.log(`ok   lines with a recording: ${n.lines.length} of ${n.lines.length}`);
  const files = new Set(fs.readdirSync(at("public/voice-clips"), { recursive: true }).map(String)), clips = readJson(at("public/voice-clips/manifest.json")).clips, no = Object.values(clips).flatMap((d) => Object.entries(d).filter(([, f]) => !files.has(f)).map(([t]) => t)); if (no.length) { bad++; console.log("BAD  recordings without a file: " + no.slice(0, 8).join(" · ")); } else console.log(`ok   recordings whose file is there: ${n.recordings.length} of ${n.recordings.length}`);
  return bad ? 1 : 0;
}
function registry() {
  let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? "ok   " : "BAD  ") + t); }, ids = new Set(all.map((c) => c.id)), human = new Set([...fs.readFileSync(at("quality/HUMAN.md"), "utf8").matchAll(/^### (H\d+)/gm)].map((m) => m[1]));
  const rows = fs.readFileSync(process.env.QUALITY_BUGS || at("quality/bugs.tsv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).slice(1).map((l) => { const [id, pattern, what, by, source] = l.split("\t"); return { id, pats: (pattern ?? "").split(" ").filter(Boolean), what, by: (by ?? "").split(/[, ]+/).filter(Boolean), source }; }), twice = rows.map((r) => r.id).filter((x, i, a) => a.indexOf(x) !== i); say(!twice.length, `${rows.length} kinds of fault, each with its own number ${twice}`);
  const ghosts = rows.flatMap((r) => (r.by.length ? r.by : ["(nothing)"]).filter((b) => !(human.has(b) || [...ids].some((i) => matches(i, b)))).map((b) => `${r.id} → ${b}`)); say(!ghosts.length, `${rows.reduce((a, r) => a + r.by.length, 0)} protections named, all of them exist ${ghosts.slice(0, 8).join(", ")}`);
  const reg = fs.readFileSync(at("docs/final-review/register.tsv"), "utf8").split("\n").slice(1).filter(Boolean).map((l) => l.split("\t")), free = [...new Set(reg.filter((r) => !rows.some((b) => b.pats.some((p) => matches(r[4], p) || matches(r[0], p)))).map((r) => `${r[0]} (${r[4]})`))]; say(!free.length, `${reg.length} findings of the final review, each belongs to a kind of fault that is protected ${free.slice(0, 10).join(", ")}`);
  const fy = [...fs.readFileSync(at("docs/FAMILY-YEAR.md"), "utf8").matchAll(/^\| (\d+) \|/gm)].map((m) => "FY" + m[1]), pats = new Set(rows.flatMap((r) => r.pats)), lost = [...new Set(fy)].filter((x) => !pats.has(x)); say(!lost.length, `${new Set(fy).size} faults of the family year, each with its protection ${lost.join(", ")}`);
  const src = git("-c", "core.quotepath=off", "ls-files", "-co", "--exclude-standard", "src", "public", "scripts", "quality").split("\n").filter((f) => f && !Object.values(AREAS).some((a) => a.files.some((g) => matches(f, g)))); say(!src.length, `every file belongs to a part of the program (quality/areas.mjs) ${src.slice(0, 6).join(", ")}`);
  const must = [...MODES.flatMap((m) => E.checks[m])], listed = new Set(must), extra = all.filter((c) => !listed.has(c.id)).map((c) => c.id), gone = must.filter((x) => !ids.has(x)); say(!extra.length && !gone.length, `${must.length} checks expected, ${all.length} there ${extra.length ? "in no expected list: " + extra.slice(0, 8).join(", ") : ""} ${gone.length ? "GONE: " + gone.join(", ") : ""}`);
  const files = all.filter((c) => !c.cmd.split(" ").filter((w) => /^(scripts|quality)\/.*\.(cjs|mjs|mts|ts|py|sh)$/.test(w)).every((f) => fs.existsSync(at(f)))).map((c) => c.id); say(!files.length, `${all.length} checks have their file ${files.join(", ")}`);
  const first = (s) => { let d = 0, i = 0; for (; i < s.length; i++) { if ("([{".includes(s[i])) d++; else if (")]}".includes(s[i])) { if (!d--) break; } else if (s[i] === "," && !d) break; } return s.slice(0, i); }; // the first thing that is handed over
  const wait = git("ls-files", "-co", "--exclude-standard", "scripts", "quality").split("\n").filter((f) => /\.(cjs|mjs|js|ts)$/.test(f) && f !== "quality/run.mjs" && fs.existsSync(at(f))).filter((f) => fs.readFileSync(at(f), "utf8").split("waitForFunction(").slice(1).some((s) => /^\s*async\b|\.then\(|=>\s*(caches|fetch|navigator\.storage)\b/.test(first(s)))); say(!wait.length, `no test waits with a promise: the browser tool takes the promise itself as a yes and goes on at once (new-recording, 29 Dec 2026) ${wait.join(", ")}`);
  const from = E.protectedSince, here = !from || !!git("cat-file", "-t", from); say(here, `the history reaches back to the beginning of the system ${here ? "" : from + " is not here: git fetch --unshallow origin"}`); const log = from && here ? git("log", "--format=%h%x01%s%x01%B%x02", `${from}..HEAD`).split("\x02").map((x) => x.trim().split("\x01")).filter((x) => x.length > 2) : [], naked = log.filter(([h, s, b]) => /^(fix|repair|bug)\b/i.test(s) && !/^Protected-by: \S+/m.test(b) && !/quality\/bugs\.tsv/.test(git("show", "--name-only", "--format=", h))).map(([h, s]) => `${h} ${short(s, 60)}`); say(!naked.length, `${log.length} commits since the system began: every repair names its protection ${naked.join(" · ")}`);
  return bad ? 1 : 0;
}
function accept() {
  const what = argv[1]; fs.mkdirSync(EXP, { recursive: true }); const T = path.join(EXP, "things.json"), C = path.join(EXP, "checks.json"), put = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + "\n");
  if (what === "inventory") { const n = now(), t = readJson(T, {}); put(T, { ...t, games: n.games, levels: n.levels, exams: n.exams, stops: n.stops, roads: n.roads }); fs.writeFileSync(path.join(EXP, "words.txt"), n.words.map((w) => `${w.id}\t${w.es}\t${w.pic ? "picture" : "-"}\t${w.sentence ? "sentence" : "-"}`).join("\n") + "\n"); fs.writeFileSync(path.join(EXP, "recordings.txt"), n.recordings.sort().join("\n") + "\n"); fs.writeFileSync(path.join(EXP, "lines.txt"), n.lines.sort().join("\n") + "\n"); console.log(`${n.games.length} games, ${n.words.length} words, ${n.recordings.length} recordings, ${n.lines.length} lines. Look at \`git diff quality/expected\` before you commit: what is gone there is gone from the game.`); return 0; }
  if (what === "checks") { const o = readJson(C, {}); o.checks = Object.fromEntries(MODES.map((m) => [m, all.filter((c) => c.mode === m).map((c) => c.id)])); put(C, o); console.log(MODES.map((m) => `${m} ${o.checks[m].length}`).join(", ")); return 0; }
  if (what === "cases") { // from the results of this computer, or --from <folder with report.json> [...] (GitHub's parts)
    const o = readJson(C, {}), from = argv.indexOf("--from"), pats = argv[2] && !argv[2].startsWith("--") ? argv[2].split(",") : null, ev = path.join(WORK, "evidence"), fits = (id) => !pats || pats.some((p) => matches(id, p)); o.cases ??= {}; o.seconds ??= {}; o.chromiumOnly ??= {}; let n = 0;
    const log = argv.indexOf("--log"), fromLog = (f) => { const t = fs.readFileSync(f, "utf8"), webkit = /Chromium and WebKit/.test(t); return [...t.matchAll(/(?:^|Z )(ok|INCOMPLETE) +(\S+) +(\d+) s +(\d+)(?: of \d+)? cases(.*)$/gm)].map((m) => ({ id: m[2], r: { status: m[1] === "ok" ? GOOD : "INCOMPLETE", seconds: +m[3], cases: +m[4], why: m[5].replace(/^ *→ */, ""), version: { webkit } } })); }; // what stands in a log of GitHub:  gh api repos/<owner>/<repo>/actions/jobs/<number>/logs
    const rows = log > 0 ? argv.slice(log + 1).flatMap(fromLog) : from > 0 ? argv.slice(from + 1).flatMap((d) => { const rep=readJson(path.join(d,"report.json")); return rep && !rep.changedMeanwhile ? rep.results.map(r => ({id:r.id,r})) : []; }) : fs.readdirSync(ev).map((f) => ({ id: f.slice(0, -5), r: readJson(path.join(ev, f)), f: path.join(ev, f) }));
    for (const { id, r, f } of rows) {
      if (!r || !fits(id) || !all.some(c => c.id === id) || r.bad?.length || r.silent ||
          !Number.isSafeInteger(r.cases) || r.cases <= 0) continue;
      // A partial run is not a measurement of a different browser plan.
      // Only the missing baseline verdict is eligible for first recording.
      const first = r.status === "INCOMPLETE" && /^nobody has written down/.test(r.why ?? "") && o.cases[id] === undefined;
      if (!first && (r.status !== GOOD || (r.want !== undefined && r.cases < r.want))) continue;
      const single = r.version?.webkit === false && o.chromiumOnly[id] !== undefined;
      const targets = single ? o.chromiumOnly : o.cases;
      if (targets[id] > r.cases) continue;
      targets[id] = r.cases;
      if (!single) o.seconds[id] = r.seconds;
      n++;
      if (first && f) fs.writeFileSync(f, JSON.stringify({ ...r, status: GOOD, want: r.cases, why: undefined, note: "its first run; the number was written down after looking at this result" }, null, 1));
    }
    const sort = (x) => Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))); o.cases = sort(o.cases); o.chromiumOnly = sort(o.chromiumOnly); o.seconds = sort(o.seconds); put(C, o); console.log(n, "numbers written"); return 0; }
  console.log("accept inventory | checks | cases [ids]"); return 2;
}
const code = cmd === "own" ? (argv[1] === "inventory" ? inventory() : registry()) : cmd === "accept" ? accept() : cmd === "merge" ? merge() : MODES.includes(cmd) ? await test() : (console.log(fs.readFileSync(at("quality/run.mjs"), "utf8").split("\n").slice(1, 14).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")), 2);
process.stdout.write("", () => process.exit(code)); // only after the last line has really gone out: a long report was cut off when another program read it
