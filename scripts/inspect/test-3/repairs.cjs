// Fresh disposable profiles. Diagnostic scene entry, visible interactions within the scene.
const fs=require('fs'),pw=require('playwright'),assert=require('node:assert/strict')
const dir=__dirname+'/.work/after/'
fs.mkdirSync(dir,{recursive:true})
async function check(p,key){
 const wait=ms=>p.waitForTimeout(ms),el=s=>p.locator(s).last()
 const tap=async s=>{await el(s).tap();await wait(95)}
 const shot=async name=>{await wait(290);await p.screenshot({path:dir+key+'-'+name+'.jpg',quality:88})}
 const open=async(k,v)=>{await p.evaluate(()=>__quest.closeAll());await wait(100);await p.evaluate(([k,v])=>__quest.engage(k,v),[k,v]);await wait(300)}
 const hub=async()=>{await p.evaluate(()=>{const q=__quest;q.closeAll();q.save().basics=1;q.hub()});await wait(250)}
 const fits=async s=>{const bad=await p.locator(s).evaluateAll(items=>items.filter(a=>{
  const r=a.getBoundingClientRect(),b=a.lastElementChild.getBoundingClientRect()
  return b.bottom>r.bottom+1||b.right>r.right+1||r.width<1||r.height<1
 }).map(a=>a.dataset.option||a.dataset.animal||a.tagName))
 assert.deepEqual(bad,[],key+' '+s+JSON.stringify(bad))}
 await p.goto(process.env.QUEST_URL,{timeout:25000})
 await p.waitForFunction(()=>window.__quest,null,{timeout:25000})
 await p.evaluate(()=>__quest.fresh(1));await hub()
 if(process.argv.includes('family')){
  await open('settings');await shot('settings');await fits('[data-option]')
  await tap('[data-option=pad]');await tap('[data-option=speed]')
  await fits('[data-option]');await tap('[data-people]');await tap('[data-player=new]')
  await shot('animals');assert.ok(await p.locator('[data-animal]').count()>=6);await fits('[data-animal]')
  await tap('[data-players] [data-close]');await tap('[data-players] [data-close]')
  await hub();await open('parent')
  const digits=async v=>{for(const x of String(v))await tap('[data-key="'+x+'"]')}
  const sum=async()=> (await el('[data-sum]').innerText()).match(/\d+/g).reduce((a,b)=>a*b,1)
  await digits('0'.repeat(String(await sum()).length));await shot('wrong')
  assert.match(await el('[role=alert]').innerText(),/≠/)
  await digits(await sum());await digits(Math.floor(Math.random()*9000)+1000)
  for(const all of [false,true]){
   await tap('button:has-text("Borrar '+(all?'todo':'progreso')+'")');await shot(all?'erase':'reset')
   assert.match(await el('dialog').innerText(),all?/y copias/:/solo el progreso/)
   assert.ok(await el('dialog button:last-child').evaluate(a=>a.getBoundingClientRect().bottom<=innerHeight))
   await tap('dialog button:has-text("Volver")')
   await p.waitForSelector('dialog',{state:'hidden'})
  }
 }
}
;(async()=>{
 let failed=false
 for(const [kind,views] of [['webkit',[[375,560],[667,300],[430,850],[932,380]]],['chromium',[[360,590],[640,320]]]]){
  const b=await pw[kind].launch(kind==='chromium'?{executablePath:process.env.CHROME||'/usr/bin/chromium'}:{})
  try{for(const [width,height] of views){
   if(process.env.WIDTHS&&!process.env.WIDTHS.split(',').includes(String(width)))continue
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width,height},serviceWorkers:'block'})
   p.setDefaultTimeout(4200)
   p.on('pageerror',e=>{failed=true;console.error(e.message.slice(0,125))})
   try{await check(p,width); console.log(kind,width,'OK')}catch(e){failed=true;console.log(width,e.stack.slice(0,480));await p.screenshot({path:dir+width+'-fail.jpg'})}
   finally{await p.context().close()}
  }}finally{await b.close()}
 }
 if(failed)process.exitCode=1
})()
