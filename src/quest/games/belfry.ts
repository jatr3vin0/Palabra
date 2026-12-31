import { plinth, token } from "./relief";
import { across, more, stage } from "../stage";
import { art, scene } from "./paint";
import { navigate } from "./listening";
import { controls } from "./padStart";
// CONTRACT fixed: [] swappable: [three bell faces]
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";

import { clamp } from "../draw";
import { line, oval, slab, ring, retain, type G } from "./field";
function label(g: G, s: string, x: number, y: number, n = 28, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + n + "px system-ui";
  g.fillText(s, x, y);
}

export const campanas: GameDef = {
  id: "campanas",
  mechanic: "vertical-shooter-bells",
  name: { es: "Las Campanas Voladoras", en: "Flying Bells" },
  theme: "meadow",
  icon: "🔔",
  goal: 8,
  howto: {
    es: "Golpea la campana, atrapa la mejora indicada y vence al búho.",
    en: "Juggle the bell, catch the named upgrade and beat the owl.",
  },
  make: (c) => guided(c, "campanas", () => chime(c, true)),
};
type Spark = Pt & { vx: number; vy: number };
type Mob = Pt & { ground: boolean; life: number; v: number; f: number };
export function chime(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = clamp(c.level, 1, 10);
  const [land, landmark, flyer, turret] = [
    ["meadow", "r-windmill", "owlred1", "horned1"],
    ["lagoon", "r-sailwhite", "parrot", "crab"],
    ["jungle", "r-palm", "wasp1", "horned2"],
    ["desert", "cactus", "wasp1", "cannon"],
    ["peaks", "snowpine", "bat", "dragonblue"],
    ["sunset", "r-sailviolet", "r-crow", "cannon"],
    ["cave", "crystal", "bat", "horned3"],
    ["castle", "bastion", "r-crow", "dragonred"],
    ["night", "r-nighttree", "wasp1", "dragonviolet"],
    ["r38", "r-moongate", "owlred1", "dragonviolet"],
  ][l - 1];
  const full = 2 + Math.floor(l / 2);
  let end = Infinity, shift = 0, last = -1, same = 0, focused = false;
  let recoil = 0, freeze = 0, finishHit = false, volley = 0;
  const bossY = 480;
  const face = (i: number) => call!.options[(i + 3 - shift) % 3];
  const sky = Math.min(4, Math.floor((l - 1) / 2));
  const horizon = ["#23678a", "#9c566b", "#354e8b", "#713791", "#1d234f"][sky];
  const glow = ["#fff88e", "#ffe696", "#84fcff", "#f6adff", "#94ffd4"][sky];
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], X: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((X - 360) / 410, -1, 1) });
  }
  const notes: (Pt & { life: number })[] = [];
  let noteCount = 0,
    tapped = -1,
    echo = 0,
    ex = 0,
    ey = 0,
    release = 0,
    broken = 0,
    queued = false,
    queuedBlast = false,
    finale = 0;
  let harmony=false;
  function chimeWave(atX: number, atY: number) {
    ex = atX;
    ey = atY;
    harmony=c.combo>0 && c.combo%3===0;
    echo = 1.46;
    for (let i = harmony?-2:-1; i <= (harmony?2:1); i++) notes.push({ x: clamp(atX + i * 101, 54, 666), y: atY - 126, life: 3.4 });
    cue("bell", atX, 0.6);
  }
  function music(dt: number) {
    if (echo > 0) {
      echo -= dt;
      const r = (1.46 - echo) * (harmony?695:524);
      if (r > 200 && r - (harmony?695:524) * dt <= 200) cue("triangle", ex, 0.38);
      if (r > 375 && r - (harmony?695:524) * dt <= 375) cue("sleigh", ex, 0.38);
      for (const b of sparks)
        if (b.y < 948 && Math.abs(Math.hypot(b.x - ex, b.y - ey) - r) < 38) {
          notes.push({ x: b.x, y: b.y, life: 3.4 });
          b.y = 1200;
          reflected++;
        }
      for (const m of mobs)
        if (m.life && Math.abs(Math.hypot(m.x - ex, m.y - ey) - r) < 43) {
          m.life = 0;
          score += 60;
          cue(m.ground ? "boom" : "flap", m.x);
          c.fx.burst(m.x, m.y, glow, 10);
        }
    }
    for (const a of notes) {
      a.life -= dt;
      a.y += dt * 66;
      if (Math.hypot(x - a.x, y - a.y) < (shield ? 175 : 96) || a.life < 1.3) {
        a.x += (x - a.x) * dt * 6;
        a.y += (y - a.y) * dt * 6;
      }
      if (Math.hypot(x - a.x, y - a.y) < 40) {
        a.life = 0;
        score += 45;
        cue("kalimba", a.x, 0.38);
        if (++noteCount % 5 === 0) {
          cue("power", x);
          release = 2.75;
          cool = 0;
          c.fx.burst(x, y, glow, 16);
        }
      }
    }
    retain(notes, (a) => a.life > 0);
  }
  const sparks: Spark[] = [],
    stars: Pt[] = [],
    mobs: Mob[] = [];
  let x = 360,
    y = 737,
    tx = x,
    ty = y,
    t = 0,
    next = 0.55,
    count = 0,
    cloud = false,
    bell = false,
    bx = 360,
    by = 250,
    vy = 0,
    turns = 0,
    chain = 0,
    miss = 0,
    shield = 0,
    wings = 0,
    immune = 0,
    armor = 3,
    gun = 0,
    cool = 0,
    blast = 0,
    px = 0,
    py = 0,
    cycle = 0,
    wave = 0,
    owl = full,
    fan = 0,
    score = 0;
  // The owl keeps the opposite half of the sky while a bell is in play.
  let owlX = 360;
  const ox = () => owlX;
  function steer(p: Pt) {
    tx = clamp(p.x, 46, 674);
    ty = clamp(p.y, 424, 802);
  }
  let duo = false,
    x2 = 594,
    y2 = 703,
    owner = 0,
    owlet = false,
    stun = 0,
    arms = 0,
    pass = 0,
    badX = 0,
    chainTTL = 0,
    who = 0,
    read = 0,
    reflected = 0;
  const remove = controls(c, "campanas", ["↻", "◎"]);
  const match = () => call && call.target === face(turns % 3);
  function flip(second = false) {
    if (!bell || cycle > 0 || Math.abs((second ? x2 : x) - bx) > 92 || by > (second ? y2 : y) + 35) return;
    vy = -213;
    cycle = 0.49;
    turns++;
    if (duo) {
      pass = second ? -1 : 1;
      who = second ? 2 : 1;
    }
    for (const a of sparks)
      if (Math.hypot(a.x - bx, a.y - by) < 82) {
        a.y = 1200;
        reflected++;
        score += 120;
      }
    cue("cowbell", bx);
    c.fx.burst(bx, by, "#fffabd", 7);
  }
  function ground() {
    if (cool > 0) {
      queuedBlast = true;
      cue("tick", x, 0.3);
      return;
    }
    queuedBlast = false;
    px = x;
    py = y - 242;
    blast = 0.51;
    cool = 1.45;
    cue("boom", px);
    for (const m of mobs)
      if (m.life && m.ground && Math.hypot(m.x - px, m.y - py) < 110) {
        if (chain >= 2) {
          shield = Math.min(3, shield + 1);
          cue("guard", m.x);
        }
        m.life = 0;
        score += 250;
        c.fx.burst(m.x, m.y, "#ffe060", 12);
      }
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (immune > 0 || call || c.t < 5 || finishHit) return;
    immune = 1.68;
    c.fx.burst(x, y, "#ff745d", 10);
    if (shield && !ram) {
      shield--;
      effect(c, "guard", x, y);
      cue("metal", x);
      return;
    }
    wings = 0;
    cool = 3;
    chain = 0;
    if (ram || !--armor) {
      armor = 3;
      c.hurt(x, y);
    } else {
      effect(c, "guard", x, y);
      cue("metal", x);
    }
  }
  let call: Round | undefined;
  function tune() {
    read = 0;
    tapped = -1;
    stars.length = 0;
    focused = false;
    if (radio && c.progress < c.goal) {
      call = c.round(3);
      // Move the whole rack after two successful catches at one station.
      shift = !call.sides && same >= 2 && call.options.indexOf(call.target) === last ? (count % 2) + 1 : 0;
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    recoil = Math.max(0, recoil - dt);
    if (finale > 0) {
      finale -= dt;
      if (finale <= 1.6 && finale + dt > 1.6) {
        cue("harp", 360);
        c.fx.burst(360, 505, "#fff7b0", 32);
      }
      if (finale <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    if (end === Infinity && c.progress >= c.goal - full && t >= next - 1.45) {
      end = t;
      fan = 1.3;
      cue("swoop", 360);
    }
    if (t >= end && !finishHit) {
      const swing = Math.sin((t - end) * 1.4);
      const goalX = owlet ? (bx < 360 ? 486 : 234) + 66 * swing : 360 + 213 * swing;
      owlX += clamp(goalX - owlX, -dt * 345, dt * 345);
    }
    if (finishHit && echo < 0.86) {
      finishHit = false;
      finale = 2.35;
      sparks.length = mobs.length = stars.length = 0;
      cue("gong", ox(), 0.68);
      c.fx.burst(ox(), bossY, glow, 48);
      return;
    }
    release -= dt;
    broken -= dt;
    music(dt);
    if (queuedBlast && cool <= 0) ground();
    if (tapped >= 0 && call) {
      pass = 0;
      steer({ x: bx, y: 620 });
      if (cloud) {
        cloud = false;
        bell = true;
        badX = 0;
        by = 425;
        vy = 130;
        c.sfx("pop");
      }
      if (turns % 3 !== tapped && cycle <= 0) {
        turns++;
        cycle = 0.115;
        cue("cowbell", bx);
      }
    }
    if (queued && bell && cycle <= 0 && Math.abs(x - bx) < 92) {
      queued = false;
      flip();
    }

    arms -= dt;
    stun -= dt;
    chainTTL -= dt;
    read += dt;
    if (chainTTL < 0) chain = 0;

    if (!c.cruising && t >= end && !cloud && !bell && stun <= 0 && t >= next && !finishHit) {
      owlet = true;
      bell = true;
      by = 470;
      bx = ox() > 360 ? 143 : 577;
      vy = 98;
      turns = 0;
      pass = 0;
      owner = ++count % 2;
      tune();
    }
    immune -= dt;
    gun -= dt;
    cool -= dt;
    blast -= dt;
    cycle -= dt;
    const u = +c.held("right") - +c.held("left");
    if (u && tapped < 0) steer({ x: x + u * 560 * dt, y });
    const r = Math.min(1, (dt * 866) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (!c.cruising && t >= next && !cloud && !bell && t < end - 2) {
      cloud = true;
      by = 382;
      bx = [360, 164, 543, 288, 488][count++ % 5];
      turns = 0;
      pass = 0;
      owner = count % 2;

      who = 0;
      tune();
      badX = count % 2 === 0 ? 720 - bx : 0;
    }
    if (cloud) by = Math.min(call ? 546 : 986, by + dt * 91);
    if (bell) {
      bx = clamp(bx + pass * dt * 198, 61, 659);
      if (bx <= 61 || bx >= 659) pass = 0;
      if (tapped >= 0) {
        vy = 440;
        if (turns % 3 === tapped) by = Math.min(620, by + vy * dt);
      } else if (!call || read >= 4 || vy < 0) {
        vy = Math.min(222, vy + dt * 318);
        by += vy * dt;
      }
      if (by < 260) {
        by = 260;
        vy = 42;
      }
      if (call && tapped < 0) by = clamp(by, 450, 558);
      const second = duo && tapped < 0 && Math.hypot(x2 - bx, y2 - by) < 61;
      if (
        (!call || tapped >= 0) &&
        (tapped < 0 || turns % 3 === tapped) &&
        (second || Math.hypot(x - bx, y - by) < (arms > 0 && match() ? 123 : 61)) &&
        vy > 0
      ) {
        if (call) {
          const ok = !!match();
          freeze = 0.055;
          if (ok) {
            same = last === turns % 3 ? same + 1 : 1;
            last = turns % 3;
          }
          c.answer(ok, bx, by, call.target);
          c.setPrompt({ say: "", sub: ok ? "♫" : "↶" });
          call = undefined;
          tapped = -1;
          queued = false;
          if (ok) {
            chimeWave(bx, by);
            wings = 2;
            shield = Math.min(3, shield + 1);
          }
          if (!ok) {
            broken = 0.85;
            immune = 2.15;
            c.fx.burst(x, y, "#ff7542", 27);
            wings = 0;
            shield = 0;
            cool = 3;
            chain = 0;
            bell = false;
            next = t + 2.1;
            return;
          }
        }
        chain++;
        chainTTL = 7.8;
        if (duo && who && who !== (second ? 2 : 1)) {
          score += 700;
          immune = 3;
        }
        if (owlet) {
          // One shell per bell. Gunfire can clear the sky but never ends the duel.
          if (radio) {
            owl = c.goal - c.progress;
            recoil = 0.64;
            finishHit = owl === 0;
            cue("glass", ox(), 0.48);
            c.fx.burst(ox(), bossY, glow, 16);
          } else stun = 5.3;
          owlet = false;
          wings = 2;
          immune = 2.5;
        }
        if (chain >= 2) {
          wings = 2;
          arms = 7;
        }
        if (turns >= 2) {
          score += Math.min(turns, 3) * 110;
          immune = 1.55;
        }
        armor = Math.min(3, armor + 1);
        score += 100 * Math.min(16, 2 ** chain);
        if (turns % 2) wings = 2;
        else shield = Math.min(3, shield + 1);
        bell = false;
        // Let the streak animation clear the upper row before calling the next bell.
        next = t + 2.65;
        c.fx.burst(x, y, "#fff68c", 14);
      }
    }
    if ((bell || cloud) && by > 885) {
      miss++;
      call = undefined;
      chain = 0;
      bell = cloud = false;
      next = t + 0.8;
    }
    if (t >= wave * 3 + 0.5 && t < end - 2) {
      const a = 101 + ((wave * 5 + l) % 6) * 105;
      const pattern = l === 9 ? [2, 4, 5, 6, 7, 8][wave % 6] : l;
      if (l > 1) mobs.push({ x: a, y: 165, ground: true, life: 1, v: 0, f: 2.4 });
      const size = l === 1 ? 2 : l < 5 ? 3 : l < 8 ? 4 : 5;
      for (let i = 0; i < size; i++) {
        const side = (wave + i) % 2 ? -1 : 1;
        const rank = i - (size - 1) / 2;
        // Stagger the coast patrol, split the jungle V, then cross the two.
        const file = pattern === 2 || pattern === 4 || pattern === 6;
        const dive = pattern === 5 || pattern === 8 || pattern === 10;
        mobs.push({
          x: file ? 360 + (pattern === 2 ? 1 : side) * 254 : 360 + rank * (480 / (size - 1)),
          y: 178 - (file ? i * 102 : dive ? 105 * Math.abs(rank) : 67 * Math.abs(rank)),
          ground: false,
          life: 1,
          v: file ? -128 * (pattern === 2 ? 1 : side) : l === 1 ? 0 : dive ? -rank * 70 : side * 82,
          f: 2.1 + i * 0.32,
        });
      }
      wave++;
    }
    if (gun <= 0) {
      cue(release > 0 ? "zapbig" : "zap", x, 0.3);
      gun = release > 0 ? 0.079 : 0.156;
      stars.push({ x, y: y - 24 });
      if (wings) for (const j of [-1, 1]) stars.push({ x: x + j * 64, y: y - 24 });
      if (duo) stars.push({ x: x2, y: y2 - 24 });
    }
    for (const m of mobs) {
      if (!m.life) continue;
      if (m.f < 1.2 && m.f + dt >= 1.2 && m.y < 600) cue("tick", m.x, 0.32);
      const dive = l >= 5 && !m.ground && m.y > 555;
      m.y += dt * (m.ground ? 99 : dive ? 240 : 151);
      m.x += dt * (m.v + (sky >= 1 && !m.ground ? 114 * Math.sin(m.y * 0.025) : 0));
      if (m.x > 680 || m.x < 40) {
        m.v = m.x > 680 ? -Math.abs(m.v) : Math.abs(m.v);
        m.x = clamp(m.x, 40, 680);
      }
      if ((m.f -= dt) <= 0 && m.y < 711) {
        cue(m.ground ? "whip" : "swish", m.x, 0.32);
        m.f = m.ground ? 1.92 : 3;
        const a = Math.atan2(y - m.y, x - m.x);
        sparks.push({ x: m.x, y: m.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 });
        if (l >= 6 && !m.ground) {
          const angle = l === 6 ? a - 0.56 : a + Math.sin(t * 3);
          sparks.push({ x: m.x, y: m.y, vx: 206 * Math.cos(angle), vy: 206 * Math.sin(angle) });
        }
        if (l >= 4 && m.ground)
          sparks.push({ x: m.x, y: m.y, vx: 180 * Math.cos(a + 0.42), vy: 180 * Math.sin(a + 0.42) });
      }
      if (!m.ground && Math.hypot(m.x - x, m.y - y) < 46) hurt(true);
    }
    if (t >= end && stun <= 0 && (fan -= dt) <= 0) {
      cue("wind", ox());
      volley++;
      fan = 1.94 - 0.048 * l;
      const a = Math.atan2(y - bossY, x - ox());
      if (l >= 9 || (l === 5 && volley % 2))
        for (let h = 0; h < 8; h++)
          sparks.push({ x: ox(), y: bossY, vx: 147 * Math.cos(h * 0.785 + t), vy: 147 * Math.sin(h * 0.785 + t) });
      const rays = l < 4 ? 1 : l < 7 ? 2 : 3;
      for (let i = -rays; i <= rays; i++)
        sparks.push({ x: ox(), y: bossY, vx: 212 * Math.cos(a + 0.31 * i), vy: 212 * Math.sin(a + 0.31 * i) });
    }
    for (const s of stars) {
      s.y -= dt * 944;
      if (call && s.y < 380 && Math.abs(155 + 205 * Math.round((s.x - 155) / 205) - s.x) < 75) {
        s.y = -99;
        continue;
      }
      if (cloud && badX && Math.hypot(s.x - badX, s.y - by) < 63) {
        mobs.push({ x: badX, y: by, ground: false, life: 2, v: -99, f: 0.44 });
        badX = 0;
        s.y = -99;
      }
      if (cloud && Math.hypot(s.x - bx, s.y - by) < 62) {
        cloud = false;
        bell = true;
        badX = 0;
        vy = 133;
        s.y = -99;
        c.sfx("pop");
      }
      for (const m of mobs)
        if (!m.ground && m.life && Math.hypot(s.x - m.x, s.y - m.y) < 36) {
          m.life = 0;
          s.y = -99;
          score += 35;
          cue("flap", m.x);
          c.fx.burst(m.x, m.y, "#ffc382", 7);
        }
      if (!radio && t >= end && stun > 0 && Math.hypot(s.x - ox(), s.y - bossY) < 81) {
        s.y = -99;
        cue("hand", ox(), 0.36);
        c.fx.burst(ox(), 303, "white", 3);
        if (!--owl) {
          finale = 1.05;
          sparks.length = 0;
          c.fx.burst(ox(), 303, glow, 52);
          cue("gong", ox(), 0.7);
          return;
        }
      }
    }
    for (const b of sparks) {
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      if (Math.hypot(b.x - x, b.y - y) < 28 || (duo && Math.hypot(b.x - x2, b.y - y2) < 28)) {
        hurt();
        b.y = 1200;
      }
    }
    retain(mobs, (m) => m.life > 0 && m.y < 1000);
    retain(stars, (s) => s.y > 170);
    retain(sparks, (s) => s.y < 1000 && s.x > 0 && s.x < 720 && s.y > 150);
  }
  function solve() {
    let dest = 360 + 232 * Math.sin(t * 1.1),
      h = 706;
    if (call && read >= 4 && tapped < 0) selectFace(call.target);
    if (t >= end && !bell && !cloud) dest = 360 + 213 * Math.sin((t - end + 0.36) * 1.4);
    else if (cloud || bell) {
      dest = bx;

      h = 545;
    } else {
      const m = mobs.find((m) => m.ground && m.y > 272 && m.y < 620);
      if (m) {
        dest = m.x;
        h = m.y + 242;
        if (Math.hypot(x - m.x, y - 242 - m.y) < 78) ground();
      }
    }
    if (t >= end)
      for (const b of sparks)
        if (Math.hypot(b.x - x, b.y - y) < 90) {
          dest = x + (x > 360 ? -135 : 135);
          break;
        }
    steer({ x: dest, y: h });
  }
  function selectFace(word: Round["target"]) {
    if (!call || tapped >= 0) return;
    tapped = (call.options.indexOf(word) + shift) % 3;
    focused = true;
    queued = false;
  }
  navigate(c, selectFace, selectFace);
  function catchBell() {
    if (call && focused) selectFace(face(turns % 3));
    else ground();
  }
  function juggle() {
    if (call) {
      if (tapped >= 0) return;
      if (focused) turns++;
      focused = true;
      cycle = 0.25;
      if (cloud) { cloud = false; bell = true; badX = 0; }
      vy = -175;
      by = Math.max(470, by);
      cue("cowbell", bx);
      c.fx.burst(bx, by, "#fffabd", 7);
      return;
    }
    if (radio && !bell) {
      // A spin between calls sweeps sparks into the note meter.
      if (cycle > 0) { cue("tick", x, 0.3); return; }
      cycle = 0.55;
      cue("swish", x);
      for (const b of sparks) if (Math.hypot(x - b.x, y - b.y) < 146) {
        notes.push({ x: b.x, y: b.y, life: 2 });
        b.y = 1200;
        reflected++;
      }
      return;
    }
    tapped = -1;
    if (!bell || cycle > 0 || Math.abs((duo && owner ? x2 : x) - bx) > 92) {
      queued = true;
      cue("tick", x, 0.3);
      if (bell || cloud) steer({ x: bx, y: 695 });
      return;
    }
    flip(duo && !!owner);
  }
  function draw(g: G) {
    const skyColor = g.createLinearGradient(0, 0, 0, 990);
    skyColor.addColorStop(0, horizon);
    skyColor.addColorStop(1, "#163746");
    g.fillStyle = skyColor;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, 0, { rise: Math.min(1, t / Math.max(20, end)) });
    if (painted) for (let i = 0; i < more(7); i++) {
      const h = ((t * (52 + (i % 3) * 40) + i * 317) % 1240) - 110, u = i > 6 ? across(i * 317) : i % 2 ? 60 + Math.sin(i) * 90 : 660 + Math.sin(i) * 90;
      art(g, "cloudy", u, h, 190 + (i % 3) * 60, { wide: true, alpha: 0.55, flip: i % 2 > 0 });
    }
    for (let i = 0; !painted && i < more(26); i++) {
      const d = i % 3,
        h = ((t * (65 + d * 44) + i * 317) % 1220) - 90;
      const u = i > 25 ? across(i * 317) : i % 2 ? 70 + Math.sin(i) * 123 : 650 + Math.sin(i) * 126;
      oval(g, u, h, 159 - d * 22, 58, "#e6edff13");
      oval(g, u + 37, h - 36, 91 - d * 16, 57, "#ffefff1a");
    }
    for (let i = 0; i < (stage.wide ? 14 : 6); i++) {
      const u = i < 6 ? (i % 2 ? 658 : 62) : i % 2 ? Math.min(stage.r - 50, 790 + (i % 3) * 90) : stage.l + 60 + (i % 3) * 65,
        v = ((i * 277 + t * 191) % 1600) - 204;
      if (art(g, landmark, u, v + 60, 155, { alpha: 0.72, wide: true })) continue;
      slab(g, u - 41, v, 82, 171, "#17273e", 8);
      for (let k = 0; k < 3; k++) slab(g, u - 29 + k * 22, v + 18, 12, 47, glow, 5);
      g.fillStyle = sky % 2 ? "#bd6272" : "#537a9e";
      g.beginPath();
      g.moveTo(u - 57, v + 5);
      g.lineTo(u, v - 87);
      g.lineTo(u + 57, v + 5);
      g.fill();
      oval(g, u, v - 87, 7, 7, glow);
    }
    if (finale > 0) {
      const p = 1 - finale / 2.35;
      const lift = Math.min(1, p * 1.6);
      art(g, Math.sin(finale * 14) > 0 ? "owlred1" : "owlred2", ox() + (ox() > 360 ? 1 : -1) * 940 * lift * lift, bossY - 178 * lift, 198 - lift * 110, { rot: 1.7 * lift });
      for (let i = 0; i < full; i++) {
        const angle = i * 2 * Math.PI / full + p * 4;
        art(g, "bell", 360 + 246 * Math.cos(angle) * lift, 505 + 187 * Math.sin(angle) * lift, 93, { rot: Math.sin(angle) * 0.52 });
      }
      art(g, "beeplane", x + (360 - x) * lift, y + (505 - y) * lift, 110 + 94 * lift, { rot: Math.sin(p * 6.28) * 0.48 });
      for (let j = 0; j < 3; j++) ring(g, 360, 505, (p * 860 + j * 90) % 690, glow);
      return;
    }
    g.save();
    g.beginPath();
    const ceiling = call ? 384 : 213;
    g.rect(stage.l, ceiling, stage.r - stage.l, stage.b - ceiling);
    g.clip();
    if (echo > 0)
      for (let k = 0; k < 5; k++) {
        const r = (1.46 - echo) * (harmony?695:524);
        if (r > k * 31) ring(g, ex, ey, r - k * 31, k % 2 ? glow + "81" : glow);
      }
    if (broken > 0)
      for (let j = 0; j < 8; j++)
        line(g, x, y, x + 185 * broken * Math.cos(j * 0.785), y + 185 * broken * Math.sin(j * 0.785), "#ff6952", 8);
    for (const a of notes) {
      token(g,32,a.x,a.y,43,Math.sin(t*6)*.34);
      oval(g, a.x, a.y, 14, 10, glow);
      line(g, a.x + 11, a.y, a.x + 11, a.y - 33, glow, 6);
      line(g, a.x + 11, a.y - 33, a.x + 26, a.y - 25, glow, 6);
    }
    // Enemies enter from behind the instrument strip, never through the prompt.
    g.save();
    g.beginPath();
    g.rect(stage.l, 211, stage.r - stage.l, stage.b - 211);
    g.clip();
    for (const m of mobs) {
      if (m.f < 1.2 && m.y < 711) ring(g, m.x, m.y, 47 + m.f * 14, "#ffac64", 1 - m.f / 1.2);
      const wing = Math.sin(t * 14) > 0;
      const body = wing && flyer === "owlred1" ? "owlred2" : flyer;
      if(m.ground)plinth(g,m.x-46,m.y+16,92,20,3,12);
      if (art(g, m.ground ? turret : body, m.x, m.y, m.ground ? 88 : 72, { rot: m.ground ? 0 : m.v * 0.0018, flip: m.v < 0 })) continue;
      if (m.ground) {
        slab(g, m.x - 36, m.y - 34, 72, 68, "#472942", 16);
        label(g, "✹", m.x, m.y, 48, "#ff887a");
      } else {
        for (const j of [-1, 1]) oval(g, m.x + 22 * j, m.y + 11 * Math.sin(t * 15), 18, 21, "#ffb6bd");
        oval(g, m.x, m.y, 17, 29, "#722d63");
        oval(g, m.x, m.y + 7, 7, 7, "#ffc08a");
      }
    }
    g.restore();
    if (t >= end) {
      const a = ox() + recoil * Math.sin(t * 39) * 17;
      if (fan < 1.2) ring(g, a, bossY, 88 + 13 * fan, "#ffbe66", 1 - fan / 1.2);
      art(g, Math.sin(t * 7) > 0 ? "owlred1" : "owlred2", a, bossY, 160 + recoil * 30, { rot: Math.cos(t * 5) * 0.13 });
      for (let i = 0; i < owl; i++) {
        const angle = i * Math.PI * 2 / full + t;
        art(g, "crystal", a + 102 * Math.cos(angle), bossY + 75 * Math.sin(angle), 37);
      }
    }
    if (cloud && badX && !art(g, "cloudy", badX, by + 6, 172, { wide: true, alpha: 0.95 })) for (let j = -1; j <= 1; j++) oval(g, badX + j * 40, by + 16 * Math.abs(j), 42, 39, "#dedbf6");
    if (cloud && !art(g, "cloudy", bx, by + 6, 178, { wide: true })) for (let j = -1; j <= 1; j++) oval(g, bx + j * 41, by + 17 * Math.abs(j), 44, 39, "#fff7ed");

    if (duo && !art(g, "biplane", x2, y2, 92)) {
      oval(g, x2, y2, 39, 27, "#ff94bf");
      oval(g, x2, y2, 17, 38, "#ef528d");
    }
    if (!call && cycle > 0) ring(g, x, y, 146, glow, cycle / 0.55);
    if (arms > 0) ring(g, x, y, 114, "#ffec91");
    for (const s of stars) line(g, s.x, s.y, s.x, s.y + 27, "#bafffd", 8);
    if (cool <= 0) ring(g, x, y - 242, 67, "#fff9");
    if (blast > 0) ring(g, px, py, 110 * (1 - blast / 0.51), "#ffdf66");
    if (bell) {
      const color = turns % 2 ? "#ffe467" : "#93eaff";
      if (token(g,32,bx,by,123,.31*Math.sin(t*9))||art(g, "bell", bx, by, 116, { rot: 0.16 * Math.sin(t * 9) })) ring(g, bx, by, 64, color);
      else {
      oval(g, bx, by + 35, 12, 16, "#582646");
      oval(g, bx, by, 39, 46, color);
      slab(g, bx - 52, by + 19, 104, 17, color, 8);
      }
      label(g, ["◆", "●", "▲"][turns % 3], bx, by, 37, "#4a2757");
    }
    for (const s of sparks) {
      oval(g, s.x, s.y, 14, 14, "#cf3043");
      oval(g, s.x, s.y, 8, 8, "#fff486");
    }
    if (wings) for (const j of [-1, 1]) oval(g, x + 64 * j, y, 13, 22, "#ffde68");
    if (!token(g,31,x,y,158) && !art(g, "beeplane", x, y, 112)) {
    for (const j of [-1, 1]) oval(g, x + 26 * j, y + 14 * Math.sin(t * 21), 26, 24, "#e2f9ff");
    oval(g, x, y, 25, 38, duo ? "#4ed9ff" : "#ffcb45");
    slab(g, x - 22, y - 16, 44, 23, "#213c57", 10);
    }
    if (shield || immune > 0) ring(g, x, y, 59, "#acfbff");
    g.restore();
    slab(g, 10, 159, 700, 55, "#1d394a", 18);
    for (let i = 0; i < 3; i++) slab(g, 45 + 38 * i, 174, 31, 20, i < armor ? glow : "#35436a", 5);
    for (let i = 0; i < 5; i++) oval(g, 307 + 26 * i, 821, 8, 8, release > 0 || i < noteCount % 5 ? glow : "#1d2c48");
    label(g, "×" + chain + "   " + score, 355, 186);
    label(g, "◇ " + shield, 503, 186);
    slab(g, 569, 159, 140, 55, "#233351", 19);
    oval(g, 616, 184, 13, 19, "#92ecff");
    oval(g, 647, 184, 13, 19, duo ? "#ff9ab4" : "#677787");
    label(g, duo ? "−" : "+", 683, 183, 28);
    if (call)
      call.options.forEach((_, i) => {
        const w = face(i);
        const a = 155 + 205 * i,
          b = 302;
        ring(g, a, b, 66, focused && i === turns % 3 ? "#fff481" : "#193957", 1);
        c.item(g, w, call!.mode, a, b, 108, { box: 158, hl: +(c.hintOn && w === call!.target) });
        if (focused && i === turns % 3) label(g, "▼", a, b + 82, 29, "#fff481");
      });
  }
  onSurge(c, () => {
    shield = 3;
    wings = 2;
    armor = 3;
  });
  return {
    draw,
    update,
    solve,
    act: juggle,
    destroy: remove,
    dir(d: string) {
      if (d === "up") juggle();
      else if (d === "down") catchBell();
      else {
        if (tapped >= 0) return;
        steer({ x: tx + (d === "right" ? 29 : -29), y: ty });
      }
    },
    down(p: Pt) {
      if (p.x > 568 && p.y < 217) {
        duo = !duo;
        return;
      }
      if (duo && p.y < 841 && p.x > 360) {
        x2 = p.x;
        y2 = clamp(p.y, 424, 802);
        return;
      }
      if (p.y > 841) {
        if (!radio && duo && p.x > 530) {
          flip(true);
          return;
        }
        if (p.x < 360) juggle();
        else catchBell();
      } else steer(p);
    },
    move(p: Pt) {
      if (duo && p.x > 360 && p.y < 841) {
        x2 = p.x;
        y2 = clamp(p.y, 424, 802);
      } else if (c.ptr.down && p.y < 841) steer(p);
    },
    dbg: () => ({
      x,
      tx,
      ty,
      by,
      end,
      cycle,
      sparks,
      read,
      live: !!call,
      t,
      y,
      turns, shift, tapped, focused,
      duo,
      x2,
      bx,
      who,
      pass,
      stun,
      arms,
      reflected,
      bell,
      cloud,
      miss,
      vy,
      cool,
      wings,
      shield,
      chain,
      score,
      owl,
    }),
  };
}
