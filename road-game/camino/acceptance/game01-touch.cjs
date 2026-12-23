const { openChallenge } = require('./browser.cjs')
const { writeFileSync } = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

async function run() {
 const { browser, page, read, errors, build } = await openChallenge(1, { mobile: true })
 const output = path.join(__dirname, 'evidence', '01.01-touch')
 try {
  const cdp = await page.context().newCDPSession(page)
  async function position(selector, id) {
   const box = await page.locator(selector).boundingBox()
   assert(box)
   return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
  }
  const runThumb = await position('#thumb', 1)
  const actionThumb = await position('[data-key=ArrowDown]', 2)
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const start = await read()
  await send('touchStart', [runThumb])
  await page.waitForFunction(() => window.readAcceptanceState().state.z >= 8, null, { timeout: 30000 })
  await send('touchStart', [runThumb, actionThumb])
  await page.waitForFunction(() => window.readAcceptanceState().objects.filter(
   item => item.z === 15 && item.used).length === 3, null, { timeout: 30000 })
  const cleared = await read()
  await send('touchEnd', [])
  const stopped = await read()
  await page.waitForTimeout(600)
  const final = await read()
  assert.equal(start.state.gold, 0)
  assert.equal(cleared.state.gold, 3)
  assert.equal(final.state.z, stopped.state.z)
  assert.deepEqual(errors, [])
  await page.screenshot({ path: output + '.png' })
  writeFileSync(output + '.json', JSON.stringify({ build, start, cleared, stopped, final }, null, 2))
 } finally {
  await browser.close()
 }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
