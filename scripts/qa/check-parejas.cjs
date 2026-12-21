// Run against the static build. Complete sets by reading the visible
// card positions. Never use solve(), edit lives, or award progress here.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function mission({ level, palace, mode }) {
  const q = window.__quest;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("parejas", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    g = q.engine.g,
    canvas = q.engine.canvas,
    debug = () => s.dbg(),
    snaps = {},
    seen = [],
    pointerTrace = [];
  const check = (v, name) => {
    if (!v) throw Error(name + " " + JSON.stringify({ pointerTrace, ...debug() }));
  };
  function snap(k) {
    if (snaps[k] || !level) return;
    g.setTransform(
      q.engine.scale * q.engine.dpr,
      0,
      0,
      q.engine.scale * q.engine.dpr,
      0,
      0,
    );
    s.draw(g);
    if (k === "album" || k === "resumed") {
      // Engine draws session effects after the scene. Reproduce a live payout.
      c.fx.popup(360, 540, "+2", "#ffffff");
      c.fx.update(0.12);
      const panel = canvas.toDataURL();
      c.fx.draw(g);
      const changed = canvas.toDataURL() !== panel;
      check(changed === (k === "resumed"), "effect visibility at " + k);
    }
    snaps[k] = canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
  }
  const tick = () => {
    c.tick(1 / 60);
    s.update(1 / 60);
    c.fx.update(1 / 60);
  };
  function until(fn, max = 600) {
    for (let n = 0; n < max; n++) {
      if (fn()) return;
      tick();
    }
    check(fn(), "timeout");
  }
  if (mode === 9) {
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    for (
      let t = 0;
      t < 60 &&
      document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== canvas;
      t++
    )
      await new Promise((resolve) => requestAnimationFrame(resolve));
    canvas.setPointerCapture = () => {};
  }
  function tap(x, y) {
    if (mode === 9) {
      const touchBounds = canvas.getBoundingClientRect();
      const clientX = touchBounds.x + (touchBounds.width * x) / 720;
      const clientY = touchBounds.y + (touchBounds.height * y) / 1000;
      check(
        document.elementFromPoint(clientX, clientY) === canvas,
        "touch hits canvas",
      );
      for (const type of ["pointerdown", "pointerup"])
        canvas.dispatchEvent(
          new PointerEvent(type, {
            clientX,
            clientY,
            pointerId: 1,
            pointerType: "touch",
            buttons: Number(type === "pointerdown"),
            bubbles: true,
          }),
        );
      pointerTrace.push([x, y, q.engine.ptr.x, q.engine.ptr.y]);
      return;
    }
    const p = { x, y };
    Object.assign(c.ptr, p, { down: true });
    s.down(p);
    c.ptr.down = false;
    s.up(p);
  }
  const delay = (frames = 32) => {
    while (frames-- > 0 && !c.over) tick();
  };
  const heard = [];
  const say = c.say.bind(c);
  c.say = (text, ...rest) => {
    heard.push(text);
    say(text, ...rest);
  };
  if (mode === 9) {
    const d = debug;
    const ready = () =>
      until(() => d().preview <= 0 && d().lock <= 0 && !d().slide);
    const find = (id) => d().cards.filter((tile) => tile.id === id);
    function match(id) {
      pick(id, "word");
      pick(id, "picture");
      if (d().triple) pick(id, "sound");
    }
    function pick(id, kind) {
      ready();
      const tile = () => find(id).find((tile) => tile.kind === kind);
      if (tile().hazard === 1) tap(tile().x, tile().y);
      tap(tile().x, tile().y);
      if (kind === "sound") {
        ready();
        tap(tile().x, tile().y);
      }
    }
    const marked = () => {
      const u = d();
      return u.cards.find(
        (tile) =>
          tile.x === u.seal.x + u.cardWidth / 2 &&
          tile.y === u.seal.y + u.cardHeight / 2,
      );
    };
    ready();
    snap("room");
    const crest = marked();
    const ordinary = d().cards.find((tile) => tile.id !== crest.id);
    const ordinaryCoin = c.extraCoins;
    match(ordinary.id);
    check(
      c.progress === 1 && !d().favorPaid,
      "a match away from the seal earns the usual credit",
    );
    ready();
    const sealNow = marked();
    const decoy = d().cards.find(
      (tile) => tile.id !== sealNow.id && !tile.done && tile.kind === "word",
    );
    pick(sealNow.id, sealNow.kind);
    pick(decoy.id, decoy.kind);
    check(
      c.wrong === 1 && c.lives === 2 && c.progress === 1 && !d().favorPaid,
      "a missed seal stays available",
    );
    snap("miss");
    ready();
    const paidId = marked().id;
    const granted = [];
    const popup = c.fx.popup.bind(c.fx);
    c.fx.popup = (...args) => {
      if (args[1] === 895) granted.push(args[2]);
      popup(...args);
    };
    match(paidId);
    check(
      c.progress === 2 &&
        d().favorPaid &&
        granted.length === 1 &&
        c.extraCoins >= ordinaryCoin,
      "matching the seal earns one room favor",
    );
    snap("favor");
    return {
      snaps,
      mode,
      room: d().sector,
      reward: granted[0],
      lives: c.lives,
    };
  }
  if (mode === 8) {
    const d = debug;
    function pick(a) {
      until(() => d().preview <= 0 && d().lock <= 0 && !d().slide);
      const tile = () =>
        d().cards.find((b) => a.id === b.id && a.kind === b.kind);
      if (tile().hazard === 1) tap(tile().x, tile().y);
      tap(tile().x, tile().y);
      if (a.kind === "sound") {
        until(() => d().lock <= 0);
        tap(tile().x, tile().y);
      }
    }
    const id = c.cur.id;
    for (const a of d().cards.filter((a) => a.id === id)) pick(a);
    until(() => d().lock <= 0);
    check(d().run === 1 && heard.includes("uno"), "count");
    const a = d().cards.find((a) => !a.done && a.kind === "word");
    pick(a);
    pick(
      d().cards.find((b) => !b.done && b.kind === "picture" && b.id !== a.id),
    );
    check(
      !d().run && c.progress === 1 && c.lives === 2 && c.wrong === 1,
      "streak reset",
    );
    snap("reset");
    return { snaps, mode, reset: true };
  }
  if (mode === 7) {
    const d = debug,
      current = (a) =>
        d().cards.find((b) => b.id === a.id && b.kind === a.kind);
    const ready = () =>
      until(() => d().lock <= 0 && !d().slide && d().preview <= 0);
    ready();
    until(() => d().dark, 2000);
    check(heard.includes("la luz"), "lantern announcement");
    snap("night");
    const walk = d().cards.find((a) => a.walker);
    until(() => d().shifts === 1, 4800);
    check(
      heard.includes("¡Se mueve!") && walk.y !== current(walk).y,
      "migration",
    );
    snap("shift");
    ready();
    const lamp = d().cards.find((a) => a.lamp);
    tap(lamp.x, lamp.y);
    check(
      !d().dark &&
        d().light > 0 &&
        d().cards.some((a) => a.flash > 0 && !a.lamp),
      "light",
    );
    snap("lamp");
    q.closeAll();
    return { snaps, mode, lit: true };
  }
  if (mode === 6) {
    tap(292, 210);
    tap(430, 950);
    const d = () => debug().trial;
    const ready = () =>
      until(() => d().wait <= 0 && d().transition <= 0 && d().peek <= 0);
    const pick = (a) => {
      ready();
      tap(a.x, a.y);
    };
    let previous = Infinity,
      bonus = 0;
    for (let stage = 0; stage < 3; stage++) {
      until(() => d().stage === stage);
      const v = d();
      check(
        v.cards.length === 6 + 2 * stage &&
          v.thieves.length === 1 + stage &&
          v.peek < previous &&
          v.peek > 0,
        "ramp",
      );
      check(new Set(v.cards.map((a) => a.id)).size === 3 + stage, "unique");
      check(
        Math.abs(v.limit - (25 + stage * 7 - level * 0.58 + bonus)) < 0.01,
        "carry",
      );
      previous = v.peek;
      snap("study" + stage);
      ready();
      snap("play" + stage);
      if (!stage) {
        until(() => d().raids > 0, 4000);
        check(c.lives === 3 && !c.wrong, "theft");
        until(() => c.lives === 2, 4000);
        check(!c.wrong && !c.progress, "hazard");
        ready();
        const thief = d().thieves[0];
        tap(thief.x, thief.y);
        check(d().hits === 1, "stop thief");
        const a = v.cards.find((q) => q.id !== c.cur.id && !q.back);
        pick(a);
        pick(v.cards.find((q) => q.back && q.id !== a.id));
        check(c.lives === 1 && c.wrong === 1 && !c.progress, "miss");
        snap("miss");
      }
      for (let i = 0; i < 3 + stage; i++) {
        const index = stage === 2 ? d().route : i;
        const pair = v.cards.filter((a) => a.i === index);
        const side = stage === 2 ? 1 : i % 2;
        pick(pair[side]);
        if (!i) snap("flipped" + stage);
        pick(pair[1 - side]);
        if (stage === 2) check(d().stamps === i + 1, "landmark");
        check(d().next === i + 1 && d().freeze > 0 && c.wrong === 1, "bank");
      }
      check(d().rank === stage && d().transition > 0, "rank");
      snap("rank" + stage);
      bonus = stage === 0 ? d().coins : d().ordered * 2;
      if (stage === 1) check(bonus === 8, "recipe");
    }
    check(
      heard.includes("bien") &&
        heard.includes("muy bien") &&
        heard.includes("excelente"),
      "spoken ranks",
    );
    check(c.progress === 12 && c.goal === 12 && c.correct === 12, "credit");
    return {
      snaps,
      progress: c.progress,
      goal: c.goal,
      wrong: c.wrong,
      points: d().points,
    };
  }
  if (mode === 5) {
    tap(292, 210);
    tap(332, 854);
    const d = () => debug().keep;
    const ready = () =>
      until(() => d().preview <= 0 && d().shift <= 0 && d().wait <= 0, 1800);
    const open = (i) => {
      ready();
      tap(72 + 144 * i, 952);
    };
    const pair = (wing, seal, extra = () => true) => {
      ready();
      const a = d().tiles.find(
        (t) =>
          t.wing === wing && t.seal === seal && !t.done && !t.face && extra(t),
      );
      check(a, "available seal " + seal);
      if (d().focus !== wing) {
        open(wing);
        ready();
      }
      const hit = (face) => {
        const get = () =>
          d().tiles.find(
            (t) =>
              t.wing === wing &&
              t.seal === seal &&
              !t.done &&
              t.face === face &&
              t.banked === a.banked &&
              t.id === a.id,
          );
        until(() => !get().covered && d().shift <= 0 && d().wait <= 0, 1800);
        const cell = get();
        tap(cell.x, cell.y);
      };
      const before = c.progress;
      hit(false);
      check(d().first !== undefined, "first flip");
      hit(true);
      check(c.progress === before + Number(!a.banked), "credit");
    };
    check(
      d().tiles.length === 64 &&
        new Set(d().tiles.map((t) => t.slot)).size === 64 &&
        c.goal === 32,
      "full board",
    );
    snap("fortress");
    ready();
    tap(633, 210);
    check(
      d().look === 1 &&
        d().tiles.filter((t) => t.flash > 0).length === 16 &&
        c.progress === 0,
      "sector scan",
    );
    open(4);
    check(d().focus === -1, "map");
    snap("overview");
    open(2);
    check(d().focus === -1 && heard.at(-1) === "llave", "locked");
    open(0);
    ready();
    const word = d().tiles.find(
      (t) => t.wing === 0 && !t.face && t.id !== c.cur?.id,
    );
    const miss = d().tiles.find(
      (t) => t.wing === 0 && t.face && t.id !== word.id,
    );
    tap(word.x, word.y);
    ready();
    tap(miss.x, miss.y);
    check(!c.progress && c.lives === 2 && c.wrong === 1, "single penalty");
    ready();
    until(() => d().veil > 0, 1800);
    const hidden = d().tiles.find((t) => t.wing === 0 && t.covered);
    const before = d().flips;
    tap(hidden.x, hidden.y);
    check(before === d().flips && d().veil > 9.9, "fog protects input");
    snap("fog");
    until(() => !d().veil, 1800);
    open(4);
    const key = d().tiles.filter((t) => t.seal === 1);
    tap(key[0].x, key[0].y);
    ready();
    tap(key[1].x, key[1].y);
    check(c.progress === 1 && d().focus === -1, "play full grid");
    open(0);
    check(d().access === 1 && d().look === 2, "key and scan recharge");
    pair(0, 0);
    pair(1, 2);
    check(d().access === 2, "bridge");
    open(2);
    ready();
    until(() => d().veil > 0, 2400);
    pair(2, 3);
    check(!d().veil && d().torch > 15 && d().access === 3, "torch");
    open(3);
    ready();
    until(() => d().stolen === 1, 3900);
    check(
      c.progress === 4 && c.correct === 4 && c.wrong === 1,
      "theft ungraded",
    );
    pair(0, 0, (t) => t.banked);
    check(!d().stolen && c.progress === 4, "no duplicate credit");
    pair(3, 7);
    check(d().thief, "thief stopped");
    pair(0, 4);
    check(
      d().tiles.filter((t) => t.wing === 0 && !t.done && t.flash > 0).length >=
        3,
      "eye",
    );
    const storm = d().storm;
    pair(0, 5);
    check(d().storm > storm, "clock");
    const slots = d().tiles.map((t) => t.slot);
    pair(0, 6);
    until(() => d().shift > 0, 600);
    check(
      d().tiles.some((a, i) => a.slot !== slots[i]),
      "shuffle",
    );
    snap("bomb");
    ready();
    while (c.progress < c.goal && !c.over) {
      const a = d().tiles.find((t) => !t.done);
      pair(a.wing, a.seal);
    }
    check(
      c.progress === 32 &&
        c.correct === 32 &&
        d().tiles.every((a) => a.done) &&
        !d().left.some(Boolean),
      "cleared",
    );
    return {
      snaps,
      goal: c.goal,
      progress: c.progress,
      effects: d().effects,
      wrong: c.wrong,
    };
  }
  if (mode) {
    tap(287, 210);
    check(debug().menu, "mode menu");
    snap("menu");
    tap(350, 355 + 125 * (mode - 1));
    const ai = mode <= 2,
      grammar = mode === 4;
    check(grammar ? debug().sentences : debug().race.mode === mode, "mode");
    const ready = () =>
      until(
        () =>
          debug().lock <= 0 &&
          debug().preview <= 0 &&
          !debug().slide &&
          (!ai || debug().race.turn === 1),
        1200,
      );
    function flip(a) {
      ready();
      if (a.hazard === 1) tap(a.x, a.y);
      tap(a.x, a.y);
      if (a.kind === "sound") {
        ready();
        tap(a.x, a.y);
      }
    }
    ready();
    snap("start" + mode);
    if (mode === 3) {
      const a = debug().cards.find(
        (x) => x.kind === "word" && x.id !== c.cur.id,
      );
      const b = debug().cards.find(
        (x) => x.kind === "picture" && x.id !== a.id,
      );
      flip(a);
      flip(b);
      ready();
      check(
        debug().race.turn === 2 && c.wrong === 1 && c.progress === 0,
        "pass",
      );
      tap(447, 209);
      check(heard.at(-1) === "mío" && debug().race.call, "claim");
      for (const piece of debug().cards.filter((x) => x.id === a.id))
        flip(piece);
      check(
        c.progress === 1 && debug().race.scores[2] === 3,
        "double plus claim",
      );
      snap("steal");
    }
    let botTurns = 0,
      taken = 0;
    if (ai && level === 1) {
      // Force just the blind first draw. The rival has to remember the other half.
      const before = debug().cards;
      const a = before.find((x) => x.kind === "word" && x.id !== c.cur.id);
      const b = before.find((x) => x.kind === "picture" && x.id !== a.id);
      flip(a);
      flip(b);
      const bag = before.filter((x) => x !== a && x !== b);
      const index = bag.findIndex((x) => x.id === a.id);
      const random = Math.random;
      try {
        Math.random = () => (index + 0.5) / bag.length;
        until(() => debug().race.target >= 0);
      } finally {
        Math.random = random;
      }
      until(() => debug().race.capture !== 0);
      check(
        debug().race.capture === 1 && debug().race.scores[2] === 2,
        "rival steals the missed word",
      );
      ready();
      const retry = debug().cards.filter((x) => x.id === a.id);
      check(
        retry.every((x) => !x.done && x.retry && x.stolen) &&
          c.progress === 0 &&
          c.wrong === 1 &&
          c.lives === 2,
        "retry reserved",
      );
      snap("reserved");
      for (const a of retry) flip(a);
      check(c.progress === 1 && c.correct === 1 && c.wrong === 1, "reclaim");
    }
    while (c.progress < c.goal && !c.over) {
      ready();
      const cards = debug().cards,
        start = cards.find((a) => !a.done);
      check(start, "available set");
      const group = cards.filter((a) => a.id === start.id);
      if (grammar) {
        check(group.length === 2, "pair only");
        const left = group
          .find((a) => a.kind === "word")
          .face.replace(" …", "");
        const right = group
          .find((a) => a.kind === "picture")
          .face.replace("… ", "");
        check(left + " " + right === start.es, "sentence");
        check(
          cards.filter((a) => a.face === left + " …").length === 1,
          "unique beginning",
        );
      }
      const prev = c.progress;
      for (const a of group) flip(a);
      check(c.progress === prev + 1, "one human credit");
      if (grammar) check(heard.at(-1) === start.es, "full sentence");
      if (ai && debug().race.turn === 2) {
        const state = [
          c.progress,
          c.correct,
          c.wrong,
          debug().album.size,
        ].join();
        const turns = debug().race.turns;
        until(() => debug().race.target >= 0);
        snap("intent" + mode);
        const before = debug().flips;
        tap(110, 365);
        check(debug().flips === before, "no human action during rival turn");
        until(() => debug().race.capture !== 0, 1200);
        const d = debug(),
          ok = d.race.capture === 1;
        check(
          d.race.known.length <= (mode === 1 ? 3 : cards.length),
          "memory limit",
        );
        check(
          d.race.picked.every((i) => d.cards[i].open === 1),
          "visible turn",
        );
        if (ok) {
          taken++;
          check(
            d.race.picked.every(
              (i) => d.cards[i].id === d.cards[d.race.picked[0]].id,
            ),
            "valid rival set",
          );
          check(
            heard.at(-1) === d.cards[d.race.picked[0]].es,
            "rival pronunciation",
          );
        }
        snap("rival" + mode);
        until(() => debug().race.turns > turns);
        botTurns++;
        check(
          [c.progress, c.correct, c.wrong, debug().album.size].join() === state,
          "no bot credit",
        );
      }
    }
    check(c.progress === c.goal && (!ai || botTurns > 0), "complete");
    return { snaps, mode, goal: c.goal, progress: c.progress, botTurns, taken };
  }
  if (palace) {
    tap(104, 211);
    check(debug().palace && heard.includes("cocina"), "house entry");
    const { cards } = debug();
    for (const id of new Set(cards.map((a) => a.id))) {
      const group = cards.filter((a) => a.id === id);
      check(new Set(group.map((a) => a.room)).size === group.length, "spread");
    }
  }
  snap("intro");
  if (level === 2) {
    check(
      debug().album.best === 3 && debug().album.size > 0,
      "album persisted",
    );
    tap(470, 212);
    tap(365, 855);
    check(debug().album.hard, "Noche unlock");
    tap(352, 940);
  }
  const ready = () =>
    until(
      () =>
        debug().preview <= 0 &&
        debug().lock <= 0 &&
        !debug().slide &&
        !debug().house.walking,
    );
  let testedWalk = false;
  const pick = (id, kind) => {
    ready();
    const card = debug().cards.find((a) => a.id === id && a.kind === kind);
    if (palace && card.room !== debug().house.room) {
      tap(122 + 234 * card.room, 928);
      check(debug().house.walking, "walking");
      until(() => debug().house.room === card.room);
      snap("walk" + card.room);
      ready();
    }
    tap(card.x, card.y);
    if (palace && !testedWalk && card.hazard !== 1 && kind === "word") {
      check(debug().house.walking, "cabinet approach");
      const power = document.getElementById("pal-power");
      check(power && !power.disabled, "ready Super");
      power.click();
      check(power.disabled, "Super spent while walking");
      testedWalk = true;
    }
    until(() => !debug().house.walking);
    if (palace && testedWalk && kind === "word" && card.hazard !== 1)
      check(
        debug().cards.some((x) => x.id === id && x.kind === kind && x.open > 0),
        "accepted walk",
      );
    if (card.hazard === 1) {
      check(
        debug().cards.some(
          (a) => a.id === id && a.kind === kind && !a.hazard && !a.open,
        ),
        "ice thaw",
      );
      tap(card.x, card.y);
      until(() => !debug().house.walking);
    }
    if (kind === "sound") {
      check(debug().listening === id && heard.at(-1) === card.es, "audition");
      snap("listen");
    }
    if (!palace && card.hazard === 2 && kind !== "sound") {
      const neighbors = debug().cards.filter(
        (a) =>
          !a.done &&
          Math.abs(a.x - card.x) + Math.abs(a.y - card.y) < 225 &&
          (a.x !== card.x || a.y !== card.y),
      );
      check(
        neighbors.every((a) => a.flash > 0),
        "fire ring",
      );
    }
    return card;
  };
  ready();
  const triple = level >= 7;
  check(debug().triple === triple, "size");
  // Use a distractor to avoid the engine's first-exposure grace rule.
  const first = debug().cards.find((a) => a.id !== c.cur?.id).id;
  const other = debug().cards.find((a) => a.id !== first).id;
  pick(first, "word");
  if (triple) pick(first, "picture");
  if (triple) {
    const a = pick(other, "sound");
    check(!c.progress && c.lives === 3, "free audition");
    ready();
    tap(a.x, a.y);
    until(() => !debug().house.walking);
  } else pick(other, "picture");
  check(c.wrong === 1 && c.progress === 0 && c.lives === 2, "retry");
  for (let i = 0; i < c.goal; i++) {
    ready();
    const health = c.lives;
    const id = debug().cards.find((a) => !a.done).id;
    pick(id, "word");
    pick(id, "picture");
    if (triple) {
      check(c.progress === i, "two insufficient");
      pick(
        debug().cards.find((a) => !a.done && a.id !== id)?.id ?? id,
        "sound",
      );
      ready();
      if (debug().listening !== id) pick(id, "sound");
      ready();
      check(c.progress === i && c.lives === health, "probe");
      const a = debug().cards.find((a) => a.id === id && a.kind === "sound");
      tap(a.x, a.y);
      until(() => !debug().house.walking);
    }
    check(
      c.progress === i + 1 && c.lives >= health && c.wrong === 1,
      "one credit",
    );
    if (!palace) {
      check(debug().run === i + 1, "run increments");
      if (i % 2 === 1) check(debug().ice >= 5, "streak freeze");
    }
    if (!i) {
      snap("banked");
      tap(470, 211);
      check(debug().album.open && debug().album.size > 0, "earned word");
      const n = heard.length;
      tap(112, 409);
      check(
        heard.length === n + 1 &&
          heard.at(-1) === debug().cards.find((a) => a.id === id).es,
        "review playback",
      );
      snap("album");
      const book = debug().album;
      if (book.coins >= 12 && !book.jade) {
        tap(590, 760);
        check(
          debug().album.coins === book.coins - 12 && debug().album.theme === 2,
          "buy Jade",
        );
        tap(590, 760);
        check(debug().album.coins === book.coins - 12, "no double charge");
      }
      if (book.size >= 6) {
        tap(349, 765);
        check(debug().album.theme === 1, "collection unlock");
      }
      tap(352, 940);
      check(!debug().album.open && c.progress === 1, "resume");
      snap("resumed");
      check(
        debug()
          .cards.filter((a) => a.id === id)
          .every((a) => a.done),
        "shelf",
      );
    }
  }
  return {
    snaps,
    goal: c.goal,
    progress: c.progress,
    triples: triple,
    loot: debug().loot,
    scouts: debug().scouts,
    counts: heard.filter((x) => ["uno", "dos", "tres"].includes(x)),
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch(),
      faults = [];
    try {
      const p = await b.newPage({
        viewport: process.env.WIDE
          ? { width: 844, height: 390 }
          : { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      p.on("pageerror", (e) => faults.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => cancelAnimationFrame(__quest.engine.raf));

      for (const mode of process.env.ROOM
        ? [9]
        : process.env.LIGHT
          ? [7, 8]
          : process.env.TRIAL
            ? [6]
            : process.env.KEEP
              ? [5]
              : process.env.RACE
                ? [1, 2, 3, 4]
                : [0])
        for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
          const { snaps, ...r } = await p.evaluate(mission, {
            level,
            palace: !!process.env.HOUSE,
            mode,
          });
          if (process.env.SHOTS)
            for (const [key, data] of Object.entries(snaps)) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              fs.writeFileSync(
                process.env.SHOTS +
                  "/" +
                  lib.name() +
                  "-" +
                  level +
                  "-" +
                  key +
                  ".jpg",
                Buffer.from(data, "base64"),
              );
            }
          console.log(lib.name(), level, JSON.stringify(r));
        }
      assert.deepEqual(faults, []);
    } finally {
      await b.close();
    }
  }
})();
