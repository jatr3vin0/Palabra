const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(9,{mobile:true})
 const output=path.join(__dirname,'evidence','09.01-04-07-forge-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:21000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.06)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 const button=page.locator('[data-key=ArrowDown]')
 const point=await button.boundingBox()
 const cdp=await page.context().newCDPSession(page)
 const hold=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
  {x:point.x+point.width/2,y:point.y+point.height/2,id:1}
 ]})
 const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 async function jump(){
  const t=(await read()).state.t
  await page.locator('[data-key=Space]').tap()
  await wait(t=>window.readAcceptanceState().state.t>=t+.08,t)
 }
 try{
  await go(3,0)
  await wait(()=>{const {state:s,game:g}=window.readAcceptanceState();const x=10-s.a*3*g.stats.enemySlow%11;return x>3.35&&x<3.65})
  const refuge=await capture('refugio-before-barrel-passes',true)
  await wait(()=>{const {state:s,game:g}=window.readAcceptanceState();return 10-s.a*3*g.stats.enemySlow%11<2.48})
  const safe=await capture('barrel-passed-the-refuge',true)
  assert(Math.abs(refuge.state.x-safe.state.x)<.06)
  await go(4.13,0)
  await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Barril!'))
  const struck=await capture('same-barrel-hits-pilgrim-in-open-lane',true)
  assert(struck.state.x<=1.1)
  await button.tap()
  await wait(()=>window.readAcceptanceState().state.score.includes('Hielo 4'))
  await capture('frio-pickup-gives-timed-hielo',true)
  await go(4.19,0)
  await wait(()=>{const {state:s,game:g}=window.readAcceptanceState();const x=10-s.a*3*g.stats.enemySlow%11;return Math.abs(x-s.x)<.35})
  const protected=await capture('with-ice-normal-contact-does-not-hit',true)
  assert(protected.state.x>=4.1&&!protected.state.score.endsWith('Hielo 0'))
  await go(5.57,0)
  await wait(()=>window.readAcceptanceState().state.score.endsWith('Hielo 0'))
  await capture('ice-melts-in-the-jet-corridor',true)
  await go(5.89,0)
  await wait(()=>Number(window.readAcceptanceState().state.score.match(/Calor (\d+)/)?.[1])>=29)
  await capture('after-melting-exposed-heat-rises',true)
  await go(1.2,0)
  await wait(()=>window.readAcceptanceState().state.score.startsWith('Calor 0%'))
  await capture('frio-pool-cools-pilgrim',true)
  await wait(()=>{
   const {state:s,game:g}=window.readAcceptanceState()
   const barrel=10-s.a*3*g.stats.enemySlow%11
   return barrel>2.8&&barrel<3.95
  })
  await go(5.99,0)
  for(let attempt=0;attempt<9;attempt++){
   const exposed=await read()
   if(exposed.state.msg.includes('¡Calor!'))break
   if(exposed.state.x<4.7)await go(5.99,0)
   await keys.press('Space')
   await page.waitForTimeout(420)
  }
  const burned=await capture('uncooled-route-forces-heat-recovery',true)
  assert(burned.state.msg.includes('¡Calor!')&&burned.state.x<1.4)

  await button.tap()
  await go(5.97,0)
  await hold()
  try{
   await page.waitForTimeout(590)
   await capture('valve-turning-before-commitment',true)
  }finally{await release()}
  await wait(()=>window.readAcceptanceState().state.msg==='Presión perdida')
  await capture('early-release-resets-valve',true)
  await go(5.97,0)
  await hold()
  try{await wait(()=>window.readAcceptanceState().state.tip==='Sal por la derecha')}
  finally{await release()}
  await capture('full-hold-turns-jet-off',true)
  await go(9.16,0)

  await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text.includes('dieciocho')))
  const beforeBlock=await capture('spanish-number-call-with-wall-closed',true)
  assert.equal(beforeBlock.measure,0)
  await go(2,1)
  await jump()
  await wait(()=>window.readAcceptanceState().state.msg==='Busca el dieciocho')
  const wrong=await capture('wrong-number-spawns-fire',true)
  assert.equal(wrong.measure,0)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await go(3.22,1)
  for(let i=0;i<22;i++){
   if((await read()).state.coins>wrong.state.coins)break
   await keys.press('s')
   await page.waitForTimeout(80)
  }
  const cleared=await capture('wrong-number-fire-defeated-by-action',true)
  assert.equal(cleared.state.coins,wrong.state.coins+1)
  for(const [index,x] of [5,2,8].entries()){
   await go(x,1)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await jump()
   await wait(n=>{const view=window.readAcceptanceState();return view.measure===n},index+1)
   await capture('number-sequence-step-'+(index+1),true)
  }
  const crossed=await capture('number-wall-opens-fan-room',true)
  assert.equal(crossed.state.room,2)
  for(const word of ['dieciocho','doce','veinte']){
   assert(crossed.speech.some(cue=>cue.text.includes('Golpea el '+word)))
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
