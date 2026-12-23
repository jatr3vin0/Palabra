const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const option = process.argv[2] || 'clean'
assert(['clean', 'miss-row', 'death', 'miss-bank', 'dynamics', 'visual-chase', 'touch-chase'].includes(option))

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1, { mobile: option === 'touch-chase' })
 const output = path.join(__dirname, 'evidence', '01.07-10-' + option + '-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, option, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }
 try {
  await keys.down('w')
  if (option === 'miss-row') {
   await at(13.9)
   await keys.press('s')
   await at(20.9)
  }
  await keys.down('s')
  await at(22.3)
  await keys.up('s')
  const row = await capture('opening-crate-row')
  const opening = row.objects.filter(item => item.z === 15 && item.used).length
  assert.equal(opening, option === 'miss-row' ? 1 : 3)
  await at(25.05)
  await keys.press('Space')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'roof').used)
  await capture('rooftop')
  await at(48.9)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'bomb').used)
  const bomb = await capture('bomb-passed')
  assert.equal(bomb.state.deaths, 0, 'The route to the gem branch must have no prior death')
  await at(56.92)
  await keys.press('Space')
  await at(57.82)
  await keys.press('s')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'iron').used)
  await keys.down('s')
  await at(68)
  await capture('after-first-punto', true)
  await at(88)
  await keys.up('s')
  await at(99)
  await keys.down('s')
  await wait(() => window.readAcceptanceState().state.check === 118)
  await keys.up('s')
  await at(option === 'miss-bank' ? 125.4 : 117.3)
  await keys.down('d')
  await wait(() => window.readAcceptanceState().state.x >= -.45)
  await keys.up('d')
  if (option === 'miss-bank') {
   const bypass = await capture('bypassed-punto')
   assert.equal(bypass.state.check, 118)
   assert(!bypass.objects.find(item => item.z === 124).used)
   await wait(() => window.readAcceptanceState().state.deaths === 1)
   await keys.up('w')
   const returned = await capture('bypassed-punto-recovery', true)
   assert(returned.state.z >= 118 && returned.state.z < 120)
   assert.equal(returned.state.check, 118)
   return
  }
  await at(121)
  await keys.down('s')
  await wait(() => window.readAcceptanceState().state.check === 125)
  const bank = await capture('punto-banks-coins', true)
  assert.equal(bank.state.deaths, 0)
  assert.equal(bank.state.gold, bank.state.bank)

  if (option === 'touch-chase') {
   await keys.up('w')
   await keys.up('s')
   const cdp = await page.context().newCDPSession(page)
   const point = async (selector, id) => {
    const box = await page.locator(selector).boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
   }
   const run = await point('#thumb', 1)
   const slide = await point('[data-key=ArrowDown]', 2)
   const jump = await point('#jumpKey', 3)
   const down = (...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints })
   const up = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
   await down(run)
   await down(run, slide)
   await at(136.4)
   const takeoff = await capture('touch-slide-takeoff')
   assert(takeoff.state.momentum > 1.1)
   await up()
   await down(run)
   await down(run, jump)
   await at(142.5)
   await up()
   const landed = await capture('touch-jump-clears-gap', true)
   assert.equal(landed.state.deaths, 0)
   assert(landed.state.momentum > 1.1)
   assert.deepEqual(errors, [])
   return
  }

  async function crossFirstGap() {
   await at(134)
   const ramp = await capture('rapido-ramp')
   assert(ramp.state.momentum > 0)
   assert(ramp.state.boost > 0)
   await at(option === 'visual-chase' ? 132.3 : 134.7)
   await keys.up('w')
   await keys.up('s')
   await capture('chase-approaches-gap', true)
   await keys.down('w')
   await keys.down('s')
   await at(136.4)
   await keys.press('Space')
   await at(142.4)
   const gap = await capture('slide-jump-clears-first-gap')
   assert(gap.state.z >= 142.4)
  }
  if (option === 'dynamics') {
   await keys.up('s')
   await at(127.2)
   await keys.down('a')
   await wait(() => window.readAcceptanceState().state.x < -1.55)
   await keys.up('a')
   await wait(() => window.readAcceptanceState().state.deaths === 1)
   await keys.up('w')
   const caught = await capture('cart-catches-slow-pilgrim', true)
   assert(caught.state.flash.startsWith('Carro'))
   assert.equal(caught.state.check, 125)

   await keys.down('w')
   await keys.down('s')
   await at(129.18)
   await keys.down('a')
   await wait(() => window.readAcceptanceState().state.boost > 0)
   const beforeMud = await capture('sliding-and-ramp-build-momentum')
   assert(beforeMud.state.momentum > 0)
   await wait(() => window.readAcceptanceState().state.x < -1.55)
   await keys.up('a')
   await wait(() => window.readAcceptanceState().state.slow > 0)
   const mud = await capture('lento-cancels-momentum-and-boost', true)
   assert.equal(mud.state.momentum, 0)
   assert(mud.state.boost <= 0, 'Mud must remove the active speed boost')
   await wait(() => window.readAcceptanceState().state.deaths === 2)

   await keys.up('s')
   await at(136.4)
   await keys.press('Space')
   const plain = await capture('ordinary-jump-launched')
   assert(plain.state.momentum <= 0.01)
   await wait(() => window.readAcceptanceState().state.deaths === 3)
   await keys.up('w')
   const missed = await capture('ordinary-jump-fails-gap', true)
   assert.equal(missed.state.check, 125)
   assert(missed.state.flash.startsWith('Hueco'))
   await keys.down('w')
   await keys.down('s')
   await crossFirstGap()
   await keys.up('w')
   await keys.up('s')
   assert.deepEqual(errors, [])
   return
  }
  await crossFirstGap()
  if (option === 'visual-chase') {
   await keys.up('w')
   await keys.up('s')
   assert.deepEqual(errors, [])
   return
  }

  if (option === 'death') {
   // Skip the airborne feather. Its legitimate third-feather shield would
   // prevent the planned death. The rolling stone can also earn unbanked coins.
   await at(155.5)
   await wait(() => window.readAcceptanceState().state.gold > window.readAcceptanceState().state.bank)
   const extra = await capture('earned-unbanked-coins')
   assert(extra.state.gold > bank.state.bank)
   await at(162)
   await wait(() => window.readAcceptanceState().state.deaths === 1)
   await keys.up('w')
   await keys.up('s')
   const retry = await capture('death-returns-to-punto', true)
   assert(retry.state.z >= 125 && retry.state.z < 127)
   assert.equal(retry.state.gold, bank.state.bank)
   await keys.down('w')
   await keys.down('s')
   await crossFirstGap()
  }

  await at(167)
  await keys.press('Space')
  await at(174)
  await capture('slide-jump-clears-second-gap')
  await at(185)
  const beforeFinish = await capture('all-crates-before-finish')
  const unbroken = beforeFinish.objects.filter(item => ['wood','bounce','bomb','iron','stack','bank'].includes(item.k) && !item.used)
  assert.equal(unbroken.length, option === 'miss-row' ? 2 : 0)
  assert.equal(beforeFinish.state.deaths, option === 'death' ? 1 : 0)
  await wait(() => !window.readAcceptanceState().inChallenge)
  await keys.up('w')
  await keys.up('s')
  const result = await capture('challenge-finished', true)
  assert.equal(result.game.shards, option === 'clean' ? 1 : 0)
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
