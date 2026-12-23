const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1)
 const output = path.join(__dirname, 'evidence', '01.02-retest-' + build.slice(0, 8))
 const observations = {}
 const wait = expression => page.waitForFunction(
  expression, null, { timeout: 30000 }
 )
 const keyboard = page.keyboard
 async function capture(name) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }
 async function restart() {
  await page.locator('#pause').click()
  await page.locator('#retry').click()
  await wait(() => window.readAcceptanceState().state.z < 1)
 }
 async function clearCratesAndStone() {
  await keyboard.down('w')
  await keyboard.down('s')
  await wait(() => window.readAcceptanceState().state.z >= 22.2)
  await keyboard.up('s')
 }

 try {
  await clearCratesAndStone()
  await wait(() => window.readAcceptanceState().state.deaths > 0)
  await keyboard.up('w')
  assert.equal((await capture('ground-contact')).state.deaths, 1)
  await restart()

  await clearCratesAndStone()
  await keyboard.down('a')
  await wait(() => window.readAcceptanceState().state.x < -1.55)
  await keyboard.up('a')
  await wait(() => window.readAcceptanceState().state.z >= 25.05)
  await keyboard.press('Space')
  await wait(() => window.readAcceptanceState().objects.some(
   item => item.k === 'shell' && item.label === 'rebota' && item.used
  ))
  await keyboard.up('w')
  const normal = await capture('normal-shell-flip')
  await wait(() => window.readAcceptanceState().state.y === 0)
  await restart()

  await clearCratesAndStone()
  await wait(() => window.readAcceptanceState().state.z >= 25.05)
  await keyboard.press('Space')
  await wait(() => window.readAcceptanceState().objects.some(
   item => item.k === 'shell' && item.label === 'alto' && item.used
  ))
  const high = await read()
  observations['alto-shell-flip'] = high
  assert(high.speech.some(cue => cue.text === 'alto' && cue.language.startsWith('es')))
  // Ascending peaks are monitored on rendered animation frames, without stepping
  // the game or changing the original timing.
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'roof' && item.used))
  await keyboard.up('w')
  const roof = await capture('rooftop-shortcut')
  assert(roof.state.z > 34)
  const motion = await page.evaluate(() => window.readAcceptanceMotion())
  const normalArc = motion.filter(frame => frame.normal && !frame.alto)
  const highArc = motion.filter(frame => frame.alto && !frame.rooftop)
  const normalHeight = Math.max(...normalArc.map(frame => frame.y))
  const highHeight = Math.max(...highArc.map(frame => frame.y))
  const landing = motion.find(frame => frame.rooftop)
  writeFileSync(output + '-motion.json', JSON.stringify({
   build, normalHeight, highHeight, landing, motion
  }, null, 2))
  assert(normalHeight > 2.4 && highHeight > 4.9)
  assert(Math.abs((highHeight - .6) / (normalHeight - .6) - 2) <= 0.10, 'Alto must reach twice the height')
  assert(landing && landing.z >= 33 && landing.z <= 38)
  assert.equal(landing.y, 3.6)
  assert.equal(landing.v, 0)
  assert.equal(landing.gold - high.state.gold, 4)
  assert.equal(landing.flash, 'Atajo +4')
  assert(normal.state.x < -1.55)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  const motion = await page.evaluate(() => window.readAcceptanceMotion()).catch(() => [])
  writeFileSync(output + '-diagnostic.json', JSON.stringify({ build, motion, failure: error.message }, null, 2))
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
