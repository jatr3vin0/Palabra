import assert from 'node:assert/strict'
import {forgeAct} from '../../forge-act.ts'
import {platform} from '../../side.ts'
import {forge} from '../../paths/08.ts'
import {pathCall} from '../../feedback.ts'
for(const shield of [0,2])for(const safe of [false,true]){
 const main={shield,coins:0,stats:{enemySlow:1}},events=[]
 const g=forgeAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const step=(n=1,d=0,h=false)=>{while(n--)g.step(1/120,d,h)}
 const act=x=>{s.x=x;g.down();step()}
 s.x=9;step();assert.equal(s.x,7)
 act(1);s.x=6;step(185,0,true);for(let n=0;n<800;n++){if(!s.y)g.jump();step();assert.match(s.score,/Calor 0%/)} 
 assert(!events.some(([k])=>k==='bad'||k==='guarded'))
 s.x=9.5;step();assert.equal(s.room,1)
 for(const x of [2,5,2,8]){s.x=x;g.jump();step();step(105)}
 assert.equal(s.room,2);assert.equal(g.measure(),3)
 for(const w of ['dieciocho','doce','veinte'])assert(events.some(([k,t])=>k==='speak'&&t.includes(w)))
 act(7);assert(s.x<=5.7);act(5);act(7);s.inv=0
 const start=s.coins
 if(safe)s.x=5
 step(130,0,true)
 assert.equal(events.filter(([k])=>k==='blast').length,1)
 assert.equal(s.coins-start,safe?3:shield?0:-1)
 s.x=9.5;step();assert.equal(s.room,3)
 step(70);assert.match(s.msg,/alcanzó/)
 act(4);step(60,1);assert(s.done)
}
for(const x of [21,27,29]){
 const events=[],g=platform(forge,1,(...e)=>events.push(e)),s=g.s
 Object.assign(s,{room:2,index:0,n:10,phase:1,belt:x,x:14,engaged:true})
 assert.equal(pathCall(g,true,8).includes('Ahora'),x===27)
 g.down();assert.equal(s.jam,x===27)
 assert.equal(events.filter(([k])=>k==='impact').length,x===27?0:1)
}
