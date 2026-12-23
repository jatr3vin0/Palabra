const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const edgeUntil = Number(process.argv[2] || 0)
const jump = process.argv[3] === 'jump'
const edge = process.argv[3] === 'edge'

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(2)
 const output = path.join(__dirname, 'evidence', '02.05-turtle-' + edgeUntil + '-' +
  (edge ? 'edge-' : jump ? 'jump-' : 'run-') + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, edgeUntil, jump, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }

 try {
  await keys.down('w')
  if (edgeUntil) {
   await at(10)
   await keys.down('a')
   await wait(() => window.readAcceptanceState().state.x < -1.4)
   await keys.up('a')
   await at(edgeUntil)
   await keys.down('d')
   await wait(() => window.readAcceptanceState().state.x >= -.4)
   await keys.up('d')
  }
  await at(39)
  await keys.down('s')
  await at(43.4)
  await keys.up('s')
  await at(71.5)
  await keys.down('a')
  await at(81.65)
  await keys.up('a')
  await keys.down('d')
  await wait(() => window.readAcceptanceState().state.x >= -.38)
  await keys.up('d')

  await at(83.5)
  await keys.up('w')
  await capture('phase-and-warning', true)
  await keys.down('w')
  await at(86.15)
  if (edge) {
   await keys.down('a')
   await wait(() => window.readAcceptanceState().state.x < -1.65)
   await keys.up('a')
  }
  if (jump) await keys.press('Space')
  await wait(() => {
   const state = window.readAcceptanceState()
   return state.state.deaths || state.objects.find(item => item.k === 'snap').used || state.state.z > 92
  })
  await keys.up('w')
  const outcome = await capture('contact-outcome', true)
  assert(outcome.speech.some(cue => cue.text === '¡cuidado!'))
  if(edge){
   assert(outcome.state.deaths === 0)
   assert(outcome.state.x < -1.65)
   assert(!outcome.objects.find(item => item.k === 'snap').used)
  }
  if (outcome.state.deaths) {
   assert(outcome.state.flash.startsWith('Tortuga'))
   assert.equal(outcome.state.check, 68)
  }
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
