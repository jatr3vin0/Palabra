import assert from 'node:assert/strict';
import { makeTrail } from '../dist/trail.js';
import { makeWallRun, wallGaps, wallOpenings, rollerX } from '../dist/wall-run.js';
const idle={steer:0,brake:false,jump:false,dive:false};
const blocked=makeTrail(()=>{},makeWallRun(0));
Object.assign(blocked.state,{z:110,x:-2.5,vz:9});
for(let i=0;i<90;i++)blocked.step(idle);
assert.ok(blocked.state.z<112 && blocked.state.lives===3);
for(let i=0;i<100;i++)blocked.step({...idle,steer:blocked.state.x<-.06?1:0});
assert.ok(blocked.state.z>112);
for(let seed=0;seed<25;seed++){
  const trail=makeTrail(()=>{},makeWallRun(seed));
  for(let i=0;i<120*175&&!trail.state.done;i++){
    const s=trail.state;
    const gate=wallOpenings.find(item=>item.z>=s.z-.2&&item.z<s.z+28);
    const gap=wallGaps.find(z=>z>s.z&&z<s.z+19);
    const target=gate?.x ?? 0;
    const residual=target-s.x;
    const steer=Math.abs(residual)<.10?0:residual*.94;
    const jumpGap=gap!==undefined && gap-s.z<1.55;
    const jumpRoller=trail.things.some(item=>item.kind==='roller'&&item.z-s.z>=1.95&&item.z-s.z<2.4
      &&Math.abs(rollerX(item,s.enemyTime+.25)-s.x)<1.5);
    trail.step({...idle,steer:Math.max(-1,Math.min(1,steer)),jump:s.grounded&&(jumpGap||jumpRoller)});
  }
  assert.ok(trail.state.won,JSON.stringify({seed,state:trail.state}));
  assert.ok(trail.state.time>=135);
}
console.log('Wall openings physically require alignment. 25 seeded corridor and roller routes cleared.');
