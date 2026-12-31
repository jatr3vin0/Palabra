import { plinth, token } from "./relief";
// CONTRACT fixed: [] swappable: [beam lenses]
import { art, scene } from "./paint";
import { stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";

import { clamp, rowCard } from "../draw";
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
type Bolt = Pt & { vx: number; vy: number; drill?:boolean };
export function siege(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    arrival = 28 + Math.floor(l / 3) * 2;
  // Each route visits its relays in order, from the player's lens toward the deck.
  const [sky, wing, captain, rail, path] = ([
    ["station","jetwhite","robot1","cubeteal",[0,3,4,7,8]],
    ["snow","jetblue","robot2","icerock",[0,2,4,7,9]],
    ["desert","jetred","warship","cubegold",[1,0,5,4,9,8]],
    ["ruins","hoverer","robotguard","crystal",[0,2,3,6,7,9]],
    ["volcano","alien3a","mothship1","redrock",[0,5,8,9,4,1,6]],
    ["lagoon","alien1b","alien2b","gemblue",[1,3,5,7,9,6,2]],
    ["peaks","shipviolet","alien1a","cubeviolet",[0,3,6,9,8,5,2,1]],
    ["lab","robot2","spaceshield","ironball",[0,1,2,3,7,6,9,8]],
    ["planet","alien2a","alien3b","gemviolet",[1,0,2,5,4,7,9,8,3]],
    ["cyber","alien3b","bossalien","r-manastar",[0,3,4,7,8,9,6,5,2,1]],
  ] as const)[l - 1];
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
  const glow = ["#68eeff", "#73ffaf", "#ffc952", "#ff7dc6", "#ffe672"][sector];
  let capture = 0,
    tapped = -1,
    pending = false,
    short = 0,
    finish = 0;
  const nodes = [{ x: 360, y: 465 }, ...path.map(n => ({
    x: n % 2 ? 683 : 37, y: 681 - Math.floor(n / 2) * 104,
  }))];
  let focus = 1, freeze = 0, strike = -1;
  const capacity = c.lives;
  let linked = 0, repairs = 0, restored = 0;
  const hop = 0.69 / path.length;
  const lastCue = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], at: number, vol = 0.44, pitch = 0, gap = 145) {
    const now = performance.now();
    if (now - (lastCue.get(key) ?? -Infinity) < gap) return;
    lastCue.set(key, now);
    c.sfx(key, { vol, pitch, pan: clamp((at - 360) / 460, -1, 1) });
  }
  function rebound(u: number) {
    capture = 1.27;
    strike = t >= arrival ? current() : -1;
    nodes[0].x = u;
    nodes[0].y = 465;
  }
  function chain(dt: number) {
    if (capture <= 0) return;
    capture -= dt;
    for (let i = 1; i < nodes.length; i++) {
      if (capture > 1.27 - i * hop) break;
      const a = nodes[i - 1],
        b = nodes[i],
        u = b.x - a.x,
        v = b.y - a.y;
      if (capture + dt > 1.27 - i * hop) cue(i % 2 ? "zap" : "glock", b.x, 0.44, i * 2);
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
      for (const f of bolts) {
        const q = clamp(((f.x - a.x) * u + (f.y - a.y) * v) / (u*u + v*v), 0, 1);
        if (Math.hypot(a.x + q*u - f.x, a.y + q*v - f.y) < 27) f.y = 1200;
      }
    }
    if (strike >= 0 && capture <= 0.53 && capture + dt > 0.53) {
      const final = c.progress >= c.goal;
      hp[strike] = final ? 0 : Math.max(strike === 2 ? 1 : 0, hp[strike] - 14 - rank * 3);
      c.fx.burst(pos(strike), 308, glow, final ? 58 : 22);
      cue(hp[strike] ? "anvil" : "boom", pos(strike), 0.76);
      freeze = 0.048;
      if (final) {
        hp.fill(0);
        finish = 1.55;
        shots.length = bolts.length = foes.length = 0;
        c.fx.confetti(720);
      }
    }
  }
  function fireLock() {
    if (!crate) return switchGun();
    if (tapped < 0) focusLens(crate.options[focus]);
  }
  function switchGun() {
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
    if (immune > 0 || crate || t < 5 * c.speed || finish > 0) return;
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
    if (!c.cruising && !crate && t >= next && c.progress < c.goal) {
      if (c.progress === c.goal - 1 && t < arrival) return;
      crate = c.round(3);
      focus = x < 240 ? 0 : x > 480 ? 2 : 1;
      age = 0;
      tapped = -1;
      shots.length = 0;
      locked = -1;
      lock = 0;
    }
    if (!crate) return;
    age += dt;
    if (tapped < 0) return;
    const i = tapped;
    steer({ x: lens(i), y: 705 });
    if (Math.abs(x - lens(i)) > 40) return;
    locked = i;
    lock += dt;
    if (lock < 0.14) return;
    tapped = -1;
    const ok = crate.options[i] === crate.target;
    c.answer(ok, lens(i), 465);
    freeze = 0.048;
    if (ok && c.progress >= c.goal) t = Math.max(arrival, t);
    if (ok) {
      if (++linked === 4 && repairs < 2 && c.lives < capacity) {
        // A rebuilt circuit can patch the ship twice per sortie.
        c.lives++;
        repairs++;
        restored = 1.35;
        cue("power",x);
      }
      rebound(lens(i));
      rank = 2;
      charges++;
      hull = 3;
      immune = 1.45;
      for (const b of bolts) if (Math.abs(x - b.x) < 110) b.y = 1200;
    } else {
      rank = 0;
      linked = 0;
      short = 0.75;
      immune = 1.15;
      c.fx.burst(x, y, "#ff4869", 24);
      aim(lens(i), 268, 0);
    }
    crate = undefined;
    next = t + (ok ? 2.95 : 1.9) * Math.max(1,c.speed);
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    if (finish > 0) {
      finish -= dt;
      capture = Math.max(0, capture - dt);
      if (finish < 1.05 && finish + dt >= 1.05) {
        c.fx.burst(360, 308, glow, 52);
        cue("confetti", 360);
      }
      if (finish <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    restored = Math.max(0,restored-dt);
    short -= dt;
    chain(dt);
    if (finish > 0) return;
    if (pending && charges && flash <= 0) pulse();
    immune -= dt;
    flash -= dt;
    gun -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if (!crate && (u || v)) steer({ x: x + u * 567 * dt, y: y + v * 567 * dt });
    if (crate && tapped < 0) steer({ x: lens(focus), y: 705 });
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
      for (let i = 0; i < (l === 1 ? 1 : l > 5 ? 4 : 3); i++)
        foes.push({
          x: 92 + i * 164,
          y: 141 - i * 69,
          hp: 2,
          ground: false,
          vx: (l === 1 ? 0 : l === 2 || l === 4 ? 52 : 90) * ((wave + (l >= 3 ? i : 0)) % 2 ? 1 : -1),
          delay: 2 + i * 0.2,
        });
      if (sector >= 1 && wave % 2 === 0)
        foes.push({ x: a < 2 ? 643 : 77, y: 73, hp: 4, badge: 1 - (wave % 2), ground: true, vx: 0, delay: 1.85 });
      wave++;
    }
    if (t >= arrival && (attack -= dt * c.calm) <= 0) {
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
      a.y += dt * c.calm * (a.ground ? 116 : l === 6 || l >= 9 ? 182 + 70*Math.sin(t*3) : 187);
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
    if (gun <= 0 && short <= 0) {
      cue(beam ? "zapbig" : "blow", x, 0.31, rank, 290);
      gun = beam ? 0.068 : 0.16;
      const n = beam ? 0 : 2 + rank;
      for (let j = -n; j <= n; j++) shots.push({ x, y: y - 22, vx: j * 232, vy: -992,drill:beam&&linked>=2 });
    }
    for (const s of shots) {
      if (crate && s.y <= 567 && s.y > 398 && (Math.abs(s.x-lens(0)) < 85 || Math.abs(s.x-lens(1)) < 85 || Math.abs(s.x-lens(2)) < 85)) {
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
          if(s.drill && vulnerable(a)){s.drill=false;s.y=a.y-42;}else s.y=-99;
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
          if (radio && j === 2) {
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
      s.x += dt * c.calm * s.vx;
      s.y += dt * c.calm * s.vy;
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
      focusLens(crate.target);
      return;
    }
    if (crate) return;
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
    if (i < 0 || tapped >= 0) return;
    if (!beam) switchGun();
    focus = tapped = i;
    steer({ x: lens(i), y: 720 });
  }
  // Commit at pointer-down too. A same-frame pulse consumes the navigation intent.
  navigate(c, focusLens, focusLens);
  function draw(g: G) {
    g.fillStyle = "#221c46";
    g.fillRect(0, 0, 720, 1000);
    scene(g, sky, 0, {rise: 0.5 + 0.46 * Math.sin(t * 0.095)});
    g.fillStyle = "#0b103365";
    g.fillRect(stage.l,stage.t,stage.r-stage.l,stage.b-stage.t);
    for (let i = 0; i < 6; i++) for (let j = -1; j <= 1; j += 2) {
      const h = ((i * 210 + t * 116) % 1260) - 160;
      for (let u = j < 0 ? 25 : 695; u > stage.l - 75 && u < stage.r + 75; u += j * 230){
        plinth(g,u-32,h-28,64,49,4,11);
        art(g, rail, u, h, 83, {alpha: 0.68});}
    }
    if (strike >= 0 && capture > 0 && capture < 0.54) {
      const end = nodes[nodes.length-1];
      line(g,end.x,end.y,pos(strike),308,glow,27);
      line(g,end.x,end.y,pos(strike),308,"#fff",8);
    }
    for (let j = 1; j < nodes.length; j++) {
      const b = nodes[j],
        a = nodes[j - 1],
        live = capture > 0 && capture <= 1.27 - j * hop;
      if (live) {
        line(g, a.x, a.y, b.x, b.y, glow + "66", 28);
        line(g, a.x, a.y, b.x, b.y, glow, 14);
        line(g, a.x, a.y, b.x, b.y, "#fff", 5);
        ring(g, b.x, b.y, 42 + 10 * Math.cos(capture * 20), glow);
      }
      art(g,"cannon",b.x,b.y,65,{rot:b.x < 360 ? Math.PI/2 : -Math.PI/2});
      if (live) ring(g,b.x,b.y,32,glow);
    }
    if (short > 0) ring(g, x, y, short * 245, "#ff4368");
    if (finish > 0)
      for (let k = 0; k < 4; k++) ring(g, pos(2), 308, (1.56 - finish) * 471 + 30 * k, k % 2 ? glow : "#fff");
    if (town)
      sites.forEach((s, i) => {
        if (blocks[i]) {
          if (!art(g, "platsteel", 120 + 240 * i, town, 168, { wide: true })) slab(g, 47 + 240 * i, town - 29, 146, 58, "#544465", 8);
          label(g, s, 120 + 240 * i, town, 22);
        }
      });
    for (const a of medals) {
      if (token(g,a.kind===3?21:a.kind===1?3:40,a.x,a.y,49)||art(g, a.kind === 3 ? "star" : a.kind === 1 ? "bomb" : "gemgreen", a.x, a.y, 44)) continue;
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
        if (!token(g,38,a.x,a.y,95,d+Math.PI/2) && !art(g, "cannon", a.x, a.y, 96, { rot: d + Math.PI / 2 })) {
        slab(g, a.x - 38, a.y - 37, 76, 74, "#a86c4b", 13);
        oval(g, a.x, a.y, 26, 26, "#442e47");
        line(g, a.x, a.y, a.x + 55 * Math.cos(d), a.y + 55 * Math.sin(d), "#ffad64", 16);
        }
        label(g, a.badge ? "↑" : "↗", a.x, a.y - 48, 26, vulnerable(a) ? "#afffca" : "#ff9861");
      } else if (token(g,[25,27,30,28][l%4],a.x,a.y,78,Math.PI)||art(g, wing, a.x, a.y, 74, { rot: l < 4 || l === 7 ? Math.PI : 0 })) continue;
      else for (const j of [-1, 1]) line(g, a.x, a.y + 20, a.x + j * 33, a.y - 17, "#fa6988", 17);
      oval(g, a.x, a.y, 10, 10, "#fff3ae");
    }
    g.restore();
    if (t >= arrival && !finish) {
      if (!art(g, "platsteel", pos(0) + 157, 316, 470, { wide: true })) slab(g, pos(0) - 54, 237, 422, 125, "#877ab3", 48);
      for (let i = 0; i < 3; i++) {
        if (!hp[i]) continue;
        const a = i === 2 && !core() ? pos(0) + 157 : pos(i);
        const shut = i === 2 && !core();
        if (art(g, i === 2 ? captain : "robotguard", a, 300, i === 2 ? 150 : 118, { alpha: shut ? 0.6 : 1 })) {
          ring(g, a, 308, i === 2 ? 74 : 62, "#fff", hp[i] / (i === 2 ? 54 + l * 2 : 25 + l));
          if (i === 2 && (shut || c.progress < c.goal)) art(g,"lock",a,345,38);
          if (i === current()) ring(g, a, 308, i === 2 ? 84 : 72, "#afffca");
          continue;
        }
        oval(g, a, 308, 56, 56, "#17162f");
        oval(g, a, 308, 34, 34, shut ? "#615a94" : "#ff528b");
        ring(g, a, 308, 44, "#fff", hp[i] / (i === 2 ? 54 + l * 2 : 25 + l));
        if (i === 2) art(g,"lock",a,310,38);
        if (i === current()) ring(g, a, 308, 53, "#afffca");
      }
    }

    for (const s of shots) line(g, s.x, s.y, s.x - s.vx * 0.032, s.y + 34, beam ? "#76fff4" : "#ff97ff", beam ? 14 : 7);
    for (const b of bolts) {
      oval(g, b.x, b.y, 14, 14, "#ff4957");
      oval(g, b.x, b.y, 8, 8, "#ffeb7a");
    }
    for (const j of [-1, 1]) line(g, x + j * 12, y + 27, x + j * 12, y + 57 + 9 * Math.sin(t * 40), "#50f3fe", 9);
    if (!token(g,beam?25:24,x,y,123) && !art(g, "shiphero", x, y, 112)) {
    for (const j of [-1, 1]) line(g, x, y - 19, x + j * 51, y + 27, "#deacff", 21);
    oval(g, x, y, 18, 43, "#9953ee");
    oval(g, x, y - 11, 10, 20, "#c0fffa");
    }
    if (restored) art(g,"pwheart",x,y-92,52);
    if (immune > 0 || crate) ring(g, x, y, 61, "#9bfffb");
    if (flash > 0) ring(g, x, y, (0.8 - flash) * 1140, "#fff", 1);
    slab(g, 12, 160, 696, 53, "#130f30", 17);
    for (let j = 0; j < 3; j++) slab(g, 59 + j * 40, 178, 34, 18, j < hull ? glow : "#40446e", 6);
    label(g, (beam ? "↑" : "↗") + " ×" + (rank + 1), 360, 188);
    label(g, t >= arrival ? "✦ " + hp.filter(Boolean).length : "⚑ " + Math.ceil(arrival - t), 605, 188);
    if (crate) {
      const lenses = crate.options.map((_, i) => lens(i));
      crate.options.forEach((w, i) => {
        const a = lenses[i];
        if (tapped === i) line(g, x, y - 42, a, 533, "#66fff4", 14);
        ring(g, a, 465, 62, focus === i ? glow : "#ffdb79");
        if (locked === i && beam) ring(g, a, 465, 71, "white", Math.min(1, lock / (tapped >= 0 ? 0.13 : 0.48)));
        c.item(g, w, crate!.mode, a, 465, 96, rowCard(lenses, c.hintOn && crate!.target === w));
        if (focus === i) label(g, "↑", a, 552 + Math.sin(t*7)*6, 40, "#fff");
      });
    }
    label(g, "◎ " + charges, 360, 834, 28);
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
      else if (crate) {
        if (tapped < 0) {
          focus = (focus + (d === "left" ? 2 : 1)) % 3;
          cue("servo",lens(focus));
        }
      } else {
        tapped = -1;
        steer({ x: tx + (d === "left" ? -27 : 27), y: ty });
      }
    },
    draw,
    update,
    solve,
    act: fireLock,
    down(p: Pt) {
      if (crate) {
        if (tapped < 0) focus = p.x < 240 ? 0 : p.x > 480 ? 2 : 1;
        return;
      }
      if (p.y > 846) {
        if (p.x < 360) switchGun();
        else pulse();
      } else steer(p);
    },
    move(p: Pt) {
      if (!c.ptr.down) return;
      if (crate) {
        if (tapped < 0) focus = p.x < 240 ? 0 : p.x > 480 ? 2 : 1;
      } else if (p.y < 846) steer(p);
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
      live: !!crate, focus, tapped,
      lenses: [lens(0), lens(1), lens(2)],
      k: current(),
      boss: pos(current()),
    }),
  };
}
