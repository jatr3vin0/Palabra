const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'trial'
assert(['trial','appeal'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(25,{mobile:true})
 const output=path.join(__dirname,'evidence','25-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:24000})
 const jump=()=>keys.press('Space')
 const act=()=>keys.press('s')
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const art=value=>wait(value=>window.readAcceptanceState().state.art===value,value)
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},t+dt)
 }
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.055)return
  const axis=start.x<x?'d':'a'
  await keys.down(axis)
  try{
   await wait(({x,axis,room})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||s.room!==room||(axis==='d'?s.x>=x:s.x<=x)
   },{x,axis,room:start.room})
  }finally{await keys.up(axis)}
 }
 async function arrive(x,margin=.13){
  for(let i=0;i<6;i++){
   await go(x)
   if(Math.abs((await read()).state.x-x)<margin)return
  }
  assert.fail('Could not reach the intended position after ordinary recovery')
 }
 async function summon(){
  for(let i=0;i<6;i++){
   const friend=(await read()).court.friend
   const marker=friend<2.6?2.22:friend<5.8?4.15:7.24
   await wait(()=>{const v=window.readAcceptanceState(),p=v.state.a%3.4;return p>=2.81&&p<3.04})
   await arrive(marker)
   await act()
   await ticks(.075)
   if((await read()).court.called)return
  }
  assert.fail('Could not call the witness from the marked bench')
 }
 async function accompany(untilX){
  for(let attempt=0;attempt<220;attempt++){
   const v=await read(),s=v.state,c=v.court
   if(s.room===1||c.friend>=untilX)return
   if(!c.called){await summon();continue}
   if(c.wave>s.x+.56&&c.wave<s.x+1.55&&s.y===0)await jump()
   const walking=s.x<c.friend+.74||s.x>8.48&&c.friend>7.45
   if(walking)await keys.down('d')
   try{await ticks(.087)}finally{if(walking)await keys.up('d')}
  }
  assert.fail('Witness did not reach the requested bench')
 }
 async function jumpOn(side){
  const x=side?8:2
  for(let attempt=0;attempt<6;attempt++){
   await arrive(x)
   await wait(side=>{const v=window.readAcceptanceState();return v.state.y===0||v.court.rider===side},side)
   const landed=await read()
   if(landed.court.rider===side)return
   if(Math.abs(landed.state.x-x)>.18)continue
   await jump()
   await wait(({side,time})=>{const v=window.readAcceptanceState();return v.court.rider===side||v.state.t>time},{side,time:landed.state.t+.92})
   if((await read()).court.rider===side)return
  }
  assert.fail('Could not board the chosen pan by jumping')
 }
 async function book(side,result,name){
  await arrive(3.08)
  await act()
  await art('book')
  if(side===0){await arrive(5.78);await arrive(5.54)}
  else await arrive(4.46)
  await act()
  await wait(()=>window.readAcceptanceState().court.evidence>.15)
  const flight=await capture(name+'-bundle-in-flight',true)
  assert.equal(flight.state.art,'')
  await wait(()=>window.readAcceptanceState().court.evidence===0)
  const outcome=await capture(name+'-result',true)
  assert.equal(outcome.court.verdict,result)
  return outcome
 }
 try{
  if(route==='appeal'){
   const before=await capture('verdict-time-before-appeal',true)
   await act()
   await msg('Apelación')
   const after=await capture('appeal-adds-time-and-spawns-an-actual-guard',true)
   assert(after.court.timer-before.court.timer>11.6&&after.court.guardCount===1)
   await arrive(4.7)
   await wait(()=>{const v=window.readAcceptanceState();return v.court.wave-v.state.x>.8&&v.court.wave-v.state.x<1.16})
   await jump()
   await msg('Guardia de apelación')
   const struck=await capture('new-guard-has-a-real-contact-penalty',true)
   assert(struck.state.inv>1&&struck.state.x<1.2)
   await arrive(2.21)
   await summon()
   await capture('can-still-call-witness-after-guard-contact')
   assert.deepEqual(errors,[])
   return
  }
  const noAppeal=await capture('no-appeal-means-no-extra-guard')
  assert.equal(noAppeal.court.guardCount,0)
  await arrive(4.85)
  await msg('Onda del mazo')
  const ground=await capture('grounded-shockwave-hit-and-recovers-left',true)
  assert(ground.state.inv>1&&ground.state.x<1.25&&ground.speech.some(cue=>cue.text==='¡Orden!'))
  assert(ground.tones.some(t=>Math.abs(t.value-168)<.01))
  await arrive(4.85)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.wave-v.state.x>.78&&v.court.wave-v.state.x<1.15})
  await jump()
  await wait(()=>{const v=window.readAcceptanceState();return Math.abs(v.court.wave-v.state.x)<.24})
  const over=await capture('correct-jump-clears-moving-floor-wave',true)
  assert(over.state.y>.45&&over.state.inv<0)
  await arrive(5.98)
  await wait(()=>window.readAcceptanceState().state.y===0)
  const life=(await read()).game.lives
  await act()
  await msg('¡Testigo falso!')
  const falseWay=await capture('decoy-trap-costs-life-and-returns-player',true)
  assert.equal(falseWay.game.lives,life-1)
  assert(falseWay.speech.some(cue=>cue.text==='¡Por aquí!'))
  await summon()
  const truth=await capture('honest-witness-says-la-verdad-and-follows',true)
  assert(truth.speech.some(cue=>cue.text.includes('La verdad')))
  await accompany(4.05)
  const reached=await capture('honest-witness-reaches-second-safe-bench',true)
  assert(reached.court.bench>=3.62)
  await wait(()=>{
   const v=window.readAcceptanceState()
   return v.court.called&&v.court.escortPause<=0&&v.court.wave>v.court.friend+2.05
  })
  const paused=await capture('witness-stops-while-wave-is-active',true)
  await ticks(.09)
  const still=await capture('stationary-witness-before-the-wave-reaches-him')
  assert(still.court.called&&Math.abs(still.court.friend-paused.court.friend)<.035)
  await go(7.82)
  await msg('El testigo retrocedió')
  const retreat=await capture('unescorted-witness-retreats-to-last-bench',true)
  assert(retreat.court.retreated>0&&retreat.court.friend===retreat.court.bench)
  await accompany(7.7)
  await go(8.61)
  await room(1)
  await capture('honest-escort-opens-the-door',true)

  await jumpOn(0)
  await ticks(.28)
  const left=await capture('standing-on-left-pan-lowers-left',true)
  assert(left.court.balance<-.05)
  await jump()
  await go(8)
  if((await read()).court.rider!==1){
   await wait(()=>window.readAcceptanceState().state.y===0)
   await jumpOn(1)
  }
  await ticks(.24)
  const right=await capture('standing-on-right-pan-raises-left',true)
  assert(right.court.balance>.05)
  await arrive(2)
  await act()
  const noHigh=await capture('no-height-bonus-without-heavy-counterweight')
  assert(!noHigh.court.doorPaid)
  await arrive(4.47)
  await act()
  await art('stone')
  await arrive(8)
  await act()
  await art('')
  await arrive(5.1)
  await ticks(.26)
  const light=await capture('light-weight-changes-pan-height',true)
  assert(light.court.placed[1]===1&&light.court.balance>.12)
  await arrive(8)
  await act()
  await art('stone')
  await arrive(5.02)
  await act()
  await art('')

  const correct=await book(0,1,'inocente-correct')
  assert(correct.state.msg.includes('aceptada'))
  const wrong=await book(0,0,'wrong-pan-reverses-progress')
  assert(wrong.state.msg.includes('rechazada'))
  await book(0,1,'recover-inocente')
  const guilty=await book(1,2,'culpable-correct')
  assert(guilty.state.msg.includes('aceptada'))
  assert(guilty.speech.some(cue=>cue.text.includes('culpable')))
  await arrive(2)
  await act()
  await msg('Primero a la derecha')
  const wrongOrder=await capture('segundo-does-not-open-before-primero',true)
  assert.equal(wrongOrder.court.rescued,0)
  await arrive(8)
  await act()
  await wait(()=>window.readAcceptanceState().court.rescued===1)
  await wait(()=>window.readAcceptanceState().court.sinking>.82)
  const sinking=await capture('first-rescue-lowers-unweighted-second-cage',true)
  assert(sinking.court.placed[1]===0)
  await msg('¡Pinchos!')
  const spikes=await capture('unguarded-cage-hits-spikes-and-resets-rescue',true)
  assert.equal(spikes.court.rescued,0)
  await arrive(5.54)
  await act()
  await art('rock')
  await arrive(8)
  await act()
  await art('')
  await arrive(5.02)
  await ticks(.22)
  const heavy=await capture('heavy-counterweight-raises-pan-more-than-light',true)
  assert(heavy.court.placed[1]===2&&heavy.court.balance>light.court.balance+.09)
  await jumpOn(0)
  await act()
  await wait(()=>window.readAcceptanceState().court.doorPaid)
  await capture('raised-pan-can-reach-high-doorway',true)
  await arrive(8)
  await act()
  await wait(()=>window.readAcceptanceState().court.rescued===1)
  await arrive(2)
  await act()
  await room(2)
  await capture('counterweight-and-order-enable-both-rescues',true)

  await wait(()=>window.readAcceptanceState().court.safe===8)
  await keys.down('d')
  try{await msg('Fuego · Cambió')}
  finally{await keys.up('d')}
  const burned=await capture('unsafe-previous-alcove-has-real-fire-contact',true)
  assert(burned.court.safe===8&&burned.state.inv>1)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.safe===2&&!v.court.ready&&v.state.inv<0})
  await arrive(2)
  const sheltered=await capture('alternating-warm-and-safe-alcoves',true)
  assert(sheltered.court.safe===2&&sheltered.state.inv<0)
  await jump()
  await msg('Tarde')
  await capture('late-pendulum-boarding-throws-player-back',true)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.ready&&v.state.inv<0})
  await arrive(1.85)
  await wait(()=>window.readAcceptanceState().court.ready)
  await jump()
  await wait(()=>window.readAcceptanceState().court.transfer)
  await capture('boarded-at-ahora-low-point',true)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.transfer&&v.state.x>5.3})
  await capture('bench-physically-carries-player-over-the-pit',true)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.transfer&&v.state.x>7.54})
  await jump()
  await go(7.96)
  await wait(()=>window.readAcceptanceState().court.dismounted)
  await msg('Fuego · Cambió')
  const opposite=await capture('other-alcove-also-becomes-unsafe-after-crossing',true)
  assert(opposite.court.safe===2&&opposite.state.x<7.4&&opposite.state.inv>1)
  await jump()
  await go(8.75)
  await room(3)
  await capture('jump-off-bench-at-far-landing',true)

  await msg('Suelo · Salta')
  const failed=await capture('wrong-final-floor-response-hits-and-stays-on-pattern',true)
  assert(failed.court.pattern===0&&failed.court.fault)
  await wait(()=>{const v=window.readAcceptanceState();return v.court.pattern===0&&!v.court.fault&&v.state.a<.31})
  await wait(()=>{const v=window.readAcceptanceState();return 10-(v.state.a-.53)*4.38-v.state.x<1.18})
  await jump()
  await wait(()=>window.readAcceptanceState().court.pattern===1)
  const floor=await capture('correct-final-suelo-response',true)
  assert(floor.court.passes===1)
  await arrive(7.81)
  await wait(()=>window.readAcceptanceState().court.pattern===2)
  const books=await capture('libros-fall-in-the-center-player-escapes-to-the-side',true)
  assert(books.court.passes===2)
  for(let i=0;i<24;i++){
   const v=await read()
   if(v.court.pattern===3)break
   if(v.state.x>5.25){
    await keys.down('a')
    try{await ticks(.16)}finally{await keys.up('a')}
   }else await ticks(.16)
  }
  await wait(()=>window.readAcceptanceState().court.pattern===3)
  const balanced=await capture('balanza-survived-final-tip-is-required',true)
  assert(balanced.inChallenge&&balanced.court.passes===3)
  await arrive(6.65)
  await act()
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const finish=await capture('deliberate-final-tip-wins-the-verdict',true)
  assert(finish.game.shield>=1)
  assert(['Suelo','Libros','Balanza'].every(word=>finish.speech.some(cue=>cue.text.includes(word))))
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
