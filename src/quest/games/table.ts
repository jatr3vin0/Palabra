import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { clamp } from "../draw";
import { glass, actor, line, slab, ring, oval, type G } from "./field";
export const flipper: GameDef = {
  id: "flipper",
  mechanic: "bumper-table",
  name: { es: "Mesa de estrellas", en: "Star Table" },
  icon: "🎱",
  theme: "night",
  goal: 3,
  howto: {
    es: "Usa las paletas. Asegura la bola al iluminarse el parachoques indicado.",
    en: "Flip to light stars. Claim protection when the named bumper flashes.",
  },
  make: (c) => guided(c, "flipper", () => table(c, true)),
};
type Rail = [number, number, number, number];
const rails: Rail[] = [
  [38, 337, 38, 692],
  [38, 337, 147, 226],
  [147, 226, 573, 226],
  [573, 226, 682, 337],
  [682, 337, 682, 692],
  [38, 692, 153, 761],
  [682, 692, 567, 761],
  [105, 547, 105, 637],
  [105, 637, 179, 680],
  [179, 680, 105, 547],
  [615, 547, 615, 637],
  [615, 637, 541, 680],
  [541, 680, 615, 547],
];
const slings = ["#f0689d", "#ffba64", "#65d6f2"];
const pivots = [152, 568],
  py = 768,
  arm = 174,
  R = 17;
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
export function table(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let b = { x: 647, y: 657, vx: 0, vy: 0, spin: 0, angle: 0 };
  const slope = Math.sin(((level - 1) * Math.PI) / 5),
    gap = Math.cos(((level - 1) * Math.PI) / 5);
  const bumpers = [
    { x: 225 - 23 * gap, y: 377 + slope * 48 },
    { x: 495 + 23 * gap, y: 377 - slope * 48 },
    { x: 360 + slope * 41, y: 550 - 31 * gap },
  ];
  const bats = [0, 1].map((i) => ({
    side: i,
    angle: 0.38,
    omega: 0,
    hold: false,
    tap: 0,
  }));
  const lamps = [0, 0, 0];
  let parked = true,
    time = 0,
    delay = 0,
    save = 0,
    drains = 0,
    bank = 0,
    hits = 0,
    last = -1,
    flips = 0,
    score = 0,
    bonus = 0,
    shake = 0,
    tilt = 0,
    clear = 0,
    chain = 0,
    launches = 0;
  const quota = level === 1 ? 4 : 5 + Math.floor(level / 4),
    banks = 8;
  let rescued = false;
  let call: Round | undefined,
    lit = -1,
    charge = 0,
    radioDelay = 0;
  const multi: (typeof b)[] = [],
    words: Round["target"][] = [],
    letters = "LUNAS",
    phrase = [T.firstEgg, T.thenT, T.finalT],
    steps = ["puente", "puerta", "ciudad"];
  let locks = 0,
    mode = 0,
    spell = 0,
    mult = 1,
    spin = 0,
    kick = false,
    magnet = true,
    skill = false,
    orbit = 0,
    extra = false,
    wordTick = 0,
    slot = -1,
    shieldHit = false;
  const strength = () => Math.min(2, Math.floor(time * 1.9) % 3);
  let paid = 0,
    index = 0,
    final = false,
    rail = 0,
    ramp = -1,
    goalSpin = 0;
  function settle(won: boolean) {
    final = won;
    wordTick = 0.12;
    paid = index = 0;
    rail = 0;
    delay = (won ? 1.4 : 0.95) + words.length * 1.55;
    charge = 0;
    lit = -1;
    b.vx = b.vy = 0;
    for (const bat of bats) {
      bat.hold = false;
      bat.tap = 0;
    }
  }
  function grab() {
    if (!parked && !delay && !rail && magnet && tilt <= 0 && b.y > 590) {
      b.vy = -665;
      b.vx = (360 - b.x) * 1.8;
      magnet = false;
      c.sfx("jump");
    }
  }
  function tune() {
    if (!radio || c.progress >= c.goal) return;
    call = c.round(3);
    lit = -1;
    charge = 0;
  }
  tune();
  function claim() {
    if (delay || clear) return;
    if (!call || lit < 0 || charge <= 0) return;
    const w = call.target,
      ok = call.options[lit] === w,
      p = bumpers[lit];
    c.answer(ok, p.x, p.y, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      words.push(w);
      score += 750;
      save = Math.max(save, 10);
      c.fx.burst(p.x, p.y, "#fff8bc", 15);
    } else chain = 0;
    call = undefined;
    lit = -1;
    charge = 0;
    radioDelay = 0.6;
  }
  function launch() {
    if (!parked || delay || clear || c.over) return;
    b.x = 647;
    b.y = 662;
    b.vx = -16 - (launches % 5) * 7;
    b.vy = -1150 - (launches % 3) * 19;
    slot = strength();
    rail = 0.58;
    skill = !!call && call.options[slot] === call.target;
    if (skill) {
      score += 300;
      ramp = slot;
      bonus = 1.1;
      magnet = true;
    }
    b.vy -= slot * 12;
    parked = false;
    save = 4.6;
    launches++;
    c.sfx("jump");
  }
  function flip(i: number) {
    if (parked) {
      launch();
      return;
    }
    if (tilt > 0) return;
    bats[i].tap = 0.192;
  }
  function nudge() {
    if (parked || rail || delay || tilt > 0 || clear) return;
    shake += 1;
    if (radio) c.say(shake > 1.7 ? T.dangerT : T.watchBird);
    if (shake > 2.55) {
      tilt = 2.4;
      shake = 0;
      return;
    }
    b.vx += b.x < 360 ? 128 : -128;
    b.vy -= 135;
    c.sfx("tick");
  }
  // Resolve relative normal speed at a moving contact, then transfer a little spin.
  function reflect(
    nx: number,
    ny: number,
    ux: number,
    uy: number,
    e: number,
    boost = 0,
  ) {
    const vx = b.vx - ux,
      vy = b.vy - uy,
      vn = vx * nx + vy * ny;
    if (vn >= 0) return false;
    const rub = (vy * nx - vx * ny - b.spin * R) * 0.045;
    b.vx += (-(1 + e) * vn + boost) * nx + rub * ny;
    b.vy += (-(1 + e) * vn + boost) * ny - rub * nx;
    b.spin += rub / R;
    return true;
  }
  function segment(
    x: number,
    y: number,
    u: number,
    v: number,
    r: number,
    omega = 0,
    elasticity = 0.81,
  ) {
    const dx = u - x,
      dy = v - y;
    const t = clamp(
      ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy),
      0,
      1,
    );
    const ax = x + dx * t,
      ay = y + dy * t;
    const d = Math.hypot(b.x - ax, b.y - ay);
    if (d >= r + R || !d) return;
    const nx = (b.x - ax) / d,
      ny = (b.y - ay) / d;
    b.x = ax + nx * (r + R + 0.02);
    b.y = ay + ny * (r + R + 0.02);
    if (
      reflect(nx, ny, -omega * (ay - y), omega * (ax - x), elasticity) &&
      omega !== 0
    ) {
      flips++;
      c.sfx("tick");
    }
  }
  function light(i: number) {
    lamps[i] = 0.32;
    if (
      call &&
      call.options[i] &&
      !(charge > 0 && call.target === call.options[lit])
    ) {
      charge = 1.75;
      lit = i;
    }
    if (i === ramp) {
      ramp = -1;
      score += 600;
      c.fx.burst(b.x, b.y, "#fff495", 22);
    }
    if (i === 2 && flips) kick = true;
    if (i === mode && flips) {
      if (radio) c.say(phrase[mode]);
      if (++mode === 3) {
        score += 1500;
        mode = 0;
        magnet = true;
        mult++;
      }
    }
    if (i < 2 && flips && !multi.length) {
      locks |= 1 << i;
      if (locks === 3) {
        locks = 0;
        for (const side of [-1, 1])
          multi.push({
            x: 360 + side * 140,
            y: 295,
            vx: side * 236,
            vy: 326,
            angle: 0,
            spin: 1,
          });
      }
    }
    if (multi.length && call?.options[i] === call?.target && call)
      score += 2200;
    score += (100 + chain * 20) * mult;
    c.fx.burst(b.x, b.y, slings[i], 7);
    c.sfx("pop");
    if (last === i) return;
    last = i;
    hits++;
    chain++;
    if (hits === quota && bank < banks) {
      bank++;
      hits = 0;
      last = -1;
      bonus = 1.8;
      score += 500;
      c.extraCoins += 2;
      c.sfx("good");
      skill = false;
    }
  }
  function physics(dt: number, other = false) {
    if (!other)
      for (const p of bats) {
        p.tap -= dt;
        const active =
          tilt <= 0 &&
          (p.tap > 0 || p.hold || c.held(p.side ? "right" : "left"));
        const next = clamp(p.angle + (active ? -9.4 : 5.5) * dt, -0.44, 0.38);
        p.omega = (next - p.angle) / dt;
        p.angle = next;
      }
    if (parked || delay || clear) return;
    if (!other && rail > 0) {
      rail = Math.max(0, rail - dt);
      const u = 1 - rail / 0.58,
        v = Math.max(0, (u - 0.48) / 0.52);
      b.y = 662 - 396 * Math.sin(u * 1.71);
      b.x = 647 + (180 + slot * 180 - 647) * v * v * (3 - 2 * v);
      if (!rail) {
        b.vx = (1 - slot) * 115 + ((launches % 5) - 2) * 39;
        b.vy = 448;
      }
      return;
    }
    b.vy += dt * 974;
    b.angle += dt * b.spin;
    b.spin *= 1 - dt * 0.21;
    const magnitude = Math.hypot(b.vx, b.vy);
    if (magnitude > 1320) {
      b.vx *= 1320 / magnitude;
      b.vy *= 1320 / magnitude;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const row of rails) segment(row[0], row[1], row[2], row[3], 8);
    for (const p of bats) {
      const x = pivots[p.side],
        sign = p.side === 0 ? 1 : -1;
      segment(
        x,
        py,
        x + sign * arm * Math.cos(p.angle),
        py + arm * Math.sin(p.angle),
        16,
        p.omega * sign,
        0.61,
      );
    }
    for (let i = 0; i < bumpers.length; i++) {
      const a = bumpers[i],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d < 63 && d > 0) {
        const nx = dx / d,
          ny = dy / d;
        b.x = a.x + 63 * nx;
        b.y = a.y + 63 * ny;
        if (
          reflect(nx, ny, 0, 0, 0.88, lamps[i] > 0 ? 0 : 255) &&
          lamps[i] <= 0
        )
          light(i);
      }
    }
    if (!other && flips) {
      if (b.y < 323 && orbit <= 0) {
        orbit = 1;
        spin = (spin + 1) % 3;
        if (spin === goalSpin) {
          extra = true;
          goalSpin = (goalSpin + 2) % 3;
          c.fx.popup(360, 323, "+1", "#ffdc62");
        }
        score += 140;
      }
      const j = Math.round((b.x - 216) / 72);
      if (
        Math.abs(b.y - 651) < 15 &&
        j >= 0 &&
        j < 5 &&
        Math.abs(b.x - 216 - 72 * j) < 22 &&
        !shieldHit
      ) {
        shieldHit = true;
        spell = j === spell ? spell + 1 : 0;
        if (spell === 5) {
          mult++;
          spell = 0;
          c.sfx("good");
        }
      }
      if (Math.abs(b.y - 651) > 26) shieldHit = false;
      if (b.y > 813 && b.x < 330 && kick) {
        b.vy = -810;
        b.vx = 292;
        kick = false;
      }
    }
    if (b.y > 896 || b.x < 0 || b.x > 720) {
      if (other) {
        b.y = 1100;
        return;
      }
      if (multi.length) {
        Object.assign(b, multi.pop()!);
        return;
      }
      if (extra && save <= 0) {
        save = 0.5;
        extra = false;
      }
      rescued = save > 0;
      if (!rescued) {
        chain = 0;
      } else c.sfx("flip");
      settle(false);
    }
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    orbit -= dt;
    charge -= dt;
    radioDelay -= dt;
    if (!clear && !delay && bank === banks && (!radio || c.progress >= c.goal))
      settle(true);
    if (
      !delay &&
      radio &&
      !call &&
      radioDelay <= 0 &&
      !clear &&
      c.progress < c.goal
    )
      tune();
    save -= dt;
    bonus -= dt;
    tilt -= dt;
    shake = Math.max(0, shake - dt * 0.61);
    for (let i = 0; i < 3; i++) lamps[i] -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) c.finish(true);
      return;
    }
    if (delay) {
      delay -= dt;
      if (index < words.length && (wordTick -= dt) <= 0) {
        const w = words[index++];
        wordTick = 1.55;
        score += 200 * mult;
        paid += 200 * mult;
        c.sfx("tick");
        c.fx.burst(360, 579, "#fddd85", 16);
        if (radio) c.say(w.es);
      }
      if (delay <= 0) {
        delay = 0;
        words.length = 0;
        index = 0;
        if (final) {
          clear = 0.32;
          return;
        }
        if (!rescued) {
          drains++;
          c.hurt(360, 828);
          if (c.over) return;
        }
        if (call && radio) c.say(call.target.es);
        parked = true;
        b.x = 647;
        b.y = 662;
        if (rescued) {
          launch();
          save = 0;
          rescued = false;
        }
      }
      return;
    }
    const steps = Math.ceil(dt * 300);
    for (let k = 0; k < steps; k++) {
      physics(dt / steps);
      const main = b;
      for (let i = multi.length - 1; i >= 0; i--) {
        b = multi[i];
        physics(dt / steps, true);
        if (b.y > 999) multi.splice(i, 1);
      }
      b = main;
    }
  }
  function pilot() {
    if (clear || delay || rail > 0) return;
    if (parked) {
      if (!call || call.options[strength()] === call.target) launch();
      return;
    }
    if (call && charge > 0 && call.target === call.options[lit]) claim();
    const soon = b.y + Math.max(0, b.vy) * 0.098;
    if (soon > 709 && b.y < 832 && b.vy > 0) {
      flip(b.x < 360 ? 0 : 1);
      if (Math.abs(b.x - 360) < 49) nudge();
    } else if (b.y > 640 && Math.hypot(b.vx, b.vy) < 85 && shake < 1) nudge();
  }
  function draw(g: G) {
    g.fillStyle = "#14142c";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 90; i++)
      oval(
        g,
        64 + ((i * 163) % 590),
        233 + ((i * 137) % 535),
        2 + (i % 2),
        2 + (i % 2),
        "#a984f155",
      );
    for (let i = 0; i < 3; i++) ring(g, 360, 475, 137 + i * 39, "#7961c42c");
    for (let i = 0; i < rails.length; i++) {
      const r = rails[i];
      line(g, r[0], r[1], r[2], r[3], "#323360", 24);
      line(g, r[0], r[1], r[2], r[3], i < 7 ? "#68dcd6" : "#d576dc", 8);
    }
    slab(g, 0, 162, 720, 56, "#242141", 0);
    label(g, "★ " + bank + " / " + banks, 102, 190);
    label(g, String(score).padStart(6, "0"), 333, 190, 29, "#ffe59a");
    label(g, "× " + chain, 599, 190);
    for (let i = 0; i < quota; i++)
      label(
        g,
        "★",
        360 + (i - (quota - 1) / 2) * 47,
        271,
        35,
        i < hits ? "#ffe46d" : "#554980",
      );
    for (let i = 0; i < 3; i++) {
      const a = bumpers[i],
        x = a.x,
        y = a.y;
      oval(g, x, y, 53, 53, "#131937");
      ring(g, x, y, 47 + (lamps[i] > 0 ? 6 : 0), slings[i]);
      oval(g, x, y, 37, 37, lamps[i] > 0 ? "#fff7cf" : "#33375d");
      const w = call?.options[i];
      if (call && w)
        c.item(g, w, call.mode, x, y, 72, {
          hl: +(c.hintOn && w === call.target),
        });
      else label(g, "✦", x, y, 42, slings[i]);
      if (charge > 0 && lit === i) ring(g, x, y, 64, "#ffdf78", charge / 1.75);
    }
    if (parked && call)
      call.options.forEach((w, i) => {
        label(
          g,
          w.es,
          180 * i + 180,
          310,
          16,
          i === strength() ? "#ffdc62" : "#a6b8d6",
        );
      });
    for (let j = 0; j < 5; j++)
      label(
        g,
        letters[j],
        216 + j * 72,
        651,
        22,
        j < spell ? "#5cfbbc" : "#d8a2ff",
      );
    for (let i = 0; i < 2; i++)
      label(
        g,
        i ? T.moonL : T.sunT,
        202 + i * 316,
        455,
        17,
        locks & (1 << i) ? "#f7e768" : "#fff",
      );
    label(g, phrase[mode] + " · " + steps[mode] + " ×" + mult, 360, 593, 19);
    label(g, kick ? "escudo" : "fuera", 171, 818, 20);
    label(
      g,
      magnet && !rail && !delay && b.y > 590 && tilt <= 0 ? T.grabT : "—",
      555,
      816,
      20,
    );
    label(
      g,
      (extra ? "★ " : orbit > 0 ? "↻ " : "") +
        ["manzana", "pera", "luna"][spin] +
        " → " +
        ["🍎", "🍐", "🌙"][goalSpin],
      360,
      351,
      18,
    );
    if (ramp >= 0)
      ring(
        g,
        bumpers[ramp].x,
        bumpers[ramp].y,
        62 + 4 * Math.sin(6 * time),
        "#ffdf6a",
      );
    if (bank === banks && call)
      label(g, "★ " + c.progress + " / " + c.goal, 360, 690, 21);
    for (const a of multi) oval(g, a.x, a.y, 17, 17, "#ffd979");
    if (save > 0 || tilt > 0 || bonus > 0)
      label(
        g,
        tilt > 0
          ? "TILT"
          : bonus > 0
            ? skill
              ? "★ +300"
              : "BANK +500"
            : "SAVE " + Math.ceil(save),
        360,
        629,
        26,
        "#ffd560",
      );
    for (const p of bats) {
      const x = pivots[p.side],
        u = x + (p.side ? -1 : 1) * arm * Math.cos(p.angle),
        v = py + arm * Math.sin(p.angle);
      line(g, x, py, u, v, p.side ? "#dd65ae" : "#4c96ea", 32);
      line(g, x, py - 5, u, v - 5, "#e8fdff", 8);
      oval(g, x, py, 12, 12, "#fff3b8");
    }
    if (!delay) {
      actor(g, b.x);
      oval(g, b.x, b.y + 6, 19, 17, "#07091d");
      oval(g, b.x, b.y, 17, 17, "#b7c5ff");
      oval(g, b.x - 4, b.y - 5, 11, 10, "#fdfcff");
      oval(
        g,
        b.x + 10 * Math.cos(b.angle),
        b.y + 10 * Math.sin(b.angle),
        3,
        3,
        "#8791ce",
      );
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const x = i * 240 + 120;
      glass(
        g,
        x - 114,
        877,
        228,
        114,
        i === 1 ? "#774869" : i ? "#983e77" : "#285793",
        18,
      );
      label(
        g,
        i === 1
          ? parked
            ? "LAUNCH"
            : charge > 0
              ? "CLAIM"
              : "NUDGE"
          : i
            ? "RIGHT"
            : "LEFT",
        x,
        930,
        29,
      );
    }
    if (clear || delay) {
      if (delay && index) {
        const w = words[index - 1];
        glass(g, 130, 382, 460, 304, "#182142", 26);
        c.item(g, w, "w2p", 360, 517, 96);
        label(g, w.es, 360, 599, 26);
        label(
          g,
          index + " / " + words.length + "   +" + paid,
          360,
          647,
          31,
          "#ffd971",
        );
      } else slab(g, 145, 403, 430, 80, "#1e2144");
      label(
        g,
        clear || final ? "TABLE CLEAR" : rescued ? "BALL SAVED" : "DRAIN",
        360,
        443,
        32,
      );
    }
  }
  function control(d: Dir) {
    if (d === "up") {
      if (parked) launch();
      else grab();
    } else if (d === "down") nudge();
    else flip(d === "left" ? 0 : 1);
  }
  onSurge(c, () => {
    save = 12;
    tilt = 0;
    shake = 0;
  });
  return {
    update: tick,
    draw,
    solve: pilot,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act() {
      if (parked) launch();
      else if (charge > 0) claim();
      else nudge();
    },
    dir: control,
    down(p: Pt) {
      if (parked) {
        launch();
        return;
      }
      if (p.y > 770 && p.y < 862 && p.x > 460) {
        grab();
        return;
      }
      if (p.y > 865 && p.x >= 240 && p.x < 480) {
        if (charge > 0) claim();
        else nudge();
        return;
      }
      const i = p.x < 360 ? 0 : 1;
      flip(i);
      bats[i].hold = true;
    },
    up() {
      for (const p of bats) p.hold = false;
    },
    dbg: () => ({
      b,
      slot,
      skill,
      rail,
      spell,
      mult,
      kick,
      extra,
      paid,
      index,
      shake,
      delay,
      mode,
      locks,
      multi,
      magnet,
      bats,
      bank,
      hits,
      last,
      flips,
      score,
      drains,
      parked,
      save,
      chain,
      launches,
      tilt,
      time,
      call,
      charge,
      lit,
    }),
  };
}
