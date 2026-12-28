// Direct-level stress only. Never run on a journey profile. The initial game
// is interrupted by a page close, then reopened on the same origin. Follow
// the repository contract's normal learned bank for the scored second play.
const fs = require('node:fs')
const { webkit, chromium } = require('playwright')
const { roster, play } = require('../../qa/game-contract.cjs')
const { sizes, who, url } = require('./phone.cjs')
const [root, age, filter] = process.argv.slice(2)
function prepare({ age, id, level }) {
  const q = window.__quest
  Object.assign(q.save(), { gender: ['5', '14'].includes(age) ? 'boy' : 'girl', stage: 2, muted: true })
  q.closeAll()
  q.play('carriles')
  cancelAnimationFrame(q.engine.raf)
  q.unlockAll()
  const pool = q.session().pool().slice(0, 100)
  window.packs = { normal: pool }
  let seed = level * 773 + id.charCodeAt(0) * 389 + (+age || 31)
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const miss = { 5: 0.34, 6: 0.41, 8: 0.11, 14: 0.26, adult: 0.07 }[age]
  let previous = '',
    choice,
    slip = 0,
    offset = 0
  window.family = {
    open() {
      if (id === 'aventura') q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, pool)
      else q.play(id, pool, undefined, level)
      const c = q.session()
      if (c.level !== level || c.def.id !== id) throw Error('incorrect reopen')
    },
    pick(target, options, c) {
      const key = [c.cur?.es, c.progress, c.correct, c.wrong, target].join('/')
      if (key !== previous) {
        previous = key
        choice = options?.length > 1 && rnd() < miss ? (target + 1) % options.length : target
      }
      return choice
    },
    step() {
      if (slip) slip--
      else if (rnd() < miss / 90) {
        slip = 4 + Math.floor(18 * rnd())
        offset = rnd() < 0.5 ? -1 : 1
      }
      return false
    },
    thumb(x, y, a) {
      return slip ? [offset, y, false] : [x, y, a]
    },
    numb: () => slip > 0,
  }
}
const skip = (id, level) =>
  level === 1 && ['aviones', 'piedras', 'simon', 'frases', 'ahorcado', 'conecta'].includes(id)
module.exports = { skip, prepare }
async function run() {
  const [w, h] = sizes[who[age]],
    android = who[age] === 'B'
  const repeats = { 5: 4, 6: 10, 8: 2, 14: 3, adult: 1 }
  // Revisit only the exact device, level and orientation that logged an error.
  // The interruption and reopen have always used wall time. On a repeat,
  // capture the running screen before starting the separate scored fixture.
  const retry =
    process.env.RECHECK &&
    new Set(
      fs
        .readFileSync(process.env.RECHECK + '/' + age + '.jsonl', 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l))
        .filter((r) => r.errors.length)
        .map((r) => r.key),
    )
  const file = root + '/' + age + '.jsonl'
  if (require.main === module) fs.mkdirSync(root, { recursive: true })
  const done = new Set(
    fs.existsSync(file)
      ? fs
          .readFileSync(file, 'utf8')
          .trim()
          .split('\n')
          .filter(Boolean)
          .map((s) => JSON.parse(s).key)
      : [],
  )

  let browser = await (android ? chromium : webkit).launch()
  const size = (b) => (b ? { width: h, height: w } : { width: w, height: h })
  let count = 0

  try {
    for (const id of roster) {
      if (filter && !filter.split(',').includes(id)) continue
      for (let level = 1; level <= 10; level++) {
        const key = id + '/' + level
        if ((retry && !retry.has(key)) || done.has(key) || skip(id, level)) continue
        if (!android && count && count % 10 === 0) {
          await browser.close()
          browser = await webkit.launch()
        }
        const watchdog = setTimeout(() => {
          console.error('Stalled browser', age, key)
          process.exit(70)
        }, 50000)
        const wide = (level + (+age || 0)) % 2 === 0
        const row = { key, age, wide, errors: [], presses: 0 },
          start = Date.now()
        const ctx = await browser.newContext({ viewport: size(wide), hasTouch: true, isMobile: true })

        const timing = () => Date.now() - start
        async function open() {
          const p = await ctx.newPage()

          p.on('requestfailed', (r) => {
            if (row.errors.length || !p.isClosed())
              (row.net ||= []).push([new URL(r.url()).pathname, r.failure()?.errorText])
          })
          p.on('pageerror', (e) => row.errors.push(e.message.slice(0, 140)))
          await p.setViewportSize(size(wide))
          await p.goto(url, { waitUntil: 'domcontentloaded' })
          await p.waitForFunction(() => !!window.__quest, null, { timeout: 10000 })
          return p
        }
        try {
          let p = await open()
          row.loaded = timing()
          await p.evaluate(
            ({ id, level }) => {
              const q = window.__quest
              q.closeAll()
              if (id === 'aventura')
                q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, q.words.slice(0, 100))
              else q.play(id, q.words.slice(0, 100), undefined, level)
            },
            { id, level },
          )
          for (const b of [wide, !wide]) {
            if (wide !== b) await p.setViewportSize(size(b))
            await p.evaluate(
              () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
            )
            const points = await p.evaluate(() => {
              const q = window.__quest,
                s = q.session(),
                canvas = q.engine.g.canvas,
                r = canvas.getBoundingClientRect()
              const shown = q.plates().filter((t) => t.label && t.label !== s.cur?.es)
              const candidates = shown.map((t) => [
                r.x + (t.x * r.width) / canvas.width,
                r.y + (t.y * r.height) / canvas.height,
              ])
              const btns = [...document.querySelectorAll('button')]
                .filter((x) =>
                  /^(Izquierda|Derecha|Arriba|Abajo|Adelante|Saltar|Acción|Energía|Disparar|Fuego)$/.test(
                    x.ariaLabel,
                  ),
                )
                .map((b) => {
                  const v = b.getBoundingClientRect()
                  return [v.x + v.width / 2, v.y + v.height / 2]
                })
                .filter(([x, y]) => x > 0 && y > 0)
              return {
                id: s.def.id,
                level: s.level,
                targets: shown.length,
                xy: [...candidates.slice(0, 1), ...btns, [r.x + r.width * 0.46, r.y + r.height * 0.57]],
              }
            })
            if (points.id !== id || points.level !== level) throw Error('wrong initial game')
            row.offTarget = (row.offTarget || 0) + points.targets
            for (let t = 0; t < Math.max(points.xy.length, repeats[age]); t++) {
              const [x, y] = points.xy[age === '6' ? 0 : t % points.xy.length]
              if (x > 0 && y > 0 && x < size(b).width && y < size(b).height) {
                await p.touchscreen.tap(x, y)
                row.presses++
              }
            }
          }
          if (retry) await p.screenshot({ path: root + '/' + age + '-' + id + '-' + level + '-turn.jpg' })
          row.interrupted = await p.evaluate(() => {
            const s = window.__quest.session()
            return [s.progress, s.wrong, s.over]
          })
          await p.close()
          row.cut = timing()
          p = await open()
          row.back = timing()
          if (retry) {
            await p.waitForTimeout(350)
            await p.screenshot({ path: root + '/' + age + '-' + id + '-' + level + '-open.jpg' })
          }
          await p.evaluate(prepare, { age, id, level })
          row.ready = timing()
          const spec = { id, level, pack: 'normal', test: 'A' }
          const answer = await p.evaluate(play, spec)
          const { state, ...result } = answer
          Object.assign(row, result)
          if (row.win && row.progress < row.goal) row.errors.push('win below goal')
          if (!row.ended) row.errors.push('timeout')
          if (row.errors.length)
            await p.screenshot({ path: root + '/' + age + '-' + id + '-' + level + '.jpg' })
        } catch (e) {
          row.errors.push(e.message.split('\n')[0].slice(0, 185))
        } finally {
          await ctx.close()
        }
        clearTimeout(watchdog)
        row.ms = Date.now() - start
        fs.appendFileSync(file, JSON.stringify(row) + '\n')
        if (++count % 20 === 0 || row.errors.length) console.log(age, count, key, row.errors)
        if (process.env.LIMIT && count >= +process.env.LIMIT) return
      }
    }
  } finally {
    await browser.close()
  }
}
if (require.main === module)
  run().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
