const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

const modules = { "~/lib/voice": {}, "./field": {}, "./plagueAssault": {} };
function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const e = {};
  new Function("exports", "require", outputText)(e, (name) => modules[name]);
  return e;
}
modules["../spoken"] = load("src/quest/spoken.ts");
modules["./clinicPlans"] = load("src/quest/games/clinicPlans.ts");
modules["./wardBoard"] = load("src/quest/games/wardBoard.ts");
const { rencorWard } = load("src/quest/games/rencorWard.ts");

function make() {
  return rencorWard({ sfx() {}, fx: { burst() {}, confetti() {} } });
}
function wait(ward, decide, max = 2400) {
  for (let i = 0; i < max; i++) {
    const result = ward.step(1 / 60);
    if (decide(result, ward.debug())) return result;
  }
  assert.fail(JSON.stringify(ward.debug()));
}

let phases = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24])
  for (const cadence of [0.19, 0.37, 0.62])
    for (const gear of [
      undefined,
      { serum: 4, slow: 8, shield: true },
      { serum: 2, slow: 2, shield: false },
    ])
      for (const voice of [true, false]) {
        const ward = make();
        ward.carry(gear);
        for (let phase = 0; phase < 3; phase++) {
          ward.reset(phase, phase + 1, !!gear);
          let guide = 0, outcome;
          for (let f = 0; f < 5300 / speed; f++) {
            if (ward.takeCall()) ward.acknowledge(ward.version(), !voice);
            guide -= speed / 60;
            if (guide <= 0) {
              ward.guide();
              guide = cadence;
            }
            outcome = ward.step(speed / 60);
            assert.notEqual(outcome, "wrong", JSON.stringify(ward.debug()));
            if (outcome === "strike") break;
          }
          const end = ward.debug();
          assert.equal(outcome, "strike", JSON.stringify({ speed, cadence, gear, voice, phase, end }));
          assert.equal(end.completed, [2, 6, 9][phase]);
          if (phase === 2) assert(end.up && end.hp === 0);
          phases++;
        }
      }

const wrong = make();
wrong.reset(0, 1, false);
const beginning = wrong.debug();
wrong.dir("left");
wrong.dir("left");
wrong.act();
assert.equal(wait(wrong, (r) => r === "wrong"), "wrong");
const rejected = wrong.debug();
assert.equal(rejected.word, beginning.word);
assert.equal(rejected.rejection, 1);
assert.deepEqual(rejected.cells, beginning.cells);
assert.equal(rejected.completed, 0);

const splitDose = make();
splitDose.reset(1, 1, false);
const paired = splitDose.debug().colors;
splitDose.down({ x: 102, y: 782 });
assert.equal(splitDose.debug().colors.length, 1);
splitDose.down({ x: 102, y: 782 });
assert.deepEqual(splitDose.debug().colors, paired, "an uncommitted half can rejoin its partner");
splitDose.down({ x: 102, y: 782 });
splitDose.dir("left");
splitDose.act();
assert.equal(wait(splitDose, (r) => r === "wrong"), "wrong");
assert.deepEqual(splitDose.debug().colors, paired, "a wrong first half returns a rotatable pair");

for (let phase = 0; phase < 3; phase++) {
  for (const shield of [false, true]) {
    const ward = make();
    ward.reset(phase, 1, false);
    ward.carry({ serum: 2, slow: 0, shield });
    const event = wait(ward, (r, z) => {
      assert.equal(z.rejection, 0, "gravity alone must never submit the treatment");
      return r === "hurt" || (shield && !z.shield);
    });
    assert.equal(event, shield ? "none" : "hurt");
    assert(ward.debug().attacks > 0);
    assert.equal(ward.debug().completed, 0);
  }
}
console.log({ phases, rejectionRetainsDose: true, realHazardCases: 6, invertedCore: true });
