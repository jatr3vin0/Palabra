import type { GameCtx, Pt } from "../engine";
import { clamp, person, rr, txt, type Look } from "../draw";
import { T } from "../spoken";
const small = { size: 21, color: "#fff", stroke: "#10162e", sw: 5 };
const gold = { ...small, size: 27, color: "#ffe491" };
export const remixes = ["Ruta", "Tiempo", "Intacto", "Monedas"];
const dangers = [T.avDip, T.avTree, T.avCart];
export type Run = { time: number; x: Float32Array; y: Float32Array };
const memory = new Map<string, Run>();
const id = (k: string) => "pal.road.2." + k;
export function bestRun(k: string) {
  const cached = memory.get(k);
  if (cached) return cached;
  try {
    const obj = JSON.parse(localStorage.getItem(id(k)) || "null");
    if (
      obj &&
      obj.time > 0 &&
      Array.isArray(obj.x) &&
      obj.x.length <= 9000 &&
      obj.y.length === obj.x.length
    ) {
      const run: Run = {
        time: obj.time,
        x: Float32Array.from(obj.x),
        y: Float32Array.from(obj.y),
      };
      memory.set(k, run);
      return run;
    }
  } catch {
    /* Private browsing can restrict storage. */
  }
}
export function saveRun(k: string, run: Run) {
  if ((bestRun(k)?.time ?? Infinity) <= run.time) return;
  memory.set(k, run);
  const n = Math.min(run.x.length, Math.ceil(run.time * 15));
  try {
    localStorage.setItem(
      id(k),
      JSON.stringify({
        time: run.time,
        x: Array.from(run.x.subarray(0, n), Math.round),
        y: Array.from(run.y.subarray(0, n), Math.round),
      }),
    );
  } catch {
    /* Keep the in-memory best. */
  }
}
export function pilgrimRoad(
  c: GameCtx,
  world: number,
  stage: number,
  skin: Look,
  unlocked: boolean,
  hasHammer: boolean,
) {
  const short = (world + stage) % 2 ? 1 : -1;
  let branch = 0,
    walk = 0,
    clock = 0,
    key = false,
    rock = true,
    patrol = false,
    won = false,
    jump = 0,
    mini = 0,
    hits = 0,
    hit = -1,
    mode = 0,
    auto = false;
  const records = remixes.map(
    (_, m) => bestRun(world + "-" + stage + "-" + m)?.time,
  );
  function choose(d: number) {
    if (!branch) {
      branch = d;
      c.say(d === short ? T.avTrail : d < 0 ? T.avLeft : T.avRight);
      c.sfx("flip");
    }
  }
  const roadX = (p: number, d: number) =>
    360 + d * Math.sin(Math.PI * p) * (d === short ? 144 : 220);
  const roadY = (p: number) => 756 - 368 * p;
  function leap() {
    if (jump <= 0) jump = 0.84;
  }
  function tap(p: Pt) {
    if (patrol) {
      leap();
      return;
    }
    if (
      unlocked &&
      !branch &&
      p.x > 190 &&
      p.x < 530 &&
      p.y > 770 &&
      p.y < 940
    ) {
      mode = Number(p.x > 360) + 2 * Number(p.y > 855);
      c.sfx("flip");
      if (records[mode]) c.say(T.avRecord);
      return;
    }
    if (p.y > 300 && p.y < 780) {
      choose(p.x < 360 ? -1 : 1);
      auto = true;
    }
  }
  function use() {
    if (patrol) {
      leap();
      return;
    }
    if (hasHammer && rock && walk < 0.44) {
      rock = false;
      branch = short;
      auto = true;
      walk = Math.max(walk, 0.31);
      c.say(T.avHammer);
      c.fx.burst(360, 584, "#ffc863", 40);
    }
  }
  function update(dt: number, ax: number, bot: boolean) {
    clock += dt;
    jump = Math.max(0, jump - dt);
    if (patrol) {
      mini += dt;
      const i = Math.floor(mini / 1.48),
        phase = mini - i * 1.48;
      if (i >= 3) {
        won = true;
        patrol = false;
        key = true;
        c.sfx("win");
        c.fx.confetti(720);
        return false;
      }
      if (bot && phase > 0.61 && phase < 0.73) leap();
      if (phase >= 1 && hit !== i) {
        hit = i;
        if (jump < 0.12 || jump > 0.73) {
          hits++;
          c.hurt(214, 681);
        } else {
          c.extraCoins++;
          c.fx.burst(214, 665, "#ffd251", 22);
        }
      }
      return false;
    }
    if (bot) ax = -short;
    if (!branch && ax) choose(ax);
    if (!branch) return false;
    if (ax && !bot) auto = false;
    const dx =
      auto || bot || ax === branch || (walk >= 0.5 && ax === -branch)
        ? 1
        : ax
          ? -1
          : 0;
    walk = clamp(
      walk + (dx * dt) / (rock ? (branch === short ? 2.45 : 3.95) : 1.4),
      0,
      1,
    );
    if (walk === 0 && dx < 0) {
      branch = 0;
      return false;
    }
    if (
      !won &&
      rock &&
      branch === short &&
      Math.abs(walk - (0.48 + 0.12 * Math.sin(2.6 * clock))) < 0.061 &&
      jump <= 0.08
    ) {
      patrol = true;
      mini = 0;
      c.say(T.wardJump);
      return false;
    }
    if (!key && walk > 0.69) {
      key = true;
      c.say(T.avKey);
      c.sfx("good");
    }
    return walk >= 1 && key;
  }
  function draw(g: CanvasRenderingContext2D) {
    if (patrol) {
      txt(
        g,
        "Patrulla · " + Math.min(3, 1 + Math.floor(mini / 1.48)) + "/3",
        360,
        360,
        gold,
      );
      txt(g, "¡Salta!", 360, 428, gold);
      g.fillStyle = "#374966";
      g.fillRect(0, 718, 720, 102);
      person(
        g,
        214,
        718 - 166 * Math.sin((Math.PI * jump) / 0.84),
        0.96,
        skin,
        clock,
        { walk: 1 },
      );
      const x = 214 + 440 * (1 - (mini % 1.48));
      g.fillStyle = "#993d54";
      rr(g, x - 32, 661, 64, 57, 18);
      g.fill();
      g.fillStyle = "#ffcd73";
      g.fillRect(x - 22, 675, 13, 7);
      g.fillRect(x + 8, 675, 13, 7);
      return;
    }
    g.fillStyle = "#071b35ab";
    rr(g, 18, 283, 684, 616, 40);
    g.fill();
    for (let i = 0; i < 4; i++) {
      const x = 214 + 98 * i;
      g.fillStyle = i === stage ? "#ffdd72" : "#416387";
      g.beginPath();
      g.arc(x, 316, 23, 0, 6.29);
      g.fill();
      txt(g, String(i + 1), x, 316, small);
    }
    for (let d = -1; d <= 1; d += 2) {
      g.beginPath();
      for (let i = 0; i <= 60; i++) g.lineTo(roadX(i / 60, d), roadY(i / 60));
      g.strokeStyle = "#09182f";
      g.lineWidth = 48;
      g.stroke();
      g.strokeStyle =
        d === branch ? "#ffe091" : d === short ? "#cf8050" : "#61c1b4";
      g.lineWidth = 35;
      g.stroke();
      for (let i = 1; i < 15; i++) {
        g.fillStyle = "#fff5cd";
        g.beginPath();
        g.arc(roadX(i / 15, d), roadY(i / 15), 4, 0, 6.29);
        g.fill();
      }
      const xx = 360 + d * 206;
      txt(g, d === short ? "atajo · peligro" : "seguro", xx, 475, small);
      txt(g, d < 0 ? "← izquierda" : "derecha →", xx, 665, small);
      if (!key) txt(g, "llave", roadX(0.7, d), roadY(0.7), gold);
    }
    if (!won && rock) {
      const a = 0.48 + 0.12 * Math.sin(2.6 * clock),
        x = roadX(a, short),
        y = roadY(a);
      g.fillStyle = "#bb3559";
      rr(g, x - 27, y - 26, 54, 52, 16);
      g.fill();
      g.fillStyle = "#ffe180";
      g.fillRect(x - 16, y - 10, 31, 9);
    }
    if (!rock) {
      g.strokeStyle = "#ffd03f";
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(360, 754);
      g.lineTo(360, 390);
      g.stroke();
    }
    g.fillStyle = key ? "#358778" : "#975631";
    rr(g, 308, 355, 104, 58, 14);
    g.fill();
    txt(g, key ? "pasa" : "cerrado", 360, 384, small);
    if (hasHammer && rock) txt(g, "↓ martillo", 360, 587, gold);
    person(
      g,
      rock ? roadX(walk, branch) : 360,
      roadY(walk) - 58 * Math.sin((Math.PI * jump) / 0.84),
      0.69,
      skin,
      clock,
      { walk: 1 },
    );
    if (unlocked && !branch)
      for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 445 : 275,
          y = i < 2 ? 772 : 858;
        g.fillStyle = mode === i ? "#167674" : "#122947";
        rr(g, x - 82, y, 164, 80, 16);
        g.fill();
        txt(g, remixes[i], x, y + 26, small);
        if (records[i])
          txt(g, "récord " + records[i]!.toFixed(1), x, y + 59, small);
      }
    else txt(g, "Elige un camino · ← →", 360, 829, gold);
  }
  return {
    draw,
    update,
    leap,
    tap,
    use,
    mode: () => mode,
    stats: () => ({
      branch,
      walk,
      short,
      rock,
      patrol,
      won,
      key,
      mode,
      hits,
      unlocked,
      hasHammer,
      records,
    }),
  };
}

// The camera faces the runner. A warned hurdle travels from the horizon to the foot line.
export function pursuit(
  c: GameCtx,
  world: number,
  skin: Look,
  spend: () => boolean,
) {
  const interval = 2.12 - world * 0.064,
    water = world === 2 || world === 5,
    limit = 6 + (world % 3);
  let index = 0,
    t = 0,
    lane = 0,
    jump = 0,
    duck = 0,
    saved = 0,
    chain = 0,
    paid = false,
    misses = 0,
    miss = 0;
  const kind = () =>
    (index * (world % 2 ? 2 : 1) + world + Math.floor(index / 3)) % 3;
  const destination = () => ((index + world) % 2 ? -1 : 1);
  const warn = () => {
    c.say(dangers[kind()]);
    c.sfx("tick");
  };
  function leap() {
    if (jump <= 0) jump = 0.82;
  }
  function low() {
    duck = 0.78;
    if (!paid && index >= Math.floor(limit / 2) && spend()) {
      saved = index;
      paid = true;
      c.sfx("good");
    }
  }
  function update(dt: number, ax: number, bot: boolean) {
    if (!t) warn();
    t += dt;
    duck -= dt;
    jump = Math.max(0, jump - dt);
    const p = t / interval;
    if (bot) {
      ax = kind() === 2 ? destination() : 0;
      if (p > 0.65 && p < 0.73) {
        if (kind() === 0) leap();
        if (kind() === 1) low();
      }
    }
    const target = ax || 0;
    lane += clamp(target - lane, -dt * 3.9, dt * 3.9);
    if (p >= 0.9 && miss !== index + 1) {
      miss = index + 1;
      const ok =
        kind() === 0
          ? jump > 0.09 && jump < 0.75
          : kind() === 1
            ? duck > 0
            : lane * destination() > 0.61;
      if (!ok) {
        misses++;
        c.hurt(360 + lane * 158, 710);
        index = saved;
        miss = 0;
        chain = 0;
        t = 0;
        duck = jump = 0;
        return false;
      }
      chain++;
      c.extraCoins++;
      c.fx.burst(360 + lane * 158, 670, "#ffc752", 21);
    }
    if (p >= 1) {
      t = 0;
      index++;
      if (index >= limit) {
        c.fx.confetti(720);
        return true;
      }
    }
    return false;
  }
  function draw(g: CanvasRenderingContext2D) {
    const p = t / interval,
      d = kind(),
      s = clamp((p - 0.26) / 0.64, 0, 1) ** 2;
    g.fillStyle = water ? "#125378" : "#744935";
    g.beginPath();
    g.moveTo(295, 367);
    g.lineTo(425, 367);
    g.lineTo(830, 884);
    g.lineTo(-110, 884);
    g.fill();
    for (let j = 0; j < 19; j++) {
      const f = ((j / 19 + t * 0.55) % 1) ** 2;
      g.fillStyle = j % 2 ? "#fff1b981" : "#3e204443";
      g.fillRect(360 - 62 - f * 392, 367 + f * 517, 124 + f * 784, 2 + 8 * f);
    }
    if (water) {
      g.fillStyle = "#51cbef";
      for (let i = 0; i < 15; i++) {
        g.beginPath();
        g.arc(i * 54, 406 + Math.sin(i + t * 6) * 18, 48, 0, 6.29);
        g.fill();
      }
    } else {
      g.save();
      g.translate(360, 411);
      g.rotate(-t * 4);
      g.fillStyle = "#483a42";
      g.beginPath();
      g.arc(0, 0, 94, 0, 6.29);
      g.fill();
      g.strokeStyle = "#89705b";
      g.lineWidth = 14;
      g.beginPath();
      g.arc(0, 0, 73, 0, 4);
      g.stroke();
      g.restore();
    }
    if (p > 0.26) {
      g.save();
      g.translate(360, 414 + 319 * s);
      g.scale(0.16 + 0.84 * s, 0.16 + 0.84 * s);
      if (d === 0) {
        g.fillStyle = "#100d22";
        g.beginPath();
        g.ellipse(0, 0, 345, 46, 0, 0, 6.29);
        g.fill();
      } else if (d === 1) {
        g.fillStyle = "#a46435";
        rr(g, -330, -130, 660, 55, 22);
        g.fill();
        g.fillStyle = "#fac68a";
        g.fillRect(-308, -119, 616, 6);
      } else {
        g.translate(-destination() * 96, 0);
        g.fillStyle = "#c24731";
        rr(g, -164, -112, 328, 96, 15);
        g.fill();
        g.fillStyle = "#382439";
        for (let i = -1; i <= 1; i += 2) {
          g.beginPath();
          g.arc(i * 112, -15, 31, 0, 6.29);
          g.fill();
        }
      }
      g.restore();
    }
    g.save();
    g.translate(
      360 + lane * 158,
      740 - 162 * Math.sin((Math.PI * jump) / 0.82),
    );
    if (duck > 0) g.scale(1, 0.53);
    person(g, 0, 0, 1.12, skin, t * 4, { walk: 1 });
    g.restore();
    txt(
      g,
      dangers[d] +
        (d === 0 ? " ↑" : d === 1 ? " ↓" : destination() > 0 ? " →" : " ←"),
      360,
      295,
      gold,
    );
    txt(g, index + 1 + " / " + limit + "   ×" + chain, 360, 795, gold);
    if (index >= Math.floor(limit / 2))
      txt(g, paid ? "✓ bandera" : "↓ bandera · 3", 360, 851, small);
  }
  return {
    draw,
    update,
    leap,
    low,
    mistakes: () => misses,
    stats: () => ({
      index,
      kind: kind(),
      destination: destination(),
      t,
      misses,
      interval,
      paid,
      saved,
      limit,
    }),
  };
}
