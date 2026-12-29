// Once the synthetic game is launched, send no player events. Track real wall time.
const {launch,visit,fixture,out}=require('./live.cjs'),fs=require('node:fs')
const state=p=>p.evaluate(()=>{
 const c=__quest.session(),s=__quest.save(),e=JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')
 const sum=k=>Object.values(e).reduce((a,b)=>a+b[k],0)
 return {screen:document.body.dataset.screen,hits:sum('right'),misses:sum('wrong'),answers:c?[c.correct,c.wrong]:null,coins:s.coins,plays:s.plays,pointers:window.touches}
})
;(async()=>{
 const game=process.argv[2]
 if(!['carrera','carriles'].includes(game))throw Error('expected lane game')
 const rows=[]
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 for(const seed of [8801,8805,8810]){
 await fixture(p,1,0)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 await p.evaluate(seed=>{
 window.touches=0;window.onpointerdown=()=>touches++
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 },seed)
 const start=await state(p)
 await p.evaluate(g=>{__quest.closeAll();__quest.play(g,undefined,undefined,1)},game)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 const history=[]
 const begin=Date.now()
 for(let n=0;n<45;n++){
 await p.waitForTimeout(1000)
 const r=await state(p)
 if(!history.length||JSON.stringify(history.at(-1)[1])!==JSON.stringify(r))history.push([Date.now()-begin,r])
 if(r.screen==='result'||r.hits>start.hits){
 if(r.hits>start.hits&&!rows.some(x=>x.end.hits>x.start.hits))await p.screenshot({path:out+game+'.png'})
 break
 }
 }
 await p.waitForTimeout(900)
 const end=await state(p)
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const cold=await state(p)
 rows.push({seed,start,history,end,cold})
 console.log(game,seed,end,cold)
 fs.writeFileSync(out+game+'.json',JSON.stringify(rows))
 }
 }finally{await c.close()}
})()
