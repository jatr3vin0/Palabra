const { letters, playLetters } = require("./touch-letters.cjs");
const { watchLabels, observe } = require("./touch-observe.cjs");
// What a person does first: tap the right picture (level 1, iPhone profile). It must never be scored as wrong.
// WRONG = fault. "none" = taps are not an answer in this game (fine for steering games, but look at it).  Usage: node scripts/qa/tap-check.cjs [ids]
const { chromium, webkit, devices } = require("playwright");
const browser = process.env.BROWSER === "webkit" ? webkit : chromium;
const URL = process.env.QUEST_URL || "http://127.0.0.1:8123/";
(async () => {
  const b = await browser.launch();
  let ids = process.argv.slice(2);
  if (!ids.length) {
    const p = await b.newPage();
    await p.goto(URL);
    await p.waitForFunction(() => window.__quest);
    ids = await p.evaluate(() => __quest.games);
    await p.close();
  }
  const levels = (process.env.LEVELS || "1").split(",").flatMap((range) => {
    const [a, z = a] = range.split("-").map(Number);
    if (!Number.isInteger(a) || a < 1 || !Number.isInteger(z) || z < a || z > 10) throw Error("Bad level range");
    return Array.from({ length: z - a + 1 }, (_, i) => a + i);
  });
  const q = ids.flatMap((id) => levels.map((level) => ({ id, level })));
  await Promise.all(
    Array.from({ length: Math.min(4, Number(process.env.JOBS || 4)) }, async () => {
      for (let task; (task = q.shift());) {
        const { id, level } = task;
        const cx = await b.newContext({
          ...devices["iPhone 14 Pro"],
          defaultBrowserType: undefined,
          deviceScaleFactor: 1,
          ...(process.env.VIEW === "l" ? {viewport:{width:741,height:323}} : {}),
        });
        const p = await cx.newPage();
        try {
          if (id === "frases" || id === "ahorcado") await p.addInitScript(watchLabels);
          await p.goto(URL);
          await p.waitForFunction(() => window.__quest);
          await p.evaluate(
            observe,
            { id, level, gender: process.env.GENDER || "boy", armor: !!process.env.ARMOR },
          );
          await p.waitForTimeout(id==="parejas"?1550:5500);
          if (id === "columnas" || id === "pildoras" || id === "bloques" || id === "gemas") {
            // Rotate the suspended piece before answering. A rotation must
            // never spend the center picture, even if it happens to match.
            await p.locator('#arcade-controls [data-dir="up"]').tap();
            if (await p.evaluate(() => W.ans.length)) throw Error("Rotation submitted an answer");
          }
          if(id==="buscaminas"){
            // Start sonar by tapping the animated beacon.
            await p.touchscreen.tap(...(process.env.VIEW === "l" ? [340,120] : [167,306]));
            await p.waitForTimeout(1300);
          }
          if (id === "vuelo") {
            // Launch from the visible start cue. A stationary bird has no word yet.
            await p.touchscreen.tap(...(process.env.VIEW === "l" ? [370,210] : [196,522]));
            await p.waitForTimeout(3500);
          }
          if(id==="escalada"){
            // Use the launch button to jump onto the moving ledge.
            await p.locator('#arcade-controls [data-dir="up"]').tap();
            await p.waitForTimeout(1800);
          }
          if (id === "defensor") {
            // First pick up the visible traveler to the left of the starting hospital.
            await p.touchscreen.tap(...(process.env.VIEW === "l" ? [282, 279] : [82, 498]));
            await p.waitForTimeout(1700);
          }
          let taps = 0;
          if (letters.includes(id)) taps=await playLetters(p,id,(x,y)=>p.touchscreen.tap(x,y));
          if(id==="parejas"){
            const pair=await p.evaluate(()=>{
              const {cards,preview}=__quest.session().scene.dbg();
              if(preview<=0)throw Error("Missed face-up preview");
              // The first canvas is the hidden ambient glow. Tap both visible
              // faces from this preview, using the live board and card width.
              const b=document.querySelector(".pal-display > canvas").getBoundingClientRect();
              if (!b.width || !b.height) throw Error("No visible board");
              const { W, H }=__quest.session().scene.dbg();
              const map = (x,y) => __quest.engine.toL({clientX:x,clientY:y});
              const start=map(b.left,b.top), end=map(b.right,b.bottom);
              return cards.filter(c=>c.w.id===cards[0].w.id).map(c=>[
                b.left+b.width*(c.x+W/2-start.x)/(end.x-start.x),
                b.top+b.height*(c.y+H/2-start.y)/(end.y-start.y)
              ]);
            });
            for(const point of pair){await p.touchscreen.tap(...point);taps++;await p.waitForTimeout(160);}
            await p.waitForTimeout(1200);
          }
          for (let k = 0; id !== "crucigrama" && id !== "parejas" && id !== "deletrea" && id !== "frases" && id !== "ahorcado" && id !== "adivina" && k < (id === "simon" ? 10 : id==="bandejas"?7:5); k++) {
            const o = await p.evaluate((id) => {
              // A Simón round contains several spoken answers. Follow speech in order,
              // never the private solution or the round's original target after each tap.
              if (id === "simon" && __quest.session().scene.dbg().phase !== "echo") return null;
              // Drive the next two pieces home using the visible down button.
              if ((id === "columnas" || id === "pildoras" || id === "bloques" || id === "gemas") && W.index > 0) {
                const b = document.querySelector('#arcade-controls [data-dir="down"]').getBoundingClientRect();
                return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
              }
              if (id === "gemas" && W.index > 0) return {x:353,y:619};
              if(id==="bandejas" && __quest.session().scene.dbg().arm>0)return null;
              const z = W.pos[id === "simon" ? W.sequence[W.index] : W.t];
              return z &&
                performance.now() - z.at < 300 &&
                z.x > 5 &&
                z.x < innerWidth - 5 &&
                z.y > 60 &&
                z.y < innerHeight - 5
                ? z
                : null;
            }, id);
            if (o) {
              if (id === "carriles") await p.evaluate(() => {
                // navigate() captures a card on pointerdown. Its follow
                // callback commits steering in the next update, not in the
                // pointer handler. Inspect that exact update.
                window.forkTouch = null;
                document.addEventListener("pointerdown", ev => {
                  const c = __quest.session(), scene = c.scene, tick = scene.update;
                  const lane = (W.opts.indexOf(W.t) + scene.dbg().shift) % 3 - 1;
                  const t = c.t;
                  scene.update = function (...args) {
                    scene.update = tick;
                    tick.apply(this, args);
                    const {locked, z} = scene.dbg();
                    window.forkTouch = {lane, locked, t, z, node: ev.target.tagName};
                  };
                }, { once: true });
              });
              await p.touchscreen.tap(o.x, o.y);
              taps++;
              if (id === "carriles") {
                // The fork is up to 480 river units ahead. One touch must
                // commit now and carry through the fork without a second tap.
                // A throttled renderer advances at most 50 ms per frame.
                const touch = await (await p.waitForFunction(() => window.forkTouch, null, { timeout: 1500 })).jsonValue();
                if (touch.locked !== touch.lane) throw Error("Uncommitted " + JSON.stringify(touch));
                const started = touch.t;
                await p.waitForFunction(t => {
                  const c = __quest.session();
                  return W.ans.length || c.over || (c.t - t) * c.speed > 5.5;
                }, started, { timeout: 18000 });
                if (await p.evaluate(() => W.ans.length !== 1))
                  throw Error("Expected one answer from one committed fork touch");
                break;
              }
            }
            await p.waitForTimeout(id === "simon" ? 1200 : 2200);
          }
          const a = await p.evaluate(() => W.ans);
          if(id==="columnas" && await p.evaluate(()=>__quest.session().lives < W.hp))
            throw Error("Lost a life on the opening prism drops with lanes still open");
          const w = a.filter((x) => !x).length;
          if (
            w ||
            (["carriles", "carrera", "vuelo", "calle", "piedras", "zona", "invasores", "capsulas", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "defensor", "tunel", "ciempies", "misiles", "comando", "aventura", "barriles", "tuberias", "escalada", "piramide", "justa", "hamburguesa", "pompas", "arcoiris", "nieve", "selva", "comecocos", "laberinto", "excava", "bombas", "serpiente", "empuja", "conecta", "buscaminas", "burbujas", "bloques", "columnas", "pildoras", "gemas", "deletrea", "parejas", "bandejas"].includes(id) && !a.length) ||
            ((id === "bloques" || id === "columnas" || id === "pildoras" || id === "gemas") && a.length < 2) ||
            (id === "flipper" && !a.length) ||
            (id === "bandejas" && a.length < 2) ||
            (id === "burbujas" && a.length < 2) || // load, shoot twice from the cannon, then load again
            (id === "simon" && a.length < 3)
          )
            process.exitCode = 1;
          console.log(
            (w ? "WRONG " : a.length ? "ok    " : "none  ") + id + "@" + level,
            "taps",
            taps,
            "answers",
            a.join(","),
          );
        } catch (e) {
          process.exitCode = 1;
          console.log("ERR", id, level, e.message.slice(0, 80));
        }
        await cx.close();
      }
    }),
  );
  await b.close();
})();
