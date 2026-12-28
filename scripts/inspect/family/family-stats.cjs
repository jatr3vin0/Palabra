// Fail closed on unobserved handoffs. The two-player ledger is read after
// every page closes, so a late pagehide write cannot hide behind the UI.
const fs = require('node:fs')
const base = process.argv[2]
for (const phone of ['A', 'B']) {
  const dir = base + '/' + phone
  const ev = fs
    .readFileSync(dir + '/events.ndjson', 'utf8')
    .split('\n')
    .slice(0, -1)
    .map(JSON.parse)
  const of = (t) => ev.filter((e) => e.type === t)
  const finished = of('end'),
    handoffs = of('switch'),
    choices = of('chosen')
  const failures = ev.filter(
    (e) =>
      ['error', 'exception'].includes(e.type) ||
      (e.type === 'chosen' && !e.match) ||
      (e.type === 'switch' && e.changes.length),
  )
  // Back navigates out without a programmatic close. Its before snapshot
  // is the end of that play period, including the active hero's daily gift.
  let active = 0,
    left = false,
    backs = 0
  for (const e of ev) {
    if (e.type === 'chosen') {
      if (active && !left) failures.push({ type: 'missed-close', active, day: e.day })
      active = e.id
    }
    if (e.type === 'back' && e.left) {
      left = true
      backs++
    }
    if (e.type === 'between') {
      const peer = 2 - active
      if (!left || !active || JSON.stringify(e.saved[peer]) !== JSON.stringify(e.before[peer]))
        failures.push(e)
    }
    if (e.type === 'switch') {
      if (active !== e.id) failures.push({ type: 'unexpected-player', expected: active, day: e.day })
      active = 0
    }
    if (left && (e.type === 'between' || e.type === 'chosen')) {
      if (e.type === 'between') active = 0
      left = false
    }
  }
  const people = phone === 'A' ? ['adult', '5'] : ['6', '14']
  const summary = people.map((age, i) => {
    const events = []
    let active = 0
    for (const e of ev) {
      if (e.type === 'chosen') active = e.id
      if (active === i + 1) events.push(e)
    }
    const ends = events.filter((e) => e.type === 'end'),
      views = events.filter((e) => e.type === 'view')
    const times = events.filter((e) => e.type === 'load').map((e) => e.ms)
    const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]
    const last = ends.at(-1)?.state
    return {
      age,
      visits: ends.length,
      months: new Set(ends.map((e) => e.date.slice(0, 7))).size,
      last: ends.at(-1)?.date,
      minutes: Math.round(ends.reduce((a, e) => a + e.spent, 0) / 60000),
      route: last?.route,
      coins: last?.coins,
      met: last?.mastery,
      learned: last?.learned,
      stars: last?.stars,
      gear: last?.gear,
      loadMs: [median(times.slice(0, 5)), median(times.slice(-5))],
      roads: [...new Set(views.filter((e) => e.st).map((e) => e.where))],
      games: [...new Set(views.filter((e) => e.g).map((e) => e.where + '@' + e.g.l))],
      results: ends.map((e) => [
        e.date,
        e.end,
        e.state.route,
        e.state.coins,
        e.state.mastery,
        e.state.learned,
      ]),
    }
  })
  const same = handoffs.filter((e) => e.after[0].words === e.after[1].words && e.after[0].met > 0)
  const ok =
    summary.every((p) => p.visits === 16 && p.months === 12) &&
    choices.length === handoffs.length + backs &&
    !failures.length &&
    !same.length
  const s = {
    phone,
    finished: finished.length,
    selections: choices.length,
    handoffs: handoffs.length,
    backs,
    alternations: handoffs.filter((h, i) => i && h.id !== handoffs[i - 1].id).length,
    inactiveChanges: handoffs.filter((h) => h.changes.length).length,
    identicalNonemptyWordLedgers: same.length,
    failures,
    summary,
    ok,
  }
  fs.writeFileSync(dir + '/summary.json', JSON.stringify(s, null, 2))
  console.log(
    phone,
    s.finished,
    s.selections,
    s.handoffs,
    s.inactiveChanges,
    s.failures.length,
    s.ok,
    summary.map((p) => [p.age, p.visits, p.route, p.coins, p.met, p.learned]),
  )
  if (!ok) process.exitCode = 1
}
