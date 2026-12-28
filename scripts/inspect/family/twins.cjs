// Can two children get the same animal if an old picker stays open?
// All taps real time. The second and third children choose the same appearance.
const { phone, go, url, shot } = require('./phone.cjs')
async function attempt(age, i) {
  const dir = process.argv[2] + '/twins-' + i
  const { browser, context, page: p } = await phone(age, dir, i === 2)
  const tap = async (p, sel) => p.locator(sel).last().tap({ timeout: 9000 })
  async function create(tab, gender) {
    await tap(tab, '[data-pilgrim=' + gender + ']')
    await tab.waitForTimeout(500)
    await tap(tab, '.pal-title .pal-next')
    await tab.locator('[data-meet=basics]').last().waitFor({ timeout: 10000 })
    await tab.waitForTimeout(900)
  }
  async function offer(tab) {
    await tab.bringToFront()
    await tap(tab, '[aria-label=Ajustes]')
    await tap(tab, '[data-people]')
    await tap(tab, '[data-player=new]')
    await tab.locator('[data-animal=gato]').last().waitFor()
    await tab.waitForTimeout(600)
  }
  try {
    await go(p)
    await create(p, 'boy')
    for (const word of ['derecha', 'izquierda', 'salta', 'abre']) {
      const b = p.locator('[data-meet=basics][data-now=' + word + '] [aria-label=' + word + ']').last()
      await b.waitFor({ timeout: 10000 })
      await p.waitForTimeout(540)
      await b.tap()
    }
    await p.locator('[data-word]').first().waitFor({ timeout: 11000 })
    await p.waitForTimeout(1000)
    await tap(p, '[data-meet] [aria-label=Salir]')
    await p.waitForTimeout(1350)
    const q = await context.newPage()
    await go(q)
    await offer(p)
    await offer(q)
    await shot(q, dir + '/01-first')
    await tap(q, '[data-animal=gato]')
    await create(q, 'girl')
    await q.close()
    await p.bringToFront()
    await p.waitForTimeout(1600)
    await shot(p, dir + '/02-stale')
    if (await p.locator('[data-animal=gato]').count()) {
      await tap(p, '[data-animal=gato]')
      await create(p, 'girl')
    }
    await p.close()
    const next = await context.newPage()
    await next.goto(url, { waitUntil: 'domcontentloaded' })
    await next.locator('[data-player="1"]').last().waitFor()
    await next.waitForTimeout(1500)
    await shot(next, dir + '/03-family')
    const labels = await next.locator('[data-player]:not([data-player=new])').allInnerTexts()
    const saved = await next.evaluate(() => JSON.parse(localStorage.getItem('familia.signs')))
    console.log(
      i,
      age,
      JSON.stringify({
        labels,
        saved,
        repro: labels.length >= 3 && labels[1] === labels[2] && saved[2] === saved[3],
      }),
    )
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const [i, a] of ['adult', '6', '8'].entries())
    await attempt(a, i + 1).catch((e) => console.log(i + 1, a, 'not proven', e.message.slice(0, 158)))
})()
