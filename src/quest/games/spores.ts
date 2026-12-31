import { plinth, token } from "./relief";
// CONTRACT fixed: [] swappable: [spore pods]
import { vista } from "./distance";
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
type Chain = { body: number[]; dir: number; up: boolean; fall: number; blue?: boolean; wind?: number };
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
  const soil = ["meadow","desert","snow","wood","river","earth","cave","night","lava","castle"][l-1];
  const seed = ["mushroom","cactus","snowpine","sunflower","jungleflower","bush","crystal","gemviolet","gemorange","gemgreen"][l-1];
  const canopy = vista(["jungle","desert","snow","g5","lagoon","ruins","cave","night","volcano","castle"][l-1],
    ["mushroom","cactus","snowpine","r-hollowlog","reeds","rock","crystal","r-nighttree","redrock","r-goldtree"][l-1], "bush");
  const height = 0.729;
  let active = 0, repairs = 0, streak = 0, shock = 0, queen = false, wake = 0;
  const boss = l === 5 || l === 10;
  const threat = (n: number) => n * c.calm;
  // Connected beds open a cutting lane. Mirror the bed on each new hatch.
  function bed(i: number,j: number) {
    const d = Math.abs(i-6), u = wave % 2 ? i : 12-i;
    switch(l) {
      case 1: return (j===3 || j===7) && d>1;
      case 2: return j === 2 + Math.floor(u/2) || j === 6 + Math.floor(u/2);
      case 3: return (d===4 || d===1) && j>1 && j<8 && j!==4;
      case 4: return j===2+Math.floor(u/2) || (d===4 && j>2);
      case 5: return Math.abs(j-5)+d===5 || (d===0 && j>2 && j<7);
      case 6: return (j===3 || j===7) && (u+j)%4!==0 || (u===6 && j>2);
      case 7: return d===Math.abs(5-j) || d===6 && j%2===0;
      case 8: return (j===2||j===6) && d<=4 || (d===4 && j>2 && j<6) || (d===1 && j===4);
      case 9: return d===Math.abs(5-j) || (d===5 && j>2) || j===7 && i%2===0;
      default: return (j===6 && d<6) || (d%2===1 && j>=d%3+2 && j<6);
    }
  }
  const screenY = (a: number) => 205 + (a - 195) * height;
  const fromScreen = (p: Pt) => steer({ x: p.x, y: 195 + (p.y - 205) / height });
  let tapped = -1,
    blast = 0,
    root = 0,
    blight = 0,
    finale = 0;
  const exploding = new Float32Array(182);
  const gardenStats = c as GameCtx & { maxLives?: number };
  function emerge() {
    wave++;
    solo = false;
    keyed = false;
    clean = true;
    layout = l;
    blue = wave % 2 === 0;
    caps.fill(0);
    poison.clear();
    for (let j=1; j<=8; j++) for(let i=0; i<13; i++) {
      if (!bed(i,j)) continue;
      const k=j*13+i;
      caps[k]=l>=3 && j===3 ? 4 : 3;
      if ((l===2 || l>=4) && (i+j)%5===0) poison.add(k);
    }
    chains.push({ body: Array.from({ length: 11 }, (_, i) => 11 - i), dir: 1, up: false, fall: 0 });
    if ((wave % 2 === 0 && l>1) || l >= 6) chains.push({ body: [13, 14, 15, 16, 17], blue: true, dir: -1, up: false, fall: 0 });
    c.sfx("flip");
  }
  emerge();
  function steer(p: Pt) {
    tx = clamp(p.x, 36, 684);
    ty = clamp(p.y, call ? 911 : 749, 942);
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (t < 5*c.speed || immune > 0 || (call && (warn < 4*c.speed || active <= 0 || tapped >= 0))) return;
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
      if (a.wind && a.wind > 0) continue;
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
        // A poisoned dive used to cross into the gun lane in one step.
        // Hold on the lip for a real-time warning, even on the fastest field.
        if (!a.up && h >= 117 && h < 130 && a.wind === undefined) {
          a.wind = 0.72;
          if (sound("shaker", col(h))) c.fx.burst(col(h), screenY(row(h)), "#ffad57", 5);
          continue;
        }
        if (a.up) a.wind = undefined;
        a.dir *= -1;
        dest = h + (a.up ? -13 : 13);
        if (a.fall) a.fall--;
      }
      a.body.unshift(dest);
      a.body.pop();
    }
  }
  // Neighboring cells burst together. Voice one impact per front while every cell ripples.
  const last = { shaker: -Infinity, squish: -Infinity, bubbles: -Infinity, wood: -Infinity, bow: -Infinity };
  function sound(name: keyof typeof last, at: number) {
    const now = performance.now();
    if (now - last[name] < 155) return false;
    last[name] = now;
    c.sfx(name, { pan: (at - 360) / 400, vol: name === "bow" ? 0.3 : 0.52 });
    return true;
  }
  function cut(a: Chain, i: number) {
    if (solo && l>=7 && t % 1.6 > 1.24 && blast<=0) {
      const z = a.body[0] - 13;
      if (z >= 13) caps[z] = 2;
      return;
    }
    if (!keyed && a===chains.find(z=>!!z.blue===blue) && !!a.blue === blue && i === Math.min(3, a.body.length - 1)) {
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
      if (when > 0 && prev >= when && blast < when && Math.abs(col(root) - col(j)) <= (streak >= 3 ? 320 : 161)) detonate(j);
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
    if (!c.cruising && !call && t >= next && c.progress < quota()) {
      if (wave === total && c.progress === c.goal-1 && chains.length) return;
      if (!queen && wave === total && c.progress === c.goal-1) {
        queen = true;
        spiders.length = 0;
        flea = -1;
        loot = undefined;
        caps.fill(0);
        c.sfx("gong", {vol:0.55});
      }
      active = 0;
      call = c.round(3);
      warn = 0;
      tapped = -1;
      shots.length = 0;
      ty = 920;
      for (let i = 0; i < 3; i++) {
        const j = (marked[i] = 132 + i * 4);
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
    c.answer(ok, col(j), screenY(row(j)), w);
    shock = 0.06;
    for(const cell of marked) caps[cell]=0;
    streak = ok ? streak+1 : 0;
    if (ok) {
      caps[j] = 0;
      poison.clear();
      root = j;
      blast = 1.25;
      exploding[j] = 0.38;
      rapid = 8;
      barrier = 3;
      immune = 2.75;
      if (streak>=3 && repairs<2 && c.lives<(gardenStats.maxLives ?? 3)) {
        streak=0;
        repairs++;
        c.lives++;
        c.sfx("power");
        c.fx.burst(x,screenY(y),"#ffb5ad",14);
      }
      if (queen) {
        c.sfx("boombig");
        c.fx.burst(360,screenY(411),spore,40);
      }
      c.fx.burst(col(j), screenY(row(j)), "#a7ffe3", 15);
    } else {
      for(let k=0;k<117;k++) if(caps[k]) poison.add(k);
      blight = 1.14;
      rapid = 0;
      immune = 1.4;
      c.fx.burst(x, screenY(y), "#ef66f8", 24);
      caps[j] = 0;
      spawn = 0;
    }
    call = undefined;
    next = t + 2.55*c.speed;
  }
  function sparse() {
    let count = 0;
    for (let i = 117; i < caps.length; i++) if (caps[i] && ++count === 4) return false;
    return true;
  }
  function update(dt: number) {
    if (c.over) return;
    if (shock>0) {shock-=dt; return;}
    dt *= c.speed;
    active -= dt;
    wake -= dt;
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
    if(l>=4) scorp += threat(dt) * 134;
    if (scorp > 830) {
      c.sfx("guiro", { vol: 0.4 });
      scorp = -240;
      sy = 1 + ((sy + 2) % 9);
    }
    const venom = 13 * sy + Math.round((scorp - 48) / 52);
    if (scorp >= 30 && scorp <= 690 && caps[venom]) poison.add(venom);
    if (!queen && l>=6 && flea < 0 && t > drop && sparse()) {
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
    spawn -= threat(dt);
    web -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if(u || v) active=0.25;
    if (tapped < 0 && (u || v)) steer({ x: x + u * 655 * dt, y: y + v * 655 * dt });
    const r = Math.min(1, (dt * 1060) / Math.max(1, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (chains.length) {
      for (const a of chains) if (a.wind && a.wind>0) a.wind -= dt/c.speed;
      acc += threat(dt)*(blast>0&&streak>=2?.45:1);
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
    if (!queen && spawn <= 0 && l>=3) {
      side *= -1;
      hunt = blue ? T.bugBlue : T.bugRed;

      pass++;
      const match = pass % 3 !== 0;
      c.sfx("shaker", { pan: -side, vol: 0.42 });
      wake = 0.85;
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
      a.x += a.vx * threat(dt) * (wake>0 ? 0.15 : 1);
      a.y = clamp(a.base + (l>=8 ? 87 : 42) * Math.sin(a.x * 0.028), 730, 950);
      if (Math.hypot(a.x - x, a.y - y) < 48) {
        hurt();
        a.x = -Infinity;
      }
    }
    if (call && tapped >= 0 && Math.abs(x - col(marked[tapped])) < 12 && Math.abs(y - 920) < 20 && gun <= 0) {
      sound("bow", x);
      shots.push({ x: col(marked[tapped]), y: 885 });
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
            c.arcadePoints(bonus);
            c.extraCoins++;
            c.fx.popup(x, screenY(y - 65), "+" + bonus, "#ffdf87");
          }
        }
      if (!s.y) continue;
      const j = Math.round((s.x - 48) / 52),
        i = j + 13 * Math.round((s.y - 223) / 52);
      if (i < 0 || Math.abs(col(i) - s.x) > 22) continue;
      if (call) {
        if (!marked.includes(i)) continue;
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
          c.arcadePoints(3);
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
    if (l>=7 && step > 0 && step % 13 === 0 && web <= 0) {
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
    steer({ x: col(marked[i]), y: 920 });
  }
  navigate(c, aimPod, aimPod);
  function draw(g: G) {
    g.fillStyle = ["#162f38", "#302844", "#41243b", "#102855", "#22332d"][biome];
    g.fillRect(0, 0, 720, 1000);
    const painted = floor(g, soil, stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 420, dim: l===3 || l===9 ? 0.47 : 0.29 });
    g.save();
    canopy(g, 751, 274, t);
    if (!stage.wide) for(let j=0;j<6;j++) {
      const u=74+j*103;
      art(g, "r-firefly",u+19*Math.sin(t+j),837+31*Math.cos(t*1.4+j),21+(j%3)*6,{alpha:.5});
    }
    g.translate(shock>0 ? 4*Math.sin(shock*130):0, 205);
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
      if (k % 6 === 0 && !art(g, seed, a, b + 24, 52, { at: 1 })) { oval(g, a, b, 21, 15, "#8a5a3c"); slab(g, a - 7, b + 6, 14, 14, "#cfae86", 4); }
    }, 0.6);
    for (let i = 0; i < 182; i++) {
      const a = col(i),
        b = row(i);
      if (!painted) oval(g, a, b, 2.5, 2.5, "#568481");
      if (exploding[i] > 0) ring(g, a, b, (0.39 - exploding[i]) * 196, spore);
      if (!caps[i] || (call && i>=117)) continue;
      if(caps[i]>1)plinth(g,a-22,b+7,44,12,poison.has(i)?6:2,5);
      if ((caps[i]!==4&&token(g,poison.has(i)?20:19,a,b,35+caps[i]*6))||art(g, caps[i]===4 ? "gemblue" : seed, a, b + 24, 30 + caps[i] * 6, { at: 1 })) {
        if (poison.has(i)) ring(g, a, b, 27, "#ff82f6",4);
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
        const pic = token(g,i?(blue?9:10):34,u,v,i?51:61,i?t:Math.atan2(dy,dx))||art(g, i ? "centibody" : "centihead", u, v + 2 * Math.sin(t * 17 + i), i ? 54 : 58, { rot: Math.abs(dx) + Math.abs(dy) > 120 ? 0 : Math.atan2(dy, dx) });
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
        if (!keyed && a===chains.find(z=>!!z.blue===blue) && !!a.blue === blue && i === Math.min(3, a.body.length - 1)) art(g, "key", u, v, 36);
        if (solo && l>=7 && t%1.6>1.24) art(g,"e-bubble",u,v,72);
        if (!i && a.wind && a.wind>0) {
          line(g,u,868,u,938,"#ff9e4a99",12);
          art(g,"e-warn",u,897,56);
        }
        if (!i && boss) art(g,l===5?"e-silver":"e-gold",u,v-14,30);
        if (i && !pic) oval(g, u - 5, v - 6, 8, 6, "#e1f996");
        else if (!pic)
          for (const j of [-1, 1]) {
            line(g, u + j * 8, v - 9, u + j * 15, v - 24, "#ffcb65", 5);
            oval(g, u + j * 8, v, 4, 6, "#273f45");
          }
      }
    }
    if (queen && !finale) {
      const cx=360+55*Math.sin(2*t),cy=411+18*Math.sin(4*t);
      for(let i=10;i>=1;i--) {
        const a=t*1.7+i*0.54;
        art(g,"centibody",cx+150*Math.cos(a),cy+112*Math.sin(a),65);
      }
      art(g,boss ? l===10?"e-scorpion":"e-beetle":"centihead",cx,cy,boss?168:118,{rot:0.15*Math.sin(t*4)});
    }
    if(!queen && l>=4) art(g, "e-scorpion", scorp, row(13 * sy), 62);
    if(flea>0) art(g,"e-ladybug",col((wave*3)%12),flea,52);
    if (loot) art(g,"key",loot.x,loot.y,54);
    if (bunker > 0) label(g, "♥ " + Math.ceil(bunker), 57, 876, 30);
    for (const a of spiders) {
      if(wake>0 && a.vx*side>0) art(g,"e-warn",side>0?50:670,908,60);
      if (art(g, "e-beetle", a.x, a.y, 66, { rot: 0.4 * Math.sin(t * 9) })) continue;
      for (let j = -1; j <= 1; j++)
        for (const i of [-1, 1]) line(g, a.x, a.y, a.x + 32 * i, a.y + j * 22 + 7 * Math.sin(t * 23), "#ff91ab", 6);
      oval(g, a.x, a.y, 20, 18, "#b13668");

      oval(g, a.x + 4, a.y - 4, 7, 7, "#fee086");
    }
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 19, "#82fff4", 7);
    if (!token(g,38,x,y,105) && !art(g, "cannon", x, y + 6, 112)) {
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
        ring(g, a, b, 55, i === (tapped < 0 ? nearest() : tapped) ? "#ffda6b" : "#acbdc6", 3);
        c.item(g, w, call!.mode, a, b, 103, { box: 146, hl: +(c.hintOn && w === call!.target) });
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
      if(tapped>=0)return;
      active=0.25;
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
      if(tapped>=0)return;
      active=0.25;
      fromScreen(p);
    },
    move(p: Pt) {
      if (c.ptr.down && tapped<0) fromScreen(p);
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
