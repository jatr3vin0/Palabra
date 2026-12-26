// Isolated road finish for the transition only. The hour film uses actual road controls.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const tall={width:393,height:750},wide={width:741,height:323}
async function run(engine){
 const b=await engine.launch(),errors=[]
 try{
 for(const viewport of [tall,wide]){
  const p=await b.newPage({viewport,hasTouch:true,isMobile:true})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{const q=__quest;q.fresh(0);q.save().basics=1;q.hub();q.closeAll();q.path(0)})
  await p.waitForFunction(()=>window.__path?.win)
  await p.evaluate(()=>__path.win())
  await p.locator('[aria-label=Abrir]').tap()
  await p.locator('[data-stage=chest] button:has-text("Genial")').tap()
  await p.locator('[data-stage=result] .pal-next').tap()
  await p.waitForFunction(()=>document.body.dataset.screen==='hub')
  await p.setViewportSize(viewport===wide?tall:wide)
  await p.locator('.pal-next').waitFor()
  const at=await p.evaluate(()=>__quest.scene().dbg().at)
  assert.equal(at,1,'next lesson available before arrival')
  await p.locator('.pal-next').tap()
  await p.waitForFunction(()=>document.querySelector('[data-meet]'))
  await p.waitForTimeout(2100)
  assert.equal(await p.locator('[data-told]').count(),0)
  assert.equal(await p.evaluate(()=>__quest.route()),1)
  console.log(engine.name(),viewport.width,'pass')
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
;(async()=>{await run(chromium);await run(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
