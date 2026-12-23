const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'balcony'
assert(['balcony','stairs','mapping'].includes(route))
const balcony=route!=='stairs'

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(26,{mobile:true})
 const output=path.join(__dirname,'evidence','26-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:19000})
 const act=()=>keys.press('s')
 const jump=()=>keys.press('Space')
 const touchJump=()=>page.locator('[data-key=Space]').tap()
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 const cdp=await page.context().newCDPSession(page)
 const canvas=await page.locator('canvas').first().boundingBox()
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
 async function go(x,touch=false){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.053)return
  const axis=start.x<x?'d':'a'
  if(touch){
   const p={x:canvas.x+canvas.width*(axis==='d'?.83:.17),y:canvas.y+canvas.height*.68,id:1}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x+(axis==='d'?17:-17)}]})
  }else await keys.down(axis)
  try{
   await wait(({x,axis,room})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||s.room!==room||(axis==='d'?s.x>=x:s.x<=x)
   },{x,axis,room:start.room})
  }finally{
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await keys.up(axis)
  }
 }
 async function useAt(x,n){
  await go(x)
  await act()
  if(n!==undefined)await room(n)
 }
 async function windowEntry(index,name){
  await go([3.48,5.35,7.33][index])
  await wait(index=>{
   const v=window.readAcceptanceState()
   return v.house.open[index]&&(v.state.t+index*.81)%3.45<1.18
  },index)
  await act()
  await room([4,1,5][index])
  const entry=await capture(name,true)
  assert.equal(entry.house.windowIndex,index)
  return entry
 }
 async function holdAt(x){
  await keys.down('s')
  try{await go(x)}finally{await keys.up('s')}
 }
 async function zipStart(){
  await wait(()=>{const s=window.readAcceptanceState().state;return s.inv<=0&&s.y===0})
  await act()
  await wait(()=>window.readAcceptanceState().house.zip===1)
 }
 async function xAt(x){
  await wait(x=>window.readAcceptanceState().state.x>=x,x)
 }
 try{
  if(balcony){
   await jump()
   await wait(()=>{const s=window.readAcceptanceState().state;return s.y>0&&s.v<=0})
   const free=await capture('ordinary-jump-with-free-hands',true)
   assert(free.state.y>1.35)
   await wait(()=>window.readAcceptanceState().state.y===0)
  }
  await act()
  await wait(()=>window.readAcceptanceState().state.art==='medicine')
  if(balcony){
   await jump()
   await wait(()=>{const s=window.readAcceptanceState().state;return s.y>0&&s.v<=0})
   const loaded=await capture('medicine-shortens-the-jump-with-both-hands-full',true)
   assert(loaded.state.y<.88)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await go(8.54)
   await jump()
   await msg('Ambas manos')
   const climb=await capture('cannot-climb-the-vine-while-carrying',true)
   assert(climb.state.room===0&&climb.state.art==='medicine')
   await useAt(1.88)
   await msg('Cerrado desde dentro')
   await capture('first-balcony-shortcut-locked-from-outside',true)
   await go(3.48)
   await wait(()=>{
    const v=window.readAcceptanceState(),p=v.state.t%3.45
    return !v.house.open[0]&&p>1.51&&p<2.62
   })
   await capture('closed-plant-window-warning',true)
   await ticks(.15)
   await capture('snapping-plant-cycle-before-trying-window',true)
   await act()
   await msg('Cerrado · ¡La planta')
   const bite=await capture('closed-window-bites-and-recovers-in-patio',true)
   assert(bite.state.inv>1&&bite.state.x<1.2)
  }
  const first=await windowEntry(0,'open-gate-leads-to-balcony-primero')
  await useAt(5.03)
  await wait(()=>window.readAcceptanceState().house.firstKey)
  await useAt(6.56)
  await msg('Abre · Pestillo del primero')
  await capture('inside-latch-opens-first-balcony-return',true)
  await useAt(1.2,0)
  await useAt(1.88,4)
  const shortcut=await capture('permanent-shortcut-works-before-key-commitment',true)
  assert(shortcut.house.lowerLatch&&shortcut.state.x>6.2)
  if(balcony){
   await useAt(8.5,0)
   const repeated=await windowEntry(0,'repeat-first-window-reaches-the-same-balcony')
   assert(Math.abs(repeated.state.x-first.state.x)<.15)
  }
  await useAt(1.2,0)
  const third=await windowEntry(2,'third-window-has-its-own-upper-balcony')
  await useAt(6.95)
  await msg('Cerrado · Gira la llave')
  await capture('upper-door-refuses-before-second-key',true)
  await useAt(1.27,0)

  if(route==='stairs'){
   const before=await read()
   await useAt(9.05)
   await wait(()=>window.readAcceptanceState().house.stairs>.65)
   const rising=await capture('slow-sheltered-stairs-carry-medicine',true)
   assert(rising.state.art==='medicine'&&rising.state.y>.8)
   await room(1)
   const second=await capture('stairs-reach-the-second-floor-safely',true)
   assert(second.state.t-before.state.t>1.4)
  }else await windowEntry(1,'second-window-reaches-guest-balcony-with-medicine')
  if(route==='mapping'){assert.deepEqual(errors,[]);return}
  await useAt(3.18)
  await msg('Sin regreso · Atajo primero')
  const sealed=await capture('first-key-consumed-and-old-shortcut-sealed',true)
  assert(sealed.house.usedFirst&&!sealed.house.firstKey&&!sealed.house.lowerLatch)
  if(balcony){
   await useAt(1.42,0)
   await useAt(1.88)
   await msg('Sin regreso · La llave cerró')
   await capture('old-first-shortcut-actually-refuses-return',true)
   await windowEntry(1,'reenter-second-floor-through-regular-window')
   await go(6.78)
   await useAt(6.78)
   await wait(()=>window.readAcceptanceState().house.secondKey)
   await go(7.83)
   await act()
   await msg('Puerta bloqueada')
   const woke=await capture('running-wakes-guest-who-blocks-door',true)
   assert(woke.house.wake>0&&woke.state.x<=7.85)
   await wait(()=>window.readAcceptanceState().house.wake===0)
   await capture('guest-settles-and-route-reopens')
  }else{
   await holdAt(6.76)
   const quiet=await capture('despacio-crosses-bedroom-without-waking-guest',true)
   assert.equal(quiet.house.wake,0)
   await act()
   await wait(()=>window.readAcceptanceState().house.secondKey)
  }
  await useAt(5.98)
  await wait(()=>window.readAcceptanceState().house.upperLatch)
  await capture('inside-pestillo-unlocks-second-shortcut',true)
  await holdAt(8.2)
  await act()
  await room(5)
  const committed=await capture('second-key-turn-seals-previous-shortcut',true)
  assert(committed.house.usedSecond&&!committed.house.upperLatch)
  assert(committed.speech.some(cue=>cue.text==='¡Aquí! Lejos'))
  if(balcony){
   await useAt(1.27,0)
   await useAt(2.61)
   await msg('Sin regreso · La llave cerró')
   await capture('second-shortcut-refuses-after-key-commitment',true)
   const repeated=await windowEntry(2,'third-window-mapping-remains-consistent')
   assert(Math.abs(third.state.x-repeated.state.x)<.15)
  }
  await useAt(6.95,2)
  if(balcony){
   await zipStart()
   const moving=await capture('clothesline-starts-moving-without-steering')
   await keys.down('a')
   try{await ticks(.2)}finally{await keys.up('a')}
   const forced=await capture('opposite-input-cannot-stop-rapido-line',true)
   assert(forced.state.x>moving.state.x+.65)
   await msg('Sábana baja')
   const low=await capture('low-laundry-collision-falls-back-to-boarding',true)
   assert(low.house.zip===0&&low.state.x<1.6)
   await zipStart()
   await xAt(3.31)
   await jump()
   await msg('Sábana alta')
   await capture('standing-under-high-laundry-also-fails',true)
  }
  await zipStart()
  await xAt(3.31)
  await jump()
  await xAt(4.37)
  const clearLow=await capture('timed-jump-clears-low-sabana',true)
  assert(clearLow.house.zip===1&&clearLow.state.y>.42)
  await keys.down('s')
  try{
   await xAt(5.64)
   const clearHigh=await capture('agachate-clears-high-laundry-on-the-moving-line',true)
   assert(clearHigh.house.zip===1&&clearHigh.state.held)
   await wait(()=>window.readAcceptanceState().house.lined)
  }finally{await keys.up('s')}
  await capture('landed-on-far-balcony',true)

  if(balcony){
   await go(6.94)
   await wait(()=>{const p=window.readAcceptanceState().house.potPhase;return p>.36&&p<.56})
   await go(7.67)
   await wait(()=>{const v=window.readAcceptanceState();return v.house.potPhase>1.07&&v.house.potPhase<1.54})
   const warning=await capture('pot-shadow-and-warning-before-drop',true)
   assert(warning.speech.some(cue=>cue.text==='¡Cuidado, arriba!'))
   await wait(()=>{const v=window.readAcceptanceState();return v.state.msg.startsWith('Maceta · Refúgiate')&&v.state.inv>1.04})
   const struck=await capture('exposed-pot-hit-causes-local-recovery',true)
   assert(struck.state.inv>1&&struck.state.x<7)
  }
  await keys.down('s')
  try{
   await go(7.67)
   await wait(()=>{const v=window.readAcceptanceState();return v.house.potY>0&&v.house.potY<.5&&v.state.inv<0})
   const cover=await capture('slower-awning-route-protects-from-falling-pot',true)
   assert(cover.house.underAwning&&cover.state.pace<.45&&Math.abs(cover.state.x-7.67)<.16)
  }finally{await keys.up('s')}
  await go(8.11)
  const near=await capture('nearby-neighbor-calls-aqui-cerca',true)
  assert(near.house.callNear===1)
  if(balcony){
   await holdAt(7.01)
   const far=await capture('moving-away-restores-aqui-lejos',true)
   assert(far.house.callNear===0)
   assert(far.speech.some(cue=>cue.text==='¡Aquí! Lejos')&&near.speech.some(cue=>cue.text==='¡Aquí! Cerca'))
   assert(far.tones.some(t=>Math.abs(t.value-366.8)<.01)&&near.tones.some(t=>Math.abs(t.value-548.8)<.01))
  }
  await holdAt(8.58)
  await act()
  await wait(()=>window.readAcceptanceState().house.roofKey)
  await go(9.08)
  await keys.down('s')
  try{
   await wait(()=>window.readAcceptanceState().house.health===1)
   const cure=await capture('medicina-completes-actual-curar-progress',true)
   assert(cure.state.art===''&&cure.state.coins>=4)
  }finally{await keys.up('s')}
  await go(9.21)
  await act()
  await room(3)
  const roof=await capture('third-key-commits-to-the-roof',true)
  assert(roof.house.health===1&&!roof.house.roofKey)
  await go(2.23)
  await wait(()=>{const v=window.readAcceptanceState();return v.house.windPhase>.73&&v.house.windPhase<1.15})
  const wind=await capture('viento-warning-before-physical-push',true)
  assert(wind.speech.some(cue=>cue.text==='¡Viento! Agáchate'))
  await wait(()=>{const v=window.readAcceptanceState();return v.house.windPhase>1.48&&v.house.windPhase<1.65})
  const unbraced=await capture('unbraced-gust-pushes-roof-position',true)
  assert(unbraced.state.x-wind.state.x>.45)
  await keys.down('s')
  let slowStart
  try{
   const at=await capture('agachate-braced-at-start-of-same-gust')
   await ticks(.27)
   const held=await capture('agachate-stops-gust-drift-and-slows-walk',true)
   assert(Math.abs(held.state.x-at.state.x)<.07&&held.state.pace<.6)
   await wait(()=>{
    const p=window.readAcceptanceState().house.windPhase
    return p>2.64&&p<2.85
   })
   slowStart=await capture('crouched-roof-walk-start')
   await keys.down('a')
   try{await ticks(.17)}finally{await keys.up('a')}
  }finally{await keys.up('s')}
  const slowEnd=await capture('crouched-roof-walk-end')
  await keys.down('a')
  try{await ticks(.17)}finally{await keys.up('a')}
  const brisk=await capture('unbraced-roof-walk-end')
  const speed=(a,b)=>Math.abs(b.state.x-a.state.x)/(b.state.t-a.state.t)
  assert(speed(slowStart,slowEnd)<speed(slowEnd,brisk)*.72)
  await go(4.27)
  await keys.down('d')
  try{await wait(()=>{const s=window.readAcceptanceState().state;return s.msg.startsWith('Hueco · Salta')&&s.inv>1.02})}
  finally{await keys.up('d')}
  const fell=await capture('walking-into-roof-gap-cannot-cross',true)
  assert(fell.state.x<3.65&&fell.state.inv>0)
  await wait(()=>window.readAcceptanceState().state.inv<=0)
  await keys.down('s')
  try{
   await go(4.05)
   await wait(()=>{
    const {windPhase,wind}=window.readAcceptanceState().house
    return wind===0&&(windPhase<.34||windPhase>2.66&&windPhase<2.98)
   })
  }finally{await keys.up('s')}
  await touchJump()
  await go(5.83,true)
  const landed=await capture('normal-touch-jump-crosses-the-roof-gap',true)
  assert(landed.state.x>5.6)
  await go(9.24,true)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('roof-exit-finished',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
