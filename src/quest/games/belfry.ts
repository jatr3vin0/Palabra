import { navigate } from "./listening";
import { controls } from "./padStart";
// CONTRACT fixed: [] swappable: [three bell faces]
import { onSurge } from "./surge";
import { guided } from "./coach";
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
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    end = 29 + Math.floor(l / 3) * 2,
    full = 43 + 3 * l;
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
  const ox = () => 360 + 213 * Math.sin((t - end) * 1.4);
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
  const match = () => call && call.target === call.options[turns % 3];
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
    c.sfx("flip");
    c.fx.burst(bx, by, "#fffabd", 7);
  }
  function ground() {
    if (cool > 0) return;
    px = x;
    py = y - 242;
    blast = 0.51;
    cool = 1.45;
    c.sfx("jump");
    for (const m of mobs)
      if (m.ground && Math.hypot(m.x - px, m.y - py) < 110) {
        if (chain >= 2) {
          shield = Math.min(3, shield + 1);
          c.sfx("good");
        }
        m.life = 0;
        score += 250;
        c.fx.burst(m.x, m.y, "#ffe060", 12);
      }
  }
  function hurt() {
    if (immune > 0) return;
    immune = 1.68;
    c.fx.burst(x, y, "#ff745d", 10);
    if (shield) {
      shield--;
      return;
    }
    wings = 0;
    cool = 3;
    chain = 0;
    if (!--armor) {
      armor = 3;
      c.hurt(x, y);
    } else c.sfx("bad");
  }
  let call: Round | undefined;
  function tune() {
    read = 0;
    if (radio && c.progress < c.goal) call = c.round(3);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    arms -= dt;
    stun -= dt;
    chainTTL -= dt;
    read += dt;
    if (chainTTL < 0) chain = 0;

    if (t >= end && !cloud && !bell && stun <= 0 && t >= next) {
      owlet = true;
      bell = true;
      by = 345;
      bx = ox() + (count % 2 ? 82 : -82);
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
    if (u) steer({ x: x + u * 560 * dt, y });
    const r = Math.min(1, (dt * 866) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (t >= next && !cloud && !bell && t < end - 2) {
      cloud = true;
      by = 248;
      bx = [360, 164, 543, 288, 488][count++ % 5];
      turns = 0;
      pass = 0;
      owner = count % 2;

      who = 0;
      tune();
      badX = count % 2 === 0 ? 720 - bx : 0;
    }
    if (cloud) by += dt * 91;
    if (bell) {
      bx = clamp(bx + pass * dt * 198, 61, 659);
      if (bx <= 61 || bx >= 659) pass = 0;
      if (!call || read >= 3.2 || vy < 0) {
        vy = Math.min(222, vy + dt * 318);
        by += vy * dt;
      }
      if (by < 260) {
        by = 260;
        vy = 42;
      }
      const second = duo && Math.hypot(x2 - bx, y2 - by) < 61;
      if ((second || Math.hypot(x - bx, y - by) < (arms > 0 && match() ? 123 : 61)) && vy > 0) {
        if (call) {
          const ok = !!match();
          c.answer(ok, bx, by);
          call = undefined;
          if (ok) {
            wings = 2;
            shield = Math.min(3, shield + 1);
          }
          if (!ok) {
            wings = 0;
            shield = 0;
            cool = 3;
            chain = 0;
            bell = false;
            next = t + 1.45;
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
          stun = !radio || c.progress >= c.goal ? 5.3 : 0;
          owlet = false;
          wings = 2;
          immune = 2.5;
        }
        if (chain >= 2) {
          wings = 2;
          arms = 7;
        }
        if (turns >= 2) {
          score += turns * 110;
          immune = 1.55;
        }
        armor = Math.min(3, armor + 1);
        score += 100 * Math.min(16, 2 ** chain);
        if (turns % 2) wings = 2;
        else shield = Math.min(3, shield + 1);
        bell = false;
        next = t + 1.19;
        c.sfx("good");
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
      mobs.push({ x: a, y: 165, ground: true, life: 1, v: 0, f: 1.3 });
      for (let i = 0; i < 3; i++)
        mobs.push({
          x: i * 195 + 151,
          y: 120 - i * 76,
          ground: false,
          life: 1,
          v: 108 * (wave % 2 ? -1 : 1),
          f: 1.9 + i * 0.4,
        });
      wave++;
    }
    if (gun <= 0) {
      gun = 0.156;
      stars.push({ x, y: y - 24 });
      if (wings && !(bell && match())) for (const j of [-1, 1]) stars.push({ x: x + j * 64, y: y - 24 });
      if (duo) stars.push({ x: x2, y: y2 - 24 });
    }
    for (const m of mobs) {
      m.y += dt * (m.ground ? 99 : 171);
      m.x += dt * m.v;
      if (m.x > 680 || m.x < 40) m.v *= -1;
      if ((m.f -= dt) <= 0 && m.y < 711) {
        m.f = m.ground ? 1.92 : 3;
        const a = Math.atan2(y - m.y, x - m.x);
        sparks.push({ x: m.x, y: m.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 });
      }
      if (!m.ground && Math.hypot(m.x - x, m.y - y) < 46) hurt();
    }
    if (t >= end && stun <= 0 && (fan -= dt) <= 0) {
      fan = 1.12 - 0.024 * l;
      const a = Math.atan2(y - 303, x - ox());
      for (let i = -3; i <= 3; i++)
        sparks.push({ x: ox(), y: 303, vx: 212 * Math.cos(a + 0.31 * i), vy: 212 * Math.sin(a + 0.31 * i) });
    }
    for (const s of stars) {
      s.y -= dt * 944;
      if (call && s.y < 330 && [155, 360, 565].some((a) => Math.abs(a - s.x) < 65)) {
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
          c.fx.burst(m.x, m.y, "#ffc382", 7);
        }
      if (t >= end && stun > 0 && Math.hypot(s.x - ox(), s.y - 303) < 81) {
        s.y = -99;
        c.fx.burst(ox(), 303, "white", 3);
        if (!--owl) {
          c.finish(c.progress >= c.goal);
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
    if (t >= end && !bell && !cloud) dest = 360 + 213 * Math.sin((t - end + 0.36) * 1.4);
    else if (cloud || bell) {
      dest = bx;
      if (bell && call && !match() && read > 1) flip();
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
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    steer({ x: bx, y: 545 });
    if (turns % 3 !== i && read > 0.4) flip();
  });
  function draw(g: G) {
    g.fillStyle = "#479776";
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 22; i++) {
      const a = (i * 193) % 720,
        b = ((t * 99 + i * 367) % 1188) - 92;
      oval(g, a, b, 69, 88, "#357368");
      oval(g, a, b - 15, 58, 78, "#65b678");
      oval(g, a - 15, b - 46, 28, 31, "#89cb72");
    }
    for (const m of mobs) {
      if (m.ground) {
        slab(g, m.x - 36, m.y - 34, 72, 68, "#472942", 16);
        label(g, "✹", m.x, m.y, 48, "#ff887a");
      } else {
        for (const j of [-1, 1]) oval(g, m.x + 22 * j, m.y + 11 * Math.sin(t * 15), 18, 21, "#ffb6bd");
        oval(g, m.x, m.y, 17, 29, "#722d63");
        oval(g, m.x, m.y + 7, 7, 7, "#ffc08a");
      }
    }
    if (t >= end) {
      const a = ox();
      for (const j of [-1, 1]) oval(g, a + j * 81, 305 + 19 * Math.sin(t * 7), 54, 40, "#58395d");
      oval(g, a, 309, 87, 84, "#913d63");
      for (const j of [-1, 1]) {
        oval(g, a + 32 * j, 295, 30, 34, "#ffdf88");
        oval(g, a + 32 * j, 301, 15, 21, "#2e2134");
      }
      oval(g, a, 336, 13, 20, "#ff8d41");
      slab(g, a - 75, 383, (150 * owl) / full, 10, "#ffdb75", 4);
    }
    if (cloud && badX) for (let j = -1; j <= 1; j++) oval(g, badX + j * 40, by + 16 * Math.abs(j), 42, 39, "#dedbf6");
    if (t >= end) {
      for (const j of [-1, 1]) label(g, stun > 0 ? "✧" : "♢", ox() + j * 100, 316, 48, "#fff679");
    }
    if (cloud) for (let j = -1; j <= 1; j++) oval(g, bx + j * 41, by + 17 * Math.abs(j), 44, 39, "#fff7ed");

    if (duo) {
      oval(g, x2, y2, 39, 27, "#ff94bf");
      oval(g, x2, y2, 17, 38, "#ef528d");
    }
    if (arms > 0) ring(g, x, y, 114, "#ffec91");
    for (const s of stars) line(g, s.x, s.y, s.x, s.y + 27, "#bafffd", 8);
    if (cool <= 0) ring(g, x, y - 242, 67, "#fff9");
    if (blast > 0) ring(g, px, py, 110 * (1 - blast / 0.51), "#ffdf66");
    if (bell) {
      const color = turns % 2 ? "#ffe467" : "#93eaff";
      oval(g, bx, by + 35, 12, 16, "#582646");
      oval(g, bx, by, 39, 46, color);
      slab(g, bx - 52, by + 19, 104, 17, color, 8);
      label(g, ["◆", "●", "▲"][turns % 3], bx, by, 37, "#4a2757");
    }
    for (const s of sparks) {
      oval(g, s.x, s.y, 14, 14, "#cf3043");
      oval(g, s.x, s.y, 8, 8, "#fff486");
    }
    for (const j of [-1, 1]) {
      oval(g, x + 26 * j, y + 14 * Math.sin(t * 21), 26, 24, "#e2f9ff");
      if (wings) oval(g, x + 64 * j, y, 13, 22, "#ffde68");
    }
    oval(g, x, y, 25, 38, duo ? "#4ed9ff" : "#ffcb45");
    slab(g, x - 22, y - 16, 44, 23, "#213c57", 10);
    if (shield || immune > 0) ring(g, x, y, 59, "#acfbff");
    slab(g, 10, 159, 700, 55, "#1d394a", 18);
    label(g, "♥ ".repeat(armor), 112, 186, 24, "#ff9580");
    label(g, "×" + chain + "   " + score, 355, 186);
    label(g, "◇ " + shield, 503, 186);
    slab(g, 569, 159, 140, 95, "#233351", 19);
    label(g, duo ? (owner ? "ROSA" : "AZUL") : "2P +", 640, 206, 28, duo && owner ? "#ff9ab4" : "#92ecff");
    if (call)
      call.options.forEach((w, i) => {
        const a = 155 + 205 * i,
          b = 257;
        ring(g, a, b, 57, i === turns % 3 ? "#fff481" : "#193957", 1);
        c.item(g, w, call!.mode, a, b, 91, { hl: +(c.hintOn && w === call!.target) });
        if (i === turns % 3) label(g, "▼", a, b + 70, 29, "#fff481");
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
    act: () => flip(),
    destroy: remove,
    dir(d: string) {
      if (d === "up") flip(duo && !!owner);
      else if (d === "down") ground();
      else steer({ x: tx + (d === "right" ? 29 : -29), y: ty });
    },
    down(p: Pt) {
      if (p.x > 568 && p.y < 255) {
        duo = !duo;
        return;
      }
      if (duo && p.y < 841 && p.x > 360) {
        x2 = p.x;
        y2 = clamp(p.y, 424, 802);
        return;
      }
      if (p.y > 841) {
        if (duo && p.x > 530) {
          flip(true);
          return;
        }
        if (p.x < 360) flip();
        else ground();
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
      turns,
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
