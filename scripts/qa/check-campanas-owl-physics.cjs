// Independent fixed-step coverage for bell ownership, ground trajectories and late recovery.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const noop = () => {};

function load(name, dependencies = {}, inject = source => source) {
  const source = inject(fs.readFileSync("src/quest/games/" + name + ".ts", "utf8"));
  const output = {};
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("exports", "require", compiled)(output, key => dependencies[key]);
  return output;
}
const { owlBelfry } = load("owlBelfry", {
  "../draw": { clamp: (x, low, high) => Math.max(low, Math.min(x, high)) },
  "./arenaWords": load("arenaWords"),
}, source => source.replace("    debug: () =>", `    fixture: {
      drop: (matched, catcher) => {
        bellLive = true; cloud = false; ringing = false; color = matched ? answer : 1 - answer;
        vy = 52; vx = 0; time = Math.max(2, time + 1.6); colorTime = 0; nextVolley = 50;
        bell.x = pilots[catcher].x; bell.y = pilots[catcher].y - 12;
      },
      rest: () => { nextVolley = 900; for (const threat of balls) threat.live = false; },
      point: (x,y) => { pilots[0].x = x; pilots[0].y = y; aim(0,x,y); },
      expire: () => { stun = .024; },
      floorMiss: () => { charge = 1; cooldown = 0; pilots[0].x = 360; pilots[0].y = 759; },
    },
    debug: () =>`));

function setup(phase, duo = false) {
  const c = { over: false, held: () => false, setPrompt: noop, sfx: noop, ptr: {}, fx: { burst: noop } };
  const owl = owlBelfry(c);
  for (const es of ["casa", "silla", "libro", "pan"])
    owl.remember({ id: es, es, en: es, emoji: "" });
  owl.reset(phase, 1 + phase, false, duo);
  return owl;
}

{
  const owl = setup(0);
  const target = owl.word();
  owl.fixture.drop(false, 0);
  assert.equal(owl.step(1 / 60), "wrong");
  assert.equal(owl.word(), target);
  assert.ok(!owl.debug().caught && owl.debug().threats.length === 3);
  owl.fixture.drop(true, 0);
  assert.equal(owl.step(1 / 60), "catch");
  assert.equal(owl.debug().caught, 1);
  console.log("PASS a falling mismatched bell retries the same order without awarding armor");
}

{
  const owl = setup(0, true), receiver = owl.owner();
  owl.fixture.drop(true, 1 - receiver);
  assert.equal(owl.step(1 / 60), "wrong");
  assert.equal(owl.owner(), receiver);
  assert.equal(owl.debug().caught, 0);
  console.log("PASS a matching picture still requires its named receiver");
}

{
  const owl = setup(1);
  owl.fixture.drop(true, 0);
  assert.equal(owl.step(1 / 60), "catch");
  owl.fixture.rest();
  const point = owl.debug().baffles[0];
  owl.fixture.point(point.x, point.y + 232);
  owl.bomb();
  assert.equal(owl.debug().charge, 1);
  assert.equal(owl.debug().floor[0], 1);
  let impact = "none";
  for (let f = 0; f < 32 && impact !== "break"; f++) impact = owl.step(1 / 60);
  assert.equal(impact, "break");
  assert.deepEqual(owl.debug().floor, [0, 1]);
  owl.fixture.floorMiss();
  owl.bomb();
  for (let f = 0; f < 135; f++) owl.step(1 / 60);
  assert.equal(owl.debug().charge, 0);
  assert.equal(owl.debug().floor[1], 1);
  assert.ok(owl.debug().cloud || owl.debug().bellLive);
  console.log("PASS a floor bomb takes time, hits its own baffle and can be rearmed after a miss");
}

{
  const owl = setup(2);
  owl.fixture.drop(true, 0);
  assert.equal(owl.step(1 / 60), "stun");
  assert.deepEqual(owl.debug().wing, [2, 2]);
  assert.ok(owl.debug().stun > 4);
  owl.fixture.expire();
  for (let f = 0; f < 40; f++) owl.step(1 / 60);
  assert.ok(owl.debug().cloud || owl.debug().bellLive);
  assert.ok(!owl.debug().ringing);
  console.log("PASS the Owl must lose both wings and a missed stun window is recoverable");
}
