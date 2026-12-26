const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict')
const sizes=[{width:393,height:750},{width:741,height:323}]
async function test(engine){
 const b=await engine.launch()
 try{
  for(const size of sizes){
   const p=await b.newPage({viewport:size,isMobile:true,hasTouch:true})
   p.setDefaultTimeout(10000)
   await p.goto(process.env.QUEST_URL)
   await p.waitForFunction(()=>window.__quest)
   await p.evaluate(()=>{__quest.fresh(0);__quest.hub()})
   await p.waitForTimeout(550)
   const open=coins=>p.evaluate(coins=>{const q=__quest;q.closeAll();q.save().coins=coins;q.engage('bakery')},coins)
   const check=async(coins,bag)=>assert.deepEqual(await p.evaluate(()=>{const s=__quest.save();return [s.coins,s.bag||[]]}),[coins,bag])
   await open(0)
   await p.locator('[data-buy=pan]').tap()
   await check(0,[])
   await p.locator('[data-packed]').tap()
   await open(35)
   const bag=[]
   for(const [id,left] of [['pan',25],['miel',15],['queso',0]]){
    await p.locator('[data-food='+id+'] [data-line]').tap()
    await check(left+(id==='queso'?15:10),bag)
    const buy=p.locator('[data-buy='+id+']')
    await buy.evaluate(el=>{for(let i=0;i<6;i++)el.click()})
    bag.push(id)
    await check(left,bag)
    await buy.waitFor({state:'detached'})
    if(id==='miel')await p.setViewportSize(sizes[1-sizes.indexOf(size)])
   }
   await p.locator('[data-packed]').tap()
   await p.reload()
   await p.waitForFunction(()=>window.__quest)
   await check(0,bag)
   const play=async()=>{
    await p.evaluate(()=>{__quest.closeAll();__quest.play('parejas')})
    await p.waitForFunction(()=>__quest.session()?.def.id==='parejas')
    return p.evaluate(()=>{const g=__quest.session();return [g.maxLives,g.hintsLeft,g.shield]})
   }
   const fed=await play()
   await check(0,[])
   await p.reload()
   await p.waitForFunction(()=>window.__quest)
   const normal=await play()
   assert.deepEqual(fed,normal.map(v=>v+1))
   console.log(engine.name(),size.width,fed,normal)
   await p.close()
  }
 }finally{await b.close()}
}
;(async()=>{await test(chromium);await test(webkit)})().catch(e=>{console.error(e);process.exitCode=1})
