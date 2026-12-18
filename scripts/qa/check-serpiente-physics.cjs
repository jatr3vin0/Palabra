// Seed isolated orchard states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./orchard": {},
  "./thumbs": { axes: (c) => c.pad },
  "./field": {
    retain: (a, keep) => {
      let n = 0;
      for (const v of a) if (keep(v)) a[n++] = v;
      a.length = n;
    },
  },
  "./horizons": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
};
function load(path) {
  const src = fs.readFileSync("src/quest/" + path + ".ts", "utf8").replace(
    "dbg: () => ({",
    `fixture:{travel,gates,advance,tempo,take,edge:()=>{body.splice(0,body.length,60,61,62,63,64,65);heading=0;food=13;gates()},fifth:()=>{eaten=4;food=77},hot:()=>{body.push(72);chili=77;food=98},egg:()=>{egg=50;birth=1;food=98},exit:()=>{eaten=quota();food=77},repeat:w=>{rest=0;c.round=()=>({target:w,options:[w,{es:"sol"}]});drop()}},dbg:()=>({`,
  );
  const out = {};
  new Function(
    "exports",
    "require",
    ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
  )(out, (k) => mods[k]);
  return out;
}
const { T } = (mods["../spoken"] = load("spoken"));
const { orchard } = load("games/orchard");
function setup(level = 1, radio = true) {
  let count = 0;
  const heard = [],
    words = ["casa", "pan", "sal", "sol"].map((es, id) => ({ es, id }));
  const c = {
    lives: 3,
    t: 0,
    pad: { wide: 1, x: 0, y: 0 },
    score: 30,
    progress: 0,
    goal: level < 3 ? 3 : level < 5 ? 5 : 6,
    wrong: 0,
    level,
    speed: 1,
    extraCoins: 0,
    ptr: { down: false },
    held: () => false,
    fx: { popup: noop, burst: noop },
    say: (w) => heard.push(w),
    sfx: noop,
    setPrompt: noop,
    round(n) {
      const target = words[count++ % 4];
      return { target, options: [target, words[count % 4]], mode: "w2p" };
    },
    answer(ok) {
      if (ok) this.progress++;
      else {
        this.wrong++;
        this.hurt();
      }
    },
    hurt() {
      if (!--this.lives) this.finish(false);
    },
    finish(win) {
      this.over = true;
      this.win = win;
    },
  };
  const s = orchard(c, radio),
    f = s.fixture;

  const tick = (frames) => {
    for (let j = 0; j < frames && !c.over; j++) {
      c.t += 1 / 60;
      s.update(1 / 60);
    }
  };
  return { s, c, f, tick, heard, d: s.dbg };
}
function test(name, fn) {
  fn();
  console.log("PASS", name);
}
test("gate opens at six, transports and closes after shedding",()=>{const {d,f,c,heard}=setup();f.edge();assert(d().open&&heard.includes(T.gateF));f.advance();assert.equal(d().body[0],71);assert.equal(d().passes,1);c.power();f.gates();assert(!d().open);assert.equal(f.travel(71,3),-1)});
test("directional lanes reject the wrong approach",()=>{const {f}=setup();assert.equal(f.travel(35,0),-1);assert.equal(f.travel(108,3),-1);assert.equal(f.travel(24,3),25)});
test("the fifth apple speeds up the clock",()=>{const {f,d}=setup(3);f.fifth();const before=f.tempo();f.advance();assert(d().fast&&f.tempo()<before-.02)});
test("a hot pepper sheds a segment",()=>{const {d,f}=setup();f.hot();f.advance();assert(d().heat>0&&d().molt===1)});
test("hatching creates a rival",()=>{const {d,f}=setup();f.egg();f.advance();assert(d().rival.length>0)});
test("an exit cannot clear an outstanding order",()=>{const {d,f,c}=setup();f.exit();f.advance();assert(d().call&&!d().clear);const w=d().call.target;f.take(d().spots[1]);assert(c.lives===2&&c.wrong===1);f.repeat(w);assert.equal(d().call.target,w);f.take(d().spots[0]);assert.equal(c.progress,1)});
test("hundred mixed orchards reach autumn", () => {
  const failures = [];
  let seed = 883;
  const orig = Math.random;
  try {
    Math.random = () =>
      (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    for (let l = 1; l <= 10; l++)
      for (let k = 0; k < 10; k++) {
        const { c, s, tick, d } = setup(l);
        let n = 0;
        c.speed = 0.55 + k * 0.05;
        c.round = () => {
          const options = [
            { es: "sol", id: 1 },
            { es: "mar", id: 2 },
            { es: "pan", id: 3 },
          ];
          options.pop();return { options, target: options[(k + 13 * ++n) % 2], mode: "w2p" };
        };
        for (let i = 0; i < 8000 && !c.over; i++) {
          s.solve();
          tick(3);
        }
        if (!c.win || c.wrong || c.progress !== c.goal)
          failures.push([
            l,
            k,
            c.progress,
            c.wrong,
            d().zone,
            d().eaten,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
