const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(40,{mobile:true,armor:route==='full'?{crossStoryComplete:true,help:{lives:7}}:undefined})
 const base=path.join(__dirname,'evidence','40-'+route+'-'+build.slice(0,8))
 const observations={}
 const key=page.keyboard
 const wait=(fn,arg,timeout=16000)=>page.waitForFunction(fn,arg,{timeout})
 const action=()=>key.press('s')
 const jump=()=>key.press('Space')
 const room=i=>wait(i=>window.readAcceptanceState().state.room===i,i)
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
 async function go(x){
  const s=(await read()).state
  if(Math.abs(s.x-x)<.046)return
  const d=Math.sign(x-s.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:s.room}))
 }
 async function recover(){
  await wait(()=>{const v=window.readAcceptanceState();return v.city.mailFly===0&&!v.city.message&&v.state.x<1.19})
  await action()
  await wait(()=>window.readAcceptanceState().city.message)
 }
 async function stamp(n){
  await go(8.76)
  await wait(()=>window.readAcceptanceState().state.y<.46)
  await action()
  await room(n)
  const v=await save('message-stamped-'+n,true)
  assert(v.city.message&&v.city.stamps===n&&v.city.checkpoint===n)
 }
 async function start(){
  if(route==='full'){
   await go(3.18)
   await wait(()=>window.readAcceptanceState().city.flow===1)
   const right=await hold('d',async()=>{await ticks(.22);return save('moves-with-crowd')})
   const left=await hold('a',async()=>{await ticks(.22);return save('moves-against-same-crowd')})
   assert(right.city.paceEffect>1.2&&left.city.paceEffect<.72&&right.state.x-left.state.x<.78)
   await wait(()=>window.readAcceptanceState().city.heatLoss>0)
   const lost=await save('hot-key-drops-message',true)
   assert(!lost.city.message&&lost.city.dropped===1&&lost.city.lastReason.includes('caliente'))
   await recover()
   const recovered=await save('message-from-last-checkpoint',true)
   assert(recovered.city.recovered===1&&recovered.city.checkpoint===0)
   await go(5.08)
   await wait(()=>window.readAcceptanceState().city.heat>.39)
   await hold('s',()=>wait(()=>window.readAcceptanceState().city.cooled>.29))
   const cool=await save('fountain-cools-real-key',true)
   assert(cool.city.key&&cool.city.heat<.37)
  }
  await stamp(1)
  const v=await save(route==='full'?'visible-rival-won-and-shortcut-closed':'beat-visible-rival-and-earn-shortcut',true)
  assert(route==='full'?v.city.rivals[0]===-1&&!v.city.shortcut:v.city.rivals[0]===1&&v.city.shortcut)
 }
 async function bounces(){
  await go(2.38)
  if(route==='full'){
   await wait(()=>!window.readAcceptanceState().city.bounceWindow)
   await jump()
   await wait(()=>window.readAcceptanceState().city.bounceMiss>0)
   const early=await save('weak-mistimed-hammock',true)
   assert(early.city.lastBounce<6&&early.city.bounceCombo===0)
   await wait(()=>window.readAcceptanceState().state.y<.04)
  }
  await wait(()=>window.readAcceptanceState().city.bounceWindow)
  await jump()
  await wait(()=>window.readAcceptanceState().city.bounceCombo===1)
  const first=await save('first-perfect-remix-bounce')
  await go(5.70)
  await wait(()=>{const v=window.readAcceptanceState();return v.city.bounceWindow&&v.state.y<.03})
  await jump()
  await wait(()=>window.readAcceptanceState().city.bounceCombo===2)
  const second=await save('second-perfect-remix-bounce',true)
  assert(second.city.lastBounce>first.city.lastBounce)
  await stamp(2)
 }
 async function current(){
  if(route==='full'){
   const entrance=await read()
   await go(3.66)
   await wait(()=>window.readAcceptanceState().city.bridgeDrops>0)
   const faded=await save('stop-dissolves-light-bridge',true)
   assert(faded.city.lastReason.includes('Puente')&&!faded.city.message)
   assert.equal(faded.game.lives,entrance.game.lives-1)
   await recover()
   await hold('d',()=>wait(()=>window.readAcceptanceState().city.currHits>0))
   const rock=await save('current-rock-needs-a-jump',true)
   assert(!rock.city.message&&rock.city.lastReason.includes('Roca'))
   assert.equal(rock.game.lives,faded.game.lives-1)
   await recover()
  }
  await go(4.62)
  await jump()
  await go(6.69)
  const held=await save('move-keeps-light-bridge-and-jump-clears-rock',true)
  assert(held.city.currentCross&&held.city.bridge>.9&&held.city.message)
  await stamp(3)
 }
 async function shadow(){
  if(route==='full'){
   await hold('d',()=>wait(()=>window.readAcceptanceState().city.guardHits>0))
   await save('lit-lantern-alerts-guard',true)
   await recover()
  }
  await go(2.11)
  await action()
  await wait(()=>!window.readAcceptanceState().city.lit)
  await go(7.05)
  await action()
  await wait(()=>window.readAcceptanceState().city.lamp&&window.readAcceptanceState().city.lit)
  const lit=await save('cross-in-shadow-relight-at-far-end',true)
  assert(lit.city.stealth&&lit.city.message)
  await stamp(4)
 }
 async function wind(withErrors){
  if(withErrors){
   await go(2.22)
   await action()
   await wait(()=>window.readAcceptanceState().city.lies>0)
   const lie=await save('false-seguro-chest-drops-letter',true)
   assert(lie.city.lastReason.includes('trampa'))
   await recover()
   await go(4.82)
   await wait(()=>window.readAcceptanceState().city.warned)
   const call=await save('viento-before-live-gust',true)
   assert(call.city.gust<.1&&call.speech.some(s=>s.text==='¡Viento!'))
   await wait(()=>window.readAcceptanceState().city.windLoss>0)
   const torn=await save('wind-physically-takes-message',true)
   assert(torn.city.mailFly>0&&!torn.city.message&&torn.city.mailX>4.2)
   await recover()
  }
  await go(3.79)
  await wait(()=>{const v=window.readAcceptanceState();return v.city.safeGust>.68&&v.city.sheltered&&v.city.message})
  const sheltered=await save('pillar-protects-letter-through-wind',true)
  assert(sheltered.city.message)
  await wait(()=>!window.readAcceptanceState().city.warned)
  await stamp(5)
 }
 async function lifts(){
  await go(3.05)
  await wait(()=>window.readAcceptanceState().city.ride===1)
  const first=await save('left-cab-boarded',true)
  await ticks(.28)
  const motion=await save('cabs-move-in-opposite-phases')
  assert((motion.city.leftCab-first.city.leftCab)*(motion.city.rightCab-first.city.rightCab)<0)
  if(route==='full'){
   await wait(()=>!window.readAcceptanceState().city.cabWindow)
   await jump()
   await room(4)
   const dropped=await save('mistimed-transfer-returns-to-previous-gallery',true)
   assert(dropped.city.liftDrops===1&&dropped.city.stamps===4)
   assert.equal(dropped.game.lives,first.game.lives-1)
   await recover()
   await wind(false)
   await go(3.05)
   await wait(()=>window.readAcceptanceState().city.ride===1)
  }
  await wait(()=>{const v=window.readAcceptanceState();return v.city.cabWindow&&Math.abs(v.city.leftCab-v.city.rightCab)<.41})
  await jump()
  await go(6.07)
  await wait(()=>window.readAcceptanceState().city.ride===2)
  const transfer=await save('real-midshaft-transfer',true)
  assert(transfer.city.transfers===1&&Math.abs(transfer.state.y-transfer.city.rightCab)<.05)
  await hold('d',()=>room(6))
  await save('right-cab-reaches-choir',true)
 }
 async function bell(i,wrong=false){
  const offset=wrong?.61:.13
  await wait(({i,offset})=>{
   const a=window.readAcceptanceState().state.a
   const lead=i*.94+offset
   const diff=((a-lead)%2.82+2.82)%2.82
   return diff<.105
  },{i,offset})
  // The later takeoff reaches the bell after its sounding window closes.
  await jump()
  await go([2.53,4.98,7.43][i])
  if(wrong)await wait(()=>window.readAcceptanceState().city.bellFall>0)
  else{
   await wait(i=>window.readAcceptanceState().city.bellFlight>=i+1,i)
   await go([3.67,6.10,8.71][i])
  }
 }
 async function choir(){
  await action()
  if(route==='full'){
   await wait(()=>window.readAcceptanceState().city.shortcutDenied>0)
   const closed=await save('lost-rival-closes-shortcut',true)
   assert(!closed.city.shortcut&&closed.city.rivals[0]===-1)
   await bell(0,true)
   const silent=await save('silent-bell-drops-message',true)
   assert(silent.city.bellFall===1&&!silent.city.message)
   assert.equal(silent.game.lives,closed.game.lives-1)
   await recover()
   await bell(0)
  }else{
   await wait(()=>window.readAcceptanceState().city.shortcutUsed)
   const open=await save('winning-opens-physical-shortcut',true)
   assert(open.city.shortcutUsed&&open.city.bellFlight===1&&open.state.x>3.5)
  }
  await bell(1)
  await bell(2)
  await room(7)
  const light=await save('sounding-bells-supported-crossing',true)
  assert(light.city.bellFlight===3&&light.city.tones>=3)
  const notes=light.tones.filter(v=>[366.8,462,548.8].some(p=>Math.abs(v.value-p)<.03))
  assert(new Set(notes.map(o=>Math.round(o.value))).size===3)
 }
 async function deniedAt(x,missing,n){
  await go(x)
  await action()
  await hold('d',()=>wait(n=>window.readAcceptanceState().city.denied>=n,n))
  const denied=await save('gold-gate-missing-'+['','key','lamp','letter'][n],true)
  assert(denied.city.missing===missing&&!denied.city.opened&&denied.state.x<8.60)
  await go(x)
  await action()
 }
 async function final(){
  if(route==='full'){
   await deniedAt(2.12,'llave cuadrada',1)
   await deniedAt(4.02,'farol encendido',2)
   await deniedAt(5.75,'mensaje',3)
  }
  await go(9.38)
  await room(8)
  const hall=await save('behind-camera-staircase',true)
  assert(hall.city.opened&&hall.city.message&&hall.city.key&&hall.city.lit&&!hall.state.front&&hall.state.back)
  if(route==='full'){
   await wait(()=>window.readAcceptanceState().city.finalMisses===1)
   const wrong=await save('wrong-vocabulary-fork-stops-and-retries',true)
   assert(wrong.city.finalIndex===0&&wrong.state.msg.includes('Izquierda'))
   const cdp=await page.context().newCDPSession(page)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x:76,y:483}]})
   try{await wait(()=>window.readAcceptanceState().state.x<=2.80)}
   finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   const steer=await save('touch-steers-into-left-vocabulary-fork',true)
   assert(steer.state.x<3.1&&steer.speech.some(v=>v.text==='Izquierda · casa'))
  }else await go(2.70)
  await wait(()=>window.readAcceptanceState().city.finalIndex===1)
  for(const [i,x] of [7.30,5.01,2.71,7.32].entries()){
   await go(x)
   await wait(i=>window.readAcceptanceState().city.finalIndex===i+2,i)
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const done=await save('message-delivered-through-all-five-forks',true)
  assert(done.game.coins>=33&&['Izquierda · casa','Derecha · puente','Centro · luz','Izquierda · llave','Derecha · mensaje'].every(text=>done.speech.some(v=>v.text===text)))
 }
 try{
  await start()
  await bounces()
  await current()
  await shadow()
  await wind(route==='full')
  await lifts()
  await choir()
  await final()
  assert.deepEqual(errors,[])
 }catch(error){
  await save('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
