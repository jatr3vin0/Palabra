// Read persisted state separately from the displayed state, including after a cold start.
module.exports = function ledger() {
  const id = Number(localStorage.getItem('familia.who') || 1)
  const prefix = id > 1 ? 'p' + id + ':' : ''
  const read = (name) => JSON.parse(localStorage.getItem(prefix + 'palabra.quest.' + name + '.v1') || '{}')
  const m = read('mastery'),
    e = read('engage'),
    s = read('save')
  const a = Object.values(m)
  const learned = (c) =>
    c.box >= 2 &&
    !c.recovering &&
    (c.firstDay === undefined
      ? c.challenge === undefined
      : c.otherDay &&
        c.otherGame &&
        c.right >= 3 &&
        (c.challenge === undefined ||
          (c.challenge && c.right - (c.easy ?? 0) / 2 >= 2.5 && (c.right >= c.wrong + 3 || c.streak >= 5))))
  const sum = (f) => a.reduce((n, c) => n + (c[f] || 0), 0)
  return {
    hero: s.gender,
    basics: s.basics,
    coins: s.coins,
    route: s.route || 0,
    gear: s.gear,
    worn: s.worn,
    stars: s.stars,
    cleared: s.cleared,
    visits: e.days,
    date: e.lastDay,
    chests: e.chestsOpened,
    pending: e.pendingChests?.length,
    stops: s.stops,
    mastery: a.length,
    right: sum('right'),
    wrong: sum('wrong'),
    learned: a.filter(learned).length,
    bytes: Object.keys(localStorage)
      .filter((k) => k.startsWith('palabra.'))
      .reduce((n, k) => n + localStorage[k].length, 0),
  }
}
