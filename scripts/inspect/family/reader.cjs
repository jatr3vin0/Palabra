// Separate sensitivity run. Can a reader who uses the printed fragments
// rather than tapping only pictures get past the sentence train?
module.exports = async ({ s, p, notes, touch, wait, log, spent, fail, by }) => {
  const id = s.g?.id
  if (!['frases', 'ahorcado'].includes(id) || by(/^Seguir$/)) return false
  const ink = await p.evaluate(() => window.familyLetters())
  const key = [id, s.word, s.g.n, s.g.h].join('/')
  if (notes.key !== key) {
    Object.assign(notes, { key, rest: '', chosen: new Set(), start: spent, learned: false, shown: false })
  }
  if (id === 'frases' && notes.learned && spent - (notes.played ?? notes.start) > 4200) {
    // A tap on a departing wagon may have missed. Listen again.
    notes.learned = false
    notes.rest = ''
    notes.played = spent
  }
  if (s.heard === s.word && !notes.learned) {
    notes.rest = s.heard.trim()
    notes.learned = true
  }
  if (spent - notes.start > 2800 && !notes.learned) {
    const play = by(/^Escuchar$/)
    if (play) {
      await touch(play)
      notes.start = spent
    }
  }
  const unique = [...new Map(ink.map((e) => [e.x + ':' + e.y + ':' + e.w, e])).values()]
  let choice, decoy
  if (id === 'frases') {
    const movable = unique.filter((b) => b.color === '#4a2430' && b.w.trim())
    choice = movable.filter((b) => notes.rest.startsWith(b.w)).sort((a, b) => b.w.length - a.w.length)[0]
    decoy = movable.find((b) => b !== choice)
  } else {
    const folded = notes.rest
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u0301\u0308]/g, '')
      .normalize('NFC')
    const keys = unique.filter((b) => /^[A-ZÑ]$/.test(b.w) && !notes.chosen.has(b.w) && b.color === '#ffffff')
    choice = keys.find((b) => folded.includes(b.w))
    decoy = keys.find((b) => !folded.includes(b.w))
  }
  if (!notes.shown && spent - notes.start > 1500) {
    log('ink', { key, shown: unique.slice(-23), heard: s.heard })
    notes.shown = true
  }
  if (choice && spent - notes.start > 610) {
    const next = fail && decoy && !notes.missed ? decoy : choice
    if (next !== choice) notes.missed = true
    else if (id === 'frases') notes.rest = notes.rest.slice(next.w.length).trim()
    notes.chosen.add(next.w)
    notes.played = spent
    log('letter', { key, printed: next.w, x: next.x, y: next.y })
    await touch(next)
  }
  await wait(525)
  return true
}
