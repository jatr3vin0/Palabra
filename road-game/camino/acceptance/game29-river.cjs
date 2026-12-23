const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'order'
assert(['order','wrong','fruit','current','storm','fish','sunken','storm-swim'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(29,{mobile:true})
 const base=path.join(__dirname,'evidence','29-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const cdp=await page.context().newCDPSession(page)
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 const at=x=>wait(x=>window.readAcceptanceState().state.x>=x,x)
 const press=key=>keys.press(key)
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
 async function move(x){
  const begin=(await read()).state
  const start=begin.x
  if(Math.abs(x-start)<.05)return
  const d=Math.sign(x-start)
  await hold(d>0?'d':'a',()=>wait(({x,d,room})=>{
   const v=window.readAcceptanceState()
   return !v.inChallenge||v.state.room!==room||(v.state.x-x)*d>=0
  },{x,d,room:begin.room}))
 }
 async function touchPoint(selector){
  const b=await page.locator(selector).boundingBox()
  assert(b)
  return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
 }
 async function finger(type,points){
  await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 }
 const jump=()=>press('Space')
 const action=()=>press('s')
 async function toLeaves(){
  const start=(await read()).state.x
  await hold('d',()=>ticks(start>5?.83:.82))
  if((await read()).state.room===1)return
  await ticks(.49)
  for(let i=0;i<4&&(await read()).state.room===0;i++){
   await hold('d',()=>ticks(.82))
   if((await read()).state.room===0)await ticks(.44)
  }
  await room(1)
 }
 async function land(i){
  for(let attempt=0;attempt<8;attempt++){
   const start=await read()
   const x=start.state.x,b=start.river.leaves[i]
   if(start.river.leafRide===i)return start
   if(start.river.picked.includes(i)&&attempt>1)return start
   const direction=Math.sign(b.x-x)
   if(Math.abs(b.x-x)>2.85){
    await move(clampTarget(b.x-direction*2.22))
    continue
   }
   if(start.state.y>.08&&start.river.leafRide<0)await wait(()=>{const v=window.readAcceptanceState();return v.state.y<=.08||v.river.leafRide>=0})
   if(start.river.leafRide<0){
    await wait(i=>{const v=window.readAcceptanceState();return !v.river.leaves[i].under&&(v.river.leaves[i].rising||v.river.leaves[i].y>.54)},i)
   }
   await jump()
   const moved=await read()
   await move(moved.river.leaves[i].x)
   await wait(i=>{const v=window.readAcceptanceState();return v.river.leafRide===i||v.state.y<.09||v.river.leafRide>=0},i)
   const result=await read()
   if(result.river.leafRide===i||result.river.picked.includes(i))return result
  }
  throw new Error('could not land on leaf '+i)
 }
 const clampTarget=x=>Math.max(1.1,Math.min(8.86,x))
 async function finishLetters(order){
  for(const i of order){
   await land(i)
   const result=await capture('landed-on-letter-'+i,true)
   assert(result.river.picked.includes(i))
  }
  const letters=await capture('full-letter-outcome',true)
  assert.equal(letters.river.picked.length,3)
  if(route==='wrong')assert(letters.river.letterCoins<6)
  else assert.equal(letters.river.letterCoins,6)
  for(let i=0;i<5&&(await read()).state.room===1;i++){
   await jump()
   await hold('d',()=>ticks(.54))
  }
  await room(2)
  return letters
 }
 async function orchard(){
  const start=await capture('raft-standing-start',true)
  await hold('d',()=>at(2.81))
  const fast=await capture('right-pole-moves-raft',true)
  assert(fast.river.raftSpeed>2)
  await action()
  await wait(()=>window.readAcceptanceState().river.dockHits===1)
  await capture('fast-dock-impact-rejects-entry',true)
  await hold('d',()=>ticks(1.38))
  const spun=await capture('long-pole-spins-raft',true)
  assert(spun.river.spins>0&&spun.river.spin>0)
  await ticks(.79)
  await hold('d',()=>ticks(.65))
  await ticks(.43)
  const initial=await read()
  await hold('a',()=>ticks(.44))
  const left=await capture('left-pole-moves-raft',true)
  assert(left.river.raftSpeed<0&&left.state.x<initial.state.x)
  for(let i=0;i<8&&(await read()).state.room===0;i++){
   const v=await read()
   if(Math.abs(v.state.x-3.3)<.56&&Math.abs(v.river.raftSpeed)<1.9){await action();await room(5);break}
   await hold(v.state.x>3.3?'a':'d',()=>ticks(.24))
   await ticks(.73)
  }
  await room(5)
  await capture('controlled-dock-enters-orchard',true)
  assert(start.state.room===0)
 }
 async function sampleJump(name){
  await jump()
  await wait(()=>window.readAcceptanceState().state.y>.1)
  await wait(()=>window.readAcceptanceState().state.v<=0)
  const apex=await capture(name,true)
  await wait(()=>window.readAcceptanceState().state.y===0)
  return apex
 }
 async function branch(left){
  if(left){
   await move(2.37)
   await jump()
  }
  await hold('d',()=>wait(()=>window.readAcceptanceState().river.landed))
  const down=await capture(left?'waterfall-treasure-pool':'waterfall-safe-pool',true)
  assert.equal(down.river.dropChoice,left?0:1)
  await hold('a',()=>ticks(.82))
  const reverse=await capture('one-way-pool-rejects-return',true)
  assert(reverse.state.room===2&&reverse.river.landed&&reverse.state.x>=(left?1.56:4.62))
  if(left){
   await move(2.13)
   const fishBefore=(await read()).river.fishHits
   await wait(n=>window.readAcceptanceState().river.fishHits>n,fishBefore)
   const breach=await capture('stood-in-treasure-pool-and-fish-hit',true)
   assert(breach.state.x<2.15)
   await wait(()=>{const f=window.readAcceptanceState().river.fish;return f.clock>2.19&&f.clock<2.41})
   await move(3.53)
   assert.equal((await read()).river.fishHits,breach.river.fishHits)
   await action()
   await wait(()=>window.readAcceptanceState().river.treasure)
   await capture('waterfall-pool-treasure-awarded',true)
  }else assert.equal(reverse.state.coins,down.state.coins)
  await hold('d',()=>room(3))
 }
 async function escort(){
  await move(1.87)
  await wait(()=>{const v=window.readAcceptanceState();return !v.river.screened&&v.river.wind>.34&&v.state.x-v.river.light>.21})
  const exposed=await capture('unprotected-firefly-start',true)
  await ticks(.16)
  const blown=await capture('wind-pushes-firefly-downwind',true)
  assert(blown.river.light>exposed.river.light+.06)
  await move(blown.river.light-.4)
  await wait(()=>{const v=window.readAcceptanceState();return v.river.screened&&v.river.wind>.5})
  const shield=await capture('standing-upwind-protects-firefly',true)
  assert(shield.state.x<shield.river.light)
  await ticks(.34)
  const protectedRun=await capture('covered-firefly-stays-in-reach',true)
  assert(Math.abs(protectedRun.state.x-protectedRun.river.light)<1.28)
  await move(8.94)
  await room(4)
  await capture('firefly-reaches-lamp-route',true)
 }
 async function lamp(failFirst,touch){
  await move(8.08)
  if(failFirst){
   await wait(()=>{const f=window.readAcceptanceState().river.fish;return f.clock>.48&&f.clock<.64})
   let before
   await hold('s',async()=>{
    await wait(()=>window.readAcceptanceState().river.fish.clock>=1.44)
    before=await capture('lamp-charge-before-missed-defense')
    await wait(()=>window.readAcceptanceState().river.lampHits>0)
   })
   const strike=await capture('fish-strike-interrupts-lamp-charge',true)
   assert(strike.state.msg.includes('farol')&&strike.river.charge<before.river.charge-.3)
   await move(8.09)
  }
  if(!touch){
   await hold('s',async()=>{
    for(let i=0;i<8&&(await read()).inChallenge;i++){
     const v=await read()
     if(v.state.x<7.6)await move(8.06)
     await wait(()=>{const e=window.readAcceptanceState();return !e.inChallenge||e.river.fish.clock>1.27&&e.river.fish.clock<1.37})
     if((await read()).inChallenge){await jump();await ticks(.81)}
    }
   })
  }else{
   const actPoint=await touchPoint('[data-key=ArrowDown]')
   const jumpPoint={...await touchPoint('[data-key=Space]'),id:2}
   let observedDefense=false
   await finger('touchStart',[actPoint])
   try{
    for(let i=0;i<8&&(await read()).inChallenge;i++){
     const v=await read()
     if(v.state.x<7.6)await move(8.08)
     await wait(()=>{const e=window.readAcceptanceState();return !e.inChallenge||e.river.fish.clock>1.25&&e.river.fish.clock<1.35})
     if(!(await read()).inChallenge)break
     const before=await read()
     await finger('touchStart',[actPoint,jumpPoint])
     await ticks(.28)
     const inAir=await read()
     if(inAir.inChallenge&&inAir.state.held&&inAir.state.y>.7){
      await capture('two-touch-jump-with-action-held',true)
      await ticks(.17)
      const defend=await read()
      if(defend.inChallenge&&defend.river.defenses>before.river.defenses&&defend.river.lampHits===before.river.lampHits){
       observedDefense=true
       await capture('timed-touch-defense-keeps-charge-and-position',true)
      }
     }
     await finger('touchEnd',[])
     if((await read()).inChallenge)await finger('touchStart',[actPoint])
     await ticks(.38)
    }
   }finally{await finger('touchEnd',[])}
   assert(observedDefense,'a normal simultaneous touch jump must clear an actual fish attack')
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const won=await capture('lit-lamp-rewards-and-progresses',true)
  assert(won.game.coins>=8)
 }
 try{
  if(route==='fruit'){
   await orchard()
   const light=await sampleJump('light-jump-apex')
   await move(2.08); await action()
   await wait(()=>window.readAcceptanceState().river.fruit===1)
   const half=await sampleJump('one-fruit-jump-apex')
   await move(3.02);await action()
   await move(4.04);await action()
   await wait(()=>window.readAcceptanceState().river.fruit===3)
   const loaded=await sampleJump('three-fruit-jump-apex')
   assert(light.state.y>half.state.y+.26&&half.state.y>loaded.state.y+.39)
   await move(5.11);await jump()
   await hold('d',()=>wait(()=>window.readAcceptanceState().river.gapFalls>0))
   await capture('full-basket-jump-falls-short',true)
   await move(4.72);await action()
   await wait(()=>window.readAcceptanceState().river.delivered===3)
   const delivered=await capture('fruit-delivery-pays-and-removes-weight',true)
   assert(delivered.river.fruit===0&&delivered.state.coins===9)
   await move(5.14);await jump()
   await hold('d',()=>room(0))
   const hop=await capture('lighter-jump-crosses-the-same-gap-to-raft',true)
   assert(hop.river.gapFalls===1)
  }else if(route==='storm'){
   await wait(()=>window.readAcceptanceState().river.rainWarn)
   const cue=await capture('rain-warning-on-raft',true)
   assert(cue.speech.some(e=>e.text==='¡Llueve!'))
   await wait(()=>window.readAcceptanceState().river.rain)
   const onset=await capture('rain-begins-three-seconds-after-warning',true)
   assert(onset.state.t-cue.state.t>2.85&&onset.state.t-cue.state.t<3.14)
   await ticks(.42)
   const safe=await capture('raft-stays-safe-as-water-rises',true)
   assert(safe.state.room===0&&safe.river.waterHeight>.27&&safe.river.rockHits===0)
   return
  }
  await toLeaves()
  if(route==='sunken'){
   const leaf=await land(0)
   assert.equal(leaf.river.leafRide,0)
   await capture('l-rising-platform-supports-player',true)
   await wait(n=>window.readAcceptanceState().river.leafDrops>n,leaf.river.leafDrops)
   const drop=await capture('se-hunde-and-lily-dumps-player-into-river',true)
   assert(drop.state.msg.startsWith('¡Se hunde!')&&drop.river.leafRide<0)
   await wait(()=>window.readAcceptanceState().river.swimming)
   await capture('fallen-player-remains-alive-in-current',true)
   await land(1)
   await capture('recover-from-water-onto-next-leaf',true)
   return
  }
  if(route==='storm-swim'){
   await wait(()=>window.readAcceptanceState().river.rainWarn)
   const warning=await capture('rain-countdown-on-river',true)
   await ticks(.52)
   const calm=await capture('calm-platform-phase-rate',true)
   await wait(()=>window.readAcceptanceState().river.rain)
   const storm=await capture('rain-start-reaches-leaves-after-three-seconds',true)
   await ticks(.52)
   const raised=await capture('rain-raises-water-and-speeds-platforms',true)
   assert(raised.river.waterHeight>.31)
   const normalRate=(calm.river.leafPhase-warning.river.leafPhase)/(calm.state.t-warning.state.t)
   const stormRate=(raised.river.leafPhase-storm.river.leafPhase)/(raised.state.t-storm.state.t)
   assert(stormRate>normalRate*1.8)
   await jump()
   await move(3.49)
   await wait(()=>window.readAcceptanceState().river.swimming)
   const wet=await capture('swimming-current-is-stronger-in-rain',true)
   assert(wet.river.rain&&wet.river.current<-2)
   return
  }
  if(route==='current'){
   await jump()
   await move(3.55)
   await wait(()=>window.readAcceptanceState().river.swimming)
   const slow=await capture('slow-current-sweeps-left',true)
   assert(slow.river.current<0)
   await wait(n=>window.readAcceptanceState().river.rockHits>n,slow.river.rockHits)
   const rocks=await capture('left-current-hits-downstream-rock-after-delay',true)
   assert(rocks.state.t>slow.state.t+.62)
   await land(0)
   await land(1)
   await jump()
   await move(6.44)
   await wait(()=>window.readAcceptanceState().river.swimming)
   const fast=await capture('fast-current-sweeps-right',true)
   assert(fast.river.current>1.9)
   await wait(n=>window.readAcceptanceState().river.rockHits>n,fast.river.rockHits)
   await capture('fast-channel-rock-recovery',true)
   return
  }
  if(route==='fish'){
   await wait(()=>window.readAcceptanceState().river.fish.warning)
   const cue=await capture('splash-warns-before-fish-is-airborne',true)
   assert(!cue.river.fish.active&&cue.speech.some(e=>e.text==='¡Pez!'))
   await wait(()=>{const f=window.readAcceptanceState().river.fish;return f.active&&f.part>.49})
   const arc=await capture('fish-on-first-arc',true)
   assert(arc.river.fish.y>1.35&&arc.state.t>cue.state.t+.4)
   await ticks(.9)
   await wait(()=>{const f=window.readAcceptanceState().river.fish;return f.active&&f.part>.49})
   const repeat=await capture('fish-repeats-the-same-arc',true)
   assert(Math.abs(repeat.river.fish.x-arc.river.fish.x)<.2)
   return
  }
  await finishLetters(route==='wrong'?[1,0,2]:[0,1,2])
  await branch(route==='wrong')
  await escort()
  await lamp(route==='wrong',route==='order')
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
