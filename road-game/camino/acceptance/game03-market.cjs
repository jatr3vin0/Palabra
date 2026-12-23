const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(3, { mobile: true })
 const output = path.join(__dirname, 'evidence', '03.01-03-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 25000 })
 const state = async () => (await read()).state
 async function moveTo(x) {
  const initial = (await state()).x
  if(Math.abs(initial-x)<.12)return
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
 async function reset() {
  await page.locator('#pause').click()
  await page.locator('#retry').click()
  await wait(() => window.readAcceptanceState().state.x < 1)
 }
 async function action() {
  await page.locator('[data-key=ArrowDown]').tap()
 }
 async function jumpHeight() {
  const before = await state()
  await keys.press('Space')
  await wait(() => window.readAcceptanceState().state.y > 0)
  await wait(() => window.readAcceptanceState().state.y === 0)
  const after = await state()
  const motion = await page.evaluate(() => window.readAcceptanceMotion())
  return Math.max(...motion.filter(frame => frame.t > before.t && frame.t <= after.t).map(frame => frame.y))
 }

 try {
  await moveTo(4)
  await action()
  assert.equal((await state()).carry, 'pot')
  await action()
  await wait(() => window.readAcceptanceState().state.msg.includes('barril'))
  const pot = await capture('light-pot-does-not-break-oven', true)
  assert(!pot.state.gate)

  await reset()
  await moveTo(2)
  await action()
  assert.equal((await state()).carry, 'barrel')
  await action()
  await wait(() => window.readAcceptanceState().state.gate)
  const heavy = await capture('heavy-barrel-breaks-oven', true)
  assert(heavy.state.gold > 0)

  await moveTo(8)
  await action()
  const loaded = await capture('water-bucket-carried')
  assert.equal(loaded.state.carry, 'jug')
  const low = await jumpHeight()
  await action()
  const down = await capture('water-bucket-set-down', true)
  assert(!down.state.carry && down.objects.find(item => item.k === 'jug' && !item.taken))
  const high = await jumpHeight()
  observations['compared-jump-heights'] = { loaded: low, empty: high }
  assert(low > .4 && high > low * 1.9)
  await moveTo(4)
  await action()
  assert.equal((await state()).carry, 'pot')
  await keys.down('d')
  await wait(() => window.readAcceptanceState().state.x >= 4.35)
  await keys.up('d')
  await action()
  await wait(() => window.readAcceptanceState().state.stun > 0)
  const stunned = await capture('light-pot-stuns-enemy', true)
  assert(stunned.state.stun > 0)

  await moveTo(8)
  await action()
  const retrieved = await capture('retrieved-water-after-fight')
  assert.equal(retrieved.state.carry, 'jug')
  await moveTo(9.8)
  await action()
  await wait(() => window.readAcceptanceState().state.fire.length === 0)
  await moveTo(12)
  await action()
  await action()
  const activated = await capture('dug-up-key-and-woke-guard')
  assert.equal(activated.state.carry, 'key')
  await moveTo(15.4)
  await action()
  const dropped = await capture('key-dropped-guard-pauses', true)
  assert(!dropped.state.carry)
  await page.waitForTimeout(450)
  assert.equal((await state()).ghost, dropped.state.ghost)
  await action()
  await moveTo(20.65)
  await action()
  const unlocked = await capture('door-unlocked-guard-stops', true)
  assert(unlocked.state.door && !unlocked.state.carry)
  await page.waitForTimeout(300)
  assert.equal((await state()).ghost, unlocked.state.ghost)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
