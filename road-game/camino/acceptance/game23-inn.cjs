const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'shortcut'
assert(['shortcut','shelves'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(23,{mobile:true})
 const output=path.join(__dirname,'evidence','23-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 const act=()=>keys.press('s')
 const jump=()=>keys.press('Space')
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 const room=index=>wait(index=>window.readAcceptanceState().state.room===index,index)
 const art=value=>wait(value=>window.readAcceptanceState().state.art===value,value)
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+dt)
 }
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.036)return
  const axis=start.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis,room})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||s.room!==room||(axis==='d'?s.x>=x:s.x<=x)
   },{x,axis,room:start.room})
  }finally{await keys.up(axis)}
 }
 async function stackTwo(){
  for(let i=0;i<2;i++){
   const x=(await read()).inn.sacks.find(x=>x>=0)
   assert(x>=2.42)
   await go(x)
   await act()
   await art('sack')
   await go(4.12)
   await act()
   await wait(n=>window.readAcceptanceState().inn.stack===n,i+1)
  }
 }
 async function ontoStack(){
  await go(4.12)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await jump()
  await wait(()=>window.readAcceptanceState().inn.support===2)
 }
 async function charged(amount){
  await keys.down('s')
  try{
   await wait(amount=>window.readAcceptanceState().inn.charge>=amount,amount)
   await jump()
   await wait(()=>window.readAcceptanceState().state.v>5)
  }finally{await keys.up('s')}
 }
 async function catchBall(x){
  await go(x)
  await wait(()=>{const v=window.readAcceptanceState();return Math.abs(v.state.x-v.inn.ball)<.49&&v.inn.by<.49})
  await act()
  await art('ball')
 }
 async function deliver(x,dish,n,touch=false){
  if((await read()).state.x>6.8){
   await keys.down('s')
   try{await go(x)}finally{await keys.up('s')}
  }else await go(x)
  await act()
  await art(dish)
  const cdp=touch?await page.context().newCDPSession(page):null
  if(cdp){
   const box=await page.locator('[data-key=ArrowDown]').boundingBox()
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]})
  }else await keys.down('s')
  try{
   await go(5.32)
   if(n===1)await capture('steady-tray-on-despacio-beam',true)
   await go(7.47)
   await wait(n=>window.readAcceptanceState().measure===n,n)
  }finally{
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await keys.up('s')
  }
  return capture('served-'+dish,true)
 }

 try{
  if(route==='shortcut'){
   const hint=await capture('main-room-with-hidden-dumbwaiter',true)
   assert(!hint.inn.foundLift)
   await go(.65)
   const discovered=await capture('discover-hidden-dumbwaiter-and-hear-tres-panes',true)
   assert(discovered.inn.foundLift&&discovered.inn.basket===0)
   assert(discovered.speech.some(cue=>cue.text==='Tres panes'))
   for(let i=1;i<=3;i++){
    await go(.65)
    await act()
    await art('bread')
    await go(1.62)
    await act()
    await wait(i=>window.readAcceptanceState().inn.basket===i,i)
    const loaded=await capture('placed-bread-'+i,true)
    assert(loaded.state.room===0&&loaded.inn.lift===0)
   }
   await act()
   await wait(()=>window.readAcceptanceState().state.y>=1.2)
   const rising=await capture('dumbwaiter-lifts-pilgrim-and-three-loaves',true)
   assert(rising.inn.lift>0&&rising.inn.basket===3)
   assert(rising.speech.some(cue=>cue.text==='Tres panes'))
   await room(1)
   await capture('the-shortcut-reaches-the-next-floor',true)
  }else{
   await go(2.04)
   await jump()
   await wait(()=>window.readAcceptanceState().inn.support===1)
   const low=await capture('ordinary-jump-reaches-bajo',true)
   assert(low.state.y===1.08&&low.inn.low)
   await go(2.57)
   await wait(()=>window.readAcceptanceState().state.y===0)
   const pushBefore=(await read()).inn.sacks[0]
   await go(2.91)
   const push=await capture('pushed-a-real-flour-sack',true)
   assert(push.inn.sacks[0]>pushBefore)
   await stackTwo()
   await ontoStack()
   const supported=await capture('two-stacked-sacks-support-pilgrim',true)
   assert(supported.state.y>1.1)
   await jump()
   await go(6.02)
   await wait(()=>{const v=window.readAcceptanceState();return v.state.v<0&&v.state.y>2})
   const short=await capture('ordinary-jump-is-too-short-for-alto',true)
   assert(short.state.room===0&&short.state.y<2.85)
   await wait(()=>window.readAcceptanceState().inn.stackTime<2.4)
   const compressed=await capture('se-hunde-sacks-visibly-compress',true)
   assert(compressed.speech.some(cue=>cue.text==='Se hunde'))
   await wait(()=>window.readAcceptanceState().inn.stack===0)
   await capture('expired-stack-disappears-as-a-usable-route',true)
   await stackTwo()
   await ontoStack()
   await charged(1.4)
   await msg('Techo')
   const over=await capture('overcharge-knocks-sacks-off-the-shelf',true)
   assert(over.inn.stack===0&&over.state.v<0)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await stackTwo()
   await ontoStack()
   await charged(.72)
   await go(6.15)
   await room(1)
   await capture('rebuild-and-correct-charge-reaches-alto',true)
  }

  if(route==='shortcut'){
   await act()
   await art('ball')
   await go(3.08)
   await jump()
   await wait(()=>window.readAcceptanceState().state.y>.53)
   await act()
   await msg('Rebota')
   const rebound=await capture('high-throw-rebounds-from-closed-gate',true)
   assert(rebound.inn.bx<0&&!rebound.inn.gate)
   await catchBall(1.46)
   await go(3.08)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await act()
  }else{
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().inn.bx>3)}
   finally{await keys.up('d')}
   const kicked=await capture('player-kicks-the-uncarried-ball',true)
   assert(kicked.state.art===''&&kicked.inn.by===0)
  }
  await msg('Por debajo')
  const rolled=await capture('same-ball-rolls-under-shut-gate',true)
  assert(rolled.inn.by===0&&!rolled.inn.gate)
  await wait(()=>window.readAcceptanceState().inn.gate)
  await capture('ball-presses-switch-and-opens-player-route',true)
  await catchBall(3.57)
  await go(5.2)
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.54)
  await act()
  await wait(()=>!window.readAcceptanceState().inn.defender)
  const defender=await capture('high-ball-knocks-away-defender',true)
  assert(defender.inn.by>.62)
  await wait(()=>window.readAcceptanceState().inn.scored)
  await capture('same-ball-scores-and-can-be-recovered',true)
  await go(7.02)
  await act()
  await art('ball')
  await capture('retrieved-ball-after-scoring',true)
  await wait(()=>window.readAcceptanceState().state.a%3.8<.65)
  await keys.down('d')
  try{
   await wait(()=>{const v=window.readAcceptanceState();return v.state.x===7.8&&v.inn.descending})
   const busy=await capture('descending-guest-blocks-the-espera-landing',true)
   await ticks(.25)
   assert.equal((await read()).state.x,busy.state.x)
   await wait(()=>window.readAcceptanceState().inn.ladder>.25)
   await capture('climbs-after-guest-has-passed',true)
   await room(2)
  }finally{await keys.up('d')}

  const pantry=await capture('pan-sopa-agua-visible-with-order-timer',true)
  assert(pantry.inn.timer>32)
  await ticks(.25)
  const ordinaryTraffic=await capture('regular-guest-traffic-pace')
  if(route==='shortcut'){
   await go(1.05)
   await act()
   await art('bread')
   await go(2.2)
   const tilted=await capture('running-tilts-loaded-tray',true)
   assert(tilted.inn.tilt>.14)
   await jump()
   await ticks(.08)
   await jump()
   await msg('¡Derrame!')
   const spilled=await capture('jump-spills-tray-and-drops-dish',true)
   assert(spilled.state.art===''&&spilled.inn.spill>0)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await act()
   await msg('Derrame · Busca')
   await capture('empty-hand-cannot-clean-soup',true)
   await keys.down('d')
   try{await ticks(.125)}finally{await keys.up('d')}
   const release=await capture('released-steering-on-spilled-soup')
   await ticks(.19)
   const skid=await capture('soup-skid-continues-after-release',true)
   assert(skid.state.x>release.state.x+.04)
   await go(.24)
   await go(.42)
   await act()
   await art('sack')
   await act()
   await msg('Harina · Suelo seco')
   const cleaned=await capture('thrown-harina-dries-soup',true)
   assert(cleaned.inn.spill===-1&&cleaned.inn.washed>0)
   await go(release.state.x-.48)
   await keys.down('d')
   try{await ticks(.12)}finally{await keys.up('d')}
   const dry=await capture('released-steering-on-dry-floor')
   await ticks(.19)
   const stationary=await capture('dry-floor-stops-with-input-release')
   assert(Math.abs(stationary.state.x-dry.state.x)<.04)
   const bread=await deliver(1.05,'bread',1,true)
   const soup=await deliver(2.42,'soup',2)
   const water=await deliver(3.83,'water',3)
   assert.deepEqual([bread.inn.combo,soup.inn.combo,water.inn.combo],[1,2,3])
   assert([bread,soup,water].every((v,i)=>v.state.msg.includes('+'+(i+1))))
  }else{
   await go(3.07)
   const before=await capture('traffic-entrance-and-exit-preview',true)
   await go(5.53)
   await msg('Sopa derramada')
   const struck=await capture('guest-contact-spills-soup-and-loses-time',true)
   assert(before.inn.timer-struck.inn.timer-(struck.state.t-before.state.t)>1.35)
   const bread=await deliver(1.05,'bread',1)
   assert.equal(bread.inn.combo,1)
   const water=await deliver(3.83,'water',2)
   assert(water.inn.combo===0&&water.state.msg.includes('sin cadena'))
   const soup=await deliver(2.42,'soup',3)
   assert.equal(soup.inn.combo,1)
  }
  const closing=await capture('closing-bell-and-spanish-call-start-final-run',true)
  assert(closing.speech.some(cue=>cue.text==='¡Cerramos!'))
  await ticks(.22)
  const rush=await capture('guests-move-faster-after-the-bell',true)
  const rate=(a,b)=>(b.inn.guestClock-a.inn.guestClock)/(b.state.t-a.state.t)
  assert(rate(closing,rush)>2*rate(pantry,ordinaryTraffic))
  if(route==='shelves'){
   for(let i=1;i<=3;i++){
    await wait(i=>window.readAcceptanceState().inn.darkFloors===i,i)
    await capture('floor-darkens-'+i,true)
   }
   await msg('Cerrado · Vuelve')
   const late=await capture('closing-deadline-local-retry-keeps-all-orders',true)
   assert(late.measure===3&&late.inn.timer>7&&Math.abs(late.state.x-5.05)<.1)
  }
  for(let attempt=0;attempt<6;attempt++){
   const v=await read()
   if(!v.inChallenge)break
   if(!v.state.y)await jump()
   await keys.down('d')
   try{
    await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},v.state.t+.34)
   }finally{await keys.up('d')}
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const complete=await capture('door-reached-before-last-floor-closes',true)
  if(route==='shortcut')assert(complete.game.shield>=1&&complete.game.hints>=1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
