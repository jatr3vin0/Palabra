// The same castle and journey actions a child sees, including the longest single word.
const assert = require("node:assert/strict");
const { webkit } = require("playwright");
const words = ["izquierda", "electrodoméstico", "el arrepentimiento", "en resumidas cuentas"];
// Widths depend on letter counts and spaces. Exercise every distinct layout
// in the independent inventory, including articles and punctuation.
const lettersOf = es => es.replace(/[^a-záéíóúüñ ]/gi, "").trim().split(/\s+/);
const patterns = new Map();
for (const line of require("node:fs").readFileSync("quality/expected/words.txt", "utf8").trim().split("\n")) {
  const es = line.split("\t")[1];
  patterns.set(lettersOf(es).map(w => w.length).join("-"), es);
}
assert.ok(patterns.size >= 78);
async function check(browser, width, height) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const faults = [];
  p.on("pageerror", e => faults.push(e.message));
  const shot = async name => {
    if (!process.env.WORD_SHOTS) return;
    await p.waitForTimeout(800);
    await p.screenshot({path: process.env.WORD_SHOTS + "-" + width + "-" + name + ".png"});
  };
  try {
    await p.goto(process.env.QUEST_URL);
    await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => { __quest.fresh(0); __quest.setRoute(2); __quest.hub(); });
    const play = p.locator("button[data-next=game]");
    await play.waitFor({timeout: 10000});
    await shot("map");
    const inspect = el => {
      const r = el.getBoundingClientRect();
      return {text: el.innerText, images: el.querySelectorAll("img,canvas,[data-wins]").length,
        fits: r.width >= 120 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight &&
          el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))};
    };
    const checkButton = async (name, locator) => {
      const button = await locator.evaluate(inspect);
      if (!button.fits || !button.text.includes("Jugar") || button.images) faults.push(name + " " + JSON.stringify(button));
    };
    await checkButton("map", play);
    await p.locator('[aria-label="El mapa"]').tap();
    await p.locator('[data-map-next=game]').waitFor();
    await shot("world");
    await checkButton("world", p.locator('[data-map-next=game]'));
    await p.locator('[data-lid] [aria-label="Volver"]').tap();
    await play.tap();
    await p.waitForFunction(() => document.querySelector("[data-meet]") || __quest.session(), null, {timeout:10000});
    const examples = width === 375 ? new Set([...patterns.values(), ...words]) : words;
    for (let level = 1; level <= 10; level++) {
      for (const es of examples) {
        const dials = await p.evaluate(({es,level}) => {
          const q = __quest;
          q.closeAll();
          const w = q.words.find(w => w.es === es);
          if (!w) throw Error(es);
          // The engine falls back to the unlocked pool with fewer than five entries.
          q.play("adivina", Array(6).fill(w), undefined, level);
          const s = q.session();
          if (s.level !== level) throw Error("wrong level");
          return s.scene.dbg().dials;
        }, {es,level});
        const parts = lettersOf(es), letters = parts.join("");
        assert.equal(dials.length, letters.length, es);
        let i = 0;
        for (const word of parts) {
          const row = dials.slice(i, i+word.length);
          if (!row.every((d,j) => d.y === row[0].y && d.x > 0 && d.x < 720 && (!j || d.x > row[j-1].x)))
            faults.push(es + " split or clipped at level " + level);
          i += word.length;
        }
        if (level === 1 && words.includes(es)) await shot(es.split(" ")[0]);
      }
    }
    await p.locator("#pal-help").tap({timeout:5000});
    const labels = p.locator("[data-how] [data-own]");
    await labels.first().waitFor({timeout:5000});
    const broken = await labels.evaluateAll(nodes => nodes.filter(node => {
      const style = getComputedStyle(node);
      return style.overflowWrap !== "normal" || style.wordBreak === "break-all" ||
        node.scrollWidth > node.clientWidth + 1;
    }).map(node => node.textContent));
    if (broken.length) faults.push("help can split or clip " + broken.join(", "));
    if (faults.length) throw Error(width + " " + faults.slice(0,6).join(", "));
    console.log("ok", width, height, examples.size ?? examples.length, "examples", "Jugar opens the next activity and words stay whole on ten levels");
  } finally { await p.close(); }
}
(async () => {
  const browser = await webkit.launch();
  try {
    for (const [w,h] of [[375,548],[667,320],[768,1024],[1024,768]]) await check(browser,w,h);
    console.log("whole words complete");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
