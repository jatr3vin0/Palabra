// Held picture after a deliberate miss, at normal speed, no solve or clock.
const { phone, read, go, tap, shot } = require('./phone.cjs')
const dir = process.argv[2]
async function run(attempt, age, n) {
  const { page: p, browser, android } = await phone(age, dir)
  const hold = await require('./touch.cjs')(p, android)
  const wait = (ms) => p.waitForTimeout(ms)
  try {
    await go(p)
    await p.touchscreen.tap(16, 240)
    await p.evaluate((level) => {
      const q = window.__quest
      q.closeAll()
      q.play('carriles')
      q.unlockAll()
      const bank = q
        .session()
        .pool()
        .filter((w) => w.emoji)
        .slice(0, 100)
      q.play('conecta', bank, undefined, level)
    }, n)
    let first
    for (let k = 0; k < 160; k++) {
      await wait(250)
      first = await p.evaluate(read)
      if (first.prompt && first.heard === first.prompt && first.pics.filter((x) => !x.ink).length >= 3) break
    }
    const { prompt: cue, heard, img, pics } = first
    const bad = pics.find((x) => !x.ink && x.id !== img)
    const good = pics.find((x) => !x.ink && x.id === img)
    if (!bad || !good || !cue || cue !== heard) throw Error('Missing opening cue')
    await wait(600)
    // Look once more: on a slow computer the board may still have moved since the first look (30 Dec 2026: the tap went to the old place).
    const now = (await p.evaluate(read)).pics.find((x) => x.id === bad.id) ?? bad
    await tap(p, now)
    await p.waitForFunction(() => window.__quest.session().wrong > 0).catch(async () => {
      const s = await p.evaluate(() => { const c = window.__quest.session(); return { t: c.t, right: c.right, wrong: c.wrong, cruising: c.cruising, correcting: !!c.correcting, asked: c.cur?.es, scene: c.scene.dbg?.() } })
      await shot(p, dir + '/' + attempt + '-tap')
      throw Error('The tap on a wrong picture did not count: ' + JSON.stringify({ first: [bad.x, bad.y], tapped: [now.x, now.y], s, then: (await p.evaluate(read)).pics.map((x) => [x.id, x.x, x.y]) }).slice(0, 900))
    })
    await p.waitForFunction(() => !window.__quest.session().correcting, null, { timeout: 12000 })
    // The question comes back with its word and its speaker. It is waited for, eight seconds at most: 1.4 seconds were too short for a computer that paints ten pictures a second (30 Dec 2026).
    let after
    for (let k = 0; k < 32; k++) {
      await wait(250)
      after = await p.evaluate(read)
      if (after.prompt === cue && after.buttons.some((x) => x.a === 'Escuchar')) break
    }
    const speaker = after.buttons.find((x) => x.a === 'Escuchar')
    await shot(p, dir + '/' + attempt + '-return')
    const old = await p.evaluate(() => window.familyHeard?.time)
    if (speaker) {
      await tap(p, speaker)
      await p
        .waitForFunction(
          ({ old, cue }) => window.familyHeard?.time > old && window.familyHeard.word === cue,
          { old, cue },
          { timeout: 5000 },
        )
        .catch(() => {})
    }
    const replayed = await p.evaluate(
      ({ old, cue }) => window.familyHeard?.time > old && window.familyHeard.word === cue,
      { old, cue },
    )
    await hold([good], 1550, wait)
    await wait(700)
    const end = await p.evaluate(read)
    const pass =
      after.prompt === cue && replayed && after.g?.n === 0 && after.g?.h === first.g.h - 1 && end.g?.n === 1
    console.log(
      JSON.stringify({
        attempt,
        age,
        n,
        cue,
        after: after.prompt,
        speaker: !!speaker,
        replayed,
        hearts: after.g?.h,
        progress: end.g?.n,
        pass,
      }),
    )
    if (!pass) process.exitCode = 1
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const [i, a] of ['adult', '6', '8'].entries()) await run(i + 1, a, Number(process.argv[3] || 1))
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
