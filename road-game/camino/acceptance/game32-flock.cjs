const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'day'
assert(['day','calls','brake','wolf','gate','ball','extra'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(32,{mobile:true})
 const base=path.join(__dirname,'evidence','32-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg,timeout=16000)=>page.waitForFunction(fn,arg,{timeout})
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const press=key=>keys.press(key)
 const jump=()=>press('Space')
 const action=()=>press('s')
 async function capture(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},target)
 }
 async function hold(key,fn){
  await keys.down(key)
  try{return await fn()}finally{await keys.up(key)}
 }
 async function reach(x,jumping=false){
  const start=(await read()).state
  const d=Math.sign(x-start.x)
  if(jumping)await jump()
  if(Math.abs(x-start.x)<.065)return
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:start.room}))
 }
 async function go(x,tolerance=.17,guided=false){
  let key=null
  const take=(next)=>{
   if(key===next)return Promise.resolve()
   const previous=key
   key=next
   return (async()=>{if(previous)await keys.up(previous);if(next)await keys.down(next)})()
  }
  try{
   for(let i=0;i<88;i++){
    const v=await read(),s=v.state
    if(!v.inChallenge)return
    if(Math.abs(x-s.x)<tolerance&&Math.abs(s.vx)<.47)return
    if(!guided&&Math.sign(x-s.x)!==0&&Math.abs(x-s.x)>1.26&&((s.x<7.55&&x>7.8)||(s.x>7.85&&x<7.5))&&v.sheepField.gate<=0&&s.y===0&&Math.abs(s.x-7.72)<1.27)await jump()
    const friction=v.sheepField.damped==='grava'?4.43:.87
    const power=v.sheepField.lamb?5.57:8.52
    const speed=Math.abs(s.vx)
    const duration=Math.log1p(friction*speed/power)/friction
    const stop=s.x+Math.sign(s.vx)*(speed-power*duration)/friction
    const needed=x-stop
    const next=Math.abs(needed)<.079&&speed<.49?null:needed>0?'d':'a'
    await take(next)
    await ticks(Math.abs(needed)>1.34?.126:.054)
   }
  }finally{await take(null)}
  throw new Error('could not settle at '+x)
 }
 async function setGate(openAt,n){
  await go(openAt)
  const before=await read()
  if((before.sheepField.gate>0)!==n){
   await action()
   await wait(n=>{const v=window.readAcceptanceState();return !v.inChallenge||((v.sheepField.gate>0)===n)},n)
  }
 }
 async function tapTouch(selector){
  const b=await page.locator(selector).boundingBox()
  assert(b)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 function span(v){
  const xs=v.sheepField.herd.filter(a=>!a.caught).map(a=>a.x)
  return Math.max(...xs)-Math.min(...xs)
 }
 async function ring(){
  await go(4.16,.14)
  await action()
  await wait(()=>window.readAcceptanceState().sheepField.scare>4.65)
 }
 async function sheepTowardsPen(n){
  for(let round=0;round<8&&(await read()).inChallenge;round++){
   let v=await read()
   if(v.sheepField.count===n&&!v.sheepField.herd.at(-1).inside){
    if(v.sheepField.gate>0){
     const mark=v.state.x>7.84?8.83:7.06
     await setGate(mark,false)
    }
    v=await read()
    if(!v.inChallenge||v.sheepField.locked)return
   }
   if(v.sheepField.gate<1.1){
    await setGate(7.06,true)
   }
   v=await read()
   const regular=v.sheepField.herd.slice(0,n)
   if(v.sheepField.herd.at(-1).inside){
    await go(8.87)
    await ticks(.82)
    if((await read()).sheepField.herd.at(-1).inside)await ticks(.56)
   }
   let open=v.sheepField.gate
   const outside=regular.filter(a=>!a.inside&&!a.caught)
   if(!outside.length){await ticks(.26);continue}
   const earliest=Math.min(...outside.map(a=>a.x))
   await go(Math.max(.42,Math.min(6.75,earliest-.89)))
   for(let i=0;i<8;i++){
    v=await read()
    if(!v.inChallenge||v.sheepField.locked||(v.sheepField.count===n&&!v.sheepField.herd.at(-1).inside))break
    const missing=v.sheepField.herd.slice(0,n).filter(a=>!a.inside&&!a.caught)
    if(!missing.length||v.sheepField.gate<.78)break
    const minimum=Math.min(...missing.map(a=>a.x))
    await go(Math.max(.42,Math.min(7.13,minimum-.7)),.21,true)
    if(Math.abs((await read()).state.x-5.06)<.28)await action()
    await ticks(.23)
   }
   await capture('herding-round-'+n+'-'+round)
  }
  if(!(await read()).inChallenge)return
  throw new Error('the flock did not lock at '+n)
 }
 try{
  if(route==='calls'){
   const idleStart=await capture('flock-starts-with-three-wandering-animals',true)
   await ticks(.32)
   const wandering=await capture('sheep-wander-and-bunch',true)
   assert(wandering.sheepField.herd[1].x!==idleStart.sheepField.herd[1].x)
   await go(2.74)
   const quiet=await capture('before-ven')
   await action()
   await wait(()=>window.readAcceptanceState().sheepField.command==='ven')
   await ticks(.62)
   const came=await capture('ven-draws-sheep-toward-pilgrim',true)
   const meanDist=(v,x)=>v.sheepField.herd.slice(0,3).reduce((n,a)=>n+Math.abs(a.x-x),0)
   assert(meanDist(came,quiet.state.x)<meanDist(quiet,quiet.state.x)-.24)
   assert(span(quiet)<span(wandering))
   await go(5.06)
   const prior=await capture('before-ve')
   await action()
   await wait(()=>window.readAcceptanceState().sheepField.command==='ve')
   await ticks(.59)
   const away=await capture('ve-drives-sheep-away',true)
   assert(meanDist(away,prior.state.x)>meanDist(prior,prior.state.x)+.19)
   return
  }
  if(route==='brake'){
   await reach(3.12,true)
   await go(3.57)
   await hold('d',()=>wait(()=>window.readAcceptanceState().state.vx>1.18))
   const ice=await capture('matching-ice-brake-entry',true)
   await ticks(.32)
   const glide=await capture('release-on-ice-keeps-moving',true)
   assert(glide.sheepField.damped==='hielo')
   await go(5.73,.068)
   await hold('d',()=>wait(()=>window.readAcceptanceState().state.vx>1.18))
   const gravel=await capture('matching-gravel-brake-entry',true)
   await ticks(.32)
   const stop=await capture('release-on-gravel-brakes-faster',true)
   assert(gravel.sheepField.damped==='grava'&&stop.sheepField.damped==='grava')
   assert(glide.state.x-ice.state.x>stop.state.x-gravel.state.x+.09)
   return
  }
  if(route==='wolf'){
   await capture('wolf-and-isolated-sheep-in-daylight',true)
   await wait(()=>window.readAcceptanceState().sheepField.wolfCatches>0,null,22000)
   const caught=await capture('wolf-pursues-and-snatches-exposed-sheep',true)
   assert(caught.sheepField.herd.some(a=>a.caught))
   await wait(()=>window.readAcceptanceState().sheepField.herd.every(a=>!a.caught))
   await capture('rescued-sheep-needs-herding-again',true)
   await ring()
   const scatter=await capture('bell-scatters-sheep-and-wolf',true)
   await ticks(.42)
   const separation=await capture('wolf-retreated-and-sheep-separated',true)
   assert(separation.sheepField.wolf>scatter.sheepField.wolf+.37)
   assert(span(scatter)!==span(separation))
   await go(3.42)
   await action()
   await wait(()=>window.readAcceptanceState().sheepField.dogCommand==='aquí')
   await ticks(.58)
   const here=await capture('aqui-brings-dog-to-player',true)
   assert(Math.abs(here.sheepField.dog-here.state.x)<.96)
   await go(6.38)
   await action()
   await wait(()=>window.readAcceptanceState().sheepField.dogCommand==='allá')
   const goThere=await capture('alla-sends-dog-to-opposite-side-of-sheep',true)
   await ticks(.69)
   const there=await capture('dog-herds-while-player-stays-away',true)
   assert(Math.abs(goThere.sheepField.dog-goThere.sheepField.dogGoal)>Math.abs(there.sheepField.dog-there.sheepField.dogGoal))
   assert(there.sheepField.dogNudges>here.sheepField.dogNudges)
   return
  }
  if(route==='gate'){
   await setGate(7.06,true)
   const opened=await capture('first-lever-starts-gate-timer',true)
   assert(opened.sheepField.gate>6)
   await go(8.81)
   await wait(()=>window.readAcceptanceState().sheepField.closing>=1)
   const closed=await capture('gate-closes-when-timer-ends',true)
   assert(closed.sheepField.miscounts===1&&!closed.sheepField.locked)
   await setGate(8.83,true)
   const other=await capture('other-side-lever-reopens-gate',true)
   assert(other.sheepField.openedRight===1&&other.state.x>7.8)
   return
  }
  if(route==='ball'){
   const small=await capture('small-snowball-at-start',true)
   await ring()
   await sheepTowardsPen(3)
   await go(1.08,.14)
   await action()
   await wait(()=>window.readAcceptanceState().sheepField.ballArmed)
   await hold('d',async()=>{
    await wait(()=>window.readAcceptanceState().sheepField.ballX>3.48)
    const grown=await capture('rolling-snowball-grows-as-it-moves',true)
    assert(grown.sheepField.ballSize>small.sheepField.ballSize+.17)
    await wait(()=>{const f=window.readAcceptanceState().sheepField;return f.ballX>6.57&&f.counterforce>0||f.ballExit})
    const resistance=await capture('penned-sheep-opposes-the-ball',true)
    assert(resistance.sheepField.counterforce>0&&resistance.sheepField.ballV<grown.sheepField.ballV)
    await wait(()=>window.readAcceptanceState().sheepField.ballExit)
   })
   const plugged=await capture('actual-snowball-stops-in-fence-gap',true)
   assert(plugged.sheepField.ballSize>=.67&&plugged.sheepField.ballV===0)
   await setGate(8.83,true)
   await wait(()=>window.readAcceptanceState().sheepField.count<3)
   await setGate(8.83,false)
   await ring()
   await wait(()=>window.readAcceptanceState().sheepField.pluggedStops>0)
   const retained=await capture('plug-stops-sheep-using-the-closed-fence-gap',true)
   assert(retained.sheepField.ballExit&&retained.sheepField.gate===0)
   return
  }
  if(route==='extra'){
   await ring()
   await sheepTowardsPen(3)
   await setGate(7.06,true)
   for(let i=0;i<12;i++){
    const v=await read()
    if(v.sheepField.herd.at(-1).inside)break
    await go(Math.max(4.98,Math.min(7.28,v.sheepField.herd.at(-1).x-.47)),.14,true)
    await ticks(.22)
   }
   const wrong=await capture('visitor-walks-into-the-corral-and-overfills-it',true)
   assert(wrong.sheepField.herd.at(-1).inside&&wrong.sheepField.count===4)
   await setGate(7.06,false)
   const denied=await capture('overfilled-pen-refuses-the-lock',true)
   assert(!denied.sheepField.locked&&denied.sheepField.miscounts>0)
   await setGate(7.06,true)
   await go(8.62)
   await wait(()=>!window.readAcceptanceState().sheepField.herd.at(-1).inside)
   const slipped=await capture('reopened-visitor-leaves-through-moving-gate',true)
   assert(slipped.sheepField.slipped>denied.sheepField.slipped)
   await setGate(8.83,false)
   await sheepTowardsPen(3)
   const recovered=await capture('exact-count-recovers-after-overfill',true)
   assert(recovered.sheepField.count===3&&recovered.sheepField.locked)
   return
  }

  await go(1.67)
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.65)
  await action()
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Primero'))
  const undelivered=await capture('lamb-refuses-pickup-before-side-pen',true)
  assert(!undelivered.sheepField.lamb&&!undelivered.sheepField.parked)
  await ring()
  await sheepTowardsPen(3)
  const parked=await capture('exact-three-count-locks-the-side-pen',true)
  assert(parked.sheepField.parked&&parked.sheepField.locked&&parked.sheepField.count===3)
  await go(1.67)
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.62)
  await action()
  await wait(()=>window.readAcceptanceState().sheepField.lamb)
  await capture('climbed-to-ledge-and-carried-lamb',true)
  await go(2.74)
  await action()
  await wait(()=>window.readAcceptanceState().sheepField.deniedCalls>0)
  await capture('carrying-disables-call-while-flock-stays-parked',true)
  await setGate(7.06,true)
  await hold('d',()=>room(1))
  const saved=await capture('lamb-delivered-and-fourth-count-announced',true)
  assert(saved.sheepField.delivered&&!saved.sheepField.lamb&&saved.speech.some(v=>v.text==='cuatro'))
  await hold('d',()=>wait(()=>window.readAcceptanceState().sheepField.slideStarted))
  await wait(()=>window.readAcceptanceState().sheepField.avalancheFails>0)
  await capture('ignoring-slope-warning-causes-recoverable-avalanche',true)
  await hold('d',async()=>{
   await wait(()=>window.readAcceptanceState().sheepField.slideStarted)
   const warn=await capture('sliding-triggers-actual-avalanche',true)
   assert(warn.speech.some(e=>e.text==='¡Avalancha!'))
   await wait(()=>window.readAcceptanceState().state.x>=4.39)
   await tapTouch('[data-key=Space]')
   await room(2)
  })
  const dusk=await capture('dusk-redil-uses-same-flock-and-lower-visibility',true)
  assert(dusk.sheepField.dusk&&dusk.sheepField.radius<parked.sheepField.radius)
  await wait(()=>window.readAcceptanceState().sheepField.wolfSpeed>1.25)
  await capture('dusk-wolf-is-faster',true)
  await ring()
  await sheepTowardsPen(4)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const finish=await capture('exact-four-count-at-night-finishes-with-reward',true)
  assert(finish.game.coins>=17)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
