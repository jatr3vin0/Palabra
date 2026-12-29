// Preserve all first failures even when a later replay is green.
const fs = require('node:fs')
const { roster } = require('../../qa/game-contract.cjs')
const { skip } = require('./levels.cjs')
const root = process.argv[2]
const expected = new Set(
  roster.flatMap((id) =>
    Array.from({ length: 10 }, (_, i) => i + 1)
      .filter((l) => !skip(id, l))
      .map((l) => id + '/' + l),
  ),
)
const read = (p) =>
  fs.existsSync(root + '/' + p)
    ? fs
        .readFileSync(root + '/' + p, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : []
if (expected.size !== 544) throw Error('Unexpected roster')
const out = []
const flags = []
const totals = {}
for (const age of ['5', '6', '8', '14', 'adult']) {
  function rows(dir) {
    const m = new Map()
    for (const r of read(dir + '/' + age + '.jsonl')) {
      if (r.age !== age || !expected.has(r.key) || m.has(r.key))
        throw Error('Wrong, unknown or duplicate: ' + dir + '/' + age + ' ' + r.key)
      m.set(r.key, r)
    }
    return m
  }
  const a = rows('grid'),
    bad = rows('miss'),
    replays = [1, 2, 3].map((n) => rows('retry' + n))
  let wins = 0,
    loss = 0,
    wrong = 0,
    targets = 0,
    taps = 0,
    repeat = 0,
    clean = 0,
    force = 0
  const sum = () => ({ age, first: a.size, wins, loss, wrong, targets, taps, repeat, clean, force })
  for (const key of expected) {
    const x = a.get(key),
      d = bad.get(key)
    const attempts = replays.map((b) => b.get(key)).filter(Boolean)
    const valid = (x) =>
      x?.ended &&
      x.presses >= 2 &&
      x.back &&
      x.cut &&
      x.interrupted &&
      (!x.win || (x.progress >= x.goal && x.right >= x.goal))
    const r = valid(x) ? x : attempts.find(valid)
    if (x?.errors.length) {
      const success = attempts.filter((b) => valid(b) && !b.errors.length).length
      flags.push([age, key, x.errors.slice(0, 2).join(' '), attempts.length, success])
      repeat++
      if (success === 3) clean++
    }
    if (r) {
      wins += +r.win
      loss += +!r.win
      wrong += r.wrong
      targets += +(r.offTarget > 0)
      taps += r.presses
    }
    const denied =
      d && r && d.wide !== r.wide && !d.win && d.ended && d.wrong > 0 && d.progress === 0 && !d.errors.length
    if (denied) force++
    if (
      !x ||
      !r ||
      !denied ||
      (x?.errors.length && (attempts.length !== 3 || attempts.some((b) => !valid(b) || b.errors.length)))
    )
      process.exitCode = 1
    out.push(
      [
        age,
        key,
        r?.wide ? 'L' : 'P',
        r?.presses,
        r?.win ? 'W' : r ? 'L' : '?',
        r?.progress,
        r?.goal,
        r?.wrong,
        denied ? d.wrong : '?',
        x?.errors.length,
        attempts.length,
      ].join(','),
    )
  }
  totals[age] = sum()
}
console.table(totals)
console.log(flags.length, 'alerts')
const lines = [
  'age,game/level,start,taps,result,progress,goal,misses,forced_misses,first_errors,replays',
  ...out,
]
fs.writeFileSync(root + '/grid.csv', lines.join('\n') + '\n')
fs.writeFileSync(root + '/alerts.json', JSON.stringify(flags, null, 2) + '\n')
// One line per game and level, keeping both orientations and all four
// post-merge builds. Don't accept an omitted case replaced by a duplicate.
let reference
const summary = ['run,view,game,level,A,B,C,D,E,failed,lucky_rechecks']
for (const run of ['all', 'final', 'wfinal', 'release'])
  for (const v of ['p', 'l']) {
    const a = read(run + '-' + v)
    const identity = a
      .map(({ id, level, test, pack, floor, lane, sameSocket, mazeRoute }) =>
        JSON.stringify([id, level, test, pack, floor, lane, sameSocket, mazeRoute]),
      )
      .sort()
    reference ??= identity
    if (JSON.stringify(reference) !== JSON.stringify(identity)) throw Error('Changed cases: ' + run + '/' + v)
    for (const id of roster)
      for (let level = 1; level <= 10; level++) {
        const batch = a.filter((x) => x.id === id && x.level === level)
        const n = 'ABCDE'.split('').map((t) => batch.filter((x) => x.test === t && x.pass).length)
        summary.push(
          [
            run,
            v,
            id,
            level,
            ...n,
            batch.filter((x) => !x.pass).length,
            batch.filter((x) => x.luckyWin).length,
          ].join(','),
        )
        if (!batch.some((x) => x.test === 'A' && x.win && x.ended && x.progress >= x.goal))
          process.exitCode = 1
      }
    const failures = a.filter((x) => !x.pass)
    const reached = new Set(a.filter((x) => x.test === 'A' && x.win).map((x) => x.id + '/' + x.level))
    console.log(
      run,
      v,
      a.length,
      'failed',
      failures.length,
      'won',
      reached.size,
      'blind rechecks',
      a.filter((x) => x.luckyWin).length,
    )
    if (
      failures.length ||
      reached.size !== 550 ||
      a.length !== 4291 ||
      fs.readFileSync(root + '/' + run + '-' + v + '.status', 'utf8').trim() !== '0'
    )
      process.exitCode = 1
  }
fs.writeFileSync(root + '/contracts.csv', summary.join('\n') + '\n')
const pads = ['phone,game/level,old_anomalies,new_anomalies,touches']
for (const phone of ['A', 'B', 'C']) {
  const before = new Map(read('pads/' + phone + '.jsonl').map((x) => [x.key, x]))
  const after = new Map(read('pads-fixed/' + phone + '.jsonl').map((x) => [x.key, x]))
  let failures = 0,
    received = 0
  for (const id of roster)
    for (let i = 1; i <= 10; i++) {
      const key = id + '/' + i
      const x = before.get(key),
        y = after.get(key)
      if (!x || !y || y.anomalies.length || y.errors.length || (!y.touched && id !== 'vuelo')) failures++
      received += y?.touched ?? 0
      pads.push([phone, key, x?.anomalies.length, y?.anomalies.length, y?.touched].join(','))
    }
  console.log(phone, after.size, received, failures)
  if (failures) process.exitCode = 1
}
fs.writeFileSync(root + '/pads.csv', pads.join('\n') + '\n')
