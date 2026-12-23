const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

const scenario = process.argv[2] || 'clean'
assert(['clean', 'slow', 'low-log-miss', 'high-log-miss'].includes(scenario))

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(2, { mobile: true })
 const output = path.join(__dirname, 'evidence', '02.05-10-' + scenario + '-' + build.slice(0, 8))
 const observations = {}
 const keys = page.keyboard
 const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 40000 })
 const at = z => wait(z => window.readAcceptanceState().state.z >= z, z)
 async function capture(name, screenshot = false) {
  observations[name] = await read()
  writeFileSync(output + '.json', JSON.stringify({ build, scenario, observations, errors }, null, 2))
  if (screenshot) await page.screenshot({ path: output + '-' + name + '.png' })
  return observations[name]
 }

 async function steerTo(direction, x) {
  await keys.down(direction)
  await wait(({ direction, x }) => {
   const position = window.readAcceptanceState().state.x
   return direction === 'a' ? position <= x : position >= x
  }, { direction, x })
  await keys.up(direction)
 }

 try {
  await keys.down('w')
  if (scenario === 'slow') {
   await at(5)
   const centerStart = await capture('center-channel-start')
   await at(9.6)
   const centerEnd = await capture('center-channel-end', true)
   await steerTo('a', -1.4)
   await at(13)
   const edgeStart = await capture('edge-channel-start')
   await at(21)
   const edgeEnd = await capture('edge-channel-end', true)
   const speed = (a, b) => (b.state.z - a.state.z) / (b.state.elapsed - a.state.elapsed)
   assert(speed(centerStart, centerEnd) > speed(edgeStart, edgeEnd) * 1.5)
   assert(edgeEnd.state.gold > centerEnd.state.gold)
   await steerTo('d', -.38)
  }
  await at(39)
  await keys.down('s')
  await at(43.4)
  await keys.up('s')
  await at(71.5)
  await keys.down('a')
  await at(81.65)
  await keys.up('a')
  await steerTo('d', -.4)
  await at(87.65)
  await capture('snapping-turtle-approach', true)
  // Jumping over it is an ordinary safety choice in this run. The isolated
  // turtle case exercises closed-shell contact versus the open snap.
  await keys.press('Space')
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'bread').used)
  const bread = await capture('basket-refills-to-two', true)
  assert.equal(bread.state.crumbs, 2)

  await at(104.2)
  await page.waitForTimeout(650)
  const blocked = await capture('duck-blocks-unfed', true)
  assert(blocked.state.z < 105 && blocked.state.crumbs === 2)
  assert(!blocked.objects.find(item => item.k === 'duck').used)
  await page.locator('#feed').tap()
  await wait(() => window.readAcceptanceState().state.crumbs === 1)
  await capture('first-crumb-feeds-first-duck', true)
  await at(111.2)
  await page.locator('#feed').tap()
  await wait(() => window.readAcceptanceState().state.saved >= 0 &&
   window.readAcceptanceState().objects.filter(item => item.k === 'duck' && item.used).length === 2)
  const fed = await capture('second-crumb-feeds-second-duck', true)
  assert.equal(fed.state.crumbs, 0)
  assert(fed.state.gold >= blocked.state.gold + 4)

  const clock = await wait(() => {
   const state = window.readAcceptanceState()
   return state.objects.find(item => item.k === 'time').used ? state.state.elapsed : false
  })
  const frozenValue = await clock.jsonValue()
  await capture('time-crate-frozen', true)
  await at(126)
  const frozen = await capture('clock-stays-still-while-raft-moves')
  assert(Math.abs(frozen.state.elapsed - frozenValue) < .15)
  await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'lift').used)
  const raised = await capture('geyser-lifts-raft')
  const approachToLift = await page.evaluate(() => window.readAcceptanceMotion())
  const observedLiftFrames = approachToLift.filter(frame => frame.z >= 129 && frame.z <= 131)
  writeFileSync(output + '-lift.json', JSON.stringify({ build, observedLiftFrames }, null, 2))
  assert(raised.state.v > 0 || raised.state.y > 0)
  if(scenario === 'slow'){
   // This branch isolates the time penalty and wrong final log actions.
   // The clean branch separately requires the timed treasure route.
   await at(140)
  }else{
   await steerTo('d', 1.2)
   await wait(() => window.readAcceptanceState().objects.find(item => item.k === 'treasure').used)
   const treasure = await capture('treasure-alcove-reward', true)
   assert(treasure.state.gold >= raised.state.gold + 8)
   await steerTo('a', .38)
  }
  await at(148.5)
  if (scenario === 'slow') {
   await wait(deaths => window.readAcceptanceState().state.deaths > deaths, bread.state.deaths)
   const low = await capture('under-log-miss-and-recovery', true)
   assert(low.state.flash.includes('Agáchate') && low.state.check === 143)
   await at(148.5)
   await keys.down('s')
   await at(154)
   await keys.up('s')
   await wait(deaths => window.readAcceptanceState().state.deaths > deaths, low.state.deaths)
   const high = await capture('over-log-miss-and-recovery', true)
   assert(high.state.flash.includes('Salta') && high.state.check === 143)
   await at(148.5)
   await keys.down('s')
   await at(154)
   await keys.up('s')
   await at(158.7)
   await keys.press('Space')
   await at(167.6)
   await wait(deaths => window.readAcceptanceState().state.deaths > deaths, high.state.deaths)
   const secondLow = await capture('second-low-log-miss-uses-more-time')
   assert(secondLow.state.flash.includes('Agáchate') && secondLow.state.check === 143)
   await at(148.5)
  }
  if (scenario !== 'low-log-miss') await keys.down('s')
  if (scenario === 'low-log-miss') {
   await wait(deaths => window.readAcceptanceState().state.deaths > deaths, bread.state.deaths)
   await keys.up('w')
   const miss = await capture('under-log-miss-and-recovery', true)
   assert(miss.state.flash.includes('Agáchate'))
   assert.equal(miss.state.check, 143)
   return
  }
  await at(154)
  await keys.up('s')
  await at(158.7)
  if (scenario === 'high-log-miss') {
   await wait(deaths => window.readAcceptanceState().state.deaths > deaths, bread.state.deaths)
   await keys.up('w')
   const miss = await capture('over-log-miss-and-recovery', true)
   assert(miss.state.flash.includes('Salta'))
   assert.equal(miss.state.check, 143)
   return
  }
  await keys.press('Space')
  await at(168)
  await keys.down('s')
  await at(174)
  await keys.up('s')
  await at(178.7)
  await keys.press('Space')
  await at(186)
  const final = await capture('passed-final-four-logs', true)
  assert.equal(final.objects.filter(item => item.z >= 150 && ['branch', 'ducklow'].includes(item.k) && item.used).length, 4)
  assert(final.speech.some(cue => cue.text === 'debajo'))
  assert(final.speech.some(cue => cue.text === 'encima'))
  assert(scenario === 'slow' ? final.state.elapsed >= 36 : final.state.elapsed < 36)
  const motion = await page.evaluate(() => window.readAcceptanceMotion())
  const freezeStart = motion.findIndex(frame => frame.freeze > 0)
  const frozenStart = motion[freezeStart]
  const frozenEnd = motion.slice(freezeStart + 1).find(frame => frame.freeze <= 0)
  assert(frozenStart && frozenEnd && Math.abs(frozenEnd.t - frozenStart.t - 3) < .14)
  assert(Math.abs(frozenEnd.elapsed - frozenStart.elapsed) < .04)
  const liftFrames = motion.filter(frame => frame.z >= 129 && frame.z <= 131)
  writeFileSync(output + '-timing.json', JSON.stringify({
   build, frozenStart, frozenEnd, liftFrames
  }, null, 2))
  await wait(() => !window.readAcceptanceState().inChallenge)
  await keys.up('w')
  const finish = await capture('finished', true)
  assert.equal(finish.game.shards, scenario === 'slow' ? 0 : 1)
  assert.deepEqual(errors, [])
 } catch (error) {
  await capture('last-frame').catch(() => {})
  throw error
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
