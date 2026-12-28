// Compact portable evidence. Preserve raw attempts separately on the test machine.
const fs = require('node:fs')
const base = process.argv[2]
const parse = (x) => JSON.parse(x)
const lines = (name) =>
  fs
    .readFileSync(base + '/' + name, 'utf8')
    .trim()
    .split('\n')
const summary = (p) => parse(lines(p + '/summary.json').join(''))
const runs = ['year/5', 'year/6', 'year2/8', 'year/14', 'year2/adult', 'reading/8', 'readers/adult']
const trials = runs.map((folder) => {
  const v = summary(folder)
  const events = lines(folder + '/events.ndjson').map(parse)
  const seen = events.filter((e) => e.type === 'view')
  const end = events.filter((e) => e.type === 'end')
  const noTarget = events.filter(
    (e) =>
      e.type === 'stall' &&
      ['find', 'recap'].includes(e.where) &&
      !e.s.buttons.some((b) => b.card === e.s.word),
  )
  const wrap = (e) => [
    e.date,
    e.where,
    e.s.step,
    e.s.word,
    e.s.buttons.filter((b) => b.card).map((b) => b.card),
  ]
  const training = events.filter((e) => e.type === 'hold' && e.points.length >= 3).length
  const role =
    folder === 'readers/adult'
      ? 'five-visit reader control'
      : folder === 'reading/8'
        ? 'reader follow-up'
        : 'initial annual'
  const last = (e) => e && [e.date, e.where, e.spent, e.g?.n, e.st?.[0]]
  const game = seen.filter((e) => e.st || e.g)
  const sum = (n) => n.reduce((a, b) => a + b, 0)
  const medals = (v) => sum(Object.values(v.stars || {}))
  const loss = seen.filter(
    (e, i) => e.view === 'result' && seen[i - 1]?.view !== 'result' && e.buttons.includes('¡Casi!'),
  )
  const milestone = end
    .filter((e, i) => e.state.route > (end[i - 1]?.state.route || 0))
    .map((e) => [e.date, e.state.route])
  const gearSurvived = events.filter(
    (e) => e.type === 'close' && Object.values(e.state.gear || {}).some(Boolean),
  ).length
  const times = events.filter((e) => e.type === 'load').map((e) => e.ms)
  const earlier = events.filter((e) => e.type === 'load').map((e) => e.state.bytes)
  const answer = {
    role,
    folder,
    ...v,
    training,
    milestone,
    observedLossTransitions: loss.length,
    reached: last(game.at(-1)),
    missingTargetOnStall: noTarget.map(wrap),
    nonemptyGearOnClose: gearSurvived,
    visitStarts: [...new Set(events.filter((e) => e.type === 'load').map((e) => e.wide))],
    initialBytes: earlier[0],
    sampleMs: [times.slice(0, 5), times.slice(-5)],
    starCheck: end.at(-1) ? medals(end.at(-1).state) : null,
  }
  return answer
})
const objlog = (file) => lines(file).map((s) => parse(s.slice(s.indexOf('{'))))
const blind = lines('blind.log').map((s) => {
  const [age, , entered, changes, seconds] = s.split(' ')
  const { stars, route, coins, learned, right, wrong } = parse(s.slice(s.indexOf('{')))
  return { age, entered, changes: +changes, seconds: +seconds, stars, route, coins, learned, right, wrong }
})
const check = (log) =>
  lines(log).map((s) => {
    const i = s.indexOf('{')
    return i === -1 ? s : { test: s.slice(0, i).trim(), ...parse(s.slice(i)) }
  })
const proof = {
  midnight: lines('midnight/adult/events.ndjson')
    .map(parse)
    .filter((e) => e.type === 'midnight'),
  freeze: lines('newproofs/earned-6/events.ndjson')
    .map(parse)
    .filter((e) => e.type === 'resume'),
  baseline: check('earned.log'),
  merged: check('newearned.log'),
  transfer: check('transfer.log'),
  newstorage: check('quota.log'),
  retests: check('newproof.log'),
  network: check('newnet.log'),
  blind,
  palm: objlog('palm.log'),
}
const profiles = ['A', 'B'].map((k) => summary('shared/' + k))
const data = { initial: '01af6d6ba', withProfiles: 'ab38eee2e', trials, profiles, proof }
console.log(
  'Trials:',
  trials.map((e) => [e.age, e.dates, e.route, e.stars, e.learned, e.observedLossTransitions]),
)
if (process.argv[3]) {
  if (
    trials.some((t) => t.dates !== (t.folder === 'readers/adult' ? 5 : t.expected) || t.exceptions.length) ||
    profiles.some((p) => !p.ok) ||
    proof.transfer.length !== 2 ||
    proof.merged.length !== 3 ||
    proof.palm.length !== 3 ||
    blind.length !== 5
  )
    throw Error('Incomplete trials, inspect the event log')
  fs.writeFileSync(process.argv[3], JSON.stringify(data, null, 2) + '\n')
}
