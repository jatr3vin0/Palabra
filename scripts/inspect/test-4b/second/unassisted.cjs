// Brand-new synthetic player. No fixture, progress changes or navigation
// hooks. Read visible labels and pictures. Synchronize the final test
// interruption only after the last move. Natural gameplay randomness.
const {launch,visit,sleep,state,shot,save}=require('./core.cjs')
const {arrive,blind}=require('./first.cjs')
const {read}=require('./language.cjs')
const fs=require('fs')
async function detail(p){
 const s=await state(p)
 return {...s,ledger:await p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1']||'{}')
 return Object.values(e.words||{}).filter(r=>r.c||r.m).map(r=>[r.c,r.m,r.g.length,r.pk])
 })}
}
async function one(r,name){
 const path=fs.mkdtempSync('/tmp/p2-natural-')
 let c=await launch(0,0,path)
 try{
 let p=await visit(c.pages()[0])
 await arrive(p,r);await sleep(p,1250)
 await p.touchscreen.tap(237,493);await sleep(p,1050)
 await p.locator('[data-game=bandejas][data-level="1"]').tap()
 if(!await blind(p,r.seed,r))throw Error('intro did not finish')
 await sleep(p,1200)
 r.start=await detail(p);r.answers=[]
 if(r.start.play?.[0]!=='bandejas')throw Error('game gate')
 for(let j=0;j<12;j++){
 const [word,loss,x,y,index,second]=await read(p)
 if(!j&&r.seq===0)await shot(p,name+'Start')
 await p.touchscreen.tap(x,y)
 const obs=[index,x,y,loss,second]
 r.answers.push(obs)
 if(j!==11){
 try{
 await p.waitForFunction(j=>new RegExp('(^|\\D)'+j+'\\s*/\\s*12').test(document.body.innerText),j+1,{timeout:3700})
 }catch(e){throw Error('No new score after tap '+(j+1))}
 await sleep(p,1250)
 }
 }
 await p.waitForFunction(()=>__quest.session()?.over,null,{timeout:14000})
 r.decision=await p.evaluate(()=>{const s=__quest.session();return [s.over,s.endWin,s.progress,s.correct,s.wrong,s.hintsLeft,Math.round((s.endAt-s.t)*1000)]})
 if(r.mode==='exit')await p.touchscreen.tap(35,25)
 await sleep(p,3200);r.end=await detail(p)
 if(r.seq<2)await shot(p,name+'End'+r.seq)
 await c.close();c=await launch(0,0,path)
 p=await visit(c.pages()[0]);await sleep(p,1150);r.cold=await detail(p)
 }catch(e){
 r.error=e.message.slice(0,135)
 const p=c.pages()[0]
 if(p){r.failed=await detail(p).catch(()=>null);await shot(p,name+'Stop'+r.seq).catch(()=>{})}
 }finally{await c.close();fs.rmSync(path,{recursive:true,force:true})}
}
;(async()=>{
 const name=process.env.OUTPUT||'natural',rows=[]
 for(const [seq,[seed,mode]] of JSON.parse(process.env.PLAN||'[[2647,"exit"],[3671,"wait"],[4079,"exit"],[5711,"exit"]]').entries()){
 const r={seed,mode,seq};rows.push(r)
 await one(r,name)
 console.log(seed,mode,r.error||'',r.answers?.length,r.decision,r.cold?.coins)
 save(name,rows)
 if(rows.filter(r=>r.error).length===2)break
 }
})()
