const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'wind-last'
const touch=process.argv.includes('--touch')
assert(['wind-last','ice-last'].includes(route))
async function run(){
 const armor=route==='ice-last'?{crossStoryComplete:true,help:{shield:1}}:undefined
 const {browser,page,read,errors,build}=await openChallenge(20,{mobile:true,armor})
 const output=path.join(__dirname,'evidence','20.01-04-10-'+route+'-'+build.slice(0,8)+(touch?'-touch':''))
 const observations={}
 const action=page.locator('[data-key=ArrowDown]')
 let keys=page.keyboard
 if(touch){
  const canvas=await page.locator('canvas').first().boundingBox()
  const button=await action.boundingBox()
  const coordinates={
   a:{x:canvas.x+canvas.width/6,y:canvas.y+canvas.height*.66},
   d:{x:canvas.x+5*canvas.width/6,y:canvas.y+canvas.height*.66},
   s:{x:button.x+button.width/2,y:button.y+button.height/2}
  }
  const cdp=await page.context().newCDPSession(page)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  keys={
   async down(key){
    const point={...coordinates[key],id:1}
    await send('touchStart',[point])
    if(key!=='s')await send('touchMove',[{...point,x:point.x+(key==='a'?-16:16)}])
   },
   up:()=>send('touchEnd',[]),
   press:key=>(key==='Space'?page.locator('[data-key=Space]'):action).tap()
  }
 }
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:19000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,armor,touch,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const t=(await read()).state.t
  await wait(t=>{const v=window.readAcceptanceState();return !v.inChallenge||v.state.t>=t},t+amount)
 }
 async function go(x,room=0){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.055)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function act(){
  await keys.press('s')
  await ticks(.06)
 }
 async function checkRate(label){
  const start=await capture(label+'-clock-start')
  await ticks(.18)
  const end=await capture(label+'-clock-end')
  return (end.seals.time-start.seals.time)/(end.state.t-start.state.t)
 }
 async function farmHeart(){
  for(let i=0;i<5;i++){
   const current=await read()
   if(!current.seals.minion)break
   if(current.seals.time>=4.04)await wait(()=>window.readAcceptanceState().seals.time<1.2)
   await wait(()=>{
    const v=window.readAcceptanceState()
    return v.state.y===0&&v.seals.time<3.16&&Math.abs(v.state.x-(5+3*Math.cos((v.state.t+.72)*3)))<1.95
   })
   const view=await read()
   const target=5+3*Math.cos((view.state.t+.72)*3)
   await keys.press('Space')
   await go(target)
   await ticks(.53)
  }
  const got=await capture('minion-stomp-earns-heart-and-reward',true)
  assert(!got.seals.minion&&got.state.msg.includes('Corazón'))
  return got
 }
 try{
  let earlyRate
  const hissCount=view=>view.buffers.filter(buffer=>Math.abs(buffer.duration-.31)<.002).length
  const order=route==='wind-last'?[0,1,2]:[2,0,1]
  const targets=[2,5,8],words=['fuego','hielo','viento']
  for(const [turn,index] of order.entries()){
   const target=targets[index],word=words[index]
   await go(target)
   await act()
   await wait(index=>window.readAcceptanceState().seals.active===index,index)
   const phase=await capture('elige-seal-'+word,true)
   assert(phase.speech.some(cue=>cue.text.toLowerCase().includes(word)))
   if(turn===0){
    earlyRate=await checkRate('first-attack-combo')
   }
   if(turn===2){
    const furious=await capture('furia-starts-at-one-remaining-seal',true)
    assert(furious.measure===2)
    assert(furious.speech.some(cue=>cue.text.includes('¡Furia!')&&cue.text.includes(word)))
    const rageRate=await checkRate('furia-attack-combo')
    assert(rageRate>earlyRate*1.24)
   }
   if(index===0&&route==='wind-last'){
    await go(3.04)
    await wait(()=>window.readAcceptanceState().state.msg.startsWith('Fuego ·'))
    const fire=await capture('open-fuego-lane-causes-real-harm',true)
    assert(fire.seals.health<3)
    await wait(()=>window.readAcceptanceState().seals.blocked)
    await capture('ayuda-minion-intercepts-dart',true)
    const gained=await farmHeart()
    assert(gained.seals.health>=fire.seals.health)
   }
   if(index===1){
    await wait(()=>{const v=window.readAcceptanceState();return v.seals.time>=2&&v.seals.time<2.25})
    await keys.down('a')
    try{await ticks(.19)}finally{await keys.up('a')}
    const before=await capture('hielo-slick-at-movement-release')
    await ticks(.22)
    const slide=await capture('hielo-keeps-sliding-after-release',true)
    assert(slide.state.x<before.state.x-.08)
   }
   if(index===2&&route==='ice-last'){
    await go(7.06)
    await keys.down('s')
    try{await wait(()=>window.readAcceptanceState().state.msg.startsWith('Escudo ·'))}
    finally{await keys.up('s')}
    const saved=await capture('dart-consumes-equipped-shield-charge',true)
    assert.equal(saved.game.shield,0)
    assert.equal(saved.seals.health,3)
   }
   if(index===2&&route==='wind-last'){
    await wait(()=>{
     const v=window.readAcceptanceState()
     return v.seals.time%2<.22&&Math.abs(Math.sin(v.state.t*3+.35))>.85
    })
    const wind=await capture('viento-shifts-unbraced-position')
    await ticks(.19)
    const moved=await capture('wind-gust-scenes-and-dart-glint',true)
    assert(Math.abs(moved.state.x-wind.state.x)>.08)
    let struck=Object.values(observations).find(view=>view.seals.active===2&&view.state.inv>1&&view.state.msg.startsWith('¡Dardo! ·'))
    if(!struck){
     await go(8.9)
     await wait(()=>{const v=window.readAcceptanceState();return v.state.inv>1&&v.state.msg.startsWith('¡Dardo! ·')})
     struck=await capture('unprotected-pilgrim-hit-by-live-dart',true)
    }
    assert(struck.state.inv>1&&struck.seals.active===2)
   }
   await go(target)
   await wait(()=>window.readAcceptanceState().state.tip.startsWith('¡Ahora'))
   await go(target)
   const kneel=await capture('kneeling-counter-window-'+word,true)
   assert(hissCount(kneel)>=hissCount(phase)+(turn===2?2:1))
   await act()
   await wait(n=>window.readAcceptanceState().measure===n,turn+1)
   await capture('seal-broken-once-'+word,true)
  }
  const descent=await capture('victoria-slide-opens-after-third-seal',true)
  assert.equal(descent.state.room,1)
  await go(2.25,1)
  await wait(()=>window.readAcceptanceState().seals.slide===1)
  const reward=await capture('left-coin-line-rewards-steering',true)
  assert.equal(reward.state.coins,descent.state.coins+2)
  await wait(()=>window.readAcceptanceState().seals.slide===2)
  const missed=await capture('missed-right-line-does-not-reset-fight',true)
  assert.equal(missed.state.coins,reward.state.coins)
  await go(2.25,1)
  await wait(()=>window.readAcceptanceState().seals.slide>=3)
  await go(7.66,1)
  await wait(()=>window.readAcceptanceState().seals.slide>=4)
  await go(2.2,1)
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('victory-descent-finishes',true)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
