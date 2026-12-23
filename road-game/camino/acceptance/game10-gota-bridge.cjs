const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(10,{mobile:true})
 const output=path.join(__dirname,'evidence','10.05-08-10-garden-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:19000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room){
  const now=(await read()).state.x
  if(Math.abs(now-x)<.055)return
  const direction=now<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const state=window.readAcceptanceState().state
    return state.room!==room||(direction==='d'?state.x>=x:state.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t+.07,t)
 }
 async function stroke(){
  await keys.press('Space')
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t+.035,t)
 }
 async function surface(level){
  for(let i=0;i<15;i++){
   if((await read()).state.y>level-.16)return
   await stroke()
   await page.waitForTimeout(135)
  }
  throw Error('Did not reach the current water line')
 }
 try{
  await go(6.43,0)
  await wait(()=>window.readAcceptanceState().state.art==='droplet')
  const carried=await capture('diving-collects-gota-from-bottom',true)
  assert(carried.state.y<.7)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await stroke()
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const weighted=await capture('loaded-stroke-peaks-lower',true)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await act()
  const released=await capture('drop-leaves-gota-on-floor',true)
  assert(!released.state.art)
  await stroke()
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const light=await capture('unloaded-stroke-rises-higher',true)
  assert(light.state.y>weighted.state.y+.22)
  await surface(3)
  const air=await capture('surfaces-without-droplet-and-refills-air',true)
  assert(air.state.score.startsWith('Aire 9'))
  await go(6.44,0)
  await wait(()=>window.readAcceptanceState().state.art==='droplet')
  await capture('redive-recovers-the-dropped-gota',true)

  await go(7.62,0)
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Sube el agua')
  await capture('raising-water-closes-low-cache',true)
  await go(8.76,0)
  const raised=await capture('high-water-denies-low-chest',true)
  assert.equal(raised.state.coins,carried.state.coins)
  await go(7.62,0)
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Baja el agua')
  await capture('lowering-water-reopens-low-chest',true)
  await go(8.89,0)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('Paso bajo'))
  const low=await capture('low-route-delivers-five-coins',true)
  assert.equal(low.state.coins,raised.state.coins+5)
  await go(8.83,0)
  await surface(3)
  const shut=await capture('lower-water-cannot-reach-high-exit',true)
  assert.equal(shut.state.room,0)
  assert(shut.state.y<=3)

  await go(7.6,0)
  await act()
  await go(6.49,0)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await act()
  assert(!(await read()).state.art)
  for(let attempt=0;attempt<5;attempt++){
   await go(8.93,0)
   await surface(4)
   if((await read()).state.x>8.85)break
  }
  await keys.down('d')
  try{await page.waitForTimeout(115)}
  finally{await keys.up('d')}
  const empty=await capture('raised-gate-requires-gota',true)
  assert.equal(empty.state.room,0)
  assert(!empty.state.art)
  assert(empty.state.y>3.4&&empty.state.x>=8.8&&empty.state.x<=9.03)
  await go(6.49,0)
  await wait(()=>window.readAcceptanceState().state.art==='droplet')
  await go(9.16,0)
  for(let i=0;i<15&&(await read()).state.room===0;i++){
   await stroke()
   await page.waitForTimeout(120)
  }
  await wait(()=>window.readAcceptanceState().state.room===1)
  await capture('raised-gate-opens-with-gota',true)

  await wait(()=>window.readAcceptanceState().state.y<.65)
  const noRain=await capture('diving-under-cloud-does-not-collect-rain',true)
  assert.equal(noRain.measure,0)
  for(let attempt=0;attempt<35&&(await read()).measure<3;attempt++){
   const {state}=await read()
   const cloud=4.8+Math.sin(state.a)*2
   await go(cloud,1)
   await stroke()
  }
  const rain=await capture('surface-bucket-collects-three-rain-drops',true)
  assert.equal(rain.measure,3)
  await go(4,1)
  await wait(()=>window.readAcceptanceState().state.y<.6)
  await act()
  assert.equal((await capture('spin-away-from-shell-earns-nothing',true)).state.coins,rain.state.coins)
  await go(7,1)
  await act()
  const bounce=await capture('underwater-spin-flips-shell',true)
  assert(bounce.state.v>7)
  assert.equal(bounce.state.coins,rain.state.coins+2)
  await wait(()=>window.readAcceptanceState().state.y>=3.8)
  await capture('flipped-shell-propels-pilgrim-to-surface',true)
  await act()
  assert.equal((await capture('used-shell-cannot-pay-again',true)).state.coins,bounce.state.coins)

  await go(8.69,1)
  for(let i=0;i<28;i++){
   const v=(await read()).state
   if(v.y>3.67&&Math.sin(v.t*2)<-.62)break
   await stroke()
   await page.waitForTimeout(80)
  }
  const red=await capture('red-drawbridge-closes-approach',true)
  assert(Math.sin(red.state.t*2)<-.45)
  await keys.down('d')
  try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Rojo'))}
  finally{await keys.up('d')}
  const restart=await capture('missed-bridge-sends-pilgrim-on-another-lap',true)
  assert(restart.state.x<2.25&&restart.predator.laps===1)
  assert(restart.predator.speed>red.predator.speed)
  await go(8.75,1)
  for(let attempt=0;attempt<7;attempt++){
   await go(8.76,1)
   for(let i=0;i<24;i++){
    const v=(await read()).state
    if(v.x<7||v.y>3.67&&Math.sin(v.t*2)>.52)break
    await stroke()
    await page.waitForTimeout(80)
   }
   const ready=await read()
   if(ready.state.x>8.4&&ready.state.y>3.67&&Math.sin(ready.state.t*2)>.5){
    await capture('green-drawbridge-opens-approach',true)
    await keys.down('d')
    try{await wait(previous=>{
     const view=window.readAcceptanceState()
     return !view.inChallenge||view.predator.laps>previous
    },ready.predator.laps)}
    finally{await keys.up('d')}
    if(!(await read()).inChallenge)break
   }
  }
  const complete=await capture('green-bridge-exit-completed',true)
  assert(!complete.inChallenge)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
