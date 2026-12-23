const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'dodge'
assert(['dodge','hit'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(13,{mobile:true})
 const output=path.join(__dirname,'evidence','13.01-08-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room=0){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.085)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)
 }
 async function measureRun(label){
  await keys.down('d')
  let start,end
  try{
   start=await capture(label+'-running-start')
   await ticks(.31)
   end=await capture(label+'-running-end')
  }finally{await keys.up('d')}
  await ticks(.29)
  const released=await capture(label+'-after-release',true)
  return {speed:(end.state.x-start.state.x)/(end.state.t-start.state.t),drift:released.state.x-end.state.x}
 }
 async function jumpPeak(name){
  await wait(()=>window.readAcceptanceState().state.y===0)
  await keys.press('Space')
  await ticks(.12)
  await wait(()=>window.readAcceptanceState().state.v<=0)
  return capture(name,true)
 }
 async function act(){
  await page.locator('[data-key=ArrowDown]').tap()
  await ticks(.06)
 }
 try{
  let loaded,weak
  if(route==='dodge'){
   loaded=await measureRun('with-load')
   await go(1.93)
   const before=await read()
   weak=await jumpPeak('burdened-jump-cannot-reach-gracia')
   assert(weak.state.y<1.3&&weak.state.coins===before.state.coins)
   await go(3.25)
   const slope=await capture('sube-incline-after-release')
   await ticks(.72)
   const early=await capture('uphill-momentum-decays')
   await ticks(.38)
   const back=await capture('stopped-pilgrim-slips-downhill',true)
   assert(back.state.x<slope.state.x+.42&&back.state.x<early.state.x-.11)
   await go(3.62)
   await wait(()=>window.readAcceptanceState().state.y===0)
   for(let i=0;i<10;i++){
    const view=await read()
    if(view.state.msg.startsWith('Gruta'))break
    if(view.state.x<3.22)await go(3.65)
    await keys.press('Space')
    try{
     await page.waitForFunction(()=>window.readAcceptanceState().state.msg.startsWith('Gruta'),null,{timeout:850})
     break
    }catch(error){if(error.name!=='TimeoutError')throw error}
   }
   const opened=await capture('weighted-stomp-cracks-secret-floor',true)
   assert(opened.state.msg.startsWith('Gruta')&&opened.state.coins>=5)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await act()
   const secret=await capture('secret-gruta-rewards-pilgrim',true)
   assert.equal(secret.state.coins,opened.state.coins+4)
  }

  if(route==='hit'){
   await go(3.21)
   await keys.press('Space')
  }
  await go(route==='dodge'?7.12:7.83)
  await keys.down('s')
  try{
   await wait(()=>window.readAcceptanceState().cross.hold>.94)
   const held=await capture('resisting-in-cross-circle-partial-progress',true)
   assert(parseFloat(held.state.score.split(' · ')[1])>.85)
  }finally{await keys.up('s')}
  await ticks(.18)
  const reset=await capture('releasing-brace-resets-espera',true)
  assert(reset.state.score.endsWith('0.0'))
  await keys.down('s')
  try{await wait(()=>!window.readAcceptanceState().state.art)}
  finally{await keys.up('s')}
  await wait(()=>window.readAcceptanceState().state.score.startsWith('Libre'))
  const free=await capture('uninterrupted-cross-wait-releases-carga',route==='hit')
  assert(!free.state.art)
  if(route==='hit'){
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Cuidado!'))
   const cost=await capture('standing-in-path-of-carga-costs-heart',true)
   assert.equal(cost.cross.hearts,free.cross.hearts-1)
   await wait(()=>window.readAcceptanceState().cross.roll<0)
   await go(7.55)
   await keys.press('Space')
   await go(9.15)
   await capture('proceed-after-rolling-burden-hit',true)
   return
  }
  await keys.press('Space')
  await ticks(.79)
  const avoided=await capture('jump-dodges-rolling-carga',true)
  assert.equal(avoided.cross.hearts,free.cross.hearts)
  assert(avoided.state.y>1)
  assert(!avoided.state.msg.startsWith('¡Cuidado!'))
  await ticks(2.75)
  await go(1.12)
  const fast=await measureRun('without-load')
  assert(fast.speed>loaded.speed*1.45&&fast.drift<loaded.drift+.08)
  await go(1.95)
  const high=await jumpPeak('libre-backtrack-reaches-gracia-ledge')
  assert(high.state.y>weak.state.y+1.1&&high.state.msg.startsWith('Gracia'))
  await wait(()=>window.readAcceptanceState().state.y===2)
  await capture('unburdened-pilgrim-stands-on-high-ledge',true)
  await keys.press('Space')
  await ticks(.18)
  await capture('gracia-heart-cannot-be-granted-twice',true)
  assert.equal((await read()).state.coins,high.state.coins)
  await go(7.58)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await keys.press('Space')
  await go(9.17)
  const exit=await capture('unburdened-jump-opens-upper-exit',true)
  assert.equal(exit.state.room,1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
