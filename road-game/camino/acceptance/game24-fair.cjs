const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const route=process.argv[2]||'roofs'
assert(['roofs','cart','alley','crowd','cart-cues'].includes(route))

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(24,{mobile:true})
 const output=path.join(__dirname,'evidence','24-'+route+'-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 const jump=()=>keys.press('Space')
 const act=()=>keys.press('s')
 const msg=text=>wait(text=>window.readAcceptanceState().state.msg.startsWith(text),text)
 const room=n=>wait(n=>window.readAcceptanceState().state.room===n,n)
 async function ticks(dt){
  const t=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,t+dt)
 }
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,route,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 const cdp=await page.context().newCDPSession(page)
 const canvas=await page.locator('canvas').first().boundingBox()
 async function go(x,touch=false){
  const start=(await read()).state
  if(Math.abs(x-start.x)<.045)return
  const direction=x>start.x?'d':'a'
  if(touch){
   const p={x:canvas.x+canvas.width*(direction==='d'?.81:.19),y:canvas.y+canvas.height*.65,id:1}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x+(direction==='d'?17:-17)}]})
  }else await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const v=window.readAcceptanceState(),s=v.state
    return !v.inChallenge||s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room:start.room})
  }finally{
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await keys.up(direction)
  }
 }
 async function arrive(x){
  for(let tries=0;tries<6;tries++){
   await go(x)
   if(Math.abs((await read()).state.x-x)<.15)return
  }
  assert.fail('The pilgrim was repeatedly knocked away from the target')
 }
 async function alleyGate(x,i){
  await go(x-.34)
  await wait(i=>{
   const v=window.readAcceptanceState()
   const phase=(v.state.a+i*.59)%1.55
   return v.fair.alleyGates[i]&&phase<.72
  },i)
  await capture('alley-opens-narrow-gate-'+i,true)
  await go(x+.31)
 }
 async function shutter(index){
  const x=[2.6,6.68][index]
  await arrive(x-.38)
  if(index===0){
   await wait(()=>{const v=window.readAcceptanceState(),p=v.state.a%3.25;return v.fair.gates[0]&&p>2.08&&p<2.29})
   await capture('first-open-shutter-flashes-before-closing',true)
   await wait(()=>!window.readAcceptanceState().fair.gates[0])
   await arrive(x-.38)
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().fair.gateHit>0)}
   finally{await keys.up('d')}
   const blocked=await capture('closed-shutter-blocks-forward-motion',true)
   assert(!blocked.fair.gates[0]&&blocked.state.x<2.6)
  }
  await wait(index=>{
   const v=window.readAcceptanceState(),p=(v.state.a+index*1.18)%3.25
   return p>.62&&p<.83&&!v.fair.gates[index]
  },index)
  await capture('stall-'+index+'-closed-flashes-before-opening',true)
  await wait(index=>window.readAcceptanceState().fair.gates[index],index)
  await go(x+.31)
  const crossed=await capture('stall-'+index+'-crossed-while-open',true)
  assert(crossed.state.x>x)
 }
 async function directionSample(axis,name){
  await keys.down(axis)
  try{
   const from=await capture(name+'-start')
   await ticks(.19)
   return [from,await capture(name+'-end')]
  }finally{await keys.up(axis)}
 }
 async function fairExit(){
  for(let attempt=0;attempt<16;attempt++){
   const v=await read()
   if(v.state.room===1)return
   if(v.fair.ride||v.state.y===0)await jump()
   await keys.down('d')
   try{
    await wait(t=>{const v=window.readAcceptanceState();return v.state.room===1||v.state.t>=t},v.state.t+.42)
   }finally{await keys.up('d')}
  }
  await room(1)
 }
 try{
  if(route==='cart-cues'){
   await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text==='¡Carro por la derecha!'))
   const right=await capture('right-origin-carro-call-before-crossing',true)
   assert(right.state.a<.68&&right.fair.cartDir===-1)
   assert(right.tones.some(t=>Math.abs(t.value-548.8)<.01))
   await go(.47)
   await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text==='¡Carro por la izquierda!'))
   const left=await capture('left-origin-carro-call-before-crossing',true)
   assert(left.state.a<5.08&&left.fair.cartDir===1)
   assert(left.tones.some(t=>Math.abs(t.value-366.8)<.01))
   assert.deepEqual(errors,[])
   return
  }
  if(route==='alley'){
   await act()
   await room(3)
   await capture('voluntary-entrada-dificil',true)
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().fair.alleyFails>0)}
   finally{await keys.up('d')}
   const reset=await capture('narrow-gate-miss-restarts-alley',true)
   assert(reset.state.x<1.13&&reset.game.shards===0)
   await alleyGate(2.75,0)
   await go(4.68)
   await wait(()=>!window.readAcceptanceState().fair.alleyGates[1])
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().fair.alleyFails===2)}
   finally{await keys.up('d')}
   const deeper=await capture('later-alley-gate-sends-player-back-past-first-gate',true)
   assert(deeper.state.x<1.13&&deeper.game.shards===0)
   for(const [i,x] of [2.75,5.02,7.28].entries())await alleyGate(x,i)
   const gemBefore=await read()
   await fairExit()
   const gem=await capture('difficult-alley-awards-distinct-gem',true)
   assert(gem.fair.alleyCleared&&gem.game.shards===gemBefore.game.shards+1)
   assert.equal(gem.state.coins,gemBefore.state.coins+5)
  }else if(route==='roofs'||route==='crowd'){
   const start=await capture('pouch-before-theft',true)
   await wait(()=>window.readAcceptanceState().fair.stolen)
   const stolen=await capture('thief-actually-takes-pouch-from-fair-coins',true)
   assert(start.state.coins>=3&&stolen.fair.purse>=3&&stolen.state.coins===0)
   await shutter(0)
   await go(3.53)
   const crowd=await capture('readable-opposed-crowd-lanes',true)
   assert(crowd.fair.flow>1)
   const speed=([a,b])=>Math.abs(b.state.x-a.state.x)/(b.state.t-a.state.t)
   const against=await directionSample('a','against-eastward-crowd')
   const withFlow=await directionSample('d','with-eastward-crowd')
   assert(speed(withFlow)>speed(against)*1.65)
   await go(3.99)
   await ticks(.36)
   const drift=await capture('eastward-current-carries-past-turnoff',true)
   assert(drift.state.x>4.18&&drift.state.axis===0)
   await act()
   await ticks(.064)
   const beyond=await capture('turnoff-is-out-of-reach-after-drifting-past')
   assert(!beyond.fair.crowdExit)
   if(route==='crowd'){
    await arrive(3.96)
    await act()
    await wait(()=>window.readAcceptanceState().fair.crowdExit)
    const climb=await capture('aligned-salida-action-climbs-out-of-the-crowd',true)
    assert(climb.state.v>7)
    await wait(()=>window.readAcceptanceState().fair.roof===3)
    const foothold=await capture('off-the-crowd-lane-on-solid-landing',true)
    assert.equal(foothold.fair.flow,0)
    assert.deepEqual(errors,[])
    return
   }
   await go(5.9)
   const west=await capture('westbound-crowd-pulls-opposite-direction')
   assert(west.fair.flow<-.8)
   await jump()
   await ticks(.38)
   const street=await capture('street-jump-cannot-reach-rooftop-thief',true)
   assert(street.fair.thief&&street.state.y<1.9)
   await wait(()=>{const v=window.readAcceptanceState();return v.state.y===0||v.fair.ride||v.fair.bounces===1})
   const landing=await read()
   if(landing.fair.ride){await jump();await arrive(4.72)}
   else if(!landing.fair.bounces){
    await arrive(4.72)
    await wait(()=>{const v=window.readAcceptanceState(),p=v.state.a%4.4;return p<.27||p>3.65})
    await arrive(4.72)
    await jump()
   }
   await wait(()=>window.readAcceptanceState().fair.bounces===1)
   const bounce=await capture('barato-fabric-rebounds-and-becomes-debil',true)
   assert(bounce.state.v>10&&bounce.fair.thief)
   await go(5.89)
   await wait(()=>{const v=window.readAcceptanceState();return !v.fair.thief||v.fair.roof===1})
   if((await read()).fair.thief){
    await capture('barato-rebound-reaches-a-solid-rooftop',true)
    await wait(()=>{
     const v=window.readAcceptanceState(),x=5.77+1.16*Math.sin((v.state.a-.83)*1.86)
     return Math.abs(v.state.x-x)<.39
    })
    await jump()
    await wait(()=>!window.readAcceptanceState().fair.thief)
   }
   const retrieved=await capture('roof-shortcut-catches-thief-and-recovers-purse',true)
   assert(retrieved.fair.trailCoins>0&&retrieved.fair.purse===0&&retrieved.state.coins>=9)
   await wait(()=>window.readAcceptanceState().fair.roof===1)
   await capture('rebounds-to-rooftop',true)
   await go(4.72)
   await wait(()=>window.readAcceptanceState().fair.bounces===2)
   const torn=await capture('second-cheap-awning-bounce-tears-to-street',true)
   assert(torn.state.v<0)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await shutter(1)
   await go(7.52)
   await jump()
   await wait(()=>window.readAcceptanceState().fair.roof===2)
   await capture('caro-roof-lands-solid-with-guard-in-pursuit',true)
   await jump()
   await go(8.56)
   await wait(()=>window.readAcceptanceState().fair.roof===2)
   await capture('caro-roof-is-still-solid-on-repeat-landing',true)
   await msg('Caro · El guardia')
   const peaje=await capture('guard-catches-player-and-takes-coin',true)
   assert(peaje.fair.guardActive&&peaje.state.inv>1)
   await fairExit()
  }else{
   await go(1.36)
   await wait(()=>window.readAcceptanceState().fair.cartHit>0)
   const hit=await capture('cart-contact-on-the-street-has-a-real-knockback',true)
   assert(hit.state.inv>1)
   await go(.4)
   await wait(()=>window.readAcceptanceSpeech().some(cue=>cue.text==='¡Confeti!'))
   await capture('confetti-cue-before-occlusion',true)
   await wait(()=>window.readAcceptanceState().fair.fog)
   const blind=await capture('stationary-in-refugio-through-confetti',true)
   await wait(()=>!window.readAcceptanceState().fair.fog)
   const clear=await capture('two-second-confetti-clears-without-a-traversal-bonus',true)
   assert(clear.state.t-blind.state.t>1.7&&clear.state.t-blind.state.t<2.15&&!clear.fair.confettiBonus)
   assert(Math.abs(clear.state.x-blind.state.x)<.08)
   await go(2.24)
   await wait(()=>{const v=window.readAcceptanceState();return v.state.a>=11.25&&v.fair.fog})
   await go(2.97)
   await jump()
   await go(5.78)
   await wait(()=>window.readAcceptanceState().fair.confettiBonus)
   const earned=await capture('clean-blind-traversal-earns-two-coins',true)
   assert(!earned.fair.blindFault)
   const bells=earned.speech.map(x=>x.text)
   assert(bells.includes('¡Carro por la izquierda!')&&bells.includes('¡Carro por la derecha!'))
   assert(earned.tones.some(t=>Math.abs(t.value-366.8)<.01)&&earned.tones.some(t=>Math.abs(t.value-548.8)<.01))
   await go(4.5)
   await wait(()=>{const v=window.readAcceptanceState();return v.state.y===0&&v.state.a%4.4>1.48&&v.state.a%4.4<1.61})
   await jump()
   await wait(()=>window.readAcceptanceState().fair.ride)
   const atop=await capture('landed-on-moving-cart-roof',true)
   await ticks(.29)
   const passenger=await capture('cart-carries-passenger-with-no-steering',true)
   assert(Math.abs(passenger.state.x-atop.state.x)>.64&&passenger.state.axis===0)
   await jump()
   await wait(()=>{const v=window.readAcceptanceState();return !v.fair.ride&&v.state.v>3})
   await capture('jump-dismounts-moving-cart',true)
   await fairExit()
  }

  if(route==='alley'){
   await go(.85)
   await act()
   await msg('Corto')
   const missed=await capture('short-hoop-throw-misses-and-returns-ball',true)
   assert(missed.state.art==='ball')
  }
  await go(3.03)
  const driftFrom=await capture('crowd-push-before-hoop-aim')
  await ticks(.26)
  const driftTo=await capture('crowd-push-shifts-aim-without-input')
  assert(Math.abs(driftFrom.state.x-driftTo.state.x)>.045)
  await wait(()=>{
   const v=window.readAcceptanceState(),t=v.state.t+.8
   return Math.abs(v.state.x+4-(7+1.3*Math.cos(t*2)))<.49&&Math.abs(2.36-(2.22+.72*Math.sin(t*2)))<.53
  })
  await act()
  await wait(()=>window.readAcceptanceState().fair.shot>.26)
  await capture('ball-in-flight-to-moving-ferris-wheel-hoop',true)
  await room(2)
  await capture('timed-shot-opens-closing-parade',true)
  if(route==='alley'){
   await msg('Busca el hueco')
   const wrong=await capture('wrong-formation-lane-does-not-count',true)
   assert.equal(wrong.measure,0)
  }
  for(const [i,x] of [2,5,8,5,2].entries()){
   await go(x,route==='alley')
   if(i<4){
    await wait(n=>window.readAcceptanceState().measure===n,i+1)
    await capture('parade-beat-'+(i+1)+'-passed',i<3)
   }
  }
  await wait(()=>!window.readAcceptanceState().inChallenge)
  const done=await capture('parade-formation-cleared-and-exit-reached',true)
  for(const word of ['uno','dos','tres'])assert(done.speech.some(cue=>cue.text.startsWith(word+' ·')))
  if(route==='roofs')assert(done.game.shield>=1)
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame',true).catch(()=>{})
  throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
