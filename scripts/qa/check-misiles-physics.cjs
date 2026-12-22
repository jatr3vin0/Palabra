// Seed isolated skyline states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./skyline": {},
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
    `fixture:{choose,send,field,storm:()=>{next=90;spawn(360,339,1,true)},truck:()=>{truck=119;ammo[0]=1},stop:()=>spawn(120,774,0,false),smart:()=>{spawn(360,410,1,false);stars[0].smart=true;field(293,410);fields[0].life=.3},chain:()=>{ammo[1]=2;for(let i=0;i<3;i++)spawn(360,411,1,false);field(360,410)},plane:()=>{cargo=call.target;plane=340;cities[0]=0;field(340,368,false,0)},end:()=>{sent=count;stars.length=0;plane=-100},last:()=>{wave=3;setup();sent=count;plane=-100}},dbg:()=>({`,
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
const { skylineRoute } = (mods["./skylineRoutes"] = load("games/skylineRoutes"));
const { skyline } = load("games/skyline");
const routes = Array.from({ length: 10 }, (_, i) => skylineRoute(i + 1));
assert.equal(new Set(routes.map(route => route.start.join(","))).size, 10);
assert.equal(new Set(routes.map(route => route.ends.join(","))).size, 10);
assert.equal(new Set(routes.map(route => route.bonus)).size, 10);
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
      return { target, options: [target, words[count % 4],words[(count+1)%4]], mode: "w2p" };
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
  const s = skyline(c, radio),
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
test("red cue precedes three fragments",()=>{const {d,f,tick,heard}=setup();f.storm();tick(1);assert(heard.includes(T.powerRed)&&d().stars.length===1);tick(61);assert.equal(d().stars.length,3)})
test("truck restores a round and takes a hit",()=>{const {d,f,tick}=setup();f.truck();tick(1);assert.equal(d().ammo[0],2);f.stop();tick(1);assert(d().stopped)})
test("a smart comet evades the rim, then dies in the core",()=>{const {d,f,tick}=setup();f.smart();tick(1);assert(d().stars[0].x>360);f.field(360,410);tick(1);assert.equal(d().saved,1)})
test("triple chain refunds ammo and pays the River ward's extra rounds",()=>{
  const {d,f,tick,heard}=setup();
  f.chain();tick(1);assert(d().combo===3&&heard.includes(T.chainS)&&d().ammo[1]===5);
  const repair=setup(2);
  repair.f.chain();repair.tick(1);assert.equal(repair.d().ammo[1],3);
})
test("all ten chain perks change the physical defense", () => {
  const perks = [
    [5, 2, 1, 0], [3, 2, 2, 0], [3, 2, 1, 21], [4, 3, 1, 0],
    [3, 2, 2, 21], [5, 2, 1, 21], [5, 2, 2, 0], [5, 4, 1, 0],
    [3, 2, 1, 34], [6, 3, 2, 21],
  ];
  for (const [index, expected] of perks.entries()) {
    const { c, d, f, tick } = setup(index + 1);
    d().cities.fill(1);
    d().ammo.fill(2);
    const labels = [];
    c.fx.popup = (_x, _y, message) => labels.push(message);
    f.chain();
    tick(2);
    const state = d(), cloud = state.fields[0];
    const nominalRadius = Math.round(cloud.r / (0.1 + cloud.life * 3.8));
    assert.deepEqual([state.ammo[1], state.ammo[0], state.cities[state.priority], nominalRadius - 110],
      expected, routes[index].name);
    assert.deepEqual(labels, [routes[index].bonus]);
  }
});
test("cargo restores a district and survivors pay",()=>{const {d,f,tick,heard}=setup();f.plane();tick(1);assert.equal(d().cities[0],1);f.end();tick(230);assert(d().points>=900&&d().wave===2&&heard.includes(T.schoolS))})
test("wrong base, then siege holds until orders and city survive",()=>{const {d,c,f,tick}=setup();f.choose(1);f.send({x:355,y:470});assert.equal(c.wrong,1);f.last();tick(3);assert(!c.win&&d().sent<d().count);c.progress=c.goal;f.end();tick(250);assert(c.win);const lost=setup();lost.f.last();lost.c.progress=lost.c.goal;lost.d().cities[lost.d().priority]=0;lost.tick(2);assert(lost.c.over&&!lost.c.win)})

test("hundred mixed defenses finish the siege", () => {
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
          return { options, target: options[(k + 13 * ++n) % 3], mode: "w2p" };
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
            d().wave,
            d().saved,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
