const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1)
 const output = path.join(__dirname, 'evidence', '01.03-initial')
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)

 async function capture(name, screenshot = false) {
  const snapshot = await read()
  observations[name] = snapshot
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return snapshot
 }

 try {
  await keys.down('w')
  await keys.down('s')
  await at(22.2)
  await keys.up('s')
  await at(25.05)
  await keys.press('Space')
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'roof' && item.used))
  await capture('wood-cleared-and-roof-reached')
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'bounce' && item.used))
  await capture('bounce-crate-launch')
  await at(45)
  const warning = await capture('explota-announced')
  assert(warning.speech.some(cue => cue.text.startsWith('¡Explota!')))
  await wait(() => window.readAcceptanceState().state.fuse > 0)
  const fuse = await capture('fuse-start')
  assert(fuse.state.fuse > 2.5 && fuse.state.fuse <= 3)
  await at(49.58)
  await capture('bomb-blocks-running', true)
  await wait(() => window.readAcceptanceState().state.deaths > 0)
  await keys.up('w')
  const failed = await capture('bomb-hit-and-recovery', true)
  assert.equal(failed.state.check, 38)
  assert(failed.state.z >= 38 && failed.state.z < 41)
  assert(failed.state.flash.includes('Bomba'))
  const motion = await page.evaluate(() => window.readAcceptanceMotion())
  const lit = motion.find(frame => frame.fuse > 0)
  const impact = motion.find(frame => frame.deaths === 1)
  const labels = new Set(motion.filter(frame => frame.fuse > 0).map(frame => Math.ceil(frame.fuse)))
  writeFileSync(output + '-fuse.json', JSON.stringify({ build, lit, impact, motion }, null, 2))
  assert.deepEqual([...labels], [3, 2, 1])
  assert(Math.abs(impact.t - lit.t - 3) < .16)

  await keys.down('w')
  await at(48.9)
  await keys.down('s')
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'bomb' && item.used))
  await keys.up('s')
  const disarmed = await capture('bomb-defused', true)
  assert.equal(disarmed.state.deaths, 1)
  assert(disarmed.state.gold >= failed.state.gold + 5)

  await at(56.93)
  await keys.down('s')
  await page.waitForTimeout(400)
  await keys.up('s')
  const iron = await capture('iron-resists-spin', true)
  assert.equal(iron.objects.find(item => item.k === 'iron').used, false)
  await keys.press('Space')
  await at(57.82)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().objects.some(item => item.k === 'iron' && item.used))
  await keys.up('w')
  const crushed = await capture('iron-breaks-under-ground-pound', true)
  assert(crushed.objects.find(item => item.k === 'stack').used)
  assert.equal(crushed.state.gold, iron.state.gold + 3)
  assert.deepEqual(errors, [])
 } finally {
  await browser.close()
 }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
