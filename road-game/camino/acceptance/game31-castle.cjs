const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'escape'
assert(['escape','bell','heat','quiet','weight','fake','cone'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(31,{mobile:true})
 const base=path.join(__dirname,'evidence','31-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg,timeout=15000)=>page.waitForFunction(fn,arg,{timeout})
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const press=key=>keys.press(key)
 const jump=()=>press('Space')
 const action=()=>press('s')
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
 async function go(x,timeout=15000){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.041)return
  const d=Math.sign(x-start.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:start.room},timeout))
 }
 async function downToCellar(){
  await go(1.89)
  await action()
  await room(1)
 }
 async function takeKey(){
  await go(7.68)
  await action()
  await wait(()=>window.readAcceptanceState().castle?.real)
 }
 async function cellarExit(){
  await go(1.24)
  await action()
  await room(0)
 }
 async function toCells(){
  const entrance=await read()
  if(entrance.castle.real&&entrance.state.x<2.58)await go(2.81)
  for(const waypoint of [5.38,7.15,8.73,9.13]){
   const before=await read()
   if(before.state.x>=waypoint-.05)continue
   if(before.castle.real&&before.castle.heat>2.32){
    await action()
    await wait(()=>!window.readAcceptanceState().castle?.real)
    await wait(()=>window.readAcceptanceState().castle?.heat<.18)
    await action()
    await wait(()=>window.readAcceptanceState().castle?.real)
   }
   await go(waypoint)
  }
  await action()
  await room(2)
 }
 async function freePrisoner(){
  await go(2.63)
  await action()
  await wait(()=>window.readAcceptanceState().castle?.freed)
  const note=await capture(route==='bell'?'after-bell-prisoner-misleads':'before-bell-prisoner-whispers-true-forks',true)
  assert.deepEqual(note.castle.clue,route==='bell'?['izquierda','derecha','abajo']:['derecha','izquierda','arriba'])
  assert(note.speech.some(e=>e.text.includes(note.castle.clue.join(', '))))
  return note
 }
 async function quietWall(){
  await go(5.12)
  const before=await read()
  await hold('s',()=>hold('d',async()=>{
   await wait(n=>window.readAcceptanceState().castle.wall>n+.31,before.castle.wall)
   const pushing=await capture('slow-push-moves-wall-without-noise',true)
   assert(pushing.castle.wallRate===.96&&pushing.castle.noises===before.castle.noises)
   await wait(()=>window.readAcceptanceState().castle.wallOpen)
  }))
  await capture('physical-wall-opening-allows-progress',true)
 }
 async function jumpHeight(label,second){
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.62)
  if(second)await jump()
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const top=await capture(label,true)
  await wait(()=>window.readAcceptanceState().state.y===0)
  return top
 }
 async function marchBreath(label,duration=.24){
  const begin=await read()
  await hold('d',()=>ticks(duration))
  const end=await capture(label)
  return (end.state.x-begin.state.x)/(end.state.t-begin.state.t)
 }
 async function touchSteer(x){
  const canvas=await page.locator('canvas').first().boundingBox()
  const start=(await read()).state.x
  if(Math.abs(start-x)<.05)return
  const d=Math.sign(x-start)
  const p={id:1,x:canvas.x+canvas.width*(d>0?.83:.17),y:canvas.y+canvas.height*.68}
  const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  await send('touchStart',[p])
  try{
   await send('touchMove',[{...p,x:p.x+d*17}])
   await wait(({x,d})=>{const v=window.readAcceptanceState();return !v.inChallenge||(v.state.x-x)*d>=0},{x,d})
  }finally{await send('touchEnd',[])}
 }
 async function sprint(){
  await go(9.13)
  await action()
  await room(3)
  const start=await capture('opened-main-gate-into-rear-camera-pursuit',true)
  assert(start.state.back&&start.castle.real)
  if(route==='escape'){
   await go(2.14)
   await wait(()=>window.readAcceptanceState().castle?.forkHits>0)
   const wrong=await capture('cell-side-loses-ground-and-retries-fork',true)
   assert(wrong.state.msg.startsWith('Celda')&&wrong.castle.passed===0)
  }
  await (route==='escape'?touchSteer(8.09):go(8.09))
  await wait(()=>window.readAcceptanceState().castle?.passed===1)
  await capture('took-right-exit-fork-with-key',true)
  await go(2.05)
  await wait(()=>window.readAcceptanceState().castle?.passed===2)
  await capture('took-left-exit-fork-with-key',true)
  await go(5)
  const button=await page.locator('[data-key=Space]').boundingBox()
  await wait(()=>window.readAcceptanceState().castle?.escapeZ>=50.79)
  if(route==='escape'){
   assert(button)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:button.x+button.width/2,y:button.y+button.height/2}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else await jump()
  await wait(()=>window.readAcceptanceState().castle?.passed===3)
  await capture('jump-clears-upper-exit-at-third-fork',true)
  await go(8.1)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const win=await capture('escaped-with-promise-key-and-rewards',true)
  assert(win.game.coins>=11)
  assert(win.game.shield>0)
 }
 try{
  if(route==='quiet'){
   await go(3.56)
   const before=await read()
   await go(4.67)
   const noisy=await capture('cracked-floor-makes-noise-and-diverts-guard',true)
   assert(noisy.castle.noises>before.castle.noises&&noisy.castle.patrols.some(p=>p.mode==='ruido'))
   await go(3.23)
   await wait(()=>window.readAcceptanceState().castle.noise===0)
   const quietStart=await capture('quiet-floor-start')
   await hold('s',()=>go(4.6))
   const quietEnd=await capture('held-walk-over-same-cracks-is-quiet',true)
   assert(quietEnd.castle.quiet>quietStart.castle.quiet&&quietEnd.castle.noises===quietStart.castle.noises)
   await go(3.05)
   await jump()
   await room(4)
   const carpet=await capture('silencio-carpet-route-bypasses-patrol',true)
   assert(carpet.castle.carpetRuns===1)
   await hold('d',()=>room(0))
   const longer=await capture('longer-quiet-route-regains-gallery',true)
   assert(longer.state.t-carpet.state.t>1.87&&longer.castle.noises===carpet.castle.noises)
   return
  }

  if(route==='heat'||route==='weight'||route==='cone'){
   if(route==='cone'){
    await go(7.02)
    await wait(()=>window.readAcceptanceState().castle?.warnings>0)
    const empty=await capture('empty-handed-cone-provokes-only-alto',true)
    assert(empty.castle.pursuits===0&&empty.speech.some(e=>e.text==='¡Alto!'))
    await go(1.89)
   }
   await downToCellar()
   await go(3.52)
   const emptyLantern=await capture('light-cellar-first-pass',true)
   if(route==='weight'){
    const speed=await marchBreath('light-measured-running-speed')
    assert(speed>3.25)
    const airy=await jumpHeight('light-double-jump-apex',true)
    await go(5.57);await action()
    await takeKey()
    await go(4.98)
    const loaded=await capture('heavier-key-shrinks-cellar-lantern',true)
    assert(loaded.castle.radius<emptyLantern.castle.radius-1)
    const loadedSpeed=await marchBreath('heavy-measured-running-speed')
    assert(loadedSpeed<speed-.85)
    const curtailed=await jumpHeight('heavy-second-jump-is-blocked',true)
    assert(curtailed.castle.refusedJumps===1&&airy.state.y>curtailed.state.y+.4)
    await go(5.57);await action()
    await wait(()=>window.readAcceptanceState().castle?.refills>=2)
    const refilled=await capture('sconce-refills-oil-while-carrying',true)
    assert(refilled.castle.oil>loaded.castle.oil+.2&&refilled.castle.real&&refilled.castle.refills>=2)
    await go(4.47);await action()
    await wait(()=>!window.readAcceptanceState().castle.real)
    const freed=await jumpHeight('dropping-key-restores-double-jump',true)
    assert(freed.castle.secondJumps>=2&&freed.state.y>curtailed.state.y+.4)
    await action()
    await wait(()=>window.readAcceptanceState().castle?.real)
    await cellarExit()
    await capture('key-and-refilled-lantern-leave-cellar',true)
    return
   }
   await takeKey()
   await cellarExit()
   if(route==='cone'){
    await go(3.30)
    await hold('s',async()=>{
     const before=await capture('pillar-cover-with-key',true)
     assert(before.castle.cover&&before.castle.real)
     await ticks(1.05)
     const stayed=await capture('crouched-cover-avoids-pursuit',true)
     assert(stayed.castle.pursuits===before.castle.pursuits&&stayed.castle.real)
    })
    await go(4.62)
    await wait(()=>window.readAcceptanceState().castle.pursuits>0)
    const chase=await capture('exposed-key-crossing-triggers-pursuit',true)
    assert(chase.castle.patrols.some(p=>p.mode==='persigue'))
    await wait(()=>window.readAcceptanceState().castle.guardHits>0)
    await capture('carrying-key-in-cone-has-real-guard-impact',true)
    return
   }
   await go(2.82)
   const rateFirst=await capture('key-starts-with-low-heat',true)
   assert(rateFirst.castle.real)
   let coldPeak=Math.max(...rateFirst.castle.patrols.map(p=>Math.abs(p.speed)))
   for(let i=0;i<4;i++){
    await ticks(.054)
    const v=await capture('cool-patrol-sample-'+i)
    if(v.castle.tier===0)coldPeak=Math.max(coldPeak,...v.castle.patrols.map(p=>Math.abs(p.speed)))
   }
   await wait(()=>window.readAcceptanceState().castle.tier===1)
   await capture('first-heat-tier-closes-a-door',true)
   await wait(()=>window.readAcceptanceState().castle.tier===2)
   const middle=await capture('second-heat-tier-closes-more-doors',true)
   await hold('d',()=>wait(()=>window.readAcceptanceState().castle.stops>0))
   const stopped=await capture('closed-hot-reja-stops-the-player',true)
   assert(stopped.state.x<5.19)
   await wait(()=>window.readAcceptanceState().castle.tier===3)
   const hot=await capture('maximum-heat-speeds-patrols-and-closes-third-door',true)
   let peak=Math.max(...hot.castle.patrols.map(p=>Math.abs(p.speed)))
   for(let i=0;i<8;i++){
    await ticks(.1)
    const v=await capture('hot-patrol-sample-'+i)
    peak=Math.max(peak,...v.castle.patrols.map(p=>Math.abs(p.speed)))
   }
   const hotMove=await capture('hot-patrols-cover-distance-faster',true)
   assert(peak>Math.max(1.75,coldPeak+.44)&&middle.castle.tier===2&&hotMove.castle.tier===3)
   await action()
   await wait(()=>window.readAcceptanceState().castle.dropped)
   const dropped=await capture('drop-leaves-real-key-on-ground',true)
   await ticks(.45)
   const clustered=await capture('patrols-converge-on-dropped-key',true)
   assert(clustered.castle.patrols.some(p=>p.mode==='busca llave'))
   const distances=v=>v.castle.patrols.filter(p=>p.room===0).reduce((sum,p)=>sum+Math.abs(p.x-v.castle.keyX),0)
   assert(distances(clustered)<distances(dropped)-.14)
   await wait(()=>window.readAcceptanceState().castle.tier===0)
   await capture('dropped-key-cools-and-doors-reopen',true)
   await go(Math.min(4.94,dropped.castle.keyX+.5))
   await action()
   await wait(()=>window.readAcceptanceState().castle?.real)
   await hold('s',()=>go(5.62))
   await capture('regrab-and-pass-reopened-door',true)
   return
  }

  if(route==='fake'){
   await go(3.78);await action()
   await wait(()=>window.readAcceptanceState().castle?.fake)
   await capture('falsa-is-a-separate-carried-key',true)
   await toCells()
   await go(5.18)
   const shoveStart=await read()
   await hold('d',async()=>{
    await wait(n=>window.readAcceptanceState().castle.wall>n+.31,shoveStart.castle.wall)
    const noisy=await capture('fast-wall-push-redirects-a-guard',true)
    assert(noisy.castle.wallRate===1.76&&noisy.castle.noises>shoveStart.castle.noises)
    assert(noisy.castle.patrols.some(p=>p.room===2&&p.mode==='ruido'))
    await wait(()=>window.readAcceptanceState().castle.wallOpen)
   })
   await go(9.13);await action()
   await wait(()=>window.readAcceptanceState().castle?.gateDenied>=1)
   const denied=await capture('falsa-fails-to-open-the-real-lock',true)
   assert(denied.castle.gateDenied===1&&denied.state.msg.startsWith('Falsa'))
   await go(8.15)
   await action()
   await wait(()=>window.readAcceptanceState().castle.throwY>0)
   const toss=await capture('fake-key-has-a-real-flight',true)
   await wait(()=>{const v=window.readAcceptanceState().castle;return v.throwY===0&&v.patrols.some(p=>p.room===2&&p.mode==='falsa')})
   const pull=await capture('patrol-redirects-to-landing-decoy',true)
   assert(Math.abs(pull.castle.throwX-toss.castle.throwX)>.65)
   const before=toss.castle.patrols.find(p=>p.room===2)
   const after=pull.castle.patrols.find(p=>p.room===2)
   assert(Math.abs(after.x-pull.castle.throwX)<Math.abs(before.x-pull.castle.throwX))
   return
  }

  await action()
  await wait(()=>window.readAcceptanceState().castle.cellKey)
  if(route==='bell'){
   const early=await capture('timer-starts-antes',true)
   assert(early.castle.post===0&&early.castle.bell>43)
   await wait(()=>window.readAcceptanceState().state.t>=44.39,null,55000)
   const before=await capture('live-antes-timer-about-to-ring',true)
   assert(before.castle.post===0&&before.castle.bell<1)
   await wait(()=>window.readAcceptanceState().castle.post===1)
   const ring=await capture('bell-rings-at-forty-five-and-resets-hud',true)
   assert(ring.state.t>=45&&ring.state.t<45.24&&ring.castle.bellFlash>1&&ring.castle.bell>44.8)
   await ticks(1.05)
   const posts=await capture('multiple-patrol-posts-actually-rotate',true)
   const changed=posts.castle.patrols.filter((p,i)=>p.home!==before.castle.patrols[i].home&&Math.abs(p.x-before.castle.patrols[i].x)>.2)
   assert(changed.length>=2&&posts.speech.some(e=>e.text==='La campana'))
  }
  await toCells()
  await freePrisoner()
  await go(3.74)
  await jump()
  await room(0)
  const chute=await capture('prisoner-chute-returns-to-entrance-one-way',true)
  assert(chute.castle.chuteUsed&&chute.state.x<1.4)
  await jump()
  assert.equal((await read()).state.room,0)
  await downToCellar()
  await takeKey()
  await cellarExit()
  await toCells()
  await quietWall()
  await sprint()
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
