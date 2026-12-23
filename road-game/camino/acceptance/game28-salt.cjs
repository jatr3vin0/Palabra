const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const mode=process.argv[2]||'route'
assert(['flat','route','bridge','wind','hands'].includes(mode))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(28,{mobile:true})
 const base=path.join(__dirname,'evidence','28-'+mode+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:13000})
 const at=x=>wait(x=>window.readAcceptanceState().state.x>=x,x)
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const message=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 const press=key=>keys.press(key)
 async function capture(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,mode,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>{const v=window.readAcceptanceState(); return !v.inChallenge||v.state.t>=t},target)
 }
 async function hold(key,fn){
  await keys.down(key)
  try{return await fn()}finally{await keys.up(key)}
 }
 async function move(x){
  const earlier=(await read()).state.x
  if(Math.abs(earlier-x)<.045)return
  await hold(earlier<x?'d':'a',()=>wait(({x,earlier})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||(earlier<x?v.state.x>=x:v.state.x<=x)
  },{x,earlier}))
 }
 async function pad(){
  const before=(await read()).state
  assert(before.room===0)
  await hold('d',()=>at(4.27))
  await hold('s',async()=>{
   await wait(()=>{const v=window.readAcceptanceState();return v.state.room===1||v.state.x<2||Math.abs(v.state.vx)<.26})
   let v=await read()
   if(v.state.room!==1&&v.state.x>=4.85){
    if(v.state.x<7.22)await hold('d',()=>at(7.24))
    else if(v.state.x>7.78)await hold('a',()=>wait(()=>window.readAcceptanceState().state.x<=7.64))
    await room(1)
    v=await read()
   }
   assert(v.state.room===1)
  })
  const flag=await capture('para-stops-on-pad-and-checkpoint-appears',true)
  assert(flag.state.coins>=2&&flag.state.x<2)
 }
 async function block(){
  assert.equal((await read()).state.room,1)
  await press('s')
  await wait(()=>window.readAcceptanceState().salt.blockSpeed>0)
  const launch=await capture('suave-launch-distance')
  assert.equal(launch.salt.push,'suave')
  const aim=await hold('d',async()=>{
   await at(2.54)
   await press('Space')
   await wait(()=>{const v=window.readAcceptanceState();return v.salt.block>=6.52&&v.state.x>=v.salt.block-.27})
   const v=await capture('ran-around-moving-block-to-plate')
   await press('s')
   return v
  })
  assert(aim.salt.block<=7.23&&aim.state.x>=aim.salt.block-.3)
  await room(2)
  assert((await read()).salt.intercepted)
  await capture('block-contacts-switch-and-opens-exit',true)
 }
 async function touchJump(){
  const box=await page.locator('[data-key=Space]').boundingBox()
  assert(box)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 async function jumpGroup(jumpAt,crossTo,touch=false){
  const jump=touch?touchJump:()=>press('Space')
  await hold('d',()=>at(jumpAt))
  await wait(()=>{const v=window.readAcceptanceState();return v.state.y===0||v.salt.standingOnCrab})
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.14)
  await hold('d',()=>at(crossTo))
 }
 async function steerAirless(x,touch=false){
  if(!touch)return move(x)
  const canvas=await page.locator('canvas').first().boundingBox()
  const curr=(await read()).state.x
  if(Math.abs(x-curr)<.1)return
  const sign=Math.sign(x-curr)
  const p={id:1,x:canvas.x+canvas.width*(sign>0?.83:.17),y:canvas.y+canvas.height*.68}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
  try{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x+sign*16}]})
   await wait(({x,sign})=>{const v=window.readAcceptanceState();return !v.inChallenge||(v.state.x-x)*sign>=0},{x,sign})
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 try{
  if(mode==='flat'){
   await ticks(.5)
   const start=await capture('duro-safe-to-stand',true)
   assert.equal(start.salt.flatFaults,0)
   await hold('s',async()=>{await hold('d',()=>at(3.75));await message('Frágil')})
   const broken=await capture('frágil-breaks-when-stopped',true)
   assert(broken.salt.flatFaults>0&&broken.state.x<2)
   await hold('d',()=>message('Espinas'))
   const spikes=await capture('overshooting-pad-hits-spikes',true)
   assert(spikes.salt.flatFaults===2&&spikes.state.x<2)
   await hold('s',async()=>{
    await hold('d',()=>at(5.55))
    await wait(()=>{const p=window.readAcceptanceState().salt.phaseTime%4.8;return p>1.77&&p<1.9})
   })
   await hold('d',()=>at(5.86))
   await hold('s',()=>message('Fuera de la placa'))
   const early=await capture('undershooting-pad-exposed',true)
   assert(early.state.room===0&&early.state.x<7.02)
   await hold('s',async()=>{await hold('d',()=>at(7.24)); await room(1)})
   await capture('retry-stops-on-para',true)
   await hold('s',()=>wait(()=>window.readAcceptanceState().salt.push==='fuerte'))
   await capture('fuerte-push',true)
   await wait(()=>window.readAcceptanceState().salt.blockFaults===1)
   const crush=await capture('unintercepted-fuerte-breaks-switch-and-recovers',true)
   assert(crush.state.msg.includes('Placa rota')&&crush.salt.plateBroken>0)
   await wait(()=>window.readAcceptanceState().salt.plateBroken===0)
   await block()
   return
  }
  await pad()
  await block()
  if(mode==='bridge'){
   await hold('d',()=>at(1.79))
   await press('s')
   await room(4)
   await capture('optional-dificil-bridge',true)
   await jumpGroup(1.58,3.25)
   await jumpGroup(4.18,5.8)
   await hold('d',()=>at(7.65))
   await wait(()=>window.readAcceptanceState().salt.chain>0)
   const blast=await capture('late-bridge-contact-propagates-chain',true)
   assert(blast.salt.lit.length>1)
   await room(1)
   const retry=await capture('late-bridge-death-returns-to-distant-checkpoint',true)
   assert(retry.salt.deaths===1&&retry.game.lives===blast.game.lives-1)
   await block()
   await hold('d',()=>at(1.79))
   await press('s')
   await room(4)
   await jumpGroup(1.54,3.21,true)
   await capture('touch-clears-first-crystal-cluster',true)
   await jumpGroup(4.13,5.77,true)
   await capture('touch-clears-second-crystal-cluster',true)
   await jumpGroup(6.53,8.58,true)
   await capture('touch-clears-third-crystal-cluster',true)
   await hold('d',()=>room(3))
   const gem=await capture('touch-jumps-earn-hard-bridge-gem',true)
   assert(gem.salt.hard&&gem.game.shards===retry.game.shards+1)
  }else{
   if(mode==='route'){
    await hold('d',()=>at(2.29))
    await hold('d',async()=>{
     await at(2.88)
     await press('s')
     await wait(()=>window.readAcceptanceState().salt.spinDeath)
    })
    const fatal=await capture('spin-on-nitro-is-fatal',true)
    assert(fatal.salt.blast>0)
    await room(1)
    assert((await read()).game.lives===fatal.game.lives-1)
    await block()
   }
   await jumpGroup(2.47,4.18)
   if(mode==='hands'){
    await jumpGroup(4.66,6.86)
   }else{
    await hold('d',()=>at(4.47))
    await wait(()=>{const v=window.readAcceptanceState();return v.state.y===0&&v.salt.crabDir<0&&v.salt.crabX>=7.51&&v.salt.crabX<=7.68})
    await press('Space')
    await hold('d',()=>at(5.84))
    await wait(()=>window.readAcceptanceState().salt.standingOnCrab)
    const flipped=await capture('crab-flipped-into-standing-platform',true)
    assert(flipped.salt.crabTime>2.7&&flipped.state.y===.46)
    await hold('d',async()=>{await press('Space');await at(6.17)})
    await wait(()=>window.readAcceptanceState().salt.hearts)
    const heart=await capture('shell-bounce-reaches-hidden-life',true)
    assert(heart.game.lives===flipped.game.lives+1)
    await wait(()=>window.readAcceptanceState().salt.crabWarned)
    const warning=await capture('se-levanta-before-crab-rights-itself',true)
    assert(warning.speech.some(cue=>cue.text==='¡Se levanta!'))
    const crabAfter=warning.salt.crabX
    await wait(x=>{const v=window.readAcceptanceState();return v.salt.crabTime<=0&&Math.abs(v.salt.crabX-x)>.21},crabAfter)
    await capture('crab-slides-after-righting-itself',true)
   }
   await jumpGroup(7.82,9.34)
   await hold('d',()=>room(3))
  }
  const holds=[3.02,6.82,3.38,7.08,3.17,6.72]
  const touch=mode==='bridge'||mode==='hands'
  function jump(){return touch?touchJump():press('Space')}
  async function windSample(name,expected){
   await wait(()=>{const v=window.readAcceptanceState();return Math.sin(v.state.t*2.75)>.87})
   const before=await capture(name+'-start',true)
   await ticks(.13)
   const after=await capture(name+'-drift',true)
   const drift=(after.state.x-before.state.x)/(after.state.t-before.state.t)
   assert(drift>expected&&after.state.axis===0)
   return drift
  }
  let lowWind=0
  for(let index=0;index<holds.length;index++){
   await steerAirless(holds[index],touch)
   await jump()
   if(index<holds.length-1){
    await wait(n=>window.readAcceptanceState().salt.height===n,index+1)
    if(mode==='hands'&&index===0){
     lowWind=await windSample('low-pillar-wind',.6)
     await wait(()=>window.readAcceptanceState().salt.gripTime>=2.26)
     const safe=await capture('seguro-holds-beyond-weak-deadline',true)
     assert(safe.salt.height===1&&!safe.salt.loosened)
    }
    if(mode==='hands'&&index===1){
     await wait(()=>window.readAcceptanceState().salt.loosened)
     await capture('debil-cracks-before-failure',true)
     await wait(()=>window.readAcceptanceState().salt.height===1)
     await capture('weak-hold-breaks-and-loses-height',true)
     await steerAirless(holds[index],touch)
     await jump()
     await wait(()=>window.readAcceptanceState().salt.height===2)
    }
    if(mode==='hands'&&index===4){
     const highWind=await windSample('high-pillar-wind',1.7)
     assert(highWind>lowWind+.7)
    }
   }
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const win=await capture('pillar-summit-returns-to-path-with-reward',true)
  assert(win.game.coins>=11)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
