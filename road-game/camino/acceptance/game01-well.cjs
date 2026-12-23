const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1, { mobile: true })
 const output = path.join(__dirname, 'evidence', '01.04-05-' + build.slice(0, 8))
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
 async function fromStartToPunto() {
  await keys.down('w')
  await keys.down('s')
  await at(22.3)
  await keys.up('s')
  await at(25.05)
  await keys.press('Space')
  await at(48.9)
  await keys.press('s')
  await at(56.92)
  await keys.press('Space')
  await at(57.82)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'iron').used)
  await keys.down('s')
  await at(67)
  await keys.up('s')
 }
 try {
  await fromStartToPunto()
  await at(77.5)
  await keys.up('w')
  const walk = await capture('walking-keeps-duro-shut', true)
  assert(!walk.state.tunnel && !walk.objects.find(item => item.k === 'well').used)
  await page.locator('#pause').click()
  await page.locator('#retry').click()

  await fromStartToPunto()
  await at(74.53)
  await keys.press('Space')
  await at(75.36)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().state.wellOpening > 0)
  await keys.up('w')
  const opening = await capture('duro-slab-breaks', true)
  assert(opening.objects.find(item => item.k === 'well').used)
  assert(opening.state.flash === '¡Losa rota!')
  await wait(() => window.readAcceptanceState().state.tunnel)
  const well = await capture('duro-pound-opens-well', true)
  assert(well.objects.find(item => item.k === 'well').used)
  assert(well.speech.some(cue => cue.text === 'duro'))

  await keys.down('a')
  await wait(() => !window.readAcceptanceState().state.tunnel)
  await keys.up('a')
  const behind = await capture('entrada-goes-behind', true)
  assert(behind.state.z >= 68 && behind.state.z < 74)

  await keys.down('w')
  await keys.down('a')
  await wait(() => window.readAcceptanceState().state.x < -1.5)
  await keys.up('a')
  await wait(() => window.readAcceptanceState().state.tunnel)
  await keys.up('w')
  const pit = await capture('unmarked-pit', true)
  assert(pit.objects.find(item => item.k === 'pit' && !item.label).used)
  const cdp = await page.context().newCDPSession(page)
  const thumb = await page.locator('#thumb').boundingBox()
  const jump = await page.locator('#jumpKey').boundingBox()
  const right = { x: thumb.x + thumb.width * .84, y: thumb.y + thumb.height / 2, id: 1 }
  const jumpButton = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 2 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right] })
  await wait(() => window.readAcceptanceState().state.tx >= 4.8)
  await page.waitForTimeout(600)
  const wall = await capture('tunnel-crossing-needs-jump')
  assert.equal(wall.state.tx, 5)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right, jumpButton] })
  await wait(() => !window.readAcceptanceState().state.tunnel)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const ahead = await capture('salida-goes-ahead', true)
  assert(ahead.state.z >= 84 && ahead.state.z < 86)
  assert.equal(ahead.state.gold - pit.state.gold, 6)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
