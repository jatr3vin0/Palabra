// A server-side blackout, independent of the browser offline switch. This
// server exists only for one test context. Do not take down the team's preview.
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path')
const { phone, go, shot, url } = require('./phone.cjs'),
  ledger = require('./ledger.cjs')
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
}
async function test(age) {
  const dir = process.argv[2] + '/net-' + age
  const { browser, page: p, context, log } = await phone(age, dir, age === '6')
  let offline = false,
    drops = 0,
    slow = 0
  const root = path.resolve(process.env.BUILD || 'dist-quest')
  const server = http.createServer((req, res) => {
    if (offline) {
      drops++
      req.socket.destroy()
      return
    }
    const u = new URL(req.url, 'http://localhost'),
      file = path.resolve(root, '.' + (u.pathname === '/' ? '/index.html' : u.pathname))
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(404)
      res.end()
      return
    }
    const content = fs.readFileSync(file)
    const send = () => {
      if (res.destroyed) return
      res.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'application/octet-stream',
        'Content-Length': content.length,
      })
      res.end(content)
    }
    if (u.pathname.startsWith('/pictos/')) {
      slow++
      setTimeout(send, 1750)
    } else send()
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  const address = 'http://127.0.0.1:' + server.address().port + '/'
  // the lesson of the thumbs belongs to the first road, and that opens after the three games of the city (owner, 30 Dec 2026): they are won here
  await context.addInitScript(() => {
    const k = 'palabra.quest.save.v1'
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, stops: { ciudad: 3 } }))
  })
  try {
    await p.goto(address)
    await p.waitForFunction(() => !!window.__quest)
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await p.locator('[data-pilgrim=girl]').tap()
    await p.locator('.pal-title .pal-next').tap()
    await p.waitForSelector('[data-meet=basics]')
    await p.waitForTimeout(280)
    await shot(p, dir + '/slow')
    for (const w of ['derecha', 'izquierda', 'salta', 'abre']) {
      const card = p.locator('[data-meet=basics][data-now="' + w + '"]')
      await card.waitFor({ timeout: 8000 })
      await p.waitForTimeout(650)
      await card
        .locator('[aria-label="' + w + '"]')
        .last()
        .tap()
    }
    await p.waitForSelector('[data-word]', { timeout: 12000 })
    await p.waitForTimeout(2000)
    const before = await p.evaluate(ledger)
    await p.close()
    offline = true
    const q = await context.newPage()
    let message = ''
    try {
      await q.goto(address, { waitUntil: 'domcontentloaded' })
      await q.waitForFunction(() => !!window.__quest)
      await q.waitForTimeout(1200)
      await shot(q, dir + '/cold')
      await q.locator('.pal-next').first().tap()
      await q.waitForTimeout(3800)
      await shot(q, dir + '/continue')
    } catch (e) {
      message = e.message.slice(0, 106)
      await shot(q, dir + '/failed').catch(() => {})
    }
    const cold = await q
      .evaluate(() => ({
        loaded: !!window.__quest,
        screen: document.body.dataset.screen,
        lesson: document.querySelector('[data-meet]')?.dataset.meet,
      }))
      .catch(() => null)
    offline = false
    await q.goto(address)
    await q.waitForFunction(() => !!window.__quest)
    await q.waitForTimeout(850)
    const after = await q.evaluate(ledger)
    log('result', { before, after, slow, drops, cold, message })
    // Without the line the game must open, and nothing learned may be missing afterwards. (Until 29 Dec 2026 this only printed what it saw.)
    const ok = cold?.loaded && !message && drops > 0 && after.basics >= before.basics
    if (!ok) process.exitCode = 1
    console.log(age, ok ? 'ok' : 'FAULT', JSON.stringify({ slow, drops, cold, basics: after.basics, message }))
  } finally {
    await browser.close()
    server.close()
    server.closeAllConnections()
  }
}
;(async () => {
  for (const a of ['8', '6', 'adult'])
    await test(a).catch((e) => {
      process.exitCode = 1
      console.log(a, 'not proven', e.message.slice(0, 120))
    })
})()
