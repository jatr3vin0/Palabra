import assert from 'node:assert/strict';
import { buildHedges, FORK, hedgeGaps } from '../dist/hedges.js';
import { makeTrail } from '../dist/trail.js';
import { attachGateFork } from '../dist/gate-fork.js';
import { decks } from '../dist/practice-fixture.js';

const idle = {steer:0,brake:false,jump:false,dive:false};
const sound = () => {};
const deck=decks[4], target=deck.find(word=>word.es==='el escudo');
assert.ok(target);
function setup() {
  const run=makeTrail(sound,buildHedges().spec);
  const events=[];
  const fork=attachGateFork(run,target,deck,2,{
    nextWords:()=>[], report: (id,result)=>events.push([id,result]),
  },{
    sign:word=>events.push(word.es), hideSign(){}, prize:()=>events.push('shield'),
    fallen:()=>events.push('lantern'), bypass:()=>events.push('bypass'),
  });
  assert.ok(fork);
  return {run,fork,events};
}
{
  const {run,fork,events}=setup();
  run.state.z=FORK.sign;
  fork.step();
  assert.equal(run.state.checkpoint,FORK.lamp);
  assert.deepEqual(events,['el escudo',[target.id,null]]);
  run.state.z=FORK.choose;
  run.state.x=-2;
  fork.step();
  assert.equal(run.state.lives,3);
  assert.equal(fork.art().lostLane,0);
  run.state.z=FORK.end;
  for (let j=0;j<5;j++) fork.step();
  assert.equal(run.state.lives,2);
  assert.equal(run.state.z,FORK.lamp+6);
  assert.equal(fork.art().bypass,true);
  run.state.z=FORK.choose;
  fork.step();
  assert.equal(events.length,5);
  assert.deepEqual(events.slice(-3),[[target.id,false],'lantern','bypass']);
}
{
  const {run,fork,events}=setup();
  run.state.z=FORK.sign;
  fork.step();
  run.state.z=FORK.choose;
  run.state.x=2.12;
  fork.step();
  run.state.z=FORK.end;
  fork.step();
  assert.equal(run.state.bubble,1);
  assert.equal(run.state.lives,3);
  assert.deepEqual(events.slice(-2),[[target.id,true],'shield']);
}

const {run,fork}=setup();
for(let i=0;i<120*162 && !run.state.done;i++){
  const s=run.state;
  const nearArrow=run.things.some(item=>item.kind==='arrow' && s.z>item.z-2.25 && s.z<item.z-1.82);
  const nearGap=hedgeGaps.some(z=>s.z>z-1.2 && s.z<z-.72);
  const steer=s.z>FORK.sign && s.z<FORK.choose-2 ? Number(s.x<2.2) : s.z>FORK.end && s.x>0.15 ? -1 : 0;
  run.step({...idle,steer,jump:s.grounded && (nearArrow||nearGap)});
  fork.step();
}
assert.ok(run.state.won,JSON.stringify(run.state));
assert.equal(run.state.deaths,0);
assert.ok(run.state.time>130);
console.log('Physical fork choices restart or award a shield exactly once. Full hedge route cleared in',run.state.time.toFixed(2),'seconds.');
