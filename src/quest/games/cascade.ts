import { reading } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { slab, oval, line, ring, type G } from "./field";
export const honda: GameDef = {
  id: "honda",
  mechanic: "slingshot",
  name: { es: "La Honda de David", en: "David's Sling" },
  icon: "🪨",
  theme: "desert",
  goal: 8,
  howto: {
    es: "Arrastra y suelta. La torre nombrada devuelve tu tiro.",
    en: "Pull back and release. The named tower refunds your shot.",
  },
  make: (c) => guided(c, "honda", () => cascade(c, true)),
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
  let lane = 1,
    read = 0;
  const quota = () => Math.ceil((stage * c.goal) / 5);
  function armor() {
    if (radio && !call && c.progress < quota() && !c.over) {
      call = c.round(3);
      read = 3.2;
    }
    if (keyed) aim = arc(lane); // slow search, only needed for arrow keys
  }
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const pieces: Piece[] = [],
    bits: Orb[] = [];
  let stage = 1,
    stock = 0,
    orb: Orb | undefined,
    handle: Pt | undefined,
    grab: Pt | undefined,
    queued: Pt | undefined, // let go while the last stone settled
    keyed = false, // arrow keys aim at a tower; fingers pull the sling
    pulls = 0,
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
  let verb = 0,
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

  function make() {
    pieces.length = bits.length = split.length = 0;
    gold = false;
    medal = 0;
    clock = 0;
    wind = stage < 3 ? 0 : (stage % 2 ? 44 : -55) + (level - 5) * 6;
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
    armor();
  }
  make();
  const pulled = (p: Pt): Pt => ({ x: clamp(p.x, ax - 148, ax), y: clamp(p.y, ay - 30, ay + 155) });
  function ball(p: Pt): Orb {
    const dx = clamp(ax - p.x, 11, 148),
      dy = clamp(p.y - ay, -30, 155);
    return { x: ax, y: ay, vx: dx * 5.9, vy: -dy * 6.65 };
  }
  function project(a: Orb, dt: number) {
    a.x += dt * (a.vx + 0.5 * dt * wind);
    a.vx += dt * wind;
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
    if (first === -1) first = p.col;
    if (p.kind === (stage < 3 ? "wood" : "stone")) medal |= 1;
    if (verb === 2) medal |= 2;
    if (call) {
      const ok = call.options[p.col] === call.target;
      c.answer(ok, p.x, p.y);
      if (ok) {
        stock++;
        refunds++;
        gold = p.kind === "gem";
        boost = true;
      }
      call = undefined;
      if (!ok || c.progress < quota()) return;
    } else if (radio && c.progress < quota()) return;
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
          }
          if (!cross && p.col < 2) {
            const q = pieces.find((z) => z.col === p.col + 1 && z.kind === "wood" && z.hp && Math.abs(z.y - p.y) < 98);
            if (q) {
              breakPiece(q);
              cross = true;
              c.extraCoins += 2;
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
    if (read || c.over || clear || cool || orb || !stock) return;
    // Each hill has its own stone: a diver, a blaster or a splitter.
    verb = [0, 0, 2, 3, 2][stage - 1];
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
    } else {
      if (!keyed && !read && !cool && !clear) aim = arc(lane);
      shoot(aim);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    read = reading(c, read - dt);
    clock += dt;
    reveal -= dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (!retry) {
          if (stage === 5) {
            c.finish(c.progress >= c.goal);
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
          cool = 0.5;
        }
      }
      settle(d);
    }
    if (cool) {
      cool = Math.max(0, cool - dt);
      if (!cool) {
        const wasCalled = !!call;
        if (stock) armor();
        if (!pieces.some((p) => p.hp && p.kind === "gem") && (!radio || c.progress >= quota())) {
          clear = 1.45;
          c.extraCoins += stock + Number(!!(medal & 1)) + Number(!!(medal & 2)) + Number(!!(medal & 4));
          c.sfx("good");
        } else if (!stock) {
          retry = true;
          clear = 1.4;
          c.hurt(ax, ay);
        }
        // A stone let go early flies only if its word had already been called.
        if (queued && wasCalled && !clear) shoot(queued);
        queued = undefined;
      }
    }
  }
  function dir(d: Dir) {
    if (d === "up") {
      act();
      return;
    }
    if (orb || cool || clear) return;
    if (d === "down") return;
    keyed = true;
    lane = (lane + (d === "right" ? 1 : 2)) % 3;
    aim = arc(lane);
  }
  function solve() {
    if (clear || cool || orb || read || c.over) return;
    lane = call ? call.options.indexOf(call.target) : (pieces.find((p) => p.hp && p.kind === "gem")?.col ?? 0);
    shoot(arc(lane));
  }
  function arc(col: number) {
    let best = -Infinity,
      choice: Pt | undefined;
    const remaining = new Set(pieces.filter((p) => p.hp && p.kind === "gem").map((p) => p.col));
    for (let x = 16; x < 151; x += 4)
      for (let y = 720; y <= 882; y += 3) {
        const a = ball({ x, y });
        // Reject glancing paths past another tower even when frame subdivision changes.
        let margin = 30;
        for (let i = 0; i < 320 && a.x < 742 && a.y < ground; i++) {
          project(a, 1 / 180);
          for (const q of pieces) {
            if (q.hp && q.col !== col)
              margin = Math.min(
                margin,
                Math.max(Math.abs(q.x - a.x) - q.w / 2 - 15, Math.abs(q.y - a.y) - q.h / 2 - 15),
              );
          }
          const p = hit(a);
          if (!p) continue;
          const value =
            (p.col === col ? 1000 + margin * 8 : 0) +
            (remaining.has(p.col) ? 200 : 0) +
            (p.kind === "wood" ? 55 : p.kind === "cap" ? 33 : p.kind === "gem" ? 22 : 0) -
            Math.abs(p.y - a.y) * 0.3 -
            Math.abs(p.x - a.x) * 0.1;
          if (value > best) {
            best = value;
            choice = { x, y };
          }
          break;
        }
      }
    return choice ?? aim;
  }
  function draw(g: G) {
    const grad = g.createLinearGradient(0, 0, 0, ground);
    grad.addColorStop(0, "#433965");
    grad.addColorStop(0.69, "#e89779");
    grad.addColorStop(1, "#ffe1a4");
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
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
        label(g, call ? "🔒" : "◆", x, y, 29, "#9affff");
      } else {
        slab(g, x - w / 2, y - h / 2, w, h, kind === "stone" ? "#516079" : "#843f31", 6);
        slab(g, x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 11, kind === "stone" ? "#8893ae" : "#e79752", 4);
        if (kind === "wood") for (const j of [-1, 1]) line(g, x - 28, y + j * 29, x + 28, y - j * 29, "#ffbe74", 8);
        if (kind === "cap") for (const j of [-14, 4]) line(g, x + j - 8, y + 9, x + j + 8, y - 9, "#c9fbff", 4);
      }
    }
    if (call)
      call.options.forEach((w, i) => {
        const gem = pieces.find((p) => p.col === i && p.kind === "gem")!;
        const y = 291;
        line(g, gem.x, y + 42, gem.x, gem.y - 32, keyed && i === lane ? "#fc5" : "#fff5cd", keyed && i === lane ? 9 : 3);
        c.item(g, w, call!.mode, gem.x, y, 96, { box: 108, hl: +(c.hintOn && w === call!.target) });
      });
    for (const a of bits) if (a.y < ground) slab(g, a.x, a.y, 12, 11, "#ffbf79", 3);
    line(g, ax, ground, ax, ay + 63, "#4d2931", 28);
    for (const j of [-1, 1]) line(g, ax, ay + 70, ax + j * 36, ay, "#633630", 21);
    if (!orb && !clear && (!cool || handle)) {
      const p = handle ? pulled(handle) : keyed ? aim : { x: ax, y: ay };
      for (const j of [-1, 1]) line(g, ax + j * 36, ay, p.x, p.y, "#4b2458", 9);
      const a = ball(p);
      const dots = !handle && !keyed ? 0 : reveal > 0 || level < 4 ? 42 : level < 7 ? 24 : 15;
      for (let i = 0; i < dots; i++) {
        project(a, 0.048);
        if (a.y > ground || a.x > 735 || hit(a)) break;
        oval(g, a.x, a.y, 5, 5, "#fff3c4");
      }
      oval(g, p.x, p.y, 24, 24, "#ffe264");
      ring(g, p.x, p.y, 27, "#fff6c2");
      if (!handle && !keyed && pulls < 2) {
        // Show the pull until the player has done it twice.
        const u = (c.t % 1.6) / 1.6;
        label(g, "👆", ax - 105 * u, ay + 45 + 80 * u, 54);
      }
    }
    if (orb) oval(g, orb.x, orb.y, 19, 19, boost ? "#71fbff" : "#ffe56b");
    slab(g, 29, 164, 662, 61, "#302542");
    label(g, "⚑ " + stage + " / 5", 146, 194);
    label(g, "● " + stock, 353, 194);
    label(g, "◆ " + (direct + chain), 572, 194);
    if (clear) label(g, retry ? "↶" : "✓", 360, 377, 83);
    if (keyed) label(g, "▼", 357 + 130 * lane, 365, 32, "#ffd44f");
    for (const s of split) oval(g, s.x, s.y, 16, 16, "#ff8647");
  }
  onSurge(c, () => {
    wind = 0;
    stock += 2;
  });
  return {
    draw,
    update,
    solve,
    act,
    dir,
    down(p: Pt) {
      if (orb) {
        act();
        return;
      }
      if (!clear) {
        // Never make the thumb wait: pull while the word plays or the last stone settles.
        // The pull starts wherever the thumb lands, so it never hides the sling.
        grab = p;
        handle = { x: ax, y: ay };
        keyed = false;
      }
    },
    move(p: Pt) {
      if (handle && grab) handle = { x: ax + p.x - grab.x, y: ay + p.y - grab.y };
    },
    up(p: Pt) {
      if (handle && grab) {
        const q = { x: ax + p.x - grab.x, y: ay + p.y - grab.y };
        handle = grab = undefined;
        if (q.x < ax - 18) {
          pulls++;
          read = 0;
          if (cool) queued = q;
          else shoot(q);
        }
      }
    },
    dbg: () => ({
      read,
      lane,
      marked: !!call,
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
