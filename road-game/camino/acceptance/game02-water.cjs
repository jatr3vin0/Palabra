const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(2)
 const output = path.join(__dirname, 'evidence', '02.03-04-' + build.slice(0, 8))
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
 async function toLogs() {
  await keys.down('w')
  await at(39)
  await keys.down('s')
  await at(43.6)
  await keys.up('s')
 }
 async function waitForSink(position, timer, deaths, name) {
  await at(position)
  await keys.up('w')
  const warning = await capture(name + '-warning', true)
  const log = warning.objects.find(item => item.k === 'sink' && item.z === timer.z)
  assert(log.timer > 0)
  await wait(deaths => window.readAcceptanceState().state.deaths > deaths, deaths)
  const drowned = await capture(name + '-sank', true)
  assert(drowned.state.flash.includes('tronco'))
  assert(Math.abs(drowned.state.t - log.timer) < .18)
  return { warning, drowned }
 }
 try {
  await toLogs()
  const normal = await waitForSink(46.55, { z: 49 }, 0, 'normal-log')
  assert(normal.warning.state.logTime > 1.75 && normal.warning.state.logTime <= 2)
  await toLogs()
  const quick = await waitForSink(55.55, { z: 58 }, 1, 'fast-log')
  assert(quick.warning.state.logTime > 1.05 && quick.warning.state.logTime < 1.45)

  await toLogs()
  await at(71.5)
  const entry = await capture('whirlpool-entry')
  assert.equal(entry.state.deaths, 2)
  await wait(() => window.readAcceptanceState().state.x >= 1.4)
  const drift = await capture('whirlpool-pulls-right')
  assert(drift.state.x > entry.state.x)
  await at(80.4)
  await page.waitForTimeout(600)
  const rocks = await capture('wrong-bank-rocks', true)
  assert(rocks.state.x > 0 && rocks.state.z < 81.2)
  await keys.down('a')
  await keys.press('s')
  await keys.press('s')
  await keys.press('s')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'bankSide').used)
  await keys.up('a')
  await keys.up('w')
  const escaped = await capture('orilla-escape', true)
  assert(escaped.state.x < -.65)
  assert(escaped.state.gold >= rocks.state.gold + 2)
  assert(escaped.speech.some(cue => cue.text.toLowerCase().includes('orilla')))
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
