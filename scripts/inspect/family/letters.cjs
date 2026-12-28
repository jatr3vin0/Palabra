// Collect the text actually painted by a running game. Neither hidden
// wagons nor unpainted letters count. Keep screen-space centers only.
module.exports = function letters() {
  const text = [],
    c = CanvasRenderingContext2D.prototype,
    ink = c.fillText
  c.fillText = function (word, x, y, ...a) {
    const result = ink.call(this, word, x, y, ...a)
    if (
      this.canvas.isConnected &&
      document.body?.dataset.screen === 'play' &&
      this.globalAlpha > 0.64 &&
      typeof word === 'string' &&
      word.length <= 40
    ) {
      const m = this.getTransform(),
        r = this.canvas.getBoundingClientRect()
      text.push({
        w: word,
        x: Math.round(r.left + ((m.a * x + m.c * y + m.e) * r.width) / this.canvas.width),
        y: Math.round(r.top + ((m.b * x + m.d * y + m.f) * r.height) / this.canvas.height),
        color: this.fillStyle.toString(),
        t: performance.now(),
      })
      if (text.length > 190) text.splice(0, 95)
    }
    return result
  }
  window.familyLetters = () =>
    text.filter((b) => performance.now() - b.t < 50 && document.elementFromPoint(b.x, b.y)?.tagName === 'CANVAS')
}
