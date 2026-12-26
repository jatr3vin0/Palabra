// Build the quest with --minify false. SITE points to the build, PATHS to path-doors.
// node scripts/inspect/taught.hour.cjs > trace.jsonl. Use DAYS=1 or SECONDS=300 for a short run.
const fs = require("fs"), z = require("zlib"), path = require("path");
const road = process.env.PATHS + "/road-game/camino/", site = process.env.SITE;
const controls = JSON.parse(fs.readFileSync(road + "journeys/controls.json"));
// RETURN_CHECK=1 starts three short visits and forces a miss on each return.
const returns = process.env.RETURN_CHECK === "1";
const seconds = returns ? 190 : +(process.env.SECONDS || 3600);
(async () => {
  const browser = await require("playwright")[process.env.BROWSER || "chromium"].launch();
  try {
    const p = await browser.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true });
    p.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
    await p.route("**/*", r => {
      const f = decodeURIComponent(new URL(r.request().url()).pathname);
      if (f.includes("..")) return r.abort();
      const file = path.join(f.startsWith("/assets/") || f === "/quest.html" ? site : "public", f);
      if (!fs.existsSync(file)) return r.fulfill({ status: 404 });
      if (!/quest-.*\.js$/.test(f)) return r.fulfill({ path: file });
      // Observation only. Report the real store events and prompt mode, including explicit targets.
      const body = fs.readFileSync(file, "utf8")
        .replace(/function record\(id, correct, assisted = false(?:, choices)?\) \{/, "$& window.note(id, assisted ? 'hint' : correct ? '+' : '-', !isNew(rec(id)));")
        .replace(/function markSeen\(id\) \{/, "$& window.note(id, 'show', !isNew(rec(id)));")
        .replace("this.curMode = mode;", "$& window.mode = mode; window.target = this.cur.id;");
      if (!body.includes("window.note(id, assisted") || !body.includes("window.note(id, 'show'") || !body.includes("window.target = this.cur.id")) throw Error("Missing store hook");
      return r.fulfill({ contentType: "text/javascript", body });
    });
    await p.addInitScript(() => {
      window.__palabraQA = true;
      window.__pathSeed = 1;
      // Suppress expensive paint on intermediate frames only, keeping the game clock and inputs.
      for (const method of ["drawImage","fillText","strokeText","stroke","fill","fillRect"]) {
        const proto = CanvasRenderingContext2D.prototype, draw = proto[method];
        proto[method] = function(...args) {
          if (!window.thin || this.canvas.width < 300) return draw.apply(this,args);
        };
      }
      let seed = 42, vt = 0, offset = 0, callbacks = new Map(), key = 0;
      Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      performance.now = () => offset + vt;
      window.elapsed = () => vt;
      Date.now = () => Date.UTC(2026, 0, window.day || 1, 17) + vt;
      window.requestAnimationFrame = f => (callbacks.set(++key, f), key);
      window.cancelAnimationFrame = i => callbacks.delete(i);
      window.tick = (dt = 33) => {
        vt += dt;
        const batch = callbacks; callbacks = new Map();
        for (const f of batch.values()) f(offset + vt);
      };
      window.log = [];
      window.note = (id, action, known) => {
        const w = __quest.words.find(w => w.id === id);
        log.push([day, Math.floor(vt / 1000), game, w?.es ?? id, action, action === "show" ? (w?.emoji ? "pic" : "text") : window.target === id ? mode : "board", known]);
      };
      window.resetTime = () => { offset += vt; vt = 0; };
      const timer = window.setTimeout.bind(window);
      window.pauseFor = ms => new Promise(r => timer(r, ms));
      window.setTimeout = (f,ms,...args) => timer(f,ms > 60 ? ms/10 : ms,...args);
      HTMLMediaElement.prototype.play = function () {
        timer(() => { this.dispatchEvent(new Event("playing")); this.onended?.(new Event("ended")); this.dispatchEvent(new Event("ended")); }, 8);
        return Promise.resolve();
      };
    });
    await p.goto("http://localhost/quest.html");
    await p.waitForFunction(() => window.__quest, null, { polling: 50 });
    await p.evaluate(() => { __quest.fresh(0); __quest.closeAll(); });
    const route = ["simon", "piedras", "aviones", "bandejas", "escalada", "parejas"];
    let k = 0, game = 0, misses = 0;
    for (const day of (returns ? [1,9,70] : [1,2,7,38]).slice(0, +(process.env.DAYS || 4))) {
      if (day === 2 || day === 9 || day === 38) await p.setViewportSize({ width: 741, height: 323 });
      if (day === 7 || day === 70) await p.setViewportSize({ width: 393, height: 750 });
      await p.evaluate(d => { window.day = d; resetTime(); }, day);
      let t = 0, games = day === 1 ? 3 : 0;
      const trace = [];
      while (t < seconds) {
        const run = games >= 3 && k < 40 && seconds - t > 200;
        const id = run ? "road" + (k+1) : route[game++ % route.length];
        const data = run ? [JSON.parse(z.gunzipSync(fs.readFileSync(road + "replays/" + k + ".gz"))), controls[k]] : null;
        const result = await p.evaluate(async ([id,k,data,limit,returns]) => {
          window.game = id; window.target = null;
          const q = __quest;
          q.closeAll();
          const prev = q.session(), old = window.__path;
          const rand = Math.random;
          if (data) { Math.random = () => .93; q.path(k,false); } else q.launch(id);
          const start = elapsed();
          let seen = "", turns = 0;
          for (let i=0; i<500; i++) {
            await pauseFor(20);
            const m = document.querySelector('[data-meet][data-now]:not([data-now=""])') || document.querySelector('[data-meet]');
            if (!m) {
              if (data ? window.__path?.run && __path !== old : q.session() && q.session() !== prev) break;
              tick(); continue;
            }
            const { meet: phase, now } = m.dataset;
            if (seen !== phase+now) {
              seen = phase+now;
              if (now) log.push([day, Math.floor(elapsed()/1000),id,now,phase,"pic"]);
              if (phase === "how") for (const el of m.querySelectorAll("[data-how]"))
                log.push([day, Math.floor(elapsed()/1000),id,el.dataset.how,"how","pic"]);
              tick(phase === "find" ? 1600 : 3000);
            }
            if (phase === "basics") {
              const el = m.querySelector('[aria-label="'+now+'"]');
              el?.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:1}));
              for(let j=0;j<10;j++)tick(); await pauseFor(20); el?.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:1}));
            } else if (phase === "see") m.querySelector("[data-word]")?.click();
            else if (phase === "find") m.querySelector('[data-find="'+now+'"]')?.click();
            else if (phase === "how" && i%6===5) m.querySelector('[aria-label="Jugar"]')?.click();
          }
          Math.random = rand;
          let state = "";
          if (data) {
            if (!window.__path || __path === old) throw Error("no road "+seen+" "+document.body.innerText.slice(-160));
            const {run,link} = __path, d = run.debug();
            const h = link.config.host;
            h.speak = (x,how,done) => { log.push([day,Math.floor(elapsed()/1000),id,x,"voice",how]); done?.(); };
            d.s.engaged = false; d.s.stats = {...d.s.stats,enemySlow:1}; d.script(...data);
            let held = false, flying = false, gates = 0;
            for (let f=0; f<18000 && elapsed()<limit; f++) {
              let j=0;
              while (d.cards?.pending() && j++<50) d.cards.answer(d.cards.solve());
              const po = d.portal();
              if (po?.s.phase === "fly") {
                if (!flying) gates++;
                flying = true;
                const lane = (po.solve()+1+(gates%5 === 2 ? 1 : 0))%3;
                po.pointer(120+240*lane,700,false);
              } else flying = false;
              if (!!run.state().waiting !== held) { held = !held; dispatchEvent(new KeyboardEvent(held?"keydown":"keyup",{key:"ArrowRight"})); }
              d.blind(f%60!==0); tick();
              if (f%90===0) await pauseFor(5);
              if (d.s.done || d.s.lives<=0 || !d.playing()) break;
            }
            state = [d.s.done,d.s.lives,d.s.n];
          } else {
            const c = q.session();
            if (!c || c===prev) throw Error("no session "+id);
            for (let i=0;i<120 && !q.ready();i++) { tick(); await pauseFor(25); }
            // The scene handles movement. Model an occasional beginner error on an actual answer.
            const answer = c.answer;
            c.answer = function(ok,...rest) {
              const w = rest[2] || c.cur;
              if (w && ok && !c.over) {
                if (returns && day !== 1 && window.missDay !== day) { window.missDay = day; ok = false; }
                if (!returns && Math.random() < (q.known(w.id) ? .18 : .5)) ok = false;
              }
              return answer.call(c,ok,...rest);
            };
            for (let i=0;i<3600 && !c.over && elapsed()<limit;i++) {
              if (i%45===0) { if(c.scene.listening?.()) c.scene.resume(); c.scene.solve?.(); turns++; }
              window.thin = i%20 !== 0; tick(); window.thin = false; if(i%60===0) await pauseFor(4);
            }
            state = [c.over,c.correct,c.wrong,turns];
            if(c.over) for(let i=0;i<27;i++)tick();
          }
          await pauseFor(125);
          return {id,start:Math.floor(start/1000),t:Math.floor(elapsed()/1000),state,events:log.splice(0)};
        },[id,k,data,seconds*1000,returns]);
        if (returns) trace.push(...result.events);
        console.log(JSON.stringify({day,...result}));
        if (result.t <= t) throw Error("clock stalled");
        t = result.t;
        if (run) {
          if ((result.state[0] && result.state[1] > 0) || ++misses >= 3) { k++; misses = 0; }
          games = 0;
        } else games++;
      }
      if (returns && day !== 1) {
        const miss = trace.findIndex(e => e[4] === "-");
        const intro = trace.slice(0,miss).filter(e => e[4] === "see");
        const choices = trace.slice(0,miss).filter(e => e[4] === "find");
        if (miss < 0 || intro.length !== 3 || choices.length !== 3) throw Error("Missing small return lesson");
        const next = trace.slice(miss+1).find(e => e[3] === trace[miss][3]);
        if (!next || next[4] !== "show" || next[5] !== "pic") throw Error("Missing picture after return miss");
      }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
