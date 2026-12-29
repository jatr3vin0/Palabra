// Re-read logged picture positions in an isolated fixture. This cannot
// advance a journey. Look up the two senses from the served dictionary.
const { phone, go, read } = require('./phone.cjs')
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
async function check(dir) {
  const { page, browser } = await phone('8', dir + '/recognition')
  try {
    await go(page)
    const dict = await page.evaluate(() => ({
      words: window.__quest.words.filter((w) => ['sal', 'salir'].includes(w.es)),
      alias: window.familyOrderArt.sal,
    }))
    const salt = dict.words.find((w) => w.es === 'sal').emoji
    const leave = dict.words.find((w) => w.es === dict.alias).emoji
    assert(salt && leave && salt !== leave)
    const events = fs
      .readFileSync(dir + '/8/events.ndjson', 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse)
    const cases = events.filter((x) => x.type === 'stall' && x.where === 'path3' && x.s.word === 'sal')
    assert(cases.length > 0)
    for (const { s } of cases) {
      assert(s.img === leave && s.pics.some((p) => p.id === salt) && !s.pics.some((p) => p.id === leave))
      const obs = vm.runInNewContext('(' + read.toString() + ')()', {
        document: {
          querySelectorAll: () => [],
          querySelector: (k) => (k === '[data-path]' ? { dataset: { path: '3' } } : null),
        },
        window: {
          __quest: { save: () => ({}), session: () => null, words: dict.words },
          __path: { run: { state: () => s.st } },
          familyPictures: () => s.pics,
          familyOrderArt: { sal: dict.alias },
        },
      })
      assert.equal(obs.img, salt)
    }
    console.log('Salt recognized in', cases.length, 'recorded scenes')
  } finally {
    await browser.close()
  }
}
check(process.argv[2]).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
