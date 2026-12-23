const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(2, { mobile: true })
 const output = path.join(__dirname, 'evidence', '02.01-02-' + build.slice(0, 8))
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
  await at(9.3)
  await keys.up('w')
  const missed = await capture('center-misses-left-gate', true)
  assert.equal(missed.state.gates, 0)
  assert.equal(missed.state.boost <= 0, true)

  await page.locator('#pause').click()
  await page.locator('#retry').click()
  const cdp = await page.context().newCDPSession(page)
  const surface = await page.locator('canvas').first().boundingBox()
  const left = { x: surface.x + surface.width * .23, y: surface.y + surface.height * .63, id: 1 }
  const end = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const start = point => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
  await start(left)
  await wait(() => window.readAcceptanceState().state.x < -1.35)
  await capture('touch-leans-left')
  await end()

  await keys.down('w')
  await wait(() => window.readAcceptanceState().state.gates === 1)
  const first = await capture('left-gate-boost')
  assert(first.state.x < -1.1 && first.state.boost > 0)
  await at(10)
  await keys.down('d')
  await wait(() => window.readAcceptanceState().state.x > 1.35)
  const right = await capture('leans-right')
  assert(right.state.lean > 0)
  await keys.up('d')
  await wait(() => window.readAcceptanceState().state.gates === 2)
  const second = await capture('right-gate-boost-and-reward')
  assert(second.state.boost > 0)
  assert(second.state.gold >= first.state.gold + 4)
  assert(second.speech.some(cue => cue.text === 'izquierda'))
  assert(second.speech.some(cue => cue.text === 'derecha'))

  await at(23.5)
  await keys.down('a')
  await wait(() => window.readAcceptanceState().state.x <= .36)
  await keys.up('a')
  await wait(() => window.readAcceptanceState().objects.some(o => o.k === 'launch' && o.used))
  await capture('ramp-launch')
  await keys.down('a')
  await wait(() => window.readAcceptanceState().state.x <= -1.1)
  await keys.up('a')
  await wait(() => window.readAcceptanceState().objects.some(o => o.k === 'pad' && o.used))
  await capture('lily-pad-landing', true)
  await keys.up('w')
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
