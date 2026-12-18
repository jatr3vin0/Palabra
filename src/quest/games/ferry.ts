import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, slab, oval, line, type G } from "./field";
import { clamp } from "../draw";
import { S } from "../store";
let audio: AudioContext | undefined;
function horn() {
  if (typeof window === "undefined" || S().muted) return;
  try {
    audio ??= new AudioContext();
    const at = audio.currentTime;
    for (const hz of [349, 440]) {
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.type = "sawtooth";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.001, at);
      g.gain.linearRampToValueAtTime(0.036, at + 0.018);
      g.gain.setValueAtTime(0.036, at + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.27);
      o.connect(g).connect(audio.destination);
      o.start(at);
      o.stop(at + 0.29);
    }
  } catch {
    /* The countdown remains visible without Web Audio. */
  }
}
function snakeArt(g: G, x: number, y: number) {
  for (let i = 4; i >= 0; i--)
    oval(
      g,
      x - i * 8,
      y + 6 * Math.sin(i * 1.5),
      9,
      9,
      i % 2 ? "#f3aa54" : "#ce5052",
    );
  oval(g, x + 6, y, 12, 10, "#ff8854");
  oval(g, x + 10, y - 4, 3, 3, "#231936");
  line(g, x + 16, y, x + 25, y + 4, "#ff4c52", 3);
}
function rider(g: G, x: number, y: number) {
  oval(g, x, y, 14, 11, "#54dc99");
  for (const k of [-1, 1]) {
    oval(g, x + k * 8, y - 8, 6, 6, "#ceffac");
    oval(g, x + k * 8, y - 8, 3, 4, "#102746");
  }
}
export const calle: GameDef = {
  id: "calle",
  mechanic: "lane-crossing",
  name: { es: "¡Cruza la Calle!", en: "Cross the Road!" },
  icon: "🚗",
  goal: 4,
  theme: "meadow",
  howto: {
    es: "Esquiva coches, monta troncos y lleva pasajeros al destino nombrado.",
    en: "Dodge traffic, ride logs and ferry passengers to their named docks.",
  },
  make: (c) => guided(c, "calle", () => ferry(c, true)),
};
const dirs: Dir[] = ["left", "up", "down", "right"];
const Y = (r: number) => 231 + r * 67,
  X = (i: number) => 72 + i * 144;
const mod = (x: number, w: number) => x - Math.floor(x / w) * w;
type Rider = { x: number; r: number };
const colors = ["#f67d58", "#ffcd53", "#8dabff", "#58cec6"];
function text(g: G, t: string, x: number, y: number, size = 26, col = "#fff") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function ferry(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let t = 0,
    bank = 1,
    delay = 0,
    clock = 0,
    hops = 0,
    rides = 0,
    loss = "",
    from = { x: 360, r: 9 },
    p = { ...from },
    cool = 0,
    queued: Dir | undefined;
  const full = new Set<number>();
  const budget = () => 26 - level * 0.55 - bank;
  const lanes = [0, 83, -101, 61, 0, -165, 118, -201, 98];
  const positions = [T.firstEgg, T.secondEgg, T.middleF, T.fourthF, T.lastF];
  let fly = 0,
    guest = false,
    otter = -1,
    otime = 0,
    streak = 0,
    heard = false;
  let horns = 0,
    flyCall = 0;
  const free = T.freeF.toLowerCase();
  const fast = (at: number) => mod(at, 4.8) >= 3.2;
  // Integral of .72x for 3.2 seconds then 1.56x for 1.6. No teleport at a speed change.
  const truck = (at: number) =>
    Math.floor(at / 4.8) * 4.8 +
    mod(at, 4.8) * 0.72 +
    Math.max(0, mod(at, 4.8) - 3.2) * 0.84;
  const snake = (at: number) => mod(at * (85 + full.size * 7) + 350, 964) - 120;
  const croc = (at: number) => (mod(at, 6) < 1.7 ? Math.floor(at / 6) % 5 : -1);
  function lane(r: number, at: number) {
    const v = lanes[r] * (bank === 2 ? -1.1 : 1);
    const gap = [0, 325, 305, 343, 0, 386, 344, 412, 307][r];
    const half = [0, 104, 98, 118, 0, 63, 49, 49, 44][r];
    const phase = mod(
      (r === 5 ? truck(at) : at) * v + level * 101 + r * 87 + bank * 47,
      3 * gap,
    );
    const cycle = mod(at + level, 6);
    return { v, gap, half, phase, cycle };
  }
  function sinks(r: number, i: number) {
    return r === 2 && mod(i, 3) === 1;
  }
  function safe(a: Rider, at: number) {
    if (a.x < 19 || a.x > 701) return false;
    if (a.r === 4 && Math.abs(a.x - snake(at)) < 30) return false;
    if (!lanes[a.r]) return true;
    const { phase, half, gap, cycle } = lane(a.r, at);
    const i = Math.round((a.x - phase) / gap),
      d = Math.abs(a.x - phase - i * gap);
    if (
      a.r === 1 &&
      mod(i, 3) === 1 &&
      Math.abs(a.x - phase - i * gap - 60) < 27
    )
      return false;
    return a.r > 4
      ? d > half + 15
      : d < half - 6 && !(sinks(a.r, i) && cycle > 4.94);
  }
  function ride(a: Rider, dt: number) {
    if (a.r < 1 || a.r > 3) return a;
    return { x: a.x + lane(a.r, 0).v * dt, r: a.r };
  }
  function dest(a: Rider, d: Dir): Rider {
    const r = clamp(a.r + (d === "up" ? -1 : d === "down" ? 1 : 0), 0, 9);
    return {
      x: clamp(a.x + (d === "left" ? -72 : d === "right" ? 72 : 0), 28, 692),
      r,
    };
  }
  function dock(a: Rider, when = t) {
    const i = Math.round((a.x - 72) / 144);
    return i >= 0 &&
      i < 5 &&
      (!full.has(i) || otter === i) &&
      croc(when) !== i &&
      Math.abs(a.x - X(i)) <= 53
      ? i
      : -1;
  }
  let call: Round | undefined,
    stops: number[] = [],
    bonus = 0,
    detour = false;
  function requested() {
    return call ? stops[call.options.indexOf(call.target)] : -1;
  }
  function launch(keep = false) {
    p = from = { x: 360, r: 9 };
    clock = budget() + bonus;
    guest = heard = false;
    otter = -1;
    otime = 0;
    bonus = 0;
    stops = [0, 1, 2, 3, 4].filter((i) => !full.has(i));
    if (keep && call && call.options.length === stops.length)
      c.say(call.target.es);
    else
      call =
        radio && stops.length > 1 && c.progress < (bank * c.goal) / 2
          ? c.round(stops.length)
          : undefined;
    fly = stops[Math.floor(Math.random() * stops.length)];
    flyCall = call ? 1.95 : 0;
    if (radio && !call) c.say(positions[fly]);
    if (!call && radio) c.setPrompt({ say: "", sub: "⚑ " + (5 - full.size) });

    cool = 0;
    queued = undefined;
    loss = "";
  }
  launch();
  function die(reason: string) {
    streak = 0;
    loss = reason;
    delay = 1.1;
    c.fx.burst(p.x, Y(p.r), "#fb7e64", 19);
    c.hurt(p.x, Y(p.r));
  }
  function hop(d: Dir) {
    if (delay || c.over) return;
    if (cool > 0) {
      queued = d;
      return;
    }
    from = p;
    p = dest(p, d);
    cool = 0.23;
    hops++;
    c.sfx("tick");
    if (!p.r) {
      const bay = Math.round((p.x - 72) / 144);
      if (bay === croc(t) && bay >= 0) {
        die(T.takenF);
        return;
      }
      const i = dock(p);
      if (i >= 0 && i === otter) {
        otter = -1;
        bonus = 4;
        p = from;
        c.extraCoins += 2;
        return;
      }
      if (i < 0) {
        p = from;
        c.sfx("bad");
        return;
      }
      if (call) {
        const w = call.target,
          ok = requested() === i;
        c.answer(ok, p.x, Y(0), undefined, true);
        c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
        if (!ok) {
          delay = 1.15;
          detour = true;
          queued = undefined;
          return;
        }
        bonus = 7;
      }
      if (guest) c.extraCoins += 3;
      if (i === fly && clock > budget() - 10) c.extraCoins += 4;
      if (++streak === 3) {
        bonus += 4;
        c.fx.popup(p.x, Y(0) + 40, "+4 s", "#fff");
      }
      if (clock > budget() - 5) c.extraCoins++;
      full.add(i);
      p.x = X(i);
      delay = 0.85;
      c.sfx("good");
      c.fx.burst(p.x, Y(0), "#ffe793", 16);
    } else if (!safe(p, t)) die(p.r < 4 ? "≈" : "✹");
  }
  let stepSeconds = 1 / 60;
  function update(dt: number) {
    if (dt > 0) stepSeconds = dt;
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    if (delay) {
      delay = Math.max(0, delay - dt);
      if (!delay) {
        if (detour) {
          const danger = snake(t);
          const x =
            Math.abs(p.x - danger) < 100
              ? danger > 510
                ? danger - 130
                : danger + 130
              : p.x;
          p = from = { x: clamp(x, 30, 690), r: 4 };
          if (call) c.say(call.target.es);
          detour = false;
          cool = 0;
          clock = Math.max(7, clock - 2);
          return;
        }
        if (full.size === 5) {
          if (bank === 2) {
            c.finish(true);
            return;
          }
          bank++;
          full.clear();
        }
        launch(!!loss);
      }
      return;
    }
    clock -= dt;
    if (flyCall > 0 && (flyCall -= dt) <= 0 && radio) c.say(positions[fly]);
    if (mod(t, 4.8) >= 2.4 && mod(t - dt, 4.8) < 2.4) {
      horn();
      horns++;
      if (radio) c.say(T.flyFast);
    }
    if (fast(t) && !fast(t - dt) && guest && radio) c.say(T.watchBird);
    if (radio && p.r >= 5 && fast(t - dt) && !fast(t)) c.say(T.bdSlow);
    if (radio && p.r <= 3 && croc(t) !== croc(t - dt))
      c.say(croc(t) >= 0 ? T.takenF : free);
    if (!heard && p.r === 4 && Math.abs(p.x - snake(t)) < 172) {
      heard = true;
      if (radio) c.say(T.boltSnake);
    }
    if (
      p.r === 3 &&
      Math.abs(mod(p.x - lane(3, t).phase + 171.5, 343) - 171.5) < 41
    )
      guest = true;
    if (clock < 8 && clock + dt >= 8 && full.size) {
      otter = [...full][0];
      otime = 5;
      if (radio) c.say(positions[otter]);
    }
    if (otter >= 0 && (otime -= dt) <= 0) {
      full.delete(otter);
      otter = -1;
    }
    cool = Math.max(0, cool - dt);
    if (clock <= 0) return die("◷");
    if (p.r <= 3) rides += dt;
    p = ride(p, dt);
    if (!safe(p, t)) return die(p.r < 4 ? "≈" : "✹");
    if (!cool && queued) {
      const d = queued;
      queued = undefined;
      hop(d);
    }
  }
  // Search reachable landing positions over time, including waits on moving supports.
  function solve() {
    if (delay || cool > 0 || c.over) return;
    const stride = 8 * stepSeconds * c.speed;
    const period = Math.ceil(0.23 / stride) * stride;
    let layer = [{ ...p, first: "" as Dir | "" }];
    for (let step = 0; step < 38; step++) {
      const next: typeof layer = [],
        seen = new Set<string>();
      for (const a of layer)
        for (const d of ["up", "left", "right", "", "down"] as const) {
          const b = d ? dest(a, d) : a,
            first = step ? a.first : d;
          if (!b.r) {
            if (
              dock(b, t + step * period) >= 0 &&
              (!call || dock(b, t + step * period) === requested())
            ) {
              if (first) hop(first);
              return;
            }
            continue;
          }
          const now = t + step * period;
          if (!safe(b, now) || !safe(ride(b, period / 2), now + period / 2))
            continue;
          const end = ride(b, period);
          if (
            !safe(end, now + period) ||
            !safe(ride(b, period + 0.03), now + period + 0.03)
          )
            continue;
          const id = end.r + ":" + Math.round(end.x / 25);
          if (seen.has(id)) continue;
          seen.add(id);
          next.push({ ...end, first });
        }
      layer = next;
    }
  }
  function draw(g: G) {
    g.fillStyle = "#102b39";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    const night = bank === 2;
    const warning = mod(t, 4.8) >= 2.4 && !fast(t);
    text(g, bank + " / 2", 64, 177, 23);
    text(g, "⚑ " + full.size + "/5", 640, 177, 23);
    slab(g, 140, 167, 440, 18, "#36525f");
    slab(
      g,
      140,
      167,
      440 * Math.max(0.01, Math.min(1, clock / budget())),
      18,
      clock < 6 ? "#fd856d" : "#ffd975",
    );
    for (let r = 0; r < 10; r++) {
      const y = Y(r),
        wet = r < 4;
      g.fillStyle = night
        ? !lanes[r]
          ? "#174a48"
          : wet
            ? "#103659"
            : r % 2
              ? "#12192c"
              : "#1c243c"
        : !lanes[r]
          ? "#408760"
          : wet
            ? r % 2
              ? "#10799b"
              : "#126888"
            : r % 2
              ? "#394056"
              : "#30394d";
      g.fillRect(0, y - 34, 720, 68);
      if (!lanes[r]) {
        for (let x = 0; x < 720; x += 60)
          line(g, x, y + 18, x + 6, y + 8, "#6bba77", 5);
        continue;
      }
      const { v, gap, phase, cycle, half: h } = lane(r, t);
      if (!wet)
        for (let x = 0; x < 720; x += 80)
          line(g, x, y - 31, x + 38, y - 31, "#ffedab99", 3);
      for (let i = -3; i <= 3; i++) {
        const x = phase + gap * i;
        if (wet) {
          const dive = sinks(r, i);
          if (dive && cycle > 4.94) {
            for (let j = -2; j <= 2; j++)
              oval(g, x + j * 33, y + Math.sin(t + j) * 9, 6, 5, "#99d8df");
            continue;
          }
          slab(g, x - h, y - 25, 2 * h, 53, "#603d35", 18);
          slab(
            g,
            x - h,
            y - 26,
            2 * h,
            44,
            dive && cycle > 3.55 ? "#f35d52" : dive ? "#dfac52" : "#bb7848",
            18,
          );
          for (let j of [-1, 1])
            line(
              g,
              x + j * (h - 22),
              y - 26,
              x + j * (h - 22),
              y + 18,
              "#ffe2a5",
              6,
            );
          if (dive && cycle > 3.55) {
            slab(g, x - 80, y + 12, (160 * (4.94 - cycle)) / 1.39, 6, "#fff");
            text(g, T.sinkF, x, y - 4, 20);
          } else if (dive) {
            for (const j of [-1, 0, 1]) {
              oval(g, x + 54 * j, y, 23, 15, "#205e4b");
              oval(g, x + 54 * j - 5, y - 4, 12, 7, "#6bb973");
            }
          } else if (r === 3 && !guest) rider(g, x, y);
          else text(g, v > 0 ? "»" : "«", x, y - 3);
          if (r === 1 && mod(i, 3) === 1) snakeArt(g, x + 60, y);
        } else {
          for (const j of [-1, 1])
            for (const k of [-1, 1])
              slab(
                g,
                x + j * (h - 19) - 11,
                y + k * 21 - 6,
                22,
                12,
                "#0e1529",
                4,
              );
          if (bank === 2) {
            for (const side of [-1, 1]) {
              const nose = x + Math.sign(v) * h;
              for (let n = 3; n >= 1; n--) {
                g.fillStyle = n === 1 ? "#fff4a660" : "#f7f0ac27";
                g.beginPath();
                g.moveTo(nose, y + side * 12);
                g.lineTo(nose + Math.sign(v) * n * 39, y + side * 12 - 16);
                g.lineTo(nose + Math.sign(v) * n * 39, y + side * 12 + 16);
                g.fill();
              }
              oval(
                g,
                x - Math.sign(v) * (h - 4),
                y + side * 11,
                4,
                7,
                "#f65663",
              );
            }
          }
          slab(
            g,
            x - h,
            y - 22,
            h * 2,
            44,
            bank === 2 ? "#1c2137" : colors[r - 5],
            12,
          );
          slab(g, x - 24, y - 19, 48, 38, "#1a3046", 8);
          slab(g, x - 14, y - 20, 25, 40, night ? "#34445c" : colors[r - 5], 5);
          for (const j of [-1, 1])
            oval(g, x + Math.sign(v) * (h - 6), y + j * 12, 5, 6, "#fff5b0");
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      slab(g, X(i) - 58, 199, 116, 65, full.has(i) ? "#1f604b" : "#f5d787", 13);
      const w = call?.options[stops.indexOf(i)];
      if (call && w)
        c.item(g, w, call.mode, X(i), 232, 68, {
          hl: +((c.hintOn || detour) && w === call.target),
        });
      else
        text(
          g,
          full.has(i) ? "✓" : String(i + 1),
          X(i),
          232,
          33,
          full.has(i) ? "#fff" : "#69473a",
        );
    }
    if (clock > budget() - 10) {
      const x = X(fly);
      text(g, positions[fly], x, 273, 17);
      for (const k of [-1, 1])
        oval(g, x + k * 6, 196 + Math.sin(t * 20) * 3, 7, 5, "#dcffff");
      oval(g, x, 196, 5, 8, "#342845");
    }
    if (otter >= 0) {
      const x = X(otter);
      oval(g, x, 230, 29, 21, "#9a5734");
      for (const k of [-1, 1]) oval(g, x + k * 10, 226, 4, 5, "#231730");
      text(g, String(Math.ceil(otime)), x, 244, 18);
    }
    const blocked = croc(t);
    if (blocked >= 0) {
      const x = X(blocked);
      slab(g, x - 53, 214, 106, 32, "#8e342e");
      for (let j = -2; j <= 2; j++) oval(g, x + j * 16, 247, 5, 7, "#ffefcc");
      text(g, T.takenF, x, 228, 20);
    }
    snakeArt(g, snake(t), Y(4));
    slab(g, 7, Y(5) - 20, 106, 40, warning ? "#a63f3d" : "#192535de");
    text(
      g,
      warning || fast(t) ? T.flyFast : T.bdSlow,
      60,
      Y(5),
      18,
      warning ? "#fff389" : "#fff",
    );
    if (warning)
      slab(g, 9, Y(5) + 15, (102 * (3.2 - mod(t, 4.8))) / 0.8, 5, "#ffca6a");
    if (night) {
      for (let i = 0; i < 3; i++) {
        const y = i === 0 ? Y(0) + 39 : i === 1 ? Y(3) + 24 : Y(8) + 26;
        slab(g, 4, y - 12, 93, 24, "#3ed7bf50");
        slab(g, 7, y - 10, 87, 20, "#12383e");
        text(
          g,
          i === 0 ? T.fairyHome : i === 1 ? T.riverR : "La calle",
          50,
          y,
          16,
          "#a2fff3",
        );
      }
    }
    const k = Math.min(1, cool / 0.16),
      x = p.x + (from.x - p.x) * k,
      y = Y(p.r) + (Y(from.r) - Y(p.r)) * k - 18 * Math.sin(Math.PI * k);
    if (!loss) {
      oval(g, x, y + 13, 30, 15, "#13274366");
      oval(g, x, y, 26, 24, "#b5f570");
      for (const j of [-1, 1]) {
        oval(g, x + j * 15, y - 15, 13, 13, "white");
        oval(g, x + j * 15, y - 18, 7, 8, "#142441");
        oval(g, x + j * 23, y + 14, 10, 7, "#74cf65");
      }
      if (guest) rider(g, x, y + 15);
      line(g, x - 8, y + 6, x + 8, y + 6, "#287356", 4);
    } else text(g, loss, x, y, 56);
    for (let i = 0; i < 4; i++) {
      glass(g, 7 + i * 180, 876, 166, 116, "#26556a", 24);
      text(g, "←↑↓→"[i], 90 + i * 180, 931, 62);
    }
  }
  onSurge(c, () => {
    if (delay > 0) bonus += 8;
    else clock += 8;
  });
  return {
    draw,
    update,
    dir: hop,
    down(a: Pt) {
      if (a.y >= 866) hop(dirs[clamp(Math.floor(a.x / 180), 0, 3)]);
    },
    solve,
    dbg: () => ({
      p,
      call,
      horns,
      fast: fast(t),
      guest,
      fly,
      otter,
      detour,
      requested: requested(),
      hops,
      rides,
      clock,
      t,
      bank,
      full: [...full],
      loss,
      delay,
    }),
  };
}
