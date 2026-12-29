// TZ=America/Chicago QUEST_URL=http://127.0.0.1:18372/ node year.cjs 8 /tmp/family
// Each browser owns its storage. A visit ends at its time budget, interruption,
// or repeated failure to find a productive screen action. No synthetic saves.
process.env.TZ = 'America/Chicago'
const { phone, go, read, pick, tap, shot } = require('./phone.cjs'),
  ledger = require('./ledger.cjs'),
  calendar = require('./calendar.cjs')
const fs = require('node:fs')
const device = process.argv[2],
  dir = process.argv[3] + '/' + device
const pair = { A: ['adult', '5'], B: ['6', '14'] }[device]
let age = pair?.[0] || device,
  shared,
  id = 1
const plan = pair
    ? calendar(age)
        .filter((d) =>
          [
            '12-02',
            '12-03',
            '12-31',
            '01-01',
            '01-22',
            '02-29',
            '03-12',
            '04-14',
            '05-14',
            '06-14',
            '07-14',
            '08-14',
            '09-14',
            '10-14',
            '11-05',
            '11-30',
          ].includes(d.date.slice(5)),
        )
        .flatMap((d) => pair.map((a, i) => ({ ...d, play: true, age: a, id: i + 1, at: d.at + i * 1800000 })))
    : calendar(age),
  days = plan.filter((v) => v.play)
// The full unaccelerated opening already took 219–222s without a
// miss or a shop visit. Keep short sessions, and give the other children
// time to actually attempt the end gate on longer visits.
const budget = { 5: 300, 6: 420, 8: 420, 14: 360, adult: 900 }
let seed = 90521 + (Number(age) || 31)
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const missRate = { 5: 0.34, 6: 0.41, 8: 0.11, 14: 0.26, adult: 0.07 }
const practice = new Map()
const connect = require('./prompt.cjs')
async function play() {
  if (fs.existsSync(dir + '/events.ndjson')) throw Error('Choose an unused evidence directory')
  const env = await phone(age, dir),
    { context, browser, size, android } = env
  const log = (type, data) => env.log(type, { ...data, age })
  let p = env.page,
    hold,
    wide = false,
    time = days[0].at,
    day,
    visit = 0,
    lastshot = 0,
    spent = 0
  const wait = async (n) => {
    await p.clock.runFor(n)
    time += n
    spent += n
  }
  const seen = new Set(),
    tried = new Set()
  async function photo(tag) {
    const file = day.date + (pair ? '-' + age : '') + '-' + Math.round(spent) + '-' + tag
    await shot(p, dir + '/' + file)
    log('photo', { file, date: day.date, wide, tag })
  }
  async function open() {
    const start = Date.now()
    if (p.isClosed()) p = await context.newPage()
    await p.clock.setSystemTime(new Date(time))
    hold = await require('./touch.cjs')(p, android)
    if (shared) await shared.open(p, id, day.date)
    else await go(p)
    log('load', { date: day.date, ms: Date.now() - start, wide, state: await p.evaluate(ledger) })
    await wait(540)
  }
  async function rotate() {
    wide = !wide
    await p.setViewportSize(size(wide))
    await wait(350)
    log('turn', { date: day.date, wide })
  }
  async function close(reason) {
    log('close', { date: day.date, reason, spent, state: await p.evaluate(ledger) })
    await p.close()
    if (shared) await shared.close(day.date)
  }
  async function touch(b, times = 1) {
    for (let j = 0; j < times; j++) await tap(p, b)
  }
  async function interrupt(reason) {
    await close(reason)
    time += 58000
    await open()
  }
  async function visitDay() {
    spent = 0
    time = process.env.MIDNIGHT ? +new Date('2027-12-31T23:30:00') : day.at
    wide = pair ? !!(Math.floor(visit / 2) % 2) : !!(visit % 2)
    if (p.isClosed()) p = await context.newPage()
    await p.setViewportSize(size(wide))
    await open()
    let turn = 14000,
      last = '',
      stuck = 0,
      move = 0,
      lastTask = -1,
      lastTouch = 0,
      shop = 0,
      errand = false,
      action = '',
      prompt = '',
      fail = false,
      lastPlay = -1,
      listenAt = 0,
      listened = false,
      loss = 0
    const month = day.date.slice(0, 7) + (pair ? age : ''),
      first = !seen.has(month)
    const brief = { 6: 220, 14: 185 }
    const limit = 1000 * ((day.i % 3 === 1 && brief[age]) || budget[age])
    const pictures = new Set(),
      notes = {}
    const reader = require('./reader.cjs')
    const sequence = require('./sequence.cjs')
    while (spent < limit) {
      const s = await p.evaluate(read),
        buttons = s.buttons,
        st = s.st,
        view = s.view
      const by = (x) => buttons.find((b) => x.test(b.a)),
        where = st ? 'path' + s.road : s.g?.id || view
      const key = [
        view,
        s.stage,
        s.route,
        s.wins,
        s.word,
        s.step,
        st?.task,
        st?.picking,
        st?.portal,
        st?.lives,
        s.g?.n,
        s.g?.h,
        buttons.map((b) => b.a).join('|'),
      ].join('/')
      if (process.env.MIDNIGHT && s.g && !tried.has('midnight')) {
        const n = s.g.id
        tried.add('midnight')
        time = +new Date('2027-12-31T23:59:58')
        await p.clock.setSystemTime(new Date(time))
        const before = await p.evaluate(ledger)
        await wait(3800)
        const next = await p.evaluate(read)
        log('midnight', {
          n,
          game: next.g,
          afterTime: await p.evaluate(() => new Date().toString()),
          before,
          after: await p.evaluate(ledger),
        })
        if (next.g?.id !== n) throw Error('Did not remain in game at midnight')
      }
      const question = [
        view,
        s.step,
        s.word,
        st?.task,
        st?.picking,
        st?.portal,
        st?.lives,
        s.g?.h,
        s.g?.id === 'simon' ? undefined : s.g?.n,
      ].join(':')
      if (key !== last) {
        log('view', {
          date: day.date,
          spent,
          wide,
          view,
          where,
          word: s.word,
          coins: s.coins,
          stars: s.stars,
          st: st && [st.task, st.lives, st.press, st.picking, st.portal, st.progress, st.coins],
          g: s.g,
          buttons: buttons.map((b) => b.a).slice(0, 14),
        })
        last = key
        stuck = spent
      }
      if (!st) lastTask = -1
      if (st && st.task !== lastTask) {
        lastTask = st.task
        move = spent
      }
      if (prompt !== question) {
        prompt = question
        listenAt = spent
        lastPlay = -1
        listened = false
        fail = false
        if (s.word && (view === 'recap' || view === 'find' || st?.picking || st?.portal || s.g)) {
          const token = age + '/' + s.word
          const times = practice.get(token) || 0
          fail = rand() < missRate[age] / Math.sqrt(1 + times)
          practice.set(token, times + 1)
          log('ask', { date: day.date, where, word: s.word, plannedMiss: fail, times })
        }
      }
      if (
        (first && !pictures.has(view) && pictures.size < 5) ||
        (['chest', 'result', 'armory', 'game', 'road'].includes(view) && !seen.has(month + where))
      ) {
        pictures.add(view)
        seen.add(month + where)
        await photo(view)
      }
      if (age === '6' && spent >= turn) {
        await rotate()
        turn = spent + 13500
        continue
      }
      if (spent - stuck > (s.g ? 36000 : st ? 28000 : 30000) || (st && spent - move > 78000)) {
        log('stall', { date: day.date, spent, view, where, s })
        await photo('stall')
        if (++loss > 1 || !by(/^Salir$|Volver/)) return 'no-change'
        await touch(by(/^Salir$|Volver/))
        await wait(950)
        stuck = move = spent
        continue
      }
      if (day.date.endsWith('02-29') && spent > 19000 && !tried.has('rollback')) {
        tried.add('rollback')
        time -= 86400000
        await p.clock.setSystemTime(new Date(time))
        log('rollback', { date: day.date, view })
        await interrupt('rollback')
        continue
      }
      if (visit % 6 === 2 && ['find', 'recap', 'see', 'how'].includes(view) && !tried.has('lesson' + visit)) {
        tried.add('lesson' + visit)
        await interrupt(view)
        continue
      }
      if (
        (view === 'game' || view === 'chest' || view === 'result') &&
        [1, 4].includes(visit % 6) &&
        !tried.has(view + visit)
      ) {
        tried.add(view + visit)
        await interrupt(view)
        continue
      }
      if (
        view === 'road' &&
        ((age === '5' && visit % 3 === 1) || (age === '14' && visit % 5 === 1)) &&
        spent > 48000
      )
        return 'walk-away'
      if (visit % 5 === 3 && spent > 28500 && !tried.has('call' + visit)) {
        tried.add('call' + visit)
        const tab = await context.newPage()
        await tab.bringToFront()
        log('call', { date: day.date, view, hidden: await p.evaluate(() => document.hidden) })
        await wait(4000)
        await tab.close()
        await p.bringToFront()
        continue
      }
      if (visit % 6 === 4 && spent > 16500 && !tried.has('offline' + visit)) {
        tried.add('offline' + visit)
        await context.setOffline(true)
        log('offline', { date: day.date, view })
        await wait(3200)
        await context.setOffline(false)
        continue
      }
      if (visit % 8 === 5 && spent > 21500 && !tried.has('back' + visit)) {
        tried.add('back' + visit)
        const before = p.url()
        await p.goBack({ waitUntil: 'commit', timeout: 3500 }).catch(() => {})
        log('back', { date: day.date, view, left: p.url() !== before })
        if (p.url() !== before) await open()
        continue
      }
      let b = pick(s, ['5', '14'].includes(age) ? 'boy' : 'girl', fail)
      if (view === 'hub' && !errand) {
        if (age === 'adult' && visit % 5 === 2) b = by(/^Ajustes/) || b
        else if (age === '6' || visit % 6 === 3) b = by(/^Armadura/) || b
        if (b) errand = true
      }
      if (view === 'settings') {
        if (age === 'adult' && !tried.has('parent' + visit)) {
          b = buttons.find((x) => x.a.includes('👪')) || by(/Padres/) || b
          tried.add('parent' + visit)
        }
      }
      if (
        shared &&
        age === 'adult' &&
        buttons.some((x) => x.a === '⌫') &&
        (await p.locator('[data-sum]').count())
      ) {
        const [a, b] = (await p.locator('[data-sum]').innerText()).match(/\d+/g).map(Number)
        for (const n of String(a * b)) {
          await touch(buttons.find((x) => x.a === n))
          await wait(450)
        }
        continue
      }
      if (age === 'adult' && buttons.some((x) => x.a === '⌫')) {
        for (const n of ['2', '5', '4', '7']) {
          const key = buttons.find((x) => x.a === n)
          if (key) {
            await tap(p, key)
            await wait(360)
          }
        }
        await wait(1600)
        await photo('parent')
        continue
      }
      if (view === 'armory') {
        const slots = buttons.filter((b) => b.slot)
        const forge = buttons.find((b) => b.forge)
        b =
          by(/^Seguir/) ||
          (shop < 8 ? (shop % 2 ? forge : slots[(visit + Math.floor(shop / 2)) % slots.length]) : null) ||
          by(/Volver/)
        shop++
        if (b?.forge && visit % 3 === 1 && !tried.has('forge' + visit)) {
          tried.add('forge' + visit)
          await touch(b, 2)
          await wait(120)
          await interrupt('forge')
          continue
        }
      }
      if (view === 'game' && age === '8' && s.g?.n === 0 && rand() < 0.04) b = by(/^Ayuda$/) || b
      if (age === '14') b = buttons.find((x) => x.skip != null) || b
      // A spoken choice must have a matching 'playing' event. Never tap
      // a stale answer between turns. When it is quiet, try the speaker.
      if ((st || s.g) && by(/^Seguir$/)) {
        await touch(by(/^Seguir$/))
        await wait(480)
        continue
      }
      if (s.g?.id === 'laberinto' && process.env.READER && !s.pics.length) {
        // The gold arrow is a visible control. Give the walker time
        // to reach the door before touching the pad again.
        const arrow = await p.evaluate(() => window.familyLetters().find((v) => v.w === '⇧'))
        if (arrow) {
          await touch(arrow)
          notes.walk = spent
          log('door', { date: day.date, x: arrow.x, y: arrow.y })
        }
        if (arrow || spent - (notes.walk ?? -5000) < 3900) {
          await wait(400)
          continue
        }
      }
      const hearing =
        !process.env.BLIND &&
        s.word &&
        (['recap', 'find'].includes(view) ||
          st?.picking ||
          st?.portal ||
          (s.g && !['frases', 'ahorcado'].includes(s.g.id) && s.pics.length))
      if (hearing && !listened) {
        if (s.heard === s.word) {
          log('listen', { where, word: s.heard, date: day.date, delay: spent - listenAt })
          listened = true
          // The last drum cue disappears as the game switches to echo.
          // Touch it in the frame where we heard it.
          if (s.g?.id === 'simon') {
            if (await sequence({ s, notes, fail, touch, wait, log })) continue
          }
          await wait(300)
        } else {
          // Media clocks are real even when the calendar is accelerated.
          await p.waitForTimeout(95)
          if (spent - listenAt > 1800 && (lastPlay < 0 || spent - lastPlay > 2750)) {
            const replay = buttons.find((b) => b.replay) || by(/^Escuchar|^Repetir/)
            if (replay) {
              log('replay', { where, date: day.date })
              await touch(replay)
              lastPlay = spent
            }
          }
          await wait(240)
        }
        continue
      }
      if (s.g?.id === 'simon' && !s.prompt && spent - listenAt > 3300 && by(/^Escuchar$/)) {
        await touch(by(/^Escuchar$/))
        log('repeat', { where, date: day.date })
        notes.last = ''
        listenAt = spent
        await wait(400)
        continue
      }
      if (await connect({ s, hold, wait, log, fail })) {
        fail = false
        continue
      }
      if (
        process.env.READER &&
        age !== '5' &&
        (await reader({ s, p, notes, touch, wait, log, spent, fail, by }))
      )
        continue
      if (process.env.READER && age === '5' && s.g?.id === 'frases') {
        // Don't chase the stationary sample painting at the top of the screen.
        // Only the lower wagons can be coupled. Use the gold hint if available.
        const key = [s.word, s.g.n, s.g.h].join('/')
        if (notes.train !== key) {
          notes.train = key
          notes.listening = false
        }
        if (s.word && s.heard === s.word) notes.listening = true
        const replay = by(/^Escuchar$/)
        if (!notes.listening) {
          if (replay && spent - listenAt > 1700 && spent - lastPlay > 2500) {
            await touch(replay)
            lastPlay = spent
          }
          await p.waitForTimeout(90)
          await wait(400)
          continue
        }
        const { cars, gold } = await p.evaluate(() => {
          const cars = window
            .familyLetters()
            .filter((b) => b.y > innerHeight / 2 && b.color === '#4a2430')
            .map(({ x, y }) => ({ x, y }))
          return { cars, gold: window.familyRing() }
        })
        const hint = by(/^Pista$/)
        if (cars.length) {
          const pic = s.pics.find((b) => !b.ink && b.id === s.img && b.y > size(wide).height / 2)
          const car = gold || pic || hint || cars[Math.floor(rand() * cars.length)]
          log('wagon', { gold: !!gold, pic: !!pic, askHint: car === hint, n: s.g.n })
          await touch(car)
          await wait(930)
        } else await wait(350)
        continue
      }
      if (await sequence({ s, notes, fail, touch, wait, log })) continue
      if (st || s.g) {
        const pics = s.pics.filter((x) => x.w > 27 && (age !== '5' || !x.ink)),
          target = pics.find((x) => x.id === s.img)
        const options = pics.filter((x) => x.id !== s.img)
        const blind = process.env.BLIND
        const wanted = target || pics.find((x) => x.ink && x.id === s.word)
        const obj = blind ? pics[0] : fail && wanted ? options.find((x) => x !== wanted) || wanted : wanted
        const asking = st?.picking || st?.portal || st?.cards || (s.g && s.word)
        if (asking && obj && spent - lastTouch > 600) {
          if (st?.portal) {
            const x = obj.x / size(wide).width
            const lane = st.twoLanes
              ? by(x < 0.5 ? /^Izquierda$/ : /^Derecha$/)
              : by(x < 0.39 ? /^Izquierda$/ : x > 0.61 ? /^Derecha$/ : /^Adelante$/)
            if (lane) {
              await tap(p, lane)
              fail = false
              log('lane', { date: day.date, word: s.word, name: lane.a, x })
              await wait(680)
              continue
            }
          }
          log('picture', {
            heard: s.heard,
            word: s.word,
            listened,
            date: day.date,
            where,
            x: obj.x,
            y: obj.y,
            match: obj.id === s.img || (!!obj.ink && obj.id === s.word),
            n: pics.length,
          })
          await touch(obj, age === '6' && rand() < 0.15 ? 10 : 1)
          fail = false
          lastTouch = spent
          await wait(725)
          continue
        }
        if (st && (st.picking || st.portal)) {
          await wait(270)
          continue
        }
        if (asking && !obj && spent - stuck > 3600 && !st?.portal) {
          b = by(/^Pista$/) || buttons.find((x) => x.a === 'Izquierda') || pics[0] || b
        }
        if (st && !st.picking && !st.portal && !st.cards) {
          const dir = buttons.find((x) => x.lit && /Izquierda|Derecha|Adelante/.test(x.a))
          const jump = buttons.find((x) => x.lit && /Saltar|Acción/.test(x.a))
          const pts = [dir, jump].filter(Boolean)

          if (pts.length) {
            log('hold', { date: day.date, points: pts.map((x) => x.a) })
            // Lift for a frame before retrying a jump. A repeated press
            // without a release frame may act like one continuously held key.
            const held = jump?.a === 'Acción' && spent - stuck > 1800
            await hold(pts, held ? 1200 : age === '5' ? 540 : 390, wait)
            if (jump) await wait(75)
            continue
          }
        }
        if (st) {
          await wait(350)
          continue
        }
        if (s.g && !obj && !b) {
          const power = by(/^Energía$|^Acción$|^Saltar$|^Disparar$/)
          if (power && rand() < 0.32) b = power
        }
        if (s.g && !obj && !b) {
          const pad = buttons.filter((x) => /Izquierda|Derecha|Arriba|Abajo|Saltar|Acción|Energía/.test(x.a))
          b = pad[Math.floor(rand() * pad.length)] || {
            x: Math.round(size(wide).width * (0.2 + 0.59 * rand())),
            y: Math.round(size(wide).height * 0.62),
          }
        }
      }
      if (!b) b = by(/^Volver$|^Listo$|^Cerrar$|^Seguir$|^Continuar$/)
      if (b) {
        const k = [where, b.a, b.slot, b.card, b.see].join(':')
        const many = age === '6' && rand() < 0.11 ? 10 : !tried.has(k) && visit % 3 === 1 ? 2 : 1
        tried.add(k)
        log('tap', { date: day.date, view, name: b.a, card: b.card, slot: b.slot, many, x: b.x, y: b.y })
        await touch(b, many)
        if (b.card) fail = false
      }
      await wait(view === 'game' ? 440 : age === '14' ? 475 : age === 'adult' ? 1370 : 810)
    }
    return 'budget'
  }
  try {
    await p.clock.install({ time: new Date(time - 15000) })
    await p.clock.pauseAt(new Date(time - 5000))
    // Simulate a modest 21 fps phone. The browser advances timers in order;
    // no frame, interval, voice event or result callback is invoked by the driver.
    await context.addInitScript(() => {
      window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), 48)
      window.cancelAnimationFrame = (id) => window.clearTimeout(id)
    })
    await p.close()
    if (pair) shared = await require('./shared.cjs')(context, log, dir, wait)
    for (day of plan) {
      if (pair) {
        age = day.age
        id = day.id
      }
      if (!day.play) continue
      if (process.env.MAX_VISITS && visit >= Number(process.env.MAX_VISITS)) break
      try {
        const end = await visitDay()
        seen.add(day.date.slice(0, 7) + (pair ? age : ''))
        const state = await p.evaluate(ledger)
        log('end', { date: day.date, spent, state, wide, end, phone: new Date(time).toString() })
        console.log(
          visit,
          day.date,
          Math.round(spent / 1000),
          end,
          state.route,
          state.coins,
          state.mastery,
          state.right,
          state.wrong,
        )
        await close(end)
      } catch (e) {
        log('exception', { date: day.date, message: e.message.slice(0, 300) })
        console.error('ERROR', day.date, e.message.slice(0, 180))
        if (shared) {
          await shot(p, dir + '/' + day.date + '-failure').catch(() => {})
          break
        }
        await context.setOffline(false)
        if (!p.isClosed()) await p.close()
      }
      visit++
    }
  } finally {
    await browser.close()
  }
}
play().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
