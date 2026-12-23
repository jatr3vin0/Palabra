const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1, { mobile: true })
 const output = path.join(__dirname, 'evidence', '01.02-03-touch-' + build.slice(0, 8))
 const observations = {}
 try {
  const cdp = await page.context().newCDPSession(page)
  async function point(selector, id) {
   const box = await page.locator(selector).boundingBox()
   assert(box)
   return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
  }
  const runThumb = await point('#thumb', 1)
  const actionThumb = await point('[data-key=ArrowDown]', 2)
  const jumpThumb = await point('#jumpKey', 3)
  const start = (...points) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points })
  const end = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 35000 })
  const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)

  async function store(name) {
   observations[name] = await read()
   writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
   return observations[name]
  }

  await start(runThumb)
  await start(runThumb, actionThumb)
  await at(22.3)
  await end()
  await start(runThumb)
  await at(25.05)
  await start(runThumb, jumpThumb)
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'roof' && item.used))
  const rooftop = await store('landed-on-rooftop')
  assert(rooftop.objects.some(item => item.k === 'shell' && item.label === 'alto' && item.used))
  assert.equal(rooftop.state.deaths, 0)

  await at(48.9)
  await start(runThumb, jumpThumb, actionThumb)
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'bomb' && item.used))
  const bomb = await store('defused-explota')
  assert.equal(bomb.state.deaths, 0)
  await end()

  await start(runThumb)
  await at(56.92)
  await start(runThumb, jumpThumb)
  await at(57.82)
  await start(runThumb, jumpThumb, actionThumb)
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'iron' && item.used))
  await end()
  const iron = await store('ground-pounded-iron')
  assert(iron.objects.some(item => item.k === 'stack' && item.used))
  await page.screenshot({ path: output + '-iron.png' })
  assert.deepEqual(errors, [])
 } catch (error) {
  observations.failure = { message: error.message, snapshot: await read().catch(() => null) }
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
