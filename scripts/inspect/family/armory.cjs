// Inspect a fresh player's reachable next action, in both orientations.
// Open the component via the same QA menu as ui-audit. No travel or rewards.
const { phone, go, shot } = require('./phone.cjs')
const assert = require('node:assert/strict')
async function check(age) {
  const dir = process.argv[2]
  const { page: p, browser, size } = await phone(age, dir)
  try {
    await go(p)
    await p.locator('[data-pilgrim=girl]').last().tap()
    await p.locator('.pal-title .pal-next').last().tap()
    for (const w of ['derecha', 'izquierda', 'salta', 'abre']) {
      const b = p.locator('[data-meet=basics][data-now="' + w + '"] [aria-label="' + w + '"]').last()
      await b.waitFor({ timeout: 11000 })
      await p.waitForTimeout(600)
      await b.tap()
    }
    await p.waitForSelector('[data-word]', { timeout: 15000 })
    await p.waitForTimeout(900)
    await p.locator('[data-meet] [aria-label=Salir]').last().tap()
    await p.waitForTimeout(1350)
    const state = () =>
      p.evaluate(() => {
        const s = window.__quest.save()
        return [s.coins, s.route, s.gear, s.stage]
      })
    const before = await state()
    for (const wide of [false, true]) {
      await p.setViewportSize(size(wide))
      await p.waitForTimeout(550)
      await p.locator('[aria-label=Armadura]').last().tap()
      const prefix = dir + '/' + age + (wide ? '-l' : '-p')
      await p.locator('[data-armory]').waitFor()
      await p.waitForTimeout(1300)
      await shot(p, prefix)
      const a = p.locator('[data-armory]')
      if (!process.env.BEFORE) await a.locator('[data-next-picture="gateopen"]').waitFor()
      for (const piece of ['belt', 'breastplate', 'sword', 'helmet', 'shield', 'shoes']) {
        const button = a.locator('[data-slot=' + piece + ']')
        await button.tap()
        await p.waitForTimeout(230)
        if (piece === 'belt') await shot(p, prefix + '-belt')
        if (!process.env.BEFORE) {
          const r = await a.locator('[data-next-picture]').evaluate((b) => {
            const rect = b.getBoundingClientRect()
            return [
              rect.top >= 0,
              rect.bottom <= innerHeight + 1,
              rect.left >= 0,
              rect.right <= innerWidth + 1,
              b.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
            ]
          })
          assert(r.every(Boolean), age + ' ' + piece + ' ' + r)
        }
      }
      if (process.env.BEFORE) await a.locator('[data-close]').tap()
      else await a.locator('[data-next-picture]').tap()
      await p.waitForTimeout(700)
      assert.equal(await a.count(), 0)
      assert.deepEqual(await state(), before)
      console.log('PASS', age, wide)
    }
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const age of ['6', '8', 'adult']) await check(age)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
