// CONTRACT fixed: [] swappable: [three mining bearings]
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { oval, line, ring, retain, type G } from "./field";
export const meteoros: GameDef = {
  id: "meteoros",
  mechanic: "drift-shooter",
  name: { es: "Lluvia de Meteoros", en: "Meteor Drift" },
  icon: "☄️",
  theme: "night",
  goal: 8,
  howto: {
    es: "Rompe las rocas. Apunta al mineral nombrado para recuperar un salto.",
    en: "Break the rocks. Face named minerals to restore an emergency jump.",
  },
  make: (c) => guided(c, "meteoros", () => orbit(c, true)),
};
const W = 720,
  H = 644,
  top = 208,
  pi = Math.PI;
type Body = Pt & { vx: number; vy: number };
type Rock = Body & { family?: Round; beamed?: boolean; size: number; phase: number };
type Bolt = Body & { life: number; hostile: boolean; wrapped: boolean };
const wrap = (x: number, w: number) => x - w * Math.floor(x / w);
const gap = (x: number, w: number) => wrap(x + w / 2, w) - w / 2;
const near = (a: Pt, b: Pt) => Math.hypot(gap(b.x - a.x, W), gap(b.y - a.y, H));
const radius = (r: Rock) => [19, 35, 57][r.size];
function move(a: Body, dt: number) {
  a.x = wrap(a.x + a.vx * dt, W);
  a.y = wrap(a.y + a.vy * dt, H);
}
function text(g: G, t: string, x: number, y: number, size = 26, col = "#fff7ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function orbit(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const ship: Body = { x: 360, y: 322, vx: 0, vy: 0 },
    rocks: Rock[] = [],
    shots: Bolt[] = [];
  let wave = 0,
    t = 0,
    angle = -pi / 2,
    desired = angle,
    push = 0,
    button = -1,
    shooting = true,
    cool = 0,
    immune = 0,
    dead = 0,
    clear = 0,
    warp = 3,
    hits = 0,
    splits = 0,
    cross = 0,
    raids = 0,
    saucer = 0,
    hostile = 0;
  let call: Round | undefined,
    delay = 1.65,
    warm = 0,
    lock = 0,
    selected = -1;
  const remove = controls(c, "meteoros", ["▲", "✧"]);
  const crystals: Pt[] = [];
  function place() {
    const edge = ship.y < 322 ? 526 : 87;
    crystals.length = 0;
    for (let i = 0; i < 3; i++) crystals.push({ x: 78 + i * 282, y: edge + (i === 1 ? ((level % 3) - 1) * 26 : 0) });
    selected = -1;
    lock = 0;
  }
  type Salvage = Body & { word: Round["target"]; ttl: number };
  let active: Round | undefined,
    wreck: Salvage | undefined,
    tow: Salvage | undefined,
    loose = false,
    jam = 0,
    shock = 0,
    sx = 0,
    sy = 0,
    families = 0,
    saves = 0;
  const repel = (p: Pt) => {
    shock = 0.83;
    sx = p.x;
    sy = p.y;
    for (const r of rocks)
      if (near(r, p) < 260) {
        const a = Math.atan2(gap(r.y - p.y, H), gap(r.x - p.x, W));
        r.vx = 112 * Math.cos(a);
        r.vy = 112 * Math.sin(a);
      }
  };
  function drift(a: Salvage | undefined, dt: number) {
    if (!a) return;
    move(a, dt);
    a.ttl -= dt;
    if (near(ship, a) < 44) {
      if (a.word === active?.target) {
        warp++;
        immune = 3;
        saves++;
        c.sfx("good");
      } else c.sfx("bad");
      return;
    }
    if (a.ttl > 0) return a;
  }
  function bearing(p: Pt) {
    return Math.atan2(p.y - ship.y, p.x - ship.x);
  }
  function salvage(dt: number) {
    if (!radio || c.progress >= Math.ceil((wave * c.goal) / 3)) return;
    if (!call) {
      delay -= dt;
      if (delay > 0) return;
      place();
      active = call = c.round(3);
      retain(shots, (s) => s.hostile);
      warm = 3.2;
      const r = rocks.find((v) => !v.family && v.size === 2) ?? rocks.find((v) => !v.family);
      if (r) r.family = call;
      lock = 0;
      selected = -1;
    }
    if (Math.abs(ship.y - crystals[0].y) < 190) place();
    warm -= dt;
    const i = crystals.findIndex((p, k) => {
      const delta = Math.abs(gap(bearing(p) - angle, 2 * pi));
      return (
        delta < 0.16 && crystals.every((other, j) => j === k || Math.abs(gap(bearing(other) - angle, 2 * pi)) > delta)
      );
    });
    if (selected !== i) {
      lock = 0;
      selected = i;
    }
    if (i < 0 || warm > 0 || !shooting) return;
    lock += dt;
    if (lock < 0.68) return;
    const w = call.target,
      ok = call.options[i] === w;
    c.answer(ok, ship.x, ship.y + top);
    call = active = undefined;
    delay = 1.35;
    if (ok) {
      warp += 2;
      immune = 5;
      jam = 5;
      if (wave >= 2) repel(crystals[i]);
    } else {
      dead = 1.2;
      c.fx.burst(ship.x, top + ship.y, "#ff8036", 32);
    }
  }
  function restart() {
    let best = -1;
    for (let i = 1; i <= 5; i++)
      for (let j = 1; j <= 5; j++) {
        const p = { x: i * 120, y: j * 107 };
        let closest = 400 - Math.hypot(p.x - 360, p.y - 322);
        for (const r of rocks) closest = Math.min(closest, near(r, p) - radius(r));
        if (closest > best) {
          best = closest;
          ship.x = p.x;
          ship.y = p.y;
        }
      }
    ship.vx = ship.vy = 0;
    immune = 3.25;
    push = 0;
  }
  function spawn() {
    wave++;
    rocks.length = shots.length = 0;
    tow = wreck = active = undefined;
    saucer = 0;
    hostile = 5;
    warp = 3;
    const count = 3 + wave + Number(level >= 6);
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * pi) / count + wave * 0.32 + level * 0.28,
        b = a + pi + 0.35 * Math.sin(i * 7 + wave);
      rocks.push({
        x: 360 + Math.cos(a) * 294,
        y: 322 + Math.sin(a) * 261,
        vx: Math.cos(b) * (44 + i * 6),
        vy: Math.sin(b) * (44 + i * 6),
        size: 2,
        phase: i,
      });
    }
    restart();
  }
  spawn();
  function jump() {
    if (warp && !dead && !clear) {
      warp--;
      const beacon = rocks.find((r) => r.family && r.family === active);
      restart();
      if (beacon) {
        ship.x = wrap(beacon.x + 96, W);
        ship.y = beacon.y;
        immune = 3.2;
      } else if (call) {
        place();
      }
      c.sfx("flip");
    }
  }
  function hurt() {
    if (immune || dead || clear) return;
    dead = 1.2;
    if (active) {
      wreck = { ...ship, vx: ship.vx * 0.2 + 12, vy: ship.vy * 0.2, ttl: 12, word: active.target };
    }
    c.fx.burst(ship.x, top + ship.y, "#ffb879", 19);
    c.hurt(ship.x, top + ship.y);
  }
  function crack(i: number, s: Bolt) {
    const r = rocks[i];
    rocks.splice(i, 1);
    hits++;
    c.sfx("pop");
    c.fx.burst(r.x, top + r.y, "#eecc98", 9);
    if (r.family) {
      if (active === r.family) jam = 5;
      if (!r.size && !rocks.some((o) => o.family === r.family) && !r.beamed) {
        families++;
        warp++;
        c.sfx("good");
      }
      if (s.wrapped) {
        immune = Math.max(immune, 2);
        c.extraCoins += 2;
      }
    }
    if (!r.size) return;
    splits++;
    if (s.wrapped) cross++;
    const a = Math.atan2(s.vy, s.vx) + pi / 2;
    for (const side of [-1, 1]) {
      const dx = side * Math.cos(a),
        dy = side * Math.sin(a);
      rocks.push({
        x: wrap(r.x + dx * 29, W),
        y: wrap(r.y + dy * 29, H),
        vx: r.vx * 0.68 + dx * 93,
        vy: r.vy * 0.68 + dy * 93,
        phase: t + side,
        family: r.family,
        beamed: r.beamed,
        size: r.size - 1,
      });
    }
  }
  function fire() {
    if (cool || dead || clear || c.over) return;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    shots.push({
      x: ship.x + dx * 17,
      y: ship.y + dy * 17,
      vx: dx * 531 + ship.vx,
      vy: dy * 531 + ship.vy,
      life: 1.06,
      hostile: false,
      wrapped: false,
    });
    cool = 0.238;
    c.sfx("tick");
  }
  function tick(dt: number) {
    t += dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (wave === 3) c.finish(c.progress >= c.goal);
        else spawn();
      }
      return;
    }
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) restart();
      return;
    }
    cool = Math.max(0, cool - dt);
    immune = Math.max(0, immune - dt);
    const key = +(button === 2 || c.held("right")) - +(button === 0 || c.held("left"));
    if (key && gap(desired - angle, 2 * pi) * key < dt * 4.7) desired = angle + key * dt * 4.7;
    angle += clamp(gap(desired - angle, 2 * pi), -dt * 6, dt * 6);
    if (c.held("up") || button === 1) push = 0.12;
    if (push > 0) {
      push -= dt;
      ship.vx += Math.cos(angle) * dt * 273;
      ship.vy += Math.sin(angle) * dt * 273;
      const limit = Math.max(1, Math.hypot(ship.vx, ship.vy) / 296);
      ship.vx /= limit;
      ship.vy /= limit;
    }
    move(ship, dt);
    shock -= dt;
    jam -= dt;
    wreck = drift(wreck, dt);
    if (loose) tow = drift(tow, dt);
    else if (tow) {
      tow.x = 720 - saucer * 160 - 102;
      tow.y = 118;
    }
    for (const r of rocks)
      if (r.family && (r.x + r.vx * dt < 0 || r.x + r.vx * dt >= W || r.y + r.vy * dt < 0 || r.y + r.vy * dt >= H))
        r.beamed = true;
    salvage(dt);
    if (dead) return;
    if (shooting && !call) fire();
    for (const r of rocks) {
      move(r, dt);
      if (near(ship, r) < radius(r) + 12) hurt();
    }
    if (dead) return;
    hostile -= dt;
    if (hostile <= 0) {
      hostile = 6.8;
      saucer = 4.4;
      raids++;
      if (active) {
        if (raids % 2 === 1) {
          loose = false;
          tow = { x: -80, y: 118, vx: 32, vy: 14, ttl: 9, word: active.options[(wave + raids) % 2] };
        }
      }
    }
    if (saucer > 0) {
      saucer -= dt;
      if (saucer <= 0 && !loose) tow = undefined;
      if (saucer <= 3.45 && saucer + dt > 3.45) {
        const x = 720 - saucer * 160,
          y = 96,
          theta = raids % 2 ? Math.random() * pi : Math.atan2(ship.y - y, ship.x - x) + (jam > 0 ? 1.2 : 0);
        shots.push({
          x,
          y,
          vx: 183 * Math.cos(theta),
          vy: 183 * Math.sin(theta),
          life: 3.1,
          hostile: true,
          wrapped: false,
        });
      }
    }
    for (const s of shots) {
      s.life -= dt;
      const ox = s.x,
        oy = s.y;
      move(s, dt);
      if (Math.abs(ox - s.x) > 300 || Math.abs(oy - s.y) > 300) s.wrapped = true;
      if (s.hostile) {
        if (near(ship, s) < 24) {
          hurt();
          s.life = 0;
        }
        continue;
      }
      if (tow && !loose && saucer > 0 && s.x > tow.x + 12 && s.x < tow.x + 83 && Math.abs(s.y - 108) < 18) {
        loose = true;
        s.life = 0;
        c.sfx("flip");
        continue;
      }
      if (saucer > 0 && near(s, { x: 720 - saucer * 160, y: 96 }) < 36) {
        saucer = 0;
        if (!loose) tow = undefined;
        s.life = 0;
        immune = 3;
        c.extraCoins += 2;
        continue;
      }
      for (let i = rocks.length - 1; i >= 0; i--)
        if (near(s, rocks[i]) <= radius(rocks[i]) + 5) {
          crack(i, s);
          s.life = 0;
          break;
        }
    }
    retain(shots, (s) => s.life > 0);
    if (!rocks.length && (!radio || c.progress >= Math.ceil((wave * c.goal) / 3))) {
      clear = 1.5;
      c.sfx("good");
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 112);
    for (let i = 0; i < n && !c.over; i++) tick((c.speed * dt) / n);
  }
  function point(p: Pt) {
    desired = Math.atan2(p.y - top - ship.y, p.x - ship.x);
  }
  function solve() {
    if (dead || clear || c.over) return;
    let best = Infinity,
      turn = angle,
      threat = false;
    for (const r of rocks) {
      const dx = gap(r.x - ship.x, W),
        dy = gap(r.y - ship.y, H),
        dist = Math.hypot(dx, dy),
        lead = dist / 531;
      const a = Math.atan2(dy + (r.vy - ship.vy) * lead, dx + (r.vx - ship.vx) * lead);
      const cost = dist - radius(r) + Math.abs(gap(a - angle, 2 * pi)) * 28;
      if (cost < best) {
        best = cost;
        turn = a;
      }
      if (dist - radius(r) < 58) threat = true;
    }
    if (immune < 0.32 && (threat || shots.some((s) => s.hostile && near(s, ship) < 75)) && warp) {
      jump();
      return;
    }
    desired = call && warm < 1.4 ? bearing(crystals[call.options.indexOf(call.target)]) : turn;
    shooting = true;
  }
  function down(p: Pt) {
    point(p);
    shooting = true;
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    immune = Math.max(immune, 0.25);
    desired = bearing(crystals[i]);
    shooting = true;
  });
  function draw(g: G) {
    g.fillStyle = "#0c1831";
    g.fillRect(0, 0, 720, 1000);
    text(g, "◆ " + wave + " / 3", 101, 175);
    text(g, "● " + rocks.length, 358, 175);
    text(g, "✦ " + hits, 610, 175);

    g.save();
    g.translate(0, top);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    for (let i = 0; i < 76; i++) oval(g, (i * 149) % 719, (i * 321 + t * 4) % 644, 2, 2, "#a3ceff88");
    for (const r of rocks) {
      const rad = radius(r);
      for (let k = -1; k <= 1; k++)
        for (let j = -1; j <= 1; j++) {
          const x = r.x + k * W,
            y = r.y + j * H;
          if (x < -rad || x > W + rad || y < -rad || y > H + rad) continue;
          g.save();
          g.translate(x, y);
          g.rotate(t * 0.5 + r.phase);
          g.beginPath();
          for (let l = 0; l < 11; l++) {
            const a = (l * 2 * pi) / 11,
              len = rad * (0.95 + 0.13 * Math.sin(l * 53 + r.phase));
            g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
          }
          g.closePath();
          g.fillStyle = ["#af664a", "#965246", "#79505b"][r.size];
          g.fill();
          g.strokeStyle = "#ffbc82";
          g.lineWidth = 3;
          g.stroke();
          oval(g, -rad * 0.33, rad * 0.25, rad * 0.31, rad * 0.25, "#44293d88");
          oval(g, rad * 0.29, -rad * 0.27, rad * 0.21, rad * 0.18, "#44293d88");
          g.restore();
          if (r.family) ring(g, x, y, rad * 0.72, "#80ffcf");
        }
    }
    if (saucer > 0) {
      oval(g, 720 - saucer * 160, 89, 17, 17, "#ffcd77");
      oval(g, 720 - saucer * 160, 99, raids % 2 ? 37 : 24, 10, "#dc62ac");
    }
    for (const s of shots) oval(g, s.x, s.y, s.hostile ? 10 : 5, s.hostile ? 10 : 5, s.hostile ? "#ff6691" : "#99fef6");
    if (tow && !loose) line(g, tow.x, tow.y, tow.x + 102, 96, "#90fff7", 4);
    if (shock > 0) ring(g, sx, sy, (0.84 - shock) * 316, "#7dfde7");
    for (const a of [wreck, tow])
      if (a) {
        ring(g, a.x, a.y, 37, a === wreck ? "#fc9e66" : "#9ff0fa");
        ring(g, a.x, a.y, 19, "#ffd971");
      }
    if (!dead) {
      const travel = Math.hypot(ship.vx, ship.vy);
      if (travel > 22) line(g, ship.x, ship.y, ship.x + ship.vx * 0.35, ship.y + ship.vy * 0.35, "#64f0ef82", 3);
      for (const s of shots) if (!s.hostile && s.wrapped) ring(g, s.x, s.y, 10, "#ffe086");
    }
    if (call)
      call.options.forEach((w, i) => {
        const p = crystals[i];
        ring(g, p.x, p.y, 54, "#ffce61", 1 - Math.max(0, warm) / 3.2);
        if (i === selected) {
          line(g, ship.x, ship.y, p.x, p.y, "#7affe677", 6);
          ring(g, p.x, p.y, 52, "#ffdf67", lock / 0.68);
        }
        c.item(g, w, call!.mode, p.x, p.y, 84, { hl: +(c.hintOn && w === call!.target) });
      });
    if (!dead) {
      g.save();
      g.translate(ship.x, ship.y);
      g.rotate(angle);
      if (immune) ring(g, 0, 0, 37, "#5dffd6", Math.min(1, immune / 5));
      if (push > 0) line(g, -17, 0, -42, 0, "#ff985f", 11);
      for (const side of [-1, 1]) line(g, 23, 0, -19, side * 17, "#9cf7ff", 8);
      line(g, -15, 0, 14, 0, "#48b4ff", 12);
      g.restore();
    }
    if (clear || dead) text(g, clear ? "✓" : "✹", 360, 320, 74);
    g.restore();
    text(g, "✧ " + warp, 360, 878, 28);
  }
  onSurge(c, () => {
    warp++;
    jam = 8;
    immune = 5;
  });
  return {
    destroy: remove,
    draw,
    update,
    solve,
    down,
    move(p: Pt) {
      if (button < 0 && c.ptr.down) point(p);
    },
    up() {
      button = -1;
    },
    dir(d: Dir) {
      if (d === "down") jump();
      else if (d === "up") push = 0.28;
      else desired = angle + (d === "left" ? -0.14 : 0.14);
    },
    act() {
      shooting = !shooting;
    },
    dbg: () => ({
      ship,
      crystals,
      desired,
      warm,
      lock,
      immune,
      live: !!call,
      clear,
      bolts: shots,
      angle,
      shooting,
      wave,
      hits,
      families,
      jam,
      saves,
      shock,
      loose,
      splits,
      cross,
      dead,
      warp,
      raids,
      left: rocks.length,
      rocks,
      shots: shots.length,
    }),
  };
}
