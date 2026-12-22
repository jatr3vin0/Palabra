// Seed isolated table states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./table": {},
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
    `fixture:{light,grab,nudge,tune,claim,unlock:()=>{bank=banks;c.progress=c.goal},plunge:i=>{time=(i+.1)/1.9;launch()},active:()=>{parked=false;flips=1},side:()=>{b.x=235;b.y=865;physics(.001)},letter:j=>{shieldHit=false;b.x=216+72*j;b.y=651;physics(.001)},orbits:()=>{for(let i=0;i<3;i++){orbit=0;b.x=360;b.y=286;physics(.001)}},drain:()=>{save=0;multi.length=0;b.x=360;b.y=921;physics(.001)},last:()=>{words.push({es:"mar"},{es:"sol"});bank=banks;c.progress=c.goal;settle(true)}},dbg:()=>({`,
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
mods["./pinballPhysics"] = load("games/pinballPhysics");
mods["./starTables"] = load("games/starTables");
const { table } = load("games/table");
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
  const s = table(c, radio),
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
test("three launched lanes",()=>{for(let i=0;i<3;i++){const {f,tick,d}=setup();f.plunge(i);tick(35);assert.equal(d().slot,i);assert(Math.abs(d().b.x-(180+i*180))<32);assert.equal(d().skill,i===0)}})
test("tilt and both saves",()=>{const {f,d,heard}=setup();f.active();f.grab();assert(!d().magnet&&d().b.vy<0);f.light(2);f.side();assert(!d().kick&&d().b.vy<0);f.nudge();f.nudge();f.nudge();assert(heard.includes(T.watchBird)&&heard.includes(T.dangerT)&&d().tilt>0)})
test("locks, jackpot and ladder",()=>{const {d,f}=setup();f.active();f.light(0);f.light(1);assert.equal(d().multi.length,2);const score=d().score;f.light(0);assert(d().score-score>=2200);f.light(2);assert.equal(d().mult,2)})
test("spelling resets, then doubles",()=>{const {d,f}=setup();f.active();f.letter(0);f.letter(3);assert.equal(d().spell,0);for(let i=0;i<5;i++)f.letter(i);assert.equal(d().mult,2)})
test("wrong bumper costs one, right pays once at drain",()=>{const {d,c,f,tick,heard}=setup();f.active();f.light(1);f.claim();assert(c.wrong===1&&c.lives===2);f.tune();const w=d().call.target.es;f.light(0);f.claim();f.drain();tick(30);assert(d().paid===200&&heard.includes(w));tick(180);assert.equal(c.progress,1);assert.equal(c.lives,1)})
test("orbit match and final two-word count",()=>{const {d,c,f,tick,heard}=setup();f.active();f.orbits();assert(d().extra);f.last();tick(310);assert.equal(d().paid,400);assert(c.win&&heard.includes("mar")&&heard.includes("sol"))})

test("ten local routes and favorites", () => {
  const distinct = new Set();
  for (let level = 1; level <= 10; level++) {
    const {c, d, f, tick} = setup(level);
    const initial = d();
    distinct.add(JSON.stringify([initial.lanes, initial.bumpers, initial.guides]));
    assert.equal(new Set(initial.crownOrder).size, 3);
    f.active();
    f.light(0);
    f.claim();
    assert.equal(d().favorLamp, initial.crownOrder[0]);
    assert.equal(c.progress, 1);
    f.light(d().favorLamp);
    assert.equal(d().favorLamp, -1);
    assert(d().favorFlash > 0);
    assert.equal(c.progress, 1);
    tick(300);
    assert.equal(d().favorFlash, 0);
  }
  assert.equal(distinct.size, 10);
});
test("the Celestial Crown requires three live seals in order", () => {
  const {c, d, f, tick} = setup(10);
  f.active();
  f.unlock();
  tick(1);
  assert(d().guardianOpen && !c.over && d().crown === 0 && d().delay === 0);
  const order = d().crownOrder;
  f.light(order[1]);
  assert.equal(d().crown, 0);
  for (let i = 0; i < 3; i++) {
    f.light(order[i]);
    assert.equal(d().crown, i + 1);
    assert.equal(c.progress, c.goal);
  }
  tick(180);
  assert(c.win);
});
test("hundred mixed tables clear eight banks", () => {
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
            d().bank,
            d().hits,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
