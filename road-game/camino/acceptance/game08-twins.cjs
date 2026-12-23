const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

const route=process.argv[2]||'giant'
assert(['giant','tiny'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(8,{mobile:true})
 const output=path.join(__dirname,'evidence','08-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.05)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const state=window.readAcceptanceState().state
    return state.room!==room||(direction==='d'?state.x>=x:state.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function action(){
  await page.locator('[data-key=ArrowDown]').tap()
  const {inChallenge,state:{room,t}}=await read()
  if(!inChallenge)return
  await wait(({room,t})=>{
   const view=window.readAcceptanceState()
   return !view.inChallenge||view.state.room!==room||view.state.t>t+.07
  },{room,t})
 }
 async function stomp(){
  await go(4.21,2)
  await page.locator('[data-key=Space]').tap()
  await go(6,2)
 }
 async function pastMouse(){
  const t=(await read()).state.t
  for(let attempt=0;attempt<7;attempt++){
   const view=await read()
   if(view.state.x>=7.85)return
   assert(view.state.t<t+18)
   await keys.press('Space')
   await keys.down('d')
   try{
    await wait(({now})=>{
     const s=window.readAcceptanceState().state
     return s.x>=7.88||s.t>=now+.68
    },{now:view.state.t})
   }finally{await keys.up('d')}
  }
  throw Error('Could not pass the mouse with normal jumping')
 }
 try{
  await capture('start-small-with-closed-gate',true)
  if(route==='tiny'){
   await go(2.88,0)
   await keys.press('Space')
   await go(6.48,0)
   await keys.down('d')
   await page.waitForTimeout(320)
   await keys.up('d')
   const blocked=await capture('tiny-alone-cannot-press-the-plate',true)
   assert(blocked.state.x<=6.55)
   assert(blocked.state.scale<1)
   await go(3.19,0)
   await go(6.27,0)
   const crate=await capture('small-pilgrim-weights-the-plate-with-crate',true)
   assert(crate.state.x>=6.27&&crate.state.scale<1)
   await go(7.76,0)
   const under=await capture('small-pilgrim-fits-under-intact-lintel',true)
   assert.equal(under.state.coins,crate.state.coins)
   assert(!under.state.msg.includes('Piedra rota'))
   await go(9.12,0)
   await capture('crate-plate-opens-room-two',true)
   assert.equal((await read()).state.room,1)
   return
  }
  await action()
  const giant=await capture('door-changes-pilgrim-to-giant',true)
  assert(giant.state.scale>1&&giant.state.score.startsWith('Puerta 10'))
  await action()
  const locked=await capture('early-press-cannot-change-size',true)
  assert(locked.state.scale>1)
  await wait(t=>window.readAcceptanceState().state.t>=t+10.06,giant.state.t)
  await action()
  assert((await capture('door-changes-back-after-ten-seconds',true)).state.scale<1)
  await wait(()=>window.readAcceptanceState().state.score==='Pequeño')
  await action()
  await go(4,0)
  await wait(()=>window.readAcceptanceState().state.msg==='Bloque roto')
  await capture('giant-breaks-crate-by-contact',true)
  await go(6.19,0)
  const switchHit=await capture('giant-presses-remote-size-plate',true)
  assert(switchHit.state.msg.startsWith('Otro cuarto'))
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.tip.startsWith('Solo pequeño por debajo'))}
  finally{await keys.up('d')}
  const denied=await capture('giant-does-not-fit-under-stone',true)
  assert(denied.state.x<=7.16&&denied.state.y===0)
  await keys.press('Space')
  await go(8.68,0)
  const rock=await capture('giant-jumps-to-shatter-lintel',true)
  assert.equal(rock.state.coins,switchHit.state.coins+1)
  await go(9.12,0)
  const other=await capture('remote-room-starts-small')
  assert.equal(other.state.room,1)
  assert(other.state.scale<1)

  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg==='Salta sobre el ratón')}
  finally{await keys.up('d')}
  await capture('mouse-contact-in-cavity-resets-position',true)
  await pastMouse()
  await wait(()=>window.readAcceptanceState().measure>2)
  await capture('patience-counts-while-patrol-continues',true)
  await keys.down('a')
  try{await wait(()=>window.readAcceptanceState().measure===0)}
  finally{await keys.up('a')}
  const interrupted=await capture('moving-resets-patience',true)
  assert.equal(interrupted.state.room,1)
  await go(8.01,1)
  await wait(()=>window.readAcceptanceState().state.room===2)
  await capture('five-seconds-open-passion-room',true)

  await go(5.27,2)
  const before=await capture('side-contact-does-not-count-as-stomp',true)
  assert(before.state.tip.includes('Faltan 3'))
  await wait(()=>window.readAcceptanceState().state.msg.includes('¡Calor!'))
  const scorched=await capture('stopping-spreads-fire-and-forces-recovery',true)
  assert(scorched.state.x<1.5)
  await stomp()
  for(const word of ['uno','dos','tres']){
   await wait(word=>window.readAcceptanceState().state.msg===word,word)
   await capture('stomp-'+word,true)
  }
  const defeated=await read()
  assert.equal(defeated.state.coins,before.state.coins+3)
  for(const word of ['uno','dos','tres']){
   assert(defeated.speech.some(cue=>cue.text.toLowerCase()===word))
  }
  await go(9.12,2)

  await action()
  await go(4,3)
  const carried=await capture('painting-obscures-half-the-view',true)
  assert.equal(carried.state.art,'picture')
  await action()
  await wait(()=>!window.readAcceptanceState().state.art)
  assert(!(await capture('set-down-painting-to-scout',true)).state.art)
  await action()
  await wait(()=>window.readAcceptanceState().state.art==='picture')
  assert.equal((await capture('retrieve-the-same-painting',true)).state.art,'picture')
  await go(8,3)
  await action()
  await wait(()=>window.readAcceptanceState().state.tip.startsWith('Inclina'))
  await capture('painting-hung-crooked',true)
  await action()
  await wait(()=>window.readAcceptanceState().state.room===2)
  const fallen=await capture('crooked-painting-falls-and-giant-returns',true)
  assert.equal(fallen.state.room,2)
  await stomp()
  await wait(()=>window.readAcceptanceState().state.msg==='tres')
  await go(9.12,2)
  await action()
  await go(8,3)
  await action()
  await wait(()=>window.readAcceptanceState().state.tip.startsWith('Inclina'))
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:80,y:430}]})
  try{await wait(()=>window.readAcceptanceState().state.tip.startsWith('¡Recto!'))}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await capture('touch-tilts-painting-straight',true)
  await action()
  await wait(()=>window.readAcceptanceState().state.msg==='Cuadro recto · +5')
  await capture('painting-stays-mounted-with-visible-reward',true)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('mounted-straight-and-encounter-complete',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
