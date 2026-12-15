import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided, cue } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { line, oval, slab, ring, retain, type G } from "./field";
function label(g: G, s: string, x: number, y: number, n = 28, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + n + "px system-ui";
  g.fillText(s, x, y);
}

export const rayo: GameDef = {
  id: "rayo",
  mechanic: "vertical-shooter-spread",
  name: { es: "Rayo Violeta", en: "Violet Lightning" },
  theme: "night",
  goal: 3,
  icon: "⚡",
  howto: {
    es: "Atrapa la mejora indicada, cambia de disparo y destruye tres núcleos.",
    en: "Catch the named upgrade, switch guns and destroy three cores.",
  },
  make: (c) => guided(c, "rayo", () => siege(c, true)),
};
type Foe = Pt & { badge?: number; hp: number; ground: boolean; vx: number; delay: number };
type Bolt = Pt & { vx: number; vy: number };
export function siege(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    arrival = 28 + Math.floor(l / 3) * 2;
  const foes: Foe[] = [],
    bolts: Bolt[] = [],
    shots: Bolt[] = [],
    hp = [25 + l, 25 + l, 54 + l * 2];
  let t = 0,
    x = 360,
    y = 747,
    tx = x,
    ty = y,
    immune = 0,
    hull = 3,
    charges = 2,
    flash = 0,
    beam = false,
    gun = 0,
    rank = 0,
    wave = 0,
    attack = 0,
    salvo = 0,
    kills = 0;
  const core = () => !hp[0] && !hp[1];
  const pos = (i: number) => 360 + Math.sin((t - arrival) * (i === 2 ? 1.24 : 0.75)) * 113 + [-157, 157, 0][i];
  const interval = 1.6 - l * 0.065,
    sites = [T.fairyShop, T.fairyHome, T.fairyWorks],
    secret = l % 3;
  type Medal = Pt & { kind: number; i: number };
  const medals: Medal[] = [],
    blocks = [true, true, true];
  let signal: Round | undefined,
    order: Round | undefined,
    combo = 0,
    lapse = 0,
    fairy = 0,
    town = 0,
    warning = false,
    parry = 0,
    points = 0;
  const current = () =>
    core() ? 2 : order && hp[order.options.indexOf(order.target)] ? order.options.indexOf(order.target) : hp[0] ? 0 : 1;
  const vulnerable = (a: Foe) => !a.ground || !signal || signal.options[a.badge ?? 0] === signal.target;
  function switchGun() {
    beam = !beam;
    c.sfx("flip");
  }
  function pulse() {
    if (charges && flash <= 0) {
      charges--;
      flash = 0.78;
      immune = 1.3;
      parry = bolts.filter((b) => Math.hypot(x - b.x, y - b.y) < 95).length;
      if (parry) {
        hull = 3;
        c.extraCoins += parry;
      }
      bolts.length = 0;
      for (const a of foes) if (vulnerable(a)) a.hp -= 4;
      c.sfx("jump");
    }
  }
  function hurt() {
    if (immune > 0) return;
    immune = 1.6;
    c.fx.burst(x, y, "#ff705f", 12);
    rank = Math.max(0, rank - 1);
    if (!--hull) {
      hull = 3;
      rank = 0;
      medals.push({ kind: 2, x, y: y - 360, i: wave % 2 });
      c.hurt(x, y);
    } else c.sfx("bad");
  }
  function aim(a: number, b: number, d: number) {
    const angle = Math.atan2(y - b, x - a) + d;
    bolts.push({ x: a, y: b, vx: 218 * Math.cos(angle), vy: 218 * Math.sin(angle) });
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 40, 680);
    ty = clamp(p.y, 433, 806);
  }
  let crate: Round | undefined,
    age = 0,
    next = 1,
    cx = 0,
    cy = 0,
    idx = 0;
  function cargo(dt: number) {
    if (!radio) return;
    if (!crate && t >= next && c.progress < c.goal && t < arrival) {
      crate = signal = c.round(2);
      age = 0;
      cx = wave % 2 ? 215 : 505;
    }
    if (!crate) return;
    if (age < 0.98 && age + dt >= 0.98) c.say(crate.options[0] === crate.target ? T.powerRed : T.powerBlue);
    age += dt;
    cy = 234 + Math.min(age, 1.4) * 199 + Math.max(0, age - 1.4) * 73;
    idx = Math.floor(Math.max(0, age - 1.4) / interval) % 2;
    if (cy > 865) {
      crate = undefined;
      next = t + 0.8;
      return;
    }
    if (age < 1.4 || Math.hypot(cx - x, cy - y) > 61) return;
    const w = crate.target,
      ok = w === crate.options[idx];
    c.answer(ok, x, y, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    beam = idx === 1;
    if (ok) {
      rank = 2;
      charges++;
      hull = 3;
      immune = 1.45;
    } else {
      rank = 0;
      aim(cx, cy - 250, 0);
    }
    crate = undefined;
    next = t + 1.35;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    immune -= dt;
    flash -= dt;
    gun -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if (u || v) steer({ x: x + u * 567 * dt, y: y + v * 567 * dt });
    const r = Math.min(1, (dt * 840) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    cargo(dt);
    if (radio && t >= arrival && !order) {
      crate = undefined;
      cue(c, "Shoot the matching core");
      order = c.round(2);
    }
    if (t >= arrival - 2 && !warning) {
      warning = true;
      if (radio) c.say(T.bombAlert);
    }
    if (t >= 10 && !town && radio) {
      town = 181;
      c.say(sites[secret]);
    }
    if (town) town += dt * 83;
    lapse -= dt;
    fairy -= dt;
    if (lapse <= 0) combo = 0;
    for (const a of medals) {
      a.y += dt * 119;
      a.i = a.kind === 2 ? Math.floor(t) % 2 : a.i;
      if (Math.hypot(a.x - x, a.y - y) > 51) continue;
      a.y = 1100;
      const ok = signal && signal.options[a.i] === signal.target;
      if (a.kind === 1) charges++;
      else if (a.kind === 2) rank = ok ? 2 : 1;
      else if (a.kind === 3) {
        fairy = 7;
        immune = 3;
      } else {
        combo++;
        lapse = ok ? 9 : 5;
        points += combo * (ok ? 200 : 100);
        c.extraCoins += ok ? 2 : 1;
      }
      c.sfx("tick");
    }
    retain(medals, (a) => a.y < 875);
    if (c.over) return;
    if (t < arrival - 3 && t > wave * 3.45 + 0.6) {
      const a = (wave * 3 + l) % 5;
      foes.push({ x: 88 + a * 135, y: 121, hp: 6, badge: wave % 2, ground: true, vx: 0, delay: 1.4 });
      for (let i = 0; i < 3 + (l > 5 ? 1 : 0); i++)
        foes.push({
          x: 92 + i * 164,
          y: 141 - i * 69,
          hp: 2,
          ground: false,
          vx: 90 * (wave % 2 ? 1 : -1),
          delay: 2 + i * 0.2,
        });
      wave++;
    }
    if (t >= arrival && (attack -= dt) <= 0) {
      attack = core() ? 0.84 : 1.17;
      salvo++;
      for (let j = 0; j < 3; j++)
        if (hp[j] && (j !== 2 || core())) {
          const a = pos(j);
          if (salvo % 2) for (let k = -1; k <= 1; k++) aim(a, 335, k * 0.25);
          else for (let k = -4; k <= 4; k++) bolts.push({ x: a, y: 335, vx: k * 79, vy: 240 - 18 * Math.abs(k) });
        }
    }
    for (const a of foes) {
      a.y += dt * (a.ground ? 116 : 187);
      a.x += dt * a.vx;
      if (a.x < 39 || a.x > 681) a.vx *= -1;
      if ((a.delay -= dt) <= 0 && a.y < 722) {
        a.delay = 1.54;
        aim(a.x, a.y, 0);
      }
      if (!a.ground && Math.hypot(x - a.x, y - a.y) < 46) hurt();
    }
    if (gun <= 0) {
      gun = beam ? 0.068 : 0.16;
      const n = beam ? 0 : 2 + rank;
      for (let j = -n; j <= n; j++) shots.push({ x, y: y - 22, vx: j * 232, vy: -992 });
    }
    for (const s of shots) {
      if (town && Math.abs(s.y - town) < 33)
        for (let j = 0; j < 3; j++)
          if (blocks[j] && Math.abs(s.x - 120 - 240 * j) < 72) {
            blocks[j] = false;
            s.y = -99;
            if (j === secret) medals.push({ x: 120 + 240 * j, y: town, i: j, kind: 3 });
          }
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      for (const a of foes)
        if (a.hp > 0 && Math.hypot(s.x - a.x, s.y - a.y) < 38) {
          s.y = -99;
          if (!vulnerable(a)) break;
          if ((a.hp -= beam && rank ? 2 : 1) <= 0) {
            c.fx.burst(a.x, a.y, "#ffba34", 9);
            c.sfx("pop");
            if (a.ground) medals.push({ x: a.x, y: a.y, i: a.badge ?? 0, kind: 0 });
            if ((kills + 1) % 9 === 0) medals.push({ x: a.x, y: a.y, i: 0, kind: 1 });
            if (++kills % 6 === 0) rank = Math.min(2, rank + 1);
          }
          break;
        }
      if (t >= arrival && Math.abs(s.y - 308) < 37)
        for (let j = 0; j < 3; j++) {
          if (!hp[j] || (radio && j !== current()) || (j === 2 && !core()) || Math.abs(s.x - pos(j)) > 39) continue;
          hp[j] = Math.max(0, hp[j] - (beam && rank === 2 ? 2 : 1));
          s.y = 0;
          c.fx.burst(pos(j), 308, "#79fcff", hp[j] ? 2 : 20);
          if (!hp[j]) {
            c.sfx("good");
            if (order && j !== 2) c.say(order.options[1 - j].es);
          }
          if (!hp[2]) {
            c.finish(true);
            return;
          }
          break;
        }
    }
    for (const s of bolts) {
      if (fairy > 0 && Math.hypot(s.x - x, s.y - y) < 82) {
        s.y = 1200;
        fairy -= 1.2;
        continue;
      }
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      if (Math.hypot(s.x - x, s.y - y) < 27) {
        hurt();
        s.y = 1050;
      }
    }
    retain(foes, (a) => a.hp > 0 && a.y < 982);
    retain(shots, (a) => a.y > 160 && a.x > 0 && a.x < 720);
    retain(bolts, (a) => a.y < 1000 && a.y > 120 && a.x > 0 && a.x < 720);
  }
  function solve() {
    if (c.over) return;
    if (t >= arrival !== beam) switchGun();
    if (crate) {
      const now = age >= 1.4 && crate.target === crate.options[idx];
      steer({ x: cx, y: now ? cy : 791 });
      return;
    }
    const k = current();
    let dest =
      t >= arrival ? pos(k) : (foes.find((a) => a.ground && vulnerable(a) && a.y < 650)?.x ?? 360 + 202 * Math.sin(t));
    if (t >= arrival) dest += Math.cos((t - arrival) * (k === 2 ? 1.24 : 0.75)) * (k === 2 ? 52 : 33);
    for (const b of bolts)
      if (Math.hypot(b.x - x, b.y - y) < 105) {
        if (charges && t > arrival) pulse();
        else dest = x + (x > 365 ? -133 : 133);
        break;
      }
    steer({ x: dest, y: 728 });
  }
  function draw(g: G) {
    g.fillStyle = "#221c46";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 13; i++) {
      const h = ((i * 89 + t * 116) % 1157) - 100,
        a = 360 + 100 * Math.sin(i * 3);
      slab(g, a - 180, h, 360, 86, "#3c3464", 12);
      for (const j of [-1, 1]) {
        slab(g, a + j * 186 - 18, h, 36, 86, "#7f618b", 6);
        line(g, a + j * 185, h + 10, a + j * 185, h + 65, "#ffad74", 5);
        slab(g, j < 0 ? 2 : 652, h, 64, 76, "#654878", 9);
      }
    }
    if (town)
      sites.forEach((s, i) => {
        if (blocks[i]) {
          slab(g, 47 + 240 * i, town - 29, 146, 58, "#544465", 8);
          label(g, s, 120 + 240 * i, town, 22);
        }
      });
    for (const a of medals) {
      if (a.kind === 1 || a.kind === 3) label(g, a.kind === 1 ? T.bombPower : "✧", a.x, a.y, 28, "#fff494");
      else if (signal) c.item(g, signal.options[a.i], signal.mode, a.x, a.y, 60);
    }
    if (fairy > 0) label(g, "✧", x + 58 * Math.cos(t * 4), y + 58 * Math.sin(t * 4), 46, "#fff186");
    if (points) label(g, points + " ×" + combo, 355, 237, 21);
    for (const a of foes) {
      if (a.ground) {
        slab(g, a.x - 38, a.y - 37, 76, 74, "#a86c4b", 13);
        oval(g, a.x, a.y, 26, 26, "#442e47");
        const d = Math.atan2(y - a.y, x - a.x);
        line(g, a.x, a.y, a.x + 55 * Math.cos(d), a.y + 55 * Math.sin(d), "#ffad64", 16);
        if (signal) label(g, signal.options[a.badge ?? 0].es, a.x, a.y - 48, 21, vulnerable(a) ? "#fff8af" : "#e8acff");
      } else for (const j of [-1, 1]) line(g, a.x, a.y + 20, a.x + j * 33, a.y - 17, "#fa6988", 17);
      oval(g, a.x, a.y, 10, 10, "#fff3ae");
    }
    if (t >= arrival) {
      slab(g, pos(0) - 54, 237, 422, 125, "#877ab3", 48);
      for (let i = 0; i < 3; i++) {
        if (!hp[i]) continue;
        const a = i === 2 && !core() ? pos(0) + 157 : pos(i);
        oval(g, a, 308, 56, 56, "#17162f");
        oval(g, a, 308, 34, 34, i === 2 && !core() ? "#615a94" : "#ff528b");
        ring(g, a, 308, 44, "#fff", hp[i] / (i === 2 ? 54 + l * 2 : 25 + l));
        if (order && i < 2) c.item(g, order.options[i], order.mode, a, 308, 70);
        else label(g, i === 2 && !core() ? "×" : "✦", a, 310, 36);
        if (i === current()) ring(g, a, 308, 53, "#afffca");
      }
    }
    if (crate) {
      c.item(g, crate.options[idx], crate.mode, cx, cy, 105, {
        hl: +(c.hintOn && crate.options[idx] === crate.target),
      });
      ring(g, cx, cy, 65, idx ? "#41d6ff" : "#ff4149", 1 - (Math.max(0, age - 1.4) % interval) / interval);
    }
    for (const s of shots) line(g, s.x, s.y, s.x - s.vx * 0.032, s.y + 34, beam ? "#76fff4" : "#ff97ff", beam ? 14 : 7);
    for (const b of bolts) {
      oval(g, b.x, b.y, 14, 14, "#ff4957");
      oval(g, b.x, b.y, 8, 8, "#ffeb7a");
    }
    for (const j of [-1, 1]) {
      line(g, x, y - 19, x + j * 51, y + 27, "#deacff", 21);
      line(g, x + j * 24, y + 17, x + j * 24, y + 47 + 7 * Math.sin(t * 40), "#50f3fe", 10);
    }
    oval(g, x, y, 18, 43, "#9953ee");
    oval(g, x, y - 11, 10, 20, "#c0fffa");
    if (immune > 0) ring(g, x, y, 61, "#9bfffb");
    if (flash > 0) ring(g, x, y, (0.8 - flash) * 1140, "#fff", 1);
    slab(g, 12, 160, 696, 53, "#130f30", 17);
    label(g, "♥ ".repeat(hull), 116, 188, 25, "#ff8e99");
    label(g, "⚡ " + (rank + 1), 360, 188);
    label(g, t >= arrival ? "✦ " + hp.filter(Boolean).length : "⚑ " + Math.ceil(arrival - t), 605, 188);
    for (const j of [0, 1]) slab(g, 19 + j * 354, 858, 328, 124, j ? "#4c4077" : "#7139a2", 26);
    label(g, beam ? "↑  ↑  ↑" : "↖  ↑  ↗", 181, 923, 44);
    label(g, "◎   " + charges, 540, 923, 41);
  }
  onSurge(c, () => { charges++; flash=0; pulse(); });
  return {
    draw,
    update,
    solve,
    act: switchGun,
    down(p: Pt) {
      if (p.y > 846) {
        if (p.x < 360) switchGun();
        else pulse();
      } else steer(p);
    },
    move(p: Pt) {
      if (c.ptr.down && p.y < 846) steer(p);
    },
    dbg: () => ({ t, x, y, beam, hp, charges, hull, kills, rank, points, combo, fairy, parry }),
  };
}
