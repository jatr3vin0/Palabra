const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(11,{mobile:true})
 const output=path.join(__dirname,'evidence','11.01-07-axle-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function go(x,room){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.05)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function waitAfter(dt){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+dt)
 }
 const button=page.locator('[data-key=ArrowDown]')
 const point=await button.boundingBox()
 const cdp=await page.context().newCDPSession(page)
 const hold=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
  x:point.x+point.width/2,y:point.y+point.height/2,id:1
 }]})
 const release=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 async function action(){
  await button.tap()
  await waitAfter(.07)
 }
 try{
  await go(2.16,0)
  const dirty=await capture('release-steering-on-sucio',true)
  await waitAfter(.4)
  const slide=await capture('grease-continues-motion-after-release',true)
  assert(slide.state.x>dirty.state.x+.09)

  await go(1.04,0)
  await action()
  const washed=await capture('wash-axle-limpio',true)
  assert.equal(washed.state.coins,2)
  await go(2.16,0)
  const clean=await capture('release-steering-on-limpio',true)
  await waitAfter(.4)
  const stopped=await capture('clean-floor-does-not-drift',true)
  assert(Math.abs(stopped.state.x-clean.state.x)<.05)
  for(let lap=1;lap<=2;lap++){
   for(const [beat,hud] of ['Diente 1','Diente 2','Diente 3','¡Ahora!'].entries()){
    await wait(hud=>window.readAcceptanceState().state.score===hud,hud)
    await capture('cycle-'+lap+'-beat-'+(beat+1),beat>=2)
   }
  }
  const creaks=view=>view.tones.filter(tone=>Math.abs(tone.value-168)<1).length
  assert(creaks(observations['cycle-2-beat-3'])>creaks(observations['cycle-2-beat-2']))
  await wait(()=>window.readAcceptanceState().state.score==='Diente 1')
  await go(2.15,0)
  await keys.press('Space')
  await go(4,0)
  await wait(()=>window.readAcceptanceState().state.x<2.4)
  await capture('teeth-hit-without-statue-shelter',true)

  await go(3.35,0)
  await wait(()=>window.readAcceptanceState().state.score==='¡Ahora!')
  await go(4.12,0)
  await wait(()=>window.readAcceptanceState().state.score==='Diente 1')
  const sheltered=await capture('statue-at-detras-shelters-on-active-beat',true)
  assert(sheltered.state.x>3.9)
  await go(6.06,0)
  await wait(()=>window.readAcceptanceState().state.score!=='¡Ahora!')
  await action()
  await wait(()=>window.readAcceptanceState().state.score==='Pausa 3')
  const before=await capture('chain-stops-teeth-with-three-seconds',true)
  await wait(()=>window.readAcceptanceState().state.score==='Pausa 1')
  await capture('chain-countdown-one',true)
  await wait(()=>!window.readAcceptanceState().state.score.startsWith('Pausa'))
  const expired=await capture('teeth-resume-after-countdown',true)
  for(const word of ['tres','dos','uno']){
   assert(expired.speech.some(cue=>cue.at>=before.speech.at(-1).at-5&&cue.text===word))
  }
  await action()
  await go(9.15,0)
  await capture('crosses-while-chain-is-held-open')
  assert.equal((await read()).state.room,1)

  await go(3.5,1)
  await hold()
  try{
   await wait(()=>window.readAcceptanceState().state.score.startsWith('Mucho'))
   await capture('valve-mucho-before-burst',true)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Vapor!'))
   const burst=await capture('overturning-bursts-pipe-and-resets',true)
   assert(burst.state.x<1.4)
  }finally{await release()}
  await go(3.5,1)
  await hold()
  try{await wait(()=>window.readAcceptanceState().state.score.startsWith('Mucho'))}
  finally{await release()}
  await go(4.61,1)
  const lifted=await capture('stop-at-mucho-lifts-platform',true)
  assert(lifted.state.y>.75)
  await go(6.02,1)
  await wait(()=>window.readAcceptanceState().state.y===0&&window.readAcceptanceState().state.pace<1)
  await keys.press('Space')
  await waitAfter(.1)
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const mud=await capture('pesado-mud-reduces-jump-and-speed',true)
  await go(8.18,1)
  await wait(()=>window.readAcceptanceState().state.y===0&&window.readAcceptanceState().state.pace===1)
  const heavySide=await capture('crate-and-pilgrim-tilt-derecha',true)
  await waitAfter(.4)
  const drift=await capture('loaded-deck-affects-footing',true)
  assert(drift.state.x<heavySide.state.x-.24)
  await keys.press('Space')
  await waitAfter(.1)
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const light=await capture('ligero-trough-restores-jump',true)
  assert(light.state.y>mud.state.y+.65)
  await go(2.61,1)
  await capture('relative-weight-shifts-tilt-izquierda',true)
  await go(9.15,1)
  const next=await capture('valve-room-exits-to-gears')
  assert.equal(next.state.room,2)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
