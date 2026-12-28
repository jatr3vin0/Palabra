// A list is a succession of prompts, not one permanently highlighted answer.
// Keep a finger off the drum after striking it until a different call appears.
module.exports = async ({ s, notes, fail, touch, wait, log }) => {
  if (s.g?.id !== 'simon') {
    notes.last = ''
    return false
  }
  if (s.buttons.some((x) => x.a === 'Seguir')) return false
  const cue = s.prompt
  if (!cue) notes.last = ''
  if (cue && cue !== notes.last) {
    const card = s.pics.find((pic) => pic.id === s.img || (pic.ink && pic.id === cue))
    const other = s.pics.find((pic) => pic !== card)
    if (card && s.buttons.length) {
      const b = fail && other ? other : card
      await touch(b)
      log('drum', { cue, x: b.x, y: b.y, match: b === card })
      notes.last = cue
    }
  }
  await wait(375)
  return true
}
