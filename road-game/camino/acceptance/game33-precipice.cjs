const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'summit'
assert(['ledge','rope','sand','wind','summit','red'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(33,{mobile:true})
 const base=path.join(__dirname,'evidence','33-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg,timeout=15500)=>page.waitForFunction(fn,arg,{timeout})
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const support=n=>wait(n=>window.readAcceptanceState().precipice?.support===n,n)
 const press=key=>keys.press(key)
 const jump=()=>press('Space')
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
  if(Math.abs(x-start.x)<.043)return
  const d=Math.sign(x-start.x)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:start.room}))
 }
 async function jumpTo(x,n){
  await jump()
  await go(x)
  await support(n)
 }
 async function getFirst(){
  await go(1.51)
  await jumpTo(3.04,1)
 }
 async function ridge(){
  await getFirst()
  await jumpTo(5.27,2)
  await go(5.66)
  await jumpTo(7.75,3)
  await jump()
  await hold('d',()=>room(1))
 }
 async function touchJump(){
  const b=await page.locator('[data-key=Space]').boundingBox()
  assert(b)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 async function boardMinute(){
  let down=null
  async function steer(next){
   if(next===down)return
   if(down)await keys.up(down)
   down=next
   if(down)await keys.down(down)
  }
  try{
   for(let i=0;i<145;i++){
    const v=await read()
    if(v.precipice.ride)return
    const m=v.precipice.minute,dx=m.x-v.state.x
    if(v.precipice.support>=0&&m.y<1.64&&Math.abs(dx)<.71)await jump()
    await steer(Math.abs(dx)<.15?null:dx>0?'d':'a')
    await ticks(.04)
   }
  }finally{await steer(null)}
  throw new Error('never boarded the minute hand through normal input')
 }
 try{
  if(route==='ledge'){
   await getFirst()
   const first=await capture('first-real-landing-and-replay',true)
   assert(first.precipice.goodGhostLength>7)
   await wait(()=>window.readAcceptanceState().precipice.ledges[1].cue===1)
   const pronto=await capture('pronto-on-cracking-ledge',true)
   await wait(()=>window.readAcceptanceState().precipice.ledges[1].cue===2)
   const ya=await capture('ya-announces-imminent-break',true)
   assert(pronto.speech.some(e=>e.text==='Pronto')&&ya.speech.some(e=>e.text==='¡Ya!'))
   await wait(()=>window.readAcceptanceState().precipice.ropeTime>0)
   await hold('a',()=>ticks(.21))
   await wait(()=>window.readAcceptanceState().precipice.tries>0)
   const retry=await capture('standing-still-broke-ledge-and-fall-replays',true)
   assert(retry.precipice.fallGhostTip[1]<-2&&retry.precipice.goodGhostTip[1]>=0)
   assert(retry.precipice.safe!==first.precipice.safe)
   assert(retry.precipice.ledges[1].kind==='seguro'&&retry.precipice.ledges[2].kind==='peligro')
   await ticks(.48)
   const size=await capture('labeled-safe-ledge-shrinks-while-danger-expands',true)
   assert(size.precipice.ledges[1].w<retry.precipice.ledges[1].w&&size.precipice.ledges[2].w>retry.precipice.ledges[2].w)
   await getFirst()
   await capture('followed-visible-landing-ghost-after-retry',true)
   await wait(()=>window.readAcceptanceState().precipice.ledges[1].cue===2)
   await jumpTo(5.27,2)
   const safe=await capture('jumped-on-ya-and-landed-in-time',true)
   assert(safe.precipice.tries===1)
   return
  }
  if(route==='rope'){
   await getFirst()
   await wait(()=>window.readAcceptanceState().precipice.ropeTime>.45)
   const warning=await capture('falling-rope-gives-direction-before-reset',true)
   assert(warning.precipice.ropeDir===1&&warning.speech.some(e=>e.text==='¡Agarra! derecha'))
   await hold('d',()=>wait(()=>window.readAcceptanceState().precipice.grabs>0))
   const got=await capture('right-input-grabs-rope-during-fall',true)
   assert(got.precipice.ropeSpent&&got.precipice.ropePull>0&&got.precipice.tries===0)
   await support(2)
   await capture('rope-returns-pilgrim-to-real-ledge',true)
   await wait(()=>{const p=window.readAcceptanceState().precipice;return p.falling&&p.ropeSpent&&p.ropeTime<=0})
   await capture('second-fall-has-no-rope-window',true)
   await wait(()=>window.readAcceptanceState().precipice.tries===1)
   const retry=await capture('second-fall-in-same-attempt-cannot-grab-again',true)
   assert(retry.precipice.grabs===1)
   return
  }
  if(route==='sand'){
   await getFirst()
   const reserve=await capture('starting-hourglass-budget',true)
   await jumpTo(5.27,2)
   const pickup=await capture('airborne-arena-collection-refills-hourglass',true)
   assert(pickup.precipice.picked&&pickup.precipice.sand>reserve.precipice.sand+2.2)
   await wait(()=>{const p=window.readAcceptanceState().precipice;return p.ledges[2].broken&&p.support<0})
   const normalStart=await capture('normal-fall-platform-and-player-start')
   await ticks(.107)
   const normalEnd=await capture('normal-fall-speed-before-using-sand')
   await hold('s',()=>ticks(.16))
   const slowed=await capture('held-arena-slows-pilgrim-and-ledge',true)
   await ticks(.13)
   const released=await capture('release-restores-falling-speed',true)
   const rate=(a,b,key)=>Math.abs(key(a)-key(b))/(b.state.t-a.state.t)
   const velocity=v=>v.state.v
   const platform=v=>v.precipice.ledges[2].fall
   assert(slowed.precipice.sand<normalEnd.precipice.sand-.1)
   assert(rate(normalEnd,slowed,velocity)<rate(normalStart,normalEnd,velocity)*.72)
   assert(rate(normalEnd,slowed,platform)<rate(normalStart,normalEnd,platform)*.64)
   assert(rate(slowed,released,platform)>rate(normalEnd,slowed,platform)*1.5)
   return
  }
  if(route==='wind'){
   await getFirst()
   await jump()
   await go(3.56)
   const lift=await capture('entered-visible-sube-column',true)
   await ticks(.15)
   const up=await capture('sube-lifts-and-lengthens-flight',true)
   assert(up.precipice.column==='sube'&&up.state.y>lift.state.y+.38)
   await go(5.27)
   await support(2)
   await go(5.67)
   await jump()
   await go(6.91)
   const dip=await capture('entered-visible-baja-column',true)
   await ticks(.19)
   const down=await capture('baja-forces-steeper-fall',true)
   assert(down.precipice.column==='baja'&&down.state.v<dip.state.v-5.05)
   await go(7.73)
   await support(3)
   await capture('downdraft-outcome-lands-on-real-rock',true)
   return
  }

  await ridge()
  if(route==='red'){
   await go(5.12)
   for(let i=0;i<8&&(await read()).precipice.clockHits===0;i++){
    const v=await read(),h=v.precipice.hourTip
    const x=5.04+(h.x-5.04)*.2
    await go(x)
    await jump()
    await ticks(.87)
   }
   const hit=await capture('red-hour-hand-hits-and-sends-player-back',true)
   assert(hit.precipice.clockHits>0)
  }else{
   await hold('d',()=>wait(()=>window.readAcceptanceState().precipice.falseSummits>0))
   const falseTop=await capture('unmarked-summit-breaks-into-slide',true)
   assert(falseTop.precipice.slide>0&&!falseTop.precipice.marker)
   await wait(()=>window.readAcceptanceState().precipice.slide===0)
   const bottom=await capture('false-summit-slides-back-to-clock',true)
   assert(bottom.state.x<3)
  }
  await boardMinute()
  const boarded=await capture('boarded-physical-minute-hand',true)
  await wait(()=>{const v=window.readAcceptanceState();return v.precipice.ride&&v.precipice.bell>=0})
  await wait(b=>{const v=window.readAcceptanceState();return v.precipice.ride&&v.precipice.bell!==b&&v.precipice.bell>=0},boarded.precipice.bell)
  const turned=await capture('ride-moves-and-calls-la-hora-in-spanish',true)
  assert(turned.speech.some(e=>e.text.startsWith('La hora'))&&Math.abs(turned.state.x-boarded.state.x)>.11)
  await wait(()=>{const v=window.readAcceptanceState();return v.precipice.ride&&v.state.x>6.82&&v.state.y<2.19&&v.state.y>.66})
  await jump()
  await go(7.57)
  await wait(()=>window.readAcceptanceState().precipice.marker)
  const marked=await capture('actual-clock-jump-gets-verdadera-cumbre',true)
  assert(marked.precipice.dismounts>0&&marked.state.coins>=6)
  await hold('d',()=>room(2))
  await hold('d',()=>ticks(.51))
  const active=await capture('forward-movement-charges-sin-parar',true)
  await ticks(.32)
  const idle=await capture('stopping-drains-sin-parar-while-sun-moves',true)
  assert(idle.precipice.combo<active.precipice.combo&&idle.precipice.sun<active.precipice.sun)
  await wait(()=>window.readAcceptanceState().precipice.shadowHits>0)
  const delay=await capture('darkness-catches-and-resets-late-run',true)
  assert(delay.state.msg.startsWith('Te alcanzó'))
  await hold('d',async()=>{
   await wait(()=>window.readAcceptanceState().state.x>=4.14)
   if(route==='summit')await touchJump()
   else await jump()
   await wait(()=>window.readAcceptanceState().precipice?.settled>0)
  })
  const freeze=await capture('sun-stops-at-horizon-with-eternidad',true)
  assert(freeze.precipice.noWaitReward&&freeze.speech.some(e=>e.text==='¡Eternidad!'))
  await ticks(.29)
  const steady=await capture('horizon-stays-frozen-before-award',true)
  assert.equal(steady.precipice.sun,freeze.precipice.sun)
  assert.equal(steady.precipice.dark,freeze.precipice.dark)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const reward=await capture('eternidad-and-sin-parar-awards-after-finish',true)
  assert(reward.game.coins>=10&&reward.game.hints>=1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
