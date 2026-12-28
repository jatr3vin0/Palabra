// Rerun a suspect direct contract case with the normal engine loop in a
// fresh phone each time. No artificial date, timer, frame or grant of points.
const { play } = require('../../qa/game-contract.cjs')
const { sizes, who, url } = require('./phone.cjs')
const { chromium, webkit } = require('playwright')
const fs = require('node:fs')
const [dir, age, id, n, test = 'D', orientation] = process.argv.slice(2)
const level = Number(n),
  wide = orientation ? orientation === 'l' : (level + (Number(age) || 0)) % 2 !== 0
const [w, h] = sizes[who[age]]
async function run(i) {
  const b = await (who[age] === 'B' ? chromium : webkit).launch()
  const errors = []
  const file = dir + '/' + age + '-' + id + '-' + level + '-' + test + '-' + i
  const p = await b.newPage({
    viewport: wide ? { width: h, height: w } : { width: w, height: h },
    hasTouch: true,
    isMobile: true,
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 154)))
  try {
    await p.goto(url)
    await p.waitForFunction(() => !!window.__quest)
    await p.touchscreen.tap(7, 68)
    await p.evaluate(() => {
      const q = window.__quest
      Object.assign(q.save(), { gender: 'girl', stage: 2, muted: true })
      q.closeAll()
      q.play('carriles')
      window.sessionPrototype = Object.getPrototypeOf(q.session())
      q.unlockAll()
      window.packs = { normal: q.session().pool().slice(0, 100) }
    })
    const start = Date.now()
    const outcome = p.evaluate(play, { id, level, test, realtime: true, pack: 'normal' })
    outcome.catch(() => {})
    await p.waitForTimeout(2200)
    await p.screenshot({ path: file + '.jpg' })
    const { pass, win, progress, wrong, penalties } = await outcome
    return {
      i,
      id,
      level,
      test,
      age,
      wide,
      pass,
      win,
      progress,
      wrong,
      penalties,
      ms: Date.now() - start,
      errors,
    }
  } catch (e) {
    await p.screenshot({ path: file + '-error.jpg' }).catch(() => {})
    return { i, id, level, test, age, wide, pass: false, errors: [...errors, e.message.slice(0, 180)] }
  } finally {
    await b.close()
  }
}
;(async () => {
  fs.mkdirSync(dir, { recursive: true })
  for (let i = 1; i <= 3; i++) {
    const row = await run(i)
    console.log(JSON.stringify(row))
    if (!row.pass || row.errors.length) process.exitCode = 1
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
