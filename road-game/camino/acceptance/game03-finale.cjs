const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(3)
 const output = path.join(__dirname, 'evidence', '03.07-10-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 25000 })
 async function moveTo(x) {
  const initial = (await read()).state.x
  if(Math.abs(initial-x)<.12)return
  const direction = initial < x ? 'd' : 'a'
  await keys.down(direction)
  await wait(({ x, direction }) => {
   const position = window.readAcceptanceState().state.x
   return direction === 'd' ? position >= x : position <= x
  }, {x,direction})
  await keys.up(direction)
 }
 async function capture(name, screenshot=false) {
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function ride() {
  await moveTo(17)
  for(let tries=0; tries<6; tries++){
   await wait(() => {
    const view=window.readAcceptanceState()
    return view.state.stun<=0 && Math.abs(view.vendor-view.state.x)<.2
   })
   await keys.press('Space')
   let steering=''
   for(let update=0;update<28;update++){
    const view=await read()
    if(view.state.ride>0){
     if(steering)await keys.up(steering)
     return
    }
    const dx=view.vendor-view.state.x
    const next=Math.abs(dx)<.15?'':dx>0?'d':'a'
    if(next!==steering){
     if(steering)await keys.up(steering)
     if(next)await keys.down(next)
     steering=next
    }
    await page.waitForTimeout(24)
   }
   if(steering)await keys.up(steering)
   await wait(()=>window.readAcceptanceState().state.y===0)
   // Vary the takeoff time normally by timing a movement toward the vendor.
   await moveTo(tries%2?16.2:17.8)
  }
  throw Error('Did not mount the moving vendor')
 }
 async function fireball() {
  await wait(()=>{const s=window.readAcceptanceState().state;return s.ball>s.x&&!s.egg})
  await wait(()=>{const s=window.readAcceptanceState().state;return s.ball-s.x<1.62&&!s.egg})
 }
 async function catchAndReturnEgg() {
  await wait(()=>{const s=window.readAcceptanceState().state;return s.ball>s.x&&s.egg&&s.ball-s.x<1.62})
  await keys.press('s')
  const egg=await capture('caught-egg-'+(await read()).state.hp,true)
  assert.equal(egg.state.carry,'egg')
  await keys.press('s')
 }
 try {
  await moveTo(2)
  await keys.press('s')
  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.gate)
  await moveTo(8)
  await keys.press('s')
  await moveTo(9.8)
  await wait(()=>{const s=window.readAcceptanceState().state;return s.t-s.ovenTime>6.1})
  await keys.press('s')
  await moveTo(12)
  await keys.press('s')
  await keys.press('s')
  await moveTo(20.65)
  await keys.press('s')
  assert((await read()).state.door)
  await ride()
  const mount=await capture('rode-moving-vendor')
  await keys.press('s')
  const stack=await capture('stacked-and-raised-by-vendor',true)
  assert(stack.state.y>mount.state.y)
  await wait(()=>window.readAcceptanceState().state.ride<=0)
  const off=await capture('vendor-shakes-off-rider',true)
  assert(off.speech.some(cue=>cue.text==='¡Fuera!'))
  await wait(()=>window.readAcceptanceState().state.y===0)
  await ride()
  await keys.press('Space')
  const voluntary=await capture('jumped-off-before-timeout',true)
  assert(voluntary.state.ride<=0 && voluntary.state.v>0)
  await wait(()=>window.readAcceptanceState().state.y===0)

  await moveTo(31)
  await fireball()
  const before=await capture('fireball-approaches',true)
  await keys.press('s')
  await wait(gold=>window.readAcceptanceState().state.gold<gold,before.state.gold)
  const hit=await capture('fireball-cannot-be-caught',true)
  assert(!hit.state.carry)
  await keys.down('d')
  await wait(()=>window.readAcceptanceState().state.x>=31)
  await keys.up('d')
  await catchAndReturnEgg()
  await wait(()=>window.readAcceptanceState().state.hp===1)
  await capture('first-egg-damages-gatekeeper',true)
  await fireball()
  const beforeDodge=await capture('second-fireball-before-dodge')
  await keys.press('Space')
  await wait(()=>{const s=window.readAcceptanceState().state;return s.egg&&s.ball>0})
  const dodge=await capture('fireball-dodged',true)
  assert.equal(dodge.state.gold,beforeDodge.state.gold)
  await catchAndReturnEgg()
  await wait(()=>!window.readAcceptanceState().inChallenge)
  await capture('returned-eggs-open-exit',true)
  assert.deepEqual(errors,[])
 } catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
