const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

const route=process.argv[2]||'redirect'
assert(['redirect','collision','edge','late'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(12,{mobile:true})
 const output=path.join(__dirname,'evidence','12.01-05-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:14000})
 const at=time=>wait(time=>window.readAcceptanceState().state.a>=time,time)
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const current=(await read()).state.x
  if(Math.abs(current-x)<.05)return
  const direction=current<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const at=window.readAcceptanceState().state.x
    return direction==='d'?at>=x:at<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function pressAction(){
  await page.locator('[data-key=ArrowDown]').tap()
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t+.045,t)
 }
 try{
  if(route==='late'){
   await go(6.61)
   await at(6.69)
   await go(7.21)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Refugio cerrado'))
   const closed=await capture('late-arrival-finds-recess-closed',true)
   assert.equal(closed.state.coins,0)
   return
  }
  if(route==='edge'){
   await go(1.11)
   await capture('cracks-and-cuidado-start-under-feet',true)
   await keys.press('Space')
   await go(3.17)
   const left=await capture('leaving-edge-avoids-break',true)
   assert(left.state.x>3.04&&!left.state.msg.startsWith('¡Borde'))
   await go(1.11)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Borde!'))
   const broken=await capture('lingering-breaks-tile-and-recovers-at-center',true)
   assert(broken.state.x>4.9)
   return
  }
  if(route==='collision'){
   await go(2.03)
   const left=await capture('izquierda-flashes-before-roller',true)
   assert(left.state.a<1.55)
   await at(1.66)
   const struck=await capture('left-lane-roller-causes-contact-recovery',true)
   assert(struck.state.x>=4.95)
   await at(2.7)
   const right=await capture('derecha-warns-player-in-center',true)
   assert(right.state.tip.includes('derecha'))
   await at(3.78)
   const avoided=await capture('right-lane-roller-passes-with-player-outside',true)
   assert(Math.abs(avoided.state.x-right.state.x)<.07)
   await go(2.06)
   await at(4.6)
   const center=await capture('centro-sign-marks-next-roller',true)
   assert(center.state.tip.includes('centro'))
   await at(5.77)
   assert((await capture('center-roller-dodged-in-left-lane',true)).state.x<2.15)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Peligro'))
   const wrong=await capture('peligro-recess-rebounds-pilgrim',true)
   assert(wrong.state.x>=4.95)
   return
  }

  await pressAction()
  const ground=await capture('grounded-action-cannot-redirect',true)
  assert.equal(ground.state.coins,0)
  await page.locator('[data-key=Space]').tap()
  await wait(()=>window.readAcceptanceState().state.y>.67)
  await pressAction()
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Desvío!'))
  const chute=await capture('airborne-spin-routes-roller-abajo',true)
  assert.equal(chute.state.coins,3)
  await go(8.03)
  await at(6.18)
  const alcove=await capture('seguro-recess-reached-before-it-seals',true)
  assert.equal(alcove.state.coins,6)
  await at(7.075)
  const before=await capture('wind-uncrouched-start')
  await at(7.3)
  const pushed=await capture('gust-pushes-pilgrim-with-neutral-steering',true)
  await at(8.645)
  await keys.down('s')
  try{
   const braced=await capture('matching-gust-crouch-start')
   await at(8.84)
   const sheltered=await capture('crouch-resists-wind-drift',true)
   assert(Math.abs(sheltered.state.x-braced.state.x)<Math.abs(pushed.state.x-before.state.x)*.38)
   assert(sheltered.state.scale<1)
  }finally{await keys.up('s')}
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
