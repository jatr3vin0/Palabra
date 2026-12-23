import {entries} from '../courses.ts'
import {run} from '../route.ts'
import {platform} from '../side.ts'
import {pilgrimage} from '../pilgrimage.ts'
import assert from 'node:assert/strict'
for(const branch of ['counter','dodge','timeout','shield']){
 const hits=[],main={level:0,engaged:true,coins:0,shield:+(branch==='shield'),stats:{enemySlow:1}}
 const g=pilgrimage(main,(e,v)=>hits.push([e,v]),()=>{}),s=g.s
 s.z=40
 function move(n,x){while(n--)g.step(1/120,x,false)}
 move(380,0)
 assert.equal(s.z,49.65)
 assert(s.fuse>0&&hits.some(([e,v])=>e==='callout'&&v.includes('Explota')))
 if(branch==='counter')g.down()
 if(branch==='timeout'||branch==='shield')s.waitFuse=true
 for(let i=0;i<450&&!hits.some(([k])=>k==='blast');i++)move(1,branch==='dodge'?1:0)
 assert.equal(hits.filter(([k])=>k==='blast').length,1)
 assert.equal(s.gold,branch==='counter'?5:0)
 assert.equal(s.deaths,+(branch==='timeout'))
 assert.equal(main.shield,0)
 if(s.deaths)assert.equal(s.z,38)
 console.log('bomb',branch,'ok')
}
let checks=0
for(const a of entries){
 let found=false
 if(a.words){
  for(const [i,word] of a.words.entries()){
   const events=[],g=run(a,1,(e,v)=>events.push([e,v])),s=g.s
   s.engaged=true;s.n=i
   const goal=g.goal()
   s.x=goal.x>=0?-2.3:2.3;s.z=i*28+goal.z+.7
   g.step(1/120,0)
   if(events.some(([e])=>e==='impact')&&s.z<i*28+goal.z&&s.awarded===0){found=word[0];break}
  }
 }else{
  outer:for(const [room,section] of a.sections.entries())for(const [index,word] of section.words.entries()){
   const events=[],g=platform(a,1,(e,v)=>events.push([e,v])),s=g.s
   Object.assign(s,{engaged:true,room,index,n:index+a.sections.slice(0,room).reduce((n,q)=>n+q.words.length,0),ground:true})
   const [x,y]=g.goal()
   s.x=x-.585;s.y=y;s.vx=4.7
   for(let t=0;t<5;t++)g.step(1/120,1)
   if(events.some(([e])=>e==='contact')&&s.x<x-.54&&!s.awarded){found=word[0];break outer}
  }
 }
 if(found)checks++
 console.log(a.id+1,found||'NO PROBE')
}
assert.equal(checks,40)
