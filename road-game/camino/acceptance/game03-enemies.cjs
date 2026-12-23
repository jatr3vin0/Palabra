const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(3, { mobile: true })
 const output = path.join(__dirname, 'evidence', '03.01-03-enemies-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 25000 })
 async function moveTo(x) {
  const initial = (await read()).state.x
  const direction = initial < x ? 'd' : 'a'
  await keys.down(direction)
  await wait(({ x, direction }) => {
   const position = window.readAcceptanceState().state.x
   return direction === 'd' ? position >= x : position <= x
  }, { x, direction })
  await keys.up(direction)
 }
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }
 const action = () => page.locator('[data-key=ArrowDown]').tap()

 try {
  await moveTo(2)
  await action()
  await action()
  await wait(() => window.readAcceptanceState().state.gate)
  await moveTo(8)
  await action()
  await moveTo(9.8)
  // Let the oven-rescue bonus window elapse so this trial has no shield.
  await wait(() => {
   const s = window.readAcceptanceState().state
   return s.t - s.ovenTime > 6.1
  })
  await action()
  await wait(() => window.readAcceptanceState().state.fire.length === 0)
  await moveTo(12)
  await action()
  await action()
  await wait(() => window.readAcceptanceState().state.carry === 'key')
  const key = await capture('key-guard-pursues-idle-player')
  await wait(() => window.readAcceptanceState().state.carry !== 'key')
  const hit = await capture('guard-contact-drops-key', true)
  assert(hit.state.msg.includes('Guardián'))
  assert(hit.state.gold === key.state.gold - 1)
  assert(hit.objects.some(item => item.k === 'key' && !item.taken))
  await moveTo(hit.objects.find(item => item.k === 'key' && !item.taken).x)
  await action()
  assert.equal((await read()).state.carry, 'key')
  await moveTo(20.65)
  await action()
  assert((await read()).state.door)

  await moveTo(17)
  await wait(() => {
   const view = window.readAcceptanceState()
   return Math.abs(view.vendor-view.state.x) < .28
  })
  await action()
  const carried = await capture('enemy-picked-up', true)
  assert.equal(carried.state.carry, 'guard')
  await action()
  await wait(()=>{const s=window.readAcceptanceState().state
   return s.shot==='guard'&&Math.abs(s.sx-s.x)>2})
  await capture('enemy-flies-away-from-player',true)
  await page.waitForTimeout(400)
  await capture('enemy-released')
  const motion = await page.evaluate(() => window.readAcceptanceMotion())
  const flight = motion.filter(frame => frame.t >= carried.state.t && frame.shot === 'guard')
  writeFileSync(output + '-throw.json', JSON.stringify({ build, from: carried.state.x, flight }, null, 2))
  assert(flight.some(frame => Math.abs(frame.shotX - carried.state.x) >= 2),
   'Releasing the enemy did not produce a visible throw away from the player.')
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
