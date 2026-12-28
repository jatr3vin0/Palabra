// Sample actual rendered positions on a natural orientation change. Require
// both buttons to follow their respective HUD rows after the first two frames.
const fs = require('node:fs')
const { phone, go } = require('./phone.cjs')
const [dir, age = '6', id = 'ahorcado', level = '2'] = process.argv.slice(2)
;(async () => {
  for (let i = 1; i <= 3; i++) {
    const prefix = dir + '/' + id + '-' + level + '-' + age + '-' + i
    const { page: p, browser, size } = await phone(age, dir, true)
    try {
      await go(p)
      await p.touchscreen.tap(20, 60)
      await p.evaluate(
        ({ id, level }) => {
          const q = window.__quest
          q.closeAll()
          q.play(id, q.words.filter((w) => w.emoji).slice(0, 100), undefined, +level)
        },
        { id, level },
      )
      await p.waitForSelector('#pal-help')
      await p.waitForTimeout(2250)
      await p.evaluate(() => {
        window.samples = []
        let frame = 0,
          start = 0
        const sample = () => {
          if (innerHeight > innerWidth) {
            if (!start) start = performance.now()
            const row = (a) =>
              document.querySelector('button[aria-label="' + a + '"]')?.parentElement?.getBoundingClientRect()
            const center = (id) => {
              const r = document.getElementById(id)?.getBoundingClientRect()
              return r?.width ? [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)] : null
            }
            const hud = row('Salir')
            if (hud && hud.right < innerWidth) {
              const positions = ['pal-help', 'pal-power'].map(center)
              const off = positions.some(
                (xy) => xy && (xy[0] > innerWidth || xy[1] > innerHeight || xy[0] < 0 || xy[1] < 0),
              )
              window.samples.push({
                frame: ++frame,
                ms: Math.round(performance.now() - start),
                hud: Math.round(hud.right),
                positions,
                off,
              })
            }
          }
          if (!start || performance.now() - start < 600) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await p.setViewportSize(size(false))
      await p.screenshot({ path: prefix + '-early.jpg' })
      await p.waitForTimeout(700)
      await p.screenshot({ path: prefix + '-settled.jpg' })
      const list = await p.evaluate(() => window.samples)
      const bad = list.filter(
        (x) =>
          x.frame > 2 &&
          (x.off ||
            x.positions.some(
              (pos, i) =>
                !pos ||
                !list.at(-1).positions[i] ||
                Math.abs(pos[0] - list.at(-1).positions[i][0]) > 2 ||
                Math.abs(pos[1] - list.at(-1).positions[i][1]) > 2,
            )),
      )
      fs.writeFileSync(prefix + '.json', JSON.stringify(list))
      console.log(
        i,
        list.length,
        bad.length,
        bad.at(-1)?.ms,
        JSON.stringify(list[2]),
        JSON.stringify(list.at(-1)),
      )
      if (bad.length || list.length < 4 || !list.at(-1)?.positions.every(Boolean)) process.exitCode = 1
    } finally {
      await browser.close()
    }
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
