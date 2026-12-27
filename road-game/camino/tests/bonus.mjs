import assert from 'node:assert/strict'
import {passage,treasureHunt} from '../passage.ts'
import {trails,tips} from '../trails.ts'
const counts={};
for(const k of Object.keys(tips)){
 counts[k]=trails.filter(t=>t.steps.includes(k)).length;
 assert(counts[k]>=4,k)
}
for(const level of trails.keys()){
 const m={level,coins:4,lives:3,stats:{enemySlow:1}};
 for(const [i,k] of trails[level].steps.entries()){
  const g=passage(m,()=>{},()=>{}),{s}=g;
  const has=(...a)=>a.includes(k);
  let j=0;
  for(let tick=0;tick<1700&&!s.won&&!s.fail;tick++){
   let target=14,hold=has('tail','shrink','cloak','slide','glide','bean','pole','root','charge');
   const near=x=>Math.abs(s.x-x)<.1;
   if(has('root','bean','question'))target=7;
   if(has('pole','heart','double','life','charge'))target=8;
   if(k==='wall'){
    target=5;
    if(!s.wall&&s.v<=0)g.jump()
   }
   if(k==='question'&&near(7)&&s.ground)g.jump()
   if(k==='brick'){target=s.p?10:5;if(near(target)&&s.ground)g.jump()}
   if(k==='charge'&&s.charge>.95&&s.ground)g.jump()
   if(has('pole','heart','life','double')&&near(8)&&s.ground)g.jump()
   if(k==='exit'){target=11;if(near(11)&&s.ground)g.jump()}
   if(k==='lock'&&!s.p){target=4;if(near(4)&&s.ground)g.jump()}
   if(has('double','lock','exit')&&s.jumps===1&&s.v<.1)g.jump()
   if(has('key','lock','lever','rescue','torch','exit','cart','horse','forge','shop','chest','pipe','warp','hidden','rock','bomb','ice','drain'))g.down()
   if(k==='drain')target=11;
   if(k==='toss'&&(!s.p||s.x>6))g.down()
   if(has('race','roll')&&s.x>5+g.variant&&s.ground)g.jump();
   if(has('cart','horse')&&s.ground&&(s.x>4.1&&j===0||s.x>9.1&&j===1)){g.jump();j++}
   if(k==='stamp'){target=s.p?11:4;if(near(target)&&s.ground)g.jump();if(s.y>1)g.down()}
   if(k==='spring'){target=s.p?9:6;if(!s.p&&near(6)&&s.ground)g.jump()}
   if(has('swim','tail','spell')){
    let [x,y]=g.rings[s.p];target=x;
    if(k==='tail')hold=s.y+.75+s.v*.14<y;
    if(k==='swim'&&s.y+.75<y-.45&&s.v<=0)g.jump();
    if(k==='spell'&&s.p===1&&s.ground)g.jump()
   }
   if(k==='ice'){target=s.p?10.2:g.mob();if(s.ground&&(s.p||s.x>=3.75))g.jump()}
   if(k==='lift'){target=s.p?14:4;if(s.ground&&(s.ledge&&s.x>9||!s.p&&near(4)&&g.swing()<5))g.jump();if(!s.ground&&!s.p)target=g.swing();if(s.ledge&&s.x<9)target=s.x}
   if(has('hook','vine')){if(!s.grab&&!s.jumps){target=3.8;if(near(3.8))g.down()}else if(s.grab&&s.x>9)g.jump()}
   if(k==='glide'&&s.ground&&s.x>4)g.jump()
   if(k==='slide'&&s.ground&&s.x>5.6)g.jump()
   if(k==='boss'||k==='stomp'){
    target=k==='boss'?g.dragon():(s.p?9:5)+Math.sin(s.t)*.7;
    if(s.ground&&target-s.x<3.58)g.jump()
   }
   g.step(1/120,Math.max(-1,Math.min(1,(target-s.x)*21)),hold)
  }
  if(!s.won){console.log(level,k,s.x,s.y,s.p,s.t);m.trailStep=i+1;process.exitCode=1}
 }
}
console.log(Object.keys(counts).length,'mechanics,',trails.length,'routes')

// A key room cannot take a heart or give the same prize twice. Leave after
// the first catch, then return and follow the same buttons a child sees.
for(const level of trails.keys())for(const enemySlow of [1,.7]){
 const main={level,coins:0,lives:3,stats:{enemySlow},trailStep:0}
 let done=0,reentered=false
 const enter=()=>treasureHunt(main,()=>{},()=>{done++})
 let room=enter()
 for(let i=0;i<300&&!done;i++){
  const cues=room.guide()
  if(cues.includes('up'))room.jump()
  if(cues.includes('down'))room.down()
  for(let t=0;t<12&&!done;t++)room.step(1/120,Number(cues.includes('right'))-Number(cues.includes('left')),false)
  if(!reentered&&main.coins===1){
   room=enter();reentered=true
   assert.equal(room.targets().length,1)
  }
 }
 assert.deepEqual([done,reentered,main.trailStep,main.coins,main.lives],[1,true,6,18,3],String(level))
}
console.log('80 treasure hunts, partial exit and re-entry')
