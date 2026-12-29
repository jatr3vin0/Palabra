// Confirm actual touch routing in the clipped overlap, twice in clean contexts.
const {chromium}=require('playwright'),fs=require('fs')
const dir=__dirname+'/.work/edge/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'}),rows=[]
 try{
 for(let pass=1;pass<=2;pass++){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:640,height:320},serviceWorkers:'block'})
 p.setDefaultTimeout(5500)
 await p.goto(process.env.QUEST_URL,{timeout:24000})
 await p.waitForFunction(()=>!!window.__quest,null,{timeout:17000})
 await p.evaluate(()=>{__quest.fresh(3);__quest.hub()})
 const wait=n=>p.waitForTimeout(n)
 await wait(450)
 for(const id of ['adivina','ahorcado','crucigrama','frases']){
  const r={pass,id};rows.push(r)
  try{
   await p.evaluate(id=>{__quest.closeAll();__quest.play(id,undefined,undefined,1)},id)
   await wait(id==='frases'?5600:800)
   await p.locator('#pal-help').tap()
   await wait(510)
   await p.locator('[data-help] [data-speed=practice]').tap()
   await wait(250)
   const pace=()=>p.evaluate(()=>document.body.dataset.palSpeed)
   const last=p.locator('[data-how]').last(),box=await last.boundingBox()
   r.before=await pace()
   const x=box.x+box.width-9,y=box.y+box.height/2
   r.target=await p.evaluate(([x,y])=>{const el=document.elementFromPoint(x,y)?.closest('button');return el?.dataset.speed||el?.dataset.how},[x,y])
   await p.touchscreen.tap(x,y);await wait(250);r.after=await pace()
   await p.screenshot({path:dir+'l-'+pass+'-'+id+'.jpg',quality:84})
   await p.touchscreen.tap(box.x+box.width/2,y);await wait(300)
   r.middle=await last.evaluate(el=>el.className.includes('amber-100'))
   await p.locator('[data-help] [aria-label=Seguir]').tap()
   await wait(120)
  }catch(e){r.error=e.message.split('\n')[0]}
  await p.evaluate(()=>{__quest.closeAll();__quest.hub()});await wait(530)
  fs.writeFileSync(dir+'trace.json',JSON.stringify(rows));console.log(pass,id,r.before,r.target,r.after,r.middle,r.error||'')
 }
 await p.close()
 }
 }finally{await b.close()}
})()
