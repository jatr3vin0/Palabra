const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'quiet'
assert(['quiet','gold','beam','map','oil','echo'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(34,{mobile:true})
 const base=path.join(__dirname,'evidence','34-'+route+'-'+build.slice(0,8))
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
 async function go(x){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.043)return
  const d=Math.sign(x-start.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:start.room}))
 }
 async function readyJump(x){
  await wait(()=>window.readAcceptanceState().state.y===0)
  await jump()
  await go(x)
 }
 async function angle(n){
  await action()
  await wait(n=>window.readAcceptanceState().tomb.angle===n,n)
 }
 async function crateSolve(){
  await wait(()=>window.readAcceptanceState().state.y===0)
  await hold('d',()=>wait(()=>window.readAcceptanceState().tomb.stoneLatch))
  const plate=await capture('block-and-player-supply-two-real-weights',true)
  assert(plate.tomb.weightFirst===2&&plate.tomb.stoneLatch)
 }
 async function jumpCrate(target){
  const f=await read()
  if(Math.abs(f.state.x-f.tomb.block)<.67){
   await readyJump(target)
  }else await go(target)
 }
 async function enterQuiet(){
  await go(4.17)
  await angle(1)
  await angle(2)
  await wait(()=>window.readAcceptanceState().tomb.seal)
  await crateSolve()
  await jumpCrate(8.22)
  await action()
  await room(1)
 }
 async function tapTouch(selector){
  const b=await page.locator(selector).boundingBox()
  assert(b)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 async function partner(){
  await go(3.32)
  await action()
  await wait(()=>window.readAcceptanceState().tomb.freed)
  const freed=await capture('libertad-releases-the-prisoner',true)
  await go(2.15)
  await action()
  await wait(()=>!window.readAcceptanceState().tomb.lit)
  await go(4.18)
  await action()
  await wait(()=>{const t=window.readAcceptanceState().tomb;return t.partnerLamp&&t.guardians.some(m=>m.room===1&&m.mode==='segunda luz')})
  const second=await capture('prisoner-lamp-draws-guardian-with-player-lamp-off',true)
  assert(!second.tomb.lit)
  await go(5.27)
  await wait(x=>window.readAcceptanceState().tomb.partner>x+.31,freed.tomb.partner)
  const single=await capture('one-person-alone-has-insufficient-weight',true)
  assert(single.tomb.partnerWeight<2&&!single.tomb.secondLatch)
  await action()
  await wait(()=>window.readAcceptanceState().tomb.secondLatch)
  const held=await capture('partner-walks-onto-weight-plate',true)
  assert(held.tomb.partnerMode==='peso'&&held.tomb.partnerWeight===2)
  await go(6.88)
  const heldWhileCrossing=await capture('partner-holds-plate-while-pilgrim-crosses',true)
  assert(heldWhileCrossing.tomb.partner<5.66&&heldWhileCrossing.state.x>6.6)
  await hold('d',()=>ticks(.22))
  const blocked=await capture('player-cannot-cross-small-gap-alone',true)
  assert(blocked.state.x<=7.11&&!blocked.tomb.slotOpen)
  await go(6.9)
  await action()
  await wait(()=>window.readAcceptanceState().tomb.partnerMode==='pasa')
  const order=await capture('ordered-partner-through-small-gap',true)
  assert(order.tomb.partner<7.11)
  await wait(()=>window.readAcceptanceState().tomb.slotOpen)
  const open=await capture('partner-opens-gap-from-the-far-side',true)
  assert(open.tomb.partner>7.55)
 }
 async function escape(){
  await go(8.19)
  await wait(()=>window.readAcceptanceState().tomb.collapse>=3)
  const rubble=await capture('three-sections-collapse-behind-progress',true)
  assert(rubble.tomb.rubble===5.68)
  await hold('a',()=>wait(()=>window.readAcceptanceState().tomb.backtracks>0))
  const blocked=await capture('return-route-physically-blocked-by-rubble',true)
  assert(blocked.state.x>5.67)
  if(route==='gold'){
   await go(8.22)
   await action()
   await room(5)
   await capture('entered-visible-gold-chamber',true)
   await go(5.22)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.greed)
   const gold=await capture('ore-awakes-all-patrols-and-earns-nine',true)
   assert(gold.tomb.guardians.every(g=>g.awake)&&gold.state.coins>=11)
   await go(1.13)
   await action()
   await room(1)
  }else{
   await capture('quiet-path-leaves-gold-alone',true)
  }
  await go(9.37)
  await action()
  await room(2)
  const lift=await capture('different-salida-pipe-reaches-lift-with-partner',true)
  assert(lift.tomb.lastPipe.startsWith('Salida')&&lift.tomb.freed)
  await action()
  await wait(()=>window.readAcceptanceState().tomb.early>0)
  await capture('early-flash-spends-oil-but-does-not-defend',true)
  await wait(()=>window.readAcceptanceState().tomb.ready)
  const warn=await capture('climbers-rise-before-the-ahora-window',true)
  assert(warn.tomb.rise>lift.tomb.rise&&warn.tomb.climbers[1]>lift.tomb.climbers[1]+.42)
  await wait(()=>window.readAcceptanceState().tomb.late>0)
  const late=await capture('late-flash-loses-platform-height',true)
  assert(late.tomb.flashes===0&&late.state.msg.startsWith('Tarde'))
  for(let i=0;i<7&&(await read()).inChallenge;i++){
   if((await read()).tomb.flashes>=3)break
   await wait(()=>{const t=window.readAcceptanceState().tomb;return t?.ready})
   const before=await read()
   if(route==='quiet')await tapTouch('[data-key=ArrowDown]')
   else await action()
   await wait(n=>{const v=window.readAcceptanceState();return !v.inChallenge||v.tomb.flashes>n},before.tomb.flashes)
   const after=await capture('timed-flash-repels-climbers-'+i,true)
   assert(!after.inChallenge||after.tomb.climbers[1]<before.tomb.climbers[1])
  }
  await wait(()=>{const v=window.readAcceptanceState();return !v.inChallenge||v.tomb.finished})
  const dawn=await capture('saved-prisoner-at-dawn',true)
  assert(!dawn.inChallenge||dawn.tomb.freed)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const done=await capture('dawn-shield-and-coins-awarded',true)
  assert(done.game.coins>=(route==='gold'?21:12))
  assert.equal(done.game.shield,route==='gold'?0:1)
 }
 try{
  if(route==='oil'){
   await go(1.23)
   let before=await capture('running-oil-start')
   await hold('d',()=>ticks(.15))
   const running=await capture('running-is-brighter-but-consumes-faster',true)
   before=await capture('walking-oil-start')
   await hold('s',()=>hold('a',()=>ticks(.2)))
   const walking=await capture('walking-conserves-oil',true)
   assert(running.tomb.oilRate>=1.25&&walking.tomb.oilRate<.51)
   assert(walking.tomb.oil<before.tomb.oil)
   await go(1.54)
   const jar=await capture('raised-oil-jar-off-the-floor-route',true)
   await jump()
   await wait(()=>window.readAcceptanceState().state.y>.72)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.jar)
   const filled=await capture('jump-reaches-extra-oil-and-restores-radius',true)
   assert(filled.tomb.oil>jar.tomb.oil+1.7&&filled.tomb.radius>jar.tomb.radius+.38)
   return
  }

  if(route==='map'){
   await go(4.17)
   await crateSolve()
   await jumpCrate(9.56)
   await action()
   await room(4)
   const first=await capture('first-tesoro-pipe-reaches-hidden-cache',true)
   assert(first.tomb.visits===1)
   await go(6.87)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.cache)
   await capture('optional-pipe-cache-oil-and-treasure',true)
   await go(9.16)
   await action()
   await room(0)
   const lie=await capture('same-mouth-reads-entrada-after-first-use',true)
   assert(lie.tomb.lastPipe.startsWith('Tumba')&&lie.tomb.visits===1)
   await go(9.56)
   await action()
   await room(4)
   const again=await capture('changed-mouth-still-leads-to-hidden-room',true)
   assert(again.tomb.visits===2&&!again.tomb.lastPipe.startsWith('Entrada'))
   await go(1.12)
   await action()
   await room(0)
   const entry=await capture('true-entrada-pipe-returns-to-left-gallery',true)
   assert(entry.state.x<3.02&&entry.tomb.lastPipe.startsWith('Entrada'))
   return
  }

  if(route==='beam'){
   await go(4.17)
   await angle(1)
   await capture('wrong-mirror-angle-rotates-visible-path',true)
   await readyJump(5.34)
   await go(8.25)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.blockedPipes>0)
   const sealed=await capture('wrong-beam-does-not-open-seal',true)
   assert(!sealed.tomb.seal&&sealed.state.msg.startsWith('Sello'))
   await go(5.38)
   await readyJump(4.18)
   await angle(2)
   await wait(()=>window.readAcceptanceState().tomb.seal)
   const opened=await capture('aligned-beam-heats-and-burns-seal',true)
   assert(opened.tomb.beamHeat>.69)
   await readyJump(5.33)
   await go(8.25)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.blockedPipes>=2)
   const empty=await capture('unweighted-open-tomb-still-denies-entry',true)
   assert(empty.state.msg.startsWith('Peso')&&!empty.tomb.stoneLatch)
   await go(5.42)
   await readyJump(3.98)
   await crateSolve()
   await jumpCrate(8.22)
   await action()
   await room(1)
   await capture('both-seal-and-weight-permit-tomb-entry',true)
   return
  }

  if(route==='echo'){
   await go(4.13)
   await crateSolve()
   await jumpCrate(7.02)
   await wait(()=>window.readAcceptanceState().tomb.guardians[0].mode==='lámpara')
   const chase=await capture('guardian-approaches-the-lit-player-lamp',true)
   await action()
   await wait(()=>!window.readAcceptanceState().tomb.lit)
   const dark=await capture('apaga-stops-light-pursuit-and-loses-radius',true)
   assert(chase.tomb.radius>dark.tomb.radius+1&&dark.tomb.guardians[0].mode==='sin luz')
   await go(7.54)
   await action()
   await wait(()=>window.readAcceptanceState().tomb.echoCount===1)
   await ticks(.36)
   const echo=await capture('dark-clap-expands-and-outlines-walls-and-trap',true)
   assert(echo.tomb.wave>1.6&&echo.speech.some(line=>line.text==='¡Escucha!'))
   await wait(()=>window.readAcceptanceState().tomb.echo===0)
   await capture('outlined-trap-fades-with-the-echo',true)
   for(let i=0;i<4;i++){await action();await ticks(.09)}
   const wake=await capture('repeated-echoes-wake-actual-guardian',true)
   assert(wake.tomb.awoken>0&&wake.tomb.guardians[0].awake&&!wake.tomb.lit)
   await go(8.03)
   assert.equal((await read()).tomb.guardHits,dark.tomb.guardHits)
   await go(7.02)
   await action()
   await wait(()=>{const t=window.readAcceptanceState().tomb;return t.lit&&t.guardians[0].mode==='lámpara'})
   const relit=await capture('enciende-restores-sight-and-danger',true)
   assert(relit.tomb.radius>dark.tomb.radius+1)
   await wait(hits=>window.readAcceptanceState().tomb.guardHits>hits,relit.tomb.guardHits)
   await capture('relit-guardian-has-a-real-collision',true)
   return
  }

  await enterQuiet()
  await partner()
  await escape()
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
