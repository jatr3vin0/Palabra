// One page rotated in place with each outfit. Preview and empty-purse taps cannot change the save.
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const [,,dir,engine='webkit']=process.argv
async function run(){
 const b=await pw[engine].launch(),err=[]
 try{
  fs.mkdirSync(dir,{recursive:true})
  const p=await b.newPage({viewport:{width:393,height:750},hasTouch:true,isMobile:true})
  p.on('pageerror',e=>err.push(e.message))
  await p.goto(process.env.QUEST_URL);await p.waitForFunction(()=>window.__quest)
  await p.evaluate(()=>{__quest.hub();__quest.setRoute(19)})
  const slots=p.locator('[data-slot]')
  for(const who of ['boy','girl'])for(let tier=0;tier<=8;tier++){
    const before=await p.evaluate(([who,tier])=>{
      const q=__quest,s=q.save()
      s.gender=who;s.stage=1;s.coins=0
      s.gear=Object.fromEntries(['helmet','breastplate','belt','shoes','sword','shield'].map(k=>[k,tier]))
      q.engage('shop')
      return s.gear
    },[who,tier])
    await p.locator('[data-armory]').waitFor()
    assert.equal(await slots.count(),6)
    for(const o of ['p','l']){
      await p.setViewportSize(o==='p'?{width:393,height:750}:{width:741,height:323})
      await p.waitForTimeout(600)
      const ok=await slots.evaluateAll(els=>els.every(e=>{
        const r=e.getBoundingClientRect()
        return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }))
      assert.ok(ok,who+tier+o)
      await p.screenshot({path:dir+'/'+who+tier+o+'.jpg',quality:86})
    }
    await p.locator('[data-slot=sword]').tap()
    if(tier<8)await p.locator('[data-forge]').tap()
    const after=await p.evaluate(()=>[__quest.save().gear,__quest.save().coins])
    assert.deepEqual(after,[before,0])
    await p.locator('[data-armory] [data-close]').tap()
    await p.locator('[data-armory]').waitFor({state:'hidden'})
    console.log(who,tier,'OK')
  }
  assert.deepEqual(err,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
