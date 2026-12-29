// Directly enter each early station. Play its actual games with the diagnostic controller.
// The separate arrival strip uses win() for the transition and never counts as traversal.
const fs=require('fs'),{webkit}=require('playwright'),F=require('../family-year.cjs')
const dir=__dirname+'/.work/early/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await webkit.launch(),rows=[]
 try{
 for(const o of 'pl'){
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:o==='p'?{width:375,height:560}:{width:667,height:300},serviceWorkers:'block'})
 p.setDefaultTimeout(4800)
 const run=async ms=>p.evaluate(t=>fam.run(t),ms)
 const shot=async name=>{await run(450);await p.waitForTimeout(75);await p.screenshot({path:dir+o+'-'+name+'.jpg',quality:80,timeout:8200})}
 const until=async fn=>{for(let i=0;i<80;i++){if(await p.evaluate(fn))return;await run(280);await p.waitForTimeout(35)}throw Error('Not ready '+fn)}
 const click=async sel=>{await p.evaluate(sel=>document.querySelector(sel)?.click(),sel);await run(300)}
 await p.addInitScript(F.hands,F.VOICES)
 await p.goto(process.env.QUEST_URL,{waitUntil:'domcontentloaded',timeout:20000})
 for(let j=0;j<200&&!await p.evaluate(()=>!!window.__quest);j++)await p.waitForTimeout(50)
 await p.evaluate(F.mind,{err:.24,slip:.018,keep:.8})
 const home=async i=>{
  await p.evaluate(([i,o])=>{const q=__quest;q.fresh(i);q.save().gender=o==='p'?'girl':'boy';q.save().basics=1;q.closeAll();q.hub()},[i,o])
  await run(650);await p.evaluate(()=>__quest.closeAll());await run(210)
 }
 const chest=async key=>{
  if(await p.evaluate(()=>!!document.querySelector('[aria-label=Abrir]'))){
   await shot(key+'-1chest');await click('[aria-label=Abrir]');await run(1250)
   await shot(key+'-2inside');await p.evaluate(()=>[...document.querySelectorAll('[data-stage=chest] button')].find(e=>e.textContent.includes('Genial'))?.click());await run(400)
  }
  await run(1300);await shot(key+'-3result')
 }
 for(let i=0;i<3;i++){
  await home(i)
  await p.evaluate(i=>__quest.openStation(i),i);await run(770)
  const games=await p.evaluate(()=>Array.from(document.querySelectorAll('[data-game]'),e=>e.dataset.game))
  await shot(i+'-games')
  for(const id of games){
    const row={o,station:i+1,id};rows.push(row)
    try{
    await home(i)
    await p.evaluate(id=>{if(id==='aventura')__quest.pickLevel(0,0);else __quest.play(id,undefined,undefined,1)},id)
    await until(()=>__quest.ready()&&!!__quest.session())
    await shot(i+'-'+id+'-0play')
    await p.evaluate(()=>{fam.fresh();cancelAnimationFrame(__quest.engine.raf);fam.open=()=>{};family.done(Infinity)})
    const result=await p.evaluate(F.play,{id,level:1,test:'A',fresh:true})
    delete result.state;Object.assign(row,result)
    await p.evaluate(()=>{const e=__quest.engine;e.raf=0;e.start()})
    await run(3900)
    await chest(i+'-'+id)
    }catch(e){row.error=e.message.slice(0,150);await shot(i+'-'+id+'-error')}
    console.log(o,i,id,row.ended,row.win,row.error||'')
    fs.writeFileSync(dir+'trace.json',JSON.stringify(rows))
  }
  if(i<2){
   const key=i+'-arrival'
   try{
    await home(i)
    await p.evaluate(i=>{window.__path=undefined;__quest.path(i)},i)
    await until(()=>!!window.__path?.win)
    await p.evaluate(()=>__path.win());await run(3300);await chest(key)
    await click('[data-stage=result] .pal-next');await run(4300);await shot(key+'-4back')
    await click('.pal-next');await run(950);await shot(key+'-5lesson')
   }catch(e){console.log(key,e.message.slice(0,110))}
  }
 }
 await p.close()
 }
 }finally{await b.close()}
})()
