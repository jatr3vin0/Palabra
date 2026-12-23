import { chosen, navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { line, oval, slab, ring, runner, type G } from "./field";
export const escalada: GameDef = {
  id: "escalada",
  mechanic: "doodle-climb",
  name: { es: "Sube la Colina", en: "Climb the Hill" },
  icon: "⛰️",
  theme: "desert",
  goal: 8,
  howto: {
    es: "Rebota hasta la cima. La herramienta nombrada te impulsa.",
    en: "Bounce to the summit. Land on named tools to soar higher.",
  },
  make: (c) => guided(c, "escalada", () => ascent(c, true)),
};
type Pad = { n: number; x: number; h: number; w: number; amp: number; crack: boolean; spring: boolean; gone: boolean };
const gravity = 1740,
  leap = 930,
  summit = 45;
function txt(g: G, s: string, x: number, y: number, size = 25, col = "#fff9e2") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
}
export function ascent(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const rows: Pad[][] = [];
  const ledges = new Set<number>();
  for (let band = 0; band < 3; band++) {
    const count = Math.ceil(((band + 1) * c.goal) / 3) - Math.ceil((band * c.goal) / 3);
    for (let i = 0; i < count; i++) ledges.add(15 * band + [2, 4, 6, 9, 11, 13][Math.floor((6 * i) / count)]);
  }
  const earned = new Set<number>();
  let called = 0;
  const unmount = controls(c, "escalada", ["◎"]);
  let last = 360,
    height = 0;
  for (let n = 0; n <= summit; n++) {
    const stop = n % 15 === 0,
      split = ledges.has(n);
    if (n) height += 154 + ((level * 7 + n * 31) % 49);
    const x = stop ? 360 : clamp(last + (n % 2 ? 1 : -1) * (150 + ((n * 71 + level * 23) % 160)), 120, 600);
    const a: Pad = {
      n,
      h: height,
      x,
      w: stop ? 605 : 205 - level * 5,
      amp: !stop && n % 3 === 1 ? 62 : 0,
      crack: !stop && n % 6 === 2,
      spring: n % 15 === 8,
      gone: false,
    };
    if (split) rows.push([135, 360, 585].map((x) => ({ ...a, x, w: 166, amp: 0, crack: false, spring: false })));
    else {
      const pair = [a];
      if (a.crack) {
        a.crack = false;
        pair.push({ ...a, x: x > 360 ? 110 : 610, crack: true, amp: 0, spring: false, w: 123 });
      }
      if (pair.length === 1 && n % 5 === 4 && !stop && Math.abs(x - 360) > 115)
        pair.push({ ...a, x: 720 - x, w: 136, amp: 0, crack: true });
      rows.push(pair);
    }
    last = x;
  }
  let x = 360,
    h = 0,
    v = leap,
    cam = 0,
    t = 0,
    aim = 360,
    home = 0,
    top = 0,
    bounces = 0,
    drops = 0,
    death = 0,
    phase = 0,
    fragments = 0,
    boosts = 0,
    ready = true;
  let armor = false,
    perfect = 0,
    bandCall = 0,
    wraps = 0;
  const pos = (p: Pad, at: number) => p.x + p.amp * Math.sin(at * (1.8 + p.n * 0.018) + p.n);
  const screen = (a: number) => 851 - a + cam;
  function steer(p: Pt) {
    if (!death && !c.over) {
      ready = false;
      aim = p.x <= 14 ? -60 : p.x >= 706 ? 780 : p.x;
    }
  }
  function lose() {
    perfect = 0;
    death = 1.24;
    c.hurt(x, Math.min(900, screen(h)));
    c.fx.burst(x, Math.min(900, screen(h)), "#ffd67b", 16);
  }
  let kit: Round | undefined,
    next = 0,
    gust = 0;
  function offer(n: number) {
    next = n;
    kit = c.round(3);
    called = c.t;
  }
  function tool(a: Pad) {
    if (!kit || a.n !== next) return false;
    const ok = kit.options[rows[next].indexOf(a)] === kit.target;
    c.answer(ok, x, screen(h));
    c.fx.burst(x, screen(h), ok ? "#fff356" : "#ff4931", ok ? 40 + c.combo * 3 : 66);
    kit = undefined;
    if (ok) {
      earned.add(a.n);
      c.setPrompt({ say: "", sub: "↟" });
    } else {
      gust = 1.8;
      death = 1.24;
    }
    return ok;
  }
  function bounce(a: Pad) {
    if (a.crack) {
      a.gone = true;
      fragments++;
      c.fx.burst(x, screen(h), "#ffa977", 11);
      return;
    }
    if (a.n > top && Math.abs(x - pos(a, t)) < 32) {
      if (++perfect % 4 === 0) armor = true;
    } else perfect = 0;
    if (Math.floor(a.n / 15) * 15 > bandCall && a.n < 45) {
      bandCall = Math.floor(a.n / 15) * 15;
      if (radio) c.say(bandCall === 15 ? T.skyA : T.spaceA);
    }
    if (a.n > top && radio) {
      if (a.n === 10) c.say(T.hundredA);
      if (a.n === 20) c.say(T.twoHundredA);
      if (a.n % 15 === 9) c.say(T.batA);
    }
    bounces++;
    if (a.n < top) drops++;
    h = a.h;
    const kitBoost = tool(a);
    if (death) return;
    top = Math.max(top, a.n);
    if (a.n === summit) {
      c.finish(c.progress >= c.goal);
      return;
    }
    const jet = a.n % 15 === 13,
      trampoline = a.n % 15 === 6;
    const boost = kitBoost || jet || a.spring || trampoline;
    v = jet ? (a.n < 15 ? 1275 : 1280) : trampoline ? 1280 : boost ? 1190 : leap;
    if (!kit && ledges.has(a.n + 1) && !earned.has(a.n + 1)) offer(a.n + 1);
    // A spring just below a supply ledge must not launch past the choices.
    if (kit || (ledges.has(a.n + 2) && !earned.has(a.n + 2))) v = leap;
    if (boost) {
      phase = kitBoost ? 3.6 : 1.5;
      boosts++;
      c.sfx("jump");
    } else c.sfx("pop");
    if (a.crack) {
      fragments++;
      a.gone = true;
      c.fx.burst(x, screen(h), "#e6c680", 10);
    }
    home = Math.max(home, Math.min(30, Math.floor(a.n / 15) * 15));
  }
  function enemy(n: number) {
    return 360 + 285 * Math.sin(t * 1.65 + n);
  }
  const sleeping = new Set<number>();
  let pulse = 0;
  function cast() {
    if (death || c.over || pulse || ready) return;
    pulse = 1.9;
    c.sfx("flip");
  }
  function tick(dt: number) {
    t += dt;
    if (death) {
      death = Math.max(0, death - dt);
      if (!death) {
        for (const pair of rows) for (const a of pair) if (a.n >= home) a.gone = false;
        cam = h = rows[home][0].h;
        aim = x = 360;
        v = leap;
        phase = 0;
        ready = true;
      }
      return;
    }
    if (ready) return;
    pulse = Math.max(0, pulse - dt);
    phase = Math.max(0, phase - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (key && (aim - x) * key < dt * 635) aim = x + key * dt * 635;
    x += clamp(aim - x, -830 * dt, 830 * dt);
    if (x < 0 || x > 720) {
      x = (x + 720) % 720;
      aim = x;
      if (++wraps % 3 === 0) c.extraCoins++;
    }
    for (const n of [7, 22, 37]) {
      const dx = 360 - x,
        r = Math.hypot(dx, rows[n][0].h - h);
      if (r < 174) {
        x += Math.sign(dx) * dt * (174 - r) * 1.6;
        if (!phase && r < 21) {
          if (armor) {
            armor = false;
            phase = 2;
          } else {
            lose();
            return;
          }
        }
      }
    }
    // Ride the updraft at the apex while steering toward one of three platforms.
    if (kit && v <= 0) {
      const selected = chosen(c);
      // Listening can outlast the initial updraft. Don't fall onto an
      // intermediate platform while crossing to the tapped one.
      if (c.t - called < 4 || (selected && Math.abs(aim - x) > 32)) return;
    }
    if (gust > 0) {
      gust -= dt;
      x = clamp(x + dt * 284, 24, 696);
    }
    const before = h;
    h += v * dt - (gravity * dt * dt) / 2;
    v -= gravity * dt;
    cam = Math.max(cam, h - 371);
    if (screen(h) > 1050) {
      lose();
      return;
    }
    for (let n = 0; n <= summit; n++) {
      const pair = rows[n],
        y = pair[0].h;
      if (!kit && n % 15 === 10 && !sleeping.has(n)) {
        const range = Math.hypot(h - y - 156, x - enemy(n));
        if (pulse > 1.47 && range < (1.9 - pulse) * 810 + 40) {
          sleeping.add(n);
          c.fx.burst(enemy(n), screen(y) - 119, "#b2fcff", 15);
          c.sfx("good");
        } else if (v < 0 && h > y + 156 && range < 57) {
          armor = true;
          sleeping.add(n);
          v = leap;
          c.sfx("good");
          return;
        } else if (!phase && range < 58) {
          if (armor) {
            armor = false;
            phase = 2;
            continue;
          }
          lose();
          return;
        }
      }
      if (kit && n > next) continue;
      if (v >= 0 || before < y || h > y) continue;
      for (const a of pair)
        if (!a.gone && Math.abs(x - pos(a, t)) <= a.w * 0.5 + 13) {
          bounce(a);
          return;
        }
    }
  }
  function update(dt: number) {
    const count = Math.ceil(c.speed * dt * 100);
    for (let i = 0; i < count && !c.over; i++) tick((dt * c.speed) / count);
  }
  function solve() {
    if (death || c.over) return;
    for (const i of [10, 25, 40])
      if (!sleeping.has(i) && Math.hypot(h - rows[i][0].h - 156, x - enemy(i)) < 235) cast();
    steer({ x: landing(kit ? kit.options.indexOf(kit.target) : 0), y: 913 });
  }
  function landing(lane: number) {
    if (kit) return rows[next][lane].x;
    const peak = h + Math.max(0, v) ** 2 / (2 * gravity);
    for (let n = summit; n >= 0; n--) {
      const pair = rows[n],
        y = pair[0].h;
      if (y > peak) continue;
      const time = (v + Math.sqrt(Math.max(0, v * v + 2 * gravity * (h - y)))) / gravity;
      if (time <= 0) continue;
      const a = pair.find((p) => !p.gone);
      if (!a) continue;
      const dest = pos(a, t + time);
      return dest;
    }
    return x;
  }
  navigate(c, (word) => {
    const i = kit?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    steer({ x: pos(rows[next][i], t), y: 500 });
  });
  function draw(g: G) {
    const band = Math.min(2, Math.floor(home / 15));
    const grad = g.createLinearGradient(0, 0, 0, 1000);
    grad.addColorStop(0, ["#286b98", "#76508b", "#131e51"][band]);
    grad.addColorStop(1, ["#ffdeac", "#ffba86", "#6ca4c9"][band]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 13; i++) {
      const u = ((i * 127 + 14 * t) % 930) - 95,
        y = ((i * 187 + cam * 0.28) % 1160) - 34;
      oval(g, u, y, 102, 22, "#fff4");
      oval(g, u + 14, y - 19, 47, 28, "#fff3");
    }
    for (let i = 0; i < 8; i++) {
      const u = i * 117 - 47,
        y = 595 + Math.sin(i * 5 + cam * 0.0006) * 119;
      g.beginPath();
      g.moveTo(u - 183, 1000);
      g.lineTo(u, y);
      g.lineTo(u + 180, 1000);
      g.fillStyle = i % 2 ? "#283c6a6b" : "#28587288";
      g.fill();
    }
    for (const pair of rows)
      for (const a of pair) {
        const u = pos(a, t),
          y = screen(a.h);
        if (y < 110 || y > 1220 || a.gone) continue;
        slab(g, u - a.w / 2, y, a.w, 34, "#25405b", 17);
        slab(g, u - a.w / 2, y, a.w, 21, a.crack ? "#ff9564" : a.amp ? "#8eddff" : "#63efb1", 12);
        if (a.crack) txt(g, "roto", u, y - 15, 19);
        if (a.n % 15 === 7 && a === pair[0]) {
          oval(g, 360, y, 24, 24, "#171436");
          ring(g, 360, y, 36 + 8 * Math.sin(6 * t), "#d38ffe");
          txt(g, T.awayA, 360, y - 48, 18);
        }
        if (a.n % 15 === 13 && !a.crack) txt(g, a.n < 15 ? "🪶 hélice" : "🚀 cohete", u, y - 21, 22);
        if (a.spring || (a.n % 15 === 6 && !a.crack)) txt(g, a.spring ? "salta" : T.flyA, u, y - 46, 21);
        if (a.crack) for (let i = -1; i <= 1; i++) line(g, u + 38 * i, y, u + 38 * i - 10, y + 23, "#743e38", 5);
        if (kit && a.n === next) {
          const w = kit.options[pair.indexOf(a)];
          c.item(g, w, w.emoji ? "w2p" : "w2e", u, y + 66, 92, { hl: +(c.hintOn && w === kit.target) });
        }
        if (a.amp) txt(g, "↔", u, y + 10, 25, "#1d4059");
        if (a.spring) for (let i = 0; i < 3; i++) slab(g, u - 35, y - 10 - i * 10, 70, 8, "#ffdb55");
        if (a.n % 15 === 0) txt(g, "⚑", u + 230, y - 27, 52);
        if (a.n % 15 === 10 && a === pair[0] && !sleeping.has(a.n)) {
          const ex = enemy(a.n),
            ey = y - 119;
          oval(g, ex, ey, 37, 26, "#902d52");
          oval(g, ex, ey - 6, 34, 23, "#ff6073");
          for (const j of [-1, 1]) oval(g, ex + j * 12, ey - 7, 6, 9, "#fff6ca");
        }
      }
    if (armor) ring(g, x, screen(h) - 37, 46, "#fc6");
    if (pulse > 1.47) ring(g, x, screen(h) - 37, (1.9 - pulse) * 810 + 40, "#c6fbff");
    if (gust > 0) txt(g, "→ → →", 360, 282, 46);
    if (!death) runner(g, x, screen(h), t, phase ? "#ffdd53" : "#19bab1");
    slab(g, 28, 159, 664, 54, "#142e4b", 22);
    txt(g, "⚑ " + home, 115, 185);
    txt(g, "▲ " + top + " / " + summit, 364, 185);
    txt(g, "↟ " + boosts, 595, 185);
    if (ready || death) {
      slab(g, 156, 481, 408, 90, "#153252");
      txt(g, ready ? "←   ↟   →" : "↶  ⚑ " + home, 360, 527, 42);
    }
  }
  onSurge(c, () => {
    phase = 4;
    pulse = 0;
    gust = 0;
    armor = true;
  });
  return {
    draw,
    update,
    solve,
    down(p: Pt) {
      steer(p);
      cast();
    },
    destroy: unmount,
    act: () => (ready ? steer({ x, y: 913 }) : cast()),
    move(p: Pt) {
      if (c.ptr.down) steer(p);
    },
    dir(d: Dir) {
      if (d === "up") return ready ? steer({ x, y: 913 }) : cast();
      if (d === "left" || d === "right") steer({ x: clamp(aim + (d === "left" ? -45 : 45), 45, 675), y: 900 });
    },
    dbg: () => ({
      x,
      aim,
      kit: !!kit,
      landing,
      danger: [10, 25, 40].some((i) => !sleeping.has(i) && Math.hypot(h - rows[i][0].h - 156, x - enemy(i)) < 235),
      h,
      v,
      top,
      cam,
      home,
      bounces,
      drops,
      death,
      boosts,
      fragments,
      cleared: sleeping.size,
      ready,
    }),
  };
}
