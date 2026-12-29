// Real visible-hint strategy, never edit scores or goals. Observe the last
// gameplay touch, then exit before or after the reward or freeze and return.
const {launch,visit,fixture,boot,save,state,shot,reload,sleep,size}=require('./core.cjs')
const {equip,locate}=require('./light.cjs')
const {touch}=require('./observe.cjs')
const fs=require('fs')
const engine=process.env.WEBKIT?1:0,replay=!!process.env.REPLAY
const prefix=process.env.OUTPUT||'settle'
async function replayAim(p,i){
 const a=require('../../../../docs/test-evidence-4b/reader.json').actions[i][0]
 let [x,y]=require('../cue.cjs').spots[a]
 if(a===2){
 const buf=await require('sharp')(await p.screenshot()).removeAlpha().raw().toBuffer(),tray=[]
 for(let j=12;j<348;j++)for(let h=480;h<530;h++){
 const k=(h*360+j)*3
 if(buf[k+2]>135&&buf[k+1]>125)tray.push(j)
 }
 if(tray.length)x=tray[Math.floor(tray.length/2)]
 }
 return [a,x,y]
}
async function live(p){
 return p.evaluate(()=>{
 const c=__quest.session(),s=__quest.save()
 return [document.body.dataset.screen,c?.progress,c?.goal,c?.over,c?.endWin,Math.round(1000*(c?.endAt-c?.t)),s.coins,s.stars.bandejas??0,s.plays.bandejas??0,document.querySelector('[aria-label=Salir]')?.isConnected??false]
 })
}
async function run(seed,mode){
 const path=fs.mkdtempSync('/tmp/p2-settle-')
 let c=await launch(engine,0,path)
 const r={seed,mode,replay,engine,steps:[]}
 try{
 let p=await visit(c.pages()[0])
 const s=engine?null:await c.newCDPSession(p)
 await fixture(p,1,0);await equip(p,5,0)
 await boot(p,'bandejas',1,seed);await sleep(p,1150)
 r.start=await state(p)
 for(let i=0;i<12;i++){
 if(replay){
 const a=await replayAim(p,i)
 await p.touchscreen.tap(a[1],a[2]);r.steps.push(a)
 if(i<11)await sleep(p,1680)
 continue
 }
 const hint=p.locator('[aria-label=Pista]')
 if(await hint.isVisible()&&await hint.isEnabled())await touch(p,'[aria-label=Pista]')
 let aim=[]
 for(let j=0;j<6;j++){
 await sleep(p,390)
 aim=await locate(await p.screenshot(),'bandejas')
 if(aim[0]>=48)break
 }
 if(aim[0]<48){r.halt='no visible ring';return r}
 await p.touchscreen.tap(aim[1],aim[2]);r.steps.push(aim)
 if(i<11)await sleep(p,980)
 }
 r.decision=await live(p)
 if(r.decision[1]!==12){
 await sleep(p,160);r.decision=await live(p)
 if(r.decision[1]!==12){r.halt='prerequisite';return r}
 }
 if(mode==='afterWin'){
 // Diagnostic synchronization to exercise settlement after the game itself
 // has marked the session won. Do not use this to choose a game answer.
 await p.waitForFunction(()=>__quest.session()?.over,null,{timeout:9500})
 }
 if(seed===411&&mode==='exit')await shot(p,prefix+'Last')
 if(prefix!=='settle'&&mode==='wait')await p.waitForFunction(()=>document.body.dataset.screen==='result',null,{timeout:13000})
 r.last=await live(p)
 if(mode==='exit'||mode==='afterWin'){await p.touchscreen.tap(35,25);await sleep(p,230);if(!process.env.STILL)await p.setViewportSize(size(3))}
 if(mode==='reload'){await reload(p)}
 if(mode==='freeze'){
 await s.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(f=>setTimeout(f,2500))
 await s.send('Page.setWebLifecycleState',{state:'active'});await p.bringToFront()
 await p.setViewportSize(size(3))
 }
 r.early=await live(p)
 await sleep(p,3950);r.end=await state(p)
 if(seed===411&&prefix==="settle")await shot(p,prefix+'-'+mode)
 await c.close();c=await launch(engine,0,path);p=await visit(c.pages()[0])
 await sleep(p,930);r.cold=await state(p)
 }catch(e){r.error=e.message.slice(0,146)}
 finally{await c.close();fs.rmSync(path,{recursive:true,force:true})}
 return r
}
;(async()=>{
 const rows=[]
 for(const [seed,mode] of JSON.parse(process.env.CASES||'[[411,"exit"],[581,"afterWin"],[733,"afterWin"],[411,"afterWin"],[411,"wait"],[581,"freeze"],[733,"reload"]]')){
 const r=await run(seed,mode);rows.push(r);save(process.env.OUTPUT||'settle',rows)
 console.log(seed,mode,r.halt||r.error||'',r.last,r.early,r.end?.screen,r.cold?.coins)
 if(rows.filter(r=>r.error||r.halt).length>=3)break
 }
})()
