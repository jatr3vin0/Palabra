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
      (document.body?.dataset.screen === 'play' || this.canvas.closest('[data-path]')) &&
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
  // Watch the painted yellow hint around a train car. Use only the
  // stroke center. The non-reader never receives the lettering.
  const stroke = c.stroke
  let circle, ring
  for (const kind of ['arc', 'ellipse']) {
    const trace = c[kind]
    c[kind] = function (x, y, r, ...args) {
      circle = undefined
      if (this.canvas.isConnected && this.strokeStyle === '#ffe37a' && r > 60) {
        const m = this.getTransform(),
          b = this.canvas.getBoundingClientRect()
        circle = {
          canvas: this.canvas,
          x: b.left + ((m.a * x + m.c * y + m.e) * b.width) / this.canvas.width,
          y: b.top + ((m.b * x + m.d * y + m.f) * b.height) / this.canvas.height,
        }
      }
      return trace.call(this, x, y, r, ...args)
    }
  }
  c.stroke = function (...args) {
    if (circle?.canvas === this.canvas && this.strokeStyle === '#ffe37a')
      ring = { ...circle, t: performance.now() }
    circle = undefined
    return stroke.apply(this, args)
  }
  window.familyRing = () =>
    ring && performance.now() - ring.t < 70 && document.elementFromPoint(ring.x, ring.y) === ring.canvas
      ? { x: ring.x, y: ring.y }
      : null
  window.familyLetters = () =>
    text.filter(
      (b) => performance.now() - b.t < 50 && document.elementFromPoint(b.x, b.y)?.tagName === 'CANVAS',
    )
}
