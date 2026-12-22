// Use browser pointer events against the actual canvas. Read the temple
// plan, but never call solve(), write lesson state or skip a room transition.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const names = Array.from(
  require("node:fs")
    .readFileSync("src/quest/spoken.ts", "utf8")
    .matchAll(/temple(\d+): "([^"]+)"/g),
  (m) => m[2],
);
assert.equal(names.length, 33);
const accentRow = require("../../src/quest/data/vocab5000.json").find(
  (word) => word.id === "patron",
);
assert.equal(accentRow.es, "patrón");
// Use the first gloss to fit the temple's English length limit. The
// unlocked practice pool can omit this word after an earlier scenario.
const accentWord = {
  id: accentRow.id,
  es: accentRow.es,
  en: accentRow.en.split(";")[0],
  emoji: "",
  cat: accentRow.topic,
};
async function scenario({ level, mode, names, accentWord }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  const accent = mode === "accentLive";
  const liveChambers = accent || mode === "chamberLive";
  const newChamberAudio = liveChambers || mode === "chamberAudio";
  const soundWord = accent ? "patrón" : newChamberAudio ? "moneda" : "camino";
  let pack;
  if (mode === "elements") {
    // Borrow the unlocked pool for each chapter's featured word only.
    const save = q.save(),
      route = save.route;
    try {
      save.route = 8;
      q.play("deletrea", undefined, undefined, level);
      pack = q.session().pool();
      q.closeAll();
    } finally {
      save.route = route;
    }
  }
  if (mode === "sound" || newChamberAudio) {
    const savedRoute = q.save().route;
    if (newChamberAudio) q.save().route = 40;
    q.play("deletrea", undefined, undefined, level);
    pack = accent
      ? [accentWord]
      : q.session().pool().filter((w) => w.es === soundWord);
    // Five distinct focus items are required. Other entries are phrases
    // which don't qualify for the single-word temple deck.
    pack.push(
      ...q
        .session()
        .pool()
        .filter((w) => w.es.includes(" "))
        .slice(0, 4),
    );
    q.closeAll();
    q.save().route = savedRoute;
    if (pack.length < 5) throw Error("missing fixture word " + soundWord);
  }
  if (mode === "small") {
    q.play("deletrea", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("deletrea", pack, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    playback = [],
    say = c.say.bind(c);
  c.say = (t, ...args) => {
    heard.push(t);
    if (liveChambers && typeof args[0] === "function") {
      const done = args[0],
        start = args[2];
      args[0] = () => {
        playback.push([t, "end"]);
        done();
      };
      args[2] = () => {
        playback.push([t, "start"]);
        start?.();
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
      (![
        "floor",
        "carry",
        "catch",
        "bonus",
        "spell",
        "fork",
        "elements",
        "bars",
        "sound",
        "chamberAudio",
        "chamberLive",
        "accentLive",
        "escape",
        "seal",
        "rupture",
        "wheel",
        "decoy",
      ].includes(mode) &&
        ![1, 6, 10].includes(level)) ||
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
  if (mode === "duo") {
    tap(100, 224);
    check(d().relay, "relay");
  }
  if (mode.startsWith("day")) {
    tap(356, 218);
    check(d().lobby, "lobby");
    tap(360, 800);
    check(d().daily, "daily");
    if (mode === "day") tick(121);
    else check(d().ghost > 0, "ghost");
  }
  if (mode === "keys") {
    const key = (key, down) =>
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", {
          key,
          cancelable: true,
        }),
      );
    if (d().echo >= 0) tap(d().echo ? 535 : 150, 630);
    const x = d().p.x;
    key("ArrowLeft", true);
    tick(10);
    key("ArrowLeft", false);
    check(d().p.x < x - 15, "keyboard steer");
    key("ArrowUp", true);
    until(() => d().charge >= 0.8);
    key("ArrowUp", false);
    tick(15);
    check(d().p.vy < 0 && !d().p.ground, "keyboard charge");
    until(() => d().p.ground);
    if (d().p.stand < 0) {
      key(" ", true);
      key(" ", false);
      tick(3);
      check(d().p.vy < 0, "jump");
    } else {
      key(" ", true);
      key(" ", false);
      check(d().cargo >= 0, "lift");
    }
    check(c.progress === 0 && c.wrong === 0, "movement graded");
    return { shots, keys: true };
  }
  if (mode === "hazard") {
    if (d().echo >= 0) {
      until(() => d().invincible <= 0 && d().echoTime > 1.25);
      const side = d().echo;
      tap(side ? 151 : 531, 630);
      check(c.lives === 2 && d().echo === side, "wrong passage");
      tap(side ? 531 : 151, 630);
      check(d().echo === -1, "passage recovery");
    } else tap(360, 405);
    until(() => c.lives < 3);
    check(!c.wrong && !c.progress, "hazard graded");
    snap("collapse");
    return { shots, lives: c.lives, wrong: c.wrong };
  }
  let lifeBeforeMistake = 0;
  let miss = false,
    vault = false,
    rope = false,
    swaps = 0;
  const seal = mode === "seal" || mode === "rupture";
  let broken = -1;
  const calls = [];
  const run = ["escape", "wheel", "decoy"].includes(mode);
  let lives = 0,
    prior = "",
    failed = false,
    last = -1,
    acted = false;
  const words = [],
    kinds = new Set();
  for (let f = 0; f < 10000; f++) {
    const a = d();
    if (c.over) break;
    if (mode === "sound" || newChamberAudio) {
      if (a.exit > 0) {
        check(
          calls.join("") === soundWord && !c.wrong && c.progress === 1,
          "missing cue",
        );
        return { shots, calls, playback };
      }
      if (a.echo < 0 && a.wait <= 0 && a.part === calls.length) {
        const chunk = a.parts[a.part];
        const clip = accent && chunk === "trón" ? "tron" : chunk;
        if (newChamberAudio) {
          check(q.hasClip(clip), "recording missing " + chunk);
          until(() => heard.includes(clip), 125);
        }
        if (liveChambers) {
          const deadline = performance.now() + 6500;
          const done = () =>
            playback.some(([text, event]) => text === clip && event === "end");
          while (!done() && performance.now() < deadline)
            await new Promise(requestAnimationFrame);
          check(done(), "no embedded playback " + chunk);
        }
        const count = heard.length;
        tap(360, 301);
        check(heard.length > count && heard.at(-1) === clip, "replay");
        calls.push(chunk);
        snap("cue" + a.part);
      }
    }
    if (mode === "bars" && a.cargo >= 0 && a.cargo === a.mimic) {
      check(!c.wrong && c.lives === lifeBeforeMistake, "carried mimic bit");
      snap("decoy");
    }
    if (mode === "bars" && a.exit > 0) {
      check(
        miss &&
          a.slam > 0.45 &&
          a.caught >= 0 &&
          a.chaser < 0 &&
          a.captures === 0,
        "no closing gate",
      );
      const coins = c.extraCoins;
      snap("drop");
      tap(268, 688);
      until(() => d().captures === 1, 100);
      check(c.extraCoins === coins + 2 && d().slam > 0, "payout");
      snap("capture");
      tap(380, 680);
      until(() => d().slam <= 0, 100);
      tick(7);
      check(
        c.extraCoins === coins + 2 &&
          d().captures === 1 &&
          d().exit > 0 &&
          c.progress === 1 &&
          c.wrong === 1 &&
          c.correct === 1,
        "duplicate gate",
      );
      return {
        shots,
        word: a.word,
        reward: c.extraCoins - coins,
        wrong: c.wrong,
      };
    }
    if (seal && a.vault) {
      check(
        a.parts.length >= 2 && a.parts.join("") === a.word,
        "vault segmentation",
      );
      if (a.exit > 0) {
        check(
          c.progress === a.stage + 1 && c.correct === c.progress && !c.wrong,
          "whole-word credit",
        );
        check(
          calls.length === a.parts.length &&
            a.seals === a.parts.length - Number(mode === "rupture"),
          "sealed rooms",
        );
        snap("reward");
        return { shots, word: a.word, calls, seals: a.seals, broken };
      }
      if (a.echo < 0 && a.wait <= 0 && a.part === calls.length) {
        check(!a.fuse && a.start === a.filled, "premature fuse");
        tap(360, 298);
        check(heard.at(-1) === a.parts[a.part], "syllable replay");
        calls.push(heard.at(-1));
        snap("part" + a.part);
      }
      if (a.cargo >= 0 && !a.home && !a.launch && a.fuse > 0) {
        snap("armed");
        if (
          mode === "rupture" &&
          broken < 0 &&
          a.part === level % a.parts.length
        ) {
          const old = c.progress;
          until(() => d().sprung, 500);
          const now = d();
          check(
            now.cargo === a.cargo &&
              !now.fuse &&
              old === c.progress &&
              !c.wrong,
            "trap grading",
          );
          broken = a.rune;
          check(
            broken === 0
              ? now.tiles.some((t) => t.drop > 0)
              : broken === 1
                ? now.pressure > a.pressure + 0.2
                : now.chaser >= 0,
            "trap effect",
          );
          snap("trigger");
        }
      }
    }
    if (run) {
      if (a.stage === 0 && a.exit > 0 && a.exit < 2.4) {
        lives = c.lives;
        snap("choice");
        tap(380, 684);
        check(d().chase, "entry");
        continue;
      }
      if (a.stage === 1) {
        const b = a.chase;
        check(b, "chase lost");
        if (!prior) prior = a.word;
        check(a.word === prior, "changed word");
        if (a.exit > 0) {
          check(
            c.progress === 2 && c.correct === 2 && b.i === prior.length,
            "credit",
          );
          check(
            failed === (mode !== "escape") &&
              c.wrong === Number(mode === "decoy"),
            "failure accounting",
          );
          snap("clear");
          return {
            shots,
            prior,
            lives: c.lives,
            wrong: c.wrong,
            bonus: b.bonus,
          };
        }
        check(c.progress === 1 && a.filled === b.i, "early credit");
        if (b.pause > 0) {
          check(
            mode !== "escape" &&
              c.lives === lives - 1 &&
              c.wrong === Number(mode === "decoy"),
            "strike",
          );
          failed = true;
          last = -1;
          snap("impact");
        } else if (!b.done) {
          const key = b.i * 2 + Number(b.passed);
          if (key !== last) {
            acted = false;
            last = key;
          }
          const remaining = (b.passed ? 940 : b.pit) - b.d;
          if (remaining > 0 && remaining < b.speed * 0.64 && !acted) {
            acted = true;
            snap(b.passed ? "letters" : "trap");
            if (b.passed) {
              if (b.high !== (!failed && mode === "decoy")) tap(560, 891);
            } else if (
              mode !== "wheel" ||
              failed ||
              a.boost > 0 ||
              a.invincible > 0
            )
              tap(b.trap === 1 ? 165 : 560, 891);
          }
        }
        tick(4);
        continue;
      }
    }

    if (mode === "elements") {
      const power = [
        "agua",
        "puente",
        "luz",
        "fuego",
        "hielo",
        "viento",
        "llave",
        "roca",
        "sol",
        "luna",
      ][level - 1];
      if (!a.stage) {
        check(a.word === power, "expected " + power);
        if (!a.exit) check(!a.spell && !c.correct, "early activation");
        else {
          check(a.spell === power && c.correct === 1 && !c.wrong, "earned");
          if (power === "llave") check(a.vaultOpen, "key");
          snap("earned");
        }
      } else if (a.stage === 1 && !a.exit) {
        check(a.spell === power && c.correct === 1 && !c.wrong, "next room");
        check(
          [
            a.water,
            a.bridge,
            a.lit && !a.night,
            a.lit && a.boost > 3,
            a.ice,
            a.boost > 3,
            a.vault,
            a.armor,
            a.sun > 0 && !a.night,
            a.spell === "luna",
          ][level - 1],
          "effect",
        );
        snap("active");
        return {
          shots,
          power,
          word: a.word,
          credit: c.correct,
          wrong: c.wrong,
        };
      }
    }
    if (mode === "fork" && a.echo >= 0) {
      const wrong = a.echo ? 150 : 535,
        lives = c.lives,
        credit = c.correct;
      tap(wrong, 630);
      check(
        d().echo === a.echo &&
          d().hits === a.hits + 1 &&
          c.lives === lives - 1 &&
          !c.wrong &&
          d().echoLock > 0,
        "wrong fork",
      );
      tick(4);
      tap(wrong, 630);
      check(c.lives === lives - 1, "double penalty");
      snap("wrong-fork");
      tap(a.echo ? 535 : 150, 630);
      check(
        d().echo === -1 &&
          c.correct === credit &&
          !c.wrong &&
          d().word === a.word,
        "fork replay",
      );
      return { shots, word: a.word, lives: c.lives, wrong: c.wrong, credit };
    }
    if (mode === "spell") {
      const power = ["roca", "sol", "luna"][level - 8];
      if (a.stage === 0) {
        check(a.word === power, "opening " + power);
        if (a.exit > 0) {
          check(a.spell === power, "award");
          snap("earned");
        } else check(!a.spell && !a.armor && !a.sun && !a.gliding, "early");
      } else if (a.stage === 1 && !a.exit && a.echo < 0) {
        check(a.spell === power && c.correct === 1 && !c.wrong, "benefit");
        snap("active");
        if (power === "roca") {
          const lives = c.lives;
          check(a.armor && !a.breaks, "rock equipped");
          until(() => d().breaks === 1);
          check(
            c.lives === lives && !d().armor && d().hits === 0,
            "rock absorbs",
          );
          snap("blocked");
          until(() => d().hits === 1);
          check(
            c.lives === lives - 1 &&
              !c.wrong &&
              c.correct === 1 &&
              d().breaks === 1,
            "spent",
          );
          return { shots, power, lives: c.lives, breaks: d().breaks };
        }
        if (power === "sol" && a.sunCoins) {
          check(
            a.sunCoins === 2 && a.filled === 1 && a.sun > 0 && !a.night,
            "solar payout",
          );
          snap("sunlight");
          until(() => d().sun === 0);
          check(d().sunCoins === 2, "solar expiry");
          return { shots, power, coins: d().sunCoins };
        }
        if (
          power === "luna" &&
          a.gliding &&
          !a.p.ground &&
          a.p.vy > 30 &&
          a.p.vy < 185
        ) {
          snap("glide");
          const vy = a.p.vy;
          tick(2);
          check(
            !d().p.ground && d().p.vy > vy && d().p.vy - vy < 65,
            "moon gravity",
          );
          return { shots, power, vy, after: d().p.vy };
        }
      }
    }
    if (a.exit > 0) {
      if (!words[a.stage]) words[a.stage] = a.word;
      check(c.progress === a.stage + 1 && c.correct === c.progress, "credit");
      if (a.boss) {
        snap("win");
        break;
      }
      const hard =
        (seal || mode === "vault" || (mode === "elements" && level === 7)) &&
        a.vaultOpen &&
        !vault;
      if (a.exit < 2.4) tap(hard ? 550 : 260, 684);
    } else if (a.wait <= 0 && a.rest <= 0 && a.launch <= 0) {
      check(c.progress === a.stage, "premature credit");
      // Pace the reference run deliberately, then race it with the same words.
      if (
        mode === "day" &&
        a.stage === 0 &&
        !a.filled &&
        !a.part &&
        a.target < 0 &&
        a.cargo < 0 &&
        !a.launch &&
        a.time < 3.3
      )
        tick(170);
      if (a.vault) vault = true;
      for (const k of [
        "boss",
        "shaft",
        "water",
        "night",
        "bridge",
        "statues",
        "ice",
        "vault",
      ])
        if (a[k]) {
          kinds.add(k);
          snap(k);
        }
      if (
        ["floor", "bonus"].includes(mode) &&
        a.statues &&
        !a.wait &&
        a.echo < 0
      ) {
        const row = (t) => Math.round((t.y - 559) / 41);
        function press(name) {
          for (const type of ["keydown", "keyup"])
            window.dispatchEvent(
              new KeyboardEvent(type, {
                key: "Arrow" + name,
                bubbles: true,
                cancelable: true,
              }),
            );
        }
        function moveStone(index, key) {
          const tile = d().tiles[index];
          tap(tile.x, tile.y - 22);
          if (mode === "bonus")
            tap(key === "Up" ? 360 : key === "Down" ? 505 : 215, 928);
          else press(key);
          check(d().busy, "walk to the pushing face");
          tick(3);
          until(() => !d().busy, 220);
        }
        function deliver(i) {
          let vertical = false;
          for (let n = 0; n < 17; n++) {
            const state = d(),
              t = state.tiles[i],
              dr = state.gateRow - row(t);
            if (t.used || state.mistakes || state.wait || state.exit) break;
            const v = t.x >= 390 && dr !== 0;
            if (v) vertical = true;
            moveStone(i, v ? (dr > 0 ? "Down" : "Up") : "Right");
          }
          return vertical;
        }
        const word = a.word,
          begin = c.progress,
          startLives = c.lives;
        if (mode === "bonus") {
          let turns = 0;
          // Complete the first chamber using only on-screen controls. No
          // word reward can mask the +2 in a room before the final syllable.
          const coins = c.extraCoins;
          for (let k = a.filled; k < a.end; k++) {
            const n = d().tiles.findIndex((t) => !t.used && t.ch === word[k]);
            if (deliver(n)) turns++;
            check(d().filled === k + 1 && d().cleanFloor, "clean chamber");
            if (k + 1 < word.length)
              check(c.progress === begin, "wait for full word");
          }
          check(c.extraCoins >= coins + 2, "unbroken room payout");
          check(!c.wrong && c.lives === startLives, "clean transport");
          snap("bonus");
          return {
            shots,
            word,
            ice: a.ice,
            turns,
            coins: c.extraCoins - coins,
            partial: a.end < word.length,
          };
        }
        const i = a.tiles.findIndex(
          (t) => row(t) !== a.gateRow && t.ch !== word[a.filled],
        );
        check(i >= 0, "off-axis decoy");
        const old = heard.length;
        tap(360, 412);
        check(
          heard.length > old &&
            heard.at(-1) ===
              names[
                "abcdefghijklmnñopqrstuvwxyzáéíóúü".indexOf(word[a.filled])
              ],
          "spoken next letter",
        );
        tick(150);
        snap("court");
        // Try to push into the neighboring block.
        const t = d().tiles[i];
        tap(t.x, t.y - 22);
        press(i === 0 ? "Down" : "Up");
        check(
          !d().busy && d().tiles[i].track === t.track && !c.wrong,
          "obstruction",
        );
        moveStone(i, "Right");
        check(d().tiles[i].x === (a.ice ? 568 : 310), "surface travel");
        if (!a.ice) {
          moveStone(i, "Right");
          moveStone(i, "Right");
          check(d().tiles[i].x === 482, "belt entry");
          // Move away from conveyor so return square is free.
          tap(52, 537);
          until(() => !d().busy);
          until(() => d().tiles[i].x === 396, 750);
          check(!c.wrong, "belt not graded");
        }
        tap(648, 934);
        check(d().tiles[i].track === t.track && c.progress === begin, "reset");
        if (a.ice) {
          moveStone(i, "Right");
          const current = d();
          // Leave selection by walking diagonally to the patrol.
          tap(482, row(t) === 2 ? 660 : 619);
          until(() => !d().busy);
          until(() => d().resets > current.resets, 1400);
          check(
            d().tiles[i].track === t.track &&
              !c.wrong &&
              c.lives === startLives,
            "patrol returns one stone",
          );
          snap("catch");
          tap(648, 934);
        }
        check(deliver(i), "vertical before rejection");
        check(
          c.wrong === 1 &&
            c.lives === startLives - 1 &&
            c.progress === begin &&
            d().word === word,
          "one wrong delivery",
        );
        snap("court-reject");
        tick(130);
        const good = d().tiles.findIndex((t) => t.ch === word[a.filled]);
        const first = d().filled;
        // A previous rejection does not prevent subsequent delivery.
        for (let n = 0; n < 17 && d().filled === first; n++) {
          const st = d(),
            t = st.tiles[good],
            dr = st.gateRow - row(t);
          moveStone(
            good,
            t.x >= 390 && dr !== 0 ? (dr > 0 ? "Down" : "Up") : "Right",
          );
        }
        check(
          d().filled === first + 1 && c.wrong === 1 && c.progress === begin,
          "recover letter without free word",
        );
        snap("court-recover");
        return {
          shots,
          word,
          ice: a.ice,
          wrong: c.wrong,
          resets: d().resets,
          gate: a.gateRow,
          passed: true,
        };
      }
      if (mode === "catch" && a.boss) {
        const prior = c.progress;
        until(() => d().breathe >= 1.8 && d().breathe < 1.92 && d().p.ground);
        const shot = d().volley;
        check(
          shot >= 0 && d().tiles[shot].ch === d().word[d().filled],
          "called block",
        );
        snap("aim");
        tap(385, 934);
        until(() => d().intercepted || d().breathe >= 2.63, 220);
        check(
          d().intercepted === 1 &&
            d().cargo === shot &&
            !d().p.ground &&
            d().cracks === 0 &&
            c.progress === prior,
          "airborne catch before credit",
        );
        snap("intercept");
        tap(603, 932);
        check(d().launch > 0, "return shot");
        until(() => d().cracks > 0, 130);
        check(
          d().filled === 1 && !c.wrong && c.progress === prior,
          "one crack",
        );
        snap("return");
        return {
          shots,
          word: a.word,
          shot,
          cracks: d().cracks,
          intercepted: d().intercepted,
        };
      }
      if (
        mode === "carry" &&
        a.bridge &&
        !a.statues &&
        !a.boss &&
        a.echo < 0 &&
        a.cargo < 0 &&
        a.target < 0 &&
        a.end - a.filled >= 2
      ) {
        const first = a.tiles.findIndex(
          (t) => !t.used && !t.heavy && t.ch === a.word[a.filled],
        );
        const second = a.tiles.findIndex(
          (t, j) =>
            j !== first && !t.used && !t.heavy && t.ch === a.word[a.filled + 1],
        );
        const heavy = a.tiles.findIndex((t) => !t.used && t.heavy);
        if (first >= 0 && second >= 0 && heavy >= 0) {
          const touch = (i) => tap(a.tiles[i].x, a.tiles[i].y - 40);
          touch(first);
          until(() => d().cargo === first, 350);
          tick(40);
          const single = d().slack;
          check(single > 16 && single <= 22, "one letter");
          touch(heavy);
          check(
            d().packed < 0 && d().target < 0 && d().cargo === first && !c.wrong,
            "heavy conflict",
          );
          snap("heavy");
          touch(second);
          until(() => d().packed === second, 350);
          tick(40);
          const pair = d().slack;
          check(
            pair > single + 16 &&
              pair <= 44 &&
              d().cargo === first &&
              c.progress === a.stage,
            "sag",
          );
          snap("packed");
          tap(361, 405);
          until(() => d().cargo === second, 300);
          check(
            d().filled === a.filled + 1 &&
              d().packed < 0 &&
              c.progress === a.stage,
            "carry order",
          );
          tap(361, 405);
          until(() => d().filled === a.filled + 2, 300);
          check(
            !c.wrong &&
              c.progress === a.stage + Number(a.filled + 2 === a.word.length),
            "only whole words",
          );
          return { shots, word: a.word, first, second, heavy, single, pair };
        }
      }
      if (a.echo >= 0) tap(a.echo ? 535 : 150, 630);
      else if (a.cargo >= 0) {
        if (!a.home) {
          if (["vault", "rope", "ropeWrong"].includes(mode) &&
              !rope && a.shortcut && !a.boss && !a.statues) {
            const count = c.progress, wrong = c.wrong, hearts = c.lives, coins = c.extraCoins;
            const correct = a.tiles[a.cargo].ch === a.word[a.filled];
            tap(a.ropeX, a.ropeY - 38);
            check(d().ropeIntent && !d().ropePrize && c.progress === count, "rope needs a physical approach");
            until(() => d().launch > 0, 200);
            const reached = d();
            check(Math.abs(reached.p.x - a.ropeX) < 36 &&
              Math.abs(reached.p.y - a.ropeY) <= 49 && c.progress === count, "reached rope before launch");
            snap("rope");
            until(() => d().launch <= 0, 170);
            if (correct) {
              check(d().ropePrize && c.extraCoins >= coins + 2 && c.wrong === wrong, "rope reward after the true letter lands");
              check(c.progress === count + Number(a.filled + 1 === a.word.length), "only whole words earn credit");
              rope = true;
              if (mode !== "vault") return { shots, reward: d().reward, stage: count, wrong: c.wrong };
            } else {
              check(!d().ropePrize && c.wrong === wrong + 1 && c.lives === hearts - 1 &&
                d().word === a.word && c.progress === count && c.extraCoins === coins, "wrong rope delivery keeps the word and pays no reward");
              snap("rope-wrong");
              return { shots, reward: d().reward, stage: count, wrong: c.wrong };
            }
          } else tap(360, 407);
        }
      } else if (a.target < 0) {
        const bad =
          (mode === "bars" && !miss && a.filled === a.word.length - 1) ||
          (mode === "risk" && !miss && a.stage === 0) ||
          (mode === "ropeWrong" && a.shortcut && !a.boss && !a.statues) ||
          (mode === "heal" && !miss && a.boss && a.filled > a.start);
        const ch = a.word[a.filled];
        if (a.mistakes && !miss) {
          check(
            c.wrong === 1 && c.lives === lifeBeforeMistake - 1 && a.mimic >= 0,
            "reject",
          );
          if (mode === "heal") check(a.filled === a.start, "healing");
          miss = true;
          snap("reject");
          if (mode === "bars") check(a.chaser >= 0, "guardian");
          else {
            tap(96, 438);
            check(d().mimic < 0, "trash");
          }
        } else if (
          a.relay &&
          Number(!"aeiouáéíóúü".includes(ch)) !== a.active
        ) {
          tap(99, 225);
          swaps++;
        } else {
          const i = a.tiles.findIndex(
              (t) => !t.used && (bad ? t.ch !== ch : t.ch === ch),
            ),
            t = a.tiles[i];
          check(!!t, "missing tile");
          if (bad) lifeBeforeMistake = c.lives;
          // Evade the aimed column while waiting for a hot platform.
          if (
            a.boss &&
            a.breathe > 1.65 &&
            Math.abs(a.aim - a.p.x) < 72 &&
            Math.abs(t.x - a.aim) < 72
          ) {
            tap(a.aim > 360 ? 95 : 625, 835);
            tick(12);
            continue;
          }
          if (!(
            t.spawn > 0 ||
            t.drop > 0 ||
            t.slide > 0 ||
            (!a.statues &&
              i === a.trapIndex &&
              a.hazard > 1.7 &&
              a.hazard < 3.55 &&
              a.boost <= 0)
          ))
            if (a.statues) {
              if (!a.busy) {
                const x = t.x,
                  y = t.y - 22,
                  delta = a.gateRow - Math.round((y - 537) / 41);
                const vertical = x > 350 && delta !== 0;
                const tx = vertical ? x : x + 58,
                  ty = vertical ? y + Math.sign(delta) * 45 : y;
                fire("down", x, y);
                fire("move", tx, ty);
                fire("up", tx, ty);
              }
            } else tap(t.x, t.y - 39);
        }
      }
    }
    tick(6);
  }
  check(!["bars", "sound"].includes(mode), "missing gate or replay");
  check(!seal, "missing vault");
  check(!run, "missing escape");
  check(
    mode !== "spell" && mode !== "fork" && mode !== "elements",
    "power/fork missing",
  );
  check(!["carry", "catch", "rope", "ropeWrong"].includes(mode), "required interaction missing");
  check(c.progress === c.goal && d().exit > 0 && d().boss, "completion");
  check(c.wrong === Number(miss), "wrong count");
  if (mode === "risk" || mode === "heal")
    check(miss, "failed to exercise error");
  if (mode === "duo") check(swaps > 0, "no swaps");
  if (mode === "dayReplay") check(d().best && d().blue, "reward");
  if (mode === "vault") check(vault && rope, "vault/rope");
  const result = {
    shots,
    words,
    swaps,
    rooms: [...kinds],
    time: d().time,
    ghost: d().ghost,
    blue: d().blue,
    wrong: c.wrong,
    progress: c.progress,
    goal: c.goal,
  };
  until(() => s.encounter(), 960);
  check(s.encounter(), "guardian transition");
  return result;
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES ||
        "clean,risk,duo,vault,day,dayReplay,heal,small,hazard,keys"
      ).split(",")) {
        for (
          let level = ["floor", "bonus"].includes(mode) ? 3 : 1;
          level <= 10;
          level++
        ) {
          if (mode === "spell" && level < 8) continue;
          if (mode === "fork" && ![4, 5, 10].includes(level)) continue;
          if (["chamberLive", "accentLive"].includes(mode) && ![1, 5, 10].includes(level)) continue;
          if (["chamberLive", "accentLive"].includes(mode)) await p.click("canvas", { force: true });
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            names,
            mode,
            accentWord,
          });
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
