const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'green'
assert(['green','slow','risk','fast','cede','acelera','mass-loaded','mass-empty','touch'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(27,{mobile:true})
 const output=path.join(__dirname,'evidence','27-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:21000})
 const touch=route==='touch'
 const cdp=touch?await page.context().newCDPSession(page):null
 const jump=()=>touch?page.locator('[data-key=Space]').tap():keys.press('Space')
 const act=()=>keys.press('s')
 const at=z=>wait(z=>window.readAcceptanceState().mine?.z>=z,z)
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},t+dt)
 }
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(x-initial)<.08)return
  const axis=initial<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({axis,x})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||(axis==='d'?s.x>=x:s.x<=x)
   },{axis,x})
  }finally{await keys.up(axis)}
 }
 async function pump(n){
  for(let i=0;i<n;i++){await act();await ticks(.06)}
 }
 async function signal(useGreen){
  await go(8.13)
  await keys.down('s')
  try{
   await wait(()=>{const r=window.readAcceptanceState().mine;return r.waiting&&r.speed<.13})
   await wait(()=>!window.readAcceptanceState().mine.green)
   const begin=await capture('red-signal-stops-cart-before-shortcut',true)
   if(useGreen){
    await wait(()=>window.readAcceptanceState().mine.green)
    const allowed=await capture('awaiting-green-loses-position-to-moving-rivals',true)
    assert(allowed.mine.rivals[0].z-begin.mine.rivals[0].z>.24)
    assert(Math.abs(allowed.mine.z-begin.mine.z)<.033)
   }else{
    let upcoming=await read()
    const phase=upcoming.state.t*2.55%(Math.PI*2)
    if(phase>3.68){
     await wait(()=>window.readAcceptanceState().mine.green)
     await wait(()=>!window.readAcceptanceState().mine.green)
     upcoming=await read()
    }
    assert(upcoming.mine.waiting&&!upcoming.mine.green)
   }
  }finally{await keys.up('s')}
  await at(64.08)
  const crossed=await capture(useGreen?'green-shortcut-reduces-remaining-distance':'running-red-spawns-guard-and-loses-shortcut',true)
  if(useGreen)assert(crossed.mine.shortcut&&crossed.mine.end===94&&!crossed.mine.guard)
  else assert(crossed.mine.guard&&!crossed.mine.shortcut&&crossed.mine.end===100)
 }
 async function junction(side,late=false){
  const x=side===0?2.03:8.04
  await go(x)
  await at(side===0?(late?23.31:20.1):(late?67.36:65.32))
  const before=await capture('sign-before-junction-'+side,true)
  await act()
  await wait(({side,late})=>window.readAcceptanceState().mine.switches[side]===(late?2:1),{side,late})
  const after=await capture((late?'late-sparks-at-junction-':'rail-switched-at-junction-')+side,true)
  if(late)assert(after.mine.speed<before.mine.speed-.6&&after.state.msg.includes('Chispas'))
  else assert(after.mine.rail===(side===0?0:2))
 }

 try{
  if(route==='cede'||route==='acelera'){
   const rival=route==='cede'?0:1
   if(rival===0){await pump(2);await go(3.15)}
   else await go(7.25)
   await wait(i=>{
    const v=window.readAcceptanceState(),r=v.mine.rivals[i]
    return Math.abs(r.z-v.mine.position)<1.86&&Math.abs(r.x-v.state.x)<1.13&&r.reply<=0&&(i!==0||r.block>.01)
   },rival)
   const alongside=await capture('alongside-'+route+'-rival',true)
   await act()
   await wait(i=>window.readAcceptanceState().mine.rivals[i].reply>0,rival)
   const reply=await capture('permiso-causes-rival-to-'+route,true)
   assert(reply.speech.some(cue=>cue.text==='¡Permiso!'))
   const offset=reply.mine.rivals[rival].z-reply.mine.position
   await ticks(.48)
   const response=await capture('rival-response-changes-overtaking-gap',true)
   const moved=response.mine.rivals[rival].z-response.mine.position
   if(rival===0){
    assert(alongside.mine.rivals[0].block>0)
    assert(moved<offset-.47)
    assert(Math.abs(response.mine.rivals[0].x-response.state.x)>Math.abs(reply.mine.rivals[0].x-reply.state.x)+.22)
   }else assert(moved>offset+.64)
   assert.deepEqual(errors,[])
   return
  }
  if(route.startsWith('mass-')){
   const loaded=route==='mass-loaded'
   if(!loaded)await go(6.32)
   await at(12.15)
   const mass=await capture('compare-actual-race-load',true)
   assert.equal(mass.mine.load,loaded?1:0)
   await go(5.88)
   await keys.down('s')
   try{await wait(()=>window.readAcceptanceState().mine.speed<=3.13)}
   finally{await keys.up('s')}
   const slow=await capture('matched-low-speed-acceleration-start')
   await ticks(.33)
   await capture('steady-input-acceleration-end',true)
   await pump(3)
   await wait(()=>window.readAcceptanceState().mine.speed>=5.81)
   const quick=await capture('matched-braking-start')
   await keys.down('s')
   try{await ticks(.44)}finally{await keys.up('s')}
   const stopped=await capture('same-brake-input-records-retained-speed',true)
   assert(quick.mine.speed>stopped.mine.speed&&stopped.mine.z<24)
   await at(42.75)
   await jump()
   await at(45.08)
   await keys.down('s')
   try{await at(54.09)}finally{await keys.up('s')}
   await go(5.07)
   await at(73.15)
   await go(6.72)
   await at(93)
   const slope=await capture('same-downhill-section-and-input-with-this-load',true)
   assert(slope.mine.damage===0&&slope.mine.load===(loaded?1:0))
   await wait(()=>!window.readAcceptanceState().inChallenge)
   const prize=await capture('load-comparison-finish-and-prize',true)
   assert(prize.game.coins>slope.game.coins)
   assert(slow.mine.speed<3.3)
   assert.deepEqual(errors,[])
   return
  }

  if(route==='risk'||route==='fast'){
   await go(5.96)
   const initial=await capture('straight-before-pumping',true)
   await pump(3)
   const boosted=await capture('pumping-builds-real-boost',true)
   assert(boosted.mine.turbo>1.8)
   await ticks(.54)
   const gained=await capture('straight-boost-gains-distance-on-rival',true)
   assert(gained.mine.speed>initial.mine.speed+1.25)
   assert((gained.mine.rivals[0].z-gained.mine.position)<(initial.mine.rivals[0].z-initial.mine.position)-.15)
   await go(5.04)
  }
  await at(12.25)
  const silver=await capture('plata-increases-carried-load',true)
  assert(silver.mine.load===1)
  if(route==='slow'){
   await go(5.57)
   const weighted=await capture('loaded-run-at-steady-climb-speed')
   assert(weighted.mine.load===1)
  }
  if(touch){
   const action=page.locator('[data-key=ArrowDown]')
   const pad=await action.boundingBox()
   assert(pad)
   const press=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:pad.x+pad.width/2,y:pad.y+pad.height/2}]})
   const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await go(2.03)
   await at(20.15)
   await action.tap()
   await wait(()=>window.readAcceptanceState().mine.switches[0]===1)
   await capture('touch-action-switches-physical-rail',true)
   await at(42.74)
   await jump()
   await at(45.08)
   const jumped=await capture('touch-jump-crosses-broken-rail',true)
   assert(jumped.state.msg.startsWith('Bien · Riel'))
   await at(50.5)
   await press()
   try{
    await at(54.08)
    const ducked=await capture('touch-held-action-ducks-low-beam',true)
    assert(ducked.state.msg.startsWith('Agachado')&&ducked.mine.damage===0)
   }finally{await release()}
   await go(5.28)
   await at(72)
   await go(6.83)
   await wait(()=>!window.readAcceptanceState().inChallenge)
   const done=await capture('touch-run-finishes-and-awards-cargo',true)
   assert(done.game.coins>8)
   assert.deepEqual(errors,[])
   return
  }
  await junction(0,route==='risk')
  if(route==='fast')await pump(1)
  if(route==='risk'){
   await at(30.35)
   await pump(3)
   await msg('Curva rápida')
   const wreck=await capture('boosted-curve-derails-and-breaks-wheel',true)
   assert(wreck.mine.damage>0&&wreck.mine.speed<2.45)
   const wobbleFrom=await capture('roto-wheels-no-steering-start')
   let maxChange=0
   for(let i=0;i<7;i++){
    await ticks(.037)
    maxChange=Math.max(maxChange,Math.abs((await read()).state.x-wobbleFrom.state.x))
   }
   const wobble=await capture('broken-wheel-wobbles-without-input',true)
   assert(wobble.state.axis===0&&maxChange>.075)
  }else{
   await at(34.22)
   const safeCurve=await capture('unboosted-curve-keeps-wheels-bien',true)
   assert(safeCurve.mine.damage===0)
  }

  if(route==='slow'){
   await go(2.06)
   await at(37.3)
   await act()
   await wait(()=>window.readAcceptanceState().mine.load===0)
   await capture('suelta-drops-silver-and-restores-light-handling',true)
   await keys.down('s')
   try{
    await at(44.15)
    await jump()
    await at(45.05)
   }finally{await keys.up('s')}
   const slow=await capture('low-ramp-speed-falls-even-with-jump',true)
   assert(slow.state.msg.startsWith('Caída · Lento')&&slow.mine.damage>0&&slow.mine.fall>0)
  }else{
   if(route==='risk'){
    await go(5.07)
    await at(40.44)
    await pump(3)
   }
   await at(route==='risk'?41.87:42.76)
   await jump()
   const input=await capture('actual-ramp-jump-input-and-speed',true)
   await at(45.04)
   const gap=await capture(route==='risk'?'too-fast-ramp-overshoots-into-wall':'bien-speed-and-jump-cross-the-gap',true)
   if(route==='risk')assert(gap.state.msg.startsWith('Muro · Rápido')&&gap.mine.damage>=2)
   else assert(gap.state.msg.startsWith('Bien · Riel')&&gap.mine.damage===input.mine.damage)
  }
  if(route==='risk'){
   await at(46.12)
   await pump(3)
  }
  await wait(()=>window.readAcceptanceState().mine.beam)
  const beam=await capture('agachate-spoken-before-low-beam',true)
  assert(beam.speech.some(cue=>cue.text==='¡Agáchate!'))
  if(route==='fast')await at(52.8)
  if(route!=='risk')await keys.down('s')
  try{
   await at(54.06)
   const pass=await capture(route==='risk'?'beam-hits-upright-cart':'ducked-cart-clears-the-beam',true)
   assert(route==='risk'?pass.state.msg.startsWith('Tronco'):pass.state.msg.startsWith('Agachado'))
   assert(pass.state.t>beam.state.t&&pass.mine.z-beam.mine.z>5.1)
  }finally{if(route!=='risk')await keys.up('s')}
  if(route==='fast')await pump(3)

  if(route==='green'||route==='risk')await signal(route==='green')
  else{
   await go(5.28)
   await at(64.13)
   const direct=await capture('main-line-does-not-use-signal-shortcut',true)
   assert(!direct.mine.guard&&!direct.mine.shortcut)
   if(route==='fast')await pump(3)
  }

  if(route==='green')await junction(1)
  if(route==='risk'){
   await go(2.65)
   await at(73.14)
   const detour=await capture('mas-plata-branch-adds-ten-meters-and-three-silver',true)
   assert(detour.mine.detour&&detour.mine.end===110&&detour.mine.load===4)
   await go(2.05)
   await at(83.12)
   const pit=await capture('damaged-cart-enters-marked-repara-siding',true)
   assert(pit.mine.damage>0&&pit.mine.pit&&pit.mine.repair>0)
   await wait(()=>window.readAcceptanceState().mine.damage===0)
   const repaired=await capture('repara-restores-wheel-and-costs-real-track-position',true)
   const relative=v=>v.mine.rivals[0].z-v.mine.position
   assert(relative(repaired)>relative(pit)+2)
  }else{
   await go(6.3)
   await at(73.19)
   const direct=await capture('salida-avoids-extra-silver-distance',true)
   assert(!direct.mine.detour)
  }

  await at(87)
  const firstDown=await capture('steep-descent-and-rival-position',true)
  if(route==='fast'){
   await go(7.9)
   await pump(3)
   await wait(()=>window.readAcceptanceState().mine.position>92.1)
   await capture('late-straight-boost-keeps-lead',true)
  }else if(route!=='risk'){
   await at(87.35)
   const released=await capture('unbraced-downhill-speed-with-this-load')
   await keys.down('s')
   try{await ticks(.23)}finally{await keys.up('s')}
   const braking=await capture('holding-brake-does-not-slow-the-descent',true)
   assert(braking.mine.speed>=released.mine.speed-.22&&braking.mine.down)
   await keys.down('d')
   try{await ticks(.27)}finally{await keys.up('d')}
   const leaning=await capture('lean-input-controls-downhill-speed',true)
   assert(leaning.mine.speed<braking.mine.speed-.13)
   await go(7.96)
   if(route==='green')await pump(2)
  }else{
   await go(4.05)
   await at(102.1)
   const photo=await capture('rival-necks-up-to-cart-before-the-last-curve',true)
   assert(photo.mine.rivals.some(r=>Math.abs(r.z-photo.mine.position)<3.1))
   await pump(3)
   await msg('Curva final')
   const crashed=await capture('last-boost-left-derails-at-photo-finish',true)
   assert(crashed.mine.damage>0&&crashed.mine.finishCurve)
  }
  const before=(await read()).inChallenge
   ?await capture('approaching-finish-line',true)
   :observations['lean-input-controls-downhill-speed']||observations['steep-descent-and-rival-position']
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const done=await capture('finished-with-real-race-and-silver-payout',true)
  const award=done.game.coins-(before.game.coins||0)-before.state.coins
  assert([14,8,4].includes(award-before.mine.load*4))
  if(route==='fast')assert.equal(award-before.mine.load*4,14)
  assert(firstDown.mine.down)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
