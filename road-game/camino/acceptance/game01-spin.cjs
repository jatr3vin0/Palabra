const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const evidence = path.join(__dirname, 'evidence', '01.01-initial')

async function run() {
 const runName = process.env.CAMINO_FALLBACK_RENDERER ? '-fallback' : '-webgl'
 const { browser, page, read, errors, build } = await openChallenge(1)
 const observations = []
 async function waitFor(predicate) {
  let snapshot
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
   snapshot = await read()
   if (predicate(snapshot)) return snapshot
   await page.waitForTimeout(24)
  }
  throw new Error('Required observation did not occur. Last position ' + snapshot.state.z)
 }
 async function record(name, snapshot, capture = false) {
  observations.push({ name, snapshot, errors: [...errors] })
  writeFileSync(evidence + runName + '.json', JSON.stringify({ build, observations }, null, 2))
  if (capture) await page.screenshot({ path: evidence + runName + '-' + name + '.png' })
 }
 try {
  await record('start', await read())
  await page.keyboard.down('w')
  const blocked = await waitFor(({ state }) => state.z >= 13.92)
  await page.waitForTimeout(400)
  const still = await read()
  assert(Math.abs(still.state.z - blocked.state.z) < 0.12)
  assert.equal(still.state.gold, blocked.state.gold)
  assert.equal(still.objects.filter(item => item.z === 15 && item.used).length, 0)
  await page.keyboard.up('w')
  await record('blocked-by-crate', still, true)
  await page.keyboard.down('s')
  await page.keyboard.down('w')
  const broken = await waitFor(({ objects }) => objects.find(item => item.z === 15 && item.x === 0)?.used)
  await page.keyboard.up('w')
  await page.keyboard.up('s')
  const firstSpin = await read()
  await page.keyboard.press('s')
  const repeated = await read()
  assert(firstSpin.state.cool > 0)
  assert(repeated.state.cool <= firstSpin.state.cool)
  assert(repeated.state.spin <= firstSpin.state.spin)
  await record('press-during-cooldown', repeated)
  await record('ordinary-spin', broken, true)
  await page.keyboard.down('w')
  await waitFor(({ state }) => state.z > 20.88)
  await page.keyboard.up('w')
  await record('blocked-by-stone', await read(), true)
  await page.keyboard.down('s')
  await page.keyboard.down('w')
  const deflected = await waitFor(({ objects }) => objects.find(item => item.k === 'rock')?.used)
  await page.keyboard.up('w')
  await page.keyboard.up('s')
  assert(deflected.state.deflect > 0)
  assert.equal(deflected.state.gold, still.state.gold + 3)
  await record('deflected-stone', deflected, true)

  await page.locator('#pause').click()
  await page.locator('#retry').click()
  if (await page.locator('#start').isVisible()) await page.locator('#start').click()
  await waitFor(({ state }) => state.z < 1)
  await page.keyboard.down('w')
  await waitFor(({ state }) => state.z >= 8 && state.z < 9)
  await page.keyboard.down('s')
  const charged = await waitFor(({ state }) => state.double)
  assert(charged.speech.some(cue => cue.text === 'gira' && cue.language.startsWith('es')))
  await record('gira-sign-charged', charged)
  const cleared = await waitFor(({ objects }) => objects.filter(item => item.z === 15 && item.used).length === 3)
  await page.keyboard.up('s')
  await page.keyboard.up('w')
  assert.equal(cleared.state.gold, 3)
  await record('double-spin-three-crates', cleared, true)
  assert.deepEqual(errors, [])
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
