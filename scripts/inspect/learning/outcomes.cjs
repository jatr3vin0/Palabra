// No win or score comes from a solver here. Each player has its own controller.
const assert = require("node:assert/strict"), fs = require("node:fs");
const read = name => JSON.parse(fs.readFileSync(process.env.LEARNING_OUTPUT + name + ".json","utf8"));
for (const id of ["green","retake"]) {
  const retakes = read(id).filter(r=>r.attempt===2);
  assert.deepEqual(retakes.map(r=>r.band).sort(),["A2","B1","B2"]);
  assert(retakes.every(r=>!r.passed && r.total<32));
  console.log("ok",id);
}
const overlaps=read("overlap");
assert.equal(overlaps.length,6);
assert(overlaps.every(r=>r.report && r.total<32 && !r.passed));
console.log("ok overlap");
for (const [sample,n] of [["motor",42],["additional",15]]) {
  const rows = read(sample);
  assert.equal(rows.length,n);
  assert(rows.every(r=>r.knows && !r.errors && !r.untouched && !r.lostBox));
  for(const row of rows) {
    // These controllers make no flips between prompts. A completed
    // reservation must not drain the next ball in the free-play stretch.
    if(row.id==="flipper" && ["tap","cue"].includes(row.skill))
      assert.equal(row.hurts,0,JSON.stringify(row));
    if(row.skill==="slip" || (row.id==="flipper" && row.skill==="late")) assert(row.wrong>0);
    if(["fast","tap","cue"].includes(row.skill) || (row.id==="carrera" && row.skill==="late"))
      assert(row.win,JSON.stringify(row));
  }
  console.log("ok",sample);
}
