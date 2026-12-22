import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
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
  goal: 3,
  howto: {
    es: "Destruye el hongo indicado, esquiva arañas y elimina cada segmento.",
    en: "Clear the named mushroom, dodge spiders and destroy every segment.",
  },
  make: (c) => guided(c, "ciempies", () => garden(c, true)),
};
type Chain = {
  body: number[];
  dir: number;
  up: boolean;
  fall: number;
  blue?: boolean;
};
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
  const layouts = [T.sporeWall, T.sporeHall, T.sporeFunnel],
    numbers = ["", T.chargeOne, T.chargeTwo, T.chargeThree];
  const profiles = [
    [6,3,9,3,"#162f38","#224956"],
    [5,2,8,2,"#243044","#304d62"],
    [7,4,10,4,"#2c2544","#523b67"],
    [6,1,10,2,"#3b2f3b","#694956"],
    [4,2,8,4,"#2a3c37","#3b6556"],
    [8,5,11,3,"#222d54","#394b78"],
    [5,1,9,2,"#3f253a","#71394d"],
    [7,3,11,4,"#322b47","#554575"],
    [4,1,7,3,"#352d31","#615147"],
    [8,3,12,2,"#402630","#693844"],
  ] as const;
  const [middle,west,east,spacing,sky,lawn] = profiles[Math.min(9,Math.max(0,l-1))];
  const patches: number[] = [];
  let beat = 0,
    healed = 0,
    bonus = 0,
    roundStart = 0;
  function regrow() {
    rest = 2.1;
    beat = 1;
    bonus = 0;
    patches.length = 0;
    shots.length = spiders.length = 0;
    poison.clear();
    flea = -1;
    for (let j = 0; j < caps.length; j++)
      if (caps[j] && caps[j] < 3) patches.push(j);
    if (clean) {
      rapid = 6;
      c.extraCoins++;
    }
    barrier = 3;
    if (patches.length && radio && !call) c.say(numbers[1]);
    c.sfx("good");
  }
  function heal(dt: number) {
    rest = Math.max(0, rest - dt);
    if (beat < 3 && rest <= 2.1 - beat * 0.68) {
      beat++;
      for (const j of patches) {
        if (caps[j] >= beat) continue;
        caps[j] = beat;
        if (beat === 3) {
          score(3);
          bonus += 3;
          healed++;
          if (bonus <= 18) c.fx.burst(col(j), row(j), "#9bff9a", 8);
        }
      }
      if (patches.length) {
        if (radio && !call) c.say(numbers[beat]);
        c.sfx(beat === 3 ? "good" : "tick");
      }
    }
    if (!rest) {
      if (wave === total) {
        c.finish(true);
        return;
      }
      emerge();
      acc = 0;
      spawn = 2.7;
      if (call) {
        warn = 0;
        hits.fill(0);
        for (const j of marked) caps[j] = 3;
        c.say(call.target.es);
      }
    }
  }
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
  const gardenStats = c as GameCtx & { score?: number; maxLives?: number };
  const score = (n: number) =>
    (gardenStats.score = (gardenStats.score ?? 0) + n);
  function emerge() {
    wave++;
    roundStart = t;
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
            ? j % spacing === 0 && Math.abs(i - middle) > 1
            : layout === 1
              ? (i === west || i === east) && (j + l - 1) % 4 !== 0
              : Math.abs(i - middle) === Math.max(1, 6 - Math.floor(j / 2))
        )
          caps[j * 13 + i] = 3;
    if (radio && !call) c.say(layouts[layout]);
    chains.push({
      body: Array.from({ length: 11 }, (_, i) => 11 - i),
      dir: 1,
      up: false,
      fall: 0,
    });
    if (wave % 2 === 0 || l >= 6)
      chains.push({
        body: [13, 14, 15, 16, 17],
        blue: true,
        dir: -1,
        up: false,
        fall: 0,
      });
    c.sfx("flip");
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 36, 684);
    ty = clamp(p.y, 749, 942);
  }
  function hurt() {
    if (immune > 0) return;
    clean = false;
    immune = 2.4;
    c.fx.burst(x, y, "#ff9073", 16);
    if (--barrier === 0) {
      c.hurt(x, y);
      barrier = 3;
    } else c.sfx("bad");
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
      const turn =
        b < 0 || Math.floor(b / 13) !== Math.floor(h / 13) || caps[b] > 0;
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
      chains.push({
        body: tail,
        dir: -a.dir,
        up: a.up,
        blue: a.blue,
        fall: a.body.length ? 2 : 0,
      });
    }
    if (cell >= 13) caps[cell] = 2;
    c.fx.burst(col(cell), row(cell), "#ffd376", 10);
    c.sfx("pop");
  }
  let call: Round | undefined,
    next = 1.8,
    warn = 0;
  const marked = [132, 140],
    hits = [0, 0];
  emerge();
  function bloom(dt: number) {
    if (!radio) return;
    if (!call && t >= next && c.progress < c.goal) {
      call = c.round(2);
      warn = 0;
      hits.fill(0);
      for (let i = 0; i < 2; i++) {
        const j = (marked[i] = 131 + i * 7 + ((wave + step) % 4));
        caps[j] = 3;
      }
    }
    if (!call) return;
    warn += dt;
    if (warn > 5.6) {
      poison.add(marked[call.options.indexOf(call.target)]);
      call = undefined;
      next = t + 1;
    }
  }
  function purge(i: number) {
    if (!call || warn < 1.05 || ++hits[i] < 2) return;
    const w = call.target,
      ok = call.options[i] === w,
      j = marked[i];
    c.answer(ok, col(j), row(j), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      caps[j] = 0;
      poison.clear();
      rapid = 8;
      barrier = 3;
      immune = 2.75;
      c.fx.burst(col(j), row(j), "#a7ffe3", 15);
    } else {
      poison.add(marked[1 - i]);
      caps[j] = 0;
      spawn = 0;
    }
    call = undefined;
    next = t + 1.92;
  }
  function sparse() {
    let n = 0;
    for (let j = 117; j < caps.length; j++)
      if (caps[j] && ++n >= 4) return false;
    return true;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (rest > 0) {
      heal(dt);
      return;
    }
    t += dt;
    gun -= dt;
    rapid -= dt;
    bunker -= dt;
    if (loot) {
      loot.y += dt * 186;
      if (Math.hypot(x - loot.x, y - loot.y) < 57) {
        bunker = 7;
        loot = undefined;
        c.sfx("good");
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
      scorp = -240;
      sy = 1 + ((sy + 2) % 9);
    }
    const venom = 13 * sy + Math.round((scorp - 48) / 52);
    if (scorp >= 30 && scorp <= 690 && caps[venom]) poison.add(venom);
    if (flea < 0 && t > drop && sparse()) {
      flea = 215;
      drop = t + 9;
      if (radio) c.say(T.mushroom);
    }
    if (flea > 0) {
      flea += dt * 225;
      const j = ((wave * 3) % 12) + 13 * Math.round((flea - 223) / 52);
      if (j >= 117 && j < 169 && !marked.includes(j))
        caps[j] = j % 3 === 0 ? 4 : 3;
      if (flea > 933) flea = -1;
    }
    if (!solo && chains.reduce((n, a) => n + a.body.length, 0) === 1) {
      solo = true;
      if (radio) c.say(T.faceBug);
    }
    immune -= dt;
    spawn -= dt;
    web -= dt;
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if (u || v) steer({ x: x + u * 655 * dt, y: y + v * 655 * dt });
    const r = Math.min(
      1,
      (dt * 1060) / Math.max(1, Math.hypot(tx - x, ty - y)),
    );
    x += (tx - x) * r;
    y += (ty - y) * r;
    if (chains.length) {
      acc += dt;
      if (acc > (solo ? 0.186 : 0.252) - wave * 0.008 - l * 0.002) {
        acc = 0;
        step++;
        crawl();
      }
    }
    bloom(dt);
    if (spawn <= 0) {
      side *= -1;
      hunt = blue ? T.bugBlue : T.bugRed;
      if (radio && !call) c.say(hunt);
      pass++;
      const match = pass % 3 !== 0;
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
        a.x = -180;
      }
    }
    if (gun <= 0) {
      shots.push({ x, y: y - 22 });
      gun = rapid > 0 ? 0.085 : 0.158;
    }
    for (const s of shots) {
      s.y -= dt * 893;
      for (const a of spiders)
        if (Math.hypot(a.x - s.x, a.y - s.y) < 28) {
          c.fx.burst(a.x, a.y, "#ffb698", 8);
          a.x = -180;
          s.y = 0;
          if (a.match) {
            const bonus = Math.abs(y - a.y) < 58 ? 60 : 10;
            score(bonus);
            c.extraCoins++;
            c.fx.popup(x, y - 65, "+" + bonus, "#ffdf87");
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
          c.sfx("good");
        }
        if (!--caps[i]) {
          poison.delete(i);
          c.sfx("tick");
          c.fx.burst(col(i), row(i), "#ffd095", 4);
        }
      }
    }
    for (const a of chains)
      for (const h of a.body)
        if (Math.hypot(col(h) - x, row(h) - y) < 41) hurt();
    retain(shots, (s) => s.y > 180);
    retain(spiders, (s) => s.x > -50 && s.x < 770);
    retain(chains, (a) => a.body.length > 0);
    if (!chains.length && (wave < total || !radio || c.progress >= c.goal)) {
      regrow();
      return;
    }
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
      for (const i of a.body)
        if (row(i) > 700 && Math.abs(col(i) - x) < 81)
          h = row(i) > 841 ? 749 : 940;
    if (call) {
      dest = col(marked[call.options.indexOf(call.target)]);
      h = 844;
    }
    steer({ x: dest, y: h });
  }
  function draw(g: G) {
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    slab(g, 0, 716, 720, 266, lawn, 24);
    for (let i = 0; i < 182; i++) {
      const a = col(i),
        b = row(i);
      oval(g, a, b, 2.5, 2.5, "#568481");
      if (!caps[i]) continue;
      if (rest && patches.includes(i)) {
        ring(g, a, b, 20 + beat * 2, beat === 3 ? "#77ffb4" : "#ffd464");
        label(g, numbers[caps[i]], a, b - 27, 18, "#d6ffbe");
      }
      if (poison.has(i))
        label(g, "veneno", a, b - 23, 15 + 2 * Math.sin(t * 6), "#ff9bfc");
      slab(g, a - 8, b, 16, 21, "#ffe1b3", 6);
      oval(
        g,
        a,
        b - 4,
        11 + caps[i] * 4,
        6 + caps[i] * 3,
        poison.has(i) ? "#d672fc" : caps[i] === 4 ? "#ff0033" : "#d48649",
      );
      for (let j = 0; j < caps[i]; j++)
        oval(g, a - 10 + j * 10, b - 6, 3, 3, "#ffe6bd");
    }
    for (const a of chains) {
      for (let i = a.body.length - 1; i >= 0; i--) {
        const z = a.body[i],
          u = col(z),
          v = row(z);
        if (i && Math.abs(z - a.body[i - 1]) <= 13)
          line(g, u, v, col(a.body[i - 1]), row(a.body[i - 1]), "#50987b", 21);
        oval(g, u, v, 23, 22, "#163544");
        oval(g, u, v, 20, 19, i ? (a.blue ? "#5cb4ff" : "#fb6456") : "#ffca49");
        if (!keyed && !!a.blue === blue && i === Math.min(3, a.body.length - 1))
          label(g, "🔑", u, v, 25);
        if (solo && t % 1.2 <= 0.85) label(g, T.faceBug, u, v - 35, 18);
        if (i) oval(g, u - 5, v - 6, 8, 6, "#e1f996");
        else
          for (const j of [-1, 1]) {
            line(g, u + j * 8, v - 9, u + j * 15, v - 24, "#ffcb65", 5);
            oval(g, u + j * 8, v, 4, 6, "#273f45");
          }
      }
    }
    const b = row(13 * sy);
    for (let i = -1; i <= 1; i++) {
      line(g, scorp + i * 9, b - 8, scorp + i * 12, b - 21, "#c188ff", 4);
      line(g, scorp + i * 9, b + 8, scorp + i * 12, b + 21, "#c188ff", 4);
    }
    oval(g, scorp, b, 23, 13, "#9c43d9");
    oval(g, scorp + 11, b - 4, 4, 4, "#fff");
    line(g, scorp - 15, b, scorp - 34, b - 19, "#b27cde", 6);
    oval(g, scorp - 30, b - 21, 8, 5, "#ffe99d");
    if (flea > 0) {
      const fx = col((wave * 3) % 12);
      oval(g, fx, flea, 17, 21, "#df4c40");
      line(g, fx, flea - 18, fx, flea + 18, "#502937", 4);
      for (const j of [-1, 1]) oval(g, fx + 8 * j, flea, 4, 6, "#ffdf94");
    }
    if (loot) label(g, "🔑", loot.x, loot.y, 40);
    if (bunker > 0) label(g, "♥ " + Math.ceil(bunker), 57, 876, 30);
    if (call)
      call.options.forEach((w, i) => {
        const a = col(marked[i]),
          b = row(marked[i]);
        c.item(g, w, call!.mode, a, b, 94, {
          hl: +(c.hintOn && w === call!.target),
        });
        ring(
          g,
          a,
          b,
          55,
          warn < 1.05 ? "#acbdc6" : hits[i] ? "#ff765e" : "#ffda6b",
          1 - warn / 5.6,
        );
      });
    for (const a of spiders) {
      for (let j = -1; j <= 1; j++)
        for (const i of [-1, 1])
          line(
            g,
            a.x,
            a.y,
            a.x + 32 * i,
            a.y + j * 22 + 7 * Math.sin(t * 23),
            "#ff91ab",
            6,
          );
      oval(g, a.x, a.y, 20, 18, "#b13668");
      label(g, a.word, a.x, a.y - 33, 19);
      oval(g, a.x + 4, a.y - 4, 7, 7, "#fee086");
    }
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 19, "#82fff4", 7);
    for (const j of [-1, 1])
      line(g, x, y - 21, x + j * 35, y + 23, "#7bddd4", 14);
    oval(g, x, y, 17, 29, "#fff8bb");
    oval(g, x, y, 10, 14, "#215978");
    if (immune > 0) ring(g, x, y, 44, "#bafff8");
    if (rest > 0 && patches.length) {
      slab(g, 212, 512, 296, 75, "#082635ee", 20);
      label(
        g,
        numbers[beat] + "   +" + bonus,
        360,
        549,
        37,
        beat === 3 ? "#7bffb3" : "#ffe589",
      );
    }
    slab(g, 8, 149, 704, 49, "#11212b", 12);
    label(g, "⚑ " + wave + " / " + total, 125, 174);
    label(
      g,
      rest && patches.length
        ? numbers[beat] + "  +" + bonus
        : t - roundStart < 2 || rest
          ? layouts[layout]
          : (blue ? T.bugBlue : T.bugRed) + " 🔑 " + kills,
      360,
      174,
    );
    label(g, "♥ ".repeat(barrier), 585, 174, 23, "#ff998e");
  }
  onSurge(c, () => {
    poison.clear();
    barrier = 3;
    rapid = 10;
  });
  return {
    draw,
    update,
    solve,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    down: steer,
    move(p: Pt) {
      if (c.ptr.down) steer(p);
    },
    gardenKit: () => ({ barrier, rapid: rapid > 0 }),
    dbg: () => ({
      t,
      layout,
      call,
      marked,
      hits,
      rest,
      beat,
      healed,
      bonus,
      patches,
      warn,
      blue,
      loot,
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
