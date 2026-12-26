// CONTRACT fixed: [] swappable: [spore pods]
import { art, floor } from "./paint";
import { stage, surround } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { T } from "../spoken";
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

export const ciempies: GameDef = {
  id: "ciempies",
  mechanic: "centipede",
  name: { es: "El Ciempiés de Palabras", en: "Word Centipede" },
  icon: "🐛",
  theme: "meadow",
  goal: 8,
  howto: {
    es: "Destruye el hongo indicado, esquiva arañas y elimina cada segmento.",
    en: "Clear the named mushroom, dodge spiders and destroy every segment.",
  },
  make: (c) => guided(c, "ciempies", () => garden(c, true)),
};
type Chain = { body: number[]; dir: number; up: boolean; fall: number; blue?: boolean };
type Pest = Pt & { vx: number; base: number; word: string; match: boolean };
export function garden(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = (c as GameCtx & { level?: number }).level ?? 1,
    total = 4 + Math.floor(l / 5);
  const chains: Chain[] = [],
    shots: Pt[] = [],
    caps = Array<number>(13 * 14).fill(0),
    poison = new Set<number>(),
    spiders: Pest[] = [];
  const col = (i: number) => 48 + 52 * (i % 13),
    row = (i: number) => 223 + 52 * Math.floor(i / 13);
  let x = 360,
    y = 895,
    tx = x,
    ty = y,
    t = 0,
    step = 0,
    wave = 0,
    splits = 0,
    gun = 0,
    immune = 0,
    spawn = 2.7,
    side = 1,
    kills = 0,
    barrier = 3,
    rest = 0,
    acc = 0,
    web = 0;
  let layout = 0,
    blue = false,
    scorp = -50,
    sy = 4,
    flea = -1,
    drop = 0,
    loot: Pt | undefined,
    bunker = 0,
    rapid = 0,
    clean = true,
    pass = 0,
    hunt = "",
    solo = false,
    keyed = false;
  const biome = Math.min(4, Math.floor((l - 1) / 2));
  const spore = ["#8afed4", "#ffe190", "#fe94b7", "#86d8ff", "#c4ff5a"][biome];
  const height = 0.729;
  const screenY = (a: number) => 205 + (a - 195) * height;
  const fromScreen = (p: Pt) => steer({ x: p.x, y: 195 + (p.y - 205) / height });
  let tapped = -1,
    blast = 0,
    root = 0,
    blight = 0,
    finale = 0;
  const exploding = new Float32Array(182);
  const gardenStats = c as GameCtx & { score?: number; maxLives?: number };
  const score = (n: number) => (gardenStats.score = (gardenStats.score ?? 0) + n);
  function emerge() {
    wave++;
    solo = false;
    keyed = false;
    clean = true;
    layout = (wave + l - 2) % 3;
    blue = wave % 2 === 0;
    caps.fill(0);
    poison.clear();
    for (let j = 1; j <= 9; j++)
      for (let i = 0; i < 13; i++)
        if (
          layout === 0
            ? j % 3 === 0 && Math.abs(i - 6) > 1
            : layout === 1
              ? (i === 3 || i === 9) && j % 4 !== 0
              : Math.abs(i - 6) === Math.max(1, 6 - Math.floor(j / 2))
        )
          caps[j * 13 + i] = 3;

    for (let j = 1; j < 9; j++) {
      if (biome === 1) caps[j * 13 + ((j * 2 + wave) % 13)] = 2;
      if (biome === 2 && j % 2) caps[j * 13 + 6] = 4;
      if (biome === 3) caps[j * 13 + (j % 2 ? 1 : 11)] = 4;
      if (biome === 4) {
        const h = j * 13 + (j % 2 ? 3 : 9);
        caps[h] = 3;
        poison.add(h);
      }
    }
    chains.push({ body: Array.from({ length: 11 }, (_, i) => 11 - i), dir: 1, up: false, fall: 0 });
    if (wave % 2 === 0 || l >= 6) chains.push({ body: [13, 14, 15, 16, 17], blue: true, dir: -1, up: false, fall: 0 });
    c.sfx("flip");
  }
  emerge();
  function steer(p: Pt) {
    tx = clamp(p.x, 36, 684);
    ty = clamp(p.y, call ? 840 : 749, 942);
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (immune > 0 || (call && (warn < 4 || tapped >= 0))) return;
    clean = false;
    immune = 1.8;
    c.fx.burst(x, screenY(y), "#ff9073", 16);
    if (ram || --barrier === 0) {
      c.hurt(x, screenY(y));
      barrier = 3;
    } else {
      effect(c, "guard", x, screenY(y));
      c.sfx("bad");
    }
  }
  function crawl() {
    for (const a of chains) {
      if (a.blue && step % 5 === 0 && !solo) continue;
      const h = a.body[0],
        b = h + a.dir;
      if (h >= 169) {
        a.up = true;
        a.fall = 5;
      }
      if (h < 105) a.up = false;
      const turn = b < 0 || Math.floor(b / 13) !== Math.floor(h / 13) || caps[b] > 0;
      if (poison.has(b) && !a.up) a.fall = 13 - Math.floor(h / 13);
      let dest = b;
      if (turn || a.fall) {
        a.dir *= -1;
        dest = h + (a.up ? -13 : 13);
        if (a.fall) a.fall--;
      }
      a.body.unshift(dest);
      a.body.pop();
    }
  }
  // Neighboring cells burst together. Voice one impact per front while every cell ripples.
  const last = { squish: -Infinity, bubbles: -Infinity, wood: -Infinity, bow: -Infinity };
  function sound(name: keyof typeof last, at: number) {
    const now = performance.now();
    if (now - last[name] < 155) return false;
    last[name] = now;
    c.sfx(name, { pan: (at - 360) / 400, vol: name === "bow" ? 0.3 : 0.52 });
    return true;
  }
  function cut(a: Chain, i: number) {
    if (solo && (t % 1.2 > 0.85 || Math.abs(col(a.body[0]) - x) > 19)) {
      const z = a.body[0] - 13;
      if (z >= 13) caps[z] = 2;
      return;
    }
    if (!keyed && !!a.blue === blue && i === Math.min(3, a.body.length - 1)) {
      loot = { x: col(a.body[i]), y: row(a.body[i]) };
      keyed = true;
    }
    const cell = a.body[i],
      tail = a.body.splice(i + 1);
    a.body.pop();
    kills++;
    if (kills % 5 === 0) barrier = Math.min(3, barrier + 1);
    if (tail.length) {
      if (a.body.length) {
        splits++;
        a.fall = 2;
      }
      chains.push({ body: tail, dir: -a.dir, up: a.up, blue: a.blue, fall: a.body.length ? 2 : 0 });
    }
    if (cell >= 13) caps[cell] = 2;
    if (sound("squish", col(cell))) c.fx.burst(col(cell), screenY(row(cell)), "#ffd376", 10);
    else exploding[cell] = 0.38;
  }
  function detonate(j: number) {
    const X = col(j),
      Y = row(j);
    exploding[j] = 0.38;
    caps[j] = 0;
    poison.delete(j);
    if (sound("bubbles", X)) c.fx.burst(X, screenY(Y), spore, 9);
    // Break one segment per nearby chain. A severed tail becomes a new attacker.
    for (let h = chains.length - 1; h >= 0; h--) {
      const a = chains[h];
      const k = a.body.findIndex((z) => Math.abs(col(z) - X) < 57 && Math.abs(row(z) - Y) < 57);
      if (k >= 0) cut(a, k);
    }
  }
  function spread(dt: number) {
    const prev = blast;
    blast -= dt;
    for (let j = 0; j < caps.length; j++) {
      exploding[j] -= dt;
      if (prev <= 0 || !caps[j]) continue;
      const distance = Math.hypot(col(root) - col(j), row(root) - row(j));
      const when = 1.25 - distance / 569;
      if (when > 0 && prev >= when && blast < when && Math.abs(col(root) - col(j)) < 161) detonate(j);
    }
    if (prev > 0) retain(chains, (a) => a.body.length > 0);
  }
  let call: Round | undefined,
    next = 1.8,
    warn = 0;
  const marked = [132, 136, 140];
  function nearest() {
    if (tx < (col(marked[0]) + col(marked[1])) / 2) return 0;
    return tx > (col(marked[1]) + col(marked[2])) / 2 ? 2 : 1;
  }
  const remove = controls(c, "ciempies", ["↑", "↓"]);
  const quota = () => Math.ceil((wave * c.goal) / total);
  function bloom(dt: number) {
    if (!radio) return;
    if (!call && t >= next && c.progress < quota()) {
      call = c.round(3);
      warn = 0;
      tapped = -1;
      shots.length = 0;
      ty = Math.max(ty, 860);
      for (let i = 0; i < 3; i++) {
        const j = (marked[i] = 131 + i * 4 + ((l + wave + step + i) % 2));
        caps[j] = 3;
      }
    }
    if (!call) return;
    warn += dt;
  }
  function purge(i: number) {
    if (!call) return;
    if (i !== tapped) return;
    tapped = -1;
    const w = call.target,
      ok = call.options[i] === w,
      j = marked[i];
    c.answer(ok, col(j), screenY(row(j)));
    if (ok) {
      caps[j] = 0;
      poison.clear();
      root = j;
      blast = 1.25;
      exploding[j] = 0.38;
      rapid = 8;
      barrier = 3;
      immune = 2.75;
      c.fx.burst(col(j), screenY(row(j)), "#a7ffe3", 15);
    } else {
      poison.add(marked[(i + 1) % 3]);
      blight = 1.14;
      rapid = 0;
      immune = 1.4;
      c.fx.burst(x, screenY(y), "#ef66f8", 24);
      caps[j] = 0;
      spawn = 0;
    }
    call = undefined;
    next = t + 1.92;
  }
  function sparse() {
    let count = 0;
    for (let i = 117; i < caps.length; i++) if (caps[i] && ++count === 4) return false;
    return true;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (finale > 0) {
      finale -= dt;
      if (finale <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    blight -= dt;
    spread(dt);
    gun -= dt;
    rapid -= dt;
    bunker -= dt;
    if (loot) {
      loot.y += dt * 186;
      if (Math.hypot(x - loot.x, y - loot.y) < 57) {
        bunker = 7;
        loot = undefined;
        c.sfx("key");
      } else if (loot.y > 980) loot = undefined;
    }
    if (bunker > 0 && x < 101 && y > 828) {
      bunker = 0;
      c.lives = Math.min(gardenStats.maxLives ?? 3, c.lives + 1);
      barrier = 3;
      rapid = 5;
      c.sfx("jump");
    }
    scorp += dt * 134;
    if (scorp > 830) {
      c.sfx("guiro", { vol: 0.4 });
      scorp = -240;
      sy = 1 + ((sy + 2) % 9);
    }
    const venom = 13 * sy + Math.round((scorp - 48) / 52);
    if (scorp >= 30 && scorp <= 690 && caps[venom]) poison.add(venom);
    if (flea < 0 && t > drop && sparse()) {
      c.sfx("flap", { vol: 0.34 });
      flea = 215;
      drop = t + 9;
    }
    if (flea > 0) {
      flea += dt * 225;
      const j = ((wave * 3) % 12) + 13 * Math.round((flea - 223) / 52);
      if (j >= 117 && j < 169 && !marked.includes(j)) caps[j] = j % 3 === 0 ? 4 : 3;
      if (flea > 933) flea = -1;
    }
    if (!solo && chains.reduce((n, a) => n + a.body.length, 0) === 1) {
      solo = true;
    }
    immune -= dt;
    spawn -= dt;
    web -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if (tapped < 0 && (u || v)) steer({ x: x + u * 655 * dt, y: y + v * 655 * dt });
    const r = Math.min(1, (dt * 1060) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (chains.length) {
      acc += dt;
      if (acc > (solo ? 0.186 : 0.252) - wave * 0.008 - l * 0.002) {
        acc = 0;
        step++;
        crawl();
      }
    } else if (rest > 0 && (rest -= dt) <= 0) {
      emerge();
      acc = 0;
    }
    bloom(dt);
    if (spawn <= 0) {
      side *= -1;
      hunt = blue ? T.bugBlue : T.bugRed;

      pass++;
      const match = pass % 3 !== 0;
      c.sfx("shaker", { pan: -side, vol: 0.42 });
      spiders.push({
        match,
        word: match ? hunt : blue ? T.bugRed : T.bugBlue,
        x: side > 0 ? -16 : 736,
        y,
        base: y,
        vx: side * (187 + l * 8),
      });
      spawn = 3.4 - 0.085 * l;
    }
    for (const a of spiders) {
      a.x += a.vx * dt;
      a.y = clamp(a.base + 42 * Math.sin(a.x * 0.028), 730, 950);
      if (Math.hypot(a.x - x, a.y - y) < 48) {
        hurt();
        a.x = -Infinity;
      }
    }
    if (call && tapped >= 0 && Math.abs(x - col(marked[tapped])) < 12 && Math.abs(y - 844) < 20 && gun <= 0) {
      sound("bow", x);
      shots.push({ x: col(marked[tapped]), y: 816 });
      gun = 0.105;
    } else if (!call && gun <= 0) {
      sound("bow", x);
      shots.push({ x, y: y - 22 });
      gun = rapid > 0 ? 0.085 : 0.158;
    }
    for (const s of shots) {
      s.y -= dt * 893;
      if (!call) for (const a of spiders)
        if (Math.hypot(a.x - s.x, a.y - s.y) < 28) {
          c.sfx("punch", { vol: 0.48 });
          c.fx.burst(a.x, screenY(a.y), "#ffb698", 8);
          a.x = -Infinity;
          s.y = 0;
          if (a.match) {
            const bonus = Math.abs(y - a.y) < 58 ? 60 : 10;
            score(bonus);
            c.extraCoins++;
            c.fx.popup(x, screenY(y - 65), "+" + bonus, "#ffdf87");
          }
        }
      if (!s.y) continue;
      const j = Math.round((s.x - 48) / 52),
        i = j + 13 * Math.round((s.y - 223) / 52);
      if (i < 0 || Math.abs(col(i) - s.x) > 22) continue;
      if (call && marked.includes(i)) {
        s.y = 0;
        purge(marked.indexOf(i));
        continue;
      }
      const a = chains.find((b) => b.body.includes(i));
      if (a) {
        cut(a, a.body.indexOf(i));
        s.y = 0;
      } else if (caps[i]) {
        s.y = 0;
        if (caps[i] === 4) {
          barrier = 3;
          caps[i] = 1;
          c.sfx("guard");
        }
        if (!--caps[i]) {
          poison.delete(i);
          if (sound("wood", col(i))) c.fx.burst(col(i), screenY(row(i)), "#ffd095", 4);
        }
      }
    }
    for (const a of chains) for (const h of a.body) if (Math.hypot(col(h) - x, row(h) - y) < 41) hurt(true);
    retain(shots, (s) => s.y > 180);
    retain(spiders, (s) => s.x > stage.l - 50 && s.x < stage.r + 50);
    retain(chains, (a) => a.body.length > 0);
    if (!chains.length && !rest && (!radio || c.progress >= quota())) {
      for (let j = 0; j < caps.length; j++)
        if (caps[j] && caps[j] < 3) {
          caps[j] = 3;
          score(3);
        }
      if (clean) {
        rapid = 6;
        c.extraCoins++;
      }
      if (wave === total) {
        finale = 1.24;
        c.sfx("jump");
        for (let i = 0; i < 8; i++) c.fx.burst(82 * (i + 1), 323 + 224 * (i % 2), spore, 21);
        return;
      }
      rest = 1.75;
      barrier = 3;
      c.sfx("coins");
    }
    if (chains.length) rest = 0;
    if (step > 0 && step % 13 === 0 && web <= 0) {
      const i = caps.findIndex((h, j) => h > 0 && j > step % 95);
      if (i >= 0) poison.add(i);
      web = 2;
    }
  }
  function solve() {
    let dest = x,
      h = 807,
      best = -999;
    for (const a of chains)
      for (const i of a.body) {
        const z = row(i) - 0.43 * Math.abs(col(i) - x);
        if (z > best) {
          best = z;
          dest = col(i);
        }
      }
    for (const a of spiders)
      if (Math.abs(a.x - x) < 176) {
        h = a.y > 835 ? 750 : 937;
        dest = x + (a.vx > 0 ? -35 : 35);
      }
    for (const a of chains)
      for (const i of a.body) if (row(i) > 700 && Math.abs(col(i) - x) < 81) h = row(i) > 841 ? 749 : 940;
    if (call) {
      aimPod(call.target);
      return;
    }
    steer({ x: dest, y: h });
  }
  function aimPod(word: Round["target"]) {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (tapped !== i) shots.length = 0;
    tapped = i;
    steer({ x: col(marked[i]), y: 844 });
  }
  navigate(c, aimPod, aimPod);
  function draw(g: G) {
    g.fillStyle = ["#162f38", "#302844", "#41243b", "#102855", "#22332d"][biome];
    g.fillRect(0, 0, 720, 1000);
    const painted = floor(g, ["meadow", "earth", "sunset", "night", "water"][biome], stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 420, dim: [0.18, 0.3, 0.2, 0.05, 0.12][biome] });
    g.save();
    g.translate(0, 205);
    g.scale(1, height);
    g.translate(0, -195);
    slab(g, 0, 716, 720, 266, spore + "19", 24);
    if (blast > 0) {
      const radius = (1.25 - blast) * 569;
      for (let i = 0; i < 9; i++) {
        const a = col(root) + Math.sin(t * 17 + i * 4) * i * 19;
        line(g, col(root), row(root), a, row(root) - radius, spore + "72", 7);
      }
    }
    if (blight > 0) ring(g, x, y, 190 * blight, "#ff6eef");
    if (finale > 0) for (let i = 0; i < 8; i++) ring(g, 360, 543, (1.25 - finale) * 487 + i * 33, spore);

    surround(g, col(0), col(13), col(1) - col(0), row(0), row(181), row(14) - row(0), (a, b, k) => {
      if (!painted) oval(g, a, b, 2.5, 2.5, "#568481");
      if (k % 6 === 0 && !art(g, k % 4 ? "bush" : "mushroom", a, b + 24, 52, { at: 1 })) { oval(g, a, b, 21, 15, "#8a5a3c"); slab(g, a - 7, b + 6, 14, 14, "#cfae86", 4); }
    }, 0.6);
    for (let i = 0; i < 182; i++) {
      const a = col(i),
        b = row(i);
      if (!painted) oval(g, a, b, 2.5, 2.5, "#568481");
      if (exploding[i] > 0) ring(g, a, b, (0.39 - exploding[i]) * 196, spore);
      if (!caps[i]) continue;
      if (art(g, "mushroom", a, b + 27, 34 + caps[i] * 6, { at: 1 })) {
        if (poison.has(i)) { ring(g, a, b, 27, "#e07bff"); label(g, "☠", a, b + 4, 24, "#ffd6ff"); }
        continue;
      }
      if (poison.has(i)) label(g, "☠", a, b - 23, 18, "#ff9bfc");
      slab(g, a - 8, b, 16, 21, "#ffe1b3", 6);
      oval(
        g,
        a,
        b - 4,
        11 + caps[i] * 4,
        6 + caps[i] * 3,
        poison.has(i) ? "#d672fc" : caps[i] === 4 ? "#ff0033" : "#d48649",
      );
      for (let j = 0; j < caps[i]; j++) oval(g, a - 10 + j * 10, b - 6, 3, 3, "#ffe6bd");
    }
    for (const a of chains) {
      for (let i = a.body.length - 1; i >= 0; i--) {
        const z = a.body[i],
          u = col(z),
          v = row(z);
        const next = i ? a.body[i - 1] : a.body[1], dx = next == null ? 1 : (col(i ? next : z) - col(i ? z : next)), dy = next == null ? 0 : (row(i ? next : z) - row(i ? z : next));
        const pic = art(g, i ? "centibody" : "centihead", u, v + 2 * Math.sin(t * 17 + i), i ? 54 : 58, { rot: Math.abs(dx) + Math.abs(dy) > 120 ? 0 : Math.atan2(dy, dx) });
        if (pic && a.blue) ring(g, u, v, 24, "#5cb4ff");
        if (!pic && i && Math.abs(z - a.body[i - 1]) <= 13)
          line(g, u, v, col(a.body[i - 1]), row(a.body[i - 1]), "#50987b", 21);
        if (!pic) for (const j of [-1, 1]) {
          const stride = 6 * Math.sin(t * 17 + i);
          line(g, u, v, u + j * 26, v + 12 + stride, "#ffcc74", 5);
          line(g, u, v, u + j * 23, v - 16 + stride, "#f5a44f", 4);
        }
        if (!pic) {
        oval(g, u, v, 23, 22, "#163544");
        oval(g, u, v, 20, 19, i ? (a.blue ? "#5cb4ff" : "#fb6456") : "#ffca49");
        }
        if (!keyed && !!a.blue === blue && i === Math.min(3, a.body.length - 1)) art(g, "key", u, v, 36);
        if (solo && t % 1.2 <= 0.85) ring(g, u, v, 33, spore);
        if (i && !pic) oval(g, u - 5, v - 6, 8, 6, "#e1f996");
        else if (!pic)
          for (const j of [-1, 1]) {
            line(g, u + j * 8, v - 9, u + j * 15, v - 24, "#ffcb65", 5);
            oval(g, u + j * 8, v, 4, 6, "#273f45");
          }
      }
    }
    if (!art(g, "e-scorpion", scorp, row(13 * sy), 62)) label(g, "🦂", scorp, row(13 * sy), 38);
    if (flea > 0 && !art(g, "e-ladybug", col((wave * 3) % 12), flea, 52)) label(g, "🪲", col((wave * 3) % 12), flea, 36);
    if (loot && !art(g, "key", loot.x, loot.y, 54)) label(g, "🔑", loot.x, loot.y, 40);
    if (bunker > 0) label(g, "♥ " + Math.ceil(bunker), 57, 876, 30);
    for (const a of spiders) {
      if (art(g, "e-beetle", a.x, a.y, 66, { rot: 0.4 * Math.sin(t * 9) })) continue;
      for (let j = -1; j <= 1; j++)
        for (const i of [-1, 1]) line(g, a.x, a.y, a.x + 32 * i, a.y + j * 22 + 7 * Math.sin(t * 23), "#ff91ab", 6);
      oval(g, a.x, a.y, 20, 18, "#b13668");

      oval(g, a.x + 4, a.y - 4, 7, 7, "#fee086");
    }
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 19, "#82fff4", 7);
    if (!art(g, "cannon", x, y + 6, 96)) {
    for (const j of [-1, 1]) line(g, x, y - 21, x + j * 35, y + 23, "#7bddd4", 14);
    oval(g, x, y, 17, 29, "#fff8bb");
    oval(g, x, y, 10, 14, "#215978");
    }
    if (immune > 0) ring(g, x, y, 44, "#bafff8");
    if (rapid > 0)
      for (let j = -1; j <= 1; j += 2) line(g, x + j * 24, y + 21, x + j * 28, y + 45 + 8 * Math.sin(t * 30), spore, 9);
    g.restore();
    if (call)
      call.options.forEach((w, i) => {
        const a = col(marked[i]),
          b = screenY(row(marked[i]));
        c.item(g, w, call!.mode, a, b, 94, { hl: +(c.hintOn && w === call!.target) });
        ring(g, a, b, 55, i === (tapped < 0 ? nearest() : tapped) ? "#ffda6b" : "#acbdc6", 3);
      });
    slab(g, 8, 149, 704, 49, "#11212b", 12);
    label(g, "⚑ " + wave + " / " + total, 125, 181);
    label(g, "✦ " + kills, 360, 181);
    for (let i = 0; i < 3; i++) slab(g, 529 + i * 39, 171, 31, 20, i < barrier ? spore : "#374556", 5);
  }
  onSurge(c, () => {
    poison.clear();
    barrier = 3;
    rapid = 10;
  });
  return {
    destroy: remove,
    dir(d: string) {
      tapped = -1;
      steer({
        x: tx + (d === "left" ? -26 : d === "right" ? 26 : 0),
        y: ty + (d === "up" ? -24 : d === "down" ? 24 : 0),
      });
    },
    act() {
      if (call) return aimPod(call.options[nearest()]);
      steer({ x: tx, y: ty < 850 ? 915 : 765 });
    },
    draw,
    update,
    solve,
    down(p: Pt) {
      tapped = -1;
      fromScreen(p);
    },
    move(p: Pt) {
      if (c.ptr.down) fromScreen(p);
    },
    dbg: () => ({
      t,
      tx,
      ty,
      chains,
      spiders,
      marked,
      warn,
      live: !!call,
      layout,
      solo,
      bunker,
      rapid,
      x,
      y,
      wave,
      kills,
      splits,
      heads: chains.map((a) => a.body[0]),
      step,
      barrier,
    }),
  };
}
