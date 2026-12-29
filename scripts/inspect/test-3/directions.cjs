// Bun. "DERECHA" STANDS ON THE RIGHT, "IZQUIERDA" ON THE LEFT on all 40 roads (29 Dec 2026). Worker 3 wrote this file and it printed the counts; nobody failed when half of them were wrong.
// Now it fails: every sign of the middle of the road (pair) and every portal (recall), 60 draws each; and the shared rule itself (sided, sidedSpots) for every order of every size of board.
globalThis.Image=class{}
require('../road-picture-store.cjs')()
const {linkPath}=require('../../../src/quest/paths/link'),{pathWords}=require('../../../src/quest/paths/road.gen.mjs'),{sided,sidedSpots}=require('../../../src/quest/draw')
const pool=['izquierda','derecha','salta','abre','gira','casa'], bad=[]; let seen=0
for(let k=0;k<40;k++){
 const {config}=linkPath(k,pool,()=>{},pathWords), n=[0,0,0,0]
 pool.slice(0,2).forEach((es,i)=>{ for(let t=0;t<60;t++){
   const two=config.host.pair(es,'',pool); if(two.length>1){seen++; if(!two[i?two.length-1:0].right)n[i]++}
   for(const g of config.host.recall([es,'casa'],false)) if(g.es===es){seen++; if(!g.options[i?g.options.length-1:0].right)n[2+i]++}
 }})
 if(n.some(Boolean))bad.push(`road ${k+1}: signs izquierda ${n[0]}, derecha ${n[1]}, portals izquierda ${n[2]}, derecha ${n[3]} on the wrong side`)
}
const orders=l=>l.length<2?[l]:l.flatMap((x,i)=>orders([...l.slice(0,i),...l.slice(i+1)]).map(r=>[x,...r]))
for(const list of [['derecha','izquierda'],['derecha','casa'],['izquierda','casa','pan'],['derecha','izquierda','casa','pan'],['derecha','izquierda','casa','pan','agua'],['este','derecha','casa'],['oeste','este','izquierda','derecha']])for(const o of orders(list))for(let cols=2;cols<=o.length;cols++){
 const r=sided(o,x=>x,cols), col=e=>r.indexOf(e)%cols; seen++
 for(const e of list)for(const f of list)if(e!==f&&Math.floor(r.indexOf(e)/cols)===Math.floor(r.indexOf(f)/cols)&&((e==='derecha'&&col(f)>col(e))||(e==='izquierda'&&col(f)<col(e))))bad.push(`${o} in rows of ${cols} became ${r}`)
 if([...r].sort().join()!==[...o].sort().join())bad.push(`a plate was lost: ${o}`)
 const x=sidedSpots(o.map((_,i)=>(i*7)%5),v=>v,o); if(o.some((e,i)=>e==='derecha'?x.some(v=>v>x[i]):e==='izquierda'?x.some(v=>v<x[i]):false))bad.push(`spots: ${o}`)
}
bad.slice(0,12).forEach(l=>console.log('  WRONG',l))
console.log(`${40-bad.filter(l=>l.startsWith('road')).length} of 40 roads right, ${seen} draws, ${bad.length} faults`)
process.exit(bad.length||seen<4000?1:0)
