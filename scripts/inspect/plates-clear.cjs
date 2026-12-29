// EVERY WRITTEN ANSWER CAN BE READ (29 Dec 2026, seen in Gemas: "to dedicate" lay half under its neighbour "reason"). The bot of the game contract really plays every game with ONE BACKPACK OF WORDS WITHOUT A PAINTING
// (that is the hardest case: every plate is a written meaning, some of them long). On every frame that is drawn while a word is asked:
//   covered = a plate drawn later lies on letters of another · cut = letters outside the glass · answer = the plate writes the Spanish word itself (not when English writes it the same: "final") · small = letters under 9 real pixels
// Things may fly past each other and come from far away: a plate is a fault when it could not be read in more than half of the looks (one a second) during its question.
//   node scripts/inspect/plates-clear.cjs [game ...]   VIEW=p|l  LEVELS=1,5,10  PHOTO=<folder>  QUEST_URL  WORDS=longest (the twelve longest meanings of the bank that cannot be divided, instead of a mixture)
const { chromium } = require("playwright"), fs = require("node:fs"), { play, roster } = require("../qa/game-contract.cjs");
const V = process.env.VIEW || "p", size = V === "l" ? { width: 741, height: 323 } : { width: 393, height: 750 }, LV = (process.env.LEVELS || "1,5,10").split(",").map(Number), PHOTO = process.env.PHOTO;
const games = process.argv.length > 2 ? process.argv.slice(2) : roster.filter((g) => g !== "frases"); // Frases builds whole sentences: scripts/inspect/family/train-cue.cjs
(async () => {
  const b = await chromium.launch(); let bad = 0, runs = 0; if (PHOTO) fs.mkdirSync(PHOTO, { recursive: true });
  const p = await b.newPage({ viewport: size, hasTouch: true, isMobile: true }), errors = []; p.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8160/"); await p.waitForFunction(() => window.__quest);
  await p.evaluate((longest) => {
    const q = __quest; Object.assign(q.save(), { gender: "boy", stage: 2, muted: true }); q.closeAll(); q.play("carriles"); cancelAnimationFrame(q.engine.raf); q.unlockAll(); window.sessionPrototype = Object.getPrototypeOf(q.session());
    const none = q.words.filter((w) => !w.emoji && w.es.length <= 14), long = none.filter((w) => w.en.split(/[,;(]/)[0].trim().length > 9);
    const first = (w) => Math.max(...w.en.split(/[,;(]/)[0].trim().split(/\s+/).map((x) => x.length)); // the longest piece that cannot be divided
    window.openPack = async ({ id, level }) => {
      q.closeAll(); let s = level * 7919 + q.games.indexOf(id) * 104729; const dice = () => ((s = (s * 48271) % 2147483647) / 2147483647), words = [];
      const add = (l) => { for (let i = 0; i < 400; i++) { const w = l[Math.floor(dice() * l.length)]; if (!words.some((x) => x.id === w.id || x.es === w.es || x.en.split(/[,;(]/)[0] === w.en.split(/[,;(]/)[0])) return void words.push(w); } };
      if (longest) words.push(...none.filter((w, i, l) => l.findIndex((x) => x.en === w.en) === i).sort((a, b) => first(b) - first(a)).slice(level, level + 12)); else for (let i = 0; i < 12; i++) add(i % 3 ? none : long); for (const w of words) for (let i = 0; i < 3; i++) q.study(w.id);
      const pk = q.backpack(words, 30); if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, words); else q.launch(id, undefined, undefined, level, true, false, pk);
      cancelAnimationFrame(q.engine.raf); await new Promise((r) => setTimeout(r, 60)); cancelAnimationFrame(q.engine.raf); // the page lays the glass out
      const c = q.session(), sc = c.scene, real = sc.draw.bind(sc), move = sc.update.bind(sc), e = q.engine; let n = 0;
      window.seen = { looks: 0, plates: {}, no: 0, cur: null };
      let see = false; sc.draw = (g) => { list = see ? [] : null; real(g); if (see) look(c, g); list = null; };
      sc.update = (dt) => { move(dt); if (++n % 60 === 30 && !c.over && !c.correcting) for (let i = 0; i < 2; i++) { later += 200; see = i > 0; e.paint(performance.now()); see = false; } }; // as the phone paints it: every picture knows the one before
    };
    let later = 0; const clock = performance.now.bind(performance); performance.now = () => clock() + later;
    let list = null; window.plate_ = (g, x) => { list?.push(x); };
    const look = (c, g) => { const s = window.seen, k = g.canvas.getBoundingClientRect().height / g.canvas.height, W = g.canvas.width; if (c.correcting || c.over || c.cruising) return;
      if (s.cur !== c.cur) { s.cur = c.cur; s.no++; } if (list.some((x) => !x.pic)) s.looks++;
      const box = (x) => [x.x - x.w / 2, x.y - x.h * 0.36, x.x + x.w / 2, x.y + x.h * 0.36], area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); let ugly = 0;
      list.forEach((x, i) => { if (x.pic || x.w < 1) return; const m = box(x), all = (m[2] - m[0]) * (m[3] - m[1]), r = (s.plates[s.no + " " + x.label] ??= { n: 0, covered: 0, cut: 0, small: 0, answer: 0, by: "", f: 0, c: 0, px: 0 }); r.n++; let f = 0, by = "";
        for (const y of list.slice(i + 1)) { if (Math.hypot(x.x - y.x, x.y - y.y) < 3) continue; const o = y.pic || !y.board ? [y.x - y.w / 2, y.y - y.h / 2, y.x + y.w / 2, y.y + y.h / 2] : [y.x - y.board[0], y.y - y.board[1], y.x + y.board[0], y.y + y.board[1]]; const a = area(m, o) / all; if (a > f) { f = a; by = y.label; } }
        if (f > 0.06 /* less than a letter */) { r.covered++; r.by = by; r.f = Math.max(r.f, f); ugly++; }
        const c0 = (Math.max(0, -m[0]) + Math.max(0, m[2] - W)) / (m[2] - m[0]); if (c0 > 0.03) { r.cut++; r.c = Math.max(r.c, c0); ugly++; }
        r.px = Math.max(r.px, x.fs * k); if (x.fs * k < 9) r.small++;
        const w = q.words.find((v) => v.es === x.label); if (x.label === c.cur?.es && w && !w.en.toLowerCase().includes(w.es.toLowerCase())) r.answer++; });
      const rich = ugly * 1000 + list.filter((x) => !x.pic).reduce((n, x) => n + x.label.length, 0); // the photo: the worst moment, else the one with the longest words
      if (rich > (s.rich ?? 0)) { s.rich = rich; s.shot = g.canvas.toDataURL("image/jpeg", 0.8); } };
  }, process.env.WORDS === "longest");
  for (const id of games) for (const level of LV) {
    const r = await p.evaluate(play, { id, level, test: "B", profile: "ink" }).catch((e) => ({ error: e.message.slice(0, 300) })); runs++;
    const s = await p.evaluate(() => { const s = window.seen || {}; return { plates: s.plates || {}, looks: s.looks || 0, shot: s.shot }; });
    const say = []; for (const [n, x] of Object.entries(s.plates)) { const l = n.slice(n.indexOf(" ") + 1); if (x.n < 2) continue;
      if (x.covered * 2 > x.n) say.push([x.covered, `covered: ${l} under ${x.by} ${Math.round(x.f * 100)}%`]); if (x.cut * 2 > x.n) say.push([x.cut, `cut: ${l} ${Math.round(x.c * 100)}%`]); if (x.small * 2 > x.n) say.push([x.small, `small: ${l} ${x.px.toFixed(1)} px`]); if (x.answer * 2 > x.n) say.push([x.answer, "answer: " + l]); }
    const list = say.sort((a, b) => b[0] - a[0]), fault = list.length || r.error || !r.pass; if (fault) bad++;
    if (PHOTO && s.shot) fs.writeFileSync(`${PHOTO}/${id}-${level}-${V}.jpg`, Buffer.from(s.shot.split(",")[1], "base64"));
    console.log(fault ? "FAULT" : "ok   ", V, id.padEnd(12), String(level).padStart(2), "| looks", s.looks, "| plates", Object.keys(s.plates).length, "|", list.length, "|", list.slice(0, 5).map((x) => x[1] + " (" + x[0] + "x)").join("; "), r.error || (r.pass ? "" : JSON.stringify(r).slice(0, 260)));
  }
  console.log(runs, "games played, to look at:", bad, errors.slice(0, 3)); await b.close(); process.exit(bad || errors.length ? 1 : 0);
})();
