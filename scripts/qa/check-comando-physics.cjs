// In-memory fixtures exercise the real scene, independent from its canvas, storage and speech hardware.
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  ts = require("typescript");
const noop = () => {},
  mods = {
    "../draw": { clamp: (v, a, b) => Math.min(b, Math.max(a, v)) },
    "./review": {
      stageIndex: (c) => c.level - 1,
      mission: (d) => d,
      tier: (c) => Math.floor((c.level - 1) / 3),
      onSurge: noop,
    },
    "./interrupt": { onInterrupt: () => noop },
  };
function load(file) {
  const js = ts.transpileModule(
    fs
      .readFileSync("src/quest/" + file + ".ts", "utf8")
      .replace(
        "dbg: () => ({",
        "fixture:()=>({P,equip,strike,cooldown:s=>{cool=s},board,reward,damage,shoot,leap,grenade,bullets,goZone,startBoss,escape,deploy:z=>{distance=z;},approach:(k,x)=>{sentry=x;drone=k;windup=0;cover=0},rear:()=>{scenery=3;cache=1;prop=650;destroyProp()},place:x=>{lootX=x},grant:n=>{unlocked=15;chosen=n},protect:v=>{P.inv=v},raise:()=>{airRaid=2;bird=380},stealth:()=>{stealth=true}}),dbg:()=>({",
      ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const x = {};
  new Function("exports", "require", "window", js)(x, (k) => mods[k], {
    addEventListener: noop,
    removeEventListener: noop,
  });
  return x;
}
mods["../spoken"] = load("spoken");
mods["./evacuation"] = load("games/evacuation");
const { commandoRoutes } = (mods["./commandoRoutes"] = load("games/commandoRoutes"));
const { comando } = load("games/comando");
function start(level = 1) {
  const held = new Set(),
    heard = [],
    pending = [],
    words = ["sol", "mar", "río", "luna"].map((es, id) => ({ id, es }));
  const c = {
    level,
    W: 720,
    H: 1000,
    t: 0,
    extraCoins: 0,
    lives: 3,
    wrong: 0,
    goal: 7,
    progress: 0,
    speed: 1,
    held: (d) => held.has(d),
    say: (text, played, valid) => {
      heard.push(text);
      if (played && valid) pending.push({ text, valid });
    },
    sfx: noop,
    fx: new Proxy({}, { get: () => noop }),
    round: () => ({ mode: "w2p", target: words[0], options: words }),
    hurt() {
      this.lives--;
      if (!this.lives) this.over = true;
    },
    answer(ok) {
      if (ok) this.progress++;
      else {
        this.wrong++;
        this.hurt();
      }
    },
    finish(win) {
      this.win = win;
      this.over = true;
    },
  };
  const scene = comando.make(c),
    d = scene.dbg;
  function step(n = 1) {
    for (let i = 0; i < n && !c.over; i++) {
      c.t += 1 / 60;
      scene.update(1 / 60);
    }
  }
  return { step, c, d, scene, held, heard, pending, ...scene.fixture() };
}
function test(label, body) {
  body();
  console.log("PASS", label);
}
test("Armor degrades before health. Unarmored death loses ammo and keeps checkpoint", () => {
  const { damage, reward, protect, goZone, deploy, c, d, step, heard } =
    start();
  reward(true);
  for (let i = 0; i < 2; i++) {
    damage();
    protect(0);
  }
  assert.equal(c.lives, 3);
  assert.equal(d().armor, 0);
  assert.ok(heard.includes("Dañado") && heard.includes("Roto"));
  goZone(2);
  deploy(1610);
  damage();
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
  assert.equal(d().gun, 0);
  assert.equal(d().distance, d().checkpoint);
  step(50);
  assert.ok(d().fallen <= 0);
});
test("Tank plating, ejection and failure to bail out", () => {
  for (const bail of [false, true]) {
    const { c, d, board, damage, protect, leap, step, heard } = start();
    board(1);
    damage(true);
    assert.equal(d().hull, 4);
    for (let i = 0; i < 4; i++) {
      protect(0);
      damage();
    }
    assert.ok(
      d().eject > 0 && heard.includes("¡Peligro!") && heard.includes("¡Salta!"),
    );
    if (bail) leap();
    step(108);
    assert.equal(d().vehicle, 0);
    assert.equal(c.lives, bail ? 3 : 2);
    assert.equal(c.wrong, 0);
  }
});
test("Damaged helicopter can collect a floating repair", () => {
  const { board, damage, P, d, step, leap } = start();
  board(2);
  damage();
  P.x = 383;
  for (let j = 0; j < 151; j++) {
    if (P.y > 790) leap();
    step();
  }
  assert.ok(d().hull === 2 && d().repair === -1);
});
test("Submarine follows an arcing firing path, not a line", () => {
  const { board, d, step, shoot } = start();
  board(3);
  shoot({ x: 612, y: 834 });
  step(13);
  assert.ok(d().bullets[0][1] < 795);
  step(14);
  assert.ok(d().bullets[0][1] > 803);
});
test("A rocket charging when the legs break cannot fire into the lift or next phase", () => {
  for (let level = 1; level <= 10; level++) {
    const { startBoss, equip, shoot, strike, step, d, leap } = start(level);
    startBoss();
    equip(3);
    shoot({ x: 560, y: 815 });
    step(9);
    assert.ok(d().lock > 0);
    strike(100);
    assert.equal(d().boss, 2);
    step(50);
    assert.equal(d().lock, 0);
    leap();
    step(100);
    assert.equal(d().boss, 3);
    assert.equal(d().shots, 0);
    assert.equal(d().ammo, 6);
  }
});
test("A waiting rocket holds the reticle and spends a single round on release", () => {
  const { equip, shoot, step, d, cooldown } = start(3);
  equip(3);
  shoot({ x: 560, y: 815 });
  cooldown(1);
  step(48);
  assert.equal(d().shots, 0);
  assert.equal(d().lock, 0.34);
  assert.equal(d().ammo, 6);
  step(20);
  assert.equal(d().shots, 1);
  assert.equal(d().ammo, 5);
  assert.equal(d().lock, 0);
});
test("Switching weapons or boarding cancels the pending rocket", () => {
  for (const vehicle of [false, true]) {
    const { equip, shoot, step, d, board } = start(3);
    equip(3);
    shoot({ x: 560, y: 815 });
    step(5);
    if (vehicle) board(1);
    else equip(2);
    step(30);
    assert.equal(d().shots, 0);
    assert.equal(d().lock, 0);
  }
});
test("A fast tap stream cannot postpone a homing rocket", () => {
  const { equip, step, d, shoot } = start();
  equip(3);
  for (let j = 0; j < 7; j++) {
    shoot({ x: 411, y: 553 });
    step(4);
  }
  assert.equal(d().shots, 1);
  assert.equal(d().ammo, 5);
});
test("Empty magazine reverts to pistol for all four guns", () => {
  for (let k = 1; k <= 4; k++) {
    const { d, equip, shoot, step } = start();
    equip(k);
    const initial = d().ammo;
    for (let n = 0; n < initial; n++) {
      shoot({ x: 40, y: 592 });
      step(k === 3 ? 38 : 14);
    }
    assert.equal(d().shots, initial);
    assert.equal(d().ammo, 0);
    assert.equal(d().gun, 0);
  }
});
test("Shotgun recoil can lift the runner, breaking stealth", () => {
  const { equip, leap, step, d, stealth, shoot } = start();
  equip(2);
  leap();
  step(15);
  stealth();
  shoot({ x: 315, y: 947 });
  assert.ok(d().air && d().recoil < 0 && d().vy < -750 && !d().quiet);
});
test("Melee clears a guard and preserves the stealth chain. A courier escapes if ignored", () => {
  const { approach, d, step, stealth } = start();
  approach(0, 208);
  stealth();
  step();
  assert.ok(d().slash > 0 && d().quiet && d().kills === 1);
  approach(5, 596);
  step(30);
  assert.ok(d().sentry > 600);
  step(120);
  assert.ok(!d().key);
  approach(5, 184);
  step();
  assert.ok(d().key);
});
test("Rescue chain unlocks roles, all four grenades and a vehicle", () => {
  const { reward, place, d } = start();
  for (let i = 1; i <= 3; i++) {
    place(500);
    reward(true);
    assert.equal(d().ally, i);
  }
  assert.ok(d().rescueDrop && d().vehicle === 2 && d().unlocked === 15);
});
test("Normal grenade arcs, adhesive sticks, smoke protects and decoy diverts", () => {
  for (let k = 0; k < 4; k++) {
    const { grant, grenade, d, c, step, damage, approach } = start();
    grant(k);
    approach(0, 595);
    grenade();
    step(20);
    assert.ok(d().bomb === k);
    step(56);
    assert.ok(d().bomb === -1);
    if (k < 2) assert.ok(d().kills > 0);
    if (k === 2) {
      damage();
      assert.equal(c.lives, 3);
      assert.ok(d().smoke > 0);
    }
    if (k === 3) {
      step(60);
      assert.ok(d().bait > 0 && d().bolt > d().sentry);
    }
  }
});
test("Walker hides behind cover while another soldier lobs. Spotter telegraphs mortar", () => {
  const { step, d, approach } = start();
  approach(0, 591);
  step(110);
  assert.ok(d().shield === 2 && d().bolt > 0);
  approach(4, 578);
  step();
  assert.ok(d().mortar > 1);
});
test("Wall hang enables independent shooting, jumping reaches high platform", () => {
  const { P, goZone, deploy, step, shoot, leap, d } = start();
  goZone(3);
  deploy(2190);
  P.x = 251;
  P.y = 704;
  step();
  assert.ok(d().hang);
  shoot({ x: 80, y: 481 });
  assert.ok(d().bullets[0][2] < 0);
  leap();
  step(55);
  assert.ok(!d().hang && d().climb === 2 && P.y === 640);
});
test("Stepping off the raft costs a life, not a word", () => {
  const { P, goZone, deploy, step, c } = start();
  goZone(2);
  deploy(1520);
  P.x = 63;
  step(26);
  assert.equal(c.lives, 2);
  assert.equal(c.wrong, 0);
});
test("All ten unassisted exits lose on inactivity. No passive victory or vocabulary penalty", () => {
  for (let l = 1; l <= 10; l++) {
    const { escape, c } = start(l);
    escape.start();
    for (let k = 0; k < 600 && !c.over; k++)
      assert.equal(escape.update(1 / 60, 0, false), false);
    assert.equal(c.lives, 0);
    assert.equal(c.wrong, 0);
    assert.equal(escape.stats().step, 0);
  }
});
test("Armor on a wrong shot cannot absorb the Spanish debit or award a point", () => {
  const { c, d, reward, step, shoot } = start();
  reward(true);
  step(125);
  const target = d().robots.find((r) => r.word === "mar");
  shoot({ x: target.x, y: target.y - 118 });
  step(46);
  assert.equal(c.wrong, 1);
  assert.equal(c.progress, 0);
  assert.equal(c.lives, 2);
  assert.equal(d().target, "sol");
});
test("An active mortar follows a decoy. A guide disarms one before the drop", () => {
  const { approach, d, step, grant, grenade, reward, place } = start();
  grant(3);
  grenade();
  step(48);
  approach(4, 546);
  step();
  assert.ok(d().mortar > 0);
  place(440);
  reward(true);
  assert.ok(d().mortar <= 0);
});
test("A high rescue drops food, unlocks the gunner and provides a crate on the second stop", () => {
  const { place, reward, d, step, approach } = start();
  for (let i = 1; i <= 3; i++) {
    place(440);
    reward(true);
    assert.ok(d().ration > 0);
    if (i === 2) {
      step(70);
      assert.ok(d().rackX > 0);
      step(34);
      assert.equal(d().gun, 3);
    }
  }
  approach(1, 430);
  step();
  assert.equal(d().kills, 1);
});
test("A missed eruption and a shot into a closed core cannot award the fight", () => {
  const { startBoss, c, d, step, scene } = start();
  startBoss();
  for (let i = 0; i < 5 && !c.over; i++) step(60);
  assert.ok(c.lives < 3 && c.wrong === 0 && !c.win && !d().fin);
  for (let i = 0; i < 490 && !c.over && d().boss !== 4; i++) {
    if (d().boss === 2) scene.dir("up");
    else if (i % 11 === 0) {
      scene.down({ x: d().weakX, y: d().weakY });
      scene.up();
    }
    if (d().warning < 0.4) scene.dir(d().attack === 2 ? "down" : "up");
    step();
  }
  assert.equal(d().boss, 4);
  while (d().warning > 0.79 && !c.over) step();
  const core = d().modules[2];
  scene.down({ x: d().weakX, y: d().weakY });
  scene.up();
  step(23);
  assert.equal(d().modules[2], core);
  assert.ok(!d().fin);
});

test("Rescued travelers warn from the true patrol, air and rear bearings on all ten levels", () => {
  for (let level = 1; level <= 10; level++) {
    const patrol = start(level);
    patrol.approach(0, 890);
    patrol.step();
    assert.equal(patrol.d().scout, "");
    patrol.reward(true);
    patrol.step();
    let a = patrol.d();
    assert.equal(a.scout, "patrol");
    assert(a.scoutX > 720 && a.scoutX === a.sentry && a.scoutX > a.escortX);
    assert.equal(a.scoutCall, "¡A la derecha!");
    patrol.step(23);
    assert(patrol.d().scoutX < a.scoutX);
    assert.equal(
      patrol.pending.filter((x) => x.text === "¡A la derecha!").length,
      1,
    );
    assert(patrol.pending[0].valid());
    patrol.startBoss();
    assert(!patrol.pending[0].valid());

    const courier = start(level);
    courier.reward(true);
    courier.approach(5, 866);
    courier.step(24);
    assert.equal(courier.d().scout, "");
    assert.equal(courier.pending.length, 0);

    const overhead = start(level);
    overhead.reward(true);
    overhead.approach(3, 607);
    overhead.step();
    a = overhead.d();
    assert.equal(a.scout, "air");
    assert(a.scoutY < 0 && a.scoutY === a.birdY && a.scoutX === a.bird);
    assert.equal(a.scoutCall, "¡Arriba!");
    overhead.step(37);
    assert(overhead.d().scoutY > 100);
    assert.equal(
      overhead.pending.filter((x) => x.text === "¡Arriba!").length,
      1,
    );

    const rear = start(level);
    rear.reward(true);
    rear.rear();
    rear.approach(0, 875);
    rear.step();
    a = rear.d();
    assert.equal(a.scout, "rear");
    assert(a.scoutX < 0 && a.scoutX === a.ambushX && a.scoutX < a.escortX);
    assert.equal(a.scoutCall, "¡A la izquierda!");
    rear.step(75);
    assert(rear.d().scoutX > 0);
    rear.equip(0);
    rear.shoot({ x: rear.d().ambushX, y: 774 });
    rear.step(12);
    assert(!rear.d().ambush);
    assert.notEqual(rear.d().scout, "rear");
    assert(!rear.pending.find((x) => x.text === "¡A la izquierda!").valid());

    for (const run of [patrol, courier, overhead, rear]) {
      assert.equal(run.c.wrong, 0);
      assert.equal(run.c.progress, 0);
    }

    for (const ally of [2, 3]) {
      const traveler = start(level);
      for (let rescued = 0; rescued < ally; rescued++) {
        traveler.place(505);
        traveler.reward(true);
      }
      traveler.approach(0, 880);
      traveler.step();
      assert.equal(traveler.d().ally, ally);
      assert.equal(traveler.d().scout, "patrol");
      assert(traveler.pending.some((x) => x.text === "¡A la derecha!"));
    }
  }
});

test("A train cache reveals a lower attacker the scout calls and a downshot can intercept", () => {
  for (let level = 1; level <= 10; level++) {
    const openGrate = (run, rescue) => {
      if (rescue) run.reward(true);
      run.goZone(4);
      run.deploy(commandoRoutes[level - 1].checkpoints[4] + 18);
      run.P.x = 230;
      run.approach(0, 2000);
      run.rear();
      run.step();
    };
    const play = start(level);
    openGrate(play, true);
    const original = play.d();
    assert.equal(original.scout, "below");
    assert.equal(original.scoutCall, "¡Abajo!");
    assert(original.scoutY > 1000 && original.scoutY === original.ambushY);
    const call = play.pending.find(({ text }) => text === "¡Abajo!");
    assert(call?.valid());
    play.step(41);
    const clear = play.d();
    assert(clear.scoutY < 960 && clear.scoutX === clear.ambushX);
    const hits = clear.hit;
    play.equip(0);
    play.approach(0, clear.scoutX);
    play.scene.down({ x: clear.scoutX, y: clear.scoutY });
    play.scene.up();
    assert.equal(play.bullets.find((bullet) => bullet.ttl > 0)?.target, 5);
    play.approach(0, 2000);
    play.step(18);
    assert.equal(play.d().ambush <= 0, true);
    assert.equal(play.d().hit, hits + 1);
    assert(!call.valid());
    assert.equal(play.c.wrong, 0);
    assert.equal(play.c.progress, 0);

    const missed = start(level);
    openGrate(missed, false);
    assert.notEqual(missed.d().scout, "below");
    assert(!missed.pending.some(({ text }) => text === "¡Abajo!"));
    missed.step(185);
    assert.equal(missed.c.lives, 2);
    assert.equal(missed.c.wrong, 0);
  }
});

test("Ten patrol maps preserve ordered checkpoints and different playable cover patterns", () => {
  assert.equal(new Set(commandoRoutes.map(route => route.name)).size, 10);
  assert.equal(new Set(commandoRoutes.map(route => route.rail.join("/"))).size, 10);
  assert.equal(new Set(commandoRoutes.map(route => route.cache[1])).size, 10);
  for (let i = 0; i < 10; i++) {
    const run = start(i + 1);
    const layout = commandoRoutes[i];
    assert(layout.fall[2] < 389);
    assert(layout.tower < 389);
    assert(layout.ferry[0] + layout.ferry[1] - layout.ferry[2] < 389);
    for (let z = 1; z < layout.checkpoints.length; z++) {
      assert(layout.checkpoints[z] > layout.checkpoints[z - 1] + 500);
      run.goZone(z);
      assert.equal(run.d().checkpoint, layout.checkpoints[z]);
    }
    run.goZone(4);
    for (let car = 0; car < 2; car++) {
      run.deploy(layout.checkpoints[4] + car * layout.rail[0] + 20);
      run.step();
      assert.equal(run.d().tunnel, layout.rail[2][car] === "1");
    }
  }
});
