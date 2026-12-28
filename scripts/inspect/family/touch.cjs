// Touchscreen taps for all selections. Chromium supports a native multi-touch
// protocol. Playwright WebKit exposes tap only. Its held thumb below uses a
// real pointer press, paired with a touchscreen tap for the other hand.
module.exports = async (p, android) => {
  const client = android ? await p.context().newCDPSession(p) : null
  return async (points, ms, wait) => {
    if (client) {
      const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
      await send(
        'touchStart',
        points.map(({ x, y }, i) => ({ x, y, id: i + 1 })),
      )
      try {
        await wait(ms)
      } finally {
        await send('touchEnd', [])
      }
    } else {
      const [a, ...rest] = points
      await p.mouse.move(a.x, a.y)
      await p.mouse.down()
      try {
        for (const b of rest) await p.touchscreen.tap(b.x, b.y)
        await wait(ms)
      } finally {
        await p.mouse.up()
      }
    }
  }
}
