#!/usr/bin/env node
/**
 * "Everything you can read, you can hear" — audit. Opens every screen of the built quest (dist-quest), collects each visible Spanish text
 * (the elements speakable.ts marks with data-say) and checks that a voice clip exists for it.
 *
 *   node scripts/ui-audit.cjs            report + exit 1 if any (digit-free) text has no clip
 *   node scripts/ui-audit.cjs --digits   also list the texts with digits in them
 *   node scripts/ui-audit.cjs --write    also add every text found to src/quest/data/ui-lines.json (then run `bun run voice`)
 *
 * Needs: playwright (npm i -D playwright), a built dist-quest (bash scripts/build-static.sh).
 */
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const WRITE = process.argv.includes("--write");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "public/voice-clips/manifest.json"), "utf8")).clips;
const have = new Set(Object.values(manifest).flatMap((d) => Object.keys(d)));
const jsonPath = path.join(root, "src/quest/data/ui-lines.json");
const known = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, "utf8")) : [];

(async () => {
  const port = 8130 + Math.floor(Math.random() * 50);
  const srv = spawn("python3", ["-m", "http.server", String(port), "-d", path.join(root, "dist-quest")], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 800));
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices["iPhone 13"] }); const p = await ctx.newPage();
  const seen = new Map(); // text -> first screen
  const grab = async (screen) => { for (const t of await p.evaluate(() => window.__quest.uiLines())) if (!seen.has(t)) seen.set(t, screen); };
  const wait = (ms) => p.waitForTimeout(ms);
  const clickLabel = async (label) => { const el = p.locator(`[aria-label="${label}"]`).first(); if (await el.count()) { await el.click(); await wait(500); return true; } return false; };
  const back = async () => { await p.evaluate(() => { window.__quest.closeAll(); window.__quest.hub(); }); await wait(500); };
  try {
    await p.goto(`http://localhost:${port}/`); await wait(1500);
    await p.evaluate(() => { window.__quest.save().day = "2020-01-01"; window.__quest.save().streak = 2; });
    await grab("title");
    await p.getByText("Soy un niño").click(); await p.getByText("Empezar el camino").click(); await wait(1500);
    await grab("daily gift");
    await p.getByText("Gracias").click().catch(() => {}); await wait(300);
    await grab("journey map");
    await p.evaluate(() => window.__quest.openStation(0)); await wait(500); await grab("station card");
    await p.getByText("Camino").first().click().catch(() => {}); await wait(500); await grab("road dialog (locked)");
    await back();
    await p.evaluate(() => window.__quest.learn(0)); await p.evaluate(() => window.__quest.openStation(0)); await wait(400);
    await p.getByText("Camino").first().click().catch(() => {}); await wait(500); await grab("road dialog (ready)");
    await back();
    await p.evaluate(() => window.__quest.lesson("parejas")); await wait(1000); await grab("new-words lesson"); await wait(9000); await grab("new-words lesson (revealed)");
    await back();
    for (const [label, screen] of [["Ajustes", "settings"], ["Armadura", "armory"], ["Misiones", "missions"], ["Mi camino", "my path"]]) { if (await clickLabel(label)) { await grab(screen); await back(); } }
    await p.evaluate(() => window.__quest.setRoute(13)); await p.evaluate(() => window.__quest.arrive(13)); await wait(500); await grab("cross story"); await back();
    await p.evaluate(() => window.__quest.arrive(40)); await wait(500); await grab("celestial city"); await back();
    await p.evaluate(() => window.__quest.setRoute(8)); await p.evaluate(() => window.__quest.openStation(2)); await wait(400);
    await p.getByText("Explorar").first().click().catch(() => {}); await wait(900); await grab("village");
    await back();
    await p.evaluate(() => window.__quest.play("parejas")); await wait(1500); await grab("game: prompt + hud");
    await p.evaluate(() => window.__quest.solve()); for (let i = 0; i < 60; i++) { await wait(1500); if (await p.evaluate(() => !!window.__quest.session()?.over)) break; } await wait(2500); await grab("results");
    await p.getByText("Otro juego").click().catch(() => {}); await wait(500); await grab("game picker"); await back();
    // engagement layer screens (docs/DESIGN-ENGAGEMENT.md)
    for (const [k, v, screen] of [["album"], ["league"], ["letter"], ["rest"], ["daily"], ["chest"], ["chest", "camp"], ["visitor", "mercader"], ["visitor", "tormenta"], ["visitor", "perdido"], ["visitor", "dorada"], ["visitor", "mensajero"]].map((x) => [x[0], x[1], x.join(" ")])) {
      await back(); await p.evaluate(([k, v]) => window.__quest.engage(k, v), [k, v]); await wait(500); await grab("engage: " + screen);
    }
    await back(); await p.evaluate(() => window.__quest.engage("parent")); await wait(400); await grab("engage: parent PIN");
    for (const d of ["1", "2", "3", "4"]) await p.locator("button", { hasText: new RegExp("^" + d + "$") }).first().click(); await wait(400); await grab("engage: parent panel");
    await p.evaluate(() => window.__quest.play("aventura")); await wait(1200); await grab("platformer world map");
  } catch (e) { console.error("audit crashed:", e.message); }
  await b.close(); srv.kill();
  // a mission title ("game: topic") is spoken as two recordings (missionLines in missions.ts), so the whole title needs none of its own
  for (const x of [...seen.keys()]) { const [g, topic, more] = x.split(": "); if (topic && !more && have.has(g) && (have.has(topic) || have.has(topic[0].toUpperCase() + topic.slice(1)))) seen.delete(x); }
  const digits = /\d/;
  const missing = [...seen.keys()].filter((t) => !digits.test(t) && !have.has(t));
  const dynamic = [...seen.keys()].filter((t) => digits.test(t));
  console.log(`${seen.size} visible texts · ${seen.size - missing.length - dynamic.length} with a clip · ${missing.length} WITHOUT a clip · ${dynamic.length} contain digits (not covered)`);
  for (const t of missing) console.log(`  ✗ [${seen.get(t)}] ${t}`);
  if (process.argv.includes("--digits")) dynamic.forEach((t) => console.log(`  # ${t}`));
  if (WRITE) { const all = [...new Set([...known, ...[...seen.keys()].filter((t) => !digits.test(t) && !/^house$/.test(t))])].sort(); fs.writeFileSync(jsonPath, JSON.stringify(all, null, 1)); console.log(`wrote ${all.length} lines to src/quest/data/ui-lines.json — now run: bun run voice`); }
  process.exit(missing.length && !WRITE ? 1 : 0);
})();
