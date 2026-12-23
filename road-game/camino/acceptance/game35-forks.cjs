const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'master'
assert(['master','short','long'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(35,{mobile:true})
 const base=path.join(__dirname,'evidence','35-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg,timeout=16000)=>page.waitForFunction(fn,arg,{timeout})
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const press=key=>keys.press(key)
 const jump=()=>press('Space')
 const action=()=>press('s')
 const cable=z=>wait(z=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.room===4||v.flatterer.cable>=z},z)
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
  const start=(await read()).state
  if(Math.abs(x-start.x)<.044)return
  const d=Math.sign(x-start.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:start.room}))
 }
 async function tapTouch(key){
  const b=await page.locator('[data-key='+key+']').boundingBox()
  assert(b)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 async function markPath(){
  await wait(()=>window.readAcceptanceState().flatterer.walked.length>0)
 }
 async function choose(dir){
  await go(dir<0?1.94:8.15)
  await room(5)
 }
 async function good(i){
  await choose(-1)
  await go(3.01)
  const entering=await capture(i?'mirrored-derecha-branch-is-safe-on-screen-left':'footprints-lead-to-real-seguro-branch',true)
  assert(entering.flatterer.safe&&entering.flatterer.fork===-1)
  await go(5.73)
  await action()
  await wait(i=>{const f=window.readAcceptanceState().flatterer;return i?f.key:f.pan>0},i)
  const honest=await capture(i?'plain-llave-chest-gives-key':'plain-pan-chest-gives-reward',true)
  assert(honest.state.msg.startsWith(i?'Llave':'Pan'))
  if(!i){
   await go(7.42)
   await action()
   await wait(()=>window.readAcceptanceState().flatterer.life===1)
   const health=await capture('plain-vida-chest-gives-extra-life',true)
   assert.equal(health.game.lives,honest.game.lives+1)
  }
  await go(9.36)
  await room(i+1)
 }
 async function wrong(i){
  await choose(1)
  const start=await capture(i?'habitual-screen-right-commits-to-izquierda':'false-seguro-branch-is-entered',true)
  assert(start.flatterer.fork===1&&!start.flatterer.safe)
  if(!i){
   await hold('a',()=>ticks(.29))
   const gate=await capture('commitment-prevents-free-backtracking',true)
   assert(gate.flatterer.lockBack>0&&gate.state.room===5&&gate.state.x>=.97)
  }
  await hold('d',()=>wait(()=>window.readAcceptanceState().flatterer.alert>0))
  const warning=await capture(i?'cae-telegraphs-opening-pit':'cuidado-telegraphs-rising-spikes',true)
  assert(warning.speech.some(line=>line.text===(i?'¡Cae!':'¡Cuidado!')))
  if(!i){
   await hold('d',()=>wait(()=>window.readAcceptanceState().flatterer.trapHits>0))
   const bad=await capture('spikes-hit-on-wrong-safe-sign',true)
   assert(bad.state.msg.startsWith('Púas'))
   await jump()
   await go(6.6)
   await go(7.17)
   await wait(()=>window.readAcceptanceState().state.y===0)
   const before=await capture('flattering-tesoro-chest-before-opening',true)
   await action()
   await wait(()=>window.readAcceptanceState().flatterer.springs>0)
   await ticks(.32)
   const launch=await capture('decoy-tesoro-launches-backward-and-pays-nothing',true)
   assert(launch.state.x<before.state.x-.78&&launch.state.coins===before.state.coins)
   await wait(()=>window.readAcceptanceState().flatterer.spring===0)
  }else{
   await go(5.14)
   await jump()
   await go(6.66)
   const safe=await capture('jump-clears-real-pit-after-faster-call',true)
   assert(safe.flatterer.clears>=1&&safe.state.y>.38)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await go(6.54)
   await jump()
   await go(5.43)
  }
  const open=await capture(i?'pit-open-after-shorter-warning':'open-spikes-after-warning')
  const lead=open.flatterer.openedAt-warning.flatterer.warningAt
  assert(open.flatterer.trapOpen&&lead>(i?.33:.47)&&lead<(i?.42:.57))
  await go(4.24)
  const beforeReturn=await read()
  await action()
  await room(i)
  const returned=await capture(i?'paid-regresa-restores-mirrored-choice':'paid-regresa-restores-first-fork',true)
  assert.equal(returned.game.lives,beforeReturn.game.lives-1)
  assert(returned.flatterer.walked.includes(i*2+1))
 }
 async function pump(n){
  for(let i=0;i<n;i++){await action();await ticks(.10)}
 }
 try{
  if(route==='master'){
   await action()
   await wait(()=>window.readAcceptanceState().flatterer.map>0)
   const empty=await capture('map-empty-before-any-branch-walked',true)
   assert(empty.flatterer.walked.length===0)
   await go(3.44)
   const calm=await capture('companion-praises-true-tracks-softly',true)
   const quietVoice=calm.speech.find(e=>e.text==='Excelente')
   assert(quietVoice&&quietVoice.volume<.7)
   await go(6.72)
   const praise=await capture('false-side-praise-is-louder-without-visiting',true)
   const loudVoice=praise.speech.find(e=>e.text==='¡Excelente!')
   assert(loudVoice&&loudVoice.volume>quietVoice.volume+.3&&praise.flatterer.walked.length===0)
   await wrong(0)
   await good(0)
   await capture('mirror-swaps-the-labeled-directions',true)
   await wrong(1)
   await action()
   await wait(()=>window.readAcceptanceState().flatterer.map>0)
   const almost=await capture('map-updates-only-for-branches-actually-walked',true)
   assert.deepEqual([...almost.flatterer.walked].sort(),[0,1,3])
   await good(1)
   const mastered=await capture('four-real-branch-visits-complete-map',true)
   assert.deepEqual([...mastered.flatterer.walked].sort(),[0,1,2,3])
  }else{await good(0);await good(1)}

  if(route==='long'){
   await go(8.53)
   await room(6)
   const start=await capture('free-largo-enters-actual-hazard-slope',true)
   assert(start.flatterer.toll==='largo'&&start.flatterer.paid===0)
   await wait(()=>window.readAcceptanceState().flatterer.longHits>0)
   await capture('waiting-lets-long-route-hazard-catch-up',true)
   await hold('d',()=>room(3))
   const past=await capture('long-route-takes-more-time-and-full-cable-distance',true)
   assert(past.flatterer.travel>2&&past.flatterer.cable<.5&&past.state.coins===start.state.coins)
  }else{
   await go(2.08)
   const start=await capture('corto-shows-exact-price-before-payment',true)
   await action()
   await room(3)
   const past=await capture('paid-corto-removes-coins-and-skips-distance',true)
   assert(past.flatterer.toll==='corto'&&past.flatterer.paid===3&&past.flatterer.cable>=4.8)
   assert.equal(past.state.coins,start.state.coins-3)
  }
  await pump(3)
  const gain=await capture('tap-pumping-moves-cable-car-and-builds-speed',true)
  assert(gain.flatterer.speed>4.25&&gain.flatterer.pumped>=3)
  if(route==='long'){
   await wait(()=>window.readAcceptanceState().flatterer.curveHits>0)
   const crash=await capture('overfast-curve-rejects-unbraked-gondola',true)
   assert(crash.flatterer.speed<2&&crash.flatterer.cable<9.1)
   await pump(2)
  }
  await cable(8.06)
  const fast=await capture('approaching-curve-with-momentum')
  await hold('s',()=>ticks(.47))
  const slow=await capture('held-frena-brakes-without-an-extra-pump',true)
  assert(slow.flatterer.speed<fast.flatterer.speed-1.0&&slow.flatterer.pumped===fast.flatterer.pumped)
  while((await read()).flatterer.cable<14.04){
   const v=await read()
   if(v.flatterer.speed<2.22)await action()
   await ticks(.17)
  }
  const clearCurve=await capture('braked-car-clears-real-curve',true)
  assert(clearCurve.flatterer.curveHits===(route==='long'?1:0))
  if(route==='long'){
   await pump(2)
   await wait(()=>window.readAcceptanceState().flatterer.hangingHit>0)
   await capture('unleaned-center-hits-hanging-branches',true)
  }else await cable(16.52)
  await hold('d',async()=>{
   await pump(2)
   await cable(19.05)
   const safe=await capture('leaning-dodges-hanging-trap',true)
   assert(safe.flatterer.hangingClear===1&&safe.flatterer.lean>0)
  })
  for(let i=0;i<22&&(await read()).state.room===3;i++){
   const v=await read()
   if(v.flatterer.speed<4.62)await pump(1)
   else await ticks(.14)
  }
  await room(4)
  const boss=await capture('key-opens-right-approach-to-three-way-fork',true)
  assert(boss.flatterer.keyUses===1&&boss.state.x>6.1)
  await hold('d',()=>wait(()=>window.readAcceptanceState().flatterer.blocked>0))
  const offer=await capture('attempting-to-force-past-gifts-blocks-progress',true)
  assert(offer.state.x<8.17&&offer.flatterer.offers===3)
  assert.equal(await page.locator('[data-key=ArrowDown]').innerText(),'No, gracias')
  for(let k=2;k>=0;k--){
   await wait(()=>window.readAcceptanceState().flatterer.refuseWait<=0)
   if(route==='master')await tapTouch('ArrowDown')
   else await action()
   await wait(n=>window.readAcceptanceState().flatterer.offers===n,k)
   await capture('offer-refused-'+(3-k),true)
   if(k>0)await go(k===2?8.03:8.13)
  }
  await hold('d',()=>wait(()=>!window.readAcceptanceState().inChallenge))
  const won=await capture('walked-through-cleared-exit-after-three-refusals',true)
  assert(won.game.coins>=(route==='long'?14:11))
  assert.equal(won.game.shield,route==='master'?1:0)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
