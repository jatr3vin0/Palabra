import { citadelTerrain, terrainIndex } from "./citadelTerrain";
import { onSurge } from "./surge";
import { guided, cue } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, line, oval, slab, ring, retain, type G } from "./field";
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
type Foe = Pt & {
  tag?: Round["target"];
  recoil?: number;
  hp: number;
  ground: boolean;
  vx: number;
  delay: number;
};
type Bolt = Pt & { vx: number; vy: number };
export function siege(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    scheduled = 28 + Math.floor(l / 3) * 2;
  const terrain = citadelTerrain(l);
  let arrival = scheduled;
  const foes: Foe[] = [],
    bolts: Bolt[] = [],
    shots: (Bolt & { laser: boolean; power: number })[] = [],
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
  const pos = (i: number) =>
    360 +
    Math.sin((t - arrival) * (i === 2 ? 1.24 : 0.75)) * 113 +
    (i === 2 ? 0 : i ? 157 : -157);
  const interval = 1.6 - l * 0.065,
    sites = [T.fairyShop, T.fairyHome, T.fairyWorks],
    secret = l % 3;
  type Medal = Pt & {
    kind: number;
    i: number;
    tag?: Round["target"];
    age?: number;
    rescue?: Round;
  };
  const medals: Medal[] = [],
    blocks = [true, true, true];
  let signal: Round | undefined,
    order: Round | undefined,
    combo = 0,
    lapse = 0,
    fairy = 0,
    deflect = 0,
    town = 0,
    siteHit = -1,
    townReady = false,
    townAge = 0,
    safeLane = 0,
    lastClear = 0,
    warning = false,
    parry = 0,
    points = 0;
  const lanes = [
    { x: 0, y: 1000 },
    { x: 0, y: 1000 },
  ];
  const noAction = () => {};
  function announce(word: string, played: () => void = noAction) {
    (c.say as (text: string, done: () => void) => void)(word, played);
  }
  const townOpen = () => townAge >= 1.8 && (townReady || townAge >= 3.2);
  const current = () =>
    core()
      ? 2
      : order && hp[order.options.indexOf(order.target)]
        ? order.options.indexOf(order.target)
        : hp[0]
          ? 0
          : 1;
  const vulnerable = (a: Foe) =>
    !a.ground ||
    !radio ||
    (!!signal && !!a.tag && a.tag.id === signal.target.id);
  function switchGun() {
    beam = !beam;
    c.sfx("flip");
  }
  function pulse() {
    if (charges && flash <= 0) {
      charges--;
      flash = 0.78;
      immune = 1.3;
      lastClear = bolts.length;
      for (const lane of lanes) lane.y = 1000;
      parry = 0;
      for (const b of bolts) {
        if (Math.hypot(x - b.x, y - b.y) < 95) parry++;
        if (b.y > 218 && b.y < 844) c.fx.burst(b.x, b.y, "#97fcff", 4);
      }
      if (lastClear)
        c.fx.popup(
          x,
          y - 79,
          "◎ ×" + lastClear + (parry ? "  ◆ +" + parry : ""),
          "#a8ffff",
        );
      if (parry) {
        hull = 3;
        c.extraCoins += parry;
      }
      bolts.length = 0;
      for (const a of foes)
        if (a.hp > 0 && vulnerable(a) && (a.hp -= 4) <= 0) destroy(a);
      c.fx.burst(x, y, "#81efff", 36);
      c.sfx("jump");
    }
  }
  function destroy(a: Foe) {
    c.fx.burst(a.x, a.y, "#ffba34", a.ground ? 24 : 12);
    c.sfx("pop");
    if (a.ground) medals.push({ x: a.x, y: a.y, i: 0, kind: 0, tag: a.tag });
    if (++kills % 9 === 0) medals.push({ x: a.x, y: a.y, i: 0, kind: 1 });
    if (kills % 6 === 0) rank = Math.min(2, rank + 1);
  }
  function hurt() {
    if (immune > 0) return;
    immune = 1.6;
    c.fx.burst(x, y, "#ff705f", 12);
    rank = Math.max(0, rank - 1);
    if (!--hull) {
      hull = 3;
      rank = 0;
      if (signal) {
        medals.push({
          kind: 2,
          rescue: signal,
          x: clamp(x, 85, 635),
          y: Math.max(245, y - 350),
          i: 0,
          age: 0,
        });
        announce(signal.target.es);
      }
      c.fx.burst(x, y, "#ff4631", 36);
      c.hurt(x, y);
    } else c.sfx("bad");
  }
  function aim(a: number, b: number, d: number) {
    const angle = Math.atan2(y - b, x - a) + d;
    bolts.push({
      x: a,
      y: b,
      vx: 218 * Math.cos(angle),
      vy: 218 * Math.sin(angle),
    });
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 40, 680);
    ty = clamp(p.y, 433, 806);
  }
  let retry: Round | undefined,
    storm = 0,
    crate: Round | undefined,
    age = 0,
    next = 1,
    cx = 0,
    cy = 0,
    idx = 0;
  function cargo(dt: number) {
    if (!radio) return;
    if (!crate && t >= next && c.progress < c.goal && t < arrival) {
      if (retry) {
        crate = signal = retry;
        retry = undefined;
        c.say(crate.target.es);
      } else crate = signal = c.round(2);
      for (const a of foes) if (a.ground && !a.tag) a.tag = signal.options[0];
      age = 0;
      cx = wave % 2 ? 215 : 505;
    }
    if (!crate) return;
    if (age < 0.98 && age + dt >= 0.98)
      c.say(crate.options[0] === crate.target ? T.powerRed : T.powerBlue);
    age += dt;
    cy = 234 + Math.min(age, 1.4) * 199 + Math.max(0, age - 1.4) * 73;
    idx = Math.floor(Math.max(0, age - 1.4) / interval) % 2;
    if (cy > 865) {
      retry = crate;
      crate = undefined;
      next = t + 0.8;
      return;
    }
    if (age < 1.4 || Math.hypot(cx - x, cy - y) > 61) return;
    const w = crate.target,
      ok = w === crate.options[idx];
    c.answer(ok, x, y, w, true);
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
    // Keep flying until every order lands. Give the warning its own radio window.
    if (radio && c.progress < c.goal) arrival = Math.max(arrival, t + 5);
    // Reserve a radio window between orders. The first center shot chooses a roof.
    if (radio && !town && !crate && t >= 9 && t < arrival - 8) {
      town = 315;
      next = Math.max(next, t + 5.5);
      announce(sites[secret], () => {
        townReady = true;
      });
    }
    if (town) {
      townAge += dt;
      // Keep every roof ahead of even the highest flight path until aim opens.
      town += dt * (townOpen() ? 68 : 17);
    }
    cargo(dt);
    if (radio && t >= arrival && !order) {
      crate = undefined;
      cue(c, "Shoot the matching core");
      order = signal = c.round(2);
    }
    if (t >= arrival - 3 && !warning) {
      warning = true;
      if (radio) announce(T.bombAlert);
      medals.push({ kind: 1, x: x < 360 ? 510 : 210, y: 235, i: 0 });
    }

    if (warning && storm < 2 && t >= arrival - 1.25 + storm * 0.68) {
      const firstGap = 3 + ((l * 3) % 4);
      const gap = storm ? firstGap + 4 : firstGap;
      safeLane = 36 + gap * 54;
      lanes[storm].x = safeLane;
      lanes[storm].y = 229;
      for (let i = 0; i < 13; i++)
        if (Math.abs(i - gap) > 1)
          bolts.push({ x: 36 + i * 54, y: 229, vx: 0, vy: 204 + l * 5 });
      storm++;
    }
    lapse -= dt;
    fairy -= dt;
    deflect -= dt;
    if (lapse <= 0) combo = 0;
    for (const a of medals) {
      a.y += dt * (a.kind === 2 ? 86 : a.kind === 1 ? 162 : 119);
      if (a.kind === 2) {
        a.age = (a.age ?? 0) + dt;
        a.i = Math.floor(a.age / 1.18) % 2;
      }
      if (Math.hypot(a.x - x, a.y - y) > 51) continue;
      a.y = 1100;
      const ok = a.rescue
        ? a.rescue.options[a.i].id === a.rescue.target.id
        : signal && a.tag?.id === signal.target.id;
      if (a.kind === 1) {
        charges++;
        c.fx.popup(x, y - 48, T.bombPower + " +1", "#ffdf82");
      } else if (a.kind === 2) {
        rank = Math.max(rank, ok ? 2 : 1);
        c.fx.burst(x, y, ok ? "#80ffdb" : "#ffba60", ok ? 32 : 13);
        c.fx.popup(
          x,
          y - 66,
          rank === 2 ? "⚡ ×3" : "⚡ ×2",
          ok ? "#80ffdb" : "#ffba60",
        );
      } else if (a.kind === 3) {
        c.fx.burst(x, y, "#fff394", 32);
        c.fx.popup(x, y - 50, "✧ +7s", "#fff394");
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
      foes.push({
        x: 88 + a * 135,
        y: 121,
        hp: 6,
        tag: signal?.options[wave % 2],
        ground: true,
        vx: 0,
        delay: 1.4,
      });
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
          else
            for (let k = -4; k <= 4; k++)
              bolts.push({
                x: a,
                y: 335,
                vx: k * 79,
                vy: 240 - 18 * Math.abs(k),
              });
        }
    }
    for (const a of foes) {
      if (a.recoil) a.recoil = Math.max(0, a.recoil - dt);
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
      gun = beam ? (rank === 2 ? 0.068 : 0.095) : 0.16;
      const n = beam ? 0 : 2 + rank;
      for (let j = -n; j <= n; j++)
        shots.push({
          laser: beam,
          power: rank,
          x,
          y: y - 22,
          vx: j * 232,
          vy: -992,
        });
    }
    // One collision pass sees one fortress phase. A blocked bolt cannot
    // linger inside a shield and hit the next core after it opens.
    const exposed = current(),
      sealed = !core();
    for (const s of shots) {
      if (
        town &&
        townOpen() &&
        siteHit < 0 &&
        !s.vx &&
        Math.abs(s.y - town) < 33
      )
        for (let j = 0; j < 3; j++)
          if (blocks[j] && Math.abs(s.x - 120 - 240 * j) < 72) {
            siteHit = j;
            c.fx.burst(s.x, town, j === secret ? "#fff6a2" : "#ba9090", 30);
            c.sfx(j === secret ? "good" : "pop");
            blocks[j] = false;
            s.y = -99;
            if (j === secret)
              medals.push({ x: 120 + 240 * j, y: town, i: j, kind: 3 });
          }
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      for (const a of foes)
        if (a.hp > 0 && Math.hypot(s.x - a.x, s.y - a.y) < 38) {
          s.y = -99;
          if (!vulnerable(a)) {
            a.recoil = 0.18;
            break;
          }
          if ((a.hp -= s.laser && s.power ? 2 : 1) <= 0) {
            destroy(a);
          }
          break;
        }
      if (t >= arrival && Math.abs(s.y - 308) < 37)
        for (let j = 0; j < 3; j++) {
          const centerLocked = j === 2 && sealed;
          const hitX = centerLocked ? pos(0) + 157 : pos(j);
          if (!hp[j] || Math.abs(s.x - hitX) > 39) continue;
          if (centerLocked || (radio && j !== exposed)) {
            c.fx.burst(s.x, s.y, "#bf99ff", 3);
            s.y = 0;
            break;
          }
          hp[j] = Math.max(0, hp[j] - (s.laser && s.power === 2 ? 2 : 1));
          s.y = 0;
          c.fx.burst(pos(j), 308, "#79fcff", hp[j] ? 2 : 20);
          if (!hp[j]) {
            c.sfx("good");
            if (order && j !== 2 && !core()) {
              signal = { ...order, target: order.options[1 - j] };
              c.say(order.options[1 - j].es);
              c.setPrompt({
                es: order.options[1 - j].es,
                say: order.options[1 - j].es,
              });
            }
          }
          if (!hp[2]) {
            c.finish(true);
            return;
          }
          break;
        }
    }
    for (const lane of lanes) if (lane.y < 900) lane.y += dt * (204 + l * 5);
    for (const s of bolts) {
      if (fairy > 0 && Math.hypot(s.x - x, s.y - y) < 82) {
        c.fx.burst(s.x, s.y, "#ffe385", 12);
        deflect = 0.22;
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
      t >= arrival
        ? pos(k)
        : (foes.find((a) => a.ground && vulnerable(a) && a.y < 650)?.x ??
          360 + 202 * Math.sin(t));
    if (t >= arrival)
      dest +=
        Math.cos((t - arrival) * (k === 2 ? 1.24 : 0.75)) * (k === 2 ? 52 : 33);
    for (const b of bolts)
      if (Math.hypot(b.x - x, b.y - y) < 105) {
        if (charges && t > arrival) pulse();
        else dest = x + (x > 365 ? -133 : 133);
        break;
      }
    steer({ x: dest, y: 728 });
  }
  function companion(g: G, X: number, Y: number, scale: number) {
    g.save();
    g.translate(X, Y);
    g.scale(scale, scale);
    oval(g, 0, 0, 41, 39, "#ffdf6336");
    const flutter = Math.sin(t * 20);
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      g.scale(side, 1);
      g.rotate(flutter * 0.21);
      oval(g, 16, 10, 14, 7, "#8effeb");
      g.rotate(-0.56);
      oval(g, 24, -1, 23, 10, "#477cc9");
      oval(g, 25, -3, 21, 8, "#85f5ff");
      oval(g, 29, -5, 15, 4, "#ecffff");
      g.restore();
    }
    oval(g, 0, 6, 9, 19, "#bc5829");
    oval(g, 0, 5, 6, 17, "#ffd34a");
    oval(g, 0, -12, 12, 12, "#ffbe38");
    oval(g, 0, -13, 8, 8, "#fffdd3");
    ring(g, 0, -14, 17, "#fff695");
    g.restore();
  }
  function draw(g: G) {
    terrain(g, t);
    for (const lane of lanes)
      if (lane.y < 900) {
        for (const side of [-1, 1]) {
          const X = lane.x + side * 62,
            Y = lane.y;
          line(g, X, Y - 11, X - side * 12, Y, "#6fffc5", 5);
          line(g, X, Y + 11, X - side * 12, Y, "#6fffc5", 5);
        }
      }
    if (town && town < 915) {
      for (let i = 0; i < 3; i++) {
        if (!blocks[i]) continue;
        const X = 120 + 240 * i;
        slab(g, X - 80, town - 32, 160, 86, "#241f3c", 9);
        slab(g, X - 80, town - 39, 160, 78, "#87576c", 9);
        for (let k = -2; k <= 2; k++)
          slab(g, X + k * 28 - 8, town + 18, 16, 13, "#ffc770", 3);
        slab(g, X - 79, town - 26, 158, 42, "#231e42", 5);
        label(g, sites[i], X, town - 5, 23);
        if (siteHit < 0)
          line(
            g,
            X - 69,
            town - 36,
            X + 69,
            town - 36,
            townOpen() ? "#84ffdb" : "#bea4ff",
            6,
          );
      }
    }
    for (const a of medals) {
      if (a.kind === 3) companion(g, a.x, a.y, 1);
      else if (a.kind === 1) {
        ring(g, a.x, a.y, 41 + 4 * Math.sin(8 * t), "#ffdb6a");
        oval(g, a.x, a.y, 34, 34, "#552759");
        oval(g, a.x, a.y, 26, 26, "#f78037");
        oval(g, a.x - 8, a.y - 9, 10, 8, "#ffea89");
        slab(g, a.x - 57, a.y + 13, 114, 33, "#481f48", 12);
        label(g, T.bombPower, a.x, a.y + 30, 24, "#fff494");
      } else if (signal) {
        const w = a.rescue ? a.rescue.options[a.i] : a.tag;
        if (w) {
          c.item(g, w, w.emoji ? "w2p" : "w2e", a.x, a.y, 60);
          ring(g, a.x, a.y, 35, a.kind === 2 ? "#72fff8" : "#ffd956");
          if (a.rescue) {
            ring(g, a.x, a.y, 42, "#fff", 1 - ((a.age ?? 0) % 1.18) / 1.18);
            slab(g, a.x - 82, a.y - 80, 164, 32, "#102349", 9);
            g.font = "bold 21px system-ui";
            g.fillStyle = "#79ffff";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText("⚡ " + a.rescue.target.es, a.x, a.y - 64, 155);
          }
        }
      }
    }
    if (warning && storm < 2) {
      slab(g, 222, 225, 276, 52, "#8a2249", 13);
      label(g, T.bombAlert, 360, 251, 34, "#fff38b");
    }
    if (town && siteHit < 0 && town < 608 && !crate && !warning) {
      slab(g, 211, 218, 298, 45, "#221636", 12);
      label(g, "⌖  " + sites[secret], 360, 240, 26, "#fff394");
    } else if (points && !warning)
      label(g, points + " ×" + combo, 355, 237, 21);
    for (const a of foes) {
      if (a.ground) {
        slab(g, a.x - 38, a.y - 37, 76, 74, "#a86c4b", 13);
        oval(g, a.x, a.y, 26, 26, "#442e47");
        const d = Math.atan2(y - a.y, x - a.x);
        line(
          g,
          a.x,
          a.y,
          a.x + 55 * Math.cos(d),
          a.y + 55 * Math.sin(d),
          "#ffad64",
          16,
        );
        if (a.tag) {
          const live = vulnerable(a);
          ring(
            g,
            a.x,
            a.y,
            a.recoil ? 50 : 40,
            live ? "#70ffee" : a.recoil ? "#fff" : "#b580ff",
          );
          slab(g, a.x - 70, a.y - 80, 140, 33, "#181833", 10);
          g.fillStyle = live ? "#79ffce" : "#e8acff";
          g.font = "bold 22px system-ui";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(a.tag.es, a.x, a.y - 63, 132);
        }
      } else
        for (const j of [-1, 1])
          line(g, a.x, a.y + 20, a.x + j * 33, a.y - 17, "#fa6988", 17);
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
        else if (radio) ring(g, a, 308, 51, "#b580ff");
      }
    }
    if (crate) {
      c.item(g, crate.options[idx], crate.mode, cx, cy, 105, {
        hl: +(c.hintOn && crate.options[idx] === crate.target),
      });
      ring(
        g,
        cx,
        cy,
        65,
        idx ? "#41d6ff" : "#ff4149",
        1 - (Math.max(0, age - 1.4) % interval) / interval,
      );
    }
    for (const s of shots)
      line(
        g,
        s.x,
        s.y,
        s.x - s.vx * 0.032,
        s.y + 34,
        s.laser ? "#76fff4" : "#ff97ff",
        s.laser ? 14 : 7,
      );
    for (const b of bolts) {
      oval(g, b.x, b.y, 14, 14, "#ff4957");
      oval(g, b.x, b.y, 8, 8, "#ffeb7a");
    }
    for (const j of [-1, 1]) {
      line(g, x, y - 19, x + j * 51, y + 27, "#deacff", 21);
      line(
        g,
        x + j * 24,
        y + 17,
        x + j * 24,
        y + 47 + 7 * Math.sin(t * 40),
        "#50f3fe",
        10,
      );
    }
    oval(g, x, y, 18, 43, "#9953ee");
    oval(g, x, y - 11, 10, 20, "#c0fffa");
    if (fairy > 0 || deflect > 0) {
      oval(g, x, y, 82, 82, deflect > 0 ? "#ffeb7855" : "#ffe08514");
      ring(g, x, y, 82, "#ffe982", Math.max(0, fairy / 7));
      if (deflect > 0) ring(g, x, y, 82 + deflect * 98, "#fff8df");
      if (fairy > 0)
        companion(g, x + 71 * Math.cos(t * 4), y + 71 * Math.sin(t * 4), 0.69);
    }
    if (immune > 0) ring(g, x, y, 61, "#9bfffb");
    if (flash > 0) ring(g, x, y, (0.8 - flash) * 1140, "#fff", 1);
    slab(g, 12, 160, 696, 53, "#130f30", 17);
    label(g, "♥ ".repeat(hull), 116, 188, 25, "#ff8e99");
    label(g, "⚡ " + (rank + 1), 360, 188);
    label(
      g,
      t >= arrival
        ? "✦ " + hp.filter(Boolean).length
        : "⚑ " + Math.ceil(arrival - t),
      605,
      188,
    );
    for (const j of [0, 1])
      glass(g, 19 + j * 354, 858, 328, 124, j ? "#4c4077" : "#7139a2", 26);
    label(g, beam ? "↑  ↑  ↑" : "↖  ↑  ↗", 181, 923, 44);
    label(g, "◎   " + charges, 540, 923, 41);
  }
  onSurge(c, () => {
    charges++;
    flash = 0;
    pulse();
  });
  function pulseKey(event: KeyboardEvent) {
    if (event.code !== "KeyX" || event.repeat || event.altKey || event.metaKey || event.ctrlKey || c.over || !hp[2]) return;
    pulse();
    event.preventDefault();
  }
  if (typeof window !== "undefined") window.addEventListener("keydown", pulseKey);
  return {
    destroy() {
      if (typeof window !== "undefined") window.removeEventListener("keydown", pulseKey);
    },
    draw,
    update,
    solve,
    hint() {
      if (town && siteHit < 0 && town < 608 && !crate) {
        c.say(sites[secret]);
        return;
      }
      const w = crate?.target ?? order?.options[current()] ?? signal?.target;
      if (w) c.say(w.es);
    },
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
    dbg: () => ({
      terrain: terrainIndex(l),
      town,
      townAge,
      siteHit,
      townReady,
      site: sites[secret],
      safeLane,
      lastClear,
      deflect,
      word: crate?.target.es,
      match: crate?.target === crate?.options[idx],
      cx,
      cy,
      age,
      foes,
      medals,
      arrival,
      warning,
      storm,
      flash,
      bolts: bolts.length,
      t,
      x,
      y,
      beam,
      hp,
      charges,
      hull,
      kills,
      rank,
      points,
      combo,
      fairy,
      parry,
    }),
  };
}
