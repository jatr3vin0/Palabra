const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'fast'
assert(['fast','slow'].includes(route))
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(11,{mobile:true})
 const output=path.join(__dirname,'evidence','11.08-10-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:17000})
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
 async function act(){
  const t=(await read()).state.t
  await keys.press('s')
  await wait(t=>window.readAcceptanceState().state.t>=t+.085,t)
 }
 async function hold(fn){
  await keys.down('s')
  try{await fn()}finally{await keys.up('s')}
 }
 try{
  await act()
  await go(6.06,0)
  await act()
  await go(9.15,0)
  await go(3.5,1)
  await hold(()=>wait(()=>window.readAcceptanceState().state.score.startsWith('Mucho')))
  await go(9.13,1)
  if(route==='fast'){
   await act()
   await wait(()=>window.readAcceptanceState().state.msg==='Rápido')
  }else{
   await go(2.62,2)
   await act()
   await wait(()=>window.readAcceptanceState().state.msg==='Lento')
  }
  const gear=await capture('gear-choice-'+route,true)
  await wait(()=>window.readAcceptanceState().state.score==='¡Ahora!')
  await wait(()=>window.readAcceptanceState().state.score==='Diente 1')
  const first=await capture('gear-tooth-cycle-start',true)
  await wait(()=>window.readAcceptanceState().state.score==='Diente 2')
  const second=await capture('gear-next-tooth-beat')
  const duration=second.state.t-first.state.t
  assert(route==='fast'?duration<.43:duration>.52)
  async function passWrench(x){
   await go(3.03,2)
   await wait(()=>4-window.readAcceptanceState().state.a*3%5>3.65)
   await go(x,2)
  }
  if(route==='slow'){
   await passWrench(5.82)
   await wait(()=>window.readAcceptanceState().state.msg.startsWith('¡Chatarra!'))
   const junk=await capture('wrong-falling-junk-costs-heart',true)
   assert.equal(junk.game.lives,gear.game.lives-1)
   await passWrench(5.3)
  }
  if(route==='fast'){
   await go(3.36,2)
   await capture('wrench-shadow-marks-landing',true)
   await go(3.99,2)
   await wait(()=>window.readAcceptanceState().state.msg==='Palanca reparada')
   await capture('caught-wrench-repairs-lever',true)
   await go(4.28,2)
   await wait(()=>window.readAcceptanceState().state.score==='¡Ahora!')
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().state.msg==='Atajo rápido')}
   finally{await keys.up('d')}
   const shortcut=await capture('fast-gear-skips-junk-lane',true)
   assert(shortcut.state.x>=7.52)
  }else{
   await go(5.3,2)
   await wait(()=>{
    const s=window.readAcceptanceState().state
    return 4-s.a*3%5<.82&&4-s.a*3%5>.6
   })
   await keys.press('Space')
   await go(6.38,2)
   await capture('slow-route-jumps-over-debris-lane',true)
  }
  await go(7.97,2)
  const crank=await capture('crank-ready-for-timing-comparison')
  await hold(async()=>{
   await wait(()=>window.readAcceptanceState().state.score==='Vueltas 1/3')
   const firstTurn=await capture('first-crank-turn-before-release',true)
   const elapsed=firstTurn.state.t-crank.state.t
   assert(route==='fast'?elapsed<.75:elapsed>.9)
  })
  await wait(()=>window.readAcceptanceState().state.msg==='Mantén sin soltar')
  const slam=await capture('releasing-crank-slams-local-gate',true)
  assert(slam.measure===0&&slam.state.room===2)
  await hold(async()=>{
   await wait(()=>window.readAcceptanceState().state.score==='Vueltas 2/3')
   await capture('continuous-crank-while-teeth-close',true)
   await wait(()=>window.readAcceptanceState().state.msg==='Salida abierta · +4')
   await capture('three-turns-raise-the-gate',true)
   await wait(()=>!window.readAcceptanceState().inChallenge)
  })
  const done=await capture('crank-opens-exit',true)
  const voices=done.speech.slice(slam.speech.length).map(cue=>cue.text)
  for(const word of ['uno','dos','tres'])assert(voices.includes(word))
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
