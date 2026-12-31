import { plinth, token } from "./relief";
import { chosen, navigate } from "./listening";
import { art, fill, scene } from "./paint";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp, rowCard } from "../draw";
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
  const lands = [
    ["meadow", "peaks", "space"], ["lagoon", "r14", "r27"],
    ["sunset", "r10", "night"], ["ruins", "r19", "r38"],
    ["desert", "g16", "r32"], ["volcano", "r34", "planet"],
    ["jungle", "r35", "r39"], ["site", "station", "cyber"],
    ["snow", "r31", "r33"], ["palace", "r18", "palgate-p"],
  ][level - 1];
  const fringe = ["sunflower","reeds","r-goldtree","deadtree","cactus","redrock","r-palm","r-torchpost","snowpine","crystal"][level-1];
  const surface = ["platgrass","platwood","platcloud","platstone","platstone","platsteel","platgrass","platsteel","platsnow","platcloud"][level - 1];
  const enemies = ["bat","e-kite","owlred1","bat","beeplane","e-comet","owlred2","beeplane","e-comet","bat"];
  const vortices = [7,22,37], sentries = [10,25,40];
  let committed = false, offset = 0, lastLane = -1, repeats = 0, finale = 0;
  let glide = 0,
    ringH = 0,
    ringX = 0,
    caught = false,
    bank = 0,
    launchTime = 0;
  const rows: Pad[][] = [];
  const ledges = new Set<number>();
  for (let band = 0; radio && band < 3; band++) {
    const count = Math.ceil(((band + 1) * c.goal) / 3) - Math.ceil((band * c.goal) / 3);
    for (let i = 0; i < count; i++) {
      const landing = c.goal === 8 ? (band === 0 ? [2,4,6] : band === 1 ? [4,6,8] : [7,15])[i]
        : [2, 4, 6, 9, 11, 13][Math.floor((6 * i) / count)];
      ledges.add(band === 2 && i === count - 1 ? summit : 15 * band + landing);
    }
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
    const side = (n % 2 ? 1 : -1) * (level % 2 ? 1 : -1);
    const path = level >= 7 && n % 5 === 3 ? 360 : last + side * (150 + ((n * 71 + level * 23) % 160));
    const x = stop ? 360 : clamp(path, 126, 594);
    const a: Pad = {
      n,
      h: height,
      x,
      w: stop ? 605 : 205 - level * 5,
      amp: !stop && level > 1 && n % (level === 8 ? 2 : 3) === 1 ? 36 + climate * 5 : 0,
      crack: !stop && n % 6 === 2,
      spring: n % 15 === 8 || ((level === 5 || level >= 9) && n % 15 === 3),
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
  const pos = (p: Pad, at: number) => {
    if (!p.amp) return p.x;
    const wave = Math.sin(at * (1.8 + p.n * 0.018) + p.n);
    return clamp(p.x + p.amp * (level === 4 || level === 9 ? wave ** 3 : wave), p.w / 2 + 7, 713 - p.w / 2);
  };
  const screen = (a: number) => 851 - a + cam;
  function steer(p: Pt) {
    if (!death && !c.over && !finale) {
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
    committed = false;
    const index = kit.options.indexOf(kit.target);
    offset = !kit.sides && index === lastLane && repeats >= 2 ? 1 + (n + level) % 2 : 0;
    called = c.t;
  }
  const hearts = c.lives;
  let camp = 0, resupply = 0;
  function tool(a: Pad) {
    if (!kit || a.n !== next) return false;
    const ok = kit.options[(rows[next].indexOf(a) + 3 - offset) % 3] === kit.target;
    if (ok && home > camp && c.lives < hearts) {
      camp = home;
      resupply = 1;
      c.lives++;
      c.sfx("power", { vol: 0.55 });
    }
    c.answer(ok, x, screen(h));
    c.fx.burst(x, screen(h), ok ? "#fff356" : "#ff4931", ok ? 40 + c.combo * 3 : 66);
    kit = undefined;
    if (ok) {
      // Count successful landings, not offers. A fall must not let
      // repeated jumps straight up bypass the lateral route.
      const lane = rows[next].indexOf(a);
      repeats = lane === lastLane ? repeats + 1 : 1;
      lastLane = lane;
      earned.add(a.n);
      for (const row of rows.slice(a.n+1,a.n+4)) for(const pad of row) {
        if(!pad.crack && pad.w<240 && !ledges.has(pad.n))pad.w+=32;
      }
      glide = lane===1?2.45:1.8;
      if(lane!==1 && rows[a.n+1]?.length===1)rows[a.n+1][0].spring=true;
      caught = false;
      ringH = a.h + 224;
      const sign = x < 280 ? 1 : x > 440 ? -1 : (a.n + level) % 2 ? 1 : -1;
      ringX = clamp(x + sign * (120 + climate * 33), 98, 622);
      c.setPrompt({ say: "", sub: "↟" });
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
      // Other routes now reach towns or gates. Their bell leaves the next call clear.
      if (radio && level === 1) c.say(bandCall === 15 ? T.skyA : T.spaceA);
    }
    // Avoid talking over the supply call that follows this landing.
    if (a.n > top && radio && !kit && enemies[level - 1] === "bat" && a.n % 15 === 9) c.say(T.batA);
    bounces++;
    if (a.n < top) drops++;
    h = a.h;
    const kitBoost = tool(a);
    if (death) return;
    top = Math.max(top, a.n);
    if (a.n === summit) {
      if (kitBoost && c.progress >= c.goal) {
        finale = 2.15;
        glide = 0;
        v = 0;
        c.sfx("bell", { vol: 0.62 });
        c.fx.confetti(720);
        for (let i = 0; i < 5; i++) c.fx.burst(90 + i * 135, 420 + (i % 2) * 140, glow[climate], 42);
      }
      else c.finish(false);
      return;
    }
    const jet = a.n % 15 === 13,
      trampoline = a.n % 15 === 6;
    const boost = kitBoost || jet || a.spring || trampoline;
    v = jet ? (a.n < 15 ? 1275 : 1280) : trampoline ? 1280 : boost ? 1190 : leap;
    if (!kit && ledges.has(a.n + 1) && !earned.has(a.n + 1)) {
      if (c.cruising) v = leap;
      else offer(a.n + 1);
    }
    // A spring just below a supply ledge must not launch past the choices.
    if (kit || (ledges.has(a.n + 2) && !earned.has(a.n + 2))) v = leap;
    if (boost) {
      phase = kitBoost ? 3.6 : 1.5;
      boosts++;
      c.sfx(kitBoost ? "cloth" : jet ? "jet" : "boing", { vol: 0.55, pan: x / 360 - 1 });
    } else {
      const landingSound = a.amp || surface === "platsteel" ? "stepmetal" : surface === "platwood" ? "stepwood" : surface === "platsnow" || home === 15 ? "stepsnow" : surface === "platstone" ? "landstone" : surface === "platcloud" ? "flap" : "stepgrass";
      c.sfx(landingSound, { vol: 0.5, pan: x / 360 - 1, pitch: Math.min(5, perfect) });
    }
    home = Math.max(home, Math.min(30, Math.floor(a.n / 15) * 15));
  }
  function enemy(n: number) {
    const u = t * (level < 5 ? 1.23 : 1.65) + n;
    return 360 + 285 * (level === 6 || level === 9 ? Math.sin(u) ** 3 : Math.sin(u));
  }
  const sleeping = new Set<number>();
  let pulse = 0;
  function cast() {
    if (death || c.over || ready || finale) return;
    if (kit) {
      aim = rows[next][aim < 242 ? 0 : aim > 478 ? 2 : 1].x;
      committed = true;
      return;
    }
    if (pulse) return;
    pulse = 1.9;
    c.sfx("flip");
  }
  function tick(dt: number) {
    t += dt;
    resupply = Math.max(0, resupply - dt / c.speed);
    if (finale) {
      if (finale > 1.2 && finale - dt <= 1.2) {
        c.sfx("harp", { vol: 0.6 });
        c.fx.burst(360, 365, glow[climate], 48);
      }
      finale = Math.max(0, finale - dt);
      if (!finale) c.finish(c.progress >= c.goal);
      return;
    }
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
    if (!kit && !launchTime && key && !chosen(c) && (aim - x) * key < dt * 635) aim = clamp(x + key * dt * 635, 26, 694);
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
    if (!kit) for (const n of vortices) {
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
      if (!committed && !selected) return;
      if (Math.abs(aim - x) > 22) return;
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
          c.fx.burst(enemy(n), screen(y) - 156, "#b2fcff", 15);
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
      if (!kit && n > top && ledges.has(top + 1) && !earned.has(top + 1)) continue;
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
    // Long, low-gravity leaps between camps. A spring still covers two pads.
    if (c.cruising) dt *= .84 / c.speed;
    const count = Math.ceil(c.speed * dt * 100);
    for (let i = 0; i < count && !c.over; i++) tick((dt * c.speed) / count);
  }
  function solve() {
    if (death || c.over || finale) return;
    if (kit) {
      if (c.t - called >= 4) {
        aim = landing((kit.options.indexOf(kit.target) + offset) % 3);
        cast();
      }
      return;
    }
    for (const i of sentries)
      if (!sleeping.has(i) && Math.hypot(h - rows[i][0].h - 156, x - enemy(i)) < 235) cast();
    steer({ x: landing(0), y: 913 });
  }
  function landing(lane: number) {
    if (kit) return rows[next][lane].x;
    const peak = h + Math.max(0, v) ** 2 / (2 * gravity);
    for (let n = summit; n >= 0; n--) {
      const pair = rows[n],
        y = pair[0].h;
      if (n > top && ledges.has(top + 1) && !earned.has(top + 1)) continue;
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
    steer({ x: pos(rows[next][(i + offset) % 3], t), y: 500 });
  });
  function draw(g: G) {
    const band = Math.min(2, Math.floor(home / 15));
    // Every flag lifts the climb into a new land.
    const painted = scene(g, lands[band], climate === 1 || climate === 4 || band === 2 ? climate : 0, { rise: clamp((home + (top - home) * 0.5) / 45 * 3 - band, 0, 1) });
    if (!painted) {
    const grad = g.createLinearGradient(0, 0, 0, 1000);
    grad.addColorStop(0, band === 0 ? skies[climate] : band === 1 ? "#76508b" : "#131e51");
    grad.addColorStop(1, ["#ffdeac", "#ffba86", "#6ca4c9"][band]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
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
    if (painted) {
      // The foreground falls away faster than the cloud shelf.
      const foot = 922 + cam * .76;
      if (foot < 1260) for (const side of [0,1]) {
        art(g, fringe, side ? 696 : 20, foot, side ? 260 : 191, {at:1,flip:!!side,rot:.045*Math.sin(t*2+side)});
        art(g, band ? "rock" : "bush", side ? 631 : 85, foot+28, 124, {at:1,flip:!!side});
      }
      const u = (t*58 + level*133) % 980-130;
      art(g, band===2 ? "r-firefly" : Math.sin(t*8)>0 ? "dove1" : "dove2", u, 426+52*Math.sin(.87*t), 47, {alpha:.64});
    }
    for (let i = 0; painted && i < 3; i++) {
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
        const wood = fill(g, a.crack ? "platlava" : a.amp ? "platbrass" : band === 1 ? "platsnow" : surface, u - a.w / 2 - 6, y - 8, a.w + 12, a.n % 15 === 0 ? 96 : a.amp ? 62 : 66);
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
        plinth(g,u-a.w/2,y-5,a.w,11,a.crack?6:a.amp?5:2,5);
        if (a.spring && !token(g,4,u,y-21,61) && !art(g, "mushroom", u, y + 6, 74, { at: 1 })) for (let i = 0; i < 3; i++) slab(g, u - 35, y - 10 - i * 10, 70, 8, "#ffdb55");
        if (a.n % 15 === 0 && a.n !== summit && !art(g, "banner", u + 224, y + 4, 112, { at: 1 })) txt(g, "⚑", u + 230, y - 27, 52);
        if (a.n % 15 === 10 && a === pair[0] && !sleeping.has(a.n)) {
          const ex = enemy(a.n),
            ey = y - 156;
          if (!art(g, enemies[level - 1], ex, ey + Math.sin(t * 9) * 5, 92, { rot: Math.sin(t * 5) * 0.12 })) oval(g, ex, ey, 37, 26, "#902d52");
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
    // A wind marker leads a moving ledge. Hide it for every word choice.
    if (!kit && !death && !finale) {
      const u = ready ? pos(rows[home + 1][0], t) : landing(0);
      const y = ready ? screen(rows[home + 1][0].h) - 47 : Math.max(286, screen(h) - 181);
      txt(g, "⇣", u, y, 56, "#193054");
      txt(g, "⇣", u, y - 4, 52, "#ffed80");
    }
    if (resupply > 0) art(g, "pwheart", 209, 194, 53);
    if (glide && !death && !kit) {
      if (!caught) {
        ring(g, ringX, screen(ringH) - 42, 46 + 6 * Math.sin(t * 9), glow[climate]);
        txt(g, "✦", ringX, screen(ringH) - 42, 42, glow[climate]);
      }
      g.save();
      // Fold the wing on approach to an edge. Keep the harness
      // centred over the climber instead of cropping the canopy.
      g.translate(x, screen(h) - 67);
      const fold = clamp(Math.min(x, 720 - x) / 172, 0.36, 1);
      g.scale(fold, fold);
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
    if (gust > 0) {
      for (let i = -2; i <= 2; i++) art(g, "cloudy", x + i * (1.24 - gust) * 90, screen(h) - 50 - i * i * 12, 68, { alpha: gust / 1.24 });
    }
    if (finale) {
      const rise = Math.min(1, (2.15 - finale) / 0.95);
      art(g, level === 10 ? "r-sungate" : "e-finish", 360, 323, 160 * rise);
      for (let i = 0; i < 5; i++) art(g, "star", 360 + (i - 2) * 94 * rise, 262 - 84 * rise + 14 * (i - 2) ** 2, 58);
    }
    if (!death) runner(g, x, screen(h), t, "#19bab1", { at: x, size: 1.34, vy: ready ? 0 : -v });
    slab(g, 22, 168, 150, 56, "#142e4b", 20);
    txt(g, "▲ " + top + "/" + summit, 97, 197, 28);
    if (kit) {
      const centers = rows[next].map(a => a.x);
      for (let i = 0; i < 3; i++) {
        const a = rows[next][i],
          w = kit.options[(i + 3 - offset) % 3],
          u = a.x,
          y = screen(a.h);
        line(g, u, 300, u, y + 8, "#ffffffbb", 4);
        if (Math.abs(u - aim) < 50) ring(g, u, y + 9, 45, "#ffed84");
        c.item(g, w, w.emoji ? "w2p" : "w2e", u, 300, 111, rowCard(centers, c.hintOn && w === kit.target));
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
      if (kit) aim = rows[next][p.x < 242 ? 0 : p.x > 478 ? 2 : 1].x;
      else {
        steer(p);
        cast();
      }
    },
    destroy: unmount,
    act: () => (ready ? steer({ x, y: 913 }) : cast()),
    move(p: Pt) {
      if (!c.ptr.down) return;
      if (kit) aim = rows[next][p.x < 242 ? 0 : p.x > 478 ? 2 : 1].x;
      else steer(p);
    },
    dir(d: Dir) {
      if (d === "up") return ready ? steer({ x, y: 913 }) : cast();
      if (kit && (d === "left" || d === "right")) {
        const lane = aim < 242 ? 0 : aim > 478 ? 2 : 1;
        aim = rows[next][clamp(lane + (d === "left" ? -1 : 1), 0, 2)].x;
        return;
      }
      if (launchTime > 0) return;
      if (d === "left" || d === "right") steer({ x: clamp(aim + (d === "left" ? -45 : 45), 45, 675), y: 900 });
    },
    dbg: () => ({
      x,
      aim,
      kit: !!kit, offset, committed, age: c.t - called, finale,
      landing,
      danger: !kit && sentries.some((i) => !sleeping.has(i) && Math.hypot(h - rows[i][0].h - 156, x - enemy(i)) < 235),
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
