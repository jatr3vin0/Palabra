const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(36,{mobile:true})
 const base=path.join(__dirname,'evidence','36-'+route+'-'+build.slice(0,8))
 const observations={}
 const key=page.keyboard
 const wait=(fn,arg,timeout=14000)=>page.waitForFunction(fn,arg,{timeout})
 async function save(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function hold(k,f){
  await key.down(k)
  try{return await f()}finally{await key.up(k)}
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>window.readAcceptanceState().state.t>=t,target)
 }
 async function move(x){
  const {state:s}=await read()
  if(Math.abs(x-s.x)<.04)return
  const d=Math.sign(x-s.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:s.room}))
 }
 async function box(){
  await move(5.19)
  await hold('d',()=>ticks(.35))
  const stopped=await save('surface-cannot-unlock',true)
  assert(!stopped.enchanted.plate&&stopped.state.x<5.86)
  await move(5.23)
  await hold('s',async()=>{
   await wait(()=>window.readAcceptanceState().enchanted.boxDropping)
   const falling=await save('physical-drop')
   assert(falling.enchanted.boxV<0&&falling.enchanted.depth>.82)
   await wait(()=>window.readAcceptanceState().enchanted.plate)
  })
  const unlocked=await save('plate-reward',true)
  assert(unlocked.enchanted.boxY<0&&unlocked.enchanted.switchHits===1&&unlocked.state.msg.includes('Interruptor'))
  await move(6.15)
 }
 async function touchPocket(){
  const b=await page.locator('[data-key=ArrowDown]').boundingBox()
  assert(b)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  try{await wait(()=>window.readAcceptanceState().enchanted.dugFog)}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 try{
  await save('start')
  if(route==='rest'){
   const walking=await hold('d',async()=>{
    await wait(()=>window.readAcceptanceState().state.x>1.30)
    return save('walking')
   })
   await ticks(.42)
   const resting=await save('standing')
   assert(resting.enchanted.sleepRate>walking.enchanted.sleepRate*3)
   await wait(()=>window.readAcceptanceState().enchanted.sleepLoss>0)
   const penalty=await save('sleep-life-and-checkpoint',true)
   assert(penalty.game.lives===walking.game.lives-1&&penalty.state.x<1.25&&penalty.state.msg.includes('dormiste'))
   await move(1.78)
   assert((await read()).state.x>1.7)
  }else if(route==='dream'){
   await wait(()=>window.readAcceptanceState().enchanted.sleep>.645)
   const before=await save('before-nap')
   await key.press('s')
   await wait(()=>window.readAcceptanceState().state.room===2)
   const asleep=await save('dream-begins',true)
   assert.equal(asleep.game.lives,before.game.lives)
   await hold('d',()=>wait(()=>window.readAcceptanceState().state.x<2.65))
   const left=await save('right-moves-left')
   await hold('a',()=>wait(()=>window.readAcceptanceState().state.x>8))
   const right=await save('left-moves-right')
   assert(left.state.x<asleep.state.x&&right.state.x>asleep.state.x&&right.enchanted.bubbles.length===3)
   await wait(()=>window.readAcceptanceState().enchanted.dreamWon)
   const woke=await save('ten-seconds-and-prize',true)
   assert(woke.state.coins===before.state.coins+5&&woke.game.lives===before.game.lives&&woke.state.room===0&&woke.enchanted.sleep<.10)
   assert(woke.state.t-woke.enchanted.dreamStart>=10&&woke.state.t-woke.enchanted.dreamStart<10.2)
  }else if(route==='earth'){
   await move(2.35)
   let soft,hard
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().enchanted.depth>=.43)
    soft=await save('blanda-fast',true)
    await wait(()=>window.readAcceptanceState().enchanted.collapses>0)
   })
   const collapsed=await save('blanda-collapses',true)
   assert(soft.enchanted.density==='blanda'&&soft.enchanted.digRate>2&&collapsed.state.msg.includes('derrumbó')&&collapsed.state.x<2.66)
   await move(3.91)
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().enchanted.depth>=.43)
    hard=await save('dura-slower',true)
    assert(hard.enchanted.digRate<soft.enchanted.digRate*.6)
    await ticks(1.48)
    const supported=await save('dura-remains-supported')
    assert(supported.enchanted.depth>.75&&supported.enchanted.collapses===1)
   })
   await wait(()=>window.readAcceptanceState().enchanted.depth===0)
   await move(3.7)
   await hold('s',()=>wait(()=>window.readAcceptanceState().enchanted.airLoss>0))
   const shortage=await save('out-of-air-recovery',true)
   assert(shortage.state.msg.includes('Sin aire')&&shortage.enchanted.depth<.2&&shortage.state.x<3)
  }else if(route==='air'){
   await move(3.72)
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().enchanted.air<2.82)
    const used=await save('hard-tunnel-consumes-air',true)
    assert(used.enchanted.depth>.52&&used.enchanted.shaft<0)
    await move(4.12)
    await wait(()=>window.readAcceptanceState().enchanted.air>3.07)
    const restored=await save('move-between-pockets-and-refill',true)
    assert(restored.enchanted.depth>.65&&restored.enchanted.shaft>=0&&restored.enchanted.air>used.enchanted.air)
   })
  }else if(route==='swarm'){
   await move(2.62)
   const exposed=await save('approach-exposed-herb')
   await wait(()=>window.readAcceptanceState().enchanted.buzzStage===3)
   const warning=await save('three-rising-pitches-and-vienen',true)
   assert(warning.state.msg.includes('¡Vienen!')&&warning.speech.some(v=>v.text==='¡Vienen!'))
   const pitches=warning.tones.filter(v=>[366.8,462,548.8].some(p=>Math.abs(v.value-p)<.02))
   assert.deepEqual(pitches.map(v=>Math.round(v.value)),[367,462,549])
   await wait(()=>window.readAcceptanceState().enchanted.swarmHits>0)
   const hit=await save('exposed-swarm-contact',true)
   assert(hit.state.msg.includes('Te alcanzaron')&&hit.state.x<exposed.state.x)
   await move(3.14)
   const herb=await save('herb-clears-sleep',true)
   assert(herb.enchanted.herbs[0].length===1&&herb.enchanted.sleep<.035&&herb.enchanted.sleep<hit.enchanted.sleep)
   await move(1.96)
   await wait(()=>{const v=window.readAcceptanceState();return v.enchanted.beat===3&&v.enchanted.warning>6})
   await save('second-warning-at-diggable-pocket')
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().enchanted.depth>.7)
    const underground=await save('air-pocket-shelter',true)
    await wait(()=>{const v=window.readAcceptanceState();return v.enchanted.beat===4&&Math.abs(v.enchanted.swarmX-v.state.x)<1})
    const over=await save('swarm-passes-over-pocket',true)
    assert(over.enchanted.swarmHits===1&&over.enchanted.depth>.7&&over.enchanted.airRests>=1&&underground.enchanted.shaft>=0)
   })
  }else if(route==='giant'||route==='alarm'||route==='fog'){
   if(route==='alarm'){
    await move(2.20)
    await key.press('s')
    await wait(()=>window.readAcceptanceState().enchanted.alarm)
    const called=await save('alarm-sets-helpers-in-motion',true)
    assert(called.enchanted.giantAwake&&called.enchanted.workers.every(w=>!w.done))
   }
   await box()
   if(route==='giant'){
    await key.press('Space')
    await move(7.15)
    await wait(()=>window.readAcceptanceState().enchanted.giantRide)
    const ride=await save('gentle-belly-landing',true)
    await ticks(.38)
    const breathe=await save('breathing-platform-different-height',true)
    assert(breathe.enchanted.giantRide&&Math.abs(ride.state.y-breathe.state.y)>.075&&Math.abs(breathe.state.y-breathe.enchanted.belly)<.001)
    await move(5.88)
    await wait(()=>window.readAcceptanceState().state.y===0||window.readAcceptanceState().enchanted.perch)
    if(!(await read()).enchanted.perch){
     await key.press('Space')
     await wait(()=>window.readAcceptanceState().enchanted.perch)
    }
    await save('high-stump',true)
    await wait(()=>window.readAcceptanceState().enchanted.belly>1.24)
    await key.press('Space')
    await move(7.22)
    await wait(()=>window.readAcceptanceState().enchanted.giantAwake)
    await save('hard-landing-wakes-giant',true)
   }
   if(route!=='fog'){
    if(route==='giant')await wait(()=>window.readAcceptanceState().enchanted.giantHits>0)
    else await hold('d',()=>wait(()=>window.readAcceptanceState().enchanted.giantHits>0))
    const hazard=await save('giant-hits-and-checkpoint',true)
    assert(hazard.state.msg.includes('Gigante')&&hazard.state.x<6.3)
    if(route==='alarm'){
     await wait(()=>window.readAcceptanceState().enchanted.nested.every(n=>!n))
     const clear=await save('helpers-reach-and-clear-two-nests',true)
     assert(clear.enchanted.workers.every(w=>w.done&&w.x===w.goal))
     assert.equal(clear.enchanted.swarmHits,0)
    }
   }else{
    await wait(()=>window.readAcceptanceState().state.axis===0)
    const day=await save('daylight-still-rate')
    await move(9.35)
    await wait(()=>window.readAcceptanceState().state.room===1)
    await ticks(.24)
    const fog=await save('fog-doubles-still-rate',true)
    assert.equal(fog.enchanted.sleepRate,day.enchanted.sleepRate*2)
    await move(8.93)
    await hold('d',()=>wait(()=>window.readAcceptanceState().enchanted.gateDenied>0))
    const closed=await save('gate-requires-real-air-pocket',true)
    assert(closed.enchanted.herbs[1].length===3&&!closed.enchanted.dugFog&&closed.state.msg.includes('bolsa')&&closed.enchanted.fog>fog.enchanted.fog)
    await move(8.37)
    await touchPocket()
    const air=await save('touch-cava-in-fog',true)
    assert(air.enchanted.dugFog&&air.enchanted.airRests>0)
    await move(9.2)
    await wait(()=>!window.readAcceptanceState().inChallenge)
    const reward=await save('exit-pays-and-advances',true)
    assert(reward.game.coins>=15&&reward.game.hints>=2&&reward.game.shield>=1)
   }
  }else throw Error('Unknown route')
  assert.deepEqual(errors,[])
 }catch(error){
  await save('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
