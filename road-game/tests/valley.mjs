import assert from 'node:assert/strict';
import {makeTrail,STEP} from '../dist/trail.js';
import {lionCrossings,lionPose,makeValley,valleyCrossings} from '../dist/valley.js';
const idle={steer:0,brake:false,jump:false,dive:false};
const silent=()=>{};
const lionGaps=[207,456,708,895,1307];
for(let seed=0;seed<25;seed++){
  const causeway=makeTrail(silent,makeValley(seed,true));
  for(let i=0;i<120*185 && !causeway.state.done;i++){
    const s=causeway.state;
    const jumping=lionGaps.some(z=>s.z>=z-1.1 && s.z<z-.68);
    causeway.step({...idle,jump:s.grounded&&jumping});
  }
  assert.ok(causeway.state.won && causeway.state.deaths===0,JSON.stringify(causeway.state));
}
const testLion=makeValley(0,true).things.find(thing=>thing.kind==='lion' && lionCrossings.includes(thing.z));
assert.ok(lionCrossings.includes(testLion.z));
const warning=(4.4-testLion.offset%4.4+.8)%4.4;
assert.equal(lionPose(testLion,warning).reach,false);
assert.equal(lionPose(testLion,warning+1).reach,true);
for(let seed=0;seed<25;seed++){
  const events=[];
  const run=makeTrail(event=>events.push(event),makeValley(seed,false));
  for(let i=0;i<120*215 && !run.state.done;i++){
    const s=run.state,b=run.boss();
    if(b && b.phase!=='complete'){
      const destination=(b.lane-1)*2.05;
      const steer=Math.abs(destination-s.x)>.11?Math.max(-1,Math.min(1,(destination-s.x)*1.5)):0;
      run.step({...idle,steer,brake:b.phase==='attack'||b.phase==='warning',
        jump:s.grounded&&b.phase==='opening'&&Math.abs(destination-s.x)<.69});
    }else{
      const close=valleyCrossings.some(z=>s.z>z-1.45&&s.z<z-.64);
      const roller=run.things.some(thing=>thing.kind==='roller'&&thing.z>s.z+1.65&&thing.z<s.z+2.65);
      const arrow=run.things.some(thing=>thing.kind==='arrow'&&thing.z>s.z+1.5&&thing.z<s.z+2.52);
      const steer=Math.abs(s.x)>.11? -s.x*1.25:0;
      run.step({...idle,steer,jump:s.grounded&&(close||roller||arrow)});
    }
  }
  assert.ok(run.state.won,JSON.stringify({seed,state:run.state,boss:run.boss(),events:events.slice(-15)}));
  assert.ok(events.includes('boss-clear'));
  assert.ok(run.state.time>=160);
}
console.log('25 Lion and 25 Apolión routes cleared. The boss must be guarded or dodged and countered three times.');
