// Fast deterministic flight mechanics check. The renderer and learning session
// are test doubles here. The separate browser tests use the real ones.
import assert from "node:assert/strict";
import { routes, maxFrame } from "../../pacifico/routes.ts";
import { flagship, landmark } from "../../pacifico/arsenal.ts";
import { interceptor } from "../../pacifico/models.ts";
globalThis.Path2D = class {};
const { Mission } = await import("../../pacifico/mission.ts");
const nop = () => {};
globalThis.document = {
  getElementById: () => null,
  body: { dataset: {} },
  createElement: () => ({
    getContext: () =>
      new Proxy({}, { get: (_, k) => (k === "createLinearGradient" ? () => ({ addColorStop: nop }) : nop) }),
  }),
};
function fly(level, w, h, hz) {
  const route = routes[level - 1];
  const m = new Mission(
    { level, frame: maxFrame(level), w, h, u: Math.min(w, h), reset: nop, step: nop },
    { getContext: nop, dataset: {} },
  );
  let won = false,
    until = 0,
    deals = 0,
    attempts = 0,
    roll = 0,
    hearts = 3;
  const c = {
    level,
    t: 0,
    speed: Math.min(1.8, 1 + 0.06 * (level - 1)),
    calm: 1,
    goal: 8,
    progress: 0,
    get cruising() {
      return this.t < until;
    },
    pool: () => Array(8),
    held: () => false,
    sfx: nop,
    arcadePoints: nop,
    hurt() {
      hearts--;
    },
    round(n) {
      assert(!this.cruising && deals === attempts);
      assert.equal(n, level > 1 && deals >= 2 ? 4 : 3);
      const options = Array.from({ length: n }, (_, i) => ({ id: i }));
      return { options, target: options[(level + deals++) % n] };
    },
    answer(ok, x, y, target, soft, n) {
      assert(ok && !soft && Number.isFinite(x + y));
      assert.equal(n, m.round.options.length);
      this.progress++;
      if (++attempts % 3 === 0) until = this.t + 10;
    },
    finish(win) {
      assert(win);
      won = true;
      this.over = true;
    },
  };
  m.session = c;
  m.open(c);
  const reached = new Set(),
    patterns = new Set();
  let nextInput = 0;
  for (let i = 1; i <= hz * 400 && !won; i++) {
    c.t = i / hz;
    if (c.t >= nextInput) {
      nextInput = c.t + 0.145;
      let x = 0.5 + 0.28 * Math.sin(m.age * 2),
        y = 0.77;
      if (m.phase === "supply") {
        if (m.selected >= 0 || m.age < 1.15) {
          m.update(1 / hz);
          continue;
        }
        const k = m.round.target.id;
        x = m.px(k);
        y = m.py(k);
        for (let j = 0; j < m.count; j++) {
          assert(m.px(j) * w > m.bubble * 0.54 && (1 - m.px(j)) * w > m.bubble * 0.54);
          if (j) assert((m.px(j) - m.px(j - 1)) * w > m.bubble * 1.07);
        }
      }
      if (m.phase === "chase" && m.leg === 1) x = m.hoopX;
      if (m.phase === "chase" && m.leg === 3) x = m.gap;
      if (m.phase === "upgrade") x = m.sector % 2 ? 0.76 : 0.24;
      if (m.phase === "operation") {
        x = m.objectiveX;
        reached.add(m.task);
      }
      if (m.phase === "boss") {
        assert.equal(m.stageHits, 6);
        assert.equal(attempts, 8);
        assert(m.bossX - m.port >= m.flightEdge - 1e-6 && m.bossX + m.port <= 1 - m.flightEdge + 1e-6);
        assert.equal(reached.size, route.tasks.length);
        assert(m.successes >= m.required);
        assert.equal(m.upgrades, route.tasks.length);
        patterns.add(m.pattern);
        x = m.bossX + (m.left ? -1 : m.right ? 1 : 0) * m.port;
      }
      if (m.phase === "deck") x = m.deckX;
      m.down({ x: x * 720, y: y * 1000 });
      m.up();
      if (c.t >= roll && !m.round) {
        m.roll();
        roll = c.t + 3.6;
      }
    }
    m.update(1 / hz);
    assert(Number.isFinite(m.x + m.y));
  }
  assert(
    won && attempts === 8 && deals === 8 && m.phase === "landed" && m.core === 0,
    level + " stopped at " + m.phase,
  );
  assert(c.t >= 210 && c.t <= 370, "check duration " + c.t);
  assert.deepEqual(patterns, new Set(route.attacks));
  if (level > 3) assert(hearts > 0, "route " + level + " took " + (3 - hearts) + " hits on " + w + "x" + h);
  return Math.round(c.t);
}
assert.equal(routes.length, 15);
for (const key of ["boss", "terrain", "tasks", "attacks"])
  assert.equal(new Set(routes.map((r) => String(r[key]))).size, 15);
for (const [i, route] of routes.entries()) {
  const n = i + 1;
  for (const mesh of [interceptor(maxFrame(n)), flagship(route), landmark(route)]) {
    mesh.geometry.computeBoundingSphere();
    assert(mesh.geometry.boundingSphere.radius > 0);
    mesh.geometry.dispose();
  }
  const times = [
    [375, 647, 30],
    [667, 320, 24],
    [1024, 1366, 30],
    [1440, 820, 60],
  ].map((v) => fly(n, ...v));
  console.log("ok flight", n, route.boss, times.join("/"));
}
