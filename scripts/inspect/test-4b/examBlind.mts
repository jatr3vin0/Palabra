// Scene diagnostics, unrelated to full player access or listening. No solver.
import {Session} from '../../../src/quest/engine'
import {EXAM_GAMES} from '../../../src/quest/games'
import {resetAll} from '../../../src/quest/store'
import {resetEngage} from '../../../src/quest/engage/state'
import exams from '../../../src/quest/data/exams.json'
import {writeFileSync} from 'node:fs'
const rows=[]
const random=(n:number)=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
for(const g of EXAM_GAMES){
 const ex=exams[g.id.slice(-2).toUpperCase()]
 const counts={}
 for(const q of ex.items)counts[q.type]=(counts[q.type]||0)+1
 for(const policy of ['first','random','just','short',...Object.keys(ex.floors)])for(let seed=2901;seed<(policy==='first'||policy==='random'?2931:2902);seed++){
 const blind=policy==='first'||policy==='random'
 Math.random=blind?random(seed):()=>.999999
 const pick=random(seed+7547)
 resetAll();resetEngage()
 let result
 const c=new Session({setScene(){}} as any,g,{hud(){},prompt(){},finish(r){result=r.win}})
 const wanted={...counts}
 if(policy==='just'||policy==='short'){
 let remove=ex.items.length-ex.pass
 for(const k in counts){
 const n=Math.min(remove,counts[k]-(ex.floors[k]||0))
 wanted[k]-=n;remove-=n
 }
 if(remove!==0)throw Error('inconsistent floors')
 if(policy==='short')wanted[Object.keys(counts)[0]]--
 }else if(!blind)wanted[policy]=ex.floors[policy]-1
 let answers=0,report=0
 for(const [i,q] of ex.items.entries()){
 const n=(q.options||q.choices).length
 let k=policy==='first'?0:Math.floor(pick()*n)
 if(!blind){
 const right=(q.options||q.choices).indexOf(q.type==='reading-item'?q.answer:q.es)
 k=(right+Number(wanted[q.type]--<=0))%n
 }
 const before=c.correct+c.wrong
 c.scene.down({x:320,y:610+k*(n===4?99:115)})
 if(before+1!==c.correct+c.wrong)throw Error('input not accepted')
 answers++
 for(let j=0;j<600&&result===undefined;j++){
 c.tick(1/30);c.scene.update(1/30)
 const d=c.scene.dbg()
 if(d.report)report++
 if(d.i>i)break
 }
 }
 rows.push([g.id,policy,seed,answers,c.correct,result,report])
 }
}
console.log(rows.length,rows.filter(r=>r[5]!== (r[1]==='just')).slice(0,4))
writeFileSync('docs/test-evidence-4b/examBlind.json',JSON.stringify(rows))
