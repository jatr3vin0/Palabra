// Rotate at the first level, world boundaries, midway and after the final win.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function test(engine){
 const b=await engine.launch(),errors=[]
 try{
  const p=await b.newPage({viewport:sizes[0],isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{__quest.save().gender='boy';__quest.closeAll();__quest.hub()})
  const page=p.locator('[data-adventure]'),primary=page.locator('.pal-next')
  for(const done of [0,3,4,15,31,32]){
   await p.evaluate(n=>{
    __quest.save().lv=Object.fromEntries(Array.from({length:n},(_,i)=>[Math.floor(i/4)+'-'+i%4,2]))
    __quest.launch('aventura')
   },done)
   await primary.waitFor()
   assert.equal(await page.locator('[data-adventure-level]').count(),32)
   assert.equal(await page.locator('[data-adventure-level]:enabled').count(),Math.min(done+1,32))
   assert.equal(await primary.getAttribute('data-adventure-level'),String(Math.min(done,31)))
   for(const viewport of sizes){
    await p.setViewportSize(viewport)
    await p.waitForFunction(()=>[...document.querySelectorAll('[data-adventure] section>img')].every(i=>i.naturalWidth))
    await p.waitForTimeout(250)
    assert.ok(await primary.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return r.width>=44&&r.height>=44&&r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }),engine.name()+' '+done+' '+viewport.width)
   }
   if(done===32||done===3){
    await page.locator('section:has(.pal-next) [data-line]').tap()
    await primary.tap()
    assert.equal(await page.count(),1,'let the name finish')
   }
   if(done===32){
    await p.waitForFunction(()=>document.querySelector('[data-meet]')||__quest.session())
   }else await page.locator('[aria-label=Volver]').tap()
   await page.waitFor({state:'detached'})
   if(done===3){
    await p.waitForTimeout(1500)
    assert.equal(await p.locator('[data-meet]').count(),0,'Back must cancel queued play')
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'12 level layouts passed')
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
