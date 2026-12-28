// Reach the controls by their visible geometry, including icon-only controls.
// Send real taps even to a suspect center, then log which button received them.
const fs = require('node:fs')
const { chromium, webkit } = require('playwright')
const { roster } = require('../../qa/game-contract.cjs')
const { sizes, url } = require('./phone.cjs')
const [dir, phone = 'B', filter] = process.argv.slice(2)
const file = dir + '/' + phone + '.jsonl'
fs.mkdirSync(dir, { recursive: true })
const seen = new Set(
  fs.existsSync(file)
    ? fs
        .readFileSync(file, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l).key)
    : [],
)
const [w, h] = sizes[phone]
const viewport = (l) => (l ? { width: h, height: w } : { width: w, height: h })
const names = '#arcade-controls button, #pal-thumbs button, #pal-stick, #pal-power'
;(async () => {
  const b = await (phone === 'B' ? chromium : webkit).launch()
  try {
    for (const id of roster) {
      if (filter && !filter.split(',').includes(id)) continue
      if (Array.from({ length: 10 }, (_, i) => seen.has(id + '/' + (i + 1))).every(Boolean)) continue
      const p = await b.newPage({ viewport: viewport(false), isMobile: true, hasTouch: true })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 135)))
      await p.goto(url)
      await p.waitForFunction(() => !!window.__quest)
      const hold = await require('./touch.cjs')(p, phone === 'B')
      await p.evaluate((names) => {
        window.familyTouches = []
        document.addEventListener(
          'pointerdown',
          (e) => {
            if (e.isTrusted)
              window.familyTouches.push(
                Array.from(document.querySelectorAll(names)).indexOf(e.target.closest(names)),
              )
          },
          true,
        )
      }, names)
      for (let level = 1; level <= 10; level++) {
        const key = id + '/' + level
        if (seen.has(key)) continue
        const anomalies = []
        let touched = 0,
          sticks = 0,
          labels = []
        await p.evaluate(
          ({ id, level }) => {
            const q = window.__quest
            q.closeAll()
            const pool = q.words.slice(0, 100)
            if (id === 'aventura') q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, pool)
            else q.play(id, pool, undefined, level)
          },
          { id, level },
        )
        for (const l of [false, true]) {
          await p.setViewportSize(viewport(l))
          await p.waitForTimeout(process.env.NORMAL ? 1800 : 170)
          const btns = await p.evaluate(
            ({ names, id, level }) => {
              const s = window.__quest.session()
              if (s.def.id !== id || s.level !== level) throw Error('wrong level')
              window.familyTouches.length = 0
              return Array.from(document.querySelectorAll(names)).flatMap((b, i) => {
                const r = b.getBoundingClientRect()
                if (
                  !r.width ||
                  !r.height ||
                  b.disabled ||
                  getComputedStyle(b).visibility === 'hidden' ||
                  getComputedStyle(b).pointerEvents === 'none'
                )
                  return []
                const x = Math.floor(r.x + r.width / 2),
                  y = Math.floor(r.y + r.height / 2)
                const top = document.elementFromPoint(x, y)
                return [
                  {
                    i,
                    x,
                    y,
                    name: b.id || b.ariaLabel || b.dataset.dir || 'icon',
                    hit: b.contains(top),
                    over: top?.closest('button')?.ariaLabel || top?.tagName,
                  },
                ]
              })
            },
            { id, level, names },
          )
          for (const point of btns) {
            const { x, y, i, name } = point
            if (x < 0 || x >= viewport(l).width || y < 0 || y >= viewport(l).height) {
              anomalies.push({ l, point, off: true })
              continue
            }
            if (name === 'pal-stick') {
              sticks++
              await hold([{ x: x + (level % 2 ? 16 : -16), y }], 140, (ms) => p.waitForTimeout(ms))
            } else await p.touchscreen.tap(x, y)
            touched++
            labels.push(name)
            const got = await p.evaluate(() => window.familyTouches.at(-1))
            if (!point.hit || got !== i) anomalies.push({ l, point, got })
          }
          if (anomalies.some((x) => x.l === l) || process.env.NORMAL)
            await p.screenshot({
              path: dir + '/' + phone + '-' + id + '-' + level + (l ? '-l' : '-p') + '.jpg',
            })
        }
        const row = { key, touched, sticks, labels, anomalies, errors: errors.splice(0) }
        if (row.anomalies.length || row.errors.length) console.log(JSON.stringify(row))
        fs.appendFileSync(file, JSON.stringify(row) + '\n')
      }
      await p.close()
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
