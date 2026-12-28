// Manual bench. No automatic decisions. Enter "g 1" to open Conecta at 1,
// then one point per line e.g. "125 420 850" (hold in ms) or "l" to turn.
const { phone, go, shot } = require('./phone.cjs')
;(async () => {
  const dir = process.argv[2]
  const { page: p, context, browser, android, size } = await phone(process.argv[3] || '6', dir)
  const hold = await require('./touch.cjs')(p, android)
  const wait = (n) => p.waitForTimeout(n)
  await go(p)
  const read = require('node:readline').createInterface({ input: process.stdin })
  let n = 0
  console.log('ready')
  for await (const line of read) {
    const [x, y, ms, id] = line.trim().split(' ')
    if (x === 'quit') break
    if (x === 'g') {
      await p.evaluate(
        ([level, id]) => {
          const q = window.__quest
          q.closeAll()
          q.play(id, q.words.filter((w) => w.emoji).slice(0, 100), undefined, level)
        },
        [Number(y), id || 'conecta'],
      )
      await wait(+ms || 1200)
    } else if (x === 'l' || x === 'p') {
      await p.setViewportSize(size(x === 'l'))
      await wait(500)
    } else if (x === 'tap')
      await p
        .locator(line.slice(4))
        .last()
        .tap()
        .catch((e) => console.log(e.message.slice(0, 100)))
    else if (x === 'hub') {
      await p.reload()
      await wait(900)
    } else if (x) {
      if (ms) await hold([{ x: +x, y: +y }], +ms, wait)
      else await p.touchscreen.tap(+x, +y)
    }
    await wait(390)
    await shot(p, dir + '/current')
    const s = await p.evaluate(() => {
      const c = window.__quest?.session()
      return [
        c?.level,
        c?.progress,
        c?.goal,
        c?.lives,
        c?.endWin,
        document.querySelector('[data-ask]')?.textContent?.slice(0, 40),
      ]
    })
    console.log(++n, line, JSON.stringify(s))
  }
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
