// THE WORD BAR OF THE ROADS, every line that is ever said on them: node scripts/inspect/roadbar.cjs <p|l> <part>/<parts> <folder with the HEAR files of paths.cjs>
// Nothing too small to read, nothing past the edge, no picture on a word, the bar never lower than the free part of the scene (safeTop in the roads' art.ts).
const { chromium } = require("playwright"), fs = require("fs");
const [o, part, dir] = process.argv.slice(2), [w, h] = o === "p" ? [393, 750] : [741, 323], [a, n] = part.split("/").map(Number), LOW = o === "p" ? 172 : 80;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); let bad = 0, seen = 0;
  await require('./road-match.cjs')(p)
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8150/"); await p.waitForFunction(()=>window.__quest,null,{timeout:40000,polling:50});
  for (let k = 0; k < 40; k++) {
    if (k % n !== a) continue;
    const f = ["p", "l"].map((x) => `${dir}/${k}${x}.json`).find((x) => fs.existsSync(x)); if (!f) { console.log(`ROAD ${k + 1}: nothing heard`); continue; }
    const all = new Map(); let word = ""; for (const [, how, t] of JSON.parse(fs.readFileSync(f))) { if (how === "word") word = t; else all.set(`${word}|${t}`, [word, t]); all.set(`${word}|`, [word, ""]); }
    await p.evaluate((k) => { __quest.closeAll(); __quest.fresh(k); __quest.hub(); }, k); await p.waitForTimeout(150); await p.evaluate((k) => { __quest.path(k, true); }, k);
    await p.waitForFunction(() => window.__path?.run?.state && document.querySelector("[data-coach]"), { timeout: 30000 });
    const out = await p.evaluate(async ([list, W, LOW]) => {
      for (const f of ["drawImage", "fill", "stroke", "fillText", "strokeText", "fillRect", "clip"]) CanvasRenderingContext2D.prototype[f] = () => {}; // only the bar is measured: the road itself need not be painted
      const run = __path.run, real = run.state.bind(run); let now = {}; run.state = () => ({ ...real(), ...now }); run.pause?.(); const res = [], wait = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
      for (const [word, line] of list) for (const fresh of [true]) for (let part = 0; part < 6; part++) {
        now = { word, line, part, known: true, fresh, busy: false, cards: false, portal: false, done: false, lives: 5, maxLives: 5, shield: 3, revive: 1, coins: 270, hints: 3, secret: true }; /* the top row as full as it can ever be: it takes room from the words sideways */ const want = `${word}|${line}`; let i = 0; do await wait(1); while (document.querySelector("[data-coach]")?.dataset.coach !== want && i++ < 40); await wait(2);
        const c = document.querySelector("[data-coach]"); if (!c || c.dataset.coach !== want) { if (word || line) res.push(["NOT SHOWN", want]); break; }
        const text = c.innerText; if (part && text === window.last_) break; window.last_ = text;
        const r = c.getBoundingClientRect(), z = parseFloat(c.querySelector("[data-strip]>span").style.zoom) || 1, en = c.querySelector("[data-en]"), size = en ? parseFloat(getComputedStyle(en).fontSize) * (CSS.supports("zoom", "1") && z < 1 && Math.abs(en.getBoundingClientRect().height / en.offsetHeight - z) < .1 ? z : 1) : 99, tag = `${want} · ${text.replace(/\s+/g, " ")}`;
        window.seen_ = (window.seen_ ?? 0) + 1;
        const en2 = [...c.querySelectorAll("[data-en]")].map((e) => e.textContent.trim()); if (en2.some((e, i) => i && e === en2[i - 1])) res.push(["ENGLISH TWICE", tag]);
        if (size < 10) res.push([`TOO SMALL ${size.toFixed(1)} px`, tag]);
        if (r.bottom > LOW) res.push([`BAR DOWN TO ${Math.round(r.bottom)} px`, tag]);
        const strip = c.querySelector("[data-strip]>span").getBoundingClientRect(); if (strip.right > r.right - 1) res.push([`PAST THE EDGE ${Math.round(strip.right - r.right)}`, tag]);
        const t = c.querySelector(".pal-teach"); if (t && fresh) { for (const an of t.getAnimations()) { an.pause(); an.currentTime = 1000; } const q = t.getBoundingClientRect(); for (const s of c.querySelectorAll(".font-black,[data-en]")) { const e = s.getBoundingClientRect(); if (q.left < e.right - 2 && q.right > e.left + 2 && q.top < e.bottom - 3 && q.bottom > e.top + 3) { res.push([`PICTURE ON "${s.textContent}"`, tag]); break; } } if (q.right > r.right + 1 || q.bottom > r.bottom + 4 || q.top < r.top - 4) res.push(["PICTURE OUT OF THE BAR", tag]); }
      }
      run.state = real; return res;
    }, [[...all.values()], w, LOW]).catch((e) => [["ERROR", String(e).slice(0, 200)]]);
    seen += all.size; bad += out.length; const by = {}; for (const [x, t] of out) (by[x.replace(/[\d.]+/, "#").replace(/".*"/, "")] ??= []).push(x + ": " + t);
    console.log(`ROAD ${k + 1} ${o} lines ${all.size} faults ${out.length}`); for (const l of Object.values(by)) console.log("   " + l.slice(0, 4).join("\n   "));
  }
  console.log(`${o} ${part}: ${seen} lines, ${bad} faults`); await b.close();
})();
