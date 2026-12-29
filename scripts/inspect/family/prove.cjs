// Normal wall clock only, fresh isolated profiles. No time travel or test game APIs.
// Exercise a second tab built from an older snapshot, and real localStorage limits.
const { phone, go, shot, url } = require('./phone.cjs'),
  ledger = require('./ledger.cjs')
const fs = require('node:fs')
const base = process.argv[2],
  tests = process.argv.slice(3)
const sleep = (p, n) => p.waitForTimeout(n)
const button = async (p, sel) => {
  const b = p.locator(sel).last()
  await b.tap({ timeout: 8000 })
}
const start = async (p, g) => {
  await button(p, '[data-pilgrim=' + g + ']')
  await sleep(p, 410)
  await button(p, '.pal-title .pal-next')
  await p.waitForSelector('[data-meet=basics]', { timeout: 7000 })
}
async function basics(p) {
  for (const name of ['derecha', 'izquierda', 'salta', 'abre']) {
    const el = p.locator('[data-meet=basics][data-now="' + name + '"]')
    await el.waitFor({ timeout: 8000 })
    await sleep(p, 480)
    await el
      .locator('[aria-label="' + name + '"]')
      .last()
      .tap()
  }
  await p.waitForSelector('[data-word]', { timeout: 9500 })
  await sleep(p, 1450)
}
async function fill(p) {
  return p.evaluate(() => {
    let n = 0,
      used = 0
    for (let len = 262144; len > 0; len = Math.floor(len / 2)) {
      while (n < 160) {
        try {
          localStorage.setItem('family.filler.' + n, 'x'.repeat(len))
          n++
          used += len
        } catch {
          break
        }
      }
    }
    return used
  })
}
async function proof(name, i, age) {
  const dir = base + '/' + name + '-' + i
  const { page: p, browser, context, log } = await phone(age, dir, i === 2)
  const mark = async (page, id) => {
    await sleep(page, 620)
    const data = await page.evaluate(ledger)
    log('checkpoint', { id, data })
    await shot(page, dir + '/' + id)
    return data
  }
  try {
    if (name === 'full') {
      await p.goto(url + 'app.webmanifest').catch(() => {})
      if (!p.url().startsWith(url))
        await p.goto(url + 'assets/' + fs.readdirSync((process.env.BUILD || 'dist-quest') + '/assets').find((f) => f.endsWith('.css')))
      const bytes = await fill(p)
      log('fill', { bytes })
      await go(p)
      await start(p, 'girl')
      await basics(p)
      const first = await mark(p, '01-after')
      await p.reload()
      await p.waitForFunction(() => !!window.__quest)
      const end = await mark(p, '02-reopened')
      return {
        bytes,
        first,
        end,
        repro: bytes > 1e6 && !first.hero && !end.hero && !!(await p.locator('.pal-title').count()),
      }
    }
    await go(p)
    if (name === 'full-sign' || name === 'full-pin') {
      await start(p, 'girl')
      await basics(p)
      await button(p, '[data-meet] [aria-label=Salir]')
      await sleep(p, 1200)
      await button(p, '[aria-label="Ajustes"]')
      if (name === 'full-sign') {
        await button(p, '[data-people]')
        await button(p, '[data-player=new]')
        const before = await mark(p, '01-offered')
        const used = await fill(p)
        const sign = p.locator('[data-animal]').first()
        await sign.tap()
        await sleep(p, 2400)
        const pending = !!(await p.locator('[data-animal]').count())
        await mark(p, '02-wait')
        await p.reload()
        await sleep(p, 1200)
        const end = await mark(p, '03-return')
        return {
          used,
          hero: end.hero,
          repro:
            pending &&
            end.hero === before.hero &&
            !(await p.evaluate(() => localStorage.getItem('familia.signs'))),
        }
      }
      const parents = async () =>
        p
          .getByRole('button', { name: /Padres/ })
          .last()
          .tap()
      await parents()
      const [x, y] = (await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
      const press = async (n) => p.getByRole('button', { name: n, exact: true }).last().tap()
      for (const n of String(x * y)) await press(n)
      for (const n of '254') await press(n)
      await mark(p, '01-create')
      const used = await fill(p)
      await press('7')
      await p.getByText('Esta semana', { exact: true }).last().waitFor()
      await mark(p, '02-accepted')
      const saved = await p.evaluate(() => !!localStorage.getItem('familia.pin'))
      await p.close()
      const cold = await context.newPage()
      await go(cold)
      await button(cold, '[aria-label="Ajustes"]')
      await cold
        .getByRole('button', { name: /Padres/ })
        .last()
        .tap()
      await mark(cold, '03-return')
      return { used, saved, repro: !saved && !!(await cold.locator('[data-sum]').count()) }
    }
    if (name === 'stale-parent' || name === 'shutdown') {
      await start(p, 'girl')
      await basics(p)
      await button(p, '[data-meet] [aria-label=Salir]')
      await sleep(p, 900)
      const q = await context.newPage()
      await go(q)
      const parents = async () => {
        await p.bringToFront()
        await button(p, '[aria-label="Ajustes"]')
        await p
          .getByRole('button', { name: /Padres/ })
          .last()
          .tap()
        await sleep(p, 600)
      }
      await parents()
      if (await p.locator('[data-sum]').count()) {
        const [x, y] = (await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
        for (const n of String(x * y)) await p.getByRole('button', { name: n, exact: true }).last().tap()
      }
      for (const n of ['2', '5', '4', '7']) await p.getByRole('button', { name: n, exact: true }).last().tap()
      await p.getByText('Esta semana', { exact: true }).last().waitFor()
      const set = () =>
        p.evaluate(
          () =>
            !!(
              localStorage.getItem('familia.pin') ||
              JSON.parse(localStorage.getItem('palabra.quest.engage.v1')).parent.pin
            ),
        )
      const first = await set()
      await mark(p, '01-saved')
      if (name === 'shutdown') {
        // Close the foreground page first, then the unused tab. Cold-launch
        // the app to see which parent's settings actually survived.
        await p.close()
        await q.goto('about:blank')
        await sleep(q, 500)
        await q.close()
        const cold = await context.newPage()
        await go(cold)
        await button(cold, '[aria-label="Ajustes"]')
        await cold
          .getByRole('button', { name: /Padres/ })
          .last()
          .tap()
        await mark(cold, '02-reopened')
        const reset =
          (await cold.locator('[data-sum]').count()) ||
          (await cold.getByText('Crea un PIN', { exact: true }).count())
        return { first, reset, repro: first && reset === 1 }
      }
      // Ordinary background tab navigates away. No actions in the parent panel there.
      await q.goto('about:blank')
      await sleep(p, 500)
      const second = await set()
      await p.reload()
      await p.waitForFunction(() => !!window.__quest)
      await parents()
      await mark(p, '02-reopened')
      const reset = await p.getByText('Crea un PIN', { exact: true }).count()
      return { first, second, reset, repro: first && !second && reset === 1 }
    }
    if (name === 'offline') {
      await start(p, 'girl')
      await basics(p)
      await mark(p, '01-started')
      await button(p, '[data-meet] [aria-label=Salir]')
      await sleep(p, 1200)
      const worker = await p.evaluate(() => !!navigator.serviceWorker?.controller)
      await p.close()
      await context.setOffline(true)
      const q = await context.newPage()
      try {
        await go(q)
        await mark(q, '02-offline')
      } catch (e) {
        log('offline', { message: e.message.slice(0, 90) })
      }
      const works = await q.evaluate(() => !!window.__quest).catch(() => false)
      await context.setOffline(false)
      await go(q)
      const end = await mark(q, '03-online')
      return { worker, works, end, repro: !works && worker }
    }
    if (name === 'journey-restart') {
      await start(p, 'girl')
      await basics(p)
      await mark(p, '01-see')
      const el = p.locator('[data-word]').last()
      await el.tap()
      await p.waitForSelector('[data-find]')
      const ask = p.locator('[data-meet=find]')
      await sleep(p, 1500)
      const word = await ask.getAttribute('data-now')
      await p.locator('[data-find="' + word + '"]').tap()
      await sleep(p, 1400)
      await mark(p, '02-earned')
      await p.close()
      const q = await context.newPage()
      await go(q)
      const state = await mark(q, '03-reopen')
      await button(q, '.pal-next')
      await q.waitForSelector('[data-meet]')
      await sleep(q, 1350)
      await mark(q, '04-resume')
      return { state, word, repro: !state.basics }
    }
    if (name === 'tabs') {
      const q = await context.newPage()
      await go(q)
      await p.bringToFront()
      await start(p, 'girl')
      await basics(p)
      const first = await mark(p, '01-after')
      await q.bringToFront()
      await mark(q, '02-stale')
      await start(q, 'boy')
      const stale = await mark(q, '03-overwritten')
      await p.close()
      await q.reload()
      await q.waitForFunction(() => !!window.__quest)
      const end = await mark(q, '04-reopened')
      return { first, stale, end, repro: !!first.basics && end.hero === 'boy' && !end.basics }
    }
    if (name === 'settings') {
      await start(p, 'girl')
      await basics(p)
      await button(p, '[data-meet] [aria-label=Salir]')
      await sleep(p, 1100)
      const q = await context.newPage()
      await go(q)
      const toggle = async (page, key) => {
        await page.bringToFront()
        await button(page, '[aria-label="Ajustes"]')
        await sleep(page, 550)
        if (!(await page.locator('[data-option]').count())) await button(page, '[aria-label="Ajustes"]')
        await button(page, '[data-option="' + key + '"]')
      }
      await toggle(p, 'effects')
      const state = (page) =>
        page.evaluate(() => {
          const s = window.__quest.save()
          return { mute: s.muted, music: s.music !== false }
        })
      await mark(p, '01-off')
      const first = await state(p)
      await toggle(q, 'music')
      await mark(q, '02-music')
      await p.close()
      await q.reload()
      await q.waitForFunction(() => !!window.__quest)
      await button(q, '[aria-label="Ajustes"]')
      await mark(q, '03-reopened')
      const end = await state(q)
      return { first, end, repro: first.mute && !end.mute && !end.music }
    }
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const t of tests)
    for (let i = 1; i <= 3; i++) {
      const age = i === 1 ? '8' : i === 2 ? '6' : 'adult'
      try {
        const data = await proof(t, i, age)
        console.log(t, i, age, JSON.stringify(data))
      } catch (e) {
        console.log(t, i, age, 'not proven', e.message.slice(0, 165))
      }
    }
})()
