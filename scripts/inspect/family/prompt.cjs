// A board may have several successive requests. Hold the currently heard
// picture, never the previous one while the new board is powering up.
module.exports = async function connect({ s, hold, wait, log, fail }) {
  if (s.g?.id !== 'conecta' || s.buttons.some((b) => b.a === 'Seguir')) return false
  const cue = s.prompt
  const pictures = s.pics.filter((x) => x.w >= 17)
  const card = pictures.find((p) => p.id === s.img && !p.ink) || pictures.find((p) => p.ink && p.id === cue)
  if (cue && cue === s.heard && card) {
    const item = (fail && pictures.find((p) => p.id !== s.img && !p.ink)) || card
    const { x, y } = item
    log('wire', { cue, heard: s.heard, progress: s.g.n, x, y, match: item === card })
    await hold([{ x, y }], 1350, wait)
  }
  await wait(300)
  return true
}
