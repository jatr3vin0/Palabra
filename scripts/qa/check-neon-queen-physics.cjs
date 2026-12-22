// Exercise geometries and order boundaries independently of the stage driver.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(name, dependencies = {}, inject = source => source) {
  const path = "src/quest/games/" + name + ".ts";
  const source = inject(fs.readFileSync(path, "utf8"));
  const output = {};
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  new Function("exports", "require", outputText)(output, key => dependencies[key]);
  return output;
}
const { prismQueen } = load("prismQueen", {
  "../draw": { clamp: (x, lo, hi) => Math.max(lo, Math.min(x, hi)) },
  "./arenaWords": load("arenaWords"),
}, source => source.replace("    debug: () =>", `    fixture: {
      beamHit,
      fire: (point, version) => shootableCollision({ ...point, vx: 0, vy: 0, life: 0.7, hostile: false, order: version }),
      time: (t, beam) => { time = t; beamTime = beam; },
      pulseRange: () => { pilot.x = center.x; pilot.y = center.y + 124; charge = 1; },
    },
    debug: () =>`));

function setup(phase) {
  const inert = () => {};
  const c = { held: () => false, sfx: inert, over: false, setPrompt: inert, fx: { burst: inert } };
  const queen = prismQueen(c);
  for (const word of ["cama", "silla", "mesa", "ventana"])
    queen.remember({ es: word, en: word, id: word, emoji: "" });
  queen.reset(phase, 1 + phase, false);
  return queen;
}

{
  const q = setup(0);
  const {beamLane} = q.debug();
  q.fixture.time(0, .9);
  assert.equal(q.fixture.beamHit({ x: beamLane, y: 650 }), false);
  q.fixture.time(0, 1.2);
  assert.equal(q.fixture.beamHit({ x: beamLane, y: 650 }), true);
  assert.equal(q.fixture.beamHit({ x: beamLane - 112, y: 650 }), false);
  assert.equal(q.fixture.beamHit({ x: beamLane + 112, y: 650 }), false);
  console.log("PASS only the real warning lane becomes a hazardous beam");
}

{
  const q = setup(2);
  const {center} = q.debug();
  q.fixture.time(0, 1.25);
  assert.equal(q.fixture.beamHit({ x: center.x + 123, y: center.y }), true);
  assert.equal(q.fixture.beamHit({ x: center.x + 48, y: center.y }), false);
  assert.equal(q.fixture.beamHit({ x: center.x + 257, y: center.y }), false);
  console.log("PASS the actual spokes leave both a safe hub and a safe outer path");
}

{
  const q = setup(0), s = q.debug();
  q.fixture.time(2, 0);
  assert.equal(q.fixture.fire(s.wells[1 - s.correct], s.order), "wrong");
  assert.equal(q.debug().word, s.word);
  q.fixture.time(4, 0);
  assert.equal(q.fixture.fire(s.wells[s.correct], s.order), "none");
  assert.equal(q.debug().armed, false);
  assert.equal(q.fixture.fire(s.wells[s.correct], q.version()), "well");
  console.log("PASS a marked well rejects a stale shot after the same-word retry");
}

{
  const q = setup(2), s = q.debug();
  q.fixture.time(2, 0);
  assert.equal(q.fixture.fire(s.wells[s.correct], s.order), "well");
  q.fixture.pulseRange();
  q.pulse();
  assert.equal(q.debug().charge, 0);
  assert.equal(q.debug().armor, 3);
  assert.ok(q.debug().exposed > 4);
  for (let i = 0; i < 290; i++) q.step(1/60);
  assert.equal(q.debug().exposed, 0);
  assert.equal(q.debug().charge, 1);
  assert.equal(q.debug().armor, 3);
  console.log("PASS missing an exposure window restores a pulse and leaves the core intact");
}
