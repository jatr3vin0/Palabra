const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'inside'
assert(['inside','outside','queue'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(19,{mobile:true})
 const output=path.join(__dirname,'evidence','19.01-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},t+amount)
 }
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.06)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const v=window.readAcceptanceState()
    const s=v.state
    return !v.inChallenge||s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  await ticks(.07)
 }
 async function cadence(label){
  await keys.down('d')
  try{
   const start=await capture(label+'-start')
   await ticks(.17)
   const end=await capture(label+'-end',true)
   return (end.state.x-start.state.x)/(end.state.t-start.state.t)
  }finally{await keys.up('d')}
 }
 async function recover(){
  await keys.down('a')
  try{await wait(()=>window.readAcceptanceState().state.art==='heart')}
  finally{await keys.up('a')}
 }
 try{
  const start=await capture('palace-start-dawn-and-heart')
  if(route==='inside'){
   const plain=await cadence('without-armor')
   await go(1,0)
   await act()
   await wait(()=>window.readAcceptanceState().state.msg==='Protección activa')
   const armored=await cadence('with-armor')
   assert(armored<plain*.76)
  }
  await go(4,0)
  await wait(()=>window.readAcceptanceState().state.y>2.66)
  const top=await capture('tercero-cabin-top-opposite-enemy-cabin',true)
  if(route==='inside'){
   await wait(()=>{const s=window.readAcceptanceState().state;return s.y>1.45&&s.y<2.05})
   const second=await capture('missed-top-stop-descends-past-segundo',true)
   assert(second.clinic.counterLift>top.clinic.counterLift+.55)
   await wait(()=>window.readAcceptanceState().state.y<1.22)
   await act()
   const paused=await capture('primero-stop-holds-elevator',true)
   await ticks(.43)
   const still=await capture('cabin-actually-stops-for-transfer',true)
   assert(Math.abs(still.state.y-paused.state.y)<.035)
   assert(top.state.y>still.state.y+1.2)
   await act()
   await wait(()=>window.readAcceptanceState().state.room===1)
   await capture('dentro-enters-the-slow-staircase',true)
   const inside=await cadence('indoor-stair-speed')
   assert(inside<2.25)
   await go(6.93,1)
   await wait(()=>window.readAcceptanceState().state.msg.includes('Escudo roto'))
   const guard=await capture('armor-absorbs-chandelier-and-keeps-heart',true)
   assert(guard.state.art==='heart')
   await wait(()=>!window.readAcceptanceState().state.art)
   const drop=await capture('unprotected-hit-drops-and-bounces-heart',true)
   assert(drop.state.msg.includes('Recupera'))
   await recover()
   await capture('recover-heart-through-movement-before-loss',true)
   await go(6.93,1)
   await wait(()=>!window.readAcceptanceState().state.art)
   await wait(()=>window.readAcceptanceState().state.msg.includes('Corazón perdido'))
   const lost=await capture('lost-heart-causes-local-recovery',true)
   assert(lost.state.x<1.15&&lost.state.room===1)
   await go(5.82,1)
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return s.a%3<.58
   })
   await go(9.16,1)
  }else{
   await act()
   await wait(()=>window.readAcceptanceState().state.room===1)
   await capture('tercero-stop-opens-fuera-transfer',true)
   const outside=await cadence('outdoor-walk-speed')
   assert(outside>3.3)
   await go(3.64,1)
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Salta antes'))}
   finally{await keys.up('d')}
   await capture('walking-into-outside-gap-rebounds',true)
   await keys.down('d')
   try{
    await keys.press('Space')
    await wait(()=>window.readAcceptanceState().state.x>6.07)
    await capture('timed-cruza-jump-clears-transfer',true)
    if(route!=='queue')await wait(()=>window.readAcceptanceState().state.room===2)
   }finally{await keys.up('d')}
   if(route==='queue'){
    await go(6.92,1)
    await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Cae la lámpara!'))
    const shadow=await capture('creak-and-cae-shadow-before-lamp-drops',true)
    assert(shadow.tones.some(tone=>Math.abs(tone.value-168)<1))
    await wait(()=>window.readAcceptanceState().state.a%3>2.31&&window.readAcceptanceState().state.a%3<2.52)
    await keys.press('Space')
    await go(9.12,1)
   }
  }

  const clinic=await capture('clinic-arrival-before-bell',true)
  assert(clinic.state.room===2)
  if(route==='queue'){
   await go(6.58,2)
   await wait(()=>{
    const {state:s,clinic:c}=window.readAcceptanceState()
    const behind=(c.guard-s.x)*c.direction
    return behind>.52&&behind<1.19
   })
   await act()
   await wait(()=>window.readAcceptanceState().clinic.key)
   await keys.down('s')
   try{
    await go(8.69,2)
    const closed=await capture('clinic-gate-stays-closed-with-key-before-bell',true)
    assert(closed.clinic.key&&!closed.clinic.bell&&closed.state.art==='heart')
    await wait(()=>window.readAcceptanceState().state.msg==='¡Cuidado!')
    const defended=await capture('clinic-bird-warns-while-pilgrim-braces',true)
    assert(defended.state.art==='heart')
    await wait(()=>window.readAcceptanceState().clinic.bell)
    const opened=await capture('clinic-bell-opens-protected-delivery',true)
    assert(opened.state.art==='heart'&&opened.tones.some(tone=>Math.abs(tone.value-1078)<1))
    await wait(()=>!window.readAcceptanceState().inChallenge)
   }finally{await keys.up('s')}
   await capture('defended-queue-completes-with-heart',true)
   assert.deepEqual(errors,[])
   return
  }
  if(route==='inside'){
   await go(8.72,2)
   await wait(()=>!window.readAcceptanceState().state.art)
   const bird=await capture('unprotected-bird-strike-drops-cargo',true)
   assert(bird.state.room===2)
   await recover()
   await capture('save-heart-from-clinic-bird',true)
  }
  const guard=()=>wait(()=>{
   const v=window.readAcceptanceState()
   const x=5+2*Math.sin(v.state.a*2)
   return Math.cos(v.state.a*2)<-.4&&x-v.state.x>.54&&x-v.state.x<1.5
  })
  await go(3.89,2)
  await guard()
  await act()
  const attempted=await capture('try-taking-key-from-front-of-patrol',true)
  assert(!attempted.clinic.key&&attempted.state.msg.startsWith('Te vio'))
  await go(5.83,2)
  await wait(()=>{
   const v=window.readAcceptanceState()
   const x=5+2*Math.sin(v.state.a*2)
   return Math.cos(v.state.a*2)<-.4&&v.state.x-x>.48&&v.state.x-x<1.25
  })
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Llave')
  await capture('slip-behind-patrulla-and-take-key',true)
  if(route==='inside')await wait(()=>window.readAcceptanceState().state.t>=20.1)
  await keys.down('s')
  try{
   await go(8.73,2)
   if((await read()).inChallenge)await capture('waiting-near-clinic-door-for-bell',true)
   await wait(()=>window.readAcceptanceState().state.msg?.startsWith('Corazón entregado'))
   const reward=await capture('clinic-delivery-displays-heart-reward',true)
   assert.equal(reward.clinic.reward,route==='outside'?2:1)
   await wait(()=>!window.readAcceptanceState().inChallenge)
  }finally{await keys.up('s')}
  const outcome=await capture('door-and-dawn-reward-'+route,true)
  assert.equal(outcome.game.lives,start.game.lives+(route==='outside'?2:1))
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
