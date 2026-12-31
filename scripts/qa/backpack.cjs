// Test the real opening buttons, then score games via their controller contract.
// Run backpack-paths.cjs for the corresponding complete course runs.
const { chromium } = require("playwright");
const { play, roster } = require("./game-contract.cjs");
function install() {
  const q = __quest,
    wait = window.setTimeout.bind(window),
    media = HTMLMediaElement.prototype.play;
  window.setTimeout = (f, t, ...a) => wait(f, window.study && t < 2000 ? Math.min(t, 3) : t, ...a);
  // A deliberate simulated choice must follow the corresponding audio.
  const request = () => {
    const m=document.querySelector("[data-meet]")?.dataset;
    return m && [m.meet,m.step,m.now].join("/");
  };
  let delivered;
  HTMLMediaElement.prototype.play = function () {
    if (!window.study || !this.src.includes("voice-clips")) return media.call(this);
    const key=request();
    let over = false; // a word that was heard to its end: the game counts an answer only then (voice.ts, lineHeard)
    Object.defineProperty(this, "ended", { configurable: true, get: () => over });
    wait(() => {
      this.dispatchEvent(new Event("playing"));
      over = true;
      this.dispatchEvent(new Event("ended"));
      delivered=key;
    }, 1);
    return Promise.resolve();
  };
  q.closeAll();
  q.play("carriles");
  cancelAnimationFrame(q.engine.raf);
  window.sessionPrototype = Object.getPrototypeOf(q.session());
  window.setup = ({ id, level, k, profile }) => {
    q.closeAll();
    q.fresh(0);
    Object.assign(q.save(), { muted: true, basics: profile==="new" ? 0 : 1, gender: "boy" });
    if (profile !== "new") {
      const seeds = [
        ...q.words.filter((w) => w.emoji).slice(0, 70),
        ...q.words.filter((w) => ["yo", "tengo", "pan", "agua", "es", "amor", "dios"].includes(w.es.toLowerCase())),
      ];
      for (const w of seeds) {
        q.study(w.id);
        const struggle = profile === "struggling",
          old = profile === "month";
        Object.assign(q.card(w.id), {
          box: struggle ? 1 : 5,
          streak: struggle ? 0 : 9,
          right: struggle ? 1 : 14,
          wrong: struggle ? 5 : 0,
          last: Date.now() - (old ? 30 : 1) * 86400000,
          due: Date.now() + (old || struggle ? -1 : 1) * 86400000,
          s: 2,
          ear: true,
        });
      }
    }
    q.setRoute(k ?? (level === 10 ? 39 : 0));
    if (k != null) {
      window.__pathSeed = 1;
      q.path(k, false);
    } else if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, undefined, false);
    else q.launch(id, undefined, undefined, level);
  };
  window.openPack = async (spec) => {
    const before = q.session(),
      road = window.__path;
    delivered=undefined;
    window.study = true;
    window.packed = new Set();
    window.cards = new Set();
    if (spec.replay) document.querySelector('[aria-label="Otra vez"]').click();
    else window.setup(spec);
    const start = Date.now();
    let previousPress="", lastTouch=0;
    try {
      while (spec.k == null ? !q.session() || q.session() === before : !window.__path || window.__path === road) {
        await new Promise((r) => wait(r, 5));
        const m = document.querySelector("[data-meet]");
        if (Date.now() - start > (window.packLimit || 90000)) throw Error("Stuck " + m?.dataset.meet + " " + (m?.dataset.now||previousPress) + " "+[...cards].join(","));
        if (!m) continue;
        if (m.dataset.meet === "basics") {
          const step = m.querySelector("[data-now]");
          const action = step?.dataset.now;
          if (!action) throw Error("Empty control lesson");
          cards.add(action);
          const key = step.querySelector('[aria-label="' + action + '"]');
          if (previousPress!==action || Date.now()-lastTouch>550) {
            previousPress=action;
            lastTouch=Date.now();
            for (const kind of ["pointerdown", "pointerup"])
              key.dispatchEvent(new PointerEvent(kind, { bubbles: true, pointerType: "touch" }));
          }
          // The course clock also owns the introductory walk and jump.
          if (window.tick) window.tick();
          continue;
        }
        const es = m.dataset.now;
        if (m.dataset.meet === "see") {
          cards.add(es);
          m.querySelector("[data-word]")?.click();
        }
        if (["recap", "find"].includes(m.dataset.meet)) {
          if(request()!==delivered && !m.querySelector("[data-written]")) continue;
          const opts = Array.from(m.querySelectorAll("[data-match],[data-find]"));
          if (opts.length < 2) throw Error("No foil");
          let pick = opts.find((b) => (b.dataset.match ?? b.dataset.find) === es);
          if (spec.slip && !window.slipped && m.dataset.meet === "recap" && !q.pack().fresh.some((w) => w.es === es)) {
            window.slipped = es;
            pick = opts.find((b) => b.dataset.match !== es);
          }
          if (!pick) throw Error("No target " + es);
          packed.add(es);
          pick.click();
        }
        m.querySelector("[data-skip]")?.click();
      }
    } finally {
      window.study = false;
    }
  };
}
function evidence() {
  const p = __quest.pack(),
    list = p.words.map((w) => w.es);
  return {
    room: p.room,
    new: p.fresh.length,
    old: list.length - p.fresh.length,
    mini: [...packed],
    asked: [...p.asked],
    outside: p.outside,
    unused: list.filter((es) => !p.asked.has(es)),
    missing: list.filter((es) => !packed.has(es)),
    untaught: p.fresh.filter((w) => !cards.has(w.es)).map((w) => w.es),
    phrases: p.sentences.map((s) => s.line.es),
  };
}
async function main() {
  const b = await chromium.launch();
  try {
    const ids = process.env.IDS?.split(",") ?? roster;
    for (const profile of (process.env.PROFILES ?? "new,good,struggling,month").split(",")) {
      const errors = [];
      const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, serviceWorkers: "block" });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(process.env.QUEST_URL);
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(install);
      for (const id of ids) {
        for (const level of [1, 5, 10]) {
          const spec = { profile, id, level, test: "A" };
          try {
            const { pass, win } = await p.evaluate(play, spec);
            const data = await p.evaluate(evidence);
            const success =
              pass &&
              !errors.length &&
              !data.outside.length &&
              !data.unused.length &&
              !data.missing.length &&
              !data.untaught.length &&
              data.new + data.old === data.mini.length &&
              data.mini.length === data.asked.length &&
              (profile !== "month" || data.new === 0) &&
              (id !== "frases" || data.phrases.length > 0);
            console.log(JSON.stringify({ ...spec, pass: success, win, ...data, errors: errors.splice(0) }));
            if (!success) process.exitCode = 1;
          } catch (e) {
            console.log(
              JSON.stringify({ ...spec, pass: false, error: e.message.slice(0, 260), errors: errors.splice(0) }),
            );
            process.exitCode = 1;
          }
        }
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
}
module.exports = { install, evidence };
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
