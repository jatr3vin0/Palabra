import {recordJourney} from './trace.mjs'
import assert from 'node:assert/strict'
import {village} from '../village.ts'
for(const a of [0,2]){
 const main={level:2,shield:a,stats:{enemySlow:a?.7:1},coins:0,lives:3}
 let done=0
 const g=recordJourney(village(main,()=>{},()=>done++)),s=g.s
 const move=x=>{for(let i=0;i<1200&&Math.abs(x-s.x)>.05;i++)g.step(1/120,Math.sign(x-s.x)*(s.mirror?-1:1),false);assert(Math.abs(x-s.x)<.1,[x,s.x,s.carry])}
 const wait=n=>{for(let i=0;i<n;i++)g.step(1/120,0,false)}
 move(2);g.down();g.down();wait(60);move(8);g.down();move(10);g.down();move(12);g.down();g.down();move(21-0.4);g.down()
 move(14);g.down();g.down();wait(30);move(11);move(18);g.down();assert.equal(main.lives,4)
 move(22);g.down();move(24);for(let n=0;n<80;n++)g.step(1/120,0,true)
 g.jump();wait(55);g.down();assert(s.loaf)
 for(let n=0;n<1800&&!s.done;n++){
  if(s.ball&&s.ball-s.x<1.35){
   if(s.egg){g.down();g.down()}else g.jump()
  }
  wait(1)
 }
 assert.equal(done,1);assert.equal(main.shield,a+1)
 console.log('market',main,s.t)
}
