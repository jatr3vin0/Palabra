// Direct screen test. Start one learned sentence as in train-cue. After a
// matching clip starts, only follow the light, without reading wagon text.
process.env.READER = '1'
const { phone, go, tap, shot } = require('./phone.cjs')
const assert = require('node:assert/strict')
const dir = process.argv[2]
async function run(wide) {
  const { browser, page: p } = await phone('5', dir, wide)
  try {
    await go(p)
    await p.touchscreen.tap(16, 240)
    const cue = await p.evaluate(
      (choices) => {
        const q = window.__quest
        q.closeAll()
        q.play('carriles')
        q.unlockAll()
        const pool = q.session().pool()
        q.play(
          'frases',
          choices.map((es, i) => ({ id: pool[i].id, es, emoji: '', en: '', cat: 'phrase' })),
          undefined,
          1,
        )
        return q.session().cur.es
      },
      ['Yo tengo agua', 'Yo tengo pan', 'Dios es amor', 'Me llamo Juan', 'Buenos días madre'],
    )
    await p.waitForFunction((es) => window.familyHeard?.word === es, cue, { timeout: 10000 })
    await p.waitForTimeout(1600)
    await p.getByRole('button', { name: 'Pista', exact: true }).tap()
    const points = []
    for (let i = 0; i < 3; i++) {
      await p.waitForTimeout(1060)
      await p.waitForFunction(() => !!window.familyRing(), null, { timeout: 1600 })
      const pt = await p.evaluate(() => window.familyRing())
      assert(pt && pt.y > p.viewportSize().height / 2, 'no visible wagon ring')
      if (i === 1) await shot(p, dir + '/' + (wide ? 'l' : 'p'))
      points.push(pt)
      await tap(p, pt)
    }
    await p.waitForTimeout(700)
    const result = await p.evaluate(() => {
      const c = window.__quest.session()
      return { wrong: c.wrong, n: c.progress }
    })
    console.log(JSON.stringify({ cue, wide, points, ...result }))
    assert(result.wrong === 0 && result.n === 1)
  } finally {
    await browser.close()
  }
}
;(async () => {
  await run(false)
  await run(true)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
