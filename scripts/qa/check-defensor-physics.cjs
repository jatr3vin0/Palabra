// Seed isolated valley states in the production scene. No live player or save data.
const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const noop = () => {};
const mods = {
  "./interrupt": { onInterrupt: () => noop },
  "./surge": { onSurge: (c, f) => (c.power = f) },
  "./coach": {},
  "./squadron": {},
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
    `fixture:{deploy,land,people,raiders,rays,diff,wrap,attack,pulse,warp,intercept,fly,route,
  protect:()=>{spawn=300;inv=300;fire=300},
  aim:(a,b)=>{x=a;y=b;vx=vy=aimX=aimY=0},
  dock:i=>{x=hubs[i];y=land(x)-45;vx=vy=aimX=aimY=landing=0},
  call:()=>{dispatch=last=c.round(2)},
  setWave:n=>wave=n,
  finalRescue:()=>{
    wave=waves;sent=waveSize();saved=needed-1;c.progress=c.goal-1;
    for(const p of people)p.status="safe";
    const p=people[people.length-1];
    p.status="ground";
    const a={x:wrap(x-116),y:535,phase:0,cool:1,hunter:true,hp:3,
      dead:false,mode:"scout",passenger:p};
    raiders.push(a);
    return {p,a};
  },
  forget:()=>dispatch=undefined,
  getOrder:()=>dispatch??last,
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
mods["./valleyRoutes"] = load("games/valleyRoutes");
mods["./valleyScenery"] = load("games/valleyScenery");
const { patrol } = load("games/valley");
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
    say: (w, played) => {
      heard.push(w);
      played?.();
    },
    sfx: noop,
    setPrompt: noop,
    round() {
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
  const s = patrol(c, radio),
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
test("a wrong shelter costs one heart, holds the same order and cannot count a rescue", () => {
  const { c, f, d, tick } = setup();
  f.protect();
  const p = f.people[0];
  f.aim(p.x, p.y);
  tick(1);
  const a = d();
  assert(a.word);
  f.dock(1 - a.target);
  tick(135);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  assert.equal(c.extraCoins, 0);
  assert.equal(d().word, a.word);
  assert.equal(p.status, "aboard");
  assert.equal(d().saved, 0);
  f.dock(a.target);
  tick(1);
  assert.equal(c.progress, 1);
  assert.equal(d().saved, 1);
  assert.equal(p.status, "safe");
});
test("an optional wrong shelter after quota costs one heart, holds the same order and cannot count a rescue", () => {
  const { c, f, d, tick } = setup();
  c.progress = c.goal;
  f.protect();
  const p = f.people[0];
  f.aim(p.x, p.y);
  tick(1);
  const a = d();
  assert(a.word);
  f.dock(1 - a.target);
  tick(135);
  assert.equal(c.wrong, 1);
  assert.equal(c.lives, 2);
  assert.equal(c.extraCoins, 0);
  assert.equal(d().word, a.word);
  assert.equal(p.status, "aboard");
  assert.equal(d().saved, 0);
  f.dock(a.target);
  tick(1);
  assert.equal(c.progress, c.goal);
  assert.equal(d().saved, 1);
  assert.equal(p.status, "safe");
});
test("rescue announces Pulso, then flying through the charge arms one use", () => {
  const { c, f, d, tick, heard } = setup();
  f.protect();
  const p = f.people[0];
  f.aim(p.x, p.y);
  tick(1);
  f.dock(d().target);
  tick(1);
  assert(heard.includes(T.valleyPulse));
  const q = d().charges[0];
  assert(q);
  f.aim(q.x, q.y);
  tick(55);
  assert.equal(d().burst, 0);
  f.pulse();
  assert.equal(d().drained, 0);
  tick(65);
  assert.equal(d().burst, 1);
  assert.equal(d().charges.length, 0);
  f.deploy();
  const a = f.raiders[0];
  a.x = d().x + 250;
  f.pulse();
  assert(a.dead);
  assert.equal(d().burst, 0);
  assert.equal(d().drained, 1);
  c.power();
  assert.equal(d().burst, 0);
});
test("a lost rider keeps the original word, resists rams and takes four shots", () => {
  const { c, f, d, tick } = setup();
  f.protect();
  f.call();
  const first = d().word;
  f.deploy();
  const a = f.raiders[0];
  a.y = a.passenger.y - 54;
  f.attack(a, 0.016);
  assert.equal(a.mode, "lifting");
  f.call();
  assert.notEqual(d().word, first);
  a.y = 308;
  f.attack(a, 0.016);
  assert.equal(a.mode, "rogue");
  assert.equal(a.tag.es, first);
  assert.equal(a.hp, 4);
  f.aim(a.x, a.y + 24);
  f.attack(a, 0.016);
  assert(!a.dead);
  f.aim(a.x + 500, 539);
  for (let i = 1; i <= 4; i++) {
    f.rays.push({ x: a.x, y: a.y, dx: 0, dy: 0, life: 1, enemy: false });
    tick(1);
    assert.equal(a.hp, 4 - i);
  }
  assert(a.dead);
  assert.equal(c.wrong, 0);
});
test("an interception leads to an airborne catch", () => {
  const { f, d, tick } = setup();
  f.protect();
  f.deploy();
  const a = f.raiders[0];
  a.y = a.passenger.y - 54;
  f.attack(a, 0.016);
  a.y = 390;
  f.attack(a, 0.016);
  f.intercept(a);
  const p = a.passenger;
  assert.equal(p.status, "fall");
  f.aim(p.x, p.y + 30);
  tick(1);
  assert.equal(d().catches, 1);
  assert.equal(p.status, "aboard");
});
test("a low run stops against the ridge until the player climbs", () => {
  for (let i = 1; i <= 10; i++) {
    const { f, d, tick, c } = setup(i);
    f.protect();
    const x = d().base + mods["./valleyRoutes"].valleyRoutes[i - 1].summit[0] -
      mods["./valleyRoutes"].valleyRoutes[i - 1].summit[1] + 30;
    f.aim(x, f.land(x) - 25);
    f.fly(1, 1);
    tick(75);
    assert(d().bump > 0);
    const stopped = d().x;
    tick(10);
    assert.equal(d().x, stopped);
    f.fly(0, -1);
    tick(90);
    f.fly(1, 0);
    tick(70);
    assert(d().x > stopped + 250);
    assert.equal(c.wrong, 0);
  }
});
test("hundred mixed flights finish on rescues and words", () => {
  let failed = 0;
  for (let l = 1; l <= 10; l++)
    for (let i = 0; i < 10; i++) {
      const { c, s, f, tick, d } = setup(l);
      c.speed = [0.8, 0.65, 1][i % 3] * (1 + 0.06 * (l - 1));
      const orig = c.round.bind(c);
      let n = i;
      c.round = () => {
        const r = orig();
        if (n & 1) r.options.reverse();
        n = (n * 31 + 13) % 29;
        return r;
      };
      for (let k = 0; k < 1470 && !c.over; k++) {
        s.solve();
        tick(8);
      }
      const a = d();
      if (!c.win || c.progress !== c.goal || c.wrong) {
        if (++failed < 12)
          console.log(
            l,
            i,
            c.progress,
            c.wrong,
            c.lives,
            Math.round(a.x),
            Math.round(a.y),
            a.wave,
            a.saved,
            a.lost,
            a.people.map((p) => p.status.slice(0, 2)).join(" "),
            a.raiders.map((r) => r.mode).join(" "),
          );
      }
    }
  console.log({ failed });
  assert.equal(failed, 0);
});
test("Pulso waits for audio completion with a bounded silent fallback", () => {
  for (const silent of [false, true]) {
    const { c, f, d, tick } = setup();
    let end;
    c.say = (word, ack) => {
      if (word === T.valleyPulse) end = ack;
    };
    f.protect();
    const p = f.people[0];
    f.aim(p.x, p.y);
    tick(1);
    f.dock(d().target);
    tick(1);
    const q = d().charges[0];
    f.aim(q.x, q.y);
    tick(133);
    assert.equal(d().burst, 0);
    if (!silent) end();
    tick(silent ? 180 : 1);
    assert.equal(d().burst, 1);
  }
});
test("mutant releases one parachute and keeps its word until a safe landing", () => {
  for (const catchIt of [true, false]) {
    const { c, f, d, tick } = setup();
    f.protect();
    f.call();
    const first = d().word;
    f.deploy();
    const a = f.raiders[0],
      p = a.passenger;
    f.aim(a.x + 500, 500);
    a.y = p.y - 54;
    f.attack(a, 0.016);
    f.forget();
    a.y = 308;
    f.attack(a, 0.016);
    f.intercept(a);
    assert(p.chute);
    assert.equal(d().released, 1);
    if (catchIt) {
      f.aim(p.x, p.y + 30);
      tick(1);
      assert.equal(d().recovered, 1);
      assert.equal(d().word, first);
      assert.equal(c.progress, 0);
      assert.equal(c.extraCoins, 2);
      f.dock(d().target);
      tick(1);
      assert.equal(c.progress, 1);
    } else {
      tick(600);
      assert.equal(p.status, "lost");
      assert.equal(c.progress, 0);
    }
    assert.equal(c.wrong, 0);
  }
});
test("matching pod pays once, decoy releases five, neither grades a word", () => {
  for (const good of [false, true]) {
    const { c, f, d } = setup();
    f.call();
    for (let i = 0; i < 3; i++) f.deploy();
    const pod = f.raiders[2];
    assert(pod.pod);
    pod.tag = { ...f.getOrder().options[good ? 0 : 1] };
    f.intercept(pod);
    f.intercept(pod);
    assert.equal(c.extraCoins, +good);
    assert.equal(f.raiders.filter((a) => a.swarm).length, good ? 0 : 5);
    assert.equal(c.progress + c.wrong, 0);
  }
});

test("a warning locks the hunter to a pass before it brakes for a counterattack", () => {
  const { f, c, d } = setup(5);
  const { a } = f.finalRescue();
  const origin = d().base;
  a.x = origin - 495;
  a.y = 480;
  f.aim(origin, 465);
  f.attack(a, 1.07);
  assert.equal(a.dive, 1);
  assert(!a.dead);
  f.attack(a, 0.15);
  const lockedX = a.x, lockedY = a.y;
  f.aim(origin - 330, 680);
  f.attack(a, 0.69);
  assert.equal(a.x, lockedX);
  assert.equal(a.y, lockedY);
  f.attack(a, 0.32);
  assert(a.x > lockedX + 120 && a.y === lockedY);
  const moved = a.x;
  a.phase = 2.82;
  f.attack(a, .2);
  assert.equal(a.x - moved, 11);
  assert.equal(c.progress, 5);
  assert.equal(c.wrong, 0);
});

test("the last grounded traveler is picked up and docked through hunter pressure", () => {
  for (const speed of [.65, .8, 1, 1.25]) {
    const { s, c, f, tick, d } = setup(5);
    c.speed = speed;
    const { p } = f.finalRescue();
    for (let i = 0; i < 280 && !c.over && c.progress < c.goal; i++) {
      s.solve();
      tick(8);
    }
    assert.equal(p.status, "safe");
    assert.equal(c.progress, 6);
    assert.equal(c.wrong, 0);
    assert(d().saved >= d().needed);
    assert(c.lives > 0);
  }
});

test("correct deliveries unlock ten different relief prizes without changing vocabulary credit", () => {
  const prizes = new Set();
  for (let level = 1; level <= 10; level++) {
    const { c, f, d, tick } = setup(level);
    f.protect();
    const p = f.people[0];
    f.aim(p.x, p.y);
    tick(1);
    const dest = d().target;
    f.dock(1 - dest);
    tick(1);
    assert(d().markerTime <= 0 && c.wrong === 1);
    f.dock(dest);
    tick(1);
    const a = d();
    assert(a.markerTime > 0);
    prizes.add(a.award);
    const score = a.score;
    f.aim(a.markerX, a.markerY);
    tick(1);
    assert.equal(d().score, score + 950);
    assert(d().relieved);
    tick(3);
    assert.equal(d().score, score + 950);
    assert.equal(c.progress, 1);
    assert.equal(c.wrong, 1);
  }
  assert.equal(prizes.size, 10);
});
