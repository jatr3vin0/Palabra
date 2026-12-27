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
          if (id === "frases" || id === "ahorcado") await p.addInitScript(() => {
            // Watch actual wagon lettering before the engine binds its text writer.
            // A rotated stage can crop the board, so never assume a fixed 720:1000 map.
            window.paintedLabels = new Map();
            const write = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function (word, x, y) {
              const b = this.canvas.getBoundingClientRect();
              if (this.canvas.isConnected && b.width > 300) {
                const pt = this.getTransform().transformPoint({ x, y });
                paintedLabels.set(word, [
                  b.left + b.width * pt.x / this.canvas.width,
                  b.top + b.height * pt.y / this.canvas.height,
                ]);
              }
              return write.apply(this, arguments);
            };
          });
          await p.goto(URL);
          await p.waitForFunction(() => window.__quest);
          await p.evaluate(
            ({ id, level, gender, armor }) => {
              const q = __quest,
                s0 = q.save();
              s0.gender = gender;
              if (armor) s0.gear = Object.fromEntries(["belt","shoes","breastplate","shield","helmet","sword"].map(k=>[k,8]));
              s0.stage = 2;
              for (let i = 0; i < 3; i++) q.learn(i);
              q.closeAll();
              window.W = { ans: [], pos: {}, t: null };
              const e = q.engine;
              let s = e.session;
              Object.defineProperty(e, "session", {
                configurable: true,
                get: () => s,
                set(n) {
                  s = n;
                  if (!n) return;
                  const r = n.round,
                    i = n.item,
                    a = n.answer,
                    voice = n.say;
                  n.say = function (line) {
                    if(id==="conecta" && W.cards){
                      const word=W.cards.find(w=>w.es===line);if(word)W.t=word.id;
                    }
                    if (id === "simon" && W.cards) {
                      const card = W.cards.find((w) => w.es === line);
                      if (card) W.sequence.push(card.id);
                    }
                    return voice.apply(this, arguments);
                  };
                  // One market wave announces several parcels. The coach replaces
                  // say during setup. Follow subsequent calls as phone-check does.
                  if(id==="crucigrama" || id==="bandejas" || id==="frases" || id==="ahorcado" || id==="adivina"){
                    let dispatch=n.say;
                    Object.defineProperty(n,"say",{configurable:true,get(){return dispatch;},set(fn){
                      dispatch=function(line){
                        if (id === "crucigrama" || id === "frases" || id === "ahorcado" || id === "adivina") W.sentence = line;
                        const parcel=W.cards?.find(w=>w.es===line);
                        if(parcel)W.t=parcel.id;
                        return fn.apply(this,arguments);
                      };
                    }});
                  }
                  n.round = function () {
                    const z = r.apply(this, arguments);
                    W.cards = z.options;
                    W.sequence = [];
                    W.index = 0;
                    W.t = z.target.id;
                    W.opts = z.options.map((o) => o.id);
                    W.pos = {};
                    return z;
                  };
                  n.answer = function (ok) {
                    W.ans.push(ok);
                    if(ok && (id==="conecta"||id==="bandejas"))W.t=null; if (ok) W.index++;
                    return a.apply(this, arguments);
                  };
                  n.item = function (g, w, m, x, y) {
                    const v = i.apply(this, arguments),
                      c = g.canvas;
                    if (c && c.isConnected && !(id==="conecta" && m==="p2w")) {
                      const k = g.getTransform(),
                        bb = c.getBoundingClientRect();
                      if (id === "crucigrama" || id === "adivina" || id === "deletrea") W.board = [
                        bb.left + k.e * bb.width / c.width, bb.top + k.f * bb.height / c.height,
                        k.a * bb.width / c.width, k.d * bb.height / c.height,
                      ];
                      W.pos[w.id] = {
                        x: bb.left + ((k.a * x + k.c * y + k.e) * bb.width) / c.width,
                        y: bb.top + ((k.b * x + k.d * y + k.f) * bb.height) / c.height,
                        at: performance.now(),
                      };
                    }
                    return v;
                  };
                },
              });
              if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
              else q.play(id, undefined, undefined, level);
              if(id==="columnas") W.hp=q.session().lives;
              if (q.session().level !== level) throw Error("Wrong level");
            },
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
          if (id === "crucigrama") {
            // The picture is the clue. Spell the spoken suffix using the moving
            // rack, including separate copies of repeated letters.
            const heard = await p.evaluate(() => W.sentence);
            if (!heard) throw Error("Missing crossword call");
            const spelling = heard.toLocaleUpperCase("es").normalize("NFC")
              .replace(/[ÁÉÍÓÚÜ]/g, ch => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)])
              .replace(/[^A-ZÑ]/g, "").slice(-7);
            for (const letter of spelling) {
              await p.waitForTimeout(350);
              // The red rim temporarily locks a key. Wait for that exact
              // letter to cool, and still fail if no unused copy exists.
              await p.waitForFunction(k => {
                const copies = __quest.session().scene.dbg().tiles.filter(q => q.k === k && !q.on);
                if (!copies.length) throw Error("Missing crossword tile " + k);
                return copies.some(q => !q.hot);
              }, letter, { timeout: 3000 });
              const point = await p.evaluate(k => {
                const tile = __quest.session().scene.dbg().tiles.find(q => q.k === k && !q.on && !q.hot);
                if (!tile) return null;
                const [x,y,sx,sy] = W.board;
                return [x + sx * tile.x, y + sy * tile.y];
              }, letter);
              if (!point) throw Error("Missing crossword tile " + letter);
              await p.touchscreen.tap(...point);
              taps++;
            }
            await p.waitForTimeout(200);
            if (!await p.evaluate(() => W.ans.length === 1 && W.ans[0])) throw Error("Beam did not land");
          }
          if (id === "adivina") {
            // Use the spoken spelling, displayed letter and spinning indicator only.
            // Start a frozen dial by touching the clue, then stop each wheel in turn.
            const heard = await p.evaluate(() => W.sentence);
            if (!heard) throw Error("Missing vault call");
            const spelling = heard.toUpperCase().normalize("NFC")
              .replace(/[ÁÉÍÓÚÜ]/g, ch => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)]).replace(/[^A-ZÑ]/g,"");
            const press = async (x,y) => {
              const [left,top,sx,sy] = await p.evaluate(()=>W.board);
              await p.touchscreen.tap(left + sx*x,top + sy*y);
              taps++;
            };
            await press(98,284);
            for (let n=0;n<320;n++) {
              await p.waitForTimeout(90);
              const dials=await p.evaluate(()=>__quest.session().scene.dbg().dials.map(({letter,x,y,spin})=>({letter,x,y,spin})));
              if (dials.length !== spelling.length) throw Error("Spelling length changed");
              const i=dials.findIndex((d,i)=>d.spin || d.letter!==spelling[i]);
              if (i<0) {
                await press(360,880);
                break;
              }
              const d=dials[i];
              if (!d.spin || d.letter===spelling[i]) {
                await press(d.x,d.y);
                await p.waitForTimeout(170);
              }
            }
            await p.waitForTimeout(250);
            if (!await p.evaluate(()=>W.ans.length===1&&W.ans[0])) throw Error("Vault did not open");
          }
          if (id === "ahorcado") {
            // Tap each distinct balloon once, preserving Ñ as a separate consonant.
            const heard = await p.evaluate(() => W.sentence);
            if (!heard) throw Error("Missing rescue call");
            const spelling = heard.toUpperCase().normalize("NFC")
              .replace(/[ÁÉÍÓÚÜ]/g, ch => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)]);
            for (const key of new Set(spelling.match(/[A-ZÑ]/g))) {
              const pt = await p.evaluate(k => paintedLabels.get(k), key);
              if (!pt) throw Error("No visible balloon " + key);
              await p.touchscreen.tap(...pt);
              taps++;
              await p.waitForTimeout(200);
            }
            if (!await p.evaluate(() => W.ans.length === 1 && W.ans[0])) throw Error("Missed rescue");
          }
          if (id === "frases") {
            // Read the spoken sentence, then tap the matching visible wagons
            // in quick succession. Later taps must not replace queued ones.
            const words = await p.evaluate(() => W.sentence?.split(" "));
            if (!words?.length) throw Error("No sentence heard");
            for (const word of words) {
              const point = await p.evaluate((word) => paintedLabels.get(word), word);
              if (!point) throw Error("Missing wagon " + word);
              await p.touchscreen.tap(...point);
              taps++;
              await p.waitForTimeout(85);
            }
            await p.waitForTimeout(2100);
            if (!await p.evaluate(() => W.ans.length === 1 && W.ans[0])) throw Error("Rapid wagon sequence lost");
          }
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
          if(id==="deletrea"){
            // Select rendered keys using the spoken target, including repeats and accents.
            for(let k=0;k<200;k++){
              const key=await p.evaluate(()=>{
                if(W.ans.length)return "done";
                const {tiles,filled,target,cooling}=__quest.session().scene.dbg();
                if(target||cooling>0)return null;
                const letter=Array.from(W.cards.find(w=>w.id===W.t).es.replace(/\s/g,""))[filled];
                const t=tiles.find(a=>!a.used&&a.ch===letter);
                if(!t)throw Error("Missing unused key "+letter);
                // The first canvas is a hidden glow layer. Use the actual
                // transform captured while the game paints its picture.
                if(!W.board)return null;
                const [x,y,sx,sy]=W.board;
                return [x+t.x*sx,y+t.y*sy];
              });
              if(key==="done")break;
              if(key){await p.touchscreen.tap(...key);taps++;}
              await p.waitForTimeout(110);
            }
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
