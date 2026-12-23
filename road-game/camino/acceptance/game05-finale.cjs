const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(5,{mobile:true})
 const output=path.join(__dirname,'evidence','05.05-10-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:24000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function moveTo(x){
  const current=(await read()).state
  if(Math.abs(current.x-x)<.08)return
  const forward=current.x<x
  const flip=current.track===-1&&current.x<10||!current.track
  const direction=forward!==flip?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,forward})=>{
    const at=window.readAcceptanceState().state.x
    return forward?at>=x:at<=x
   },{x,forward})
  }finally{await keys.up(direction)}
 }
 async function note(x){
  await moveTo(x)
  await wait(()=>window.readAcceptanceState().state.y===0)
  await page.locator('#jumpKey').tap()
  await wait(()=>window.readAcceptanceState().state.y>.05)
  await wait(()=>window.readAcceptanceState().state.y===0)
 }
 async function winRound(){
  const { side,hp }=(await read()).state
  await moveTo(30.5-side*1.45)
  await wait(()=>window.readAcceptanceState().state.round>1.73)
  await keys.press('s')
  await wait(hp=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.hp<hp
  },hp)
 }

 try{
  await moveTo(3.62)
  await wait(()=>{
   const s=window.readAcceptanceState().state
   return Math.sin(s.t*4)>.5&&Math.abs(4+.7*Math.sin(s.t*3)-s.x)<.7
  })
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.arm)
  await moveTo(7.72)
  await keys.press('Space')
  await keys.down('a')
  await wait(()=>window.readAcceptanceState().state.track===2)
  await keys.up('a')
  await moveTo(11)
  await keys.press('s')
  await moveTo(14)
  await keys.press('s')
  await moveTo(17)
  await keys.press('s')
  await moveTo(20)
  await wait(()=>window.readAcceptanceState().state.demo<=0)
  const demo=await capture('violin-demonstrates-three-pitches',true)
  const cue=demo.tones.map(x=>x.value/1.4).filter(v=>[262,330,392].some(p=>Math.abs(p-v)<.01)).map(Math.round).slice(-3)
  assert.deepEqual(cue,[262,392,330])
  await note(24)
  const wrong=await capture('wrong-note-builds-no-bridge',true)
  assert.equal(wrong.state.notes,0)
  await moveTo(20)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.demo>0)
  await wait(()=>window.readAcceptanceState().state.demo<=0)
  const repeated=await capture('violin-replays-after-wrong-note')
  const repeatedNotes=repeated.tones.slice(wrong.tones.length)
   .map(x=>x.value/1.4)
   .filter(v=>[262,330,392].some(p=>Math.abs(p-v)<.01))
   .map(Math.round)
  assert.deepEqual(repeatedNotes.slice(-3),[262,392,330])
  await note(22)
  const first=await capture('first-correct-note')
  await page.waitForTimeout(3500)
  const waiting=await capture('note-puzzle-does-not-drain-clock')
  assert.equal(waiting.state.notes,1)
  assert.equal(waiting.state.left,first.state.left)
  await note(26)
  await note(24)
  const complete=await capture('three-notes-build-the-bridge',true)
  assert.equal(complete.state.notes,3)
  await moveTo(29.05)
  const start=await capture('gatekeeper-first-call-and-foot-tell',true)
  assert.equal(start.state.hp,3)
  await winRound()
  const feint=await capture('gatekeeper-feint-round',true)
  assert.equal(feint.state.hp,2)
  const attackSide=feint.state.side
  await moveTo(30.5+attackSide*1.1)
  await wait(()=>window.readAcceptanceState().state.round>1.73)
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.shield>0)
  const loss=await capture('wrong-side-costs-time',true)
  assert.equal(loss.state.hp,2)
  assert(loss.state.left<feint.state.left-3)
  await winRound()
  await capture('watched-feet-and-countered',true)
  await winRound()
  const win=await capture('gatekeeper-defeated',true)
  assert(!win.inChallenge)
  const spokenDirections=win.speech.filter(cue=>/^¡(Izquierda|Derecha)!$/.test(cue.text))
  assert(spokenDirections.some(cue=>cue.text==='¡Izquierda!'))
  assert(spokenDirections.some(cue=>cue.text==='¡Derecha!'))
  assert(spokenDirections.length>=4)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
