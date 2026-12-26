// A partial lesson must survive reload without crediting any later cards.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
async function check(engine,viewport){
 const b=await engine.launch(),errors=[]
 try{
  const p=await b.newPage({viewport,isMobile:true,hasTouch:true})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  const exit=p.locator('[data-meet] [aria-label=Salir]'),skip=p.locator('[data-skip]'),card=p.locator('[data-word]')
  const known=()=>p.evaluate(()=>Object.keys(JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')).sort())
  async function road(basics){
   await p.evaluate(()=>{__quest.fresh(0);__quest.hub()})
   await p.waitForTimeout(350)
   await p.evaluate(n=>{__quest.closeAll();__quest.save().basics=n;__quest.road(0)},basics)
   await exit.waitFor()
  }
  await road(0)
  // Exercise the offending skip on older builds and the safe way out on current builds.
  if(await skip.count())await skip.tap()
  else{
   await p.locator('[data-meet=basics] [aria-label=derecha]').last().tap()
   await p.locator('[data-now=izquierda]').waitFor()
   await exit.tap()
  }
  await p.waitForTimeout(850)
  assert.deepEqual(await known(),['derecha'])
  assert.equal(await p.evaluate(()=>__quest.save().basics),0)
  assert.equal(await p.locator('[data-path]').count(),0)
  await road(1)
  await card.waitFor()
  const first=await card.getAttribute('data-word')
  await card.tap()
  await p.waitForFunction(w=>document.querySelector('[data-word]')?.dataset.word!==w,first)
  const second=await card.getAttribute('data-word')
  await exit.tap()
  await p.waitForTimeout(950)
  assert.deepEqual(await known(),[first])
  await p.reload()
  await p.waitForFunction(()=>window.__quest)
  assert.deepEqual(await known(),[first])
  await p.evaluate(()=>{__quest.closeAll();__quest.hub()})
  await p.waitForTimeout(300)
  await p.evaluate(()=>{__quest.closeAll();__quest.road(0)})
  await card.waitFor()
  assert.equal(await card.getAttribute('data-word'),second)
  const shown=[]
  while(await card.count()){
   const w=await card.getAttribute('data-word')
   assert.ok(!shown.includes(w)&&w!==first)
   shown.push(w)
   await card.tap()
   await p.waitForFunction(w=>document.querySelector('[data-word]')?.dataset.word!==w,w)
  }
  const quiz=p.locator('[data-meet=find]')
  await quiz.waitFor()
  assert.ok(shown.includes(await quiz.getAttribute('data-now')))
  for(const w of await quiz.locator('[data-find]').evaluateAll(els=>els.map(e=>e.dataset.find)))assert.ok(shown.includes(w),w)
  await p.waitForTimeout(750)
  assert.deepEqual(await known(),[first,...shown].sort())
  await exit.tap()
  await p.evaluate(()=>{__quest.closeAll();__quest.launch('parejas')})
  await card.waitFor()
  const gameCards=[]
  while(await card.count()){
   const w=await card.getAttribute('data-word')
   gameCards.push(w)
   assert.equal(await skip.count(),0)
   await card.tap()
   await p.waitForFunction(w=>document.querySelector('[data-word]')?.dataset.word!==w,w)
  }
  await quiz.waitFor()
  while(await quiz.count()){
   const w=await quiz.getAttribute('data-now')
   assert.ok(gameCards.includes(w),'unseen quiz prompt '+w)
   await quiz.locator('[data-find="'+w+'"]').tap()
   await p.waitForFunction(w=>document.querySelector('[data-meet=find]')?.dataset.now!==w,w)
  }
  await skip.waitFor()
  const before=await known()
  await skip.evaluate(el=>{el.click();el.click()})
  await p.waitForFunction(()=>!!__quest.session())
  await p.waitForTimeout(800)
  assert.deepEqual(await known(),before,'skipping instructions cannot mark words')
  assert.deepEqual(errors,[])
  console.log(engine.name(),viewport.width,'partial controls, reload, reintroduction, quiz, skip OK')
 }finally{await b.close()}
}
;(async()=>{
 for(const engine of [chromium,webkit])await Promise.all([{width:393,height:750},{width:741,height:323}].map(v=>check(engine,v)))
})().catch(e=>{console.error(e);process.exitCode=1})
