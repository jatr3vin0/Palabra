// One strip per player-month, stacked in chronological order for review.
// Original screenshots stay in the run directory. No game controls are called.
const fs = require('node:fs'),
  path = require('node:path'),
  { chromium } = require('playwright')
const [, , dir, ...players] = process.argv
const src = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64')
async function sheets() {
  const b = await chromium.launch()
  try {
    const page = await b.newPage()
    for (const player of players) {
      const refs =
        player === 'proofs'
          ? ['full-1', 'shutdown-1', 'settings-1', 'net-6'].map((key) => [
              key,
              fs
                .readdirSync(dir + '/' + key)
                .filter((e) => e.endsWith('.jpg'))
                .map((e) => dir + '/' + key + '/' + e),
            ])
          : [
              ...new Set(
                fs
                  .readdirSync(dir + '/' + player)
                  .filter((e) => e.endsWith('.jpg'))
                  .map((e) => e.slice(0, 7)),
              ),
            ]
              .sort()
              .map((month) => {
                const base = dir + '/' + player
                const a = fs
                  .readdirSync(base)
                  .filter((e) => e.startsWith(month) && e.endsWith('.jpg'))
                  .map((e) => base + '/' + e)
                const tags = [
                  'stall',
                  'game',
                  'road',
                  'armory',
                  'parent',
                  'result',
                  'chest',
                  'recap',
                  'find',
                  'see',
                  'title',
                  'daily',
                  'hub',
                ]
                const images = tags.map((t) => a.find((e) => e.endsWith('-' + t + '.jpg'))).filter(Boolean)
                return [month, [...new Set([...images, ...a])].slice(0, 5)]
              })
      if (!refs.length) continue
      const proof = player === 'proofs',
        w = proof ? 308 : 152,
        h = proof ? 325 : 135
      await page.setViewportSize({ width: (proof ? 3 : 5) * w + 99, height: refs.length * (h + 4) })
      await page.setContent(
        '<style>*{box-sizing:border-box}body{margin:0;font:14px system-ui;color:white;background:#112238}section{display:flex;align-items:center;border-bottom:4px solid #384654}span{width:99px;text-align:center}img{object-fit:contain;width:' +
          w +
          'px;height:' +
          h +
          'px}</style>' +
          refs
            .map(
              ([s, items]) =>
                '<section><span>' +
                s +
                '</span>' +
                items.map((f) => '<img src="' + src(f) + '">').join('') +
                '</section>',
            )
            .join(''),
      )
      await page.screenshot({ path: dir + '/sheet-' + player + '.jpg', quality: 87 })
      console.log(
        player,
        refs.length,
        refs.reduce((n, row) => n + row[1].length, 0),
      )
    }
  } finally {
    await b.close()
  }
}
sheets().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
