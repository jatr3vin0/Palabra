// Real-time Android, with CDP contacts across all choices and a rotation
// during a hold. Never use a target identity or the order of the spoken list.
const { phone, go, read, pick, tap, shot } = require('./phone.cjs')
const ledger = require('./ledger.cjs')
async function palm(i) {
  const dir = process.argv[2] + '/palm-' + i
  const { browser, page: p, size, log } = await phone('6', dir, i === 2)
  const hold = await require('./touch.cjs')(p, true)
  let wide = i === 2,
    rotations = 0,
    contacts = 0,
    highest = 0,
    entered = false,
    ended = false
  const begin = Date.now()
  const wait = (ms) => p.waitForTimeout(ms)
  try {
    await go(p)
    while (Date.now() - begin < 310000) {
      const s = await p.evaluate(read),
        st = s.st
      if (st && !entered) {
        entered = true
        await shot(p, dir + '/path')
      }
      if (['result', 'chest'].includes(s.view)) {
        ended = true
        await wait(1200)
        break
      }
      let points = []
      if (s.view === 'basics') points = s.buttons.filter((x) => /^(izquierda|derecha|salta|abre)$/.test(x.a))
      else if (s.view === 'find' || s.view === 'recap') points = s.buttons.filter((x) => x.card)
      else if (st) points = s.buttons.filter((x) => /^(Izquierda|Derecha|Adelante|Acción|Saltar)$/.test(x.a))
      if (st) highest = Math.max(highest, st.task)
      if (points.length) {
        if ((contacts + i) % 2) points.reverse()
        const group = points.slice(0, 5)
        log('contact', { view: s.view, count: group.length, task: st?.task, wide })
        await hold(group, 380, async (ms) => {
          await wait(180)
          if (contacts % 9 === 3) {
            await p.setViewportSize(size((wide = !wide)))
            rotations++
          }
          await wait(ms - 180)
        })
        contacts++
      } else {
        const button = pick(s)
        if (button && !['basics', 'find', 'recap', 'road'].includes(s.view)) await tap(p, button)
      }
      await wait(425)
    }
    const state = await p.evaluate(ledger)
    await shot(p, dir + '/end')
    console.log(
      i,
      JSON.stringify({
        rotations,
        contacts,
        highest,
        entered,
        ended,
        route: state.route,
        coins: state.coins,
        learned: state.learned,
      }),
    )
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (let i = 1; i <= 3; i++)
    await palm(i).catch((e) => console.log(i, 'not proven', e.message.slice(0, 100)))
})()
