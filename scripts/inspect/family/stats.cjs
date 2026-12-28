// Reconcile the chronological event log, independently of any result animation.
const fs = require('node:fs'),
  path = require('node:path'),
  calendar = require('./calendar.cjs')
const sum = (xs) => xs.reduce((a, x) => a + x, 0)
const total = (o) => sum(Object.values(o || {}))
const median = (a) => (a.length ? [...a].sort((a, b) => a - b)[Math.floor(a.length / 2)] : null)
function summarize(base, age) {
  const file = path.join(base, age, 'events.ndjson')
  const text = fs.readFileSync(file, 'utf8')
  const events = text
    .split('\n')
    .slice(0, -1)
    .map((x) => JSON.parse(x))
  const of = (type) => events.filter((e) => e.type === type),
    closed = of('end'),
    intended = calendar(age).filter((d) => d.play)
  const loads = of('load'),
    screens = of('view'),
    end = closed.at(-1)?.state || {}
  const games = new Set(),
    roads = new Set(),
    latest = {},
    issues = [],
    cuts = {},
    groups = {},
    gaps = []
  let last = null,
    prev = null,
    anchor = null
  for (const e of events) {
    if (e.type === 'close') {
      last = e
      cuts[e.reason] = (cuts[e.reason] || 0) + 1
    }
    if (e.type === 'load' && last) {
      const a = last.state,
        b = e.state
      for (const k of ['route', 'mastery', 'right', 'wrong', 'chests', 'visits'])
        if (b[k] < a[k]) issues.push([e.date, k, a[k], b[k]])
      for (const k of ['stars', 'gear', 'stops', 'cleared'])
        for (const key in a[k] || {})
          if ((b[k]?.[key] || 0) < a[k][key]) issues.push([e.date, k, key, a[k][key], b[k]?.[key]])
      if (a.coins !== b.coins) gaps.push([e.date, last.reason, b.coins - a.coins])
      last = null
    }
    if (e.type !== 'view') continue
    if (e.g) games.add(e.g.id + '@' + e.g.l)
    if (e.st) roads.add(e.where)
    if (e.st || e.g) {
      const value = e.st ? e.st[0] : e.g.n
      latest[e.where] = Math.max(latest[e.where] || 0, value)
      if (!prev || prev.where !== e.where || prev.date !== e.date) {
        const group = (groups[e.where] ??= { starts: 0, losses: 0, winResults: 0 })
        group.starts++
        anchor = e
      }
    }
    if (e.view === 'result' && anchor) {
      const group = groups[anchor.where]
      if (e.buttons.some((b) => /¡Casi!|Reintentar|Perdiste/.test(b))) group.losses++
      else if (e.stars > anchor.stars) group.winResults++
      anchor = null
    }
    prev = e
  }
  const hit = of('tap'),
    monthly = closed.map((e) => e.date.slice(0, 7)),
    missing = intended.filter((d) => !closed.some((x) => x.date === d.date))
  const data = {
    age,
    dates: closed.length,
    expected: intended.length,
    missing: missing.map((x) => x.date),
    months: new Set(monthly).size,
    last: closed.at(-1)?.date,
    minutes: Math.round(sum(closed.map((e) => e.spent)) / 60000),
    budget: closed.filter((e) => e.end === 'budget').length,
    loads: loads.length,
    loadMedian: [median(loads.slice(0, 5).map((e) => e.ms)), median(loads.slice(-5).map((e) => e.ms))],
    roads: [...roads],
    games: [...games],
    route: end.route,
    wins: total(end.stops),
    stars: total(end.stars),
    coins: end.coins,
    chests: end.chests,
    armor: end.gear,
    right: end.right,
    wrong: end.wrong,
    learned: end.learned,
    met: end.mastery,
    bytes: end.bytes,
    visits: end.visits,
    latest,
    groups,
    cuts,
    turns: of('turn').length,
    taps: sum(hit.map((t) => t.many)) + of('picture').length + of('lane').length + of('drum').length,
    repeated: hit.filter((x) => x.many > 1).length,
    holds: of('hold').length,
    multi: of('hold').filter((e) => e.points.length > 1).length,
    calls: of('call').length,
    actuallyHidden: of('call').filter((e) => e.hidden).length,
    back: of('back').length,
    offline: of('offline').length,
    rollbacks: of('rollback').length,
    armory: screens.filter((e) => e.view === 'armory').length,
    exceptions: of('exception'),
    errors: of('error').length,
    stalls: of('stall').map((s) => [s.date, s.where, s.s.st?.task ?? s.s.g?.n]),
    regressions: issues,
    coinChanges: gaps,
    transitions: closed
      .filter((e) => ['2027-12-31', '2028-02-29', '2028-03-12', '2028-11-05'].includes(e.date))
      .map((e) => [e.date, e.phone]),
    levels: end.cleared,
    brief: closed.map((e) => [
      e.date,
      e.end,
      Math.round(e.spent / 1000),
      e.state.route,
      e.state.coins,
      e.state.learned,
    ]),
  }
  return data
}
if (require.main === module) {
  const [, , dir, ...ages] = process.argv
  for (const age of ages) {
    const d = summarize(dir, age)
    fs.writeFileSync(dir + '/' + age + '/summary.json', JSON.stringify(d, null, 2))
    console.log(
      age,
      d.dates + '/' + d.expected,
      d.last,
      d.minutes + 'm',
      'road',
      d.route,
      'wins',
      d.wins,
      'earned',
      d.coins,
      d.games.join(','),
      'regressions',
      d.regressions.length,
      'exceptions',
      d.exceptions.length,
      'errors',
      d.errors,
    )
  }
}
module.exports = summarize
