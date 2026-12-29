// Targeted WebKit checks with real layout time, at rest, independent of the animation frames on the sheets.
const fs=require('fs'),{webkit}=require('playwright')
const dir=__dirname+'/.work/verify/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const {execFileSync}=require('child_process')
 if(!process.env.CHECK_ONLY)for(const args of [['retry.cjs'],['checks.cjs','app-station']]){
  try{execFileSync(process.execPath,[__dirname+'/'+args[0],...args.slice(1)],{env:{...process.env,RESUME:'1',CITY:'1'},stdio:'inherit'})}
  catch(e){console.log('check again',args[0],e.status)}
 }
 if(process.env.CHECK_ONLY&&!process.env.NO_EXAMS){
  try{execFileSync(process.execPath,[__dirname+'/papers.cjs'],{env:{...process.env,PARTIAL:'1'},stdio:'inherit'})}catch(e){console.log('partial',e.status)}
 }
 const b=await webkit.launch()
 try{
 if(!process.env.CHECK_ONLY)await require("./rotate.cjs")(b).catch(e=>console.log(e.message.slice(0,160)))
 if(!process.env.CHECK_ONLY)await require("./settled.cjs")(b).catch(e=>console.log(e.message.slice(0,160)))
 for(let pass=1;pass<=2;pass++){
 const p=await b.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block',viewport:{width:375,height:560}})
 const log={pass,sizes:[],errors:[]}
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>log.errors.push(e.message.slice(0,125)))
 const wait=ms=>p.waitForTimeout(ms)
 await require('../road-match.cjs')(p)
 await p.goto(process.env.QUEST_URL,{timeout:22000})
 await p.waitForFunction(()=>!!window.__quest,null,{timeout:18000})
 const shot=async(o,id)=>p.screenshot({path:dir+o+'-'+pass+'-'+id+'.jpg',quality:80,timeout:8000})
 const touch=async sel=>{
  const z=p.locator(sel).first();await z.waitFor()
  const r=await z.boundingBox()
  await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(250)
 }
 const open=async a=>{await p.evaluate(a=>{__quest.closeAll();__quest.engage(a)},a);await wait(1050)}
 try{
 await p.evaluate(()=>{const q=__quest;q.fresh(1);q.hub();q.closeAll()});await wait(580)
 for(const [o,width,height] of [['p',375,560],['l',667,300],['x',430,790],['b',360,640]]){
  await p.setViewportSize({width,height});await wait(400)
  const row={o,width,height};log.sizes.push(row)
  const measure=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].map(e=>{
    const r=e.getBoundingClientRect(),t=document.createTreeWalker(e,NodeFilter.SHOW_TEXT)
    const values=[];let n
    while(n=t.nextNode()){if(!n.textContent.trim())continue
      const range=new Range();range.selectNode(n)
      const q=range.getBoundingClientRect()
      values.push([Math.round(q.top-r.top),Math.round(q.bottom-r.bottom)])
    }
    return [e.dataset.option||e.dataset.animal,Math.round(r.height),values]
  }),sel)
  await open('settings');await shot(o,'options')
  row.options=await measure('[data-option]')
  await touch('[data-people]');await touch('[data-player=new]');await wait(920)
  await shot(o,'animals');row.animals=await measure('[data-animal]')
  await touch('[data-players] [data-close]');await touch('[data-players] [data-close]')
  if(o==='x')await p.setViewportSize({width:860,height:370})
  await open('chest')
  await wait(650)
  await touch('[aria-label=Abrir]');await wait(1580)
  row.chest=await p.locator('[data-stage=chest] button:has-text("Genial")').count()
  await shot(o==='x'?'a':o,'chest')
  if(row.chest)await touch('[data-stage=chest] button:has-text("Genial")')
  await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await wait(530)
  if(!['p','l'].includes(o))continue
  await p.evaluate(()=>{const q=__quest;q.setRoute(40);q.save().stops=Object.fromEntries(q.stations.map(s=>[s.id,3]))})
  await open('camino');await shot(o,'progress');await touch('[data-units]');await wait(700);await shot(o,'levels')
  await open('world')
  await p.locator('[data-place="1"]').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await wait(470)
  await touch('[data-place="1"]');await wait(820)
  await shot(o,'old')
  row.before=await p.evaluate(()=>{const e=document.querySelector('[aria-label="¡Vamos!"]');if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]})
  if(row.before){await touch('[aria-label="¡Vamos!"]');await wait(5100);await shot(o,'return')}
  row.after=await p.evaluate(()=>[!!document.querySelector('[data-place]'),document.body.dataset.screen,__quest.route(),__quest.scene()?.dbg?.()?.at,document.querySelector('[data-station-id]')?.dataset.stationId])
 }
 await p.setViewportSize({width:375,height:560})
 await p.evaluate(()=>{const q=__quest;q.fresh(0);q.save().basics=1;q.closeAll();q.path(0)})
 await p.waitForFunction(()=>!!window.__path?.run&&!__path.run.state().busy,null,{timeout:24000})
 const pos=()=>p.evaluate(()=>{const r=__path.run,d=r.debug().s;return [d.n,d.x,d.z,r.state().press,r.state().picking]})
 log.points=[]
 await wait(1100)
 const z=p.locator('[data-path] [aria-label=Izquierda]').first()
 await z.waitFor()
 const r=await z.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 log.pad=await z.evaluate(e=>[e.getAttribute('role'),e.tabIndex])
 log.points.push(await pos());await shot('p','road')
 for(let i=0;i<6;i++)await p.touchscreen.tap(x,y)
 await wait(200);log.points.push(await pos());await shot('p','taps')
 await p.mouse.move(x,y);await p.mouse.down();await wait(1000);await p.mouse.up()
 log.points.push(await pos());await shot('p','hold')
 }catch(e){log.errors.push(e.message.slice(0,180));await shot('p','error')}
 fs.writeFileSync(dir+'pass'+pass+'.json',JSON.stringify(log))
 console.log(pass,log.points,log.errors)
 await p.close()
 }
 }finally{await b.close()}
})()
