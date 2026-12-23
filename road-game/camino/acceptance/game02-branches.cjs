const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(2, { mobile: true })
 const output = path.join(__dirname, 'evidence', '02.02-branches-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }

 try {
  await keys.down('w')
  await at(26)
  await keys.down('d')
  await wait(() => window.readAcceptanceState().state.x > 1.5)
  await keys.up('d')
  // The raft misses the ramp, so Run without jumping fails the raised-log prompt.
  await wait(() => window.readAcceptanceState().state.deaths === 1)
  await keys.up('w')
  const jumpFail = await capture('salta-ignored', true)
  assert(jumpFail.state.flash.includes('Salta'))
  assert.equal(jumpFail.state.check, 0)

  await keys.down('w')
  await at(38.8)
  await keys.press('Space')
  await wait(() => window.readAcceptanceState().state.deaths === 2)
  await keys.up('w')
  const duckFail = await capture('jumped-instead-of-ducking', true)
  assert(duckFail.state.flash.includes('Agáchate'))
  assert.equal(duckFail.state.check, 0)

  await keys.down('w')
  await at(39.2)
  await keys.up('w')
  const action = await page.locator('[data-key=ArrowDown]').boundingBox()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{
   x: action.x + action.width / 2, y: action.y + action.height / 2, id: 1
  }] })
  await at(43.3)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const duck = await capture('touch-action-clears-low-branch', true)
  assert(duck.objects.find(item => item.z === 42 && item.k === 'ducklow').used)
  assert.equal(duck.state.deaths, 2)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
