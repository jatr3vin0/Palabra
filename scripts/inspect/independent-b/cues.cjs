// A small contact sheet of existing cells through the game's checked renderer.
// No asset files are created or modified. Inference is about IDENTIFIABILITY
// in a model, not whether a human would generalize.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  esbuild = require("esbuild");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium" });
  const out = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
  try {
    const p = await b.newPage({ viewport: { width: 552, height: 444 } });
    await p.goto("http://127.0.0.1:8218/");
    await p.waitForFunction(() => window.__quest);
    const code = esbuild.buildSync({
      entryPoints: ["src/quest/pictos.ts"],
      bundle: true,
      write: false,
      globalName: "pictureTools",
    }).outputFiles[0].text;
    await p.addScriptTag({ content: code });
    const input = JSON.parse(fs.readFileSync(out + "transfer.json")).alternates.slice(0, 3);
    const { matches, dist } = await p.evaluate(async (rows) => {
      const views = [],
        pixels = [];
      const api = window.pictureTools;
      const wrap = document.createElement("div");
      wrap.style =
        "background:white;position:fixed;inset:0;z-index:999999;font:19px system-ui;color:black;text-align:center";
      document.body.appendChild(wrap);
      await api.preparePics(rows.flatMap((o) => o.lookup));
      for (let i = 0; i < 2; i++)
        for (const r of rows) {
          const name = r.pair.split("|")[i],
            pic = r.lookup[i];
          if (!api.picHere(pic)) throw Error(pic);
          const card = document.createElement("div");
          card.style = "float:left;width:184px;height:212px;padding-top:4px;line-height:21px;";
          const icon = document.createElement("canvas");
          icon.width = icon.height = 174;
          api.drawPic(icon.getContext("2d"), pic, 87, 87, 174);
          views.push(icon.toDataURL());
          const thumb = document.createElement("canvas");
          thumb.width = thumb.height = 8;
          const ctx = thumb.getContext("2d");
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, 8, 8);
          ctx.drawImage(icon, 0, 0, 8, 8);
          pixels.push(ctx.getImageData(0, 0, 8, 8).data);
          card.append(icon, document.createElement("br"), name);
          wrap.append(card);
        }
      const dist = pixels
        .slice(0, 3)
        .map((t) =>
          pixels.map(
            (p) => Math.round(Math.sqrt(t.reduce((s, k, i) => s + (k - p[i]) ** 2, 0) / 192) * 10) / 10,
          ),
        );
      return { matches: views.map((t) => views.indexOf(t)), dist };
    }, input);
    const rows = input.map((r, i) => ({ ...r, lookup: [matches[i], matches[i + 3]] }));
    await p.screenshot({ path: out + "cues.jpg", type: "jpeg", quality: 79 });
    // Hold audio labels constant. Counterbalance every position.
    // E knows the related depictive concepts from the start. C retains only
    // the exact demonstrated binding. No feedback during the test.
    const original = new Map(rows.map((r) => [r.pair.split("|")[0], r.lookup[0]]));
    const broad = new Map(rows.map((r) => [r.pair.split("|")[0], new Set(r.lookup)]));
    const report = [];
    for (const kind of ["exact", "thumbnail", "concept"])
      for (const form of [0, 1]) {
        let points = 0,
          n = 0,
          unknown = 0;
        for (const cue of original.keys())
          for (let offset = 0; offset < 3; offset++) {
            const cards = [0, 1, 2].map((i) => rows[(i + offset) % 3].lookup[form]);
            const chosen =
              kind === "thumbnail"
                ? cards.reduce((x, y) => (dist[original.get(cue)][x] <= dist[original.get(cue)][y] ? x : y))
                : cards.find((pic) =>
                    kind === "exact" ? original.get(cue) === pic : broad.get(cue).has(pic),
                  );
            if (chosen === undefined) unknown++;
            points += chosen !== undefined ? Number(broad.get(cue).has(chosen)) : 1 / cards.length;
            n++;
          }
        report.push({ kind, form, n, unknown, expected: Math.round(points) });
      }
    fs.writeFileSync(out + "cues.json", JSON.stringify({ input, matches, dist, report }, null, 2) + "\n");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
