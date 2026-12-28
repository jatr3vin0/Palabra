// Isolate the old adult strategy on a new, unseeded Android or WebKit context.
// Direct launch only. Normal time, real input, no score or player changes.
const { phone, go, read, shot } = require('./phone.cjs')
const connect = require('./prompt.cjs')
const [dir, age = 'adult', n = '1'] = process.argv.slice(2)
;(async () => {
  const { browser, page: p, android, log } = await phone(age, dir)
  try {
    const hold = await require('./touch.cjs')(p, android)
    const wait = (ms) => p.waitForTimeout(ms)
    await go(p)
    await p
      .locator('[data-pilgrim]')
      .first()
      .waitFor({ timeout: 5000 })
      .catch(() => {})
    await p.touchscreen.tap(22, 245)
    await p.evaluate((level) => {
      const q = window.__quest
      q.closeAll()
      q.play('conecta', q.words.filter((w) => w.emoji).slice(0, 100), undefined, level)
    }, +n)
    let last = -1,
      changed = Date.now(),
      different = 0,
      won = false
    while (Date.now() - changed < 13000) {
      const s = await p.evaluate(read)
      const c = await p.evaluate(() => {
        const g = window.__quest.session()
        return [g?.progress, g?.cur?.es, g?.endWin, g?.lives]
      })
      if (c[2]) {
        won = true
        break
      }
      if (last !== c[0]) {
        last = c[0]
        changed = Date.now()
        console.log(c, s.prompt, s.heard, s.pics.length)
      }
      if (s.prompt && s.prompt === s.heard && s.prompt !== c[1]) {
        if (!different) await shot(p, dir + '/changed')
        different++
      }
      if (!(await connect({ s, hold, wait, log, fail: false }))) await wait(250)
    }
    await shot(p, dir + '/last')
    console.log({ won, different, last })
    if (!won || !different) process.exitCode = 1
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
