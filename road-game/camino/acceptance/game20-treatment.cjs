const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(20,{mobile:true})
 const output=path.join(__dirname,'evidence','20.02-04-06-treatment-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:16000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+amount)
 }
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.055)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const s=window.readAcceptanceState().state
    return direction==='d'?s.x>=x:s.x<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function speed(label,direction){
  await keys.down(direction)
  try{
   const start=await capture(label+'-start')
   await ticks(.19)
   const end=await capture(label+'-end',true)
   return Math.abs(end.state.x-start.state.x)/(end.state.t-start.state.t)
  }finally{await keys.up(direction)}
 }
 async function action(){
  await keys.press('s')
  await ticks(.064)
 }
 try{
  await go(3.7)
  const right=await speed('injured-strong-leg','d')
  const left=await speed('injured-weak-leg','a')
  assert(right>left*1.6)
  await go(5)
  await ticks(2.14)
  const idle=await capture('idle-center-does-not-treat-before-fight',true)
  assert(idle.state.score.includes('Cura 0%'))

  await go(7.97)
  await action()
  await wait(()=>window.readAcceptanceState().state.tip.includes('viento'))
  await capture('choose-viento-seal-during-leg-injury',true)
  await action()
  await wait(()=>window.readAcceptanceState().state.msg==='Espera la señal')
  const premature=await capture('early-counter-rejected-with-knockback',true)
  assert(premature.measure===0&&premature.state.x>4.7&&premature.state.x<5.3)
  await keys.down('s')
  try{
   await wait(()=>Number(window.readAcceptanceState().state.score.match(/Cura (\d+)/)?.[1])>29)
   await capture('active-arena-treatment-progresses-in-light',true)
   await go(6.52)
   const leave=await capture('leaving-cura-circle-pauses-progress',true)
   await ticks(.45)
   const paused=await capture('outside-circle-treatment-stays-paused',true)
   assert(Math.abs(paused.seals.heal-leave.seals.heal)<.012)
   await go(5)
   await wait(()=>window.readAcceptanceState().state.score.includes('100%'))
   await capture('return-to-cura-finishes-treatment',true)
   const treated=await speed('restored-leg','a')
   assert(treated>left*1.6)
  }finally{await keys.up('s')}
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
