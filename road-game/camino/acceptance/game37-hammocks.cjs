const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(37,{mobile:true})
 const base=path.join(__dirname,'evidence','37-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg,timeout=13000)=>page.waitForFunction(fn,arg,{timeout})
 const jump=()=>keys.press('Space')
 const action=()=>keys.press('s')
 const mount=i=>wait(i=>window.readAcceptanceState().sloth.mounted===i,i)
 const room=i=>wait(i=>window.readAcceptanceState().state.room===i,i)
 async function save(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function hold(key,fn){
  await keys.down(key)
  try{return await fn()}finally{await keys.up(key)}
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>window.readAcceptanceState().state.t>=t,target)
 }
 async function move(x){
  const s=(await read()).state
  const d=Math.sign(x-s.x)
  if(Math.abs(s.x-x)<.045)return
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:s.room}))
 }
 async function ready(i,sloth=false,low=true,calm=false){
  await wait(({i,sloth,low,calm})=>{
   const state=window.readAcceptanceState()
   const v=state.sloth
   const windPhase=state.state.a%4.65
   if(calm&&windPhase>=1.25&&windPhase<=4.09)return false
   return v.mounted===i&&(!sloth||!v.blocked)&&(low?v.cycle>.412&&v.cycle<.53:v.cycle>.08&&v.cycle<.26)
  },{i,sloth,low,calm})
 }
 const pads=[3,6.57,8.61],high=[3,6.13,3.48,6.57]
 async function flyTo(i,j,{sloth=false,summit=false,low=true}={}){
  await ready(i,sloth,low,summit)
  await jump()
  await move((summit?high:pads)[j])
  await mount(j)
 }
 async function board(){
  const start=await save('key-in-hand')
  assert(start.sloth.keyHeld)
  await jump()
  await move(3.03)
  await mount(0)
 }
 async function load(){
  await action()
  await wait(()=>window.readAcceptanceState().sloth.keyOnPair)
  await save('key-loaded',true)
 }
 async function openStairs(){
  await ready(0)
  await jump()
  await wait(()=>window.readAcceptanceState().sloth.keyUsed)
  await move(9.15)
  await room(1)
 }
 async function revealAir(){
  await action()
  await wait(()=>window.readAcceptanceState().sloth.ropePulls>0)
  await move(5.9)
  const high=await save('steps-give-physical-height',true)
  assert(high.sloth.stepHeight>1.1&&high.state.y>.9)
  await wait(()=>window.readAcceptanceState().sloth.ropeDrops>0)
  const fallen=await save('steps-sink-and-return-player',true)
  assert(fallen.state.x<1.3&&fallen.state.y<.15&&fallen.state.msg.includes('hundieron'))
  await hold('d',()=>ticks(.42))
  const closed=await save('unraised-staircase-blocks')
  assert(closed.state.x<=2.15)
  await move(1.07)
  await action()
  await wait(()=>window.readAcceptanceState().sloth.ropePulls===2)
  await move(8.95)
  await room(2)
  const top=await save('sube-rapido-reaches-upper-ledge',true)
  assert(top.sloth.atTop&&top.speech.some(v=>v.text==='¡Sube rápido!'))
 }
 try{
  await board()
  if(route==='combo'){
   await load()
   await ready(0,false,false)
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.weak===1)
   const weak=await save('weak-and-key-stays-put',true)
   assert(!weak.sloth.keyUsed&&weak.sloth.tilt<.01)
   await mount(0)
   const low=await save('weak-apex')
   await ready(0)
   const lowPoint=await save('shrinking-ring-and-ahora')
   assert(lowPoint.prompt.includes('Ahora')&&lowPoint.sloth.lowest&&lowPoint.sloth.ring<.65)
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.keyFlying)
   const tilt=await save('baja-sube-and-key-in-flight',true)
   assert(tilt.sloth.keyV>0&&tilt.sloth.heights[1]>weak.sloth.heights[1]+.2&&tilt.sloth.heights[0]<.49)
   await move(6.53)
   await mount(1)
   const one=await save('rightward-airborne-and-first-height',true)
   assert(one.sloth.peak>low.sloth.peak+.75&&one.sloth.keyUsed)
   await flyTo(1,0,{sloth:true})
   const two=await save('leftward-airborne-and-second-height',true)
   assert(two.sloth.combo===2&&two.sloth.peak>one.sloth.peak+.18)
   await flyTo(0,1)
   const three=await save('third-height-and-spanish-count',true)
   assert(three.sloth.combo===3&&three.sloth.peak>two.sloth.peak+.18)
   assert(['uno','dos','tres'].every(w=>three.speech.some(v=>v.text===w)))
   await ready(1,true,false)
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.combo===0)
   const miss=await save('miss-resets-combo-only',true)
   assert(miss.state.room===0&&miss.sloth.best===3&&miss.sloth.keyUsed)
  }else if(route==='fruit'){
   const before=await read()
   await ready(0)
   await jump()
   await move(6.52)
   await wait(()=>window.readAcceptanceState().sloth.fruitReward)
   const full=await save('full-fruit-arc-awards-one-life',true)
   assert(full.sloth.fruit.length===4&&full.game.lives===before.game.lives+1&&full.speech.some(v=>v.text==='Toda la fruta'))
   await mount(1)
  }else if(route==='hazards'){
   await ready(0)
   await jump()
   await move(4.12)
   await wait(()=>window.readAcceptanceState().sloth.arcMiss>0)
   const partial=await save('partial-fruit-no-reward',true)
   assert(!partial.sloth.fruitReward&&partial.game.lives===3)
   await jump()
   await move(6.58)
   await mount(1)
   await wait(()=>window.readAcceptanceState().sloth.blocked)
   const blocker=await save('sloth-blocks-hammock',true)
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().state.held)
    await jump()
   })
   const gentle=await save('gentle-bounce-keeps-sloth-asleep',true)
   assert(gentle.sloth.quiet>0&&gentle.sloth.slothWake===0)
   await mount(1)
   await wait(()=>window.readAcceptanceState().sloth.slothX>7.53)
   const rolled=await save('sloth-rolls-aside',true)
   assert(rolled.sloth.slothX>7.53&&!rolled.sloth.blocked)
   await wait(()=>window.readAcceptanceState().sloth.blocked)
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.lastShove>.09)
   const wake=await save('noise-shakes-hammock',true)
   assert(wake.sloth.slothWake===1&&wake.speech.some(v=>v.text==='¡Ruido!'))
   await move(8.53)
   await mount(2)
   await jump()
   await wait(()=>window.readAcceptanceState().state.y<.16)
   const torn=await save('vieja-tears-first-use-and-fails-second',true)
   assert(torn.sloth.tear&&torn.sloth.mounted<0&&torn.sloth.gardenVisits[2]===1)
   await move(2.12)
   await hold('a',()=>wait(()=>window.readAcceptanceState().sloth.thorns>0))
   const thorn=await save('thorn-hit-and-local-recovery',true)
   assert(thorn.state.x<3.25&&thorn.state.msg.includes('Espinas'))
  }else if(route==='summit'){
   await load()
   await openStairs()
   await revealAir()
   await ready(0,false,false)
   await jump()
   await move(.78)
   await wait(()=>window.readAcceptanceState().sloth.falls>0)
   const fall=await save('air-chain-local-recovery',true)
   assert(fall.state.room===2&&fall.sloth.mounted===0&&Math.abs(fall.state.x-3)<.19)
   await flyTo(0,1,{summit:true})
   await flyTo(1,2,{summit:true})
   await flyTo(2,3,{summit:true})
   await ready(3,false,true,true)
   await jump()
   await move(5.22)
   await wait(()=>window.readAcceptanceState().sloth.onBell)
   const climbed=await save('summit-bell-reached',true)
   assert(climbed.sloth.summitVisits.every(n=>n>0)&&climbed.sloth.best>=3)
   await page.locator('[data-key=ArrowDown]').tap()
   await wait(()=>!window.readAcceptanceState().inChallenge)
   const final=await save('touch-bell-pays-combo-and-finishes',true)
   assert(final.game.coins===climbed.state.coins+climbed.sloth.best)
  }else if(route==='landing'){
   await wait(()=>{const a=window.readAcceptanceState().sloth;return a.mounted===0&&a.cycle>.805&&a.cycle<.865})
   await jump()
   await wait(()=>{const v=window.readAcceptanceState();return v.state.v<0&&v.state.y>.58&&v.state.y<.96})
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.airRebounds===1)
   const caught=await save('timed-airborne-contact-on-low-cloth',true)
   assert(caught.sloth.landingCycle>=.38&&caught.sloth.landingCycle<=.65&&caught.sloth.bounceSpeed>9)
   await mount(0)
   await ready(0,false,false)
   await jump()
   await wait(()=>{const v=window.readAcceptanceState();return v.state.v<0&&v.state.y>.59&&v.state.y<.96})
   await jump()
   await wait(()=>window.readAcceptanceState().sloth.airRebounds===2)
   const missed=await save('mistimed-airborne-contact-stays-low',true)
   assert((missed.sloth.landingCycle<.38||missed.sloth.landingCycle>.65)&&missed.sloth.bounceSpeed<caught.sloth.bounceSpeed)
  }else if(route==='wind'){
   await load()
   await openStairs()
   await action()
   await move(8.95)
   await room(2)
   await wait(()=>{const v=window.readAcceptanceState();return !v.sloth.flag&&Math.abs(v.sloth.wind)<.06&&v.state.a%4.65<.88})
   const calm=await save('calm-takeoff')
   await jump()
   await ticks(.4)
   const still=await save('calm-no-sideways-motion')
   assert(Math.abs(still.state.x-calm.state.x)<.08)
   await mount(0)
   await wait(()=>window.readAcceptanceState().sloth.flag)
   const flag=await save('flag-and-spoken-wind-before-gust',true)
   assert(flag.sloth.flag&&flag.speech.some(v=>v.text==='¡Viento!')&&Math.abs(flag.sloth.wind)<.17)
   await wait(()=>Math.abs(window.readAcceptanceState().sloth.wind)>1.23)
   const windy=await save('gust-takeoff')
   await jump()
   await ticks(.4)
   const drift=await save('gust-drifts-airborne-player',true)
   assert(Math.abs(drift.state.x-windy.state.x)>.42&&drift.sloth.drift>windy.sloth.drift+.42)
  }else throw Error('Unknown route')
  assert.deepEqual(errors,[])
 }catch(error){
  await save('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
