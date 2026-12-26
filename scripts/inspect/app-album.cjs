// One ink purchase, rapid repeat taps, and the original card after rotating and reopening.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}],key='palabra.quest.engage.v1'
async function test(engine){
 const b=await engine.launch()
 try{
  for(const size of sizes){
   const p=await b.newPage({viewport:size,hasTouch:true,isMobile:true})
   p.setDefaultTimeout(12000)
   await p.addInitScript(key=>{
    if(!localStorage[key])localStorage[key]=JSON.stringify({v:1,words:{},ink:10})
   },key)
   const album=async()=>{
    await p.goto(process.env.QUEST_URL)
    await p.waitForFunction(()=>window.__quest)
    await p.evaluate(()=>{__quest.closeAll();__quest.hub()})
    await p.waitForTimeout(480)
    await p.evaluate(()=>{__quest.closeAll();__quest.setRoute(0);__quest.engage('album')})
   }
   await album()
   await p.locator('[data-craft]').first().waitFor()
   const more=p.locator('[data-more-cards]')
   await more.tap()
   const fit=async()=>assert.ok(await p.locator('[data-craft],[data-collected],[data-preview]').evaluateAll(els=>els.length&&els.every(e=>{
    const r=e.getBoundingClientRect()
    return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2
   })),'album overflow')
   await fit()
   await p.locator('[data-craft]').first().evaluate(e=>{for(let i=0;i<8;i++)e.click()})
   const card=p.locator('[data-collected]')
   await card.waitFor()
   const word=await card.innerText()
   await p.setViewportSize(sizes[1-sizes.indexOf(size)])
   await p.waitForTimeout(850)
   await fit()
   await album()
   assert.equal(await card.innerText(),word)
   const data=await p.evaluate(k=>JSON.parse(localStorage[k]),key)
   assert.equal(data.ink,0)
   assert.equal(Object.values(data.words).filter(w=>w.col).length,1)
   await fit()
   console.log(engine.name(),size.width,word,'pass')
   await p.close()
  }
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
