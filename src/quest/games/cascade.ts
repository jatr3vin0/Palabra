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
  make: (c) => guided(c,"honda",()=>cascade(c, true)),
};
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
function label(g: G, t: string, x: number, y: number, size = 27, col = "#fff8da") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function cascade(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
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
    cross = false;
  const split: Orb[] = [];
  const open = () => clock % 3 < 2.12;
  function make() {
    call = radio && c.progress < Math.ceil((stage * c.goal) / 5) ? c.round(2) : undefined;
    pieces.length = bits.length = split.length = 0;
    gold = false;
    medal = 0;
    clock = 0;
    wind = stage < 3 ? 0 : stage % 2 ? 44 : -55;
    if (radio && wind) c.say(wind > 0 ? T.windRightH : T.windLeftH);
    orb = handle = undefined;
    cool = clear = 0;
    stock = level >= 7 ? 5 : 6;
    retry = false;
    for (let col = 0; col < 3; col++) {
      const x = 357 + 130 * col;
      let y = ground;
      function add(kind: Piece["kind"], w: number, h: number) {
        pieces.push({ x, y: y - h / 2, w, h, kind, hp: kind === "stone" ? 2 : 1, col, vy: 0, vx: 0 });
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
      for (let j = 0; j < count; j++) add(j === 0 && stage > 1 && col === level % 3 ? "stone" : "wood", 78, 79);
      add("cap", 111, 29);
      add("gem", 58, 58);
      if (stage >= 3 && col === (level + stage) % 3) add("stone", 95, 52);
      if (stage === 5 && col === 2) add("cap", 110, 26);
    }
  }
  make();
  function ball(p: Pt): Orb {
    const dx = clamp(ax - p.x, 11, 148),
      dy = clamp(p.y - ay, -30, 155);
    return { x: ax, y: ay, vx: dx * 5.9, vy: -dy * 6.65 };
  }
  function project(a: Orb, dt: number) {
    a.vx += dt * wind;
    a.x += dt * a.vx;
    a.y += dt * a.vy + dt * dt * 561;
    a.vy += dt * 1122;
  }
  function hit(a: Orb) {
    return pieces.find((p) => p.hp > 0 && Math.abs(p.x - a.x) < p.w / 2 + 15 && Math.abs(p.y - a.y) < p.h / 2 + 15);
  }
  function breakPiece(p: Piece, force = 1) {
    if (!p.hp) return;
    p.hp = Math.max(0, p.hp - force);
    if (!p.hp) {
      c.fx.burst(p.x, p.y, p.kind === "gem" ? "#53fff7" : "#ffdd86", 12);
      for (let j = -2; j <= 2; j++) bits.push({ x: p.x, y: p.y, vx: j * 81, vy: -88 - j * j * 29 });
    }
  }
  function collide(p: Piece) {
    if (call && p.kind === "gem" && !open() && !wild) {
      c.sfx("bad");
      return;
    }
    if (first === -1) first = p.col;
    if (p.kind === (stage < 3 ? "wood" : "stone")) medal |= 1;
    if (verb === 2) medal |= 2;
    if (call && p.col < 2) {
      const w = call.target,
        ok = call.options[p.col] === w;
      c.answer(ok, p.x, p.y, undefined, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (ok) {
        stock++;
        refunds++;
        gold = p.kind === "gem";
        if (gold) medal |= 4;
        boost = true;
      }
      call = undefined;
    }
    if (p.kind === "gem") direct++;
    breakPiece(p, boost || wild || (verb === 0 && p.kind === "stone") ? 2 : 1);
    if (verb === 2 || wild) {
      for (const q of pieces) if (q.hp && Math.hypot(q.x - p.x, q.y - p.y) < 137 && q.kind !== "gem") breakPiece(q, 2);
    }
    if (verb === 0 && p.kind === "cap") c.extraCoins++;
    if (boost) for (const b of pieces) if (b.kind !== "gem" && Math.hypot(b.x - p.x, b.y - p.y) < 145) breakPiece(b);
    c.sfx("pop");
  }
  function settle(dt: number) {
    for (const p of pieces) {
      if (!p.hp) continue;
      p.vy += dt * 1070;
      p.y += dt * p.vy;
      let floor = ground,
        base: Piece | undefined;
      for (const a of pieces)
        if (a.hp && a.y > p.y && Math.abs(p.x - a.x) < (p.w + a.w) / 2 && a.y - a.h / 2 < floor) {
          floor = a.y - a.h / 2;
          base = a;
        }
      if (p.y + p.h / 2 >= floor - 0.01) {
        p.y = floor - p.h / 2;
        if (p.kind === "gem" && p.vy > 211) {
          chain++;
          if (first !== p.col && !cross) {
            cross = true;
            c.extraCoins += 3;
            if (radio) c.say(T.chainH);
          }
          if (!cross && p.col < 2) {
            const q = pieces.find((z) => z.col === p.col + 1 && z.kind === "wood" && z.hp && Math.abs(z.y - p.y) < 98);
            if (q) {
              breakPiece(q);
              cross = true;
              c.extraCoins += 2;
              if (radio) c.say(T.chainH);
            }
          }
          breakPiece(p);
          c.sfx("jump");
        } else if (p.vy > 340 && base && base.kind === "wood" && p.kind === "cap") breakPiece(base);
        p.vy = 0;
      }
    }
  }
  function shoot(p: Pt) {
    if (c.over || clear || cool || orb || !stock) return;
    verb = chosen;
    wild = gold;
    gold = cross = false;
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
      boost = true;
      if (verb === 3 || wild) for (const d of [-1, 1]) split.push({ ...orb, vy: orb.vy + d * 217 });
      if (verb === 2 || wild)
        for (const p of pieces) if (p.hp && Math.hypot(orb.x - p.x, orb.y - p.y) < 117) collide(p);
      if (verb === 1 || verb === 0) orb.vy += 380;
      c.sfx("jump");
    } else shoot(aim);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    clock += dt;
    reveal -= dt;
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
      for (const a of bits) project(a, d);
      for (let j = split.length - 1; j >= 0; j--) {
        const s = split[j];
        project(s, d);
        const q = hit(s);
        if (q) collide(q);
        if (q || s.y >= ground || s.x > 740) split.splice(j, 1);
      }
      if (orb) {
        age += d;
        project(orb, d);
        if (!unlock && Math.abs(orb.x - 269) < 19 && Math.abs(orb.y - 501) < 122) {
          unlock = true;
          reveal = 8;
          c.sfx("good");
        }
        const p = hit(orb);
        if (p) collide(p);
        if (p || orb.y > ground || orb.x > 752 || age > 2.25) {
          orb = undefined;
          cool = 1.2;
        }
      }
      settle(d);
    }
    if (cool) {
      cool = Math.max(0, cool - dt);
      if (!cool) {
        if (!pieces.some((p) => p.hp && p.kind === "gem")) {
          clear = 1.45;
          c.extraCoins += stock + Number(!!(medal & 1)) + Number(!!(medal & 2)) + Number(!!(medal & 4));
          c.sfx("good");
        } else if (!stock) {
          retry = true;
          clear = 1.4;
          c.hurt(ax, ay);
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
    if (d === "left" || d === "right") aim.x = clamp(aim.x + (d === "left" ? -5 : 5), 15, 152);
    else aim.y = clamp(aim.y + (d === "up" ? 5 : -5), ay - 30, ay + 155);
  }
  function solve() {
    if (clear || cool || orb || c.over) return;
    let best = -Infinity,
      choice: Pt | undefined;
    const remaining = new Set(pieces.filter((p) => p.hp && p.kind === "gem").map((p) => p.col));
    for (let x = 20; x < 151; x += 5)
      for (let y = 712; y < 884; y += 5) {
        const a = ball({ x, y });
        for (let i = 0; i < 175 && a.x < 742 && a.y < ground; i++) {
          project(a, 1 / 94);
          const p = hit(a);
          if (!p) continue;
          const value =
            (call && call.options[p.col] === call.target ? 400 : 0) +
            (remaining.has(p.col) ? 200 : 0) +
            (p.kind === "wood" ? 55 : p.kind === "cap" ? 33 : p.kind === "gem" ? 22 : 0) -
            Math.abs(p.y - a.y) * 0.2 -
            Math.abs(i - 63) * 0.09;
          if (value > best) {
            best = value;
            choice = { x, y };
          }
          break;
        }
      }
    shoot(choice ?? aim);
  }
  function draw(g: G) {
    const grad = g.createLinearGradient(0, 0, 0, ground);
    grad.addColorStop(0, "#433965");
    grad.addColorStop(0.69, "#e89779");
    grad.addColorStop(1, "#ffe1a4");
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    oval(g, 548, 388, 95, 95, "#ffdc8d");
    for (let i = 0; i < 8; i++) oval(g, i * 126 - 65, 929, 174, 205 + 118 * Math.sin(i * 4), "#9c595f");
    g.fillStyle = "#402b49";
    g.fillRect(0, ground, 720, 120);
    line(g, 0, ground, 720, ground, "#f4c876", 10);
    for (const p of pieces) {
      if (!p.hp) continue;
      const { x, y, w, h, kind } = p;
      if (kind === "gem") {
        oval(g, x, y, 28, 28, "#134462");
        ring(g, x, y, 25, "#59ffef");
        label(g, call && !open() && p.col < 2 ? "🔒" : "◆", x, y, 29, "#9affff");
      } else {
        slab(g, x - w / 2, y - h / 2, w, h, kind === "stone" ? "#516079" : "#843f31", 6);
        slab(g, x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 11, kind === "stone" ? "#8893ae" : "#e79752", 4);
        if (kind === "wood") for (const j of [-1, 1]) line(g, x - 28, y + j * 29, x + 28, y - j * 29, "#ffbe74", 8);
        label(g, materials[kind === "wood" ? 0 : kind === "cap" ? 1 : 2], x, y, 15, "#201a38");
      }
    }
    if (call)
      call.options.forEach((w, i) => {
        const gem = pieces.find((p) => p.col === i && p.kind === "gem")!;
        const y = gem.y - 147;
        line(g, gem.x, y + 42, gem.x, gem.y - 32, "#fff5cd", 4);
        c.item(g, w, call!.mode, gem.x, y, 100, { hl: +(c.hintOn && w === call!.target) });
      });
    for (const a of bits) if (a.y < ground) slab(g, a.x, a.y, 12, 11, "#ffbf79", 3);
    line(g, ax, ground, ax, ay + 63, "#4d2931", 28);
    for (const j of [-1, 1]) line(g, ax, ay + 70, ax + j * 36, ay, "#633630", 21);
    if (!orb && !cool && !clear) {
      const p = handle ?? aim;
      for (const j of [-1, 1]) line(g, ax + j * 36, ay, p.x, p.y, "#4b2458", 9);
      const a = ball(p);
      for (let i = 0; i < (reveal > 0 ? 42 : 9); i++) {
        project(a, 0.048);
        if (a.y > ground || a.x > 735 || hit(a)) break;
        oval(g, a.x, a.y, 5, 5, "#fff3c4");
      }
      oval(g, p.x, p.y, 24, 24, "#ffe264");
      ring(g, p.x, p.y, 27, "#fff6c2");
    }
    if (orb) oval(g, orb.x, orb.y, 19, 19, boost ? "#71fbff" : "#ffe56b");
    slab(g, 29, 164, 662, 61, "#302542");
    label(g, "⚑ " + stage + " / 5", 146, 194);
    label(g, "● " + stock, 353, 194);
    label(g, "◆ " + (direct + chain), 572, 194);
    if (clear) label(g, retry ? "↶" : "✓", 360, 377, 83);
    for (let i = 0; i < 4; i++) {
      slab(g, i * 177 + 6, 908, 170, 76, i === chosen ? "#b14e27" : "#292440");
      label(g, verbs[i], 91 + i * 177, 945, 21);
    }
    for (const s of split) oval(g, s.x, s.y, 16, 16, "#ff8647");
    label(g, "arriba", 269, 501, 19);
    label(
      g,
      (wind ? (wind > 0 ? T.windRightH : T.windLeftH) : "") +
        " " +
        (gold ? "🟡" : "") +
        " " +
        [1, 2, 4].map((i) => (medal & i ? "★" : "☆")).join(""),
      360,
      249,
      20,
    );
    if (wind)
      for (let i = 0; i < 5; i++) label(g, "🍃", (720 + ((120 * i + clock * wind) % 720)) % 720, 300 + i * 45, 17);
    if (call) label(g, open() ? call.target.es : "🔒", 150, 320, 20);
  }
  onSurge(c, () => { wind=0; stock+=2; });
  return {
    draw,
    update,
    solve,
    act,
    dir,
    down(p: Pt) {
      if (p.y >= 900 && !orb) {
        chosen = clamp(Math.floor(p.x / 180), 0, 3);
        if (radio) c.say(verbs[chosen]);
        return;
      }
      if (orb) {
        act();
        return;
      }
      if (!clear && !cool) handle = p;
    },
    move(p: Pt) {
      if (handle) handle = p;
    },
    up(p: Pt) {
      if (handle) {
        if (p.x < ax - 8) shoot(p);
        handle = undefined;
      }
    },
    dbg: () => ({ stock, refunds, stage, spent, chain, direct, orb, aim, cool, clear, retry, pieces }),
  };
}
