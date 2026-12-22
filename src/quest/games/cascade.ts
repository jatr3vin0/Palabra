import { onBoardInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { slab, oval, line, ring, type G } from "./field";
export const honda: GameDef = {
  id: "honda",
  mechanic: "slingshot",
  name: { es: "La Honda de David", en: "David's Sling" },
  icon: "🪨",
  theme: "desert",
  goal: 2,
  howto: {
    es: "Arrastra y suelta. La torre nombrada devuelve tu tiro.",
    en: "Pull back and release. The named tower refunds your shot.",
  },
  make: (c) => guided(c, "honda", () => cascade(c, true)),
};
// Terrace heights are collision surfaces. Later rounds rotate the foundation
// profile, so the terrain changes which tower can be hit from the side.
const terraces = [
  { name: "Patio del Guijarro", glow: "#ffda91", ledge: [0, 0, 0], lane: [357, 487, 617], wind: [44, -55, 44], boon: "Mira extendida", power: "sight" },
  { name: "La Veta", glow: "#ddddfa", ledge: [0, 18, 0], lane: [353, 488, 622], wind: [58, -67, 51], boon: "Piedra pesada", power: "heavy" },
  { name: "Puente de las Ráfagas", glow: "#a4dcff", ledge: [19, 0, 13], lane: [352, 490, 630], wind: [-78, 68, -59], boon: "Viento en calma", power: "calm" },
  { name: "Gradas del Peregrino", glow: "#ffbf98", ledge: [0, 17, 31], lane: [352, 483, 615], wind: [61, -63, -72], boon: "Piedra de rebote", power: "bounce" },
  { name: "Falla del Desánimo", glow: "#f7a1ac", ledge: [35, 2, 21], lane: [355, 484, 609], wind: [-68, -61, 58], boon: "Derrumbe", power: "crumble" },
  { name: "Arcos de Cristal", glow: "#a3fff1", ledge: [8, 8, 14], lane: [357, 487, 617], wind: [-57, 78, -59], boon: "Escudos abiertos", power: "open" },
  { name: "Vereda del Refugio", glow: "#d8f18f", ledge: [33, 20, 5], lane: [356, 488, 622], wind: [-58, 61, 74], boon: "Dos piedras", power: "reserve" },
  { name: "Bóveda de las Tres Alas", glow: "#edb9fc", ledge: [24, 5, 34], lane: [365, 491, 620], wind: [61, -76, 84], boon: "Piedra de oro", power: "gold" },
  { name: "El Camino de la Polvareda", glow: "#ff9b78", ledge: [16, 7, 0], lane: [357, 487, 617], wind: [-84, 80, -86], boon: "Cadena reforzada", power: "shards" },
  { name: "Cantera de Humillación", glow: "#ffe498", ledge: [32, 8, 24], lane: [352, 482, 616], wind: [82, -86, 88], boon: "Onda de impacto", power: "wave" },
];
const sides = [-1, 1] as const;
const ax = 163,
  ay = 727,
  ground = 892;
type Piece = Pt & {
  w: number;
  h: number;
  vy: number;
  vx: number;
  col: number;
  kind: "gem" | "wood" | "stone" | "cap";
  hp: number;
};
type Orb = Pt & { vx: number; vy: number };
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  col = "#fff8da",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function cascade(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const terrace = terraces[Math.min(10, Math.max(level, 1)) - 1];
  const platforms = [ground, ground, ground];
  let favor = false, favorFlash = 0, stored = false, charged = false, extraOpen = 0;
  type Shard = Orb & { source: number; life: number };
  const shards: Shard[] = [];
  const results = [0, 0, 0, 0, 0];
  const tints = ["#edbf82", "#7ad9ff", "#ff7950", "#bf9fff"];
  const noop = () => {};
  let layout = 0;
  function announce(text: string) {
    const id = layout;
    if (radio)
      (c.say as (word: string, played: () => void, current: () => boolean) => void)(
        text, noop, () => !c.over && id === layout,
      );
  }
  const pieces: Piece[] = [],
    bits: Orb[] = [];
  let stage = 1,
    stock = 0,
    orb: Orb | undefined,
    handle: Pt | undefined,
    aim = { x: 97, y: 817 },
    cool = 0,
    clear = 0,
    spent = 0,
    chain = 0,
    direct = 0,
    age = 0,
    boost = false,
    retry = false;
  let call: Round | undefined,
    refunds = 0;
  const verbs = [T.breakH, T.flyA, T.fallingBridge, T.divideH],
    materials = [T.woodH, T.glassH, T.stoneH];
  const materialCall = () => goalKind === 0 ? T.nextWoodH : materials[goalKind];
  let chosen = 0,
    verb = 0,
    wind = 0,
    clock = 0,
    gold = false,
    wild = false,
    reveal = 0,
    unlock = false,
    first = -1,
    medal = 0,
    fallen = 0,
    cascadeMask = 0,
    multiplier = 1,
    impactScore = 0,
    shotScore = 0,
    chainFlash = 0,
    fullFlash = 0,
    penalized = false,
    blocked = false,
    activated = false;
  const banners = [
    { x: 252, y: 430, name: "arriba" },
    { x: 235, y: 687, name: "abajo" },
    { x: 417, y: 366, name: "lejos" },
  ];
  let sign = -1,
    goalKind = 0,
    goalVerb = 0,
    prior = false;
  const material = (p: Piece) =>
    p.kind === "wood" ? 0 : p.kind === "cap" ? 1 : p.kind === "stone" ? 2 : -1;
  function earn(bit: number, x: number, y: number) {
    if (medal & bit) return;
    medal |= bit;
    if (medal === 7) {
      fullFlash = 1.45;
      c.extraCoins += 3;
      c.fx.burst(360, 358, "#fff094", 45);
      c.sfx("good");
    }
    c.fx.burst(x, y, "#ffde68", 19);
    c.fx.popup(x, y - 45, "★", "#ffe080");
  }
  function collect(a: Orb) {
    if (unlock) return;
    for (let i = 0; i < banners.length; i++) {
      const b = banners[i];
      if (Math.abs(a.x - b.x) > 43 || Math.abs(a.y - b.y) > 21) continue;
      sign = i;
      unlock = true;
      reveal = 8;
      c.sfx("good");
      c.fx.burst(b.x, b.y, "#6affef", 20);
      c.fx.popup(b.x, b.y - 37, b.name + " +8", "#9fffea");
      break;
    }
  }
  const split: Orb[] = [],
    gems: Piece[] = [];
  const preview: Orb = { x: ax, y: ay, vx: 0, vy: 0 };
  const itemStyle = { hl: 0 };

  const cycle = (t: number) => (t + (stage - 1) * (level - 1) * 0.035) % 3;
  const opening = 2.12 - (level - 1) * 0.024;
  const open = (t = clock) => t < extraOpen || cycle(t) < opening;
  function bless(x: number, y: number) {
    if (favor) return;
    favor = true;
    favorFlash = 1.75;
    switch (terrace.power) {
      case "sight": reveal = Math.max(reveal, 6); break;
      case "heavy":
      case "bounce":
      case "open": stored = true; break;
      case "calm": wind = 0; break;
      case "reserve": stock += 2; break;
      case "gold": gold = true; break;
    }
    c.fx.burst(x, y, terrace.glow, 36);
    c.fx.burst(x, y, "#fff6ce", 20);
    c.sfx("jump");
  }
  function make() {
    layout++;
    blocked = prior = favor = false;
    favorFlash = 0;
    goalKind = (level + stage) % (stage === 1 ? 2 : 3);
    goalVerb = (level + stage - 2) % 4;
    if (!retry || !call)
      call =
        radio && c.progress < Math.ceil((stage * c.goal) / 5)
          ? c.round(2)
          : undefined;
    gems.length = 0;
    pieces.length = bits.length = split.length = shards.length = 0;
    if (retry) gold = stored = false;
    extraOpen = terrace.power === "open" && stored && call ? 7 : 0;
    if (extraOpen) stored = false;
    fullFlash = chainFlash = fallen = cascadeMask = shotScore = 0;
    multiplier = 1;
    wild = activated = boost = penalized = false;
    medal = 0;
    clock = 0;
    wind = stage < 3 ? 0 : terrace.wind[stage - 3];
    if (radio) {
      if (retry && call) c.say(call.target.es);
      if (wind) announce(wind > 0 ? T.windRightH : T.windLeftH);
      announce(materialCall());
    }
    orb = handle = undefined;
    cool = clear = 0;
    stock = level >= 7 ? 5 : 6;
    retry = false;
    for (let col = 0; col < 3; col++) {
      const x = terrace.lane[col];
      const height = terrace.power === "shards" && stage === 1 ? 11 : terrace.ledge[(col + stage - 1) % 3];
      let y = platforms[col] = ground - height;
      function add(kind: Piece["kind"], w: number, h: number) {
        pieces.push({
          x,
          y: y - h / 2,
          w,
          h,
          kind,
          hp: kind === "stone" ? 2 : 1,
          col,
          vy: 0,
          vx: 0,
        });
        if (kind === "gem") gems.push(pieces[pieces.length - 1]);
        y -= h;
      }
      const count = [
        [1, 2, 3],
        [2, 3, 1],
        [3, 1, 2],
        [3, 4, 3],
        [2, 4, 4],
      ][stage - 1][(col + level + 1) % 3];
      if (stage > 2 && col === 0) add("stone", 112, 42);
      for (let j = 0; j < count; j++)
        add(
          j === 0 && stage > 1 && col === level % 3 ? "stone" : "wood",
          78,
          79,
        );
      add("cap", 111, 29);
      add("gem", 58, 58);
      if (stage >= 3 && col === (level + stage) % 3) add("stone", 95, 52);
      if (stage === 5 && col === 2) add("cap", 110, 26);
    }
  }
  make();
  function ball(p: Pt, a: Orb = { x: ax, y: ay, vx: 0, vy: 0 }): Orb {
    const dx = clamp(ax - p.x, 11, 148),
      dy = clamp(p.y - ay, -30, 155);
    a.x = ax;
    a.y = ay;
    a.vx = dx * 5.9;
    a.vy = -dy * 6.65;
    return a;
  }
  function project(a: Orb, dt: number) {
    a.x += dt * a.vx + dt * dt * wind * 0.5;
    a.vx += dt * wind;
    a.y += dt * a.vy + dt * dt * 561;
    a.vy += dt * 1122;
  }
  function hit(a: Orb, cautious = false) {
    for (const p of pieces) {
      // Reject a near graze on an incorrect tower when choosing a trajectory.
      // Frame lengths and subdivision can change the exact collision sample.
      const margin = cautious && call && p.col < 2 && call.options[p.col] !== call.target ? 19 : 15;
      if (
        p.hp > 0 &&
        Math.abs(p.x - a.x) < p.w / 2 + margin &&
        Math.abs(p.y - a.y) < p.h / 2 + margin
      )
        return p;
    }
  }
  function breakPiece(p: Piece, force = 1) {
    if (!p.hp || (call && p.col < 2)) return;
    p.hp = Math.max(0, p.hp - force);
    if (!p.hp) {
      shotScore += p.kind === "gem" ? 250 : p.kind === "stone" ? 120 : 60;
      if (p.kind === "gem") {
        const flag = 1 << p.col;
        if (cascadeMask & flag && fallen) {
          multiplier++;
          chainFlash = 1.25;
          c.extraCoins += multiplier + 1;
          announce(T.chainH);
          c.fx.popup(p.x, p.y - 62, T.chainH + " ×" + multiplier, "#fff486");
          c.fx.burst(p.x, p.y, "#66ffdf", 38);
        }
        fallen |= flag;
        // Two heavy chips travel sideways. Ordinary particles are visual only.
        for (let dir = -1; dir <= 1; dir += 2)
          if (p.col + dir >= 0 && p.col + dir < 3)
            shards.push({
              source: p.col,
              x: p.x,
              y: p.y,
              vx: dir * 455,
              vy: -184,
              life: favor && terrace.power === "shards" ? 0.58 : 0.46,
            });
      }
      if (material(p) === goalKind) earn(1, p.x, p.y);
      if (verb === goalVerb && (activated || verb === 0)) earn(2, p.x, p.y);
      c.fx.burst(p.x, p.y, p.kind === "gem" ? "#53fff7" : "#ffdd86", 12);
      for (let j = -2; j <= 2; j++)
        bits.push({ x: p.x, y: p.y, vx: j * 81, vy: -88 - j * j * 29 });
    }
  }
  function debris(dt: number) {
    let count = 0;
    for (const chip of shards) {
      project(chip, dt);
      chip.life -= dt;
      if (chip.life <= 0 || chip.y > ground) continue;
      const neighbor = chip.source + Math.sign(chip.vx);
      if (call && neighbor < 2) continue;
      for (const p of pieces) {
        if (
          !p.hp ||
          p.col !== neighbor ||
          p.kind === "gem" ||
          Math.abs(p.x - chip.x) > p.w / 2 + 10 ||
          Math.abs(p.y - chip.y) > p.h / 2 + 10
        )
          continue;
        breakPiece(p, favor && terrace.power === "shards" ? 2 : 1);
        if (!p.hp) cascadeMask |= 1 << neighbor;
        c.fx.burst(chip.x, chip.y, "#76ffea", 11);
        chip.life = 0;
        break;
      }
      if (chip.life > 0) shards[count++] = chip;
    }
    shards.length = count;
  }
  function collide(p: Piece) {
    if (blocked || p.hp <= 0) return;
    if (call && p.col < 2 && p.kind === "gem" && !open() && !wild) {
      blocked = true;
      c.sfx("bad");
      c.fx.burst(p.x, p.y, "#b39bff", 9);
      return;
    }
    const clean = first === -1;
    if (clean) first = p.col;
    if (call && p.col < 2) {
      const w = call.target,
        ok = call.options[p.col] === w;
      c.answer(ok, p.x, p.y, w, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (!ok) {
        penalized = blocked = true;
        c.fx.burst(p.x, p.y, "#ff4559", 26);
        return;
      }
      call = undefined;
      if (clean) {
        stock++;
        refunds++;
        gold = p.kind === "gem";
        if (gold) earn(4, p.x, p.y);
      }
      boost = true;
      bless(p.x, p.y);
    } else if (!call && clean && p.kind === "gem") {
      gold = true;
      earn(4, p.x, p.y);
    }
    if (!prior && material(p) >= 0) {
      prior = true;
      if (material(p) === goalKind) {
        c.extraCoins += 2;
        c.fx.popup(p.x, p.y - 79, materials[goalKind] + " +2", "#b0fff7");
      }
    }
    if (p.kind === "gem") direct++;
    // A correct order sends a shock through the tower. A stone foundation
    // still needs a heavy round or two separate hits.
    breakPiece(p, wild || verb === 0 || (charged && terrace.power === "heavy") ? 2 : 1);
    if (favor && terrace.power === "crumble" && clean) {
      const base = pieces.find((q) => q.hp && q.col === p.col && q.kind === "wood");
      if (base) breakPiece(base);
    }
    if (verb === 2 || wild || (favor && terrace.power === "wave" && clean)) {
      c.fx.burst(p.x, p.y, "#ff733a", 35);
      for (const q of pieces)
        if (
          q !== p &&
          q.hp &&
          Math.hypot(q.x - p.x, q.y - p.y) < (q.kind === "wood" ? 184 : 132) &&
          q.kind !== "gem"
        )
          breakPiece(q, q.kind === "stone" && !wild ? 1 : 2);
    }
    if (verb === 0 && p.kind === "cap") c.extraCoins++;
    if (boost)
      for (const b of pieces)
        if (
          b !== p &&
          b.kind !== "stone" &&
          b.kind !== "gem" &&
          Math.hypot(b.x - p.x, b.y - p.y) < 145
        )
          breakPiece(b);
    c.sfx("pop");
  }
  function settle(dt: number) {
    for (const p of pieces) {
      if (!p.hp) continue;
      p.vy += dt * 1070;
      p.y += dt * p.vy;
      let floor = platforms[p.col],
        base: Piece | undefined;
      for (const a of pieces)
        if (
          a.hp &&
          a.y > p.y &&
          Math.abs(p.x - a.x) < (p.w + a.w) / 2 &&
          a.y - a.h / 2 < floor
        ) {
          floor = a.y - a.h / 2;
          base = a;
        }
      if (p.y + p.h / 2 >= floor - 0.01) {
        p.y = floor - p.h / 2;
        if (p.kind === "gem" && p.vy > 211) {
          chain++;
          breakPiece(p);
          c.sfx("jump");
        } else if (
          p.vy > 340 &&
          base &&
          base.kind === "wood" &&
          p.kind === "cap"
        )
          breakPiece(base);
        p.vy = 0;
      }
    }
  }
  function shoot(p: Pt) {
    if (c.over || clear || cool || orb || !stock) return;
    verb = chosen;
    wild = gold;
    charged = stored;
    stored = false;
    gold = penalized = blocked = activated = false;
    fallen = cascadeMask = shotScore = 0;
    multiplier = 1;
    first = -1;
    unlock = false;
    orb = ball(p);
    handle = undefined;
    stock--;
    spent++;
    boost = false;
    age = 0;
    c.sfx("flip");
  }
  function act() {
    if (orb && !boost) {
      activated = true;
      boost = true;
      if (verb === 3 || wild)
        for (const d of sides) split.push({ ...orb, vy: orb.vy + d * 217 });
      if (verb === 2 || wild)
        for (const p of pieces)
          if (p.hp && Math.hypot(orb.x - p.x, orb.y - p.y) < 117) collide(p);
      if (verb === 1) orb.vy = Math.max(440, orb.vy + 650);
      else if (verb === 0) orb.vy += 380;
      c.sfx("jump");
    } else shoot(aim);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    clock += dt;
    if (!orb && !cool && !clear) reveal = Math.max(0, reveal - dt);
    chainFlash -= dt;
    fullFlash -= dt;
    favorFlash -= dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (!retry) {
          if (stage === 5) {
            c.finish(true);
            return;
          }
          stage++;
        }
        make();
      }
      return;
    }
    const steps = Math.ceil(dt * 155);
    for (let i = 0; i < steps; i++) {
      const d = dt / steps;
      let live = 0;
      for (const a of bits) {
        project(a, d);
        if (a.y < ground) bits[live++] = a;
      }
      bits.length = live;
      debris(d);
      for (let j = split.length - 1; j >= 0; j--) {
        const s = split[j];
        project(s, d);
        collect(s);
        const q = hit(s);
        if (q) collide(q);
        if (q || s.y >= ground || s.x > 740) split.splice(j, 1);
      }
      if (orb) {
        age += d;
        project(orb, d);
        collect(orb);
        const p = hit(orb);
        if (p) collide(p);
        const floor = shotFloor(orb);
        if (!p && orb.y >= floor && charged && terrace.power === "bounce" && orb.x < 644) {
          charged = false;
          bounce(orb, floor);
          c.fx.burst(orb.x, orb.y, terrace.glow, 18);
        } else if (p || orb.y >= floor || orb.x > 752 || age > 2.25) {
          orb = undefined;
          cool = 1.2;
        }
      }
      settle(d);
    }
    if (cool) {
      cool = Math.max(0, cool - dt);
      if (
        !cool &&
        (split.length || shards.length || pieces.some((p) => p.hp && p.vy > 0))
      )
        cool = 0.06;
      if (!cool) {
        impactScore += shotScore * multiplier;
        if (!call && !pieces.some((p) => p.hp && p.kind === "gem")) {
          clear = 1.45;
          results[stage - 1] = medal;
          c.extraCoins +=
            stock +
            Number(!!(medal & 1)) +
            Number(!!(medal & 2)) +
            Number(!!(medal & 4));
          c.sfx("good");
        } else if (!stock) {
          retry = true;
          clear = 1.4;
          if (!penalized) c.hurt(ax, ay);
        }
      }
    }
  }
  function dir(d: Dir) {
    if (orb || cool || clear) return;
    if (d === "down" && aim.y <= ay - 30) {
      chosen = (chosen + 1) % 4;
      return;
    }
    if (d === "left" || d === "right")
      aim.x = clamp(aim.x + (d === "left" ? -5 : 5), 15, 152);
    else aim.y = clamp(aim.y + (d === "up" ? 5 : -5), ay - 30, ay + 155);
  }
  function shotFloor(a: Orb) {
    for (let i = 0; i < 3; i++)
      if (Math.abs(a.x - terrace.lane[i]) < 55) return platforms[i];
    return ground;
  }
  function bounce(a: Orb, floor: number) {
    a.y = floor - 2;
    a.vy = -Math.max(290, a.vy * 0.7);
  }
  function solve() {
    if (clear || cool || orb || c.over) return;
    let best = -Infinity,
      choice: Pt | undefined;
    const remaining = new Set(
      pieces.filter((p) => p.hp && p.kind === "gem").map((p) => p.col),
    );
    for (let x = 20; x < 151; x += 5)
      for (let y = 712; y < 884; y += 5) {
        const a = ball({ x, y });
        for (let i = 0; i < 330 && a.x < 742 && a.y < shotFloor(a); i++) {
          project(a, 1 / 155);
          const p = hit(a, true);
          if (!p) continue;
          if (call && p.col < 2 && call.options[p.col] !== call.target) break;
          if (
            call &&
            p.kind === "gem" &&
            !open(clock + (i + 5) / 155) &&
            !gold
          )
            break;
          const value =
            (call && call.options[p.col] === call.target ? 400 : 0) +
            (remaining.has(p.col) ? 200 : 0) +
            (p.kind === "wood"
              ? 55
              : p.kind === "cap"
                ? 33
                : p.kind === "gem"
                  ? 22
                  : 0) -
            Math.abs(p.y - a.y) * 0.2 -
            Math.abs(i - 63) * 0.09;
          if (value > best) {
            best = value;
            choice = { x, y };
          }
          break;
        }
      }
    if (choice) shoot(choice);
  }
  function anchor(g: G, x: number, y: number, ratio: number) {
    g.save();
    g.translate(x, y);
    const fit =
      ratio < 1
        ? Math.min(1.25, 1 / Math.sqrt(ratio))
        : Math.max(0.83, 1 / ratio);
    g.scale(fit * ratio, fit);
    g.translate(-x, -y);
  }
  function draw(g: G) {
    const ratio = g.canvas.width
      ? (g.canvas.height * 0.72) / g.canvas.width
      : 1;

    g.fillStyle = "#433965";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    anchor(g, 548, 388, ratio);
    oval(g, 548, 388, 108, 108, "#ffdc8d26");
    oval(g, 548, 388, 95, 95, "#ffdc8d");
    g.restore();
    for (let i = 0; i < 8; i++)
      oval(g, i * 126 - 65, 929, 174, 205 + 118 * Math.sin(i * 4), "#9c595f");
    g.fillStyle = "#402b49";
    g.fillRect(0, ground, 720, 120);
    line(g, 0, ground, 720, ground, "#f4c876", 10);
    for (let i = 0; i < 3; i++) {
      const x = terrace.lane[i], y = platforms[i];
      if (y === ground) continue;
      slab(g, x - 55, y, 110, ground - y + 7, "#342941", 5);
      slab(g, x - 53, y, 106, 6, terrace.glow, 3);
      for (let j = -35; j < 40; j += 23)
        line(g, x + j, y + 7, x + j - 8, ground + 3, "#e39b755a", 4);
    }
    for (const p of pieces) {
      if (!p.hp) continue;
      const { x, y, w, h, kind } = p;
      if (kind === "gem") {
        anchor(g, x, y, ratio);
        oval(g, x, y, 28, 28, "#134462");
        ring(g, x, y, 25, "#59ffef");
        if (call && p.col < 2) {
          const phase = (clock * Math.PI * 2) / 3;
          line(
            g,
            x + 34 * Math.cos(phase),
            y + 34 * Math.sin(phase),
            x + 34 * Math.cos(phase + 0.6),
            y + 34 * Math.sin(phase + 0.6),
            open() ? "#61ffcf" : "#ff708f",
            7,
          );
        }
        if (call && !open() && p.col < 2) {
          ring(g, x, y - 5, 10, "#ffc287");
          slab(g, x - 14, y - 4, 28, 18, "#ffc287", 4);
          line(g, x, y, x, y + 8, "#673650", 4);
        } else {
          g.save();
          g.translate(x, y);
          g.rotate(Math.PI / 4);
          slab(g, -14, -14, 28, 28, "#49cfe4", 4);
          slab(g, -12, -12, 19, 19, "#83fff7", 3);
          slab(g, -11, -11, 10, 10, "#fff", 2);
          g.restore();
        }
        g.restore();
      } else {
        slab(
          g,
          x - w / 2,
          y - h / 2,
          w,
          h,
          kind === "stone" ? "#516079" : "#843f31",
          6,
        );
        slab(
          g,
          x - w / 2 + 5,
          y - h / 2 + 5,
          w - 10,
          h - 11,
          kind === "stone" ? "#8893ae" : kind === "cap" ? "#83ebff" : "#e79752",
          4,
        );
        if (kind === "stone" && p.hp === 1) {
          line(g, x - 23, y - h / 2, x - 13, y, "#38264c", 5);
          line(g, x - 13, y, x - 32, y + h / 2, "#38264c", 5);
        }
        if (kind === "wood")
          for (const j of sides)
            line(g, x - 28, y + j * 29, x + 28, y - j * 29, "#ffbe74", 8);
        label(
          g,
          materials[kind === "wood" ? 0 : kind === "cap" ? 1 : 2],
          x,
          y,
          15,
          "#201a38",
        );
      }
    }
    if (call)
      for (let i = 0; i < call.options.length; i++) {
        const gem = gems[i],
          w = call.options[i];
        const y = gem.y - 141;
        line(g, gem.x, y + 30, gem.x, gem.y - 26, "#fff5cd", 4);
        itemStyle.hl = +(c.hintOn && w === call.target);
        anchor(g, gem.x, y, ratio);
        c.item(g, w, call.mode, gem.x, y, ratio < 0.7 ? 124 : 100, itemStyle);
        g.restore();
      }
    for (const a of bits)
      if (a.y < ground) slab(g, a.x, a.y, 12, 11, "#ffbf79", 3);
    line(g, ax, ground, ax, ay + 63, "#4d2931", 28);
    for (const j of sides)
      line(g, ax, ay + 70, ax + j * 36, ay, "#633630", 21);
    if (!orb && !cool && !clear) {
      const p = handle ?? aim;
      for (const j of sides) line(g, ax + j * 36, ay, p.x, p.y, "#4b2458", 9);
      const a = ball(p, preview);
      let oneBounce = stored && terrace.power === "bounce";
      for (let i = 1; i <= (reveal > 0 ? 350 : 63); i++) {
        project(a, 1 / 155);
        const target = hit(a);
        if (target) {
          if (reveal > 0) ring(g, a.x, a.y, 18, "#83ffde");
          break;
        }
        if (a.x > 735) break;
        const floor = shotFloor(a);
        if (a.y >= floor) {
          if (!oneBounce || a.x >= 644) break;
          oneBounce = false;
          bounce(a, floor);
        }
        if (i % 7 === 0)
          oval(g, a.x, a.y, 5 * ratio, 5, reveal > 0 ? "#83ffde" : "#fff3c4");
      }
      anchor(g, p.x, p.y, ratio);
      oval(g, p.x, p.y, 24, 24, gold ? "#ffe264" : tints[chosen]);
      ring(g, p.x, p.y, 27, stored ? terrace.glow : "#fff6c2");
      if (stored) ring(g, p.x, p.y, 33, terrace.glow);
      g.restore();
    }
    for (const a of shards) {
      line(
        g,
        a.x,
        a.y,
        a.x - a.vx * 0.067,
        a.y - a.vy * 0.067,
        "#60ffdb99",
        11,
      );
      oval(g, a.x, a.y, 12, 12, "#adfff9");
    }
    if (orb) {
      line(
        g,
        orb.x,
        orb.y,
        orb.x - orb.vx * 0.046,
        orb.y - orb.vy * 0.046,
        wild ? "#ffe339" : tints[verb],
        13,
      );
      anchor(g, orb.x, orb.y, ratio);
      oval(g, orb.x, orb.y, 20, 20, "#322240");
      oval(g, orb.x, orb.y - 2, 17, 17, wild ? "#ffe143" : tints[verb]);
      oval(g, orb.x - 5, orb.y - 7, 6, 5, "#fff5da");
      if (wild || boost) ring(g, orb.x, orb.y, 25, "#fff2b1");
      g.restore();
    }
    slab(g, 29, 164, 662, 61, "#302542");
    label(g, "⚑ " + stage + " / 5", 146, 194);
    label(g, "● " + stock, 353, 194);
    label(g, "◆ " + (direct + chain) + "   " + impactScore, 559, 194, 21);
    if (chainFlash > 0 || fullFlash > 0) {
      slab(g, 199, 335, 322, 58, "#342039", 18);
      label(
        g,
        chainFlash > 0 ? T.chainH + " ×" + multiplier : "★ ★ ★   +3",
        360,
        364,
        31,
        "#ffec79",
      );
    }
    if (favorFlash > 0) {
      slab(g, 174, 536, 372, 53, "#312446", 14);
      label(g, terrace.boon, 360, 562, 28, terrace.glow);
    }
    if (clear) {
      slab(g, 230, 434, 260, 78, "#2a1c3e", 22);
      if (retry) label(g, "↶", 360, 471, 58);
      else
        for (let i = 0; i < 3; i++)
          label(
            g,
            medal & (1 << i) ? "★" : "☆",
            285 + 75 * i,
            472,
            52,
            "#ffde6b",
          );
    }
    for (let i = 0; i < 4; i++) {
      slab(g, i * 177 + 6, 908, 170, 76, i === chosen ? "#b14e27" : "#292440");
      label(g, verbs[i], 91 + i * 177, 945, 21);
    }
    for (const s of split) oval(g, s.x, s.y, 16 * ratio, 16, "#ff8647");
    for (let i = 0; i < banners.length; i++) {
      const b = banners[i];
      slab(
        g,
        b.x - 42,
        b.y - 17,
        84,
        34,
        sign === i && reveal > 0 ? "#147264" : "#572851",
        9,
      );
      label(g, b.name, b.x, b.y, 19);
    }
    slab(g, 27, 229, 666, 44, "#20243e", 13);
    for (let i = 0; i < 3; i++) {
      const text =
        i === 0 ? materials[goalKind] : i === 1 ? verbs[goalVerb] : "◆";
      label(
        g,
        (medal & (1 << i) ? "★ " : "☆ ") + text,
        146 + 214 * i,
        251,
        22,
        medal & (1 << i) ? "#ffdd61" : "#ffffff",
      );
    }
    if (wind) label(g, wind > 0 ? T.windRightH : T.windLeftH, 362, 292, 19);
    for (let j = 0; j < stage - 1; j++)
      for (let bit = 0; bit < 3; bit++)
        oval(
          g,
          520 + j * 43 + bit * 10,
          287,
          4,
          4,
          results[j] & (1 << bit) ? "#ffe056" : "#615270",
        );
    if (gold || (wild && orb))
      for (let i = 0; i < 4; i++)
        line(g, 17 + i * 177, 917, 166 + i * 177, 917, "#ffdf64", 5);
    if (reveal > 0) label(g, "⋯ " + Math.ceil(reveal), 99, 369, 24, "#b8fffc");
    if (wind)
      for (let i = 0; i < 5; i++) {
        const X = (720 + ((120 * i + clock * wind) % 720)) % 720,
          Y = 311 + i * 45 + Math.sin(clock * 3 + i) * 7;
        line(g, X, Y, X - wind * 0.53, Y + 6, "#ffe9ac", 3);
        oval(g, X, Y, 10, 5, "#86db91");
      }
    if (call) {
      slab(g, 32, 301, 225, 38, "#282342", 13);
      label(g, call.target.es, 145, 320, 20, open() ? "#89fff1" : "#ffb48b");
      line(
        g,
        42,
        336,
        42 + (205 * cycle(clock)) / 3,
        336,
        open() ? "#71f6bd" : "#ff8866",
        4,
      );
    }
  }
  onSurge(c, () => {
    wind = 0;
    stock += 2;
  });
  return {
    draw,
    update,
    solve,
    hint() {
      c.say(call?.target.es ?? materialCall());
    },
    act,
    dir,
    down(p: Pt) {
      if (p.y >= 900 && !orb) {
        chosen = clamp(Math.floor(p.x / 180), 0, 3);
        if (radio) c.say(verbs[chosen]);
        return;
      }
      if (orb) {
        if (wild && !activated && p.y >= 900) {
          verb = chosen = clamp(Math.floor(p.x / 180), 0, 3);
          announce(verbs[verb]);
        }
        act();
        return;
      }
      if (!clear && !cool) handle = p;
    },
    move(p: Pt) {
      if (handle) handle = p;
    },
    destroy: onBoardInterrupt(c, () => { handle = undefined; }),
    up(p: Pt) {
      if (handle) {
        if (p.x < ax - 8) shoot(p);
        handle = undefined;
      }
    },
    dbg: () => ({
      terrace: terrace.name,
      favor,
      stored,
      charged,
      extraOpen,
      opening,
      platforms,
      word: call?.target.es,
      target: call ? call.options.indexOf(call.target) : -1,
      medal,
      results,
      shards,
      split,
      activated,
      verb,
      wild,
      impactScore,
      shotScore,
      multiplier,
      chainFlash,
      clock,
      chosen,
      wind,
      goalKind,
      goalVerb,
      sign,
      reveal,
      gold,
      blocked,
      stock,
      refunds,
      stage,
      spent,
      chain,
      direct,
      orb,
      aim,
      cool,
      clear,
      retry,
      pieces,
    }),
  };
}
