const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'lower'
assert(['upper','lower','shaft2','shaft3'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(22,{mobile:true})
 const output=path.join(__dirname,'evidence','22-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 const action=()=>keys.press('s')
 const jump=()=>keys.press('Space')
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 const room=index=>wait(index=>window.readAcceptanceState().state.room===index,index)
 const measure=n=>wait(n=>window.readAcceptanceState().measure===n,n)
 const cdp=await page.context().newCDPSession(page)
 const canvas=await page.locator('canvas').first().boundingBox()
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+dt)
 }
 async function move(x,touch=false){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.049)return
  const direction=x>start.x?'d':'a'
  if(touch){
   const point={x:canvas.x+canvas.width*(direction==='d'?.82:.18),y:canvas.y+canvas.height*.7,id:1}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x+(direction==='d'?18:-18)}]})
  }else await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const v=window.readAcceptanceState()
    return !v.inChallenge||v.state.room!==room||(direction==='d'?v.state.x>=x:v.state.x<=x)
   },{x,direction,room:start.room})
  }finally{
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await keys.up(direction)
  }
 }
 async function art(value){
  await wait(value=>window.readAcceptanceState().state.art===value,value)
 }
 async function chargeJump(seconds){
  await keys.down('s')
  try{
   await wait(seconds=>window.readAcceptanceState().cave.charge>=seconds,seconds)
   await jump()
   await wait(()=>window.readAcceptanceState().state.y>.035)
  }finally{await keys.up('s')}
 }
 async function mount(){
  await move(3.36)
  await wait(()=>{
   const v=window.readAcceptanceState()
   const target=time=>4.4+2.8*(.5-.5*Math.cos(time*.96))
   return v.cave.ledge&&target(v.state.a+.9)<6.47&&target(v.state.a+4.15)>5.35
  })
  const {state:s}=await read()
  const target=4.4+2.8*(.5-.5*Math.cos((s.a+.9)*.96))
  await jump()
  await move(target)
  await wait(()=>window.readAcceptanceState().cave.ride>0)
 }
 try{
  if(route==='upper'){
   await move(3.03)
   await action()
   await art('rock')
   await move(4.04)
   await action()
   await msg('Usa la ligera')
   const wrong=await capture('heavy-throw-fails-on-thin-wall',true)
   assert.equal(wrong.measure,0)
  }
  await move(1.06)
  await action()
  await art('stone')
  const lightStart=await capture('light-stone-carried')
  if(route==='upper'){
   await move(3.02)
   await action()
   await msg('Solo una carga')
   const single=await capture('cannot-collect-heavy-while-holding-light',true)
   assert.equal(single.cave.mass,1)
   await move(3.38)
  }else await move(2.64)
  const lightEnd=await capture('light-load-allows-normal-walking')
  if(route==='lower')assert((lightEnd.state.x-lightStart.state.x)/(lightEnd.state.t-lightStart.state.t)>3.4)
  await action()
  await wait(()=>window.readAcceptanceState().cave.roll>0)
  const lightLaunch=await capture('light-throw-release-point')
  await wait(()=>window.readAcceptanceState().cave.weak>=.21)
  const lightArc=await capture('light-stone-distance-after-a-fifth-second',true)
  await capture('light-projectile-airborne',true)
  await measure(1)
  await move(3.02)
  await action()
  await art('rock')
  if(route==='upper'){
   await move(3.38)
   await action()
   await wait(()=>window.readAcceptanceState().cave.roll>0)
   const heavyLaunch=await capture('heavy-throw-release-point')
   await wait(()=>window.readAcceptanceState().cave.weak>=.21)
   const heavyArc=await capture('heavy-stone-distance-after-a-fifth-second',true)
   assert(Math.abs(heavyLaunch.state.x-lightLaunch.state.x)<.08)
   assert(lightArc.cave.roll>heavyArc.cave.roll+.62)
   await msg('Lanza desde más cerca')
   const short=await capture('heavy-stone-falls-short-from-distance',true)
   assert.equal(short.measure,1)
   await move(3.03)
   await action()
   await art('rock')
  }
  const heavyStart=await capture('heavy-stone-carried')
  await move(5.8)
  const heavyEnd=await capture('heavy-load-slows-walking')
  assert((heavyEnd.state.x-heavyStart.state.x)/(heavyEnd.state.t-heavyStart.state.t)<2.6)
  await action()
  await wait(()=>window.readAcceptanceState().cave.roll>0)
  await capture('heavy-projectile-airborne',true)
  await measure(2)
  await move(7.03)
  await action()
  await art('fire')
  await move(8.43)
  await keys.down('d')
  try{await msg('Suelta la carga')}finally{await keys.up('d')}
  const refusal=await capture('marked-vine-rejects-carried-torch',true)
  assert.equal(refusal.state.room,0)
  await move(7)
  await action()
  await art('')
  await move(8.85)
  await room(1)
  const shaft=await capture('climbed-with-empty-hands',true)
  await action()
  await msg('Antorcha recuperada')
  const torch=await capture('retrieved-torch-via-the-upper-side',true)
  assert.equal(torch.state.art,'fire')

  if(route==='upper'){
   await move(2.74)
   await jump()
   await wait(()=>{const s=window.readAcceptanceState().state;return s.y>0&&s.v<=0})
   const ordinary=await capture('ordinary-jump-apex')
   assert(ordinary.state.y<1.5)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await chargeJump(1.3)
   await msg('¡Estalactita!')
   const over=await capture('muy-alto-strikes-the-stalactite',true)
   assert(over.state.x<1.15&&over.state.inv>1)
   await move(2.83)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await chargeJump(.73)
   await wait(()=>window.readAcceptanceState().cave.ledge)
   const high=await capture('alto-lands-on-the-real-high-shelf',true)
   assert(high.state.y===2.4&&high.state.v===0)
   await mount()
   const mounted=await capture('beetle-carries-pilgrim',true)
   await wait(()=>window.readAcceptanceState().cave.ride>=1.68)
   const moved=await capture('beetle-moves-with-pilgrim-aboard')
   assert(Math.abs(moved.state.x-mounted.state.x)>.28)
   await msg('¡Se mueve!')
   const warned=await capture('audible-shaking-warning-near-three-seconds',true)
   assert(warned.speech.some(cue=>cue.text==='¡Se mueve!')&&warned.cave.ride>=2.95)
   await msg('Te sacudió')
   const kicked=await capture('ignored-shake-drops-player-at-retry-shelf',true)
   assert(kicked.cave.ride===0&&kicked.state.y===2.4)
   await ticks(.48)
   await mount()
   await wait(()=>{const v=window.readAcceptanceState();return v.cave.ride>=3&&v.state.x>4.83})
   await jump()
   await move(8.6)
   await room(2)
   const above=await capture('timed-dismount-reaches-safe-upper-route',true)
   assert(!above.cave.deep&&above.state.t-shaft.state.t>10)
  }else{
   const shaft=route==='shaft3'?2:route==='shaft2'?1:0
   if(shaft===2){
    await move(2.28)
    await wait(()=>4.4+2.8*(.5-.5*Math.cos((window.readAcceptanceState().state.a+.59)*.96))>5.75)
    await jump()
    await move(4.71)
    await wait(()=>window.readAcceptanceState().state.y===0)
    await capture('landed-on-the-first-rock-rim')
    await wait(()=>4.4+2.8*(.5-.5*Math.cos((window.readAcceptanceState().state.a+.59)*.96))<5.28)
    await jump()
    await move(7.16)
   }else if(shaft===1){
    await move(2.78)
    await jump()
    await move(5.37)
   }else await move(3.75)
   await wait(()=>{const v=window.readAcceptanceState();return v.cave.drop>.24&&v.state.y<0})
   await capture('descending-in-the-one-way-shaft',true)
   await room(2)
   const below=await capture('signposted-drop-commits-to-the-treasure-route',true)
   assert(below.cave.deep&&below.cave.shaft===shaft)
   assert.equal(below.state.coins,observations['climbed-with-empty-hands'].state.coins+4+shaft)
   if(shaft===0)assert(below.state.t-observations['climbed-with-empty-hands'].state.t<5)
   await jump()
   await msg('Sin regreso')
   await capture('jump-cannot-return-up-the-drop',true)
   if(shaft>0){assert.deepEqual(errors,[]);return}
   await move(2.03)
   await action()
   await msg('Solo una carga')
   const packed=await capture('torch-keeps-key-out-of-the-full-inventory',true)
   assert.equal(packed.state.art,'fire')
   await move(1.1)
   await action()
   await art('')
   await wait(()=>window.readAcceptanceState().cave.air<2.3)
   await capture('deep-air-and-light-visibly-deplete',true)
   await msg('Sin aire')
   const dry=await capture('depleted-air-forces-local-recovery',true)
   assert(dry.cave.air>6.85&&dry.state.x<1.1)
   await move(3.94)
   await wait(()=>{const v=window.readAcceptanceState();return v.cave.air>=6.99&&v.state.v>=4.8})
   const vent=await capture('aire-restores-light-and-pushes-upward',true)
   assert(vent.buffers.some(buffer=>Math.abs(buffer.duration-.31)<.002))
   await move(5.04)
   await wait(()=>{const v=window.readAcceptanceState();return v.state.a%4>=1.73&&v.state.a%4<1.99})
   await move(7.03)
   const pebbles=await capture('pebbles-and-dust-warn-before-contact',true)
   assert(pebbles.state.a%4<3.12&&pebbles.speech.some(cue=>cue.text==='¡Arriba!'))
   await msg('¡Derrumbe!')
   const fall=await capture('dust-pebbles-and-arriba-before-real-cave-in',true)
   assert(fall.speech.some(cue=>cue.text==='¡Arriba!')&&fall.state.x<4.1)
   await move(7.03)
   await keys.down('s')
   try{
    const sheltered=await read()
    assert(Math.abs(sheltered.state.x-7)<.58)
    await wait(()=>{const v=window.readAcceptanceState();return v.state.a%4>3.31&&v.state.a%4<3.49})
    const alcove=await capture('ducking-in-refugio-avoids-the-next-fall',true)
    assert(Math.abs(alcove.state.x-sheltered.state.x)<.05&&alcove.state.inv<0&&alcove.state.t-fall.state.t>3.8)
   }finally{await keys.up('s')}
  }

  if(route==='upper'){
   await move(1.05)
   await action()
   await art('')
   await move(3.01)
   await ticks(.7)
   const solid=await capture('duro-holds-when-standing',true)
   assert(solid.state.inv<0&&solid.cave.floorDown===0)
   await move(5.97)
   await msg('¡Suelo frágil!')
   const cracked=await capture('standing-on-fragile-floor-collapses-it',true)
   assert(cracked.cave.floorDown>0&&Math.abs(cracked.state.x-4)<.05)
   await wait(()=>window.readAcceptanceState().cave.floorDown===0)
   await move(5.02)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await move(6.96,true)
   const crossed=await capture('ordinary-touch-run-clears-fragile-floor',true)
   assert(crossed.state.inv<0&&crossed.cave.floorDown===0&&crossed.state.x>=6.96)
   await move(8.49)
   await keys.down('d')
   try{await msg('Cerrado')}finally{await keys.up('d')}
   await capture('locked-door-denies-empty-handed-pilgrim',true)
  }

  await move(2.03)
  await action()
  await art('key')
  const awake=await capture('guardian-awakens-when-key-is-taken',true)
  if(route==='upper'){
   await msg('Guardián ·')
   const hit=await capture('waiting-with-the-key-causes-guardian-hit',true)
   assert(hit.state.x<1.1&&hit.state.inv>1)
   await action()
   await art('')
   const sleep=await capture('suelta-stops-guardian',true)
   await ticks(.52)
   assert.equal((await read()).cave.ghost,sleep.cave.ghost)
   await action()
   await art('key')
  }
  await move(8.72)
  await room(3)
  const gate=await capture('carrying-key-unlocks-real-passage',true)
  assert(gate.state.room>awake.state.room)

  await action()
  await art('rock')
  await move(2.42)
  await action()
  await msg('Lanza desde la repisa')
  await capture('bad-launch-position-does-not-release-stone',true)
  for(let attempt=0;attempt<2;attempt++){
   await jump()
   await move(3.8)
   await wait(()=>window.readAcceptanceState().cave.ledge)
   await action()
   await wait(()=>{const plate=window.readAcceptanceState().cave.plate;return plate>0&&plate<1.99})
   const held=await capture('stone-on-la-placa-opens-door-'+attempt,true)
   assert(held.state.art===''&&held.cave.plate<=2.2)
   if(attempt===0){
    await wait(()=>window.readAcceptanceState().cave.plate<=0)
    await move(8.49)
    await keys.down('d')
    try{await msg('← Activa la placa')}finally{await keys.up('d')}
    const closed=await capture('stone-rolls-off-and-door-blocks-late-player',true)
    assert(closed.state.x===8.5)
    await move(1.0)
    await action()
    await art('rock')
    await move(2.42)
   }
  }
  await move(9.32)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const cleared=await capture('exit-sprint-completes-cave',true)
  if(route==='lower')assert(cleared.game.shield>=1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
