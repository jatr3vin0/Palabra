// Run against the static quest build. Each stage uses browser canvas events
// and a fixed-step clock. Input selection uses the game's own solver.
const { chromium, webkit } = require("playwright"),
  fs = require("node:fs");
async function attempt({ id, level, touch, seed, power, pack, coop, keep, small, daily, trial, drawEvery }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas;
  q.closeAll();
  Object.assign(q.save(), JSON.parse(window.initial));
  const old = Math.random;
  let n = seed * 31 + level * 427 + id.length;
  Math.random = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const uses = () =>
    JSON.parse(localStorage.getItem("pal.caravan.passport.1.0") || "{}").uses ||
    0;
  const before = uses();
  try {
    if (id === "aventura")
      q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
    else {
      if((keep || trial) && small) {
        q.play(id,undefined,undefined,level);
        pack=q.session().pool().slice(0,5);
        q.closeAll();
      }
      q.play(id, pack, undefined, level);
    }
    const c = q.session(),
      s = c.scene,
      g = e.g,
      btn = document.querySelector("#pal-power");
    if (
      !btn ||
      btn.disabled ||
      document.querySelectorAll("#pal-power").length !== 1
    )
      throw Error("power");
    if(trial){
      s.down({x:290,y:210});s.down({x:430,y:950});
      if(!s.dbg().trial||c.goal!==12||(small&&c.pool().length!==5))throw Error("trial");
    }else if(daily){
      s.down({x:290,y:210});
      s.down({x:210,y:959});
      s.down({x:330,y:610});
      if(c.goal!==10 || !s.dbg().daily)throw Error("daily mode");
    }else if(keep){
      s.down({x:290,y:210});
      s.down({x:350,y:852});
      if(c.goal!==32 || !s.dbg().keep || (small&&c.pool().length!==5))throw Error("fortress mode");
    }
    // Aventura selects one of 32 physical stages. The separate expedition cycles every ten.
    const realmLevel = id === "aventura" ? (level - 1) % 10 + 1 : level;
    if (!s.hint || !s.solve || s.realm().level !== realmLevel)
      throw Error("controls or level");
    let framesDrawn = 0;
    function paint() {
      framesDrawn++;
      g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
      s.draw(g);
      c.fx.draw(g);
    }
    paint();
    await new Promise((r) => requestAnimationFrame(r));
    await new Promise((r) => requestAnimationFrame(r));
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) throw Error("canvas");
    // Synthetic pointer IDs cannot acquire browser capture. All coordinates
    // still pass through the game's DOM listeners and viewport conversion.
    canvas.setPointerCapture = () => {};
    let inputs = 0,
      blocked = 0,
      k = 0,
      phases = 0,
      cover = "",
      mission = 0,
      preview = {},
      hits = 0;
    const held = ["meteoros", "neon", "defensor", "tunel"].includes(id);
    const moves = [
      "escuadron",
      "aviones",
      "rayo",
      "campanas",
      "modulo",
      "capsulas",
      "ciempies",
    ].includes(id);
    function fire(type, a, finger = 1) {
      const clientX = box.x + (box.width * a.x) / 720,
        clientY = box.y + (box.height * a.y) / 1000;
      if (!Number.isFinite(clientX + clientY)) throw Error("coordinate");
      if (type === "down" || (type === "move" && moves)) {
        inputs++;
        if (
          inputs % 12 === 1 &&
          document.elementFromPoint(clientX, clientY) !== canvas
        ) {
          blocked++;
          const node = document.elementFromPoint(clientX, clientY);
          cover ||=
            (node?.closest("button")?.getAttribute("aria-label") ||
              node?.id ||
              node?.tagName ||
              "outside") +
            " @" +
            Math.round(a.x) +
            "," +
            Math.round(a.y);
        }
      }
      canvas.dispatchEvent(
        new PointerEvent("pointer" + type, {
          pointerId: finger,
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          buttons: type === "up" ? 0 : 1,
          pointerType: touch ? "touch" : "mouse",
        }),
      );
    }
    // COOP=1 SEED=12345 node scripts/qa/audit-stages.cjs campanas
    // Steer both ships by the spoken color, then let the guardian receive its own inputs.
    let pink = true;
    if (coop) {
      const say = c.say;
      c.say = function (word, ...args) {
        if (word === "Rosa" || word === "Azul") pink = word === "Rosa";
        return say.call(this, word, ...args);
      };
      fire("down", { x: 88, y: 920 });
      fire("up", { x: 88, y: 920 });
      fire("down", { x: 112, y: 700 }, 2);
      fire("down", { x: 569, y: 730 }, 3);
      for (let i = 0; i < 60; i++) {
        c.tick(1 / 60);
        s.update(1 / 60);
      }
      const u = s.dbg();
      if (!u.duo || Math.abs(u.x2 - 569) > 1 || Math.abs(u.x - 112) > 15)
        throw Error("Independent steering failed");
    }
    for (; k < 12600 && !c.over; k++) {
      if (power && k === 50) {
        btn.click();
        if (!btn.disabled) throw Error("unspent");
      }
      if (k % (coop ? 6 : 8) === 0) {
        if (coop && k === 120) s.hint();
        const a = s.solve();
        if (coop && !s.encounter()) {
          const u = s.dbg();
          const away = u.bx > 360 ? 65 : 655;
          if (u.bell || u.cloud)
            fire("move", { x: pink ? away : u.bx, y: 600 }, 2);
          fire("move", { x: u.bell || u.cloud ? (pink ? u.bx : away) : u.x, y: 565 }, 3);
        } else if (a) {
          if (held) {
            if (e.ptr.down) fire("up", a);
            fire("down", a);
          } else if (moves) {
            fire(touch && !e.ptr.down ? "down" : "move", a);
          } else {
            fire("down", a);
            if (a.to) fire("move", a.to);
            fire("up", a.to || a);
          }
        }
      }
      const lives = c.lives;
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
      if (c.lives < lives) hits++;
      if (k % 5 === 0 && s.encounter()) {
        if (!mission) mission = k;
        phases |= 1 << s.realm().phase;
      }
      if (k % drawEvery === 0 || k === 142) paint();
      const key =
        k === 142
          ? "start"
          : mission && s.encounter()
            ? "guardian" + s.realm().phase
            : "";
      if (key && !preview[key]) {
        paint();
        const img = document.createElement("canvas");
        img.width = 300;
        img.height = 416;
        img.getContext("2d").drawImage(canvas, 0, 0, 300, 416);
        preview[key] = img.toDataURL("image/jpeg", 0.85).split(",")[1];
      }
    }
    const words = [...c.practiced.values()];
    const status = !c.over
      ? "TIMEOUT"
      : !c.endWin
        ? "LOSS"
        : !words.length || !c.correct
          ? "NO_WORDS"
          : c.progress !== c.goal
            ? "SHORT"
            : phases !== (realmLevel === 10 ? 7 : 1)
              ? "PHASE"
              : "PASS";
    return [
      {
        status,
        progress: c.progress,
        goal: c.goal,
        lives: c.lives,
        correct: c.correct,
        wrong: c.wrong,
        words: words.length,
        spanish: words.map((w) => w.es),
        realm: s.realm(),
        passport: uses() - before,
        phases,
        hits,
        framesDrawn,
        inputs,
        blocked,
        cover,
        mission: Math.round(mission / 60),
        seconds: Math.round(k / 60),
      },
      preview,
    ];
  } finally {
    delete canvas.setPointerCapture;
    Math.random = old;
  }
}
(async () => {
  const browsers = [],
    pages = [];
  try {
    for (const [lib, touch] of [
      [chromium, false],
      [webkit, true],
    ]) {
      const b = await lib.launch();
      browsers.push(b);
      const p = await b.newPage({
        viewport: touch
          ? process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 }
          : { width: 1280, height: 840 },
        hasTouch: touch,
        isMobile: touch,
      });
      p.on("pageerror", (err) =>
        console.log(JSON.stringify({ error: err.message })),
      );
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        const q = __quest;
        q.closeAll();
        // Keep engine pointer handlers attached while stopping its clock.
        cancelAnimationFrame(q.engine.raf);
        Object.assign(q.save(), { stage: 2, gender: "boy" });
        window.initial = JSON.stringify(q.save());
      });
      pages.push([p, touch]);
    }
    const registry = await pages[0][0].evaluate(() => __quest.games);
    const ids = process.argv.length > 2 ? process.argv.slice(2) : registry;
    if (process.env.SHOTS) fs.mkdirSync(process.env.SHOTS, { recursive: true });
    // Optional stress run. Export ALL_WORDS from the same checkout and
    // rotate the focus pack so an early-game profile cannot mask text bugs.
    const bank = process.env.WORD_POOL
      ? JSON.parse(fs.readFileSync(process.env.WORD_POOL, "utf8"))
      : null;
    for (const id of ids)
      for (const level of (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10")
        .split(",")
        .map(Number))
        for (const [page, touch] of pages) {
          const key = {
            id,
            ...(id==="parejas"&&process.env.TRIAL?{trial:true,small:!!process.env.SMALL}:id==="parejas"&&process.env.DAILY?{daily:true}:id==="parejas"&&process.env.KEEP?{keep:true,small:!!process.env.SMALL}:{}),
            level,
            drawEvery: Math.max(1, Math.floor(Number(process.env.DRAW_EVERY) || 450)),
            touch,
            coop: id === "campanas" && !!process.env.COOP,
            seed: Number(process.env.SEED || 713),
            power: !!process.env.POWER,
            wide: touch && !!process.env.WIDE,
          };
          try {
            let pack;
            if (bank && id !== "aventura") {
              const offset = (registry.indexOf(id) * 10 + level) * 83;
              pack = Array.from(
                { length: 80 },
                (_, i) => bank[(offset + i) % bank.length],
              );
            }
            const [result, image] = await page.evaluate(attempt, {
              ...key,
              pack,
            });
            if (process.env.SHOTS)
              for (const [kind, jpeg] of Object.entries(image))
                fs.writeFileSync(
                  process.env.SHOTS +
                    "/" +
                    id +
                    "-" +
                    level +
                    "-" +
                    touch +
                    "-" +
                    kind +
                    ".jpg",
                  Buffer.from(jpeg, "base64"),
                );
            console.log(JSON.stringify({ ...key, ...result }));
          } catch (err) {
            console.log(
              JSON.stringify({ ...key, error: err.message.slice(0, 170) }),
            );
          }
        }
  } finally {
    for (const b of browsers) await b.close();
  }
})();
