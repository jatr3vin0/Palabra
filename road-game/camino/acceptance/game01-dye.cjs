const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1, { mobile: true })
 const output = path.join(__dirname, 'evidence', '01.06-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 45000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }

 try {
  await keys.down('w')
  await keys.down('s')
  await at(22.2)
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
  await at(88)
  await keys.up('s')
  await wait(() => window.readAcceptanceState().state.dye > 0)
  await keys.up('w')
  const dyed = await capture('red-dye-applied', true)
  assert(dyed.state.dyed > 19.5)
  await wait(() => window.readAcceptanceState().state.dye === 0)
  const dry = await capture('dye-dried', true)
  assert(Math.abs(dry.state.t - (dyed.state.t + dyed.state.dyed)) < .18)
  assert.equal(dry.state.check, dyed.state.check)
  assert(dry.state.z < 94)

  await keys.down('w')
  await wait(() => window.readAcceptanceState().state.dye > 0)
  await at(99)
  await keys.down('a')
  await wait(() => window.readAcceptanceState().state.x < -1.4)
  const wrong = await capture('azul-does-not-refresh', true)
  assert.equal(wrong.state.check, dry.state.check)
  assert(wrong.state.dyed < 20)
  await keys.up('a')
  await at(100.57)
  await page.waitForTimeout(2200)
  const noAction = await capture('run-only', true)
  if (noAction.state.check !== dry.state.check) {
   throw new Error('Run alone cleared the red line and refreshed the dye without Slide.')
  }
  await keys.up('w')
  const cdp = await page.context().newCDPSession(page)
  const buttonPoint = async (selector, id) => {
   const box = await page.locator(selector).boundingBox()
   return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
  }
  const runThumb = await buttonPoint('#thumb', 1)
  const slideThumb = await buttonPoint('[data-key=ArrowDown]', 2)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [runThumb] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [runThumb, slideThumb] })
  await wait(() => window.readAcceptanceState().state.check === 104)
  const red = await capture('slide-refreshes-rojo', true)
  assert(red.state.dyed > 19.5)
  await wait(() => window.readAcceptanceState().state.check === 118)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const redAgain = await capture('second-red-checkpoint', true)
  assert(redAgain.state.gold >= red.state.gold + 3)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
