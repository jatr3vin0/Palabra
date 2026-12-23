const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'short'
assert(['short','long','impact','late','drop','slope'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(30,{mobile:true})
 const base=path.join(__dirname,'evidence','30-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
 const at=z=>wait(z=>{const v=window.readAcceptanceState();return !v.inChallenge||v.floodChase.z>=z},z)
 const press=key=>keys.press(key)
 const jump=()=>press('Space')
 const action=()=>press('s')
 const isShort=route==='short'||route==='drop'
 const pickup=route==='short'||route==='late'||route==='drop'
 const rescue=route==='short'||route==='late'||route==='drop'
 const failures=route==='impact'||route==='late'
 async function capture(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},target)
 }
 async function hold(key,fn){
  await keys.down(key)
  try{return await fn()}finally{await keys.up(key)}
 }
 async function go(x){
  const start=(await read()).state.x
  if(Math.abs(x-start)<.048)return
  const d=Math.sign(x-start)
  await hold(d>0?'d':'a',()=>wait(({x,d})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||(v.state.x-x)*d>=0
  },{x,d}))
 }
 async function observerCue(word,mark,save){
  await wait(({z})=>{const f=window.readAcceptanceState().floodChase;return f.z>z-7.74},{z:mark})
  const cue=await capture(save,true)
  assert(cue.floodChase.z<mark-3.71&&!cue.floodChase.visible)
  assert(cue.speech.some(line=>line.text===word))
 }
 async function touchPoint(selector){
  const b=await page.locator(selector).boundingBox()
  assert(b)
  return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
 }
 async function touchHold(selector,fn){
  const p=await touchPoint(selector)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
  try{return await fn()}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 async function sprint(times){
  for(let i=0;i<times;i++){await action();await ticks(.10);if(!(await read()).inChallenge)break}
 }
 try{
  await go(isShort?3.27:5.17)
  await at(8.12)
  const branch=await capture('fork-chosen-by-real-steering',true)
  const f=branch.floodChase
  assert.equal(f.short,isShort)
  assert.equal(f.courseEnd,isShort?81:108)
  const [crate,pit,wagon,tree,traveler,rayo,branches,second,finalPit]=f.events
  if(route==='slope'){
   await at(8.56)
   const hillStart=await capture('sube-marker-uphill-flood-start',true)
   await ticks(.23)
   const hillEnd=await capture('sube-flood-travels-slower',true)
   await at(16.78)
   const fallingStart=await capture('baja-marker-surge-start',true)
   await ticks(.23)
   const fallingEnd=await capture('baja-flood-travels-faster',true)
   const rate=(a,b)=>(b.floodChase.water-a.floodChase.water)/(b.state.t-a.state.t)
   assert(hillStart.floodChase.grade>.67&&fallingStart.floodChase.grade<-.73)
   assert(rate(fallingStart,fallingEnd)>rate(hillStart,hillEnd)+1.34)
   return
  }
  if(!isShort)await at(10.33)
  if(pickup)await go(crate.x)
  await at(crate.z-1.05)
  const before=await capture('approaching-off-path-tesoro',true)
  await at(crate.z+.72)
  const after=await capture(pickup?'treasure-slows-and-flood-closes':'dry-line-skips-treasure-without-delay',true)
  assert.equal(after.floodChase.carry,pickup?1:0)
  if(pickup)assert(after.floodChase.speed<before.floodChase.speed-.75&&after.floodChase.gap<before.floodChase.gap)
  else assert(after.floodChase.greedStops===0)
  await observerCue('¡Hoyo!',pit.z,'pit-shout-before-pit-enters-view')
  await at(pit.z-.99)
  if(route!=='late')await jump()
  await at(pit.z+.14)
  const hole=await capture('first-pit-result',true)
  assert(hole.state.msg.startsWith(route==='late'?'Hoyo · Caíste':'Hoyo · Salto limpio'))
  if(!isShort){
   const w=z=>wait(z=>window.readAcceptanceState().floodChase.z>=z,z)
   const predicted=await read()
   const tCross=predicted.state.t+(wagon.z-predicted.floodChase.z)/Math.max(3.05,predicted.floodChase.speed)
   const p=5+Math.sin(tCross*2.28+.42)*2.39
   await go(p)
   await w(wagon.z-4.36)
  }else{
   const predicted=await read()
   const tCross=predicted.state.t+(wagon.z-predicted.floodChase.z)/Math.max(3.25,predicted.floodChase.speed)
   await go(5+Math.sin(tCross*2.28+.42)*2.39)
   await at(wagon.z-4.37)
  }
  const driver=await capture('driver-calls-before-wagon-crosses',true)
  assert(driver.floodChase.driver&&driver.speech.some(line=>line.text==='¡Cuidado!'))
  await at(wagon.z-(failures?.27:1.61))
  await jump()
  await at(wagon.z+.14)
  const wagonResult=route==='late'?'risky-run-at-wagon-crossing':failures?'late-jump-meets-wagon-side':'early-jump-lands-on-roof'
  const cart=await capture(wagonResult,true)
  if(route==='impact')assert(cart.state.msg.startsWith('Costado del carro'))
  if(!failures)assert(cart.floodChase.roofLandings===1&&cart.floodChase.roof>0&&cart.state.y>=1.11)
  if(!failures&&route!=='short')await ticks(.26)
  await go(route==='short'?2.35:route==='impact'?8.42:5.04)
  await at(f.mud[0]+(route==='impact'?.16:.84))
  const ground=await capture('on-'+(route==='short'?'lodo':route==='impact'?'edge':'piedra')+'-surface',true)
  assert.equal(ground.floodChase.surface,route==='short'?'lodo':route==='impact'?'borde':'piedra')
  if(route==='impact'){
   assert(ground.floodChase.edge)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('Piedra'))
   await capture('broken-edge-recovers-to-stone',true)
  }
  await go(failures?tree.x:isShort?7.21:2.09)
  if(!isShort)await observerCue('¡Árbol!',tree.z,'tree-shout-before-tree-enters-view')
  await at(tree.z+.17)
  const treeResult=await capture(failures?'center-line-hits-tree':'lateral-swerve-passes-tree',true)
  assert(treeResult.state.msg.startsWith(failures?'Árbol · Busca':'Árbol · Esquivado'))
  const safeX=rayo.x>5?5.34:6.04
  if(!rescue)await go(failures?rayo.x:safeX)
  if(rescue){
   await go(traveler.x)
   await at(traveler.z-1.88)
   const alone=await capture('ayuda-and-stranded-traveler-on-the-rock',true)
   assert(alone.speech.some(line=>line.text==='¡Ayuda!'))
   await action()
   await wait(()=>window.readAcceptanceState().floodChase?.victim)
   await at(traveler.z-.37)
   const together=await capture('actual-rescue-adds-visible-load-and-slows',true)
   assert(together.floodChase.speed<alone.floodChase.speed-.35)
  }else{
   await at(traveler.z+.36)
   const alone=await capture('ignored-traveler-and-kept-pace',true)
   assert(!alone.floodChase.victim)
  }
  if(route==='late'){
   await go(rayo.x)
  }else{
   await at(rayo.z-4.66)
   const flash=await capture('rayo-warns-and-flashes-marked-lane',true)
   assert(flash.floodChase.flash>0&&flash.speech.some(line=>line.text==='¡Rayo!'))
   if(rescue)await go(safeX)
  }
  await at(rayo.z+.15)
  const lightning=await capture(failures?'stayed-in-scorched-lane-and-was-hit':'left-scorched-lane-without-stopping',true)
  assert(lightning.state.msg.startsWith(failures?'Rayo · Zona':'Rayo · Cambiaste'))
  if(failures){
   await at(branches.z-1.23)
   await jump()
   await at(branches.z+.16)
   const bad=await capture('jumping-hits-low-branches',true)
   assert(bad.floodChase.fallenTrees===1&&bad.state.msg.startsWith('Ramas'))
  }else{
   await at(branches.z-1.7)
   const cross=async()=>{
    await at(branches.z+.14)
    const slide=await capture('held-slide-crouches-under-fallen-trunk',true)
    assert(slide.floodChase.safeSlides===1&&slide.state.scale<.8&&slide.state.held)
   }
   if(route==='short')await touchHold('[data-key=ArrowDown]',cross)
   else await hold('s',cross)
  }
  if(pickup)await go(second.x)
  await at(second.z+.39)
  const secondLoot=await capture('second-crate-actual-route-result',true)
  assert.equal(secondLoot.floodChase.greedStops,pickup?2:0)
  await at(finalPit.z-.99)
  await jump()
  await at(finalPit.z+.19)
  const last=await capture('safe-jump-before-final-sprint',true)
  assert(last.state.msg.startsWith('Hoyo · Salto limpio'))
  if(route!=='late')await go(5.04)
  await at(f.courseEnd-13.7)
  const opening=await capture('shelter-door-starts-to-narrow',true)
  const rewardCargo=opening.floodChase.carry
  if(route==='late'){
   await wait(()=>{const f=window.readAcceptanceState().floodChase;return f?.gateMiss||f?.closed>0})
   const blocking=await capture('narrowing-door-needs-a-centered-approach',true)
   assert(blocking.floodChase.gateMiss||blocking.floodChase.closed===1)
   await wait(()=>window.readAcceptanceState().floodChase?.closed>0)
   const closed=await capture('missed-door-shows-local-retry',true)
   assert(closed.floodChase.retry>0&&closed.state.msg.startsWith('Puerta cerrada'))
   assert(closed.floodChase.door>opening.floodChase.door+.11)
   await wait(()=>window.readAcceptanceState().floodChase?.retry===0)
   await capture('door-reopens-at-final-checkpoint',true)
  }
  if(route==='drop'||route==='late'){
   if((await read()).floodChase.carry){
    await hold('s',()=>wait(()=>window.readAcceptanceState().floodChase?.carry===0))
    const light=await capture('holding-action-drops-weight-and-increases-speed',true)
    assert(light.floodChase.speed>opening.floodChase.speed+.55)
   }
  }
  for(let i=0;i<20&&(await read()).inChallenge;i++){
   await sprint(1)
   const progress=await read()
   if(i===2&&progress.inChallenge){
    const accelerated=await capture('taps-pump-speed-toward-door',true)
    assert(accelerated.floodChase.speed>opening.floodChase.speed+1.15)
   }
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const done=await capture('shelter-finishes-and-awards-cargo-and-rescue',true)
  const expected=4+((route==='drop'||route==='late')?0:rewardCargo*5)
  assert.equal(done.game.coins,expected)
  if(rescue)assert.equal(done.game.lives,opening.game.lives+1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
