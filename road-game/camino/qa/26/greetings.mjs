import {entries} from '../../courses.ts'
import {platform} from '../../side.ts'
import {pathCall} from '../../feedback.ts'
import assert from 'node:assert/strict'
for(const n of [26,29]){
 const course=entries[n-1]
 let count=0
 for(const [room,r] of course.sections.entries())for(const [index,[word,,,beats]] of r.words.entries()){
  const b=beats.find(b=>b[3]==='echo')
  if(!b)continue
  const phase=beats.filter(b=>b[3]!=='wrong').indexOf(b)
  const g=platform(course,1,()=>{}),s=g.s
  Object.assign(s,{engaged:true,n:course.sections.slice(0,room).flatMap(s=>s.words).length+index,room,index,phase,x:b[0],y:b[1],ground:true})
  const call=pathCall(g,true,n-1)
  console.log(n,word,call)
  assert.match(call,/Salta dos veces/)
  assert(!call.includes('Acción'))
  g.down();assert.equal(s.echo,0)
  for(let i=1;i<=2;i++){
   g.jump();g.step(1/120,0)
   if(i===1){assert.equal(s.echo,1);for(let j=0;j<220&&!s.ground;j++)g.step(1/120,0)}
  }
  assert(s.phase>phase||s.awarded===1)
  count++
 }
 assert.equal(count,1)
}
