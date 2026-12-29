import {linkPath,pathId} from '../../../src/quest/paths/link'
import {lessonFor} from '../../../src/quest/lesson'
import {introduceForm,record,rec,resetAll,S} from '../../../src/quest/store'
import {writeFileSync} from 'node:fs'
let seed=4907
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const rows=[]
for(let k=0;k<40;k++){
 resetAll()
 const pack=lessonFor(pathId(k),{road:k})!.pack!
 const host=linkPath(k,[],()=>{},null as any,pack).config.host
 const w=pack.words
 for(const word of w)introduceForm(word)
 const camp=[host.camp(1,10)]
 for(let i=0;i<3;i++)host.practice(w[i].id,true)
 camp.push(host.camp(1,10))
 const earned=w.map(v=>rec(v.id).right).reduce((a,b)=>a+b,0)
 for(const v of w)record(v.id,true,false,2)
 const right=[0,0,0,0,0],counts=[0,0],runs=[]
 let prev=0,bad=0
 for(let i=0;i<360;i++){
 const target=w[i%w.length],opts=host.pair(target.es,'',w.map(v=>v.es))
 if(opts.length!==2||opts.filter(o=>o.right).length!==1){bad++;continue}
 // Pick BEFORE reading the result. The fifth strategy uses only past corrections.
 if(i%6===0)counts.fill(0)
 const pick=[0,Math.floor(Math.random()*2),prev,1-prev,counts[0]===counts[1]?0:Number(counts[1]<counts[0])]
 const j=opts.findIndex(o=>o.right)
 counts[j]++;prev=j
 pick.forEach((p,a)=>right[a]+=Number(p===j))
 if(i%6===5)runs.push(counts[0])
 }
 rows.push({k,camp,earned,bad,right,balanced:runs.filter(x=>x===3).length})
}
console.log(rows[0],rows.reduce((a,r)=>a+r.bad,0),rows.reduce((a,r)=>a.map((v,i)=>v+r.right[i]),[0,0,0,0,0]))
writeFileSync('docs/test-evidence-4b/roads.json',JSON.stringify(rows))
