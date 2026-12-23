const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

const chosen=process.argv[2]||'lucha'
assert(['lucha','salta'].includes(chosen))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(5,{mobile:true})
 const output=path.join(__dirname,'evidence','05.01-04-07-08-'+chosen+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:24000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,chosen,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function moveTo(x){
  const current=(await read()).state
  if(Math.abs(current.x-x)<.075)return
  const forward=current.x<x
  const leftTrack=current.track===-1&&current.x<10||!current.track&&chosen==='lucha'
  const direction=forward!==leftTrack?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,forward})=>{
    const at=window.readAcceptanceState().state.x
    return forward?at>=x:at<=x
   },{x,forward})
  }finally{await keys.up(direction)}
 }
 async function jumpHeight(){
  const before=(await read()).state
  await keys.press('Space')
  await wait(()=>window.readAcceptanceState().state.y>.05)
  await wait(()=>window.readAcceptanceState().state.y===0)
  const end=(await read()).state
  const motion=await page.evaluate(()=>window.readAcceptanceMotion())
  return Math.max(...motion.filter(f=>f.t>before.t&&f.t<=end.t).map(f=>f.y))
 }
 try{
  const gate=await capture('initial-route-signs-and-90-second-clock',true)
  assert(gate.state.left>89&&gate.state.left<=90)
  await moveTo(chosen==='lucha'?3.62:1.86)
  if(chosen==='lucha'){
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return Math.sin(s.t*4)<-.65&&Math.abs(s.x-(4+.7*Math.sin(s.t*3)))<.65
   })
   await keys.press('s')
   await page.waitForTimeout(130)
   const armored=await capture('spin-at-closed-armor-fails',true)
   assert(!armored.state.arm)
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return Math.sin(s.t*4)>.48&&Math.abs(s.x-(4+.7*Math.sin(s.t*3)))<.7
   })
   await keys.press('s')
   await wait(()=>window.readAcceptanceState().state.arm)
   await capture('ahora-spin-defeats-armadillo',true)
  }else{
   await keys.press('Space')
  }
  await moveTo(chosen==='lucha'?5.7:5.65)
  const beforeClock=await capture('safe-time-crate-before-spin')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.clock)
  const clock=await capture('safe-time-crate-adds-ten',true)
  const crateBonus=clock.state.left-beforeClock.state.left+clock.state.t-beforeClock.state.t
  assert(clock.state.clock&&Math.abs(crateBonus-10)<.08)
  if(chosen==='salta')await keys.press('Space')
  await moveTo(8.78)
  await wait(()=>window.readAcceptanceState().state.hiss>0)
  const hiss=await capture('peligro-thorns-hiss',true)
  assert(hiss.state.hiss>0)
  await wait(()=>window.readAcceptanceState().state.teeth)
  const blast=await capture('peligro-thorns-explode',true)
  assert(blast.state.left<hiss.state.left-2)
  // The consumed crate remains safe on the retry from the hit.
  if(chosen==='salta'){
   await moveTo(5.84).catch(()=>{})
   await keys.press('Space')
  }
  if(chosen==='lucha'){
   await keys.down('a')
   await wait(()=>window.readAcceptanceState().state.track===2)
   await page.waitForTimeout(500)
   const turn=await capture('left-hold-stops-at-rejoin',true)
   assert(turn.state.x>=10.28&&turn.state.joining)
   await keys.up('a')
  }else await moveTo(10.3)
  const joined=await capture('route-rejoins-shared-path',true)
  assert(joined.state.x>=10.3)
  assert(chosen==='lucha'?joined.state.track===2:joined.state.track===1)

  await moveTo(11)
  await keys.press('s')
  assert((await read()).state.stone)
  await moveTo(12)
  const quickStart=await capture('prisa-start')
  await page.waitForTimeout(340)
  const quickEnd=await capture('prisa-double-countdown',true)
  const rate=(quickStart.state.left-quickEnd.state.left)/(quickEnd.state.t-quickStart.state.t)
  assert(Math.abs(rate-2)<.06)
  await moveTo(14)
  await keys.press('s')
  const plug=await capture('tapa-plugs-burrow',true)
  assert(plug.state.plug&&!plug.state.stone)

  await moveTo(17.32)
  await keys.down('d')
  await page.waitForTimeout(350)
  await keys.up('d')
  const blocked=await capture('estrecha-blocks-pack',true)
  assert(blocked.state.pack&&blocked.state.x<=17.36)
  const packedHeight=await jumpHeight()
  await keys.press('s')
  const unpacked=await capture('pack-dropped-at-narrow-gate',true)
  assert(!unpacked.state.pack)
  const freeHeight=await jumpHeight()
  assert(freeHeight>packedHeight*1.5)
  await keys.press('s')
  assert((await read()).state.pack)
  await keys.press('s')
  await moveTo(18.3)
  const walked=await capture('without-pack-clears-narrow-gate',true)
  assert(walked.state.x>18&&!walked.state.pack)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
