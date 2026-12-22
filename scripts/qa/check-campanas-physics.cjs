// Seed isolated belfry states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./belfry": {},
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
    `fixture:{flip,match,drop:(index,dy=0)=>{bell=true;cloud=false;call=c.round(2);call.target=call.options[index];bx=x;by=y-dy;vy=18;cycle=0;turns=0;gun=0;stars.length=0},pair:(n,u=x)=>{duo=true;show=-2;owner=n;x2=u;y2=y},caught:()=>{vy=10;owlet=true},groundHit:()=>{sign=c.round(2);mobs.push({ground:true,x:320,y:y-242,life:1});ground()}},dbg:()=>({`,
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
let pictureLoaded = false;
mods["../pictos"] = { pictogramReady: () => pictureLoaded };
const { belfryRoute } = (mods["./belfryRoutes"] = load("games/belfryRoutes"));
const { wordCards } = (mods["./wordCards"] = load("games/wordCards"));
const { chime } = load("games/belfry");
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
  const s = chime(c, radio),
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
test("juggling reverses fall and rotates the picture",()=>{const {f,d}=setup();f.drop(1);f.flip();assert(d().vy<0&&d().turns===1&&f.match())})
test("streak, arms and fire discipline",()=>{const {f,d,tick,c}=setup();f.drop(0);tick(1);assert(d().chain===1&&!d().wings);f.drop(0);tick(1);assert(d().arms>0&&d().wings);f.drop(1,99);tick(1);assert(d().bell&&d().stars.length===3);f.drop(0,104);tick(1);assert(!d().bell&&c.progress===3);f.drop(0,202);tick(1);assert.equal(d().stars.length,1)})
test("matching ground target gives shield",()=>{const {f,d}=setup();f.groundHit();assert.equal(d().shield,1)})
test("two pilot overlap respects the called color",()=>{for(let i=0;i<2;i++){const {c,tick,f}=setup();f.drop(0);f.pair(i);tick(1);assert.equal(c.progress,1)}})
test("wrong color loses once, even after quota",()=>{for(const done of [true,false]){const {c,tick,f}=setup();if(done)c.progress=c.goal;f.drop(0);f.pair(1,610);tick(1);assert.equal(c.lives,2);assert.equal(c.wrong,1)}})
test("passing earns protection and opens the wing",()=>{const {f,tick,d,c}=setup();f.drop(1);f.pair(1);f.flip();f.caught();tick(1);assert(d().stun>0&&d().score>=900&&c.progress===1)})

test("the ten belfries use distinct entrances, flight patterns and catch perks", () => {
  const courses = Array.from({length: 10}, (_, index) => belfryRoute(index + 1));
  for (const field of ["name", "cloud", "signs", "flights", "reward"])
    assert.equal(new Set(courses.map(x => JSON.stringify(x[field]))).size, 10);
  for (let level = 1; level <= 10; level++) {
    const {f,tick,d} = setup(level);
    f.drop(0);
    tick(1);
    assert.equal(d().localPrize, courses[level - 1].reward);
  }
});

test("word cards cache an English clue while a delayed sheet is unavailable", () => {
  const previous = global.document, seen = [];
  const surface = { setTransform: noop };
  global.document = { createElement: () => ({ getContext: () => surface }) };
  try {
    const draw = wordCards({ item: (_ctx, _word, mode) => seen.push(mode) });
    const target = { es: "casa", en: "house", emoji: "pic:1:1" };
    const g = { drawImage: noop };
    draw(g, target, "w2p", 355, 360, 72);
    draw(g, target, "w2p", 355, 360, 72);
    pictureLoaded = true;
    draw(g, target, "w2p", 355, 360, 72);
    draw(g, target, "w2p", 355, 360, 72);
    assert.deepEqual(seen, ["w2e", "w2p"]);
  } finally {
    pictureLoaded = false;
    global.document = previous;
  }
});

test("hundred mixed missions defeat the owl", () => {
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
            d().owl,
            d().miss,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
