import { shuffle } from "./rope";
import { surround } from "../stage";
import { art, fill, scene } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, oval, line, ring, type G } from "./field";
export const buscaminas: GameDef = {
  id: "buscaminas",
  mechanic: "sonar-flags",
  icon: "🚩",
  theme: "night",
  name: { es: "Campo de pistas", en: "Clue Field" },
  goal: 8,
  howto: {
    es: "Cuenta peligros vecinos. La señal indica una casilla segura.",
    en: "Count neighboring hazards. The radio identifies a safe tile.",
  },
  make: (c) => guided(c, "buscaminas", () => survey(c, true)),
};
const n = 6,
  N = n * n,
  size = 106,
  rowHeight = 96,
  X = (i: number) => 95 + (i % n) * size,
  Y = (i: number) => 272 + Math.floor(i / n) * rowHeight;
const near = Array.from({ length: N }, (_, p) =>
  Array.from({ length: N }, (_, i) => i).filter(
    (i) => i !== p && Math.abs(X(i) - X(p)) <= size && Math.abs(Y(i) - Y(p)) <= rowHeight,
  ),
);
const colors = ["", "#61e4ff", "#79e7b3", "#ff9478", "#edb6ff", "#ffde72", "#ff88a4", "#fff", "#ddd"];
// Work only from visible clues. Negative actions are reversible flag placements.
function infer(clue: Int8Array, state: Uint8Array) {
  for (let p = 0; p < N; p++)
    if (state[p] === 1) {
      let flags = 0,
        closed = 0,
        at = -1;
      for (const i of near[p])
        if (state[i] === 2) flags++;
        else if (!state[i]) {
          closed++;
          at = i;
        }
      if (!closed) continue;
      if (flags === clue[p]) return at + 1;
      if (flags + closed === clue[p]) return -at - 1;
    }
  return 0;
}
function spread(clue: Int8Array, visible: Uint8Array, i: number) {
  if (visible[i]) return 0;
  visible[i] = 1;
  let count = 1;
  if (!clue[i]) for (const p of near[i]) count += spread(clue, visible, p);
  return count;
}
export function terrain(first: number, count: number, seed: number) {
  const order = Array.from({ length: N }, (_, i) => i).filter((i) => i !== first && !near[first].includes(i));
  const clue = new Int8Array(N),
    test = new Uint8Array(N);
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let attempt = 0; ; attempt++) {
    if (attempt && attempt % 160 === 0 && count > 1) count--;
    clue.fill(0);
    test.fill(0);
    for (let i = 0; i < count; i++) {
      const j = i + Math.floor(random() * (order.length - i));
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
      clue[order[i]] = -1;
    }
    for (let p = 0; p < N; p++) if (clue[p] >= 0) for (const i of near[p]) if (clue[i] === -1) clue[p]++;
    let total = spread(clue, test, first);
    if (total > N - count - 6 && attempt < 80) continue;
    for (let j = 0; j < N && total < N - count; j++) {
      const d = infer(clue, test);
      if (!d) break;
      if (d < 0) test[-d - 1] = 2;
      else total += spread(clue, test, d - 1);
    }
    if (total === N - count) return { clue, count };
  }
}
function label(g: G, t: string, x: number, y: number, size = 26, col = "#e0f6ff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function survey(c: GameCtx, radio = false) {
  const remove = controls(c, "buscaminas", ["↑", "↓"]);
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const basin = Math.min(4, Math.floor((level - 1) / 2));
  const currents = ["#287c90", "#3465a0", "#477783", "#604c95", "#217361"];
  const echo = new Uint8Array(N);
  let ping = 0,
    source = 14,
    sonar = 0,
    chain = 0;
  function sweep(i: number) {
    ping = 1.5;
    source = i;
    const shape = (basin + board) % 5;
    for (let j = 0; j < N; j++) {
      const x = Math.abs((j % n) - (i % n)),
        y = Math.abs(Math.floor(j / n) - Math.floor(i / n));
      if (
        !visible[j] &&
        clue[j] >= 0 &&
        [
          x <= 1 && y <= 1,
          y === 0 || (x === 0 && y <= 1),
          x === 0 || (y === 0 && x <= 1),
          x === y || x + y === 1,
          x + y <= 2,
        ][shape]
      )
        echo[j] = 1;
    }
    c.sfx("flip", { vol: 0.5, pan: X(i) / 360 - 1 });
  }
  const visible = new Uint8Array(N);
  let clue = new Int8Array(N),
    count = 0,
    board = 0,
    attempt = 0,
    started = false,
    flags = 0,
    safe = 0,
    mark = false,
    cursor = 14,
    retry = 0,
    clear = 0,
    left = 0,
    think = 0,
    hold = -1,
    heldFor = 0,
    fail = -1;
  const boards = 4,
    day = Math.floor(Date.now() / 86400000),
    maybe = new Set<number>(),
    ripple = new Float32Array(N);
  let mist = 0,
    smoke = -1,
    chest = -1,
    carry = 0,
    chords = 0,
    perfect = true;
  const letter = [0, 6, 12, 18, 24, 25, 26];
  function daily() {
    for (let j = 0; j < 36; j++) {
      const k = (day + j) % 36;
      if (letter.includes(k) || near[14].includes(k) || k === 14) continue;
      const cells = [...letter, k],
        clue = new Int8Array(36),
        test = new Uint8Array(36);
      for (const i of cells) clue[i] = -1;
      for (let i = 0; i < 36; i++) if (!cells.includes(i)) clue[i] = near[i].filter((a) => cells.includes(a)).length;
      let total = spread(clue, test, 14);
      if (total >= 28) continue;
      for (let z = 0; z < N; z++) {
        const d = infer(clue, test);
        if (!d) break;
        if (d < 0) test[-d - 1] = 2;
        else total += spread(clue, test, d - 1);
      }
      if (total === 28) return { clue, count: 8 };
    }
    return terrain(14, 7, day);
  }
  let report: Round | undefined,
    markers: number[] = [],
    delay = 0,
    received = 0;
  let read = 0, lastDig = -1;
  const scanning = () => radio && c.progress < Math.floor(((board + 1) * c.goal) / boards);
  function broadcast() {
    if (!radio || !started || report || delay > 0 || !scanning()) return;
    // Three equally useful survey sites. A known mine or a familiar
    // coordinate must never identify the answer on a new transmission.
    const sites: number[] = [];
    for (let i = 0; i < N; i++) if (!visible[i] && clue[i] >= 0) sites.push(i);
    shuffle(sites);
    markers = [];
    for (const i of sites) {
      if (markers.every(j => !near[i].includes(j))) markers.push(i);
      if (markers.length === 3) break;
    }
    for (const i of sites) {
      if (markers.length === 3) break;
      if (!markers.includes(i)) markers.push(i);
    }
    shuffle(markers);
    read = 3.2;
    report = c.round(3);
  }
  function surveyTile(i: number) {
    if (!report || !markers.includes(i)) return false;
    const ok = report.options[markers.indexOf(i)] === report.target;
    c.answer(ok, X(i), Y(i));
    if (ok) {
      left += 18;
      sweep(i);
      sonar++;
      received++;
    } else {
      perfect = false;
      c.fx.burst(X(i), Y(i), "#ff6c3d", 32);
    }
    report = undefined;
    delay = 0.65;
    return ok;
  }
  function setup() {
    attempt++;
    report = undefined;
    echo.fill(0);
    ping = sonar = chain = 0;
    received = delay = 0;
    visible.fill(0);
    clue.fill(0);
    flags = safe = 0;
    mark = started = false;
    cursor = 14;
    hold = fail = -1;
    count = 5 + board + Math.floor(level / 3);
    left = 150 + carry;
    mist = carry = 0;
    smoke = chest = -1;
    maybe.clear();
    ripple.fill(0);
    perfect = true;
    chords = 0;
    think = 0.9;
  }
  setup();
  function lose(i: number) {
    if (retry || clear || c.over) return;
    perfect = false;
    fail = i;
    retry = 2.2;
    c.hurt(X(i), Y(i));
    c.fx.burst(X(i), Y(i), "#ff693e", 38);
  }
  function flag(i: number) {
    if (clear || retry || c.over || visible[i] === 1) return;
    if (visible[i] === 2) {
      visible[i] = 0;
      maybe.add(i);
      flags--;
    } else if (maybe.has(i)) {
      maybe.delete(i);
    } else {
      visible[i] = 2;
      flags++;
    }
    c.sfx(visible[i] === 2 ? "stamp" : "paper", { vol: 0.48, pan: X(i) / 360 - 1 });
  }
  function reveal(i: number) {
    if (clear || retry || c.over) return;
    if (started && scanning()) {
      if (!report || !markers.includes(i)) {
        c.sfx("tick");
        return;
      }
      read = reading(c, 0);
      if (!surveyTile(i)) return;
    }
    if (visible[i] === 2) {
      if (i === chest) {
        chest = -1;
        left += 15;
        c.extraCoins += 3;
        c.sfx("coins");
        c.fx.popup(X(i), Y(i), T.treasureS, "#fc6");
      }
      return;
    }
    maybe.delete(i);
    if (!started) {
      if (board === 3 && i !== 14) {
        cursor = 14;
        c.sfx("tick");
        return;
      }
      const map =
        board === 3
          ? daily()
          : terrain(i, count, Math.floor(Math.random() * 4294967296) + level * 377 + board * 91 + attempt);
      clue = map.clue;
      count = map.count;
      started = true;
      const mines = Array.from(clue.keys()).filter((i) => clue[i] < 0);
      smoke = mines[1];
      chest = mines[2];
    }
    if (visible[i] === 1) {
      let marked = 0;
      for (const j of near[i]) if (visible[j] === 2) marked++;
      if (marked === clue[i] && near[i].some((j) => !visible[j])) {
        chords++;
        c.sfx("chain", { vol: 0.52 });
        left += 2;
        if (radio) c.say(T.openS);
      }
      if (marked === clue[i]) for (const j of near[i]) if (!visible[j]) reveal(j);
      return;
    }
    if (clue[i] < 0) {
      if (i === smoke) {
        visible[i] = 2;
        flags++;
        mist = 5;
        c.sfx("blow");
        if (radio) c.say(T.smokeS);
        return;
      }
      lose(i);
      return;
    }
    const charged = !scanning() && !!echo[i] && sonar > 0 && !report;
    const before = visible.slice(),
      opened = scanning() ? (visible[i] = 1) : spread(clue, visible, i);
    safe += opened;
    if (charged && opened && delay <= 0) {
      sonar--;
      chain++;
      c.sfx("field", { vol: 0.54 });
      c.fx.burst(X(i), Y(i), "#62ffff", 22);
      // A charged return opens adjacent zeroes that were already identified
      // as safe, then cascades through their normal numbered frontier.
      for (const j of near[i]) if (echo[j] && !visible[j] && clue[j] === 0) safe += spread(clue, visible, j);
    }
    if (opened >= 20 && radio) c.say(T.floodS);
    for (let j = 0; j < N; j++)
      if (!before[j] && visible[j]) {
        ripple[j] = 0.45 + Math.hypot(X(j) - X(i), Y(j) - Y(i)) * 0.00062;
        maybe.delete(j);
      }
    if (report && markers.some((j) => visible[j] === 1)) {
      report = undefined;
      delay = 2;
    }

    if (delay <= 0 && !charged && c.t - lastDig >= 0.14) {
      lastDig = c.t;
      c.sfx(opened > 1 ? "wave" : "pop", { vol: 0.42, pan: X(i) / 360 - 1 });
    }
    if (safe === N - count) {
      clear = 2;
      if (flags === count) carry = 20;
      if (perfect && mist <= 0) c.extraCoins++;
      if (chords > 2) c.extraCoins += 2;
      for (const k of [0, 5, 30, 35, i]) c.fx.burst(X(k), Y(k), "#8af6ca", 28);
      c.sfx("levelup");
      if (left > 90) c.extraCoins++;
    }
  }
  function action() {
    if (mark && !scanning()) flag(cursor);
    else reveal(cursor);
  }
  function control(d: Dir) {
    if (d === "up" && cursor >= 6) cursor -= 6;
    else if (d === "down" && cursor < 30) cursor += 6;
    else if (d === "left" && cursor % 6) cursor--;
    else if (d === "right" && cursor % 6 < 5) cursor++;
    else if (!scanning() && d === "down" && cursor >= 30) {
      mark = !mark;
      c.sfx("tick");
    }
  }
  navigate(
    c,
    (word) => {
      const i = report?.options.indexOf(word) ?? -1;
      if (i >= 0) {
        cursor = markers[i];
        reveal(cursor);
      }
    },
    () => {
      hold = -1;
      read = reading(c, 0);
    },
  );
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    ping = Math.max(0, ping - dt);
    think -= dt;
    mist -= dt;
    for (let j = 0; j < N; j++) ripple[j] = Math.max(0, ripple[j] - dt);
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        board++;
        if (board === boards) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        setup();
      }
      return;
    }
    if (read > 0) read = reading(c, read - dt);
    if (!scanning() && hold >= 0 && (heldFor += dt) > 0.56) {
      flag(hold);
      hold = -1;
    }
    if (started) {
      if (!scanning()) left -= dt * c.calm;
      delay -= dt;
      broadcast();
      if (left <= 0) lose(cursor);
    }
  }
  function pilot() {
    if (think > 0 || clear || retry) return;
    think = 0.85;
    if (!started) {
      reveal(14);
      return;
    }
    if (scanning() && (!report || read)) return;
    if (report) {
      const i = markers[report.options.indexOf(report.target)];
      if (visible[i] === 2) flag(i);
      else reveal(i);
      return;
    }
    const d = infer(clue, visible);
    if (d < 0) flag(-d - 1);
    else if (d > 0) reveal(d - 1);
  }
  function draw(g: G) {
    g.fillStyle = "#092039";
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, ["deep", "ruins", "cave", "desert", "night"][basin % 5]);
    if (painted) { g.fillStyle = "#06142a66"; g.fillRect(-400, 0, 1520, 1000); g.fillStyle = "#0b1c33d0"; g.fillRect(-400, 158, 1520, 60); }
    const cover = (basin + board) % 2 ? "slab2" : "slab1";
    if (ping > 0) {
      g.save();
      g.globalAlpha = ping / 1.5;
      for (let k = 0; k < 4; k++) ring(g, X(source), Y(source), 16 + (1.5 - ping) * 290 + k * 66, "#55f3fd");
      g.restore();
    }
    label(g, "◆ " + (board + 1) + " / " + boards, 95, 189);
    label(g, "⚑ " + flags + " / " + count, 305, 189);
    label(g, safe + " / " + (N - count), 495, 189);
    label(g, Math.max(0, Math.ceil(left)) + "s", 642, 189, 24, left < 25 ? "#ff9566" : "#8fe3ef");
    surround(g, X(0), X(n - 1), size, Y(0), Y(N - 1), rowHeight, (x, y, k) => {
      if (fill(g, k % 3 ? cover : "stoneblock", x - 52, y - 47, 104, 94)) return;
      slab(g, x - 51, y - 46, 102, 92, "#1b4150", 13);
      slab(g, x - 51, y - 46, 102, 86, currents[(basin + board + (k % 3 ? 0 : 1)) % 5], 13);
    });
    for (let i = 0; i < N; i++) {
      const x = X(i),
        y = Y(i),
        open = visible[i] === 1;
      const pic = fill(g, open ? "slab3" : cover, x - 52, y - 47, 104, 94);
      if (pic && open) oval(g, x, y, 37, 33, "#1a1420c8");
      if (!pic) slab(g, x - 51, y - 46, 102, 92, open ? "#20384c" : "#265668", 13);
      if (!open) {
        if (!pic) slab(g, x - 51, y - 46, 102, 86, currents[(basin + board) % 5], 13);
        if (ping > 0) {
          const wave = Math.abs(Math.hypot(x - X(source), y - Y(source)) - (1.5 - ping) * 390);
          if (wave < 74) {
            g.globalAlpha = (1 - wave / 74) * 0.85;
            slab(g, x - 49, y - 44, 98, 84, "#6cfff9", 12);
            g.globalAlpha = 1;
          }
        }
        if (!pic) line(g, x - 34, y - 39, x + 33, y - 39, "#59a6b7", 4);
        if (!pic) oval(g, x, y, 6, 6, "#9de1de55");
      }
      if ((retry || clear) && clue[i] < 0) {
        oval(g, x, y, 31, 31, clear ? "#51dba4" : "#f7826e");
        if (!art(g, "bomb", x, y, 58)) label(g, "✹", x, y, 44, "#361f38");
      } else if (open && clue[i]) label(g, String(clue[i]), x, y, 55, colors[clue[i]]);
      else if (visible[i] === 2) { if (!art(g, i === chest ? "chest" : "e-finish", x, y, 66)) label(g, i === chest ? "📦" : "⚑", x, y, 32, "#ffe589"); }
      else if (maybe.has(i)) label(g, "?", x, y, 32);
      if (!started && i === 14) {
        ring(g, x, y, 20 + 17 * ((c.t * 1.45) % 1), "#6dfff1");
        line(g, x, y, x + 25 * Math.cos(c.t * 4), y + 25 * Math.sin(c.t * 4), "#a5fff4", 5);
        oval(g, x, y, 9, 9, "#ffdf66");
      }
      if (
        open &&
        clue[i] &&
        near[i].filter((j) => visible[j] === 2).length === clue[i] &&
        near[i].some((j) => !visible[j])
      )
        ring(g, x, y, 36 + 2 * Math.sin(c.t * 5), "#ffda69");
      if (ripple[i] && open) ring(g, x, y, 46 * (1 - Math.min(1, ripple[i] / 0.5)) + 0.5, "#6af9c3");
      if (!visible[i] && (echo[i] || ripple[i]) && clue[i] >= 0 && !scanning() && !clear && !retry) {
        oval(g, x, y, 33, 33, "#133957");
        ring(g, x, y, 32, "#76ffe4");
        label(g, String(clue[i]), x, y, 38, "#abfff0");
      }
      if (mist > 0 && near[smoke].includes(i) && open) slab(g, x - 45, y - 40, 90, 80, "#848ba5f9");
      if (clear && board === 3 && letter.includes(i)) label(g, "L", x, y, 28, "#fc8");
      if (i === cursor || i === fail) ring(g, x, y, 46, i === fail ? "#ff6153" : "#d3ffe5");
      if (report && !visible[i] && !retry && !clear) {
        const w = report.options[markers.indexOf(i)];
        if (w) c.item(g, w, report.mode, x, y, 84, { box: 98, hl: +(c.hintOn && w === report.target) });
      }
    }
    if (!scanning()) {
      slab(g, 390, 808, 82, 86, mark ? "#93712d" : "#236b7a", 18);
      label(g, mark ? "⚑" : "◎", 431, 850, 52);
      label(g, "◉ ×" + sonar, 520, 829, 26, "#8bfff3");
      label(g, "✦ " + chain, 520, 872, 26, "#ffda69");
    }
    if (clear || retry) {
      slab(g, 142, 426, 436, 94, "#122032f2");
      label(g, clear ? "✦ ✓ ✦" : left <= 0 ? "⌛" : "✹", 360, 473, 32);
    }
  }
  onSurge(c, () => {
    left += 15;
    sweep(cursor);
    sonar++;
  });
  return {
    update,
    draw,
    solve: pilot,
    destroy: remove,
    act: action,
    dir: control,
    down(p: Pt) {
      if (clear || retry) return;
      if (p.y >= 808) {
        if (!scanning() && p.x >= 380 && p.x < 480) {
          mark = !mark;
          c.sfx("tick");
        }
        return;
      }
      const x = Math.floor((p.x - 42) / size),
        y = Math.floor((p.y - 224) / rowHeight);
      if (x < 0 || x >= 6 || y < 0 || y >= 6) return;
      cursor = hold = y * 6 + x;
      heldFor = 0;
    },
    up() {
      if (hold >= 0) {
        cursor = hold;
        hold = -1;
        action();
      }
    },
    dbg: () => ({
      read,
      scanning: scanning(),
      deduction: infer(clue, visible),
      clue: Array.from(clue),
      report,
      markers,
      visible: Array.from(visible),
      count,
      board,
      attempt,
      started,
      flags,
      safe,
      mark,
      cursor,
      retry,
      clear,
      left,
    }),
  };
}
