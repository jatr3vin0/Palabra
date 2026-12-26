// Never print last place. Ties, podium, nearby ghosts and parental controls must agree with the same board.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
async function check(engine){
 const b=await engine.launch(),errors=[]
 try{
  const sizes=[{width:393,height:750},{width:741,height:323}]
  const p=await b.newPage({viewport:sizes[0],isMobile:true,hasTouch:true})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errors.push(e.message))
  async function open(){
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(()=>{__quest.save().gender='girl';__quest.hub();__quest.closeAll();__quest.engage('league')})
   await p.locator('[data-journey=league]').waitFor()
  }
  await open()
  await p.waitForFunction(()=>JSON.parse(localStorage['palabra.quest.engage.v1']||'{}').league?.ghosts.length>0)
  await p.addInitScript(()=>{
   const key='palabra.quest.engage.v1', e=JSON.parse(localStorage[key]), mode=Number(sessionStorage.mode)
   e.parent.competition=mode!==0
   e.titles=['guardian','constante']
   e.weekPts.pts=100
   e.league.ghosts.forEach((g,i)=>g.pace=i<mode-1?10:0.1)
   localStorage[key]=JSON.stringify(e)
  })
  for(const pos of [1,4,10,0]){
   await p.evaluate(i=>sessionStorage.mode=String(i),pos)
   await open()
   for(const viewport of sizes){
    await p.setViewportSize(viewport)
    const play=p.locator('[data-journey=league] .pal-next')
    assert.equal(await play.count(),pos?1:0)
    if(!pos){assert.equal(await p.locator('[data-standing]').count(),0);continue}
    assert.equal(await p.locator('[data-my-score] [role=progressbar]').getAttribute('aria-valuenow'),'100')
    assert.deepEqual(await p.locator('[data-rank]').allTextContents(),pos===10?[]:['#'+pos])
    await p.locator('[data-standing]').tap()
    const names=await p.locator('[data-journey=league] [data-name]').allTextContents()
    assert.equal(names.length,new Set(names).size)
    assert.ok(names.length<=7)
    assert.equal(await p.locator('[data-line="Guardián de Palabras"]').count(),1)
    await p.locator('[data-standing]').tap()
    assert.ok(await play.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
   }
   await p.locator('[data-journey=league] [data-close]').tap()
   await p.locator('[data-journey=league]').waitFor({state:'detached'})
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'8 standings layouts passed')
 }finally{await b.close()}
}
;(async()=>{await check(chromium);await check(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
