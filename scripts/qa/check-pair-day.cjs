// Fixed calendar, fresh isolated browser storage and real scene controls.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
async function run() {
  const q = window.__quest;
  q.closeAll();
  cancelAnimationFrame(q.engine.raf);
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  const now = Date.now;
  let day = 20800,
    share = "";
  Date.now = () => day * 86400000 + 48100000;
  // Do not change the host clipboard.
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text) => {
        share = text;
      },
    },
  });
  const boards = [];
  try {
    const play = (level) => {
      q.closeAll();
      q.play("parejas", undefined, undefined, level);
      const c = q.session(),
        s = c.scene,
        dbg = () => s.dbg();
      const check = (ok, why) => {
        if (!ok)
          throw Error(
            why +
              " • day " +
              day +
              " level " +
              level +
              " " +
              JSON.stringify(dbg().daily || dbg().lobby),
          );
      };
      const tap = (x, y) => {
        const p = { x, y };
        Object.assign(c.ptr, p, { down: true });
        s.down(p);
        c.ptr.down = false;
        s.up(p);
      };
      tap(283, 210);
      tap(220, 955);
      check(dbg().lobby, "daily menu");
      const record = dbg().lobby;
      if (record.result) {
        share = "";
        const canvas = q.engine.canvas;
        const box = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent("click", {
          clientX: box.x + 345 * box.width / 720,
          clientY: box.y + 727 * box.height / 1000,
        }));
        const dialog = document.querySelector("dialog[data-pair-score]");
        const buttons = Array.from(dialog?.querySelectorAll("button") || []);
        buttons.find((button) => button.textContent === "Copy")?.click();
        check(share === record.result && share.includes("racha"), "copy");
        buttons.find((button) => button.textContent === "Close")?.click();
      }
      tap(320, 604);
      const board = () => dbg().daily;
      const cells = board().cards;
      check(
        c.goal === 10 &&
          cells.length === 20 &&
          new Set(cells.map((a) => a.part)).size === 20,
        "unique halves",
      );
      const seed = cells.map((a) => a.part).join("|");
      boards.push(seed);
      const ready = () => {
        for (let i = 0; i < 800; i++) {
          const a = board();
          if (a.preview <= 0 && a.wait <= 0 && a.anim <= 0) return;
          c.tick(1 / 60);
          s.update(1 / 60);
          c.fx.update(1 / 60);
        }
        check(false, "daily clock stopped");
      };
      ready();
      if (level === 1) {
        const a = cells.find((t) => t.id !== c.cur.id),
          b = cells.find((t) => t.id !== a.id);
        tap(a.x, a.y);
        ready();
        tap(b.x, b.y);
        ready();
        check(!c.progress && c.wrong === 1 && c.lives === 2, "one life");
        tap(607, 210);
        check(board().scans === 1, "scan");
      }
      let shifts = 0;
      for (let i = 0; i < 10; i++) {
        ready();
        const prev = board(),
          id = prev.cards.find((x) => !x.done).id;
        for (const a of prev.cards.filter((x) => x.id === id)) {
          tap(a.x, a.y);
          if (c.progress < c.goal) ready();
        }
        check(c.progress === i + 1, "pair credit");
        const after = board();
        if (after.cards.some((x, j) => x.slot !== prev.cards[j].slot)) {
          check(
            after.cards.filter((x, j) => x.slot !== prev.cards[j].slot)
              .length === 4,
            "row shift",
          );
          shifts++;
        }
      }
      check(shifts === 3 && c.correct === 10, "full clear");
      return {
        day,
        level,
        streak: record.streak,
        score: board().score,
        shifts,
        progress: c.progress,
      };
    };
    const rows = [];
    for (let l = 1; l <= 10; l++) rows.push(play(l));
    day++;
    rows.push(play(3));
    rows.push(play(3));
    day += 2;
    rows.push(play(3));
    rows.push(play(3));
    return { rows, boards, share };
  } finally {
    Date.now = now;
  }
}
(async () => {
  let first;
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      const { rows, boards, share } = await p.evaluate(run);
      assert.equal(new Set(boards.slice(0, 10)).size, 1);
      assert.equal(new Set(boards).size, 3);
      if (first) assert.deepEqual(boards, first);
      else first = boards;
      assert.deepEqual(
        rows.map((r) => r.streak),
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 1],
      );
      assert.equal(errors.length, 0);
      console.log(lib.name(), JSON.stringify({ rows, share }));
    } finally {
      await b.close();
    }
  }
})();
