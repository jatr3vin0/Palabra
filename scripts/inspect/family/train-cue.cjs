// A recorded sentence in the family run had two wagons pronounced the same.
// Reopen the direct fixture until its ordinary deal asks that sentence.
// No scripted frames or engine input. The second touch chooses by voice.
process.env.READER = '1'
const { phone, go, tap, shot } = require('./phone.cjs')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const target = 'Yo tengo agua'
const dir = process.argv[2]
const clips = Object.values(JSON.parse(fs.readFileSync('public/voice-clips/manifest.json')).clips)
const other = [...new Set(clips.flatMap((x) => Object.keys(x)))]
  .filter((x) => /^Tengo /.test(x) && x.length < 36)
  .slice(0, 4)
assert.equal(other.length, 4)
async function attempt(age, wide) {
  const { page: p, browser } = await phone(age, dir, wide)
  const key = age + (wide ? '-l' : '-p')
  const snap = async () =>
    p.evaluate(() => {
      const c = window.__quest.session()
      const cars = window.familyLetters().filter((t) => t.y > innerHeight / 2 && t.color === '#4a2430')
      return {
        hearts: c.lives,
        n: c.progress,
        wrong: c.wrong,
        cars: [...new Map(cars.map((t) => [t.w, t])).values()],
      }
    })
  // Wait for the wagons themselves, standing still, never for a fixed time: on a slow computer the first one was not there yet after four seconds (30 Dec 2026).
  const until = async (ok) => {
    let old = ''
    for (let i = 0; i < 300; i++) {
      const s = await snap(), here = JSON.stringify(s.cars.map((x) => [x.w, Math.round(x.x), Math.round(x.y)]))
      if (ok(s) && here === old) return s
      old = here
      await p.waitForTimeout(120)
    }
    return snap()
  }
  try {
    await go(p)
    await p.touchscreen.tap(16, 240)
    const deals = await p.evaluate(
      ({ target, other }) => {
        const q = window.__quest
        q.closeAll()
        q.play('carriles')
        q.unlockAll()
        // Use five known slots as in the contract, with recorded phrases
        // as a stress pack. A brand-new ID has a free first miss.
        const known = q.session().pool()
        const bank = [target, ...other].map((es, i) => ({
          es,
          id: known[i].id,
          en: '',
          emoji: '',
          cat: 'phrase',
        }))
        for (let i = 1; i <= 45; i++) {
          q.play('frases', bank, undefined, 1)
          if (q.session().cur.es === target) return i
        }
        return 0
      },
      { target, other },
    )
    assert(deals, 'target missing')
    const start = await until((s) => s.cars.some((x) => x.w === 'Yo') && s.cars.length > 1)
    const yo = start.cars.find((x) => x.w === 'Yo')
    assert(yo, 'first car')
    await tap(p, yo)
    const second = await until((s) => !s.cars.some((x) => x.w === 'Yo') && s.cars.some((x) => x.w.toLowerCase() === 'tengo'))
    await shot(p, dir + '/' + key + '-choice')
    const same = second.cars.filter((x) => x.w.toLowerCase() === 'tengo')
    assert(!second.cars.some((x) => x.w === 'Yo') && same.length, 'first touch did not couple')
    const picked = same.find((x) => x.w === 'Tengo') || same[0]
    await tap(p, picked)
    const result = await until((s) => s.wrong !== start.wrong || (s.cars.some((x) => x.w === 'agua') && !s.cars.some((x) => x.w === picked.w)))
    await shot(p, dir + '/' + key + '-after')
    if (result.wrong === start.wrong) {
      const last = result.cars.find((x) => x.w === 'agua')
      assert(last)
      await tap(p, last)
      await until((s) => s.n !== start.n)
    }
    const end = await snap()
    const row = {
      key,
      deals,
      cars: second.cars.map((x) => x.w),
      picked: picked.w,
      before: start.hearts,
      after: end.hearts,
      wrong: end.wrong,
      progress: end.n,
    }
    console.log(JSON.stringify(row))
    fs.appendFileSync(dir + '/results.jsonl', JSON.stringify(row) + '\n')
    if (process.env.BEFORE) assert(same.length === 2 && row.wrong === 1 && end.hearts === start.hearts - 1)
    else assert(same.length === 1 && row.wrong === 0 && end.hearts === start.hearts && end.n === 1)
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const [a, l] of [
    ['6', false],
    ['8', true],
    ['adult', false],
  ])
    await attempt(a, l)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
