// Exercise the combat and all exits without solve. Run against a fresh static build.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, audio }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("comando", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
  const played = (window.scoutPlayed = []);
  c.say = (t, ...args) => {
    heard.push(t);
    if (audio && typeof args[0] === "function") {
      const done = args[0];
      args[0] = () => {
        played.push(t);
        done();
      };
    }
    say(t, ...args);
  };
  const check = (b, msg) => {
    if (!b)
      throw Error(level + " " + mode + " " + msg + " " + JSON.stringify(d()));
  };
  g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
  s.draw(g);
  await new Promise((r) =>
    requestAnimationFrame(() => requestAnimationFrame(r)),
  );
  for (
    let t = 0;
    t < 60 &&
    document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== canvas;
    t++
  )
    await new Promise((r) => requestAnimationFrame(r));
  const box = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (
      (![1, 6, 10].includes(level) && !mode.startsWith("scout-") && mode !== "armory") ||
      shots[id]
    )
      return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(fn, k = 7200) {
    for (let i = 0; i < k; i += 3) {
      if (fn()) return;
      tick(3);
    }
    check(fn(), "timeout");
  }
  async function scoutStep(frames) {
    tick(frames);
    if (audio) await new Promise((r) => setTimeout(r, (frames * 1000) / 60));
  }
  async function waitScout(fn, frames) {
    for (let i = 0; i < frames && !fn(); i += 3) await scoutStep(3);
    check(fn(), "scout timeout");
  }
  function fire(type, x, y, id = 1) {
    const clientX = box.x + (x * box.width) / 720,
      clientY = box.y + (y * box.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "obstructed " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 80),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + type, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        buttons: type === "up" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function tap(x, y) {
    fire("down", x, y);
    fire("up", x, y);
  }

  const key = (key, on) =>
    window.dispatchEvent(
      new KeyboardEvent(on ? "keydown" : "keyup", {
        key,
        bubbles: true,
        cancelable: true,
      }),
    );
  const press = (k) => {
    key(k, true);
    key(k, false);
  };
  const robot = (correct) => {
    const a = d();
    return a.robots.find(
      (r) =>
        !r.dead &&
        r.delay <= 0 &&
        r.x > 179 &&
        r.x < 616 &&
        (r.word === a.target) === correct,
    );
  };
  const shoot = (r) => tap(r.x, r.y - 118);
  let phases = 0,
    commands = 0,
    missed = false;
  if (mode === "retry") {
    const lives = c.lives,
      word = d().target;
    until(() => robot(false));
    shoot(robot(false));
    until(() => c.wrong);
    check(
      c.lives === lives - 1 && !c.progress && d().target === word && d().armory <= 0,
      "debit and retain",
    );
    snap("miss");
    until(() => robot(true));
    shoot(robot(true));
    until(() => c.progress);
    check(c.progress === 1 && c.wrong === 1, "retry");
  } else if (mode === "armory") {
    check(d().armory <= 0 && !d().claimed, "no early supply");
    if (audio) await waitScout(() => robot(true), 650);
    else until(() => robot(true));
    shoot(robot(true));
    if (audio) await waitScout(() => c.progress === 1, 100);
    else until(() => c.progress === 1, 100);
    const a = d();
    const coins = c.extraCoins, lives = c.lives;
    const expectNewLife = level === 10 && lives < c.maxLives;
    check(a.armory > 0 && !a.claimed && a.bullets.length === 0, "named hit readies supply");
    snap("armed");
    if (audio) {
      const bearing = a.armoryX < 360 ? "¡A la izquierda!" : "¡A la derecha!";
      await waitScout(() => played.includes(bearing), 350);
    }
    tap(a.armoryX, a.armoryY);
    check(!d().claimed, "there must be time for the shot to travel");
    until(() => d().claimed, 110);
    const paid = d();
    check(paid.armory <= 0 && paid.points >= a.points + 900, "impact pays once");
    check(c.progress === 1 && !c.wrong && c.lives === lives + Number(expectNewLife), "bonus preserves the vocabulary record");
    check(
      [paid.grenades > a.grenades, paid.armor === 2, paid.gun === 1, paid.gun === 2,
       c.extraCoins === coins + 9, paid.gun === 3, paid.gun === 4,
       paid.smoke > 0 && paid.armor > 0, paid.key, expectNewLife || paid.armor === 2][level - 1],
      "course reward",
    );
    snap("impact");
  } else if (mode === "terrain") {
    tick(32);
    tap(d().prop, 481);
    until(() => d().broken === 1, 110);
    const a = d();
    check(
      a.scenery === 0
        ? a.forced > 0
        : a.scenery === 1
          ? a.ramp > 0
          : a.scenery === 2
            ? a.flood > 0
            : a.food > 0,
      "scenery",
    );
    snap("scenery");
  } else if (mode === "rescue") {
    tick(32);
    tap(d().lootX, 708);
    until(() => d().rescues > 0, 110);
    check(d().ammo > 0 && d().armor === 2 && d().chosen === 1, "rescue");
    snap("guide");
    tap(100, 357);
    tick(13);
    check(d().bomb === 1 && d().grenades === 2, "throw");
    snap("sticky");
    until(() => d().bomb < 0, 140);
    tap(360, 357);
    check(d().chosen === 0, "normal");
  } else if (["scout-rear", "scout-below", "scout-train-before"].includes(mode)) {
    const before = mode === "scout-train-before";
    const below = mode !== "scout-rear";
    const threat = below ? "below" : "rear";
    const ready = () => before ? d().zone === 4 && d().escort > 0 : d().scout === threat;
    for (let t = 0; t < 4400 && !c.over && !ready(); t += 3) {
      const a = d();
      key("ArrowRight", a.zone === 2 && a.vehicle === 0 && a.x < a.raft - 29);
      key("ArrowLeft", a.zone === 2 && a.vehicle === 0 && a.x > a.raft + 29);
      if (a.zone === 4 && a.train > a.barrier - 32)
        press(
          a.tunnel ? "ArrowDown" : "ArrowUp",
        );
      else if (
        a.eject > 0 ||
        (!a.vy &&
          ((a.mortar > 0 && a.mortar < 0.37) ||
            (a.bolt > a.x && a.bolt < a.x + 136) ||
            a.robots.some(
              (r) =>
                !r.dead &&
                r.delay <= 0 &&
                r.x > a.x &&
                r.x < a.x + 100 &&
                r.y > 788,
            )))
      )
        press("ArrowUp");
      if (!a.lock && !a.bullets.length) {
        if (
          (a.escort < 0.5 || (below && a.zone === 4)) &&
          a.lootX > Math.max(210, a.x + 45) &&
          a.lootX < 630 &&
          a.forced <= 0
        )
          tap(a.lootX, 708);
        else if (
          a.prop > Math.max(255, a.x + 52) &&
          a.prop < 668 &&
          (a.scenery !== 3 || a.broken === 0 || a.escort > 1.5) &&
          (!below || a.scenery !== 3 || a.zone === 4)
        )
          tap(a.prop, 481);
      }
      await scoutStep(3);
    }
    key("ArrowLeft", false);
    key("ArrowRight", false);
    const a = d();
    if (before) {
      check(ready(), "reached the train with an ally");
      snap("train");
      return { shots, zone: a.zone, ally: a.ally };
    }
    check(
      a.scout === threat &&
        a.scoutCall === (below ? "¡Abajo!" : "¡A la izquierda!") &&
        a.scoutX === a.ambushX &&
        (below ? a.zone === 4 && a.scoutY === a.ambushY : a.scoutX < 0),
      "off-screen ambush uses the source bearing",
    );
    snap(threat);
    const credit = c.progress;
    const wrong = c.wrong;
    if (below) {
      await waitScout(
        () => d().scoutY < 935 && d().fallen <= 0 && d().eject <= 0 &&
          (!audio || played.includes("¡Abajo!")),
        240,
      );
      const target = d();
      for (let frame = 0; frame < 100 && d().ambush > 0 && !c.over; frame += 3) {
        const now = d();
        if (now.fallen <= 0 && !now.bullets.length)
          tap(now.ambushX, now.ambushY);
        await scoutStep(3);
      }
      check(d().ambush <= 0 && d().hit > target.hit, "downward shot intercepted the attacker");
      snap("intercept");
    }
    check(
      below ? c.progress === credit && c.wrong === wrong : !c.wrong && !c.progress,
      "the warning and interception never grade an answer",
    );
  } else if (mode === "scout" || mode === "scout-air") {
    const air = mode === "scout-air";
    await scoutStep(32);
    check(!d().scout, "no warning before the rescue");
    tap(d().lootX, 708);
    await waitScout(() => d().rescues === 1, 110);
    await waitScout(
      () =>
        air
          ? d().scout === "air" && d().scoutY < 0
          : d().scout === "patrol" && d().scoutX > 720,
      390,
    );
    const initial = d();
    check(
      air
        ? initial.scoutCall === "¡Arriba!" && initial.scoutY === initial.birdY
        : initial.scoutCall === "¡A la derecha!" &&
            initial.scoutX === initial.sentry &&
            initial.scoutX > initial.escortX,
      "off-screen bearing",
    );
    snap("scout");
    await scoutStep(18);
    check(
      air
        ? d().scoutY > initial.scoutY && d().scoutY === d().birdY
        : d().scoutX < initial.scoutX && d().scoutX === d().sentry,
      "tracking",
    );
    check(
      heard.filter((word) => word === initial.scoutCall).length === 1,
      "one warning for this threat",
    );
    check(!c.wrong && !c.progress, "warning never grades an answer");
  } else if (mode === "treasure") {
    until(() => d().route !== 0, 500);
    check(
      d().route === 2 && d().grenades === 5 && d().food === 1,
      "floor route",
    );
    snap("treasure");
  } else if (mode === "aim") {
    tick(10);
    tap(583, 350);
    const x = d().x;
    key("ArrowRight", true);
    tick(18);
    check(d().strafe && d().x === x, "strafe");
    fire("down", 42, 535);
    tick(2);
    check(d().bullets[0][2] < 0, "reverse");
    fire("move", x, 433);
    tick(26);
    check(
      d().bullets.some((b) => Math.abs(b[2]) < 1 && b[3] < -1),
      "vertical",
    );
    fire("up", x, 433);
    check(!d().hold, "release");
    key("ArrowRight", false);
    snap("aim");
  } else {
    let guard = 0,
      commandsSeen = new Set();
    while (guard++ < 3100 && !c.over && d().fin !== 2) {
      const a = d();
      if (a.fin === 1) {
        const z = a.escape,
          ratio = z.clock / z.period;
        if (z.misses) missed = true;
        if (mode === "fail" && !missed) {
          tick(4);
          continue;
        }
        if (ratio > 0.62 && ratio < 0.84 && !commandsSeen.has(z.step)) {
          snap("escape" + z.command);
          commandsSeen.add(z.step);
          commands++;
          if (z.command === 4) tap(z.markX, z.markY);
          else if (z.command === 1) press("ArrowUp");
          else if (z.command === 2) tap(360, 733);
          else if (z.command === 3) tap(360, 551);
          else tap(z.command === 5 ? 155 : 565, 512);
        }
      } else if (a.boss) {
        phases |= 1 << a.boss;
        snap("fort" + a.boss);
        if (a.boss === 2) {
          if (!a.lift) press("ArrowUp");
        } else {
          if (a.warning < 0.37) press(a.attack === 2 ? "ArrowDown" : "ArrowUp");
          if (a.boss !== 4 || a.warning > 1) tap(a.weakX, a.weakY);
        }
      } else {
        snap("zone" + a.zone);
        if (a.zone === 2 && a.vehicle === 0) {
          key("ArrowRight", a.x < a.raft - 29);
          key("ArrowLeft", a.x > a.raft + 29);
        } else {
          key("ArrowRight", false);
          key("ArrowLeft", false);
        }
        if (a.zone === 4 && a.train > a.barrier - 32)
          press(
            a.tunnel ? "ArrowDown" : "ArrowUp",
          );
        if (
          a.eject > 0 ||
          (!a.vy &&
            ((a.mortar > 0 && a.mortar < 0.37) ||
              (a.bolt > a.x && a.bolt < a.x + 136) ||
              (a.lootX > a.x && a.lootX < a.x + 58) ||
              a.robots.some(
                (r) =>
                  !r.dead &&
                  r.delay <= 0 &&
                  r.x > a.x &&
                  r.x < a.x + 112 &&
                  r.y > 788,
              )))
        )
          press("ArrowUp");
        const r = robot(true);
        if (r && !a.lock && !a.bullets.length) shoot(r);
      }
      tick(6);
    }
    key("ArrowLeft", false);
    key("ArrowRight", false);
    const a = d();
    check(
      phases === 30 &&
        a.fin === 2 &&
        a.rankText &&
        a.fast &&
        a.grade[2] > 0 &&
        a.grade[3] > 0,
      "rank",
    );
    check(c.progress === c.goal && !c.wrong, "full learning");
    check(
      a.escape.misses === Number(mode === "fail") && commands === a.escape.step,
      "escape",
    );
    snap("rank");
  }
  const a = d();
  if (audio) window.scoutTimer = setInterval(() => tick(1), 1000 / 60);
  return {
    shots,
    heard,
    phases,
    commands,
    missed,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
    grade: a.grade,
    rank: a.rankText,
    elapsed: a.elapsed,
    grenades: a.grenades,
    ammo: a.ammo,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      if (process.env.SCOUT_AUDIO) await p.addInitScript(() => {
        const decoded = new WeakMap(), sources = new WeakMap();
        const decode = AudioContext.prototype.decodeAudioData;
        const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
        window.voiceTimes = [];
        window.clipHash = (bytes) => {
          let hash = 2166136261;
          for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
          return hash;
        };
        AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
          const hash = clipHash(bytes), promise = decode.call(this, bytes, ...args);
          promise?.then(buffer => decoded.set(buffer, hash), () => {});
          return promise;
        };
        AudioBufferSourceNode.prototype.start = function (...args) {
          const hash = decoded.get(this.buffer);
          if (hash !== undefined) {
            const start = this.context.currentTime;
            const threat = window.__quest?.session()?.scene.dbg?.();
            const sound = {
              hash, start, end: start + this.buffer.duration / this.playbackRate.value,
              lowerScout: threat?.scout === "below" && threat.ambush > 0,
            };
            sources.set(this, sound);
            voiceTimes.push(sound);
          }
          return Reflect.apply(start, this, args);
        };
        AudioBufferSourceNode.prototype.stop = function (at = 0) {
          const sound = sources.get(this);
          if (sound) sound.end = Math.min(sound.end, Math.max(at, this.context.currentTime));
          return stop.call(this, at);
        };
      });
      await p.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      const audio = !!process.env.SCOUT_AUDIO;
      if (process.env.PLAY_URL) await p.tap("#play");
      if (audio) {
        await p.waitForFunction(() => __quest.hasClip("¡A la derecha!"));
        if (!process.env.PLAY_URL) await p.tap("canvas", { force: true });
      }
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "retry,armory,terrain,rescue,treasure,aim,run,fail"
      ).split(",")) {
        const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10")
          .split(",")
          .map(Number);
        for (const level of levels) {
          if (audio) await p.evaluate(() => { voiceTimes.length = 0; });
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            audio,
          });
          if (audio) {
            const cue =
              mode === "armory" && level % 2 === 0
                ? "¡A la izquierda!"
                : mode === "scout-air"
                ? "¡Arriba!"
                : mode === "scout-rear"
                  ? "¡A la izquierda!"
                  : mode === "scout-below"
                    ? "¡Abajo!"
                  : "¡A la derecha!";
            await p.waitForFunction(
              (word) => window.scoutPlayed.includes(word),
              cue,
              { timeout: 10000 },
            );
            result.played = await p.evaluate(() => {
              clearInterval(window.scoutTimer);
              return window.scoutPlayed;
            });
            if (["armory", "scout-below"].includes(mode) && process.env.PLAY_URL) {
              result.recording = await p.evaluate(async ({ cue, below }) => {
                const lib = await window.__clipBoot;
                const url = lib.url(lib.manifest.clips.narrator[cue]);
                const hash = clipHash(await (await fetch(url)).arrayBuffer());
                const exact = voiceTimes.findLast(
                  (sound) => sound.hash === hash && (!below || sound.lowerScout),
                );
                if (!exact) throw Error("Missing directional recording in AudioContext");
                const overlap = voiceTimes.some(sound => sound !== exact &&
                  sound.end > exact.start + .035 && exact.end > sound.start + .035);
                return { seconds: exact.end - exact.start, overlap };
              }, { cue, below: mode === "scout-below" });
              assert(result.recording.seconds > .25 && !result.recording.overlap, JSON.stringify(result.recording));
            }
          }
          if (process.env.SHOTS)
            for (const [id, data] of Object.entries(shots)) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              fs.writeFileSync(
                process.env.SHOTS +
                  "/" +
                  [lib.name(), mode, level, id].join("-") +
                  ".jpg",
                Buffer.from(data, "base64"),
              );
            }
          assert.deepEqual(errors, []);
          console.log(
            JSON.stringify({ browser: lib.name(), level, mode, ...result }),
          );
        }
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
