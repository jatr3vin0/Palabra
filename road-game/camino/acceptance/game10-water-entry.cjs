const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(10,{mobile:true})
 const output=path.join(__dirname,'evidence','10.01-04-09-swim-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:22000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.05)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction})=>{
    const s=window.readAcceptanceState().state
    return direction==='d'?s.x>=x:s.x<=x
   },{x,direction})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await page.locator('[data-key=ArrowDown]').tap()
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t+.05,t)
 }
 async function stroke(){
  await page.locator('[data-key=Space]').tap()
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t+.035,t)
 }
 async function repeatStrokes(count){
  for(let i=0;i<count;i++){
   await stroke()
   await page.waitForTimeout(100)
  }
 }
 try{
  await go(.45)
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Rana')
  await capture('rana-equipped-by-touch',true)
  await stroke()
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const frogJump=await capture('rana-land-jump-peak',true)
  await wait(()=>window.readAcceptanceState().state.y===3)
  await go(1.12)
  const frogStart=await capture('rana-swim-timing-start')
  await go(2.34)
  const frogEnd=await capture('rana-swim-timing-end')

  await go(.45)
  await act()
  await wait(()=>window.readAcceptanceState().state.msg==='Peregrino')
  await stroke()
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const normalJump=await capture('regular-jump-reaches-land-reward',true)
  assert(normalJump.state.y>frogJump.state.y+.65)
  assert.equal(normalJump.state.coins,3)
  await wait(()=>window.readAcceptanceState().state.y===3)
  await go(1.12)
  const normalStart=await capture('regular-swim-timing-start')
  await go(2.34)
  const normalEnd=await capture('regular-swim-timing-end')
  const speed=(a,b)=>(b.state.x-a.state.x)/(b.state.t-a.state.t)
  assert(speed(frogStart,frogEnd)>speed(normalStart,normalEnd)*1.12)

  await wait(()=>window.readAcceptanceState().state.y===0)
  await wait(()=>/Aire [3-6]/.test(window.readAcceptanceState().state.score))
  const fromDepth=await capture('underwater-air-drains-away-from-vent',true)
  assert(fromDepth.state.y<.15)
  await go(2.9)
  await wait(()=>window.readAcceptanceState().state.score.startsWith('Aire 9'))
  await capture('burbujas-refill-air-at-depth',true)
  await go(4.5)
  const current=await capture('current-drifts-back-without-input')
  await page.waitForTimeout(420)
  const drift=await capture('current-moves-neutral-pilgrim-left',true)
  assert(drift.state.x<current.state.x-.22)
  await go(5.03)
  const treasure=await capture('long-dive-earns-deep-treasure',true)
  assert(treasure.state.coins>=7)
  await go(2.28)
  await wait(()=>window.readAcceptanceState().state.msg.includes('Sin aire'))
  const breathless=await capture('air-exhaustion-returns-to-surface',true)
  assert(breathless.state.y>2.5)

  await go(1.81)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await stroke()
  await page.waitForTimeout(410)
  const single=await capture('one-stroke-has-low-rise',true)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await repeatStrokes(7)
  const rhythm=await capture('touch-stroke-rhythm-reaches-surface',true)
  assert(rhythm.state.y>single.state.y+1.05)
  await keys.down('s')
  try{await wait(()=>window.readAcceptanceState().state.y<.65)}
  finally{await keys.up('s')}
  await capture('held-action-dives-underwater',true)

  await go(4)
  for(let i=0;i<9;i++){
   await stroke()
   await go(4.23)
   await page.waitForTimeout(95)
  }
  const covered=await capture('under-nenufar-during-surface-fish-pass',true)
  assert(covered.state.x>3.6&&covered.state.y>2.55)
  for(let i=0;i<25;i++){
   const view=await read()
   if(Math.abs(view.predator.x-view.state.x)<.52)break
   await stroke()
   await go(4.23)
   await page.waitForTimeout(85)
  }
  const safe=await capture('fish-pass-under-leaf-is-safe',true)
  assert(safe.state.x>3.6)
  assert(Math.abs(safe.predator.x-safe.state.x)<1.1)
  await wait(()=>window.readAcceptanceState().state.y<1)
  await go(6.97)
  for(let i=0;i<22;i++){
   const check=await read()
   if(check.state.msg.startsWith('¡Pez!')&&check.state.x<3.2)break
   if(check.predator.lunging&&!observations['fish-lunge-foam-tell'])await capture('fish-lunge-foam-tell',true)
   await stroke()
   await page.waitForTimeout(125)
  }
  const caught=await capture('exposed-surface-fish-lunge-hits',true)
  assert(caught.state.msg.startsWith('¡Pez!')&&caught.state.x<3.2)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
