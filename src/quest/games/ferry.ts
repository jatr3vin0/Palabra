import { along, art, floor, hasArt } from "./paint";
import { first, stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { ring, slab, oval, line, type G } from "./field";
import { clamp } from "../draw";
export const calle: GameDef = {
  id: "calle",
  mechanic: "lane-crossing",
  name: { es: "¡Cruza la Calle!", en: "Cross the Road!" },
  icon: "🚗",
  goal: 8,
  theme: "meadow",
  howto: {
    es: "Esquiva coches, monta troncos y lleva pasajeros al destino nombrado.",
    en: "Dodge traffic, ride logs and ferry passengers to their named docks.",
  },
  make: (c) => guided(c, "calle", () => ferry(c, true)),
};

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
  const remove = controls(c, "calle", ["↑", "↓"]);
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
  const zone = Math.min(4, Math.floor((level - 1) / 2));
  const [shore, road, river, raft, plant] = [
    ["meadow","asphalt","river","log","flowers"],
    ["sunset","brick","river","log","bush"],
    ["desert","wood","water","platwood","cactus"],
    ["castle","marble","river","platstone","flowers"],
    ["snow","metal","river","platsnow","snowpine"],
    ["water","earth","water","logcrack","reeds"],
    ["cave","dungeon","river","platsteel","crystal"],
    ["sunset","roof","water","platbrass","lamp"],
    ["night","asphalt","river","logcrack","lamp"],
    ["castle","metal","clouds","platcloud","crystal"],
  ][level - 1];
  // A frightened passenger goes back to the current bank. Animals that
  // already made the first crossing are safe and never need rescuing twice.
  const capacity = Math.ceil(c.goal / 2);
  // Each shore's lead frog brings the rescue party home. Its run has
  // all five berths open and lit headlamps even on the daylight leg.
  const berthCount = () => bank === 1 ? capacity : c.goal - capacity;
  const escort = () => convoy === berthCount() - 1;
  const delivered = () => bank === 2 && convoy >= berthCount() && c.progress >= c.goal;
  let sheltered = false, scattering = 0, surge = 0, fanfare = false, scattered = 0;
  // Armor can absorb a traffic strike. The ferry also needs its own
  // flotation on each leg, or an armored convoy can miss fourteen
  // destinations and still drift to a win.
  const floats = 4;
  let afloat = floats;
  const mooring = (i: number) => stage.wide ? 360 + (i < 2 ? -1 : 1) * (258 + (i % 2) * 42) : 79 + i * 43;
  const mooringY = () => stage.wide ? 824 : 891;
  const grass = ["#408760", "#8d7542", "#336476", "#753d61", "#32457f"][zone];
  const water = ["#167f9b", "#377b75", "#3689b8", "#704982", "#19406e"][zone];
  let route = -1,
    berthed = false,
    sailing = false,
    early = false,
    charge = 0,
    convoy = 0,
    shield = false;
  const full = new Set<number>();
  const budget = () => 26 - level * 0.55 - bank;
  const lanes = [0, 83, -101, 61, 0, -165, 118, -201, 98];
  // Permanent islands break up traffic. Later routes exchange them
  // for moving refuges and diving platforms.
  // A beginner has time to look: the cars of the first two levels are slower (it was lost three times in a first hour).
  if (level <= 2) for (const r of [5, 6, 7, 8]) lanes[r] *= level === 1 ? 0.74 : 0.86;
  if (level === 1) lanes[2] = lanes[6] = lanes[8] = 0;
  if (level === 2) lanes[7] = 0;
  if (level === 3) lanes[5] = 0;
  if (level === 4) lanes[2] = 0;
  if (level === 5) lanes[6] = 0;
  if (level === 6) lanes[1] = 0;
  if (level === 7) lanes[8] = 0;
  const snakeOn = level >= 3;
  const snakeRaft = level >= 4 && lanes[1] !== 0;
  const gapBase = [0, 325, 305, 343, 0, 386, 344, 412, 307];
  const widths = [0, 104, 98, 118, 0, 63, 49, 49, 44];
  const truckRow = [0, 0, 6, 6, 7, 5, 6, 8, 6, 8][level - 1];
  if (truckRow) { widths[truckRow] = 90; gapBase[truckRow] += 100; }
  if (level === 1) { widths[1] += 28; widths[3] += 22; }
  if (level === 10) { widths[7] = 88; gapBase[7] += 100; }
  let fly = 0,
    guest = false,
    otter = -1,
    otime = 0,
    streak = 0;
  const snake = (at: number) => mod(at * (85 + full.size * 7) + 350, 964) - 120;
  const croc = (at: number) => (level >= 5 && at >= 6 && mod(at, 6) < 1.7 ? Math.floor(at / 6) % 5 : -1);
  function lane(r: number, at: number) {
    const v = lanes[r] * (bank === 2 ? -1.1 : 1) * ((r + level) % 5 === 0 ? -1 : 1);
    const gap = gapBase[r], half = widths[r];
    const phase = mod(
      (at + (r === 5 || (zone >= 3 && r === 7) ? 0.28 * Math.sin(at * 1.4) : 0)) * v + level * 101 + r * 87 + bank * 47,
      3 * gap,
    );
    const cycle = mod(at + level, 6);
    return { v, gap, half, phase, cycle };
  }
  function sinks(r: number, i: number) {
    return lanes[r] !== 0 && (r === 2 || (zone >= 2 && r === 3)) && mod(i + level, 3) === 1;
  }
  function safe(a: Rider, at: number) {
    if (a.x < 19 || a.x > 701) return false;
    if (a.r === 4 && (sheltered || berthed || route >= 0)) return true;
    if (snakeOn && a.r === 4 && Math.abs(a.x - snake(at)) < 30) return false;
    if (!lanes[a.r]) return true;
    const { phase, half, gap, cycle } = lane(a.r, at);
    const i = Math.round((a.x - phase) / gap),
      d = Math.abs(a.x - phase - i * gap);
    if (snakeRaft && a.r === 1 && mod(i, 3) === 1 && Math.abs(a.x - phase - i * gap - 60) < 27) return false;
    return a.r > 4 ? d > half + 15 : d < half - 6 && !(sinks(a.r, i) && cycle > 4.94);
  }
  function ride(a: Rider, dt: number) {
    if (a.r < 1 || a.r > 3) return a;
    return { x: a.x + lane(a.r, 0).v * dt, r: a.r };
  }
  function dest(a: Rider, d: Dir): Rider {
    const r = clamp(a.r + (d === "up" ? -1 : d === "down" ? 1 : 0), 0, 9);
    return { x: clamp(a.x + (d === "left" ? -72 : d === "right" ? 72 : 0), 28, 692), r };
  }
  function dock(a: Rider, when = t) {
    const i = Math.round((a.x - 72) / 144);
    return i >= 0 && i < 5 && (stops.includes(i) || otter === i) && croc(when) !== i && Math.abs(a.x - X(i)) <= 53 ? i : -1;
  }
  let call: Round | undefined,
    stops: number[] = [],
    bonus = 0,
    detour = false;
  function requested() {
    return call ? stops[call.options.indexOf(call.target)] : -1;
  }
  function announce() {
    call = c.round(stops.length);
    stops.length = call.options.length;
  }
  function launch() {
    p = from = { x: 360, r: 9 };
    route = -1;
    berthed = sailing = early = false;
    charge = 0;
    clock = budget() + bonus;
    guest = false;
    otter = -1;
    otime = 0;
    bonus = 0;
    stops = [0, 1, 2, 3, 4].filter((i) => !full.has(i));
    if (stops.length < 3) {
      full.clear();
      stops = [0, 1, 2, 3, 4];
    }
    if (escort()) {
      full.clear();
      stops = [0, 1, 2, 3, 4];
      c.sfx("whistle", { vol: 0.5 });
    } else if (level === 1 && bank === 1 && convoy < 2) {
      full.clear();
      stops = [1, 2, 3];
    }
    sheltered = false;
    if (radio && !c.cruising && !call) announce();
    fly = stops[Math.floor(Math.random() * stops.length)];
    cool = 0;
    queued = undefined;
    loss = "";
  }
  launch();
  function die(reason: string) {
    if (shield) {
      shield = false;
      p = from = { x: 360, r: 9 };
      queued = undefined;
      cool = 0.25;
      clock = budget();
      sheltered = berthed = sailing = early = false;
      c.sfx("guard");
      c.fx.burst(p.x, Y(9), "#65ffcf", 28);
      return;
    }
    streak = 0;
    loss = reason;
    delay = 1.1;
    c.sfx(reason === "◷" ? "clock" : p.r < 4 ? "splash" : p.r === 4 ? "whip" : "brake");
    c.hurt(p.x, Y(p.r));
    c.fx.burst(p.x, Y(p.r), "#fb7e64", 19);
  }
  function hop(d: Dir) {
    if (delay || c.over) return;
    if (cool > 0) {
      queued = d;
      return;
    }
    if (berthed) {
      berthed = false;
      sailing = true;
      if (Math.sin(charge * 5) > 0.35) {
        clock += 4;
        shield = true;
        surge = 0.72;
        c.extraCoins += 2;
        c.sfx("pop");
        c.fx.burst(p.x, Y(4), "#ffe66c", 28);
      } else c.sfx("flip", { vol: 0.55 });
      return;
    }
    if (p.r === 4 && d === "up") sheltered = false;
    from = p;
    p = dest(p, d);
    cool = 0.23;
    hops++;
    if (!p.r) {
      if (radio && !call) { p = from; return; }
      const bay = Math.round((p.x - 72) / 144);
      if (bay === croc(t) && bay >= 0) {
        die(T.takenF);
        return;
      }
      const i = dock(p);
      if (i >= 0 && i === otter) {
        otter = -1;
        c.sfx("coins");
        bonus = 4;
        p = from;
        c.extraCoins += 2;
        return;
      }
      if (i < 0) {
        p = from;
        c.sfx("block", { vol: 0.48 });
        return;
      }
      if (call) {
        const ok = requested() === i;
        c.answer(ok, p.x, Y(0));
        call = undefined;
        if (!ok) {
          delay = 1.6;
          shield = false;
          streak = 0;
          afloat--;
          c.fx.burst(mooring(afloat), mooringY(), "#68e2ff", 24);
          if (!afloat) c.sfx("wave");
          if (convoy) {
            scattered = 1;
            // Keep every earned berth. The lost float is the penalty.
            scattering = 1.2;
          }
          c.fx.burst(p.x, Y(0), "#ff8349", 38);
          detour = true;
          queued = undefined;
          return;
        }
        bonus = 7;
        convoy++;
        shield = true;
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
      delay = delivered() ? 3.3 : 1.65;
      c.fx.burst(p.x, Y(0), "#ffe793", 22 + 5 * convoy);
    } else if (!safe(p, t)) die(p.r < 4 ? "≈" : "✹");
    else {
      const row = lane(p.r, t);
      const surface = !lanes[p.r] ? "stepgrass" : p.r > 4 ? "stepstone"
        : sinks(p.r, Math.round((p.x - row.phase) / row.gap)) ? "stepwater" : "stepwood";
      c.sfx(surface, { vol: 0.48, pan: p.x / 360 - 1, pitch: (hops % 3) - 1 });
    }
  }
  // Use the same landing instants in the route search and the simulation.
  // A late display frame used to put a guided hop under the next truck.
  const beat = 0.8 / 60;
  let pending = 0;
  function update(dt: number) {
    pending += dt;
    while (pending + 1e-9 >= beat) {
      pending -= beat;
      advance(beat);
    }
  }
  function advance(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    surge = Math.max(0, surge - dt);
    scattering = Math.max(0, scattering - dt);
    if (radio && !call && !delay && !c.cruising && !berthed) announce();
    if (route >= 0 && !cool && !delay && !berthed) {
      if (p.r === 4 && !sailing) {
        if (!early) {
          berthed = true;
          c.sfx("whistle", {vol: 0.42});
          return;
        }
        sailing = true;
      }
      const d = plan(route);
      if (d) hop(d);
      // The search explicitly selected a safe wait. Let that beat play
      // instead of searching the same crossing again every render frame.
      else if (d === "") { from = p; cool = 0.23; }
    }
    const previous = t;
    t += dt;
    if (!delay && !berthed) {
      if ((lanes[2] || zone >= 2) && mod(previous + level, 6) < 4.94 && mod(t + level, 6) >= 4.94) c.sfx("bubbles", { vol: 0.44 });
      if (croc(previous) !== croc(t) && croc(t) >= 0) c.sfx("splash", { vol: 0.42, pan: croc(t) / 2 - 1 });
    }
    if (delay) {
      cool = Math.max(0, cool - dt);
      if (delivered() && !fanfare && delay < 2.3) {
        fanfare = true;
        c.sfx(level === 10 ? "thunder" : level === 5 ? "sleigh" : "wave", { vol: 0.65 });
        c.fx.confetti(720);
      }
      if (delivered() && Math.floor(delay * 3) !== Math.floor((delay - dt) * 3)) {
        c.sfx("drip", { vol: 0.45, pitch: 10 - Math.floor(delay * 3) });
        c.fx.burst(X(Math.floor(delay * 3) % 5), Y(1) + Math.floor(delay * 3) * 30, "#ffde64", 15);
      }
      delay = Math.max(0, delay - dt);
      if (!delay) {
        if (!afloat) {
          c.finish(false);
          return;
        }
        if (detour) {
          launch();
          p = from = { x: p.x, r: 4 };
          sheltered = true;
          detour = false;
          cool = 0;
          clock -= 2;
          return;
        }
        if (bank === 1 ? convoy >= berthCount() : delivered()) {
          if (bank === 2) {
            c.finish(c.progress >= c.goal);
            return;
          }
          bank++;
          afloat = floats;
          convoy = 0;
          c.sfx("whistle", { vol: 0.55 });
          full.clear();
        }
        launch();
      }
      return;
    }
    if (berthed) {
      charge += dt;
      cool = Math.max(0, cool - dt);
      return;
    }

    if (p.r !== 9 && !(p.r === 4 && sheltered)) clock -= dt * c.calm;
    if (!guest && p.r === 3 && lanes[3]) {
      const { phase, gap } = lane(3, t);
      const raft = Math.round((p.x - phase) / gap);
      if (!sinks(3, raft) && Math.abs(p.x - phase - gap * raft) < 41) {
        guest = true;
        c.sfx("boing", { vol: 0.5 });
      }
    }
    if (clock < 8 && clock + dt >= 8 && full.size) {
      otter = [...full][0];
      otime = 5;
      c.sfx("whistle", { vol: 0.4 });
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
    const d = plan(requested());
    if (d) hop(d);
  }
  // One slot per row and quantized landing. Reuse the two frontiers
  // across searches, especially while a finger is waiting for a raft.
  type Waypoint = Rider & { first: Dir | "" };
  const frontier = () => Array.from({ length: 300 }, (): Waypoint => ({ x: 0, r: 0, first: "" }));
  const out = frontier(), back = frontier(), visited = new Uint8Array(300);
  const moves = ["up", "left", "right", "", "down"] as const;
  function plan(goal: number) {
    if (delay || cool > 0 || c.over) return;
    const stepTime = beat * c.speed,
      period = Math.ceil(0.23 / stepTime) * stepTime;
    let layer = out, next = back, length = 1;
    layer[0].x = p.x;
    layer[0].r = p.r;
    layer[0].first = "";
    for (let step = 0; step < 38 && length; step++) {
      let count = 0;
      visited.fill(0);
      for (let j = 0; j < length; j++)
        for (const d of moves) {
          const a = layer[j];
          const b = d ? dest(a, d) : a,
            first = step ? a.first : d;
          if (!b.r) {
            if (dock(b, t + step * period) >= 0 && (goal < 0 || dock(b, t + step * period) === goal)) {
              return first;
            }
            continue;
          }
          const now = t + step * period;
          if (!safe(b, now) || !safe(ride(b, period / 2), now + period / 2)) continue;
          const end = ride(b, period);
          if (!safe(end, now + period) || !safe(ride(b, period + 0.03), now + period + 0.03)) continue;
          const id = end.r * 30 + Math.round(end.x / 25);
          if (visited[id]) continue;
          visited[id] = 1;
          const cell = next[count++];
          cell.x = end.x;
          cell.r = end.r;
          cell.first = first;
        }
      const tmp = layer;
      layer = next;
      next = tmp;
      length = count;
    }
  }
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i < 0) return;
      if (!delay) {
        route = stops[i];
        queued = undefined;
      }
    },
    () => {
      if (berthed) hop("up");
      else if (route >= 0) early = true;
    },
  );
  function tadpole(g: G, x: number, y: number) {
    if (art(g, "frog", x, y, 34)) return;
    oval(g, x, y, 15, 12, "#84d343");
    for (const d of [-1, 1]) {
      oval(g, x + d * 8, y - 8, 6, 6, "white");
      oval(g, x + d * 8, y - 9, 3, 4, "#153245");
    }
    line(g, x - 4, y + 3, x + 4, y + 3, "#164f30", 2);
  }
  function draw(g: G) {
    g.fillStyle = "#102b39";
    g.fillRect(0, 0, 720, 1000);
    slab(g, 140, 167, 440, 18, "#36525f");
    slab(g, 140, 167, 440 * Math.max(0.01, Math.min(1, clock / budget())), 18, clock < 6 ? "#fd856d" : "#ffd975");
    for (let r = 0; r < 10; r++) {
      const y = Y(r),
        wet = r < 4;
      const land = floor(g, !lanes[r] ? shore : wet ? river : road, stage.l, y - 34, stage.r - stage.l, 68.5, { size: wet ? 260 : 300, ox: wet ? t * Math.sign(lane(r, t).v) * 46 : r * 77, oy: r * 41, mood: zone });
      if (!land) g.fillStyle = !lanes[r] ? grass : wet ? (r % 2 ? water : "#126888") : r % 2 ? "#394056" : "#30394d";
      if (!land) g.fillRect(0, y - 34, 720, 68);
      if (!lanes[r]) {
        if (hasArt("flowers")) { for (let x = first(150, r * 40); x < stage.r + 40; x += 150) if (r !== 0 && Math.abs(x - 360) > 50) art(g, plant, x, y + 30, 44, { at: 1 }); }
        else for (let x = first(60); x < stage.r; x += 60) line(g, x, y + 18, x + 6, y + 8, "#6bba77", 5);
        continue;
      }
      const { v, gap, phase, cycle, half: h } = lane(r, t);
      if (!wet) for (let x = first(80); x < stage.r; x += 80) line(g, x, y - 31, x + 38, y - 31, "#ffedab99", 3);
      for (let i = Math.floor((stage.l - h - phase) / gap); i <= Math.ceil((stage.r + h - phase) / gap); i++) {
        const x = phase + gap * i;
        if (wet) {
          const dive = sinks(r, i);
          if (dive && cycle > 4.94) {
            for (let j = -2; j <= 2; j++) oval(g, x + j * 33, y + Math.sin(t + j) * 9, 6, 5, "#99d8df");
            continue;
          }
          const low = dive && cycle > 3.55 ? (0.68 + 0.19 * Math.sin(t * 12)) : 1, crew = stage.wide ? Math.max(3, Math.round((h * g.getTransform().a) / g.getTransform().d / 42)) : Math.max(2, Math.round(h / 40)); // turtles about to dive flicker
          g.globalAlpha = low;
          let shown = true;
          if (dive) for (let j = 0; j < crew; j++) shown = along(g, "turtle", x - h + ((j + 0.5) * 2 * h) / crew, y + Math.sin(t * 3 + j) * 2, (2 * h) / crew, 62, v > 0) && shown;
          else shown = along(g, raft, x, y, 2 * h, 58, v < 0);
          g.globalAlpha = 1;
          if (!shown) {
          slab(g, x - h, y - 25, 2 * h, 53, "#603d35", 18);
          slab(g, x - h, y - 26, 2 * h, 44, dive && cycle > 3.55 ? "#f35d52" : dive ? "#dfac52" : "#bb7848", 18);
          for (let j of [-1, 1]) line(g, x + j * (h - 22), y - 26, x + j * (h - 22), y + 18, "#ffe2a5", 6);
          }
          if (dive && cycle > 3.55) {
            slab(g, x - 80, y + 12, (160 * (4.94 - cycle)) / 1.39, 6, "#fff");
          } else if (!dive && r === 3 && !guest) art(g, "frog", x, y, 40);
          if (snakeRaft && r === 1 && mod(i, 3) === 1) art(g, "snaketop", x + 60, y, 30, { flip: v < 0 });
        } else {
          const car = ["carred", "caryellow", "carblue"][mod(i + r, 3)], painted = hasArt("truck");
          if (!painted) for (const j of [-1, 1])
            for (const k of [-1, 1]) slab(g, x + j * (h - 19) - 11, y + k * 21 - 6, 22, 12, "#0e1529", 4);
          if (bank === 2 || zone === 4 || escort()) {
            const beam = g.createLinearGradient(x + Math.sign(v) * h, 0, x + Math.sign(v) * (h + 87), 0);
            beam.addColorStop(0, "#fff3b0b0"); beam.addColorStop(1, "#fff3b000");
            g.fillStyle = beam;
            g.beginPath();
            g.moveTo(x + Math.sign(v) * h, y);
            for (const j of [-1, 1]) g.lineTo(x + Math.sign(v) * (h + 87), y + j * 30);
            g.fill();
          }
          if (along(g, h > 74 ? "truck" : car, x, y, h * 2, 62, v < 0)) continue;
          slab(g, x - h, y - 22, h * 2, 44, bank === 2 ? "#1c2137" : colors[r - 5], 12);
          slab(g, x - 24, y - 19, 48, 38, "#1a3046", 8);
          slab(g, x - 14, y - 20, 25, 40, colors[r - 5], 5);
          for (const j of [-1, 1]) oval(g, x + Math.sign(v) * (h - 6), y + j * 12, 5, 6, "#fff5b0");
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const w = call?.options[stops.indexOf(i)];
      if (level === 1 && bank === 1 && stops.length === 3 && !full.size && (i === 0 || i === 4)) {
        art(g, "lily", X(i), 226, 55);
        continue;
      }
      if (!art(g, "lilypad", X(i), 230, 88, { alpha: full.has(i) ? 0.6 : 1 })) slab(g, X(i) - 58, 199, 116, 65, full.has(i) ? "#1f604b" : "#f5d787", 13);

      if (call && w)
        c.item(g, w, call.mode, X(i), 234, 84, { box: 124, hl: +(c.hintOn && w === call.target) });
      else if (full.has(i)) art(g, "frog", X(i), 230, 52);
    }
    if (call && clock > budget() - 10) art(g, "r-firefly", X(fly) + (fly === 4 ? -71 : 71), 268 + 4 * Math.sin(t * 4), 29);
    if (otter >= 0) art(g, "e-otter", X(otter), 231, 68);
    if (croc(t) >= 0) art(g, "crocopen", X(croc(t)), 307, 51);
    else if (level >= 5 && croc(t + 1.5) >= 0) {
      const x = X(croc(t + 1.5));
      for (let i = -1; i <= 1; i++) ring(g, x + 22 * i, 306 + 3 * Math.sin(i + t * 6), 8, "#ffbc75");
    }
    if (route < 0 && !sheltered && snakeOn) art(g, "snaketop", snake(t), Y(4), 61);
    else if (route >= 0 && !sailing)
      for (let n = 0; n < 5; n++) line(g, n * 144 + 22, Y(4) + 24, n * 144 + 120, Y(4) + 24, "#ffd958", 5);
    if (zone === 4) {
      for (let n = 0; n < 52; n++) {
        const u = mod(n * 113 - t * 120, 720),
          v = 290 + mod(n * 53 + t * 260, 510);
        line(g, u, v, u - 6, v + 15, "#9adeff90", 2);
      }
    }
    if (route >= 0 && call) {
      const tx = X(route);
      ring(g, tx, 234, 54, "#fff98b");
    }
    if (berthed) {
      const pulse = Math.sin(charge * 5);
      const ink = pulse > 0.35 ? "#ffe961" : "#92fcff";
      const y = Y(4) - 71 - 5 * pulse;
      oval(g, p.x, y, 33, 29, "#132c49");
      line(g, p.x, y + 14, p.x, y - 15, ink, 7);
      for (const j of [-1, 1]) line(g, p.x, y - 15, p.x + j * 15, y, ink, 7);
    }
    if (level === 5 || level === 10) {
      for (let i = 0; i < 24; i++) {
        const px = mod(i * 271 - 45 * t, 720), py = 320 + mod(67 * i + t * 48, 486);
        oval(g, px, py, 3, 3, level === 5 ? "#ffffffc0" : "#ffe597df");
      }
    }
    const home = delivered();
    const total = berthCount();
    const base = stage.wide ? 822 : 889;
    if (!home) {
      for (let i = 0; i < floats; i++) {
        const x = mooring(i), y = mooringY();
        oval(g, x, y, 20, 18, "#092639db");
        if (i < afloat) art(g, "r-buoy", x, y + 2 * Math.sin(t * 3 + i), 35);
        else if (detour && i === afloat) art(g, "r-buoy", x, y + 48 * (1 - delay / 1.6), 35, { rot: 1.6 - delay, alpha: delay / 1.6 });
      }
      if (!afloat) {
        const depth = Math.min(1, (1.6 - delay) * 0.86);
        art(g, "r-bigwave", 360, 940 - depth * 400, 245);
      }
    }
    for (let i = 0; i < total; i++) {
      const side = i % 2 ? 1 : -1;
      const x = stage.wide || home ? 360 + side * (67 + Math.floor(i / 2) * 39) : 254 + i * 32;
      if (home) {
        const travel = Math.min(1, (3.3 - delay) * 0.54);
        const y = Y(9) - travel * 510 - Math.abs(Math.sin(t * 8 + i)) * 38;
        if (level === 10) art(g, "star", x, y + 25, 48);
        tadpole(g, x + Math.sin(t * 5 + i) * 15, y);
      } else {
        oval(g, x, base, 20, 18, "#07182ace");
        if (i === total - 1) art(g, "star", x, base, escort() ? 39 + 4 * Math.sin(t * 5) : 27);
        if (i < convoy) tadpole(g, x, base - 3 * Math.sin(t * 7 + i));
        if (scattering && i >= convoy && i < convoy + scattered) {
          const d = 1 - scattering / 1.2;
          art(g, "frogleap", x + (i === convoy ? -1 : 1) * 145 * d, base - 104 * Math.sin(d * Math.PI), 38, { alpha: 1 - d, rot: 1.5 });
        }
      }
    }
    const k = from === p ? 0 : Math.min(1, cool / 0.16),
      x = p.x + (from.x - p.x) * k,
      y = Y(p.r) + (Y(from.r) - Y(p.r)) * k - 18 * Math.sin(Math.PI * k);
    if (!loss) {
      if (p.r === 9 || berthed || sheltered) {
        oval(g, x, y, 38, 31, "#102c43d9");
        ring(g, x, y, 33 + 4 * Math.sin(c.t * 5), "#ffe89d");
      }
      if (surge > 0) ring(g, x, y, 39 + 70 * (0.72 - surge), "#ffe993");
      if (shield) {
        g.strokeStyle = "#85fff4";
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, y, 34, 0, Math.PI * 2);
        g.stroke();
      }
      if (escort() && call && p.r > 0) {
        for (let j = 0; j < 3; j++) {
          const a = (j * 2 * Math.PI) / 3 + t * 3;
          art(g, "star", x + 43 * Math.cos(a), y + 14 + 18 * Math.sin(a), 19);
        }
      }
      oval(g, x, y + 13, 30, 15, "#13274366");
      const leap = k > 0.05, turn = from.x < p.x - 30 && leap ? 1.57 : from.x > p.x + 30 && leap ? -1.57 : p.r > from.r && leap ? 3.14 : 0;
      if (art(g, leap ? "frogleap" : "frog", x, y, leap ? 78 : 62, { rot: turn })) {
        if (guest) art(g, "frog", x, y + 6, 28);
      } else {
      oval(g, x, y, 26, 24, "#b5f570");
      for (const j of [-1, 1]) {
        oval(g, x + j * 15, y - 15, 13, 13, "white");
        oval(g, x + j * 15, y - 18, 7, 8, "#142441");
        oval(g, x + j * 23, y + 14, 10, 7, "#74cf65");
      }
      if (guest) tadpole(g, x, y + 13);
      line(g, x - 8, y + 6, x + 8, y + 6, "#287356", 4);
      }
    } else if (!art(g, "frogleap", x, y, 66, { alpha: 0.65, rot: t * 7 })) text(g, loss, x, y, 56);
    const hud = stage.wide ? [136, 584, 212] : [64, 640, 177]; // sideways on the grass between the doors, not behind them
    for (const [s, X] of [[bank + " / 2", hud[0]], ["⚑ " + convoy + "/" + berthCount(), hud[1]]] as const) {
      if (stage.wide) slab(g, X - 34, hud[2] - 17, 68, 34, "#102b39cc", 12);
      text(g, s, X, hud[2], 23);
    }
  }
  onSurge(c, () => {
    if (delay > 0) bonus += 8;
    else clock += 8;
  });
  return {
    draw,
    update,
    dir(d: Dir) {
      if (!berthed) {
        sailing = false;
        route = -1;
      }
      hop(d);
    },
    destroy: remove,
    plan,
    act() {
      hop("up");
    },
    down(a: Pt) {
      if (berthed) {
        hop("up");
        return;
      }
      route = -1;
      sailing = false;
      const dx = a.x - p.x,
        dy = a.y - Y(p.r);
      hop(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
    },
    solve,
    dbg: () => ({
      berthed, convoy, sheltered, route, afloat,
      stops,
      cool,
      p,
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
