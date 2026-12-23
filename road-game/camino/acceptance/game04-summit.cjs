const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const scenario=process.argv[2]||'paid'
assert(['paid','no-lamp','break-grip','aim-hold','aim-miss','wind','early-chain','spill-delivery'].includes(scenario))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(4,{mobile:true})
 const output=path.join(__dirname,'evidence','04-summit-'+scenario+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,scenario,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function moveTo(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.12)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  await wait(({x,direction})=>{
   const pos=window.readAcceptanceState().state.x
   return direction==='d'?pos>=x:pos<=x
  },{x,direction})
  await keys.up(direction)
 }
 async function landing(index,target){
  let steering=''
  try{
   for(let step=0;step<100;step++){
    const view=await read()
    if(view.state.ledge===index)return
    let destination=target
    const s=view.state
    if(s.fall>s.y-.42&&s.fall<s.y+1.9&&Math.abs(s.rock-target)<.64&&s.grace<=0){
     const platform=view.platforms[index]
     const [center,,width]=platform
     const sides=[s.rock-.72,s.rock+.72].filter(x=>Math.abs(x-center)<width/2-.12)
     if(sides.length)destination=sides.sort((a,b)=>Math.abs(a-s.x)-Math.abs(b-s.x))[0]
    }
    const dx=destination-s.x
    const next=Math.abs(dx)<.14?'':dx>0?'d':'a'
    if(next!==steering){
     if(steering)await keys.up(steering)
     if(next)await keys.down(next)
     steering=next
    }
    await page.waitForTimeout(20)
   }
   throw Error('Player did not land on platform '+index)
  }finally{
   if(steering)await keys.up(steering)
  }
 }
 async function chargedJump(index,x){
  await keys.down('s')
  await wait(()=>window.readAcceptanceState().state.hold>.43)
  await keys.press('Space')
  try{await landing(index,x)}
  finally{await keys.up('s')}
 }
 async function lowerClimb(){
  await moveTo(2)
  if(scenario==='spill-delivery'){
   await keys.press('Space')
   await landing(1,2)
  }else await chargedJump(1,2)
  await moveTo(2)
  if(scenario==='no-lamp')await keys.down('s')
  else await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.ledge===2)
 }
 async function climbFromRest(){
  if(scenario==='no-lamp'){
   await wait(()=>window.readAcceptanceState().state.hold>.42)
   await keys.press('Space')
   try{await landing(3,5.8)}
   finally{await keys.up('s')}
  }else{
   await keys.press('s')
   await chargedJump(3,5.8)
  }
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.chain)
  const boarded=await capture('balancea-chain-boarding')
  if(scenario==='early-chain'){
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return s.chain&&s.x>4.88&&s.x<5.22&&Math.cos(s.t*2)>.55
   })
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.ledge>=0)
   const early=await capture('early-chain-release-misses-target',true)
   assert.notEqual(early.state.ledge,4)
   return
  }
  await wait(start=>{
   const s=window.readAcceptanceState().state
   return s.chain && s.t>start+.12 && s.y>6.04 && s.x>5.48
  },boarded.state.t)
  const peak=await capture('balancea-chain-right-peak')
  assert(peak.state.chain&&peak.state.y>6)

  await keys.press('Space')
  await landing(4,4)
  const ledge=await capture('swing-release-reaches-ledge',true)
  assert(!ledge.state.chain)
 }
 try{
  await keys.press('s')
  if(scenario==='spill-delivery'){
   await moveTo(4.95)
   await keys.down('s')
   await wait(()=>window.readAcceptanceState().state.hold>.43)
   await keys.press('Space')
   await keys.up('s')
   await moveTo(6.15)
   await wait(()=>window.readAcceptanceState().state.ledge===0)
   const spill=await capture('one-portion-before-climb',true)
   assert.equal(spill.state.soup,2)
  }
  await lowerClimb()
  await climbFromRest()
  if(scenario==='early-chain')return
  if(scenario==='wind'){
   const start=await capture('mid-band-neutral-before-jump',true)
   await keys.down('s')
   await wait(()=>window.readAcceptanceState().state.hold>.43)
   await keys.press('Space')
   await wait(()=>window.readAcceptanceState().state.y>8.8)
   const high=await capture('entered-higher-wind-band',true)
   await wait(()=>window.readAcceptanceState().state.ledge>=0)
   await keys.up('s')
   const motion=await page.evaluate(()=>window.readAcceptanceMotion())
   const neutral=motion.filter(f=>f.t>=start.state.t&&f.ledge<0)
   const lower=neutral.filter(f=>f.y>=7.25&&f.y<8.6)
   const upper=neutral.filter(f=>f.y>=8.7)
   writeFileSync(output+'-neutral-drift.json',JSON.stringify({build,lower,upper},null,2))
   assert(lower.length>2&&upper.length>2)
   const driftSpan=frames=>Math.max(...frames.map(frame=>frame.x))
    -Math.min(...frames.map(frame=>frame.x))
   assert(driftSpan(lower)>.04)
   assert(driftSpan(upper)>.04)
   assert(upper.some(frame=>frame.wind>0)&&upper.some(frame=>frame.wind<0))
   assert(high.windMarkers[0].strength!==high.windMarkers[1].strength)
   return
  }
  if(scenario==='break-grip'){
   const hold=await capture('fragil-start',true)
   await wait(()=>window.readAcceptanceState().state.ledge===2)
   const broken=await capture('fragil-breaks-and-restores',true)
   assert(Math.abs(broken.state.t-hold.state.t-1.5)<.22)
   return
  }
  let summit
  for(let attempt=0;attempt<4&&!summit;attempt++){
   try{
    if(attempt>0){
     const previous=(await read()).state
     if(previous.ledge===0){
      if(!previous.plate)await keys.press('s')
      await lowerClimb()
     }
     await climbFromRest()
    }
    await chargedJump(5,2.2)
    await capture('wind-and-high-rest',true)
    await chargedJump(6,3.31)
    summit=await capture('summit-reached',true)
   }catch(error){
    const last=await capture('summit-attempt-'+(attempt+1))
    if(![0,2].includes(last.state.ledge)||attempt===3)throw error
   }
  }
  assert(summit.state.soup>0)
  if(scenario==='spill-delivery')assert.equal(summit.state.soup,2)

  if(scenario==='aim-miss')await moveTo(2.53)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.aim)
  if(scenario==='aim-miss'){
   await wait(()=>{
    const view=window.readAcceptanceState()
    const s=view.state
    if(!s.aim)return false
    const dy=5*Math.sin(s.angle),t=(dy+Math.sqrt(dy*dy+28.8))/18
    return Math.abs(s.x+5*Math.cos(s.angle)*t-(6.3+Math.sin((s.t+t)*2)*1.1))>1.4
   })
   await keys.press('s')
   await wait(()=>{const s=window.readAcceptanceState().state;return s.ledge===0&&!s.plate})
   const missed=await capture('missed-wagon-returns-for-refill',true)
   assert.equal(missed.state.soup,0)
   await keys.press('s')
   const refill=await capture('refilled-at-kitchen',true)
   assert.equal(refill.state.soup,3)
   return
  }
  if(scenario==='aim-hold'){
   await keys.down('a')
   await wait(()=>window.readAcceptanceState().state.angle>.82)
   await keys.up('a')
   const box=await page.locator('[data-key=ArrowDown]').boundingBox()
   const cdp=await page.context().newCDPSession(page)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
    x:box.x+box.width/2,y:box.y+box.height/2,id:1
   }]})
   await page.waitForTimeout(650)
   const charging=await capture('hold-action-after-aim-prompt',true)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   assert(charging.state.aim&&charging.state.force>.4,
    'The instructed hold launched the plate instead of charging it.')
   const released=await capture('release-keeps-charge-and-aim')
   assert(released.state.aim&&released.state.force>=charging.state.force)

  }
  await wait(()=>{
   const s=window.readAcceptanceState().state
   if(!s.aim)return false
   const v=5+4*(s.force||0)
   const dx=v*Math.cos(s.angle),dy=v*Math.sin(s.angle)
   const flight=(dy+Math.sqrt(dy*dy+2*18*.8))/18
   const predicted=s.x+dx*flight
   const arrival=6.3+Math.sin((s.t+flight)*2)*1.1
   return Math.abs(arrival-predicted)<.5
  })
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.slide)
  await capture('moving-wagon-catches-plate',true)
  if(scenario==='no-lamp'){
   const roll=await capture('unbraked-descent-start')
   await wait(()=>window.readAcceptanceState().state.distance>1.6)
   const fast=await capture('unbraked-descent-measured')
   await keys.down('s')
   await wait(()=>window.readAcceptanceState().state.distance>3.7)
   const brake=await capture('frena-brake-measured',true)
   assert((fast.state.distance-roll.state.distance)/(fast.state.t-roll.state.t)>5.5)
   assert((brake.state.distance-fast.state.distance)/(brake.state.t-fast.state.t)<3.6)
   await wait(()=>window.readAcceptanceState().state.distance>5.7)
   await wait(()=>window.readAcceptanceState().state.distance<4)
   await capture('missed-gap-causes-setback',true)
  }else await keys.down('s')
  await moveTo(2)
  for(const [index,target] of [[0,2],[1,6],[2,2]]){
   const edge=6+8*index
   await moveTo(target)
   await wait(edge=>window.readAcceptanceState().state.distance>=edge-.68,edge)
   await keys.press('Space')
   await wait(edge=>window.readAcceptanceState().state.distance>edge+1.45,edge)
  }
  const descent=await capture('three-gaps-and-seals-on-descent',true)
  assert.equal(descent.state.stars,7)
  const reward=descent.state.coins+descent.state.soup*3+(scenario==='no-lamp'?5:0)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await keys.up('s')
  const finished=await capture('descent-finished',true)
  assert.equal(finished.game.coins-descent.game.coins,reward)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
