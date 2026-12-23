const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const load = process.argv[2] || 'plate'
assert(['plate','empty'].includes(load))

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(4, { mobile: true })
 const output = path.join(__dirname, 'evidence', '04.01-03-04-06-09-'+load+'-'+build.slice(0,8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn,arg) => page.waitForFunction(fn,arg,{timeout:25000})
 async function moveTo(x) {
  const initial=(await read()).state.x
  if(Math.abs(initial-x)<.10)return
  const direction=initial<x?'d':'a'
  await keys.down(direction)
  await wait(({x,direction})=>{
   const at=window.readAcceptanceState().state.x
   return direction==='d'?at>=x:at<=x
  },{x,direction})
  await keys.up(direction)
 }
 async function capture(name,screenshot=false) {
  observations[name]=await read()
  writeFileSync(output+'.json',JSON.stringify({build,load,observations,errors},null,2))
  if(screenshot)await page.screenshot({path:output+'-'+name+'.png'})
  return observations[name]
 }
 async function charge() {
  await keys.down('s')
  await wait(()=>window.readAcceptanceState().state.hold>.4)
  await keys.press('Space')
 }
 try {
  if(load==='plate'){
   const warning=await capture('chute-warning',true)
   assert(warning.state.warning>0)
   assert(warning.speech.some(cue=>cue.text==='¡Cae!'))
   await wait(()=>window.readAcceptanceState().state.fall>0)
   const falling=await capture('rock-released')
   assert(Math.abs(falling.state.t-warning.state.t-warning.state.warning)<.13)
   await wait(()=>window.readAcceptanceState().state.grace>1.8)
   const struck=await capture('staying-in-chute-causes-impact',true)
   assert.equal(struck.state.anchor,0)
   assert.equal(struck.state.ledge,0)
   await moveTo(2.03)
   await keys.press('s')
   assert((await read()).state.plate)
  }else{
   await moveTo(2.03)
  }

  const floor=await capture('floor-before-charged-jump')
  if(load==='plate')await charge()
  else await keys.press('Space')
  const airborne=await capture(load==='plate'?'charged-jump-uses-stamina':'ordinary-jump-without-load')
  if(load==='plate')assert(airborne.state.power<floor.state.power)
  else assert(!airborne.state.plate)
  await wait(()=>window.readAcceptanceState().state.ledge===1)
  await keys.up('s')
  const landed=await capture('landed-on-lower-counterweight',true)
  if(load==='plate')assert(landed.state.soup===3)
  await page.waitForTimeout(300)
  const settled=await capture('counterweight-responds-to-load')
  assert(load==='plate'?settled.state.weight>0:settled.state.weight<0)
  assert(Math.sign(settled.platforms[2][1]-3.6)===Math.sign(settled.state.weight))
  assert(Math.sign(settled.platforms[1][1]-1.8)===-Math.sign(settled.state.weight))

  await keys.press('s')
  await wait(()=>window.readAcceptanceState().state.ledge===2)
  const rest=await capture('descansa-restores-charge',true)
  assert.equal(rest.state.power,3)
  if(load==='plate'){
   await keys.press('s')
   const shrine=await capture('lit-the-lamp-checkpoint',true)
   assert.equal(shrine.state.anchor,2)
   assert.equal(shrine.state.coins,rest.state.coins-2)
   await wait(()=>window.readAcceptanceState().state.grace>1.8)
   const recovery=await capture('fall-returns-to-lit-lamp',true)
   assert.equal(recovery.state.ledge,2)
  }
  assert.deepEqual(errors,[])
 }catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 }finally{
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
