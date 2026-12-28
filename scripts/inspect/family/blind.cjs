// Normal speed, isolated runs, no word-to-picture comparison whatsoever.
// Follow lit movement controls, then pick by position. Even in the little lesson.
const { phone, go, read, pick, tap, shot } = require('./phone.cjs'),
  ledger = require('./ledger.cjs')
async function blind(age, i) {
  const dir = process.argv[2] + '/blind-' + age
  const { page: p, browser, log, android } = await phone(age, dir, i % 2 === 1)
  const hold = await require('./touch.cjs')(p, android)
  const wait = (t) => p.waitForTimeout(t)
  const start = Date.now()
  try {
    await go(p)
    let n = 0,
      was = '',
      entered = false,
      questions = 0,
      turn = 0
    while (Date.now() - start < 480000) {
      const s = await p.evaluate(read),
        b = s.buttons,
        st = s.st
      const k = [s.view, s.step, st?.lives, st?.task, st?.picking, st?.portal].join('/')
      if (k !== was) {
        log('move', { s })
        was = k
        if (st?.picking || st?.portal) questions++
        if ((st && !entered) || s.view === 'result' || s.view === 'chest' || (s.view === 'find' && s.step === '0'))
          await shot(p, dir + '/' + s.view)
      }
      entered ||= !!st
      if (['result', 'chest'].includes(s.view)) {
        await wait(1200)
        await shot(p, dir + '/outcome')
        break
      }
      if (!st) {
        const cards = b.filter((x) => x.card),
          basic = b.filter((x) => /^(derecha|izquierda|salta|abre)$/.test(x.a)).slice(-4)
        let el
        if (s.view === 'basics') el = basic[n++ % basic.length]
        else if (['find', 'recap'].includes(s.view)) el = cards.length ? cards[(turn++ + i) % cards.length] : null
        else el = pick(s)
        if (el) await tap(p, el)
        await wait(600)
        continue
      }
      if (st.picking || st.portal) {
        const options = b.filter((x) => /^(Izquierda|Derecha|Adelante)$/.test(x.a))
        const slot = i === 0 ? 0 : i === 1 ? options.length - 1 : questions % options.length
        if (options[slot]) await tap(p, options[slot])
        await wait(730)
      } else {
        const pts = ['Izquierda|Derecha|Adelante', 'Acción|Saltar']
          .map((r) => b.find((x) => x.lit && new RegExp(r).test(x.a)))
          .filter(Boolean)
        if (pts.length) await hold(pts, 415, wait)
        else await wait(400)
      }
    }
    const end = await p.evaluate(ledger)
    log('end', { end, entered, questions, elapsed: Date.now() - start })
    console.log(age, i, entered, questions, Math.round((Date.now() - start) / 1000), JSON.stringify(end))
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const [i, a] of ['6', '8', 'adult', '5', '14'].entries()) await blind(a, i)
})()
