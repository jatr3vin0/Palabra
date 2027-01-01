// Read the visible Spanish and match the displayed pictures. These are
// synthetic level starts. Observe an internal decision only after 12 taps.
const {launch,visit,fixture,boot,save,state,shot,sleep,size}=require('../second/core.cjs')
const {read}=require('../second/language.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
async function play(r){
 const dir=fs.mkdtempSync('/tmp/win4b-')
 let c=await launch(0,0,dir)
 try{
 let p=await visit(c.pages()[0])
 await fixture(p,1,0);await boot(p,'bandejas',1,r.seed);await sleep(p,1700)
 r.start=await state(p);r.touch=[]
 try{
 for(let i=0;i<12;i++){
 // Compare like with like. The independent dictionary contains the still
 // paintings. Restore the moving cards before tapping the matched position.
 await p.emulateMedia({reducedMotion:'reduce'})
 const [,loss,x,y]=await read(p)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
 await p.touchscreen.tap(x,y);r.touch.push([x,y,loss])
 if(i<11){
  await p.waitForFunction(n=>new RegExp('(^|\\D)'+n+'\\s*/\\s*12').test(document.body.innerText),i+1)
  await sleep(p,1510)
 }
 }
 }catch(e){
 r.halt=e.message.slice(0,100);r.stopped=await state(p);await shot(p,'halt'+r.seed)
 return
 }
 if(r.mode!=='parade')await p.waitForFunction(()=>__quest.session()?.over,null,{timeout:15000})
 r.last=await p.evaluate(()=>{const s=__quest.session();return [s.progress,s.correct,s.wrong,s.hintsLeft,s.over,s.endWin,Math.round((s.endAt-s.t)*1000)]})
 if(r.mode==='reload')await p.reload()
 else if(r.mode!=='wait'){
  await p.touchscreen.tap(35,25)
  if(r.mode==='rotate')await p.setViewportSize(size(3))
 }
 await sleep(p,2700);r.after=await state(p)
 await c.close();c=await launch(0,0,dir)
 p=await visit(c.pages()[0]);await sleep(p,1100)
 r.cold=await state(p)
 assert.deepEqual(r.last.slice(0,4),[12,12,0,r.start.play[6]])
 if(r.mode!=='parade'){assert(r.last[4]&&r.last[5]);assert(r.last[6]>0)}
 assert.equal(r.cold.coins,40)
 assert.equal(r.cold.plays.bandejas,1)
 assert.equal(r.cold.stars.bandejas,3)
 }finally{await c.close();fs.rmSync(dir,{recursive:true,force:true})}
}
;(async()=>{
 const rows=[]
 for(const [seed,mode] of JSON.parse(process.env.ENDS||'[[4129,"exit"],[581,"rotate"],[411,"reload"],[733,"wait"]]')){
 const r={seed,mode};rows.push(r)
 try{await play(r)}catch(e){r.error=String(e).slice(0,180);process.exitCode=1}
 save(process.env.OUTPUT||'end',rows)
 console.log(seed,mode,r.touch?.length,r.last,r.cold?.coins,r.halt||r.error||'')
 }
 if(rows.some(x=>x.halt))process.exitCode=2
})()
