// Navigation and closure races. All clock and media events run in browser time.
const {launch,visit,fixture,open,boot,save,shot,reload,sleep,size}=require('./core.cjs')
const {reach,touch}=require('./observe.cjs')
const fs=require('fs')
async function seedPair(p){
 await fixture(p,1,17);await sleep(p,600)
 await p.evaluate(()=>{
 const k='palabra.quest.save.v1',s=JSON.parse(localStorage[k]);s.coins=73;s.skin=3;s.gender='girl'
 localStorage['p2:'+k]=JSON.stringify(s)
 localStorage['p2:palabra.quest.mastery.v1']='{}'
 localStorage['familia.who']='1'
 localStorage['familia.asked']='1'
 })
 await reload(p);await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await sleep(p,650)
}
async function media(c,events){
 await c.exposeBinding('played4',(_,row)=>events.push(row))
 await c.addInitScript(()=>{
 const play=HTMLMediaElement.prototype.play,seen=new WeakSet()
 HTMLMediaElement.prototype.play=function(...args){
 if(!seen.has(this)){
 seen.add(this)
 for(const ev of ['playing','pause','ended','error'])this.addEventListener(ev,()=>{
 if(!this.src.includes('voice-clips'))return
 played4([ev,Date.now(),this.src.split('/').pop().slice(0,12),document.body?.dataset.screen,localStorage['familia.who'],Math.round(this.currentTime*1000)]).catch(()=>{})
 })
 }
 return play.apply(this,args)
 }
 })
}
async function data(p){
 return p.evaluate(()=>{
 const q=__quest,s=q.session()
 const players=['','p2:'].map(pre=>{
 const k=pre+'palabra.quest.',a=JSON.parse(localStorage[k+'save.v1']||'{}'),m=Object.values(JSON.parse(localStorage[k+'mastery.v1']||'{}')),e=JSON.parse(localStorage[k+'engage.v1']||'{}')
 return [a.coins,m.reduce((n,v)=>n+v.right,0),m.reduce((n,v)=>n+v.wrong,0),Object.values(a.stars||{}).reduce((a,b)=>a+b,0),e.milesTotal||0]
 })
 return {at:Date.now(),screen:document.body.dataset.screen,active:localStorage['familia.who'],shown:q.save().coins,players,overlay:!!document.querySelector('[data-solution]'),held:[...q.engine.dpadHeld],touch:s?.ptr?.down,play:s?[s.def.id,s.correct,s.wrong,s.progress,s.correcting,Math.round(s.t*100)]:null}
 })
}
async function switchTo(p,i){
 if(!await p.locator('[data-player="'+i+'"]').isVisible()){
 if(await p.locator('[data-who]').isVisible())await p.locator('[data-who]').tap()
 else{await open(p,'settings');await p.locator('[data-people]').tap()}
 }
 await p.locator('[data-player="'+i+'"]').tap()
 await p.waitForFunction(id=>window.__quest&&localStorage['familia.who']===String(id)&&!document.querySelector('[data-players]')&&__quest.save().coins===JSON.parse(localStorage[(id===1?'':'p2:')+'palabra.quest.save.v1']).coins,i,{timeout:17000})
 await sleep(p,1050)
}
async function run(engine,mode,delay){
 const r={engine,delay,mode,events:[],requests:{voice:0,picture:0},errors:[]},c=await launch(engine,engine,'')
 const events=[]
 try{
 await media(c,events)
 let count=false
 await c.route(/\/(voice-clips|pictos)\//,async route=>{
 if(count){const k=route.request().url().includes('/voice-clips/')?'voice':'picture'
 r.requests[k]++
 if(delay)await new Promise(f=>setTimeout(f,k==='picture'?Math.floor(delay*.75):delay))
 }
 await route.continue().catch(()=>{})
 })
 const p=await visit(c.pages()[0]);p.on('pageerror',e=>r.errors.push(e.message.slice(0,90)))
 await seedPair(p);await p.touchscreen.tap(3,3)
 events.length=0;count=true;r.before=await data(p)
 await boot(p,'bandejas',1,4129);await sleep(p,mode==='switch'?250:1180)
 r.ready=await data(p);r.word=await p.locator('[data-ask]').first().innerText({timeout:2300}).catch(()=>'')
 if(!engine&&delay!==360)await shot(p,'initial-'+mode+delay)
 if(mode==='switch'){
 await p.locator('[aria-label=Salir]').tap()
 await p.waitForFunction(()=>document.body.dataset.screen==='hub')
 r.exit=await data(p)
 await switchTo(p,2);r.switched=await data(p)
 }else if(mode==='miss'){
 await p.touchscreen.tap(270,373);await sleep(p,210)
 r.pressed=await data(p)
 await p.setViewportSize(size(3));await p.touchscreen.tap(270,300)
 await sleep(p,400);r.turned=await data(p)
 await p.setViewportSize(size(0))
 await p.locator('[data-solution]').waitFor({state:'hidden',timeout:9000})
 await sleep(p,700);r.recovered=await data(p)
 await p.touchscreen.tap(90,373);await sleep(p,1250)
 r.retried=await data(p)
 }else{
 await p.touchscreen.tap(90,373);await p.touchscreen.tap(90,373)
 r.pressed=await data(p)
 await p.setViewportSize(size(3));await sleep(p,150);await p.setViewportSize(size(0))
 }
 count=false;await sleep(p,2800);r.late=await data(p)
 r.events=events.slice(0,30)
 await p.reload();await p.waitForFunction(()=>window.__quest||document.querySelector('[data-players]'),null,{timeout:16000})
 if(await p.locator('[data-players]').isVisible()){
 r.chooser=await p.locator('[data-player]').count()
 await switchTo(p,mode==='switch'?2:1)
 }
 await sleep(p,700);r.reopen=await data(p)
 }catch(e){r.error=e.message.slice(0,150);await c.pages()[0]?.screenshot({path:'/tmp/p2-race-'+mode+'.png'}).catch(()=>{})}
 finally{await c.close()}
 return r
}
module.exports={seedPair,data,switchTo,media}
if(require.main===module)(async()=>{
 const rows=[]
 for(const mode of (process.env.MODES||'switch,miss,double').split(','))for(const [engine,delay] of [[0,0],[0,360],[0,1850],...(mode==='switch'?[[1,1850]]:[])]){
 const r=await run(engine,mode,delay);rows.push(r);save(process.env.OUTPUT||'races',rows)
 console.log(mode,engine,delay,r.error||'',r.requests,r.ready?.screen,r.late?.play?.slice(1,5),r.late?.active,r.events.length)
 if(rows.filter(x=>x.mode===mode&&x.error).length>=2)break
 }
})()
