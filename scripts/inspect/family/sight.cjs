// Follow only the paintings actually sent to the screen. No answer key, scene
// helpers or hidden locations. The same sprite sheet cell can appear anywhere.
module.exports = function sight() {
  const out = [],
    tags = new WeakMap(),
    proto = CanvasRenderingContext2D.prototype,
    draw = proto.drawImage
  proto.drawImage = function (image, ...args) {
    const result = draw.call(this, image, ...args)
    const source = image.currentSrc?.match(/pictos\/s(\d+)\.webp/)
    if (source && args.length === 2 && this.canvas.width === 192)
      tags.set(this.canvas, 'pic:' + source[1] + ':' + Math.round(-args[0] / 192 - args[1] / 64))
    const id = tags.get(image)
    if (id && this.canvas.isConnected) {
      const [x, y, w, h] = args.slice(-4),
        m = this.getTransform(),
        r = this.canvas.getBoundingClientRect()
      if (r.width && r.height) {
        const a = x + w / 2,
          b = y + h / 2
        out.push({
          id,
          x: Math.round(r.x + ((a * m.a + b * m.c + m.e) * r.width) / this.canvas.width),
          y: Math.round(r.y + ((a * m.b + b * m.d + m.f) * r.height) / this.canvas.height),
          w: Math.abs((w * m.a * r.width) / this.canvas.width),
          t: performance.now(),
        })
        if (out.length > 90) out.splice(0, 45)
      }
    }
    return result
  }
  window.familyPictures = () => {
    const t = performance.now(),
      a = new Map()
    for (const v of out)
      if (
        t - v.t < 144 &&
        v.w > 24 &&
        v.x > 0 &&
        v.y > 0 &&
        v.x < innerWidth &&
        v.y < innerHeight &&
        document.elementFromPoint(v.x, v.y)?.tagName === 'CANVAS'
      )
        a.set(v.id, v)
    return [...a.values()]
  }
}
