// From the repository root. With no flags this is the learning-scenes check.
// --out /outside/the/site [--only ayuda] also cuts clean, transparent loops.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright");
const arg = (name) =>
  process.argv.includes(name)
    ? process.argv[process.argv.indexOf(name) + 1]
    : undefined;
const out = arg("--out"),
  only = arg("--only");
const size = out ? 192 : 96;
const source = `
import {drawAction,actionPlayer,animated} from "./src/quest/actions";
import {actionFor,actionNames} from "./src/quest/actionWords";
import {ALL_WORDS} from "./src/quest/words";
import {pieces,LEADS} from "./src/quest/gloss";
import raw from "./src/quest/data/gloss.json";
import {drawPic,picWanted} from "./src/quest/pictos";
import {paintObject} from "./src/quest/objects";
const all = new Map([...actionNames()].sort().map(w=>[w, new Set()]));
for(const pic of [...ALL_WORDS.map(w=>w.emoji), ...[...Object.keys(raw.w),...LEADS].map(k=>pieces(k)[0]?.pic)]) {
 const w=actionFor(pic); if(w)all.get(w).add(pic)
}
window.cuts=[...all].map(([w,pics])=>[w,[...pics]]);
Object.assign(window,{drawAction,actionPlayer,animated,drawPic,paintObject,picWanted});
`;

// The original Meet gestures have their own lengths. Use whole cycles of
// the digging and turning gestures, and a short running take.
const duration = {
  derecha: 1900,
  izquierda: 1900,
  salta: 1500,
  corre: 2400,
  agáchate: 1600,
  saluda: 1800,
  empuja: 2000,
  jala: 2000,
  cava: 1920,
  lanza: 1500,
  sube: 1800,
  baja: 1800,
  gira: 2667,
};

async function render({ word, pics, who, n, size, save, cutout }) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const wait = () => new Promise((r) => setTimeout(r, 20));
  window.actionPlayer(() => ({ who, skin: "#ae7842" }));
  const hashes = [],
    pngs = [];
  let clock = 0,
    expected;
  Object.defineProperty(performance, "now", {
    configurable: true,
    value: () => clock,
  });
  const draw = g.drawImage.bind(g);
  const sources = [];
  g.drawImage = (img, ...rest) => {
    sources.push(img);
    draw(img, ...rest);
  };
  for (let i = 0; i < Math.max(72, n); i++) {
    let attempt = 0;
    clock = ((i + 0.01) * 1000) / 30;
    for (;;) {
      g.clearRect(0, 0, size, size);
      sources.length = 0;
      if (window.drawAction(g, word, size / 2, size / 2, size, clock)) break;
      if (++attempt > 120)
        throw Error("Missing painting " + word + " " + who + " " + i);
      await wait();
      // Invalidate the frame cache, then retry the original timestamp.
      window.drawAction(g, word, 0, 0, size, clock + 34);
    }
    expected = sources[0];
    const rgba = new Uint32Array(g.getImageData(0, 0, size, size).data.buffer);
    let count = 0,
      h = 1;
    for (let k = 0; k < rgba.length; k++)
      if (rgba[k] >>> 24 > 48) {
        count++;
        h = Math.imul(h ^ rgba[k] ^ k, 16777619);
      }
    if (count < size * size * 0.004)
      throw Error("Blank " + word + " " + who + " " + i);
    if (cutout && [4, 20, 36, 52, 68].includes(i)) {
      let water = 0, paleFace = 0;
      const pixels = new Uint8ClampedArray(rgba.buffer);
      for (let k = 0; k < rgba.length; k++) {
        if (pixels[k * 4 + 3] <= 48) continue;
        const r = pixels[k * 4], g = pixels[k * 4 + 1], b = pixels[k * 4 + 2];
        if (Math.min(r, b) > g + 64)
          throw Error("Magenta backing in " + who + " / " + word);
        if (k > size * size * 0.6 && b > r + 32 && g > r + 16) water++;
        // The girl's cheek touches the puppy in the second painting.
        // Check both poses with a dark skin tone, above the white tunic.
        const x = (k % size) / size, y = k / (size * size);
        if (x > 0.28 && x < 0.39 && y > 0.32 && y < 0.42 &&
            r > 216 && r - g > 35 && g - b > 17) paleFace++;
      }
      if (word === "cura" && who === "girl" && paleFace > size * size * 0.002)
        throw Error("Lost the player's skin tone while bandaging the paw");
      if (word === "rema" && water < size * size * 0.025)
        throw Error("Missing water under the boat for " + who);
    }
    // The skin tint must leave red punctuation in the painted speech cues.
    if ((word === "preguntar" && i === 48) || (word === "responder" && i === 8)) {
      const x = word === "preguntar" ? size / 2 : 0;
      const colors = g.getImageData(x, 0, size / 2, size / 2).data;
      let red = 0;
      for (let k = 0; k < colors.length; k += 4) {
        if (colors[k + 3] > 180 && colors[k] > 190 &&
            colors[k] - colors[k + 1] > 75 && colors[k] - colors[k + 2] > 75)
          red++;
      }
      if (red < 4) throw Error("Question mark lost for " + who + " / " + word);
    }
    if (word === "responder" && i === 48) {
      const colors = g.getImageData(0, 0, size / 2, size / 2).data;
      let green = 0;
      for (let k = 0; k < colors.length; k += 4) {
        if (
          colors[k + 3] > 180 &&
          colors[k + 1] > colors[k] + 30 &&
          colors[k + 1] > colors[k + 2] + 30
        )
          green++;
      }
      if (green < 4) throw Error("Answer check lost for " + who);
    }
    hashes.push(h);
    if (save && i < n) pngs.push(canvas.toDataURL().split(",")[1]);
  }
  if (word === "esconder" && who === "girl") {
    if (hashes[0] === hashes[27] || !hashes.slice(27).every(h => h === hashes[27]))
      throw Error("The peek must hold for 1.5 seconds");
  }
  // At this exact tick the real picture and cargo renderers must copy
  // the very same backing canvas. A still fallback must not pass.
  for (const picture of pics) {
    if (window.animated(picture) !== word) throw Error("Unrouted " + picture);
    sources.length = 0;
    window.drawPic(g, picture, 48, 48, 96);
    if (!sources.includes(expected))
      throw Error("Still card " + word + " " + picture);
    for (let i = 0; i < 120 && !window.picWanted(picture); i++) await wait();
    sources.length = 0;
    window.paintObject(g, picture, "goods", 48, 48, 96, 0, false);
    if (!sources.includes(expected))
      throw Error("Still cargo " + word + " " + picture);
  }
  delete performance.now;
  return { hashes, pngs };
}
async function encode(name, pngs, ms) {
  const sharp = require("sharp"),
    planes = [];
  for (const png of pngs)
    planes.push(
      await sharp(Buffer.from(png, "base64")).ensureAlpha().raw().toBuffer(),
    );
  const n = planes.length,
    at = (i) => Math.round((i * ms) / n);
  const data = await sharp(Buffer.concat(planes), {
    raw: { width: size, height: size * n, pageHeight: size, channels: 4 },
  })
    .webp({
      quality: 88,
      loop: 0,
      delay: planes.map((_, i) => at(i + 1) - at(i)),
    })
    .toBuffer();
  const meta = await sharp(data, { animated: true }).metadata();
  assert(
    meta.hasAlpha &&
      meta.width === size &&
      meta.pageHeight === size &&
      meta.pages > 1 &&
      meta.loop === 0,
    name,
  );
  assert.equal(
    meta.delay.reduce((a, b) => a + b, 0),
    ms,
    name,
  );
  fs.writeFileSync(path.join(out, name), data);
  return meta.pages;
}
async function main() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--disable-gpu"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 667 },
      deviceScaleFactor: 2,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (r) => {
      const file = new URL(r.request().url()).pathname;
      if (file === "/")
        return r.fulfill({
          contentType: "text/html",
          body: "<!doctype html><body></body>",
        });
      const src = path.resolve("public" + file);
      if (
        !src.startsWith(path.resolve("public") + path.sep) ||
        !fs.existsSync(src)
      ) {
        errors.push(file);
        return r.abort();
      }
      return r.fulfill({ path: src });
    });
    await p.goto("http://film.local/");
    const code = require("esbuild").buildSync({
      stdin: { contents: source, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      format: "iife",
      alias: { "~": path.resolve("src") },
    }).outputFiles[0].text;
    await p.addScriptTag({ content: code });
    // Check the encoded source, even the tiny holes that would disappear
    // at phone size. Sample the stationary scene separately from the actor.
    await p.evaluate(async () => {
      const faults = [];
      for (const child of ["boy", "girl"]) {
        for (const sheet of ["change", "pastime", "friends", "craft", "nature", "voice"]) {
          const image = new Image();
          image.src = "/hero/pose/" + child + "-" + sheet + ".webp";
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = 1280;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(image, 0, 0);
          const rgba = ctx.getImageData(0, 0, 640, 1280).data;
          for (let k = 0; k < rgba.length; k += 4) {
            const r = rgba[k], g = rgba[k+1], b = rgba[k+2], a = rgba[k+3];
            if (a >= 40 && Math.min(r, b) > g + 22) {
              faults.push([child, sheet, "pink edge", (k / 4) % 640, Math.floor(k / 2560)]);
              break;
            }
          }
          if (sheet === "pastime" && child === "girl") {
            const pixels = new Uint32Array(rgba.buffer);
            let moved = 0, eyes = 0;
            for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) {
              const k = y * 640 + x;
              if ((x >= 185 || y < 130 || (x < 90 && y > 190)) &&
                  pixels[k] !== pixels[k + 320]) moved++;
              if (y > 155 && y < 178 && x > 34 && x < 60 &&
                  (pixels[k + 320] >>> 24) > 220 && !(pixels[k] >>> 24)) eyes++;
            }
            if (moved || eyes < 240) faults.push([child, "peek", moved, eyes]);
          }
          if (sheet !== "change") continue;
          // The puppy's shoulder should keep its chestnut colour. Both
          // samples are clear of the white bib, bandage and dark outlines.
          const shoulder = (x, y) => {
            const totals = [0, 0, 0];
            for (let j = y; j < y + 10; j++) for (let i = x; i < x + 10; i++) {
              const k = ((640 + j) * 640 + i) * 4;
              for (let c = 0; c < 3; c++) totals[c] += rgba[k+c] / 100;
            }
            return totals;
          };
          const top = child === "girl" ? 0 : -15;
          const before = shoulder(227, 216 + top), after = shoulder(537, 204 + top);
          if (before.some((v,i) => Math.abs(v - after[i]) > 20))
            faults.push([child, "coat", before, after]);
          let drops = 0, wheel = 0, wrap = 0;
          for (let y = 0; y < 320; y++) for (let x = 0; x < 320; x++) {
            const p = ((640 + y) * 640 + x) * 4;
            if (x > 155 && y > 235 && rgba[p+3] > 50 && rgba[p] > rgba[p+1] + 92) drops++;
            const q = p + 320 * 4;
            if (y > 245 && x >= 180 && x <= 202 && rgba[q+3] > 160 && rgba[q+2] > 175) wrap++;
            const w = p + 320 * 640 * 4;
            if (x > 166 && x < 190 && y > 164 && y < 191 && rgba[w+3] < 24) wheel++;
          }
          if (drops || wrap > 12 || wheel < 55) faults.push([child, "paw and wheel", drops, wrap, wheel]);
        }
      }
      if (faults.length) throw Error(JSON.stringify(faults));
    });
    const cuts = await p.evaluate(() => window.cuts);
    assert.equal(cuts.length, 219);
    if (only)
      assert(
        cuts.some(([w]) => w === only),
        "Unknown scene",
      );
    const index = [],
      seen = new Map();
    let frames = 0,
      routes = 0;
    for (const who of ["boy", "girl"]) {
      if (out) fs.mkdirSync(path.join(out, who), { recursive: true });
      for (const [word, pics] of cuts) {
        if (only && word !== only) continue;
        assert(pics.length, "Unreachable: " + word);
        const ms = duration[word] ?? 2400,
          n = Math.round(ms * 0.03);
        const { hashes, pngs } = await p.evaluate(render, {
          word,
          pics,
          who,
          n,
          size,
          save: !!out,
          cutout: /^me-(nature|change|craft|pastime|friends|voice)$/.test(
            require(process.cwd() + "/src/quest/data/action-art.json")[word],
          ),
        });
        assert(new Set(hashes.slice(0, n)).size > 1, "Frozen " + word);
        const signature = who + hashes.join(",");
        assert(
          !seen.has(signature),
          "Identical loops " + word + " and " + seen.get(signature),
        );
        seen.set(signature, word);
        frames += hashes.length;
        routes += pics.length;
        if (out) {
          const file = who + "/" + word + ".webp";
          const pages = await encode(file, pngs, ms);
          index.push({ word, who, file, ms, pages, pics });
          if (index.length % 20 === 0) console.log(index.length, file);
        }
      }
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    assert(
      await p.evaluate(() =>
        window.cuts.every(([, pics]) =>
          pics.every((pic) => !window.animated(pic)),
        ),
      ),
    );
    assert.deepEqual(errors, []);
    if (out)
      fs.writeFileSync(
        path.join(out, only ? only + ".json" : "clips.json"),
        JSON.stringify(index, null, 2) + "\n",
      );
    console.log({ frames, routes, loops: seen.size });
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
