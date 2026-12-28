// Use the visible player picker. One context, one origin, no storage injection.
// Keep a tab on a static resource to inspect the persisted data even AFTER pagehide.
const { url, tap, read, shot } = require('./phone.cjs')
const digest = (x) => require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex')
function snapshots() {
  return ['', 'p2:'].map((pre) => {
    const get = (k) => JSON.parse(localStorage.getItem(pre + 'palabra.quest.' + k + '.v1') || '{}')
    const s = get('save'),
      m = get('mastery'),
      e = get('engage')
    return {
      hero: s.gender,
      skin: s.skin,
      coins: s.coins,
      route: s.route || 0,
      gear: s.gear || {},
      worn: s.worn,
      stars: s.stars,
      stops: s.stops,
      cleared: s.cleared,
      words: m,
      chests: e.chestsOpened,
      pending: e.pendingChests,
      days: e.days,
    }
  })
}
module.exports = async (context, log, dir, wait) => {
  const monitor = await context.newPage()
  await monitor.goto(new URL('robots.txt', url).href, { waitUntil: 'domcontentloaded' })
  const snapshot = async () =>
    (await monitor.evaluate(snapshots)).map((x) => ({
      ...x,
      met: Object.keys(x.words).length,
      words: digest(x.words),
    }))
  let saved = await snapshot(),
    before,
    active
  const ui = async (p, selector) => {
    for (let i = 0; i < 20; i++) {
      const hit = await p
        .evaluate((s) => {
          const el = document.querySelector(s)
          if (!el) return
          const r = el.getBoundingClientRect(),
            x = Math.round(r.left + r.width / 2),
            y = Math.round(r.top + r.height / 2)
          if (el.contains(document.elementFromPoint(x, y))) return { x, y }
        }, selector)
        .catch(() => null)
      if (hit) {
        await tap(p, hit)
        return
      }
      await wait(160)
    }
    throw Error('Not touchable ' + selector)
  }
  const open = async (p, id, day) => {
    active = id - 1
    before = await snapshot()
    if (digest(saved) !== digest(before)) log('between', { day, before, saved })
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await wait(630)
    const picker = '[data-player="' + id + '"]'
    if (before[1].hero) {
      await ui(p, picker)
    } else if (id === 2) {
      if (!before[0].hero) throw Error('First hero was not created')
      for (let i = 0; i < 12 && !(await p.locator('[aria-label=Ajustes]').count()); i++) {
        const s = await p.evaluate(read)
        const b = s.buttons.find((b) => b.next || /^(Abrir|Seguir|Genial|Salir|Continuar)/.test(b.a))
        if (b) await tap(p, b)
        await wait(860)
      }
      await ui(p, '[aria-label=Ajustes]')
      await wait(550)
      await ui(p, '[data-people]')
      await wait(500)
      await ui(p, '[data-player=new]')
      await wait(370)
      const ready = p.waitForEvent('domcontentloaded')
      await ui(p, '[data-animal]')
      await wait(1300).catch(() => {})
      await ready
    }
    await wait(1400)
    await p.waitForFunction(() => !!window.__quest)
    const actual = await p.evaluate(() => Number(localStorage.getItem('familia.who') || 1))
    const s = await p.evaluate(read)
    const match =
      actual === id &&
      (!before[active].hero ||
        (s.gender === before[active].hero &&
          s.route === before[active].route &&
          digest(s.gear) === digest(before[active].gear)))
    log('chosen', {
      day,
      id,
      actual,
      match,
      hero: s.gender,
      coins: s.coins,
      route: s.route,
      stars: s.stars,
      gear: s.gear,
    })
    if (!match) {
      await shot(p, dir + '/' + day + '-mismatch')
      throw Error('Wrong profile or unrecognized prior progress')
    }
  }
  const close = async (day) => {
    const after = await snapshot()
    const peer = 1 - active
    const changes = Object.keys({ ...before[peer], ...after[peer] }).filter(
      (k) => JSON.stringify(before[peer][k]) !== JSON.stringify(after[peer][k]),
    )
    log('switch', { day, id: active + 1, changes, after })
    saved = after
  }
  return { open, close }
}
