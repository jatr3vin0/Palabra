import { sectorCell, sectorRelief, surveyRoute } from "./surveyRoutes";
import { onInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, slab, oval, line, ring, type G } from "./field";
export const buscaminas: GameDef = {
  id: "buscaminas",
  mechanic: "sonar-flags",
  icon: "🚩",
  theme: "night",
  name: { es: "Campo de pistas", en: "Clue Field" },
  goal: 3,
  howto: {
    es: "Cuenta peligros vecinos. La señal indica una casilla segura.",
    en: "Count neighboring hazards. The radio identifies a safe tile.",
  },
  make: (c) => guided(c, "buscaminas", () => survey(c, true)),
};
const n = 6,
  N = n * n,
  size = 106,
  pitch = 94,
  top = 296,
  X = (i: number) => 95 + (i % n) * size,
  Y = (i: number) => top + pitch / 2 + Math.floor(i / n) * pitch;
const near = Array.from({ length: N }, (_, p) =>
  Array.from({ length: N }, (_, i) => i).filter(
    (i) =>
      i !== p &&
      Math.abs(X(i) - X(p)) <= size &&
      Math.abs(Y(i) - Y(p)) <= pitch,
  ),
);
const colors = [
  "",
  "#61e4ff",
  "#79e7b3",
  "#ff9478",
  "#edb6ff",
  "#ffde72",
  "#ff88a4",
  "#fff",
  "#ddd",
];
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
// A first click and a mine count determine a family of zero starts.
// The second pass uses a known seed and still checks every deduction.
export function terrain(
  first: number,
  count: number,
  seed: number,
  introductory = false,
  contour?: Uint8Array,
) {
  const fallback =
    count === 11
      ? ((
          { 5: 8, 7: 5, 8: 2, 10: 2, 11: 2, 30: 2, 35: 3 } as Record<
            number,
            number
          >
        )[first] ?? 1)
      : count === 10 && first === 25
        ? 2
        : 1;
  const rank = new Float64Array(N);
  const compareRank = (a: number, b: number) => rank[a] - rank[b];
  for (let pass = 0; pass < 2; pass++) {
    if (pass) seed = fallback;

    const order = Array.from({ length: N }, (_, i) => i).filter(
      (i) => i !== first && !near[first].includes(i),
    );
    const clue = new Int8Array(N),
      test = new Uint8Array(N);
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let attempt = 0; attempt < 160; attempt++) {
      clue.fill(0);
      test.fill(0);
      if (contour && !pass) {
        for (const cell of order) rank[cell] = random() - contour[cell] * 0.17;
        order.sort(compareRank);
        for (let i = 0; i < count; i++) clue[order[i]] = -1;
      } else {
        for (let i = 0; i < count; i++) {
          const j = i + Math.floor(random() * (order.length - i));
          const t = order[i];
          order[i] = order[j];
          order[j] = t;
          clue[order[i]] = -1;
        }
      }
      for (let p = 0; p < N; p++)
        if (clue[p] >= 0)
          for (const i of near[p]) if (clue[i] === -1) clue[p]++;
      let total = spread(clue, test, first);
      if (total > N - count - 6) continue;
      // Prefer shorter deduction paths in the first three tutorial fields.
      // Keep the same mine counts, minimum hidden area and certified fallback.
      const budget = introductory && attempt < 100 ? 11 : N;
      for (let j = 0; j < budget && total < N - count; j++) {
        const d = infer(clue, test);
        if (!d) break;
        if (d < 0) test[-d - 1] = 2;
        else total += spread(clue, test, d - 1);
      }
      if (total === N - count) return { clue, count };
    }
  }
  throw Error("No certified board for this start");
}
// Five three-bit rows, offset, safe opening and the extra clues visible at launch.
const glyphs: Record<string, [string, number, number, number, number[]]> = {
  A: ["25755", 0, 0, 4, [0, 7, 19]],
  B: ["65656", 0, 0, 4, [7]],
  C: ["34443", 0, 0, 4, []],
  D: ["65556", 0, 0, 4, [7, 13, 19]],
  E: ["74647", 0, 0, 4, [7]],
  F: ["74644", 1, 0, 5, []],
  G: ["34553", 1, 1, 5, [2, 24]],
  H: ["55755", 0, 0, 4, [1, 7, 19]],
  I: ["72227", 0, 0, 4, [6, 12]],
  J: ["11152", 2, 1, 0, []],
  K: ["55655", 0, 0, 4, [1, 7]],
  L: ["44447", 1, 0, 3, []],
  M: ["57755", 0, 0, 4, [1, 19]],
  N: ["57555", 0, 0, 4, [1, 13, 19]],
  O: ["25552", 3, 1, 0, [4, 22, 28]],
  P: ["65644", 1, 0, 5, []],
  Q: ["25573", 3, 1, 0, [4, 22]],
  R: ["65655", 0, 0, 4, [2, 7]],
  S: ["34216", 0, 0, 4, [0, 7]],
  T: ["72222", 0, 0, 4, []],
  U: ["55552", 0, 1, 4, [0, 13, 19, 25]],
  V: ["55522", 0, 1, 4, [0, 13]],
  W: ["55775", 0, 0, 4, [1, 7, 30]],
  X: ["55255", 0, 0, 4, [1, 7, 12]],
  Y: ["55222", 0, 0, 4, [1]],
  Z: ["71247", 0, 0, 4, [6, 7, 12]],
};
function mineClues(path: number[]) {
  const clue = new Int8Array(N);
  for (const i of path) clue[i] = -1;
  for (let i = 0; i < N; i++)
    if (clue[i] >= 0) for (const j of near[i]) if (clue[j] < 0) clue[i]++;
  return clue;
}
function dailyGuide(clue: Int8Array, first: number, safe: number) {
  const visible = new Uint8Array(N);
  let open = spread(clue, visible, first);
  const guide: number[] = [];
  while (open < safe) {
    const d = infer(clue, visible);
    if (d < 0) visible[-d - 1] = 2;
    else if (d > 0) open += spread(clue, visible, d - 1);
    else {
      // Reveal one safe number only when visible clues cannot settle a move.
      // Favor a clue that borders the most still-unknown squares.
      let best = -1;
      let neighbors = -1;
      for (let i = 0; i < N; i++) {
        if (visible[i] || clue[i] < 0) continue;
        const unknown = near[i].reduce(
          (sum, j) => sum + Number(!visible[j]),
          0,
        );
        if (unknown > neighbors) {
          neighbors = unknown;
          best = i;
        }
      }
      guide.push(best);
      open += spread(clue, visible, best);
    }
  }
  return guide;
}
function daily(letter: string, letters = 0) {
  const [bits, x, y, first, originalGuide] = glyphs[letter];
  const glyph: number[] = [];
  for (let r = 0; r < 5; r++)
    for (let col = 0; col < 3; col++)
      if (Number(bits[r]) & (4 >> col)) glyph.push((y + r) * n + x + col);
  if (letters <= glyph.length)
    return {
      clue: mineClues(glyph),
      count: glyph.length,
      first,
      guide: originalGuide,
      path: glyph,
    };

  // Keep the recognizable initial, protect the zero start, and add just
  // enough mines for the whole word. Try compact runs before adding clues.
  const available = Array.from({ length: N }, (_, i) => i).filter(
    (i) => i !== first && !near[first].includes(i) && !glyph.includes(i),
  );
  const extra = letters - glyph.length;
  let result: ReturnType<typeof extended> | undefined;
  function extended(offset: number) {
    const path = glyph
      .concat(
        Array.from(
          { length: extra },
          (_, i) => available[(offset + i) % available.length],
        ),
      )
      .sort((a, b) => a - b);
    const clue = mineClues(path);
    return {
      clue,
      count: path.length,
      first,
      guide: dailyGuide(clue, first, N - path.length),
      path,
    };
  }
  for (let offset = 0; offset < available.length; offset++) {
    const candidate = extended(offset);
    if (!result || candidate.guide.length < result.guide.length)
      result = candidate;
    if (!candidate.guide.length) break;
  }
  return result!;
}
function spelling(word: string) {
  return word.normalize("NFC").toUpperCase().match(/\p{L}/gu) ?? [];
}
function initial(es: string) {
  return es.normalize("NFD").toUpperCase().match(/[A-Z]/)?.[0] ?? "L";
}
const counts = [
  "",
  "",
  "",
  "",
  "",
  T.pairCount5,
  T.pairCount6,
  T.pairCount7,
  T.pairCount8,
  T.pairCount9,
  T.pairCount10,
  T.pairCount11,
  T.pairCount12,
  T.pairCount13,
  T.pairCount14,
  T.pairCount15,
  T.pairCount16,
  T.pairCount17,
  T.pairCount18,
  T.pairCount19,
  T.floodS,
  T.survey21,
  T.survey22,
  T.survey23,
  T.survey24,
  T.survey25,
];
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  col = "#e0f6ff",
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function survey(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const visible = new Uint8Array(N);
  const route = surveyRoute(level);
  const contour = new Uint8Array(N);
  let relay = -1,
    armed = false,
    favorPaid = false,
    favorFlash = 0,
    ward = false,
    freeze = 0;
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
    pressedAt = 0,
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
  let theme: Round | undefined,
    pattern = daily("L"),
    runes: string[] = [],
    revealStep = 0.12,
    first = 14,
    report: Round | undefined,
    markers: number[] = [],
    delay = 0,
    wrong = -1,
    scar = -1,
    dug = -1;
  const destroy = onInterrupt(() => {
    hold = -1;
    pressedAt = 0;
  });
  const quota = () => (radio ? Math.ceil(((board + 1) * c.goal) / boards) : 0);
  const due = () => Math.max(0, quota() - c.progress);
  const target = () =>
    report ? markers[report.options.indexOf(report.target)] : -1;
  function broadcast() {
    if (!started || !due() || report || delay > 0 || clear || retry) return;
    let candidate = -1,
      priority = -Infinity;
    const hazards: number[] = [];
    for (let i = 0; i < N; i++)
      if (visible[i] !== 1) {
        if (clue[i] === -1) {
          if (i !== smoke && i !== chest && i !== dug) hazards.push(i);
        } else {
          const value =
            near[i].reduce((n, j) => n + Number(!visible[j]), 0) +
            Number(clue[i] > 0) * 10 -
            Number(visible[i] === 2) * 30;
          if (value > priority) {
            candidate = i;
            priority = value;
          }
        }
      }
    if (candidate < 0 || !hazards.length) return;
    hazards.sort((a, b) => visible[b] - visible[a]);
    report = c.round(Math.min(3, hazards.length + 1));
    markers = report.options.map((w) =>
      w === report!.target ? candidate : hazards.pop()!,
    );
    wrong = -1;
  }
  function claimFavor(origin: number) {
    if (!armed || favorPaid) return;
    armed = false;
    favorPaid = true;
    favorFlash = 2.6;
    const perk = route.favor;
    left += perk.time ?? 0;
    c.extraCoins += perk.coins ?? 0;
    ward = !!perk.ward;
    freeze = perk.freeze ?? 0;
    if (perk.clearMist) mist = 0;
    if (perk.scan) {
      const row = Math.floor(origin / n),
        col = origin % n;
      for (let i = 0; i < N; i++) {
        if (visible[i] || clue[i] < 0) continue;
        const alongRow = Math.floor(i / n) === row,
          alongCol = i % n === col;
        if (
          (perk.scan === "row" && alongRow) ||
          (perk.scan === "column" && alongCol) ||
          (perk.scan === "cross" && (alongRow || alongCol)) ||
          (perk.scan === "frontier" && contour[i] <= 1)
        ) {
          ripple[i] = 6;
          c.fx.burst(X(i), Y(i), route.crest, 5);
        }
      }
    }
    c.fx.burst(X(origin), Y(origin), route.crest, 64);
    c.fx.popup(X(origin), Y(origin), route.favor.label, route.crest);
    c.sfx("win");
  }
  function findRelay(origin: number) {
    if (!radio || !due() || relay >= 0 || board === 3) return;
    relay = origin;
    let rank = -1;
    for (let i = 0; i < N; i++) {
      if (visible[i] !== 1 || i === origin) continue;
      const score = (clue[i] > 0 ? 10 : 0) + contour[i];
      if (score <= rank) continue;
      relay = i;
      rank = score;
    }
  }
  function surveyTile(i: number) {
    if (!report || !markers.includes(i)) return false;
    const w = report.target,
      ok = i === target();
    c.answer(ok, X(i), Y(i), w);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    if (!ok) {
      wrong = i;
      perfect = false;
      visible[i] = 2;
      flags++;
      c.fx.burst(X(i), Y(i), "#ff534a", 30);
      return false;
    }
    left += 18;
    c.fx.popup(X(i), Y(i), "+18 s", "#8dffbd");
    c.fx.burst(X(i), Y(i), "#74ffd1", 32);
    report = undefined;
    markers = [];
    wrong = -1;
    delay = 1.65;
    return true;
  }
  function setup() {
    attempt++;
    report = undefined;
    markers = [];
    delay = 0;
    wrong = scar = dug = -1;
    first =
      board === 1
        ? (5 - (route.origin % 6)) * 6 + Math.floor(route.origin / 6)
        : sectorCell(route.origin, board);
    relay = -1;
    armed = favorPaid = ward = false;
    favorFlash = freeze = 0;
    for (let i = 0; i < N; i++)
      contour[i] = Number(route.contour[sectorCell(i, board)]);
    theme = undefined;
    if (board === 3) {
      if (radio) {
        const pool = c
          .pool()
          .filter(
            (w) =>
              w.es.length <= 22 &&
              w.en.length <= 26 &&
              /^[a-záéíóúüñ]/i.test(w.es),
          );
        theme = c.round(1, {
          speak: false,
          from: pool.length ? [pool[day % pool.length]] : undefined,
        });
      }
      runes = theme ? spelling(theme.target.es) : [];
      revealStep = Math.min(0.12, 1.8 / Math.max(1, runes.length));
      pattern = daily(
        theme ? initial(theme.target.es) : Object.keys(glyphs)[day % 26],
        runes.length,
      );
      first = pattern.first;
    }
    visible.fill(0);
    clue.fill(0);
    flags = safe = 0;
    mark = started = false;
    cursor = first;
    hold = fail = -1;
    count = 5 + board + Math.floor(level / 3);
    if (board === 3) count = pattern.count;
    left = 54 - level * 2 + board * 3 + carry;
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
    hold = -1;
    if (left > 0 && radio) c.say(T.pairBomb);
    c.fx.burst(X(i), Y(i), "#ff534a", 42);
    c.hurt(X(i), Y(i));
  }
  function flag(i: number) {
    if (
      !started ||
      clear ||
      retry ||
      c.over ||
      visible[i] === 1 ||
      i === dug ||
      i === wrong
    )
      return;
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
    if (radio && visible[i] === 2 && i === chest) c.say(T.treasureS);
    c.sfx("tick");
  }
  // Reserve a covered tile for each outstanding radio call. Flood and chord
  // openings never grade the word or remove its beacon on the player's behalf.
  function uncover(i: number): number {
    if (
      visible[i] ||
      clue[i] < 0 ||
      i === target() ||
      N - count - safe <= due()
    )
      return 0;
    maybe.delete(i);
    visible[i] = 1;
    safe++;
    let total = 1;
    if (!clue[i]) for (const j of near[i]) total += uncover(j);
    return total;
  }
  function satisfied(i: number) {
    let marked = 0,
      closed = 0;
    for (const j of near[i]) {
      if (visible[j] === 2) marked++;
      else if (!visible[j] && j !== target()) closed++;
    }
    return closed > 0 && marked === clue[i];
  }
  function reveal(i: number, chord = false) {
    if (clear || retry || c.over) return;
    if (visible[i] === 2) {
      if (markers.includes(i) && report) {
        flag(i);
        return;
      }
      if (i === chest) {
        dug = i;
        chest = -1;
        c.fx.burst(X(i), Y(i), "#ffd252", 35);
        if (radio) c.say(T.treasureS);
        left += 15;
        c.extraCoins += 3;
        c.sfx("good");
        c.fx.popup(X(i), Y(i), T.treasureS, "#fc6");
      }
      return;
    }
    maybe.delete(i);
    const opening = !started;
    if (opening) {
      mark = false;
      if (board === 3 && i !== first) {
        cursor = first;
        c.sfx("tick");
        return;
      }
      const map =
        board === 3
          ? pattern
          : terrain(
              i,
              count,
              Math.floor(Math.random() * 4294967296) +
                level * 377 +
                board * 91 +
                attempt,
              level === 1,
              contour,
            );
      clue = map.clue;
      count = map.count;
      started = true;
      const mines = Array.from(clue.keys()).filter((i) => clue[i] < 0);
      smoke = mines[(day + level + board) % mines.length];
      chest = mines[(day + level + board + 2) % mines.length];
      if (board === 3) for (const j of pattern.guide) uncover(j);
    }
    if (visible[i] === 1) {
      if (i === relay && !armed && !favorPaid && due() && !chord) {
        armed = true;
        c.fx.burst(X(i), Y(i), route.crest, 25);
        c.sfx("flip");
      }
      if (satisfied(i)) {
        const old = safe;
        for (const j of near[i])
          if (!visible[j] && !markers.includes(j)) reveal(j, true);
        if (safe > old && !retry) {
          chords++;
          left += 2;
          if (radio && !clear) c.say(T.openS);
        }
      }
      return;
    }
    if (chord && markers.includes(i)) return;
    const wasMarker = markers.includes(i),
      scan = surveyTile(i);
    if (wasMarker && !scan) return;
    if (clue[i] < 0) {
      if (i === smoke) {
        visible[i] = 2;
        flags++;
        mist = 5;
        perfect = false;
        if (radio) c.say(T.smokeS);
        c.fx.burst(X(i), Y(i), "#a6afcc", 22);
        return;
      }
      if (i === chest) {
        scar = i;
        left = Math.max(1, left - 5);
        c.fx.popup(X(i), Y(i), "−5 s", "#ffa35d");
        if (radio) c.say(T.treasureS);
        return;
      }
      if (ward) {
        ward = false;
        visible[i] = 2;
        flags++;
        perfect = false;
        c.fx.burst(X(i), Y(i), route.crest, 38);
        c.sfx("pop");
        return;
      }
      lose(i);
      return;
    }
    const before = visible.slice(),
      opened = uncover(i);
    if (scan)
      for (const j of near[i])
        if (!visible[j] && clue[j] >= 0) {
          if (!uncover(j)) ripple[j] = 3.5;
          else c.fx.burst(X(j), Y(j), "#74ffd1", 5);
        }
    if (opening) findRelay(i);
    if (scan) claimFavor(i);
    if (opened >= 5) {
      c.fx.popup(X(i), Y(i), "× " + opened, "#a9ffda");
      if (radio && !scan && !chord && counts[opened]) {
        c.say(counts[opened]);
        delay = Math.max(delay, 1.3);
      }
    }
    for (let j = 0; j < N; j++)
      if (!before[j] && visible[j]) {
        ripple[j] = 0.45 + Math.hypot(X(j) - X(i), Y(j) - Y(i)) * 0.00062;
        maybe.delete(j);
      }
    c.sfx("flip");
    if (safe === N - count) {
      clear = board === 3 ? 3.6 : 2;
      hold = -1;
      if (board === 3 && theme) c.say(theme.target.es);
      if (flags === count) carry = 20;
      if (perfect && mist <= 0) c.extraCoins++;
      if (chords > 2) c.extraCoins += 2;
      c.fx.burst(X(i), Y(i), "#8af6ca", 14);
      c.sfx("good");
      if (left > 40) c.extraCoins++;
    }
  }
  function action() {
    if (mark && started) flag(cursor);
    else reveal(cursor);
  }
  function control(d: Dir) {
    if (d === "up" && cursor >= 6) cursor -= 6;
    else if (d === "down" && cursor < 30) cursor += 6;
    else if (d === "left" && cursor % 6) cursor--;
    else if (d === "right" && cursor % 6 < 5) cursor++;
    else if (d === "down" && cursor >= 30) {
      mark = !mark;
      c.sfx("tick");
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    think -= dt;
    mist -= dt;
    favorFlash -= dt;
    for (let j = 0; j < N; j++) ripple[j] = Math.max(0, ripple[j] - dt);
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        board++;
        if (board === boards) c.finish(true);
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
    // Session time is unscaled. Slow motion must never turn a hold into a dig.
    if (hold >= 0 && c.t - pressedAt >= 0.5) {
      flag(hold);
      hold = -1;
    }
    if (started) {
      if (freeze > 0) freeze -= dt;
      else left -= dt;
      delay -= dt;
      broadcast();
      if (left <= 0) lose(cursor);
    }
  }
  function pilot() {
    if (think > 0 || clear || retry || mist > 0) return;
    think = 0.85;
    if (!started) {
      reveal(first);
      return;
    }
    if (report) {
      const i = markers[report.options.indexOf(report.target)];
      if (visible[i] === 2) flag(i);
      else reveal(i);
      return;
    }
    if (due()) return;
    const d = infer(clue, visible);
    if (d < 0) flag(-d - 1);
    else if (d > 0) reveal(d - 1);
  }
  function draw(g: G) {
    g.fillStyle = route.wall;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    label(g, "◆ " + (board + 1) + " / " + boards, 95, 189);
    label(g, "⚑ " + flags + " / " + count, 305, 189);
    label(g, safe + " / " + (N - count), 495, 189);
    label(
      g,
      Math.max(0, Math.ceil(left)) + "s",
      642,
      189,
      24,
      left < 25 ? "#ff9566" : "#8fe3ef",
    );
    for (let i = 0; i < N; i++) {
      const x = X(i),
        y = Y(i),
        open = visible[i] === 1;
      slab(g, x - 51, y - 45, 102, 90, route.open, 13);
      if (!open) {
        slab(g, x - 51, y - 45, 102, 84, route.cover, 13);
        line(g, x - 34, y - 39, x + 33, y - 39, route.edge, 4);
        sectorRelief(g, route, x, y, contour[i]);
      }

      if (clear && board === 3 && clue[i] < 0) {
        const k = pattern.path.indexOf(i);
        const pulse = 1 + Math.sin((3.6 - clear) * 7 - k * 0.6) * 0.06;
        glass(
          g,
          x - 45 * pulse,
          y - 45 * pulse,
          90 * pulse,
          90 * pulse,
          "#ffbc4c",
          13,
        );
        if (runes[k] && 3.6 - clear >= k * revealStep)
          label(g, runes[k], x, y, 48, "#402443");
      } else if ((retry || clear) && clue[i] < 0) {
        oval(g, x, y, 32, 32, clear ? "#51dba4" : "#f7826e");
        oval(g, x - 10, y - 12, 8, 7, "#fff6d2");
        label(
          g,
          i === smoke ? "humo" : i === chest || i === dug ? "tesoro" : "bomba",
          x,
          y + 8,
          20,
          "#361f38",
        );
      } else if (open && clue[i])
        label(g, String(clue[i]), x, y, 55, colors[clue[i]]);
      else if (visible[i] === 2 || i === scar) {
        if (i === chest || i === dug) {
          glass(
            g,
            x - 31,
            y - 34,
            62,
            39,
            i === dug ? "#287670" : "#b06d29",
            9,
          );
          line(g, x - 30, y - 16, x + 30, y - 16, "#5b3230", 4);
          slab(g, x - 5, y - 20, 10, 13, "#fff1a4", 3);
          label(
            g,
            i === dug ? "✓ +3" : visible[i] === 2 ? "cava" : "⚑ → cava",
            x,
            y + 27,
            19,
            "#ffe888",
          );
        } else {
          line(g, x - 12, y + 8, x - 12, y - 34, "#fff2d5", 4);
          slab(
            g,
            x - 11,
            y - 34,
            31,
            22,
            i === smoke ? "#c9c7ed" : "#ffba57",
            4,
          );
          label(
            g,
            i === smoke ? "humo" : i === wrong ? "bomba" : "seguro",
            x,
            y + 25,
            21,
            "#fff5c4",
          );
        }
      } else if (maybe.has(i)) label(g, "? quizás", x, y, 18);
      if (!started && board === 3 && i === first) {
        ring(g, x, y, 45, "#ffea8d");
        label(g, "DIARIO", x, y, 19);
      }
      if (open && clue[i] && satisfied(i)) {
        ring(g, x, y, 45, "#9dfcdc");
        label(g, T.openS, x, y + 34, 15);
      }
      if (ripple[i] && open)
        ring(g, x, y, 46 * (1 - Math.min(1, ripple[i] / 0.5)) + 0.5, "#6af9c3");
      if (!open && ripple[i] && clue[i] >= 0) {
        ring(g, x, y, 28, "#76ffe4", Math.min(1, ripple[i] / 3.5));
        label(g, String(clue[i]), x, y, 25);
      }
      if (mist > 0 && near[smoke].includes(i) && open) {
        slab(g, x - 46, y - 46, 92, 92, "#697992fa", 16);
        for (let k = 0; k < 3; k++)
          oval(
            g,
            x + 20 * Math.sin(mist * 3 + k * 2),
            y - 4 + 12 * Math.cos(k + mist * 2),
            22,
            20,
            "#b6c7d984",
          );
        label(g, "humo " + Math.ceil(mist), x, y + 25, 19);
      }
      if (report && !retry && !clear && i !== wrong) {
        const w = report.options[markers.indexOf(i)];
        if (w) {
          ring(g, x, y, 47, "#ffe488");
          c.item(g, w, report.mode, x, y, visible[i] === 2 ? 57 : 78, {
            hl: +((c.hintOn || wrong >= 0) && w === report.target),
          });
          if (visible[i] === 2) label(g, "⚑", x + 30, y - 28, 25, "#ffdb60");
        }
      }
      if (i === relay && !favorPaid && !clear && !retry && due()) {
        const color = armed ? route.crest : "#ffdc74";
        ring(
          g,
          x - 32,
          y - 25,
          11 + (armed ? 0 : 2 * Math.sin(left * 6)),
          color,
        );
        oval(g, x - 32, y - 25, 4, 4, color);
      }
      if (i === cursor || i === fail)
        ring(g, x, y, 44, i === fail ? "#ff6153" : "#d3ffe5");
    }
    for (let i = 0; i < 2; i++) {
      const on = !!i === mark;
      glass(g, 42 + 322 * i, 877, 314, 109, on ? "#ffdb80" : "#264c63");
      label(
        g,
        i ? "⚑ FLAG" : "◉ REVEAL",
        199 + 322 * i,
        948,
        29,
        on ? "#162d45" : "#c4ebff",
      );
    }
    label(
      g,
      favorFlash > 0 ? route.favor.label : route.name,
      199,
      908,
      22,
      mark ? route.crest : "#243747",
    );
    const relayStatus = ward
      ? "◈ Escudo"
      : freeze > 0
        ? "❄ " + Math.ceil(freeze)
        : relay >= 0 && !favorPaid && due()
          ? armed
            ? "Señal lista"
            : "Toca el sello"
          : "";
    if (relayStatus)
      label(g, relayStatus, 521, 908, 20, mark ? "#243747" : route.crest);
    if (clear || retry) {
      if (clear && board === 3 && theme) {
        slab(g, 42, 871, 636, 122, "#142538", 19);
        g.save();
        g.translate(360, 911);
        g.scale(Math.min(1, 18 / theme.target.es.length), 1);
        label(g, theme.target.es.toUpperCase(), 0, 0, 42, "#ffe185");
        g.restore();
        label(g, theme.target.en, 360, 960, 24);
      } else {
        slab(g, 142, 426, 436, 94, "#122032f2");
        label(
          g,
          clear
            ? carry
              ? "✓ +20 s"
              : "ALL CLEAR"
            : left <= 0
              ? "TIME UP"
              : "BOMBA",
          360,
          473,
          32,
        );
      }
    }
  }
  onSurge(c, () => {
    left += 15;
    for (const i of near[cursor])
      if (!visible[i] && clue[i] >= 0) ripple[i] = 3.5;
  });
  return {
    update,
    draw,
    solve: pilot,
    destroy,
    hint() {
      c.hintOn = c.assisted = true;
      if (report) c.say(report.target.es);
      else if (!started) cursor = first;
      else {
        const d = infer(clue, visible);
        if (d) cursor = Math.abs(d) - 1;
      }
    },

    act: action,
    dir: control,
    down(p: Pt) {
      if (clear || retry) return;
      if (p.y >= 870) {
        hold = -1;
        mark = p.x >= 360;
        return;
      }
      const x = Math.floor((p.x - 42) / size),
        y = Math.floor((p.y - top) / pitch);
      if (x < 0 || x >= 6 || y < 0 || y >= 6) return;
      cursor = hold = y * 6 + x;
      pressedAt = c.t;
    },
    up() {
      if (hold >= 0) {
        cursor = hold;
        hold = -1;
        action();
      }
    },
    dbg: () => ({
      theme: theme?.target.es,
      mineSpelling: pattern.path.map((cell, i) => ({
        cell,
        letter: runes[i] ?? "",
      })),
      first,
      sector: route.name,
      contour: Array.from(contour),
      relay,
      armed,
      favorPaid,
      ward,
      freeze,
      echoes: Array.from(ripple).filter((value) => value > 3.5).length,
      mist,
      smoke,
      chest,
      dug,
      scar,
      wrong,
      carry,
      chords,
      maybe: [...maybe],
      hold,
      delay,
      due: due(),
      target: target(),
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
