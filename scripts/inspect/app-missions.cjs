const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function check(engine){
 const b=await engine.launch(),errors=[]
 try{
  const p=await b.newPage({viewport:sizes[0],isMobile:true,hasTouch:true})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{__quest.fresh(0);__quest.hub()})
  await p.waitForTimeout(350)
  await p.evaluate(()=>{__quest.closeAll();__quest.engage('missions')})
  const root=p.locator('[data-journey=missions]'),preview=root.locator('[data-preview]')
  await preview.waitFor()
  const testLayout=async()=>{
   await p.waitForTimeout(200)
   const bad=await root.evaluate(page=>[...page.querySelectorAll('button')].filter(el=>{
    const r=el.getBoundingClientRect()
    return Math.min(r.width,r.height)<40||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||
     !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }).map(e=>e.ariaLabel||e.innerText))
   assert.deepEqual(bad,[])
   assert.equal(await root.locator('.pal-next').count(),1)
   assert.equal(await root.locator('[data-mission][aria-pressed=true]').count(),1)
  }
  const games=new Set(),options=new Set()
  for(let page=0;page<5;page++){
   await testLayout()
   const rows=await root.evaluate(async panel=>{
    const seen=[]
    for(const button of panel.querySelectorAll('[data-mission]')){
     button.click()
     await new Promise(r=>requestAnimationFrame(r))
     const choices=[...panel.querySelectorAll('[data-topic]')].map(el=>el.dataset.topic)
     seen.push([button.dataset.mission,...choices])
    }
    return seen
   })
   for(const [game,...packs] of rows){
    games.add(game)
    assert.ok(packs.length===4 || game==='bandejas:libre')
    for(const id of packs.length?packs:[game])options.add(id)
   }
   const selected=await preview.getAttribute('data-preview')
   await p.setViewportSize(sizes[(page+1)%2])
   await testLayout()
   assert.equal(await preview.getAttribute('data-preview'),selected)
   await root.locator('[data-mission-next]').tap()
  }
  assert.equal(games.size,55)
  assert.equal(options.size,217)
  for(const [mode,count] of [[1,7],[2,5]]){
   await root.locator('[data-mode="'+mode+'"]').tap()
   assert.equal(await root.locator('[data-mission]').count(),count)
   for(const viewport of sizes){await p.setViewportSize(viewport);await testLayout()}
  }
  await root.locator('[data-mission="oficial:A1"]').tap()
  await root.locator('.pal-next').tap()
  await p.waitForFunction(()=>__quest.session()?.def?.id==='examen_a1')
  assert.equal(await p.evaluate(()=>__quest.route()),0)
  assert.deepEqual(errors,[])
  console.log(engine.name(),options.size,'missions, reviews, exams and rotation OK')
 }finally{await b.close()}
}
;(async()=>{await check(chromium);await check(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
