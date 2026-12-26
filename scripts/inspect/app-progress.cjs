// Existing, partial and complete profiles must land on the right step, without earning anything by looking.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function check(engine){
 const b=await engine.launch(),errors=[]
 try{
  const p=await b.newPage({viewport:sizes[0],hasTouch:true,isMobile:true})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.QUEST_URL)
  await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{sessionStorage.ids=JSON.stringify(__quest.words.map(w=>w.id))})
  await p.addInitScript(()=>{
   const count=+sessionStorage.used, ids=JSON.parse(sessionStorage.ids)
   const record={right:3,wrong:0,box:2,streak:2,lapses:0,last:1,due:1}
   const all=Object.fromEntries(ids.slice(0,count).map(id=>[id,record]))
   if(count===2500)for(const id of ids.slice(count,count+8))all[id]={...record,box:0,right:0,wrong:2,lapses:1}
   localStorage['palabra.quest.mastery.v1']=JSON.stringify(all)
  })
  const root=p.locator('[data-journey=progress]'),back=root.locator('[data-close]')
  for(const [n,level] of [[0,'A0'],[300,'A1'],[1500,'A2'],[2500,'B1'],[5000,'B2']]){
   await p.evaluate(n=>sessionStorage.used=n,n)
   await p.reload()
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(n=>{
    const q=__quest
    q.save().gender=n?'girl':'boy';q.save().exams=n?['A0']:[]
    q.hub();q.closeAll();q.engage('camino')
   },n)
   await root.waitFor()
   const snapshot=await p.evaluate(()=>localStorage['palabra.quest.mastery.v1'])
   for(const viewport of sizes){
    await p.setViewportSize(viewport)
    await p.waitForTimeout(300)
    assert.equal(await root.locator('[aria-current=step]').getAttribute('data-band'),level)
    assert.equal(await root.locator('[data-units] [role=progressbar]').getAttribute('aria-valuenow'),String(n))
    assert.equal(await root.locator('.pal-next').count(),1)
    assert.ok(await root.locator('[data-climb] canvas').evaluate(el=>{
     const r=el.getBoundingClientRect()
     return r.left>=0&&r.right<=innerWidth&&r.top>0&&r.bottom<innerHeight&&el===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    }))
    if(n===2500){
     await root.locator('[data-practice]').tap()
     const cards=root.locator('button[data-line]:not(header button)')
     assert.equal(await cards.count(),8)
     await cards.last().tap()
     await back.tap()
    }
    if(n===0||n===5000){
     await root.locator('[data-units]').tap()
     assert.ok(await root.locator('[data-unit]').count()>=33)
     await root.locator('[data-unit]').last().tap()
     await back.tap()
    }
   }
   await back.tap()
   await root.waitFor({state:'detached'})
   assert.equal(await p.evaluate(()=>localStorage['palabra.quest.mastery.v1']),snapshot)
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),'10 progress layouts, all levels, weak words and save OK')
 }finally{await b.close()}
}
;(async()=>{await check(chromium);await check(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
