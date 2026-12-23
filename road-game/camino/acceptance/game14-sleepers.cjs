const {openChallenge}=require('./browser.cjs')
const {writeFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')

async function run(){
 const {browser,page,read,errors,build}=await openChallenge(14,{mobile:true})
 const output=path.join(__dirname,'evidence','14.02-05-sleepers-'+build.slice(0,8))
 const observations={}
 const keys=page.keyboard
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:18000})
 async function capture(name,screenshot=false){
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ticks(amount){
  const start=(await read()).state.t
  await wait(t=>window.readAcceptanceState().state.t>=t,start+amount)
 }
 async function go(x,room=0){
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.07)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  try{
   await wait(({x,direction,room})=>{
    const s=window.readAcceptanceState().state
    return s.room!==room||(direction==='d'?s.x>=x:s.x<=x)
   },{x,direction,room})
  }finally{await keys.up(direction)}
 }
 async function quietMove(x){
  await keys.down('s')
  try{await go(x)}
  finally{await keys.up('s')}
 }
 try{
   await go(2.15)
   const before=await capture('sleepers-rise-and-fall-with-respira',true)
   await keys.press('Space')
   for(const inhale of [true,false]){
    await wait(({start,inhale})=>{
     const frames=window.readAcceptanceMotion().filter(frame=>frame.t>start+.5&&frame.y>.26&&frame.y<.68)
     return frames.some(frame=>inhale?frame.v>9.6:frame.v>5.6&&frame.v<=6.02)
    },{start:before.state.t,inhale})
    await capture(inhale?'inhaling-belly-gives-high-bounce':'exhaling-belly-gives-low-bounce',true)
   }
   const motion=await page.evaluate(()=>window.readAcceptanceMotion())
   writeFileSync(output+'-breaths.json',JSON.stringify({build,motion},null,2))
   await go(1.11)
   await wait(()=>window.readAcceptanceState().state.y===0)
   await go(2.73)
   const grass=await capture('silencio-grass-absorbs-footsteps',true)
   assert(grass.state.score==='Ruido 0%')
   await go(4.35)
   const gravel=await capture('gravel-footsteps-raise-ruido',true)
   assert(Number(gravel.state.score.match(/\d+/)[0])>=9)
   await quietMove(6.97)
   await keys.press('Space')
   await quietMove(9.39)
   const early=await capture('jumping-for-key-before-pulley-cannot-exit',true)
   assert.equal(early.state.room,0)
   await keys.down('d')
   try{await wait(()=>window.readAcceptanceState().state.score.startsWith('Despierto'))}
   finally{await keys.up('d')}
   const awake=await capture('full-noise-wakes-and-blocks-the-route',true)
   assert(awake.state.x<=4.05&&awake.state.score.startsWith('Despierto 10'))
   await keys.down('d')
   try{await ticks(.3)}
   finally{await keys.up('d')}
   const blocked=await capture('awake-sleeper-physically-blocks-crossing',true)
   assert(blocked.state.x<=4.05)
   await wait(()=>window.readAcceptanceState().state.score.startsWith('Ruido'))
   const slept=await capture('ten-second-block-expires',true)
   assert(slept.state.t-awake.state.t>=9.8)
   await quietMove(7.89)
   const start=await capture('weighted-crate-baja-starts-moving',true)
   await wait(()=>window.readAcceptanceState().state.y===0)
   const bottom=await capture('counter-crate-sube-raises-the-key',true)
   assert(start.state.y>bottom.state.y+.25)
   await keys.press('Space')
   await go(9.4)
   const end=await capture('raised-key-pickup-opens-stream-room',true)
   assert.equal(end.state.room,1)
   assert.deepEqual(errors,[])
 }catch(error){
   await capture('last-frame',true).catch(()=>{})
   throw error
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
