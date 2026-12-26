// CONTRACT fixed: [] swappable: [beam lenses]
import { art, floor } from "./paint";
import { stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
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

export const rayo: GameDef = {
  id: "rayo",
  mechanic: "vertical-shooter-spread",
  name: { es: "Rayo Violeta", en: "Violet Lightning" },
  theme: "night",
  goal: 8,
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
  const sites = ["◆", "▲", "●"],
    secret = l % 3;
  type Medal = Pt & { kind: number; i: number };
  const medals: Medal[] = [],
    blocks = [true, true, true];
  let combo = 0,
    lapse = 0,
    fairy = 0,
    town = 0,
    parry = 0,
    points = 0;
  const remove = controls(c, "rayo", ["↗", "◎"]);
  const current = () => (core() ? 2 : hp[l % 2] ? l % 2 : 1 - (l % 2));
  const vulnerable = (a: Foe) => !a.ground || beam === !!a.badge;
  const sector = Math.min(4, Math.floor((l - 1) / 2));
  const metal = ["#3c3464", "#1d486e", "#694443", "#37515a", "#472969"][sector];
  const glow = ["#68eeff", "#73ffaf", "#ffc952", "#ff7dc6", "#ffe672"][sector];
  let capture = 0,
    tapped = -1,
    pending = false,
    short = 0,
    finish = 0;
  const nodes = Array.from({ length: 6 }, (_, j) => ({ x: (l + j) % 2 ? 38 : 682, y: 760 - j * 100 }));
  const lastCue = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], at: number, vol = 0.44, pitch = 0, gap = 145) {
    const now = performance.now();
    if (now - (lastCue.get(key) ?? -Infinity) < gap) return;
    lastCue.set(key, now);
    c.sfx(key, { vol, pitch, pan: clamp((at - 360) / 460, -1, 1) });
  }
  function rebound(u: number) {
    capture = 1.27;
    nodes[0].x = u;
    nodes[0].y = 465;
  }
  function chain(dt: number) {
    if (capture <= 0) return;
    capture -= dt;
    for (let i = 1; i < nodes.length; i++) {
      if (capture > 1.27 - i * 0.12) break;
      const a = nodes[i - 1],
        b = nodes[i],
        u = b.x - a.x,
        v = b.y - a.y;
      if (capture + dt > 1.27 - i * 0.12) cue(i % 2 ? "zap" : "glock", b.x, 0.44, i * 2);
      for (const f of foes) {
        if (f.hp <= 0) continue;
        const q = clamp(((f.x - a.x) * u + (f.y - a.y) * v) / (u * u + v * v), 0, 1);
        if (Math.hypot(a.x + q * u - f.x, a.y + q * v - f.y) > 53) continue;
        f.hp = 0;
        kills++;
        cue(f.ground ? "pop" : "shatter", f.x);
        c.fx.burst(f.x, f.y, glow, 15);
        if (f.ground) medals.push({ kind: 1, i: 0, x: f.x, y: f.y });
      }
      for (const f of bolts) if (f.x > 0 && f.x < 720 && Math.abs(a.y + ((f.x - a.x) * v) / u - f.y) < 27) f.y = 1200;
    }
  }
  function switchGun() {
    tapped = -1;
    beam = !beam;
    cue("flip", x);
  }
  function pulse() {
    if (!charges || flash > 0) {
      pending = true;
      cue("tick", x);
      c.fx.burst(x, y, glow, 8);
      return;
    }
    pending = false;
    charges--;
    flash = 0.78;
    immune = 1.3;
    parry = bolts.filter((b) => Math.hypot(x - b.x, y - b.y) < 95).length;
    if (parry) {
      hull = 3;
      c.extraCoins += parry;
    }
    bolts.length = 0;
    for (const a of foes) if (a.hp > 0 && a.y >= 213 && vulnerable(a)) {
      a.hp -= 4;
      if (a.hp <= 0) {
        kills++;
        cue(a.ground ? "pop" : "shatter", a.x);
        c.fx.burst(a.x, a.y, glow, 14);
      }
    }
    cue(parry ? "power" : "jump", x, 0.68);
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (immune > 0 || (crate && (age < 3.8 || tapped >= 0))) return;
    immune = 1.6;

    rank = Math.max(0, rank - 1);
    if (ram || !--hull) {
      hull = 3;
      rank = 0;
      medals.push({ kind: 2, x, y: y - 360, i: wave % 2 });
      c.hurt(x, y);
    } else {
      effect(c, "guard", x, y);
      cue("guard", x);
    }
    c.fx.burst(x, y, "#ff705f", 12);
  }
  function aim(a: number, b: number, d: number) {
    const angle = Math.atan2(y - b, x - a) + d;
    bolts.push({ x: a, y: b, vx: 218 * Math.cos(angle), vy: 218 * Math.sin(angle) });
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 40, 680);
    ty = clamp(p.y, 609, 781);
  }
  let crate: Round | undefined,
    age = 0,
    next = 1,
    lock = 0;
  const lens = (i: number) => 120 + 240 * i + 38 * Math.sin(t * (0.45 + l * 0.06) + i * l);
  let locked = -1;
  function cargo(dt: number) {
    if (!radio) return;
    if (!crate && t >= next && c.progress < c.goal) {
      crate = c.round(3);
      age = 0;
      tapped = -1;
      shots.length = 0;
      locked = -1;
      lock = 0;
    }
    if (!crate) return;
    age += dt;
    if (tapped >= 0) steer({ x: lens(tapped), y: 720 });
    const i = crate.options.findIndex((_, i) => (tapped < 0 || tapped === i) && Math.abs(x - lens(i)) < 54);
    if (!beam || i < 0 || i !== locked || (tapped < 0 && age < 3.8)) lock = 0;
    else lock += dt;
    locked = i;
    if (lock < (tapped >= 0 ? 0.13 : 0.48)) return;
    tapped = -1;
    const ok = crate.options[i] === crate.target;
    c.answer(ok, lens(i), 465);
    if (ok) {
      rebound(lens(i));
      rank = 2;
      charges++;
      hull = 3;
      immune = 1.45;
      for (const b of bolts) if (Math.abs(x - b.x) < 110) b.y = 1200;
    } else {
      rank = 0;
      short = 0.75;
      immune = 1.15;
      c.fx.burst(x, y, "#ff4869", 24);
      aim(lens(i), 268, 0);
    }
    crate = undefined;
    next = t + 1.4;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (finish > 0) {
      finish -= dt;
      if (finish <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    short -= dt;
    chain(dt);
    if (pending && charges && flash <= 0) pulse();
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
    if (t >= 10 && !town && radio) town = 181;
    if (town) town += dt * 83;
    lapse -= dt;
    fairy -= dt;
    if (lapse <= 0) combo = 0;
    for (const a of medals) {
      a.y += dt * 119;
      a.i = a.kind === 2 ? Math.floor(t) % 2 : a.i;
      if (Math.hypot(a.x - x, a.y - y) > 51) continue;
      a.y = 1100;
      const ok = beam === !!a.i;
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
      cue(a.kind === 1 ? "power" : a.kind === 2 ? "gear" : a.kind === 3 ? "magic" : "coin", a.x);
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
      if (sector >= 1 && wave % 2 === 0)
        foes.push({ x: a < 2 ? 643 : 77, y: 73, hp: 4, badge: 1 - (wave % 2), ground: true, vx: 0, delay: 1.85 });
      wave++;
    }
    if (t >= arrival && (attack -= dt) <= 0) {
      attack = core() ? 0.84 : 1.17;
      salvo++;
      cue(salvo % 2 ? "fire" : "swoop", 360, 0.61);
      for (let j = 0; j < 3; j++)
        if (hp[j] && (j !== 2 || core())) {
          const a = pos(j);
          if (sector === 4 && salvo % 3 === 0) for (let i = 0; i < 9; i++) aim(a, 335, i * 0.45 - 1.8);
          else if (salvo % 2) for (let k = -1; k <= 1; k++) aim(a, 335, k * 0.25);
          else for (let k = -4; k <= 4; k++) bolts.push({ x: a, y: 335, vx: k * 79, vy: 240 - 18 * Math.abs(k) });
        }
    }
    for (const a of foes) {
      if (a.hp <= 0) continue;
      a.y += dt * (a.ground ? 116 : 187);
      a.x += dt * (a.vx + (sector >= 2 && !a.ground ? 115 * Math.sin(a.y * 0.025) : 0));
      if (a.x < 39 || a.x > 681) {
        a.x = clamp(a.x, 39, 681);
        a.vx = a.x === 39 ? Math.abs(a.vx) : -Math.abs(a.vx);
      }
      if ((a.delay -= dt) <= 0 && a.y < 722) {
        a.delay = 1.54;
        cue(a.ground ? "ratchet" : "swish", a.x, 0.33, 0, 245);
        aim(a.x, a.y, 0);
        if (sector >= 3 && a.ground) aim(a.x, a.y, a.x < 360 ? -0.36 : 0.36);
      }
      if (!a.ground && Math.hypot(x - a.x, y - a.y) < 46) hurt(true);
    }
    if (gun <= 0) {
      cue(beam ? "zapbig" : "blow", x, 0.31, rank, 290);
      gun = beam ? 0.068 : 0.16;
      const n = beam ? 0 : 2 + rank;
      for (let j = -n; j <= n; j++) shots.push({ x, y: y - 22, vx: j * 232, vy: -992 });
    }
    for (const s of shots) {
      if (crate && s.y <= 534 && s.y > 398 && crate.options.some((_, i) => Math.abs(s.x - lens(i)) < 65)) {
        s.y = -99;
        continue;
      }
      if (town && Math.abs(s.y - town) < 33)
        for (let j = 0; j < 3; j++)
          if (blocks[j] && Math.abs(s.x - 120 - 240 * j) < 72) {
            blocks[j] = false;
            cue("brick", s.x);
            s.y = -99;
            if (j === secret) medals.push({ x: 120 + 240 * j, y: town, i: j, kind: 3 });
          }
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      for (const a of foes)
        if (a.hp > 0 && a.y >= 213 && Math.hypot(s.x - a.x, s.y - a.y) < 38) {
          s.y = -99;
          if (!vulnerable(a)) { cue("metalsmall", a.x); break; }
          if ((a.hp -= beam && rank ? 2 : 1) <= 0) {
            cue(a.ground ? "pop" : "shatter", a.x);
            c.fx.burst(a.x, a.y, "#ffba34", 12);
            if (a.ground) medals.push({ x: a.x, y: a.y, i: a.badge ?? 0, kind: 0 });
            if ((kills + 1) % 9 === 0) medals.push({ x: a.x, y: a.y, i: 0, kind: 1 });
            if (++kills % 6 === 0) rank = Math.min(2, rank + 1);
          }
          break;
        }
      if (t >= arrival && Math.abs(s.y - 308) < 37)
        for (let j = 0; j < 3; j++) {
          if (!hp[j] || (radio && j !== current()) || (j === 2 && !core()) || Math.abs(s.x - pos(j)) > 39) continue;
          if (radio && j === 2 && c.progress < c.goal) {
            s.y = 0;
            continue;
          }
          hp[j] = Math.max(0, hp[j] - (beam && rank === 2 ? 2 : 1));
          s.y = 0;
          cue(hp[j] ? "anvil" : "boombig", pos(j), hp[j] ? 0.38 : 0.86);
          c.fx.burst(pos(j), 308, "#79fcff", hp[j] ? 2 : 20);
          if (!hp[2]) {
            finish = 1.05;
            bolts.length = shots.length = 0;
            rebound(pos(2));
            c.fx.burst(pos(2), 308, glow, 56);
            cue("confetti", 360);
            return;
          }
          break;
        }
    }
    for (const s of bolts) {
      if (fairy > 0 && Math.hypot(s.x - x, s.y - y) < 82) {
        s.y = 1200;
        cue("sparkle", s.x);
        fairy -= 1.2;
        continue;
      }
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      if (crate && Math.abs(s.y - 465) < 67 && crate.options.some((_, j) => Math.abs(s.x - lens(j)) < 66)) {
        s.y = 1200;
        continue;
      }
      if (Math.hypot(s.x - x, s.y - y) < 27) {
        hurt();
        s.y = 1050;
      }
    }
    retain(foes, (a) => a.hp > 0 && a.y < 982);
    retain(shots, (a) => a.y > 160 && a.x > stage.l && a.x < stage.r);
    retain(bolts, (a) => a.y < 1000 && a.y > 120 && a.x > stage.l && a.x < stage.r);
  }
  function solve() {
    if (c.over) return;
    if (crate && age > 1.35) {
      if (!beam) switchGun();
      steer({ x: lens(crate.options.indexOf(crate.target)), y: 720 });
      return;
    }
    if (t >= arrival !== beam) switchGun();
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
  function focusLens(word: Round["target"]) {
    const i = crate?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (!beam) switchGun();
    tapped = i;
    steer({ x: lens(i), y: 720 });
  }
  // Commit at pointer-down too. A same-frame pulse consumes the navigation intent.
  navigate(c, focusLens, focusLens);
  function draw(g: G) {
    g.fillStyle = "#221c46";
    g.fillRect(0, 0, 720, 1000);
    const W = stage.r - stage.l + 40, painted = floor(g, "metal", stage.l - 20, stage.t - 20, W, stage.b - stage.t + 40, { size: 300, oy: -t * 116 });
    if (painted) { g.fillStyle = metal; g.globalAlpha = 0.42; g.fillRect(stage.l - 20, stage.t - 20, W, stage.b - stage.t + 40); g.globalAlpha = 1; }
    if (painted) for (let i = 0; i < 6; i++) for (const j of [-1, 1]) {
      const h = ((i * 226 + t * 116) % 1356) - 170;
      for (let u = j < 0 ? 44 : 676; u > stage.l - 90 && u < stage.r + 90; u += j * 170) art(g, i % 2 ? "cubeviolet" : ["cubeteal", "cubeblue", "cubegold", "cubered", "cubeteal"][sector], u, h + (Math.abs(u - 360) > 400 ? 113 : 0), 96);
    }
    for (let i = 0; !painted && i < 13; i++) {
      const h = ((i * 89 + t * 116) % 1157) - 100,
        a = 360 + 100 * Math.sin(i * (3 - sector * 0.5));
      slab(g, a - 180, h, 360, 86, metal, 12);
      for (const j of [-1, 1]) {
        slab(g, a + j * 186 - 18, h, 36, 86, "#7f618b", 6);
        line(g, a + j * 185, h + 10, a + j * 185, h + 65, "#ffad74", 5);
        for (let u = j < 0 ? 2 : 652; u > stage.l - 70 && u < stage.r; u += j * 70) slab(g, u, h, 64, 76, u < 0 || u > 660 ? "#46335e" : "#654878", 9);
      }
    }
    for (let j = 1; j < nodes.length; j++) {
      const b = nodes[j],
        a = nodes[j - 1],
        live = capture > 0 && capture <= 1.27 - j * 0.12;
      if (live) {
        line(g, a.x, a.y, b.x, b.y, glow + "66", 28);
        line(g, a.x, a.y, b.x, b.y, glow, 14);
        line(g, a.x, a.y, b.x, b.y, "#fff", 5);
        ring(g, b.x, b.y, 42 + 10 * Math.cos(capture * 20), glow);
      }
      slab(g, b.x - 27, b.y - 30, 54, 60, "#141639", 14);
      oval(g, b.x, b.y, 18, 18, live ? glow : "#7c7593");
      line(g, b.x, b.y, b.x + (b.x < 360 ? 32 : -32), b.y - 8, live ? "white" : glow, 11);
    }
    if (short > 0) ring(g, x, y, short * 245, "#ff4368");
    if (finish > 0)
      for (let k = 0; k < 4; k++) ring(g, pos(2), 308, (1.06 - finish) * 471 + 30 * k, k % 2 ? glow : "#fff");
    if (town)
      sites.forEach((s, i) => {
        if (blocks[i]) {
          if (!art(g, "platsteel", 120 + 240 * i, town, 168, { wide: true })) slab(g, 47 + 240 * i, town - 29, 146, 58, "#544465", 8);
          label(g, s, 120 + 240 * i, town, 22);
        }
      });
    for (const a of medals) {
      if (art(g, a.kind === 3 ? "star" : a.kind === 1 ? "bomb" : "gemgreen", a.x, a.y, 44)) continue;
      label(g, a.kind === 3 ? "✧" : a.kind === 1 ? "◎" : "◆", a.x, a.y, 28, "#fff494");
    }
    if (fairy > 0 && !art(g, "star", x + 58 * Math.cos(t * 4), y + 58 * Math.sin(t * 4), 40)) label(g, "✧", x + 58 * Math.cos(t * 4), y + 58 * Math.sin(t * 4), 46, "#fff186");
    if (points) label(g, points + " ×" + combo, 355, 237, 21);
    // Stream into the arena from behind the status strip, never through the spoken prompt.
    g.save();
    g.beginPath();
    g.rect(stage.l, 213, stage.r - stage.l, 790);
    g.clip();
    for (const a of foes) {
      if (a.ground) {
        const d = Math.atan2(y - a.y, x - a.x);
        if (!art(g, "cannon", a.x, a.y, 96, { rot: d + Math.PI / 2 })) {
        slab(g, a.x - 38, a.y - 37, 76, 74, "#a86c4b", 13);
        oval(g, a.x, a.y, 26, 26, "#442e47");
        line(g, a.x, a.y, a.x + 55 * Math.cos(d), a.y + 55 * Math.sin(d), "#ffad64", 16);
        }
        label(g, a.badge ? "↑" : "↗", a.x, a.y - 48, 26, vulnerable(a) ? "#afffca" : "#ff9861");
      } else if (art(g, sector % 2 ? "hoverer" : "shipviolet", a.x, a.y, 74, { rot: sector % 2 ? 0 : Math.PI })) continue;
      else for (const j of [-1, 1]) line(g, a.x, a.y + 20, a.x + j * 33, a.y - 17, "#fa6988", 17);
      oval(g, a.x, a.y, 10, 10, "#fff3ae");
    }
    g.restore();
    if (t >= arrival) {
      if (!art(g, "platsteel", pos(0) + 157, 316, 470, { wide: true })) slab(g, pos(0) - 54, 237, 422, 125, "#877ab3", 48);
      for (let i = 0; i < 3; i++) {
        if (!hp[i]) continue;
        const a = i === 2 && !core() ? pos(0) + 157 : pos(i);
        const shut = i === 2 && !core();
        if (art(g, i === 2 ? "bossalien" : "robotguard", a, 300, i === 2 ? 150 : 118, { alpha: shut ? 0.6 : 1 })) {
          ring(g, a, 308, i === 2 ? 74 : 62, "#fff", hp[i] / (i === 2 ? 54 + l * 2 : 25 + l));
          if (i === 2 && (shut || c.progress < c.goal)) label(g, "🔒", a, 350, 36);
          if (i === current()) ring(g, a, 308, i === 2 ? 84 : 72, "#afffca");
          continue;
        }
        oval(g, a, 308, 56, 56, "#17162f");
        oval(g, a, 308, 34, 34, shut ? "#615a94" : "#ff528b");
        ring(g, a, 308, 44, "#fff", hp[i] / (i === 2 ? 54 + l * 2 : 25 + l));
        label(g, i === 2 && (!core() || c.progress < c.goal) ? "🔒" : "✦", a, 310, 36);
        if (i === current()) ring(g, a, 308, 53, "#afffca");
      }
    }

    for (const s of shots) line(g, s.x, s.y, s.x - s.vx * 0.032, s.y + 34, beam ? "#76fff4" : "#ff97ff", beam ? 14 : 7);
    for (const b of bolts) {
      oval(g, b.x, b.y, 14, 14, "#ff4957");
      oval(g, b.x, b.y, 8, 8, "#ffeb7a");
    }
    for (const j of [-1, 1]) line(g, x + j * 12, y + 27, x + j * 12, y + 57 + 9 * Math.sin(t * 40), "#50f3fe", 9);
    if (!art(g, "shiphero", x, y, 112)) {
    for (const j of [-1, 1]) line(g, x, y - 19, x + j * 51, y + 27, "#deacff", 21);
    oval(g, x, y, 18, 43, "#9953ee");
    oval(g, x, y - 11, 10, 20, "#c0fffa");
    }
    if (immune > 0) ring(g, x, y, 61, "#9bfffb");
    if (flash > 0) ring(g, x, y, (0.8 - flash) * 1140, "#fff", 1);
    slab(g, 12, 160, 696, 53, "#130f30", 17);
    for (let j = 0; j < 3; j++) slab(g, 59 + j * 40, 178, 34, 18, j < hull ? glow : "#40446e", 6);
    label(g, "⚡ " + (rank + 1), 360, 188);
    label(g, t >= arrival ? "✦ " + hp.filter(Boolean).length : "⚑ " + Math.ceil(arrival - t), 605, 188);
    if (crate)
      crate.options.forEach((w, i) => {
        const a = lens(i);
        if (locked === i && beam) line(g, x, y, a, 465, "#66fff4", 14);
        ring(g, a, 465, 62, locked === i && beam ? glow : "#ffdb79");
        if (locked === i && beam) ring(g, a, 465, 71, "white", Math.min(1, lock / (tapped >= 0 ? 0.13 : 0.48)));
        c.item(g, w, crate!.mode, a, 465, 96, { hl: +(c.hintOn && crate!.target === w) });
        label(g, "↑", a, 547, 34, beam ? "#75fff9" : "#ffad61");
      });
    label(g, (beam ? "↑" : "↗") + "  ◎ " + charges, 360, 846, 28);
  }
  onSurge(c, () => {
    charges++;
    flash = 0;
    pulse();
  });
  return {
    destroy: remove,
    dir(d: string) {
      if (d === "up") switchGun();
      else if (d === "down") pulse();
      else {
        tapped = -1;
        steer({ x: tx + (d === "left" ? -27 : 27), y: ty });
      }
    },
    draw,
    update,
    solve,
    act: switchGun,
    down(p: Pt) {
      tapped = -1;
      if (p.y > 846) {
        if (p.x < 360) switchGun();
        else pulse();
      } else steer(p);
    },
    move(p: Pt) {
      if (c.ptr.down && p.y < 846) steer(p);
    },
    dbg: () => ({
      t,
      x,
      y,
      tx,
      ty,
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
      bolts,
      arrival,
      age,
      live: !!crate,
      lenses: [lens(0), lens(1), lens(2)],
      k: current(),
      boss: pos(current()),
    }),
  };
}
