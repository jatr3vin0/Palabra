// Read only observation logs. Never add guessed progress to a partial visit.
const fs = require('node:fs')
const dir = process.argv[2]
// A separate short run is never added to the year totals.
const opening = process.argv[3] === '--opening'
const data = []
for (const [phone, ages] of Object.entries({ A: ['5', 'adult'], B: ['6', '14'], 8: ['8'] })) {
  const file = dir + '/' + phone + '/events.ndjson'
  if (!fs.existsSync(file)) {
    process.exitCode = 1
    continue
  }
  const events = fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .slice(0, -1)
    .filter(Boolean)
    .map((s) => JSON.parse(s))
  for (const age of ages) {
    const all = events.filter((e) => e.age === age)
    const list = (type) => all.filter((e) => e.type === type)
    const ends = list('end')
    const final = ends.at(-1)?.state
    const views = list('view')
    const games = [...new Set(views.filter((v) => v.g).map((v) => v.g.id + '/' + v.g.l))]
    const roads = [...new Set(views.filter((v) => v.st).map((v) => v.where))]
    const stalls = list('stall').map((e) => e.where)
    const pictures = list('picture')
    const matching = pictures.filter((x) => x.listened && x.heard === x.word)
    const other = pictures.filter((x) => !x.listened || x.heard !== x.word)
    const best = {}
    for (const v of views) if (v.g) best[v.where] = [Math.max(v.g.n, best[v.where]?.[0] || 0), v.g.goal]
    const row = {
      age,
      phone: phone === '8' ? 'C' : phone,
      visits: ends.length,
      months: new Set(ends.map((x) => x.date.slice(0, 7))).size,
      minutes: Math.round(ends.reduce((s, x) => s + x.spent, 0) / 60000),
      route: final?.route,
      coins: final?.coins,
      right: final?.right,
      wrong: final?.wrong,
      met: final?.mastery,
      learned: final?.learned,
      heard: list('listen').length,
      arrows: list('hold').length,
      pictures: pictures.length,
      matchingCue: matching.length,
      differentChoice: matching.filter((x) => !x.match).length,
      withoutConfirmedCue: other.length,
      unconfirmedGames: [...new Set(other.map((x) => x.where))],
      bestObserved: best,
      turns: list('turn').length,
      opens: list('load').length,
      mistakenPicture: list('picture').filter((p) => !p.match).length,
      lanes: list('lane').length,
      drum: list('drum').length,
      wire: list('wire').length,
      games,
      roads,
      stalls: stalls.length,
      stoppedAt: [...new Set(stalls)],
      bothWays: new Set(views.filter((x) => x.g || x.st).map((x) => x.wide)).size === 2,
      errors: list('error').length,
      exceptions: list('exception').length,
      seen: views.at(-1)?.where,
      lastDay: ends.at(-1)?.date,
      visitsByDay: ends.map((x) => [
        x.date,
        x.end,
        x.state.route,
        x.state.right,
        x.state.wrong,
        x.state.coins,
      ]),
    }
    console.log(
      age,
      row.visits,
      row.seen,
      row.route,
      row.heard,
      row.pictures,
      row.wrong,
      row.stalls,
      row.errors,
      row.exceptions,
    )
    if (
      row.visits !== (opening ? 2 : age === '8' ? 24 : 16) ||
      row.months !== (opening ? 1 : 12) ||
      !row.heard ||
      !row.arrows ||
      !row.matchingCue ||
      row.withoutConfirmedCue ||
      row.route < 1 ||
      !row.wrong ||
      row.exceptions ||
      row.errors ||
      !row.bothWays
    )
      process.exitCode = 1
    data.push(row)
  }
}
fs.writeFileSync(dir + (opening ? '/openings.json' : '/journeys.json'), JSON.stringify(data, null, 2) + '\n')
