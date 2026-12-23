const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const order = process.argv[2] || 'source'
assert(['source', 'neighbor'].includes(order))

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(3)
 const output = path.join(__dirname, 'evidence', '03.08-' + order + '-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 35000 })
 async function moveTo(x) {
  const direction = (await read()).state.x < x ? 'd' : 'a'
  await keys.down(direction)
  await wait(({ x, direction }) => {
   const position = window.readAcceptanceState().state.x
   return direction === 'd' ? position >= x : position <= x
  },{x,direction})
  await keys.up(direction)
 }
 async function capture(name) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, order, observations, errors }, null, 2))
  await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name].state
 }
 try {
  await moveTo(2)
  await keys.press('s')
  await keys.press('s')
  await wait(() => window.readAcceptanceState().state.gate)
  const open = await capture('oven-opens-and-fuego-counts-down')
  await moveTo(8)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().state.fire.length === 2)
  const spread = await capture('fire-spreads-after-fifteen-seconds')
  assert(Math.abs(spread.t - open.ovenTime - 15) < .23)
  await moveTo(order === 'source' ? 10.15 : 8.85)
  await wait(() => window.readAcceptanceState().state.flames < 3)
  await keys.press('s')
  const doused = await capture('water-changes-fire-order')
  assert.equal(doused.fire.length,1)
  if(order === 'source'){
   assert(!doused.fire.includes(10))
   assert(doused.flames > 14)
   await page.waitForTimeout(3600)
   const safe = await capture('source-first-prevents-immediate-spread')
   assert.equal(safe.fire.length,1)
  }else{
   assert(doused.fire.includes(10))
   assert(doused.flames < 3)
   await wait(() => window.readAcceptanceState().state.fire.length === 2)
   await capture('neighbor-first-fire-spreads-again')
  }
  assert.deepEqual(errors,[])
 } catch(error){
  await capture('last-frame').catch(()=>{})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
