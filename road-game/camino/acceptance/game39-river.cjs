const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]
async function run(){
 const {browser,page,read,errors,build}=await openChallenge(39,{mobile:true})
 const base=path.join(__dirname,'evidence','39-'+route+'-'+build.slice(0,8))
 const observations={}
 const key=page.keyboard
 const wait=(fn,arg,timeout=15000)=>page.waitForFunction(fn,arg,{timeout})
 const action=()=>key.press('s')
 const jump=()=>key.press('Space')
 const room=i=>wait(i=>window.readAcceptanceState().state.room===i,i)
 async function save(name,picture=false){
  const v=observations[name]=await read()
  writeFileSync(base+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(picture)await page.screenshot({path:base+'-'+name+'.png'})
  return v
 }
 async function hold(k,f){
  await key.down(k)
  try{return await f()}finally{await key.up(k)}
 }
 async function ticks(dt){
  const target=(await read()).state.t+dt
  await wait(t=>window.readAcceptanceState().state.t>=t,target)
 }
 async function to(x,damp=true){
  const {state:s}=await read()
  const d=Math.sign(x-s.x)
  if(Math.abs(x-s.x)<.11)return
  await hold(d>0?'d':'a',()=>wait(({x,d,room,damp})=>{
   const v=window.readAcceptanceState(),s=v.state,r=v.riverLock
   if(!v.inChallenge||s.room!==room)return true
   const next=s.x+(damp?s.vx/(r.key===2?5.3:9.5):0)
   return (next-x)*d>=0
  },{x,d,room:s.room,damp}))
  if(damp)await ticks(.13)
 }
 async function take(i,x){
  await to(x)
  await wait(x=>Math.abs(window.readAcceptanceState().state.x-x)<.42,x)
  await action()
  await wait(i=>window.readAcceptanceState().riverLock.key===i,i)
 }
 async function deep(){
  await to(5.65)
  await wait(()=>Math.abs(window.readAcceptanceState().state.x-5.73)<.30)
  await action()
  await wait(()=>window.readAcceptanceState().riverLock.deep)
 }
 async function gate(i){
  await hold('d',()=>wait(i=>window.readAcceptanceState().riverLock.gate>=i,i))
  if(i<3)await wait(()=>window.readAcceptanceState().riverLock.backwash===0)
 }
 async function gates(){
  await take(2,3.03)
  await deep()
  await gate(1)
  const square=await save('square-lock-opens-and-returns-by-canal',true)
  assert(square.riverLock.used.join()=== '2')
  await take(0,1.31)
  await deep()
  await gate(2)
  const round=await save('round-lock-opens-and-returns',true)
  assert(round.riverLock.used.join()=== '2,0')
  await take(1,2.19)
  await deep()
  await gate(3)
  await room(1)
  const arrow=await save('arrow-lock-opens-ferry-route',true)
  assert(arrow.riverLock.used.join()=== '2,0,1')
 }
 async function touchPull(){
  const b=await page.locator('[data-key=ArrowDown]').boundingBox()
  assert(b)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]})
  try{await wait(()=>window.readAcceptanceState().riverLock.atDock)}
  finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 }
 async function ferry(passenger=false){
  if(passenger){
   await to(2.02)
   await wait(()=>Math.abs(window.readAcceptanceState().state.vx)<.10)
   const empty=await hold('d',async()=>{
    await ticks(.20)
    return save('empty-ferry-turn-response')
   })
   assert(empty.state.vx>2.9)
   await to(3.16)
   await action()
   await wait(()=>window.readAcceptanceState().riverLock.friend)
   const rescued=await save('swimmer-boards',true)
   assert(rescued.riverLock.rescued&&rescued.riverLock.friendLoad>.18)
   await to(1.93)
   await wait(()=>Math.abs(window.readAcceptanceState().state.vx)<.10)
   const loaded=await hold('d',async()=>{
    await ticks(.20)
    return save('loaded-ferry-turn-response')
   })
   assert(loaded.state.vx<empty.state.vx*.78)
  }
  await hold('d',()=>wait(()=>window.readAcceptanceState().state.x>3.91))
  await hold('s',()=>wait(()=>window.readAcceptanceState().state.x>5.62))
  const pulled=await save('rope-pull-advances',true)
  await wait(x=>window.readAcceptanceState().state.x<x-.51,pulled.state.x)
  const slipped=await save('letting-go-slides-back',true)
  assert(slipped.riverLock.slides>.45&&slipped.riverLock.grip<=pulled.riverLock.grip+.025)
  await touchPull()
  const dock=await save('touched-rope-reaches-dock',true)
  assert(dock.riverLock.atDock&&dock.riverLock.ferryTime>1)
  if(passenger){
   await page.locator('[data-key=ArrowDown]').tap()
   await wait(()=>window.readAcceptanceState().riverLock.delivered)
   const delivered=await save('dock-delivery-grants-life',true)
   assert(delivered.game.lives===dock.game.lives+1&&!delivered.riverLock.friend)
  }
  await to(9.52,false)
  await room(2)
 }
 async function fork(side){
  await to(side<0?2.64:6.95,false)
  const chosen=await save(side<0?'left-calm-sign':'right-rapids-sign',true)
  assert(chosen.riverLock.fork===side)
  if(side>0){
   await wait(()=>window.readAcceptanceState().riverLock.branchHits>0)
   const rock=await save('rapids-contact-hurts',true)
   assert(rock.state.msg.includes('roca'))
   await to(8.2)
   await wait(()=>window.readAcceptanceState().riverLock.treasure)
   const treasure=await save('rapids-treasure-reward',true)
   assert(treasure.state.coins>=8)
  }
  await room(3)
  const end=await save(side<0?'calm-length-and-no-treasure':'rapids-shorter-distance',true)
  assert(side<0?end.riverLock.forkDistance>=11.36&&!end.riverLock.treasure:end.riverLock.forkDistance<8.19&&end.riverLock.treasure)
 }
 try{
  if(route==='steering'){
   const start=await save('embark-empty')
   await hold('d',()=>ticks(.20))
   const empty=await save('empty-raft-turn')
   assert(empty.riverLock.draft<.01)
   await take(2,3.02)
   const squat=await save('square-key-lowers-the-raft',true)
   assert(squat.riverLock.draft>.2&&squat.state.y<start.state.y)
   await wait(()=>Math.abs(window.readAcceptanceState().state.vx)<.12)
   const heavy=await hold('a',async()=>{await ticks(.20);return save('heavy-raft-turn')})
   assert(Math.abs(heavy.state.vx)<Math.abs(empty.state.vx)*.75)
   await to(2.70)
   await action()
   await wait(()=>window.readAcceptanceState().riverLock.drops===1)
   const drop=await save('square-key-dropped-on-bank',true)
   assert(drop.riverLock.drops===1&&drop.riverLock.key===-1)
   await to(4.26)
   const scout=await save('scout-in-slow-lane')
   assert(scout.riverLock.key===-1&&scout.riverLock.current==='lento'&&scout.riverLock.rockHits===0)
   await to(drop.riverLock.lastDrop)
   await action()
   await wait(()=>window.readAcceptanceState().riverLock.key===2)
   const retrieved=await save('return-to-physical-key',true)
   assert(retrieved.riverLock.key===2&&Math.abs(retrieved.state.x-drop.riverLock.lastDrop)<.44)
   await to(4.82)
   const driftBefore=await save('slow-lane-begins',true)
   await ticks(.28)
   const driftAfter=await save('slow-current-displacement')
   assert(driftAfter.riverLock.flow<.40)
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().riverLock.safeEddy)
    const ring=await save('rest-in-remolino',true)
    assert(ring.riverLock.safeEddy&&Math.abs(ring.state.x-4.86)<.25)
    await wait(()=>window.readAcceptanceState().riverLock.dizziness>0)
   })
   const dizzy=await save('too-long-triggers-dizziness',true)
   assert(dizzy.riverLock.dizzy>2.50&&dizzy.speech.some(s=>s.text==='Mareo'))
   const left=await hold('d',async()=>{await ticks(.28);return save('right-input-reverses-left')})
   const right=await hold('a',async()=>{await ticks(.41);return save('left-input-reverses-right')})
   assert(left.state.x<dizzy.state.x-.16&&right.state.x>left.state.x+.25&&right.state.vx>0&&left.state.vx<0)
   await wait(()=>window.readAcceptanceState().riverLock.dizzy===0)
   const normal=await save('steering-restored')
   const restored=await hold('d',async()=>{await ticks(.22);return save('right-input-normal-after-recovery')})
   assert(restored.state.x>normal.state.x+.19)
  }else if(route==='shoals'){
   await take(0,1.31)
   await hold('d',()=>wait(()=>window.readAcceptanceState().riverLock.grounded))
   const rock=await save('rock-grounds-shallow-raft',true)
   assert(rock.riverLock.shallow&&rock.state.vx===0)
   await jump()
   await hold('d',()=>wait(()=>window.readAcceptanceState().riverLock.gateWrong>0))
   const wrong=await save('round-key-cannot-open-square-lock',true)
   assert(wrong.riverLock.releaseRock===1&&wrong.riverLock.key===0&&wrong.riverLock.gate===0&&wrong.riverLock.fastCoins===1)
   await to(8.08)
   await jump()
   await to(5.61)
   await action()
   await wait(()=>window.readAcceptanceState().riverLock.deep)
   await to(6.34)
   const before=await save('deep-rapid-current-start',true)
   await ticks(.27)
   const after=await save('hondo-safe-and-faster-current',true)
   assert(after.riverLock.flow>=1.9&&after.state.x>before.state.x+.37&&after.riverLock.rockHits===wrong.riverLock.rockHits)
  }else{
   await gates()
   if(route==='island'){
    await to(2.92)
    await wait(()=>window.readAcceptanceState().riverLock.grip<3.92)
    const spent=await save('grip-spent-off-island',true)
    await to(1.12)
    await wait(g=>window.readAcceptanceState().riverLock.grip>g+.16,spent.riverLock.grip)
    const rest=await save('island-restores-grip',true)
    assert(rest.riverLock.restored>.17)
    await wait(()=>window.readAcceptanceState().riverLock.warned)
    const warning=await save('island-shrinks-with-warning',true)
    assert(warning.riverLock.islandSize<rest.riverLock.islandSize*.65&&warning.speech.some(s=>s.text==='La isla se hunde'))
    await wait(()=>window.readAcceptanceState().riverLock.flooded)
    const under=await save('island-floods',true)
    await ticks(.53)
    const noRest=await save('submerged-island-no-longer-restores')
    assert(noRest.riverLock.restored===under.riverLock.restored&&noRest.riverLock.grip<under.riverLock.grip)
   }else if(route==='rapid'||route==='calm'){
    await ferry(route==='rapid')
    await fork(route==='rapid'?1:-1)
    if(route==='rapid'){
     await to(7.93)
     await action()
     await wait(()=>window.readAcceptanceState().riverLock.wrongSluice>0)
     const denied=await save('wrong-sluice-does-not-raise-lock',true)
     assert(denied.riverLock.lockStep===0&&denied.riverLock.lockDepth===0)
     await to(2.05)
     await action()
     await wait(()=>window.readAcceptanceState().riverLock.lockStep===1)
     await to(7.95)
     await hold('s',async()=>{
      await wait(()=>window.readAcceptanceState().riverLock.fill>.42)
      const fill=await save('fill-lifts-raft-in-real-time',true)
      assert(fill.riverLock.lockDepth>.51&&fill.riverLock.lockStep===1)
      await wait(()=>window.readAcceptanceState().riverLock.lockStep===2)
     })
     await to(5.04)
     await action()
     await wait(()=>window.readAcceptanceState().riverLock.lockStep===3)
     const raised=await save('third-verb-opens-elevated-lock',true)
     assert(raised.riverLock.lockDepth>1.50&&raised.speech.some(s=>s.text==='Sube'))
     await hold('d',()=>wait(()=>!window.readAcceptanceState().inChallenge))
     const final=await save('raised-exit-pays-and-progresses',true)
     assert(final.game.coins===27&&final.game.hints>=2)
    }
   }else throw Error('Unknown route')
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await save('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
