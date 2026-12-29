// Normal-time survival check: can a change in the other tab overwrite a real win?
// Never set a date, move a save, use a scene helper or select by a private answer flag.
const { phone, go, read, pick, tap, shot } = require('./phone.cjs'),
  ledger = require('./ledger.cjs')
async function earn(age, wide) {
  const dir = process.argv[2] + '/earned-' + age
  const { page: p, browser, context, log, android } = await phone(age, dir, wide)
  const wait = (n) => p.waitForTimeout(n),
    hold = await require('./touch.cjs')(p, android)
  const cap = async (page, file) => {
    await page.waitForTimeout(600)
    const d = await page.evaluate(ledger)
    log('photo', { file, d })
    await shot(page, dir + '/' + file)
    return d
  }
  let q,
    flip = false,
    pause = false
  const started = Date.now()
  try {
    await go(p)
    const cd = android ? await context.newCDPSession(p) : null
    let prev = '',
      steps = 0,
      round = 0
    while (Date.now() - started < 720000) {
      const s = await p.evaluate(read),
        b = s.buttons,
        st = s.st,
        by = (re) => b.find((x) => re.test(x.a))
      const key = [s.view, s.word, st?.task, st?.lives, st?.portal, s.route].join('/')
      if (key !== prev) {
        prev = key
        log('move', { key, coins: s.coins, stars: s.stars, heard: s.heard })
      }
      if (!q && s.view === 'see') {
        await wait(650)
        await tap(p, by(/^Salir$/))
        await wait(1750)
        q = await context.newPage()
        await go(q)
        await cap(q, 'old-tab')
        await p.bringToFront()
        continue
      }
      if (s.view === 'chest' || s.view === 'result') {
        await cap(p, 'result-' + round++)
        if (!s.route && round < 3) {
          const again = by(/Otra vez/)
          if (again) {
            await tap(p, again)
            await wait(1500)
            continue
          }
        }
        if (!s.route || !q) break
        if (s.view === 'chest') {
          const open = by(/Abrir/)
          if (open) {
            await tap(p, open)
            await tap(p, open)
            await wait(1250)
          }
        }
        const won = await cap(p, 'reward')
        await p.close()
        const fresh = await context.newPage()
        await go(fresh)
        await fresh.waitForTimeout(1100)
        const before = await cap(fresh, 'cold')
        const next = await fresh.evaluate(read)
        if (next.view === 'chest') {
          const done = next.buttons.find((b) => b.next || b.a.includes('Genial'))
          if (done) await tap(fresh, done)
          await fresh.waitForTimeout(1100)
          await cap(fresh, 'claimed')
        }
        await fresh.close()
        await q.bringToFront()
        await q.locator('[aria-label="Ajustes"]').tap()
        await q.waitForTimeout(1250)
        if (!(await q.locator('[data-option=speed]').count())) {
          log('protected', { state: await cap(q, 'refreshed') })
          await q.locator('[aria-label="Ajustes"]').tap()
        }
        await q.locator('[data-option=speed]').tap()
        const wrote = await cap(q, 'changed')
        await q.close()
        const last = await context.newPage()
        await go(last)
        const end = await cap(last, 'final')
        if (process.env.TRANSFER) {
          console.log(age, JSON.stringify(await require('./transfer.cjs')(context, last, end, dir, log)))
          return
        }
        if (end.route < before.route || before.route < won.route) process.exitCode = 1 // a won stop is gone
        console.log(
          age,
          JSON.stringify({
            won,
            before,
            wrote,
            end,
            seconds: Math.round((Date.now() - started) / 1000),
            regression: end.route < before.route,
          }),
        )
        return
      }
      if (!st) {
        const btn = pick(s)
        if (btn) await tap(p, btn)
        await wait(730)
        continue
      }
      if (!pause && cd && st.task >= 2 && !st.picking) {
        pause = true
        await cd.send('Page.setWebLifecycleState', { state: 'frozen' })
        await wait(3000)
        await cd.send('Page.setWebLifecycleState', { state: 'active' })
        await wait(650)
        const resumed = await p.evaluate(read)
        log('resume', { before: st.task, after: resumed.st?.task, buttons: resumed.buttons.map((b) => b.a) })
        continue
      }
      if (by(/^Seguir$/)) {
        await tap(p, by(/^Seguir$/))
        await wait(450)
        continue
      }
      if (st.portal || st.picking) {
        const obj = s.pics.find((x) => x.id === s.img)
        if (obj) {
          const x = obj.x / p.viewportSize().width
          const dest = st.picking ? obj : by(x < 0.39 ? /^Izquierda$/ : x > 0.61 ? /^Derecha$/ : /^Adelante$/)
          if (dest) {
            await tap(p, dest)
            log('choice', { word: s.word, x })
          }
        }
        await wait(565)
      } else {
        const pts = ['Izquierda|Derecha|Adelante', 'Acción|Saltar']
          .map((r) => b.find((x) => x.lit && new RegExp(r).test(x.a)))
          .filter(Boolean)
        if (pts.length) await hold(pts, 390, wait)
        else await wait(350)
      }
      steps++
    }
    process.exitCode = 1
    console.log(age, 'not proven', steps)
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const a of process.env.TRANSFER ? ['6', 'adult'] : ['6', '8', 'adult'])
    await earn(a, a === '8').catch((e) => {
      process.exitCode = 1
      console.log(a, 'not proven', e.message.slice(0, 128))
    })
})()
