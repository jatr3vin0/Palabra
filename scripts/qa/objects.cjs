// Whole levels using the real opening and the existing contract driver.
// QUEST_URL=... WIDE=both SHOTS=/tmp/objects node scripts/qa/objects.cjs
const { install, evidence } = require("./backpack.cjs");
const { play, roster } = require("./game-contract.cjs");
const fs = require("node:fs");
function observe(shots) {
  const q = __quest,
    e = q.engine;
  let frame, seen, c;
  window.objectFrame = () => {
    frame = [];
    e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
  };
  window.objectSetup = async () => {
    c = q.session();
    seen = new Set();
    window.sample = {
      draws: 0,
      objects: 0,
      answered: [],
      kind: null,
      fan: false,
    };
    window.plate_ = (g, p) => frame.push(p);
    for (let i = 0; i < 160; i++) {
      objectFrame();
      c.scene.draw(e.g);
      if (!e.coming()) break;
      await new Promise((r) => setTimeout(r, 25));
    }
  };
  window.objectPainted = () => {
    sample.draws++;
    for (const p of frame) {
      if (
        !p.object ||
        p.x < 0 ||
        p.y < 0 ||
        p.x > e.canvas.width ||
        p.y > e.canvas.height
      )
        continue;
      sample.kind = p.object;
      sample.objects++;
      seen.add(p.label);
    }
    if (c.def.id === "frases") {
      // The response here is a train. Each token must be on a real moving
      // wagon, even when a conjunction has no painting of its own.
      const { tiles, words } = c.scene.dbg();
      const pool = tiles.map((tile) => tile.s);
      if (
        words.length &&
        words.every((word) => {
          const i = pool.indexOf(word);
          if (i < 0) return false;
          pool.splice(i, 1);
          return true;
        })
      ) {
        seen.add(words.join(" "));
        sample.kind = "train";
      }
    }
    if (c.def.id === "aviones" && c.scene.dbg().fan > 0) sample.fan = true;
    const min = [
      "ahorcado",
      "adivina",
      "crucigrama",
      "deletrea",
      "buscaminas",
    ].includes(c.def.id)
      ? 1
      : 2;
    if (
      shots &&
      !sample.img &&
      c.t > 0.65 &&
      (frame.length >= min || c.def.id === "frases")
    ) {
      sample.img = e.canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
    }
  };
  window.objectAnswer = (w) => {
    sample.answered.push(seen.has(w.es));
    seen.clear();
  };
}
async function main() {
  const b =
    await require("playwright")[process.env.BROWSER || "chromium"].launch();
  try {
    const dir = process.env.SHOTS;
    const levels =
      process.env.LEVELS?.split(",").map(Number) ??
      Array.from({ length: 10 }, (_, i) => i + 1);
    const ids = process.env.IDS?.split(",") ?? roster;
    const errors = [];
    for (const wide of process.env.WIDE === "both"
      ? [false, true]
      : [process.env.WIDE === "1"]) {
      const p = await b.newPage({
        viewport: wide
          ? { width: 741, height: 323 }
          : { width: 393, height: 750 },
        hasTouch: true,
        serviceWorkers: "block",
      });
      p.on("pageerror", (err) => errors.push(err.message));
      await p.goto(process.env.QUEST_URL);
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(install);
      await p.evaluate(observe, !!dir);
      if (dir) fs.mkdirSync(dir, { recursive: true });
      for (const id of ids)
        for (const level of levels) {
          const spec = {
            profile: process.env.PROFILE || "new",
            id,
            level,
            test: "A",
            inspectObjects: true,
          };
          try {
            const { pass, win, progress, goal, rounds, bonus } =
              await p.evaluate(play, spec);
            const { img, answered, ...data } = await p.evaluate(() => sample);
            const pack = await p.evaluate(evidence);
            if (dir && img)
              fs.writeFileSync(
                dir + "/" + id + "-" + level + (wide ? "-wide" : "") + ".jpg",
                Buffer.from(img, "base64"),
              );
            const lock =
              pack.asked.length === pack.mini.length &&
              pack.mini.every((x) => pack.asked.includes(x)) &&
              [pack.unused, pack.missing, pack.untaught, pack.outside].every(
                (a) => !a.length,
              );
            const hits = answered.filter(Boolean).length;
            const majority = hits * 2 > answered.length;
            const ok =
              majority &&
              pass &&
              win &&
              lock &&
              !errors.length &&
              (!dir || !!img);
            console.log(
              JSON.stringify({
                id,
                level,
                wide,
                ok,
                progress,
                goal,
                rounds,
                bonus,
                lock,
                words: pack.asked.length,
                hits,
                answers: answered.length,
                ...data,
              }),
            );
            if (!ok) process.exitCode = 1;
          } catch (err) {
            console.error(id, level, err);
            process.exitCode = 1;
          }
        }
      await p.close();
    }
    if (errors.length) throw Error(errors.slice(0, 5).join("\n"));
  } finally {
    await b.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
