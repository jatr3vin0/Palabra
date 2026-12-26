import { chosen, navigate } from "./listening";
import { art, fill, scene } from "./paint";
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
  const climate = Math.min(4, Math.floor((level - 1) / 2));
  const skies = ["#205e94", "#563284", "#ac4532", "#113959", "#121839"];
  const glow = ["#ffe578", "#efabff", "#ffeeca", "#76ffef", "#b4e7ff"];
  let glide = 0,
    ringH = 0,
    ringX = 0,
    caught = false,
    bank = 0,
    launchTime = 0;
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
      amp: !stop && n % 3 === 1 ? 40 + climate * 6 : 0,
      crack: !stop && n % 6 === 2,
      spring: n % 15 === 8,
      gone: false,
    };
    if (split)
      rows.push(
        [123 + climate * 5, 360, 597 - climate * 5].map((x) => ({
          ...a,
          x,
          w: 166,
          amp: 0,
          crack: false,
          spring: false,
        })),
      );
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
      if (ready) {
        launchTime = 0.95;
        ready = false;
        aim = pos(rows[home + 1][0], t + 0.84);
        c.sfx("jump");
        return;
      }
      aim = p.x <= 14 ? -60 : p.x >= 706 ? 780 : p.x;
    }
  }
  function lose() {
    glide = 0;
    perfect = 0;
    death = 1.24;
    c.hurt(x, Math.min(900, screen(h)));
    c.fx.burst(x, Math.min(900, screen(h)), "#ffd67b", 16);
  }
  let kit: Round | undefined,
    next = 0,
    gust = 0;
  function offer(n: number) {
    glide = 0;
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
      glide = 1.8;
      caught = false;
      ringH = a.h + 224;
      ringX = clamp(x + (x < 360 ? 1 : -1) * (120 + climate * 33), 68, 652);
      c.setPrompt({ say: "", sub: "🪂" });
    } else {
      glide = 0;
      perfect = 0;
      c.setPrompt({ say: "", sub: "↶" });
      gust = 1.24;
      death = 1.24;
    }
    return ok;
  }
  function bounce(a: Pad) {
    if (a.crack) {
      a.gone = true;
      fragments++;
      c.sfx("plank", { pan: x / 360 - 1 });
      c.fx.burst(x, screen(h), "#ffa977", 11);
      return;
    }
    if (a.n > top && Math.abs(x - pos(a, t)) < 32) {
      if (++perfect % 4 === 0 && !armor && !kit) {
        armor = true;
        c.sfx("guard", { vol: 0.55 });
      }
    } else perfect = 0;
    if (Math.floor(a.n / 15) * 15 > bandCall && a.n < 45) {
      bandCall = Math.floor(a.n / 15) * 15;
      c.sfx("bell", { vol: 0.55 });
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
      if (c.progress >= c.goal) {
        c.fx.confetti(720);
        for (let i = 0; i < 5; i++) c.fx.burst(90 + i * 135, 420 + (i % 2) * 140, glow[climate], 42);
      }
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
      c.sfx(kitBoost ? "cloth" : jet ? "jet" : "boing", { vol: 0.55, pan: x / 360 - 1 });
    } else {
      const surface = a.amp ? "stepmetal" : climate === 4 || home === 15 ? "stepsnow" : climate === 2 ? "landstone" : "stepgrass";
      c.sfx(surface, { vol: 0.5, pan: x / 360 - 1, pitch: Math.min(5, perfect) });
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
      gust = Math.max(0, gust - dt);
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
    launchTime = Math.max(0, launchTime - dt);
    glide = Math.max(0, glide - dt);
    if (glide && !caught && Math.hypot(x - ringX, h - ringH) < 62) {
      caught = true;
      armor = true;
      phase = Math.max(phase, 3);
      pulse = 1.9;
      c.extraCoins += 2;
      c.sfx("coins");
      c.fx.burst(x, screen(h), glow[climate], 40);
    }
    pulse = Math.max(0, pulse - dt);
    phase = Math.max(0, phase - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (!launchTime && key && !chosen(c) && (aim - x) * key < dt * 635) aim = clamp(x + key * dt * 635, 26, 694);
    bank += (clamp((aim - x) / 150, -1, 1) - bank) * dt * 10;
    const step = (glide ? 1020 : 830) * dt;
    x += clamp(aim - x, -step, step);
    if (key && aim >= 0 && aim <= 720) x = clamp(x, 26, 694);
    if (x < 0 || x > 720) {
      x = (x + 720) % 720;
      aim = x;
      if (++wraps % 3 === 0) c.extraCoins++;
      c.sfx(wraps % 3 ? "warp" : "coin", { vol: 0.45, pan: x / 360 - 1 });
    }
    if (!kit) for (const n of [7, 22, 37]) {
      const dx = 360 - x,
        r = Math.hypot(dx, rows[n][0].h - h);
      if (r < 174) {
        x += Math.sign(dx) * dt * (174 - r) * 1.6;
        if (!phase && r < 21) {
          if (armor) {
            c.sfx("metal");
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
      if (selected ? Math.abs(aim - x) > 32 : c.t - called < 4) return;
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
          c.sfx("flap", { pan: enemy(n) / 360 - 1 });
          c.fx.burst(enemy(n), screen(y) - 119, "#b2fcff", 15);
        } else if (v < 0 && h > y + 156 && range < 57) {
          armor = true;
          sleeping.add(n);
          v = leap;
          c.sfx("squish");
          return;
        } else if (!phase && range < 58) {
          if (armor) {
            c.sfx("metal");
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
    grad.addColorStop(0, band === 0 ? skies[climate] : band === 1 ? "#76508b" : "#131e51");
    grad.addColorStop(1, ["#ffdeac", "#ffba86", "#6ca4c9"][band]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    // Every flag lifts the climb into a new land: hills, the peaks above the clouds, the stars.
    const lands = [["meadow", "peaks", "space"], ["sunset", "peaks", "night"], ["desert", "g16", "peaks"], ["jungle", "peaks", "space"], ["snow", "peaks", "night"]][climate];
    const painted = scene(g, lands[band], climate === 1 || climate === 4 || band === 2 ? climate : 0, { rise: clamp((home + (top - home) * 0.5) / 45 * 3 - band, 0, 1) });
    if (!painted) {
    const sunX = climate % 2 ? 135 : 572;
    oval(g, sunX, 324, 85, 85, glow[climate] + "55");
    oval(g, sunX, 324, 66, 66, glow[climate]);
    if (climate === 4) oval(g, sunX - 25, 298, 63, 63, skies[climate]);
    if (climate >= 2 || band === 2)
      for (let j = 0; j < 64; j++) {
        const xx = (j * 173 + t * 31) % 720,
          yy = (j * 127 + cam * 0.35 + t * (climate === 3 ? 144 : 9)) % 990;
        oval(g, xx, yy, 2 + (j % 3), climate === 3 ? 9 : 3, glow[climate]);
      }
    for (let i = 0; i < 13; i++) {
      const u = ((i * 127 + 14 * t) % 930) - 95,
        y = ((i * 187 + cam * 0.28) % 1160) - 34;
      oval(g, u, y, 102, 22, "#fff4");
      oval(g, u + 14, y - 19, 47, 28, "#fff3");
    }
    }
    for (let i = 0; painted && i < 6; i++) {
      const y = ((i * 247 + cam * 0.45) % 1300) - 120;
      art(g, "cloudy", ((i * 211 + 16 * t) % 980) - 130, y, 60 + (i % 3) * 22, { alpha: 0.4 });
    }
    for (let i = 0; !painted && i < 8; i++) {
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
        const wood = fill(g, a.crack ? "platlava" : a.amp ? "platbrass" : climate === 4 || band === 1 ? "platsnow" : climate === 2 ? "platstone" : "platgrass", u - a.w / 2 - 6, y - 8, a.w + 12, a.n % 15 === 0 ? 96 : a.amp ? 62 : 66);
        if (!wood) {
          slab(g, u - a.w / 2, y, a.w, 34, "#25405b", 17);
          slab(g, u - a.w / 2, y, a.w, 21, a.crack ? "#ff9564" : a.amp ? "#8eddff" : "#63efb1", 12);
        }

        if (a.n % 15 === 7 && a === pair[0]) {
          oval(g, 360, y, 24, 24, "#171436");
          ring(g, 360, y, 36 + 8 * Math.sin(6 * t), "#d38ffe");
        }

        if (!a.crack && (a.spring || a.n % 15 === 13 || a.n % 15 === 6)) txt(g, "↟", u, y + 10, 28, "#152748");
        if (a.crack && !wood) for (let i = -1; i <= 1; i++) line(g, u + 38 * i, y, u + 38 * i - 10, y + 23, "#743e38", 5);
        if (a.amp) txt(g, "↔", u, y + 20, 25, "#1d4059");
        if (a.spring && !art(g, "mushroom", u, y + 6, 74, { at: 1 })) for (let i = 0; i < 3; i++) slab(g, u - 35, y - 10 - i * 10, 70, 8, "#ffdb55");
        if (a.n % 15 === 0 && !art(g, a.n === summit ? "e-finish" : "banner", u + 224, y + 4, 112, { at: 1 })) txt(g, "⚑", u + 230, y - 27, 52);
        if (a.n % 15 === 10 && a === pair[0] && !sleeping.has(a.n)) {
          const ex = enemy(a.n),
            ey = y - 119;
          if (!art(g, "bat", ex, ey + Math.sin(t * 9) * 5, 92, { rot: Math.sin(t * 5) * 0.12 })) oval(g, ex, ey, 37, 26, "#902d52");
        }
      }
    if (ready) {
      const u = pos(rows[home + 1][0], t),
        y = screen(rows[home + 1][0].h);
      for (let j = 1; j < 8; j++) {
        const f = j / 8;
        oval(
          g,
          x + (u - x) * f,
          screen(h) - 55 + (y - screen(h) + 30) * f - 84 * Math.sin(f * Math.PI),
          6,
          6,
          "#ffef85",
        );
      }
      ring(g, u, y + 12, 44 + 6 * Math.sin(t * 6), "#ffea89");
    }
    if (glide && !death && !kit) {
      if (!caught) {
        ring(g, ringX, screen(ringH) - 42, 46 + 6 * Math.sin(t * 9), glow[climate]);
        txt(g, "✦", ringX, screen(ringH) - 42, 42, glow[climate]);
      }
      g.save();
      g.translate(x, screen(h) - 67);
      g.rotate(bank * 0.43);
      if (!art(g, "hangglider", 0, -34, 138)) for (const side of [-1, 1]) {
        line(g, 0, 12, side * 98, -44, "#f4f6ff", 4);
        g.beginPath();
        g.moveTo(0, -88);
        g.lineTo(side * 117, -33);
        g.lineTo(side * 48, -43);
        g.lineTo(0, -31);
        g.closePath();
        g.fillStyle = side > 0 ? "#ff6854" : "#ffb541";
        g.fill();
        g.strokeStyle = "#fff2ac";
        g.lineWidth = 5;
        g.stroke();
        line(g, 0, -87, side * 48, -43, "#fff6cd", 4);
      }
      g.restore();
    }
    if (armor) ring(g, x, screen(h) - 37, 46, "#fc6");
    if (pulse > 1.47) ring(g, x, screen(h) - 37, (1.9 - pulse) * 810 + 40, "#c6fbff");
    if (gust > 0) txt(g, "→ → →", 360, 282, 46);
    if (!death) runner(g, x, screen(h), t, "#19bab1", { at: x, vy: ready ? 0 : -v });
    slab(g, 22, 168, 150, 56, "#142e4b", 20);
    txt(g, "▲ " + top + "/" + summit, 97, 197, 28);
    if (kit) {
      for (let i = 0; i < 3; i++) {
        const a = rows[next][i],
          w = kit.options[i],
          u = a.x,
          y = screen(a.h);
        line(g, u, 300, u, y + 8, "#ffffffbb", 4);
        c.item(g, w, w.emoji ? "w2p" : "w2e", u, 300, 96, { hl: +(c.hintOn && w === kit.target) });
      }
    }
    if (death) txt(g, "↶  ⚑ " + home, 360, 527, 42);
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
      if (launchTime > 0) return;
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
