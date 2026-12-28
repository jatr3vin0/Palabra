// Real win as the first hero, a second child, cold re-entry in both directions.
// No copied saves or clock. Also exercise both tabs with different active heroes.
const { read, tap, pick, shot, url } = require('./phone.cjs')
const ledger = require('./ledger.cjs')
const { isDeepStrictEqual: eq } = require('node:util')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function transfer(context, original, before, dir, log) {
  const page = await context.newPage()
  const pull = async (tab) =>
    tab.evaluate(() => {
      return ['', 'p2:'].map((pre) => {
        const get = (k) => JSON.parse(localStorage.getItem(pre + 'palabra.quest.' + k + '.v1') || '{}')
        const { gender, gear, worn, stars, coins, route, stops } = get('save')
        return { gender, gear, worn, stars, coins, route, stops, words: get('mastery') }
      })
    })
  const pair = await require('./shared.cjs')(context, log, dir, wait)
  const base = (await pull(original))[0]
  if (!before.route || !(base.stars['camino-1'] > 0)) throw Error('need a genuine win')
  await original.close()
  await pair.open(page, 2, 'normal')
  for (let n = 0; n < 65; n++) {
    const s = await page.evaluate(read)
    if (s.view === 'see' || s.view === 'find' || s.view === 'recap') {
      await wait(1300)
      const again = await page.evaluate(read)
      const quit = again.buttons.find((b) => b.a === 'Salir')
      if (quit) {
        await tap(page, quit)
        break
      }
    }
    const b = pick(s, 'boy')
    if (b) await tap(page, b)
    await wait(730)
  }
  await wait(1300)
  const two = await page.evaluate(ledger)
  if (two.hero !== 'boy' || !two.basics) throw Error('second hero did not complete controls')
  const second = await pull(page)
  await shot(page, dir + '/other')
  const switchTo = async (id) => {
    const t = await context.newPage()
    await t.goto(url, { waitUntil: 'domcontentloaded' })
    await t.locator('[data-player="' + id + '"]').tap()
    await t.waitForFunction(() => !!window.__quest)
    await wait(1450)
    return t
  }
  const a = await switchTo(1)
  await shot(a, dir + '/first-back')
  const stateA = await a.evaluate(ledger)
  await page.bringToFront()
  await page.locator('[aria-label=Ajustes]').last().tap()
  await page.locator('[data-option=effects]').last().tap()
  await wait(900)
  const during = await pull(page)
  await page.close()
  await a.close()
  const b = await switchTo(2)
  await shot(b, dir + '/second-back')
  const stateB = await b.evaluate(ledger)
  const end = await pull(b)
  return {
    first: [stateA.hero, stateA.route, stateA.coins, stateA.stars],
    second: [stateB.hero, stateB.route, stateB.coins, stateB.stars],
    distinct:
      stateA.hero !== stateB.hero && stateA.coins !== stateB.coins && !eq(base.words, second[1].words),
    retained: [eq(base, second[0]), eq(base, during[0]), eq(base, end[0]), eq(second[1], end[1])],
  }
}
module.exports = transfer
