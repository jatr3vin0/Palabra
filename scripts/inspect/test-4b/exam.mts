// Diagnostic answer key and identity shuffle. Exercise the real exam scene and shared scheduler, no assertion of player knowledge.
import {EXAM_GAMES} from '../../../src/quest/games'
import {Session} from '../../../src/quest/engine'
import exams from '../../../src/quest/data/exams.json'
import {beginPractice,resetAll} from '../../../src/quest/store'
import {writeFileSync} from 'node:fs'
const rows=[]
for(const def of EXAM_GAMES)for(const miss of [0,1,2,3]){
 Math.random=()=>.999999
 resetAll();beginPractice(def.id,false)
 let result,report=0
 const c=new Session({setScene(){}} as any,def,{hud(){},prompt(){},finish(r){result=r.win}})
 const items=exams[def.id.slice(-2).toUpperCase()].items
 for(const [i,it] of items.entries()){
 const opts=it.options||it.choices,answer=it.type==='reading-item'?it.answer:it.es
 const k=(opts.indexOf(answer)+Number(miss===i+1))%opts.length
 if(c.scene.dbg().i!==i)throw Error('out of step')
 c.scene.down({x:320,y:610+k*(opts.length===4?99:115)})
 for(let step=0;step<600&&result===undefined;step++){
 c.tick(1/30);c.scene.update(1/30)
 const d=c.scene.dbg()
 if(d.report)report++
 if(d.i>i)break
 }
 }
 rows.push([def.id,miss,c.correct,c.wrong,result,report])
}
console.log(rows)
writeFileSync('docs/test-evidence-4b/exams.json',JSON.stringify(rows))
