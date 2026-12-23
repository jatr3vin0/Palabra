import assert from 'node:assert/strict';
import {makeTrail} from '../dist/trail.js';
import {makeFogFair,shadowGaps,fairGaps,stallX,makeSaltMeadow,saltGaps,meadowGaps,saltGusts,meadowFloods} from '../dist/fog-fair.js';

const idle={steer:0,brake:false,jump:false,dive:false};
for(const stretch of [20,23]){
  for(let seed=0;seed<25;seed++){
    const run=makeTrail(()=>{},makeFogFair(stretch,seed));
    const gaps=stretch===20?shadowGaps:fairGaps;
    for(let i=0;i<120*230 && !run.state.done;i++){
      const s=run.state;
      const gap=gaps.some(z=>s.z>z-1.45&&s.z<z-.64);
      const throwNear=run.things.some(item=>item.kind==='arrow'&&item.z>s.z+1.15&&item.z<s.z+2.05);
      run.step({...idle,jump:s.grounded&&(gap||throwNear)});
    }
    assert.ok(run.state.won,JSON.stringify({stretch,seed,state:run.state}));
    assert.ok(run.state.time>=174);
  }
}
const fair=makeTrail(()=>{},makeFogFair(23,0));
const balloon=fair.things.find(item=>item.kind==='balloon');
Object.assign(fair.state,{x:balloon.x,z:balloon.z,y:.75,vy:-4,grounded:false});
fair.step(idle);
assert.equal(fair.state.vy,9.5);
assert.equal(balloon.removed,false);
const stall=fair.things.find(item=>item.kind==='stall');
assert.notEqual(stallX(stall,0),stallX(stall,2));
console.log('Both themed trail courses passed 25 seeded runs, with reusable balloon bounce and moving stalls.');

for(const stretch of [27,29]){
  for(let seed=0;seed<25;seed++){
    const run=makeTrail(()=>{},makeSaltMeadow(stretch,seed));
    const gaps=stretch===27?saltGaps:meadowGaps;
    for(let i=0;i<120*242 && !run.state.done;i++){
      const s=run.state;
      const gap=gaps.some(z=>s.z>z-1.45&&s.z<z-.64);
      const roller=run.things.some(item=>item.kind==='roller'&&item.z>s.z+1.4&&item.z<s.z+2.45);
      run.step({...idle,steer:Math.max(-1,Math.min(1,-s.x*1.8)),jump:s.grounded&&(gap||roller)});
    }
    assert.ok(run.state.won,JSON.stringify({stretch,seed,state:run.state}));
    assert.ok(run.state.time>=180);
  }
}
const salt=makeSaltMeadow(27,38067);
assert.ok(Array.from({length:12},(_,i)=>salt.surface(0,saltGusts[0],i*.5)).some(value=>value!==0));
assert.equal(salt.surface(2,saltGusts[0],4),0);
const meadow=makeSaltMeadow(29,38067);
assert.equal(meadow.surface(0,meadowFloods[0],4),0);
assert.notEqual(meadow.surface(2,meadowFloods[0],4),meadow.surface(2,meadowFloods[0],7));
console.log('Salt and meadow each cleared 25 seeds. Salt shelters stop drift and flood levels change how far outboard lanes slow the runner.');
