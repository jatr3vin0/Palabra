const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'good'
assert(['good','late'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(13,{mobile:true})
 const output=path.join(__dirname,'evidence','13.02-08-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:15000})
 const at=time=>wait(time=>window.readAcceptanceState().state.a>=time,time)
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)
 }
 async function go(x,room=0){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.085)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 try{
  const followed=await capture('enemy-before-burdened-approach')
  await ticks(.44)
  const closer=await capture('enemy-chases-burdened-pilgrim',true)
  assert(closer.cross.mob<followed.cross.mob-.22)
  await go(route==='good'?7.22:7.89)
  await keys.down('s')
  try{await wait(()=>!window.readAcceptanceState().cross.burden)}
  finally{await keys.up('s')}
  const released=await capture('cross-releases-burden-before-enemy-reversal',true)
  assert(!released.cross.hidden)
  if(route==='good'){
   await keys.press('Space')
   await keys.down('a')
   try{
    await wait(x=>window.readAcceptanceState().cross.mob<x-.31,released.cross.mob)
    await capture('enemy-retreats-from-unburdened-pilgrim')
    await wait(()=>{
     const view=window.readAcceptanceState()
     return view.state.x-view.cross.mob<.37
    })
   }finally{await keys.up('a')}
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Ligero'))
   const bounced=await capture('unburdened-stomp-rebounds-without-breaking-floor',true)
   assert(!bounced.cross.hidden)
   assert(bounced.state.msg.startsWith('Ligero'))
   const samples=await page.evaluate(()=>window.readAcceptanceMotion())
   assert(samples.some(sample=>sample.t>released.state.t&&sample.v>11.6))
  }else{
   await ticks(3.4)
  }
  await wait(()=>window.readAcceptanceState().cross.roll<0)
  await go(7.59)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await keys.press('Space')
  await go(9.21)
  const downhill=await capture('slope-slide-begins',true)
  assert.equal(downhill.state.room,1)
  if(route==='good'){
   await go(2.37,1)
   await wait(()=>window.readAcceptanceState().measure===1)
   await capture('izquierda-coin-line-caught',true)
   await at(1.31)
   await go(7.62,1)
   await wait(()=>window.readAcceptanceState().measure===2)
   await capture('derecha-coin-line-caught',true)
   await at(3.87)
   assert.equal((await capture('remaining-right-misses-left-line',true)).measure,2)
   await at(5.23)
   await go(2.39,1)
   await wait(()=>window.readAcceptanceState().measure>=3)
   await capture('later-line-remains-playable',true)
   await at(6.19)
  }else{
   await go(7.95,1)
   await at(6.7)
  }
  const narrowed=await capture('exit-light-narrows',true)
  assert(narrowed.state.a>6)
  if(route==='late'){
   await wait(()=>window.readAcceptanceState().state.msg==='Entra en el centro')
   const miss=await capture('closed-light-costs-heart-and-reopens',true)
   assert.equal(miss.cross.hearts,downhill.cross.hearts-1)
  }
  const destination=(await read()).state.x>5?'a':'d'
  await keys.down(destination)
  try{await wait(()=>window.readAcceptanceState().state.msg?.startsWith('Corazones · +'))}
  finally{await keys.up(destination)}
  const payout=await capture('remaining-hearts-convert-into-reward',true)
  assert.equal(Number(payout.state.msg.split('+')[1]),payout.cross.hearts*2)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('light-exit-complete',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
