// Seed isolated masonry states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": { cue: noop },
  "./masonry": {},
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
    `fixture:{serve,cap:k=>caps.push({x,y:py-28,k}),bounce:k=>{returns=3;ready=false;Object.assign(b,{x:x+k*width()*.45,y:py-r-13,vx:0,vy:630})},hit:p=>collide(p,{x:p.x,y:p.y+35,vx:0,vy:-640}),crab:()=>{ready=false;damage=4;Object.assign(b,{x:360,y:583,vx:100,vy:-600})},top:()=>{b.y=top-1;b.vy=-650},last:()=>{wall=2;damage=9;bricks.length=0;serve()},pick:ok=>{kit??=c.round(2);ky=py;x=cx(kit.options.indexOf(kit.target)^(ok?0:1));supply(0)},
      distantReturn:()=>{
        ready=false;
        x=target=104;
        kit=c.round(2);
        ky=730;
        Object.assign(b,{x:max-3,y:510,vx:0,vy:630});
      },
    },dbg:()=>({`,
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
const { masonry } = load("games/masonry");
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
  const s = masonry(c, radio),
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
test("center and wing contacts change aim",()=>{for(const k of [-1,0,1]){const {f,tick,d}=setup();f.bounce(k);tick(1);assert.equal(Math.sign(d().b.vx),k);assert(d().b.vy<0);if(k)assert(Math.abs(d().b.vx)>530)}})
test("silver takes two and gold holds",()=>{const {f,d}=setup();for(const hp of [2,Infinity]){const p=d().bricks.find(p=>p.hp===hp);for(let i=1;i<=2;i++){assert(f.hit(p));assert.equal(p.hp,hp-i)}}})
test("split, guns, stick and release",()=>{const {f,d,tick,s}=setup();f.serve();for(let k=0;k<3;k++){f.cap(k);tick(1)}assert(d().extras.length===2&&d().laser&&d().sticky);f.bounce(1);tick(1);assert(d().ready);s.act();assert(d().b.vx>0)})
test("speed warning leads the change",()=>{const {f,d,tick,heard}=setup();f.bounce(1);tick(1);assert(d().speedWarn>0&&heard.includes(T.fasterP)&&!d().tier);tick(62);assert.equal(d().tier,1)})
test("crab deflects, awards laser and warp advances",()=>{const {f,d,s,tick,c}=setup();f.crab();tick(1);assert(d().b.vx<0&&d().caps.some(p=>p.k===1));f.top();tick(1);assert(d().warp);s.dir("down");tick(78);assert.equal(d().wall,2);assert(c.extraCoins>=2)})
test("finish requires last supply, wrong costs one life",()=>{const {f,c,d,tick}=setup();f.last();tick(1);assert(!d().clear&&d().kit);f.pick(false);assert(c.lives===2&&c.wrong===1&&!c.progress);c.progress=c.goal-1;f.pick(true);tick(100);assert(c.win)})

test("the falling supply pauses early enough for a cross-court return", () => {
  const { s, c, f, tick, d } = setup(9);
  f.distantReturn();
  s.solve();
  tick(6);
  assert(d().x > 210, "move toward the return lane before picking up supplies");
  for (let i = 0; i < 5; i++) {
    s.solve();
    tick(8);
  }
  assert.equal(c.lives, 3);
  assert.equal(c.wrong, 0);
  assert.equal(c.progress, 0);
  assert(d().b.vy < 0);
});

test("hundred mixed rallies clear both walls", () => {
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
            d().wall,
            d().damage,
            c.lives,
          ]);
      }
  } finally {
    Math.random = orig;
  }
  console.log(failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
});
