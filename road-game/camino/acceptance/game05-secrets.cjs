const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const scenario=process.argv[2]||'shortcut'
assert(['shortcut','backtrack','clock'].includes(scenario))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(5,{mobile:true})
 const output=path.join(__dirname,'evidence','05-secrets-'+scenario+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg,timeout=26000)=>page.waitForFunction(fn,arg,{timeout})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,scenario,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function moveTo(x){
  const current=(await read()).state
  const forward=current.x<x
  const flipped=current.track===-1&&current.x<10||!current.track
  const key=forward!==flipped?'d':'a'
  await keys.down(key)
  try{
   await wait(({x,forward})=>{
    const at=window.readAcceptanceState().state.x
    return forward?at>=x:at<=x
   },{x,forward})
  }finally{await keys.up(key)}
 }
 async function commonStart(){
  await moveTo(3.62)
  await wait(()=>{
   const s=window.readAcceptanceState().state
   return Math.sin(s.t*4)>.45&&Math.abs(4+.7*Math.sin(s.t*3)-s.x)<.7
  })
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.arm)
  await moveTo(7.72)
  await keys.press('Space')
  await keys.down('a')
  await wait(()=>window.readAcceptanceState().state.track===2)
  await keys.up('a')
  await moveTo(10.46)
  await wait(()=>window.readAcceptanceState().state.y===0)
 }
 try{
  if(scenario==='clock'){
   const first=await capture('ninety-seconds-at-fork',true)
   assert(first.state.left>89)
   await wait(()=>window.readAcceptanceState().state.closed>0,null,120000)
   const expired=await capture('time-expired-gate-closed',true)
   assert(expired.state.t>=90&&expired.state.deaths===1)
   await wait(()=>window.readAcceptanceState().state.closed<=0)
   const reset=await capture('gate-race-restarts-at-fork',true)
   assert(reset.state.x===0&&reset.state.left>=89)
   return
  }
  await commonStart()
  if(scenario==='backtrack'){
   await page.locator('#jumpKey').tap()
   const front=await capture('pit-front-does-not-award-gem',true)
   assert(!front.state.gem)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await moveTo(11)
   await keys.press('s')
   await moveTo(14)
   await keys.press('s')
   await wait(()=>window.readAcceptanceState().state.plug)
   await moveTo(10.5)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await page.locator('#jumpKey').tap()
   const gem=await capture('far-side-pit-awards-gem',true)
   assert(gem.state.gem&&gem.game.shards===front.game.shards+1)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await page.locator('#jumpKey').tap()
   const repeated=await capture('pit-cannot-pay-twice')
   assert.equal(repeated.game.shards,gem.game.shards)
   return
  }
  const before=await capture('approached-atajo')
  await keys.press('Space')
  await moveTo(12.13)
  const opened=await capture('collapsing-bridge-starts',true)
  assert(opened.state.bridge>0)
  await wait(deaths=>window.readAcceptanceState().state.deaths>deaths,before.state.deaths)
  const fell=await capture('lingering-breaks-bridge',true)
  assert.equal(fell.state.x,0)
  await commonStart()
  await keys.press('Space')
  await keys.down('d')
  try{
   await wait(()=>window.readAcceptanceState().state.x>=23)
  }finally{await keys.up('d')}
  const landed=await capture('atajo-skips-to-late-section',true)
  assert(!landed.state.pack&&landed.state.cut)
  assert.equal(landed.state.deaths,fell.state.deaths)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
