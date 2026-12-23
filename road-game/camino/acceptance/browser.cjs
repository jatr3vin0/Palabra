const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
const { createHash } = require('node:crypto')
const path = require('node:path')

const html = readFileSync(path.resolve(__dirname, '../Camino.html'), 'utf8')
const build = createHash('sha256').update(html).digest('hex')
// Read-only observer in module scope. Gameplay, animation, and audio keep their
// production handlers and advance only through the browser event loop.
const observer = `
const acceptanceMotion = []
function sampleAcceptanceMotion() {
 const c = controls()
 const s = c.s
 if (active && bonus && Number.isFinite(s.t) && acceptanceMotion.at(-1)?.t !== s.t) {
  const objects = c.objects || []
  acceptanceMotion.push({
   t: s.t, x: s.x, y: s.y, z: s.z, v: s.v, gold: s.gold, flash: s.flash,
   flipped: s.flipped, deaths: s.deaths, fuse: s.fuse,
   elapsed: s.elapsed, freeze: s.freeze, liftY: s.liftY,
   carry: s.carry, ghost: s.ghost, shot: s.shot, shotX: s.sx, wind: c.wind?.(), ledge: s.ledge,
   normal: objects.some(item => item.k === 'shell' && item.label === 'rebota' && item.used),
   alto: objects.some(item => item.k === 'shell' && item.label === 'alto' && item.used),
   rooftop: objects.some(item => item.k === 'roof' && item.used)
  })
 }
 requestAnimationFrame(sampleAcceptanceMotion)
}
requestAnimationFrame(sampleAcceptanceMotion)
Object.defineProperty(window, 'readAcceptanceMotion', {value: () => acceptanceMotion.slice()})
Object.defineProperty(window, 'readAcceptanceState', {value: () => {
 const control = controls()
 return JSON.parse(JSON.stringify({
  active, inChallenge: Boolean(bonus), measure: control.measure?.(), game: game.s, state: control.s,
  objects: control.objects || control.items, vendor: control.vendor?.(), platforms: control.platforms?.(),
  wagon: control.wagon?.(), wind: control.wind?.(), refuge: control.refuge?.(),
  predator: control.predator?.(), breath: control.breath?.(), cross:control.crossState?.(),
  sleeper:control.sleeperState?.(), spiral:control.spiralState?.(), timber:control.timberState?.(),
  maul:control.maulState?.(), chain:control.chainState?.(), clinic:control.clinicState?.(), seals:control.sealsState?.(),
  night:control.nightState?.(), cave:control.cavernState?.(), inn:control.innState?.(),
  fair:control.fairState?.(), court:control.courtState?.(), house:control.houseNetwork?.(), mine:control.mineState?.(), salt:control.brineState?.(), river:control.riverState?.(), floodChase:control.rushState?.(), castle:control.castleState?.(), sheepField:control.shepherdState?.(), precipice:control.precipiceState?.(), tomb:control.tombState?.(), flatterer:control.flatterState?.(), enchanted:control.dreamState?.(), sloth:control.elasticState?.(), garden:control.bloomState?.(), riverLock:control.lockState?.(), city:control.relayState?.(),
  windMarkers: control.windMarkers?.map(marker => ({...marker, velocity:control.wind(marker.height)})), prompt: el('voice').innerText,
  overlay: panel.hidden ? '' : panel.innerText,
  audioState: audio?.state || 'uninitialized', mute, effects: typeof fx === 'undefined' ? null : fx
 }))
}})
`

async function openChallenge(gameNumber, { mobile = false, armor, viewport = { width: 390, height: 744 }, practice = false, extraObserver = '' } = {}) {
 const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader',
   ...(process.env.CAMINO_FALLBACK_RENDERER ? ['--disable-webgl'] : [])]
 })
 const page = await browser.newPage({
  viewport, hasTouch: mobile, isMobile: mobile,
  deviceScaleFactor: 1
 })
 const errors = []
 page.on('pageerror', error => errors.push(error.message))
 if (armor) await page.addInitScript(options => { window.PALABRA_ARMOR = options }, armor)
 await page.addInitScript(() => {
  const queue = []
  const tones = []
  const buffers = []
  const nativeStart = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function(...args) {
   if (this.buffer) buffers.push({ duration: this.buffer.duration, at: performance.now() })
   return nativeStart.apply(this, args)
  }
  const nativeRamp = AudioParam.prototype.exponentialRampToValueAtTime
  AudioParam.prototype.exponentialRampToValueAtTime = function(value, time) {
   if (value >= 20) tones.push({ value, time, at: performance.now() })
   return nativeRamp.call(this, value, time)
  }
  const nativeSpeak = speechSynthesis.speak.bind(speechSynthesis)
  speechSynthesis.speak = utterance => {
   queue.push({ text: utterance.text, language: utterance.lang, volume: utterance.volume, at: performance.now() })
   return nativeSpeak(utterance)
  }
  Object.defineProperty(window, 'readAcceptanceSpeech', { value: () => queue.slice() })
  Object.defineProperty(window, 'readAcceptanceTones', { value: () => tones.slice() })
  Object.defineProperty(window, 'readAcceptanceBuffers', { value: () => buffers.slice() })
 })
 await page.route('http://camino.test/**', route => route.fulfill({
  contentType: 'text/html', body: html.replace(/<\/script><\/html>\s*$/, observer + extraObserver + '</script></html>')
 }))
 // Use the regular challenge link shown on the index. It starts at the beginning.
 await page.goto('http://camino.test/Camino.html?nivel=' + (gameNumber - 1) + '&reto=1' + (practice?'&rojo=1':''))
 await page.locator('#fullMode').click()
 await page.locator('#start').click()
 if (await page.locator('#skipHelp').isVisible()) await page.locator('#skipHelp').click()
 await page.waitForFunction(() => window.readAcceptanceState?.().inChallenge)
 const read = () => page.evaluate(() => ({
  ...window.readAcceptanceState(), speech: window.readAcceptanceSpeech(),
  tones: window.readAcceptanceTones(), buffers: window.readAcceptanceBuffers()
 }))
 return { browser, page, read, errors, build }
}
module.exports = { openChallenge }
