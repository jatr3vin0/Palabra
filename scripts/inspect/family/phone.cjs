// Only screen inputs. Never seed a save, call a game action or touch the global clock.
const pw = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path')
const url = process.env.QUEST_URL || 'http://127.0.0.1:18372/'
const sizes = { C: [375, 667], A: [430, 932], B: [360, 640] }
const who = { 5: 'A', 6: 'B', 8: 'C', 14: 'B', adult: 'A' }
async function phone(age, dir, wide = false) {
  const device = who[age],
    android = device === 'B'
  fs.mkdirSync(dir, { recursive: true })
  const [width, height] = sizes[device],
    size = (l) => (l ? { width: height, height: width } : { width, height })
  const browser = await (android || process.env.CHROMIUM ? pw.chromium : pw.webkit).launch()
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: size(wide),
    timezoneId: 'America/Chicago',
    locale: 'en-US',
  })
  const log = (type, data) =>
    fs.appendFileSync(
      path.join(dir, 'events.ndjson'),
      JSON.stringify({ type, at: Date.now(), age, ...data }) + '\n',
    )
  context.on('page', (p) => {
    p.on('pageerror', (e) => log('error', { text: e.message, stack: e.stack?.slice(0, 350) }))
    p.setDefaultTimeout(6500)
  })
  await context.addInitScript(require('./sight.cjs'))
  if (process.env.READER) await context.addInitScript(require('./letters.cjs'))
  // Observe audible clip starts. Never queue, skip or complete media for the app.
  const clips = JSON.parse(fs.readFileSync('public/voice-clips/manifest.json')).clips
  const es = Object.fromEntries(
    Object.values(clips).flatMap((entries) => Object.entries(entries).map(([word, file]) => [file, word])),
  )
  await context.addInitScript((es) => {
    const play = HTMLMediaElement.prototype.play,
      seen = new WeakSet()
    HTMLMediaElement.prototype.play = function (...args) {
      if (!seen.has(this)) {
        seen.add(this)
        this.addEventListener('playing', () => {
          const key = this.currentSrc.split('/voice-clips/')[1]?.split('?')[0]
          if (key && es[key]) window.familyHeard = { word: es[key].replace(/^¡([^!¡ ]+)!$/, (_, w) => w.toLowerCase()) /* voice.ts may lend a word the recording of its shout */, time: performance.now() }
        })
      }
      return play.apply(this, args)
    }
  }, es)
  // A spoken order may use a painting filed under its infinitive.
  // Read the existing picture dictionary, never the correct position.
  const words = JSON.parse(fs.readFileSync('src/quest/data/gloss.json')).w
  await context.addInitScript(
    (refs) => {
      window.familyOrderArt = refs
    },
    Object.fromEntries(
      Object.entries(words)
        .filter(([, v]) => v[2] && v[1])
        .map(([k, v]) => [k, v[1]]),
    ),
  )
  const page = await context.newPage()
  return { browser, context, page, size, log, android, dir }
}
async function go(p) {
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => !!window.__quest)
}
function read() {
  const q = window.__quest,
    s = q?.save(),
    m = [...document.querySelectorAll('[data-meet]')].at(-1),
    road = document.querySelector('[data-path]'),
    stage = [...document.querySelectorAll('[data-stage]')].at(-1)?.dataset.stage
  const c = q?.session(),
    g = c && !c.over && !road && !m && document.body.dataset.screen === 'play' ? c : null
  const st = road && window.__path?.run?.state()
  const buttons = [...document.querySelectorAll('button,[role=button],[data-path] [role=img]')].flatMap(
    (b) => {
      const r = b.getBoundingClientRect(),
        x = Math.round(r.left + r.width / 2),
        y = Math.round(r.top + r.height / 2)
      if (!r.width || !r.height || b.disabled || !b.contains(document.elementFromPoint(x, y))) return []
      const d = b.dataset
      return [
        {
          x,
          y,
          a: b.getAttribute('aria-label') || b.innerText?.trim().split('\n')[0].slice(0, 30) || '',
          replay:
            b.hasAttribute('data-replay') ||
            (!!b.closest('[data-meet=find]') && !b.hasAttribute('data-find') && !b.ariaLabel),
          option: d.option,
          slot: d.slot,
          forge: b.hasAttribute('data-forge'),
          pil: d.pilgrim,
          card: d.match ?? d.find,
          see: d.word,
          skip: d.skip,
          next: b.matches('.pal-next'),
          lit: b.matches('.pal-lit'),
          upgrade: b.matches('[data-upgrade]'),
        },
      ]
    },
  )
  const sound = window.familyHeard
  const heard = sound && performance.now() - sound.time < 9000 ? sound.word : ''
  const numbered = [...document.querySelectorAll('[data-ask] [data-own]')].map((e) => /^🎧\d\s+(.+)$/.exec(e.textContent.trim())?.[1]).find(Boolean) // Conecta: "🎧3 derecha"
  const prompt = numbered || document.querySelector('[data-ask] [data-own]:not([data-en])')?.textContent || ''
  const word = ['simon', 'conecta'].includes(g?.def.id)
    ? prompt
    : m?.dataset.now || (st?.portal ? heard : st?.word) || g?.cur?.es

  const pics = st || g ? window.familyPictures() : []
  const artFor = (es) => {
    const word = q.words.find((w) => w.es === es)
    // A command and a noun can share spelling. Use the exact painting
    // when present on the board, then try the order's infinitive.
    if (word?.emoji && pics.some((p) => p.id === word.emoji)) return word.emoji
    const alias = window.familyOrderArt?.[es]
    if (alias && !word?.en?.includes('!')) {
      const id = alias.startsWith('pic:') ? alias : q.words.find((w) => w.es === alias)?.emoji
      if (id) return id
    }
    return word?.emoji
  }
  const img = (st || g) && word ? artFor(word) : undefined
  // Match genuinely painted word tiles when a road uses print alone.
  if (st?.picking && window.familyLetters) {
    for (const v of window.familyLetters()) {
      if (!/^\p{L}+(?: \p{L}+)*$/u.test(v.w) || pics.some((p) => p.id === v.w)) continue
      pics.push({ id: v.w, x: v.x, y: v.y, w: 32, ink: true })
    }
  }
  if (g) {
    const canvas = q.engine.g.canvas,
      r = canvas.getBoundingClientRect()
    for (const o of q.plates()) {
      const x = Math.round(r.left + (o.x * r.width) / canvas.width),
        y = Math.round(r.top + (o.y * r.height) / canvas.height)
      if (document.elementFromPoint(x, y) !== canvas || !o.label) continue
      const id = o.pic ? artFor(o.label) : o.label
      if (!pics.some((other) => other.id === id))
        pics.push({ id, x, y, w: (o.w * r.width) / canvas.width, ink: !o.pic })
    }
  }
  return {
    pics,
    img,
    heard,
    word,
    prompt,
    view:
      m?.dataset.meet ||
      stage ||
      document.querySelector('[data-journey]')?.dataset.journey ||
      (document.querySelector('[data-armory]')
        ? 'armory'
        : road
          ? 'road'
          : g
            ? 'game'
            : document.body.dataset.screen),
    stage,
    step: m?.dataset.step,
    road: road?.dataset.path,
    st: st || undefined,
    g: g && { id: g.def.id, l: g.level, h: g.lives, n: g.progress, goal: g.goal },
    buttons,
    route: s?.route || 0,
    coins: s?.coins,
    stars: Object.values(s?.stars || {}).reduce((a, b) => a + b, 0),
    wins: Object.values(s?.stops || {}).reduce((a, b) => a + b, 0),
    gear: s?.gear,
    day: s?.day,
    gender: s?.gender,
    muted: s?.muted,
    atPhone: Date.now(),
  }
}
function pick(s, gender = 'girl', fail = false) {
  const b = s.buttons,
    match = (re) => b.find((x) => re.test(x.a))
  if (s.view === 'basics') return b.filter((x) => x.a === s.word).at(-1)
  if (s.view === 'see') return b.find((x) => x.see)
  if (['find', 'recap'].includes(s.view)) return b.find((x) => x.card && (x.card === s.word) !== fail)
  if (s.view === 'how') return b.find((x) => x.skip != null) || match(/Jugar/)
  if (s.view === 'road')
    return match(/^Seguir$/) || b.find((x) => x.lit && /Saltar|Acción|Adelante|Derecha|Izquierda/.test(x.a))
  return (
    b.find((x) => x.next) || b.find((x) => x.pil === gender) || match(/Genial|Abrir|Continuar|Seguir|Empezar/)
  )
}
const tap = (p, b) => p.touchscreen.tap(b.x, b.y)
const shot = (p, name) => p.screenshot({ path: name + '.jpg', quality: 68, timeout: 10000 })
module.exports = { phone, go, read, pick, tap, shot, url, who, sizes }
