// Countercheck forced misses for every direct level, including unusual
// scenes whose controls bypass the generic choice adapter (e.g. Conecta).
const { webkit, chromium } = require('playwright')
const { roster, play } = require('../../qa/game-contract.cjs')
const { sizes, who, url } = require('./phone.cjs')
const fs = require('node:fs')
const [root, age] = process.argv.slice(2)
const { prepare, skip } = require('./levels.cjs')
;(async () => {
  fs.mkdirSync(root, { recursive: true })
  const file = root + '/' + age + '.jsonl'
  const prior = new Set(
    fs.existsSync(file)
      ? fs
          .readFileSync(file, 'utf8')
          .trim()
          .split('\n')
          .filter(Boolean)
          .map((l) => JSON.parse(l).key)
      : [],
  )
  const b = await (who[age] === 'B' ? chromium : webkit).launch()
  try {
    const [w, h] = sizes[who[age]]
    const p = await b.newPage({ hasTouch: true, isMobile: true, viewport: { width: w, height: h } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 138)))
    await p.goto(url)
    await p.waitForFunction(() => !!window.__quest)
    for (const id of roster)
      for (let level = 1; level <= 10; level++) {
        const key = id + '/' + level
        if (skip(id, level) || prior.has(key)) continue
        // Opposite of this player's interrupted run. No changes to contract scoring.
        const wide = (level + (+age || 0)) % 2 !== 0
        await p.setViewportSize(wide ? { width: h, height: w } : { width: w, height: h })
        await p.evaluate(prepare, { age, id, level })
        await p.evaluate(() => {
          window.family.pick = (target, choices) => (target + 1) % choices.length
        })
        const { state, ...a } = await p
          .evaluate(play, { id, level, test: 'D', pack: 'normal' })
          .catch(async (err) => {
            const event = { age, key, detail: err.message.slice(0, 170) }
            fs.appendFileSync(root + '/interruptions.jsonl', JSON.stringify(event) + '\n')
            await p
              .screenshot({ path: root + '/' + age + '-' + id + '-' + level + '-abort.jpg' })
              .catch(() => {})
            throw err
          })
        const r = { key, age, wide, ...a, errors: errors.splice(0) }
        fs.appendFileSync(file, JSON.stringify(r) + '\n')
        if (r.win || !r.ended || r.progress !== 0 || !r.wrong || r.errors.length)
          console.log(age, key, r.progress, r.wrong, r.errors)
      }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
