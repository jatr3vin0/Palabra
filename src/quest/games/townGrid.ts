import { line } from "./field";
import { secondsUntil } from "./coach";
import { timedCue } from "./radio";
import type { GameCtx, Scene, Session, Pt } from "../engine";
import type { Word } from "../words";
import { T } from "../spoken";
import { person, rr, type Look } from "../draw";
import { stageIndex, tier, onSurge } from "./review";
import { horizon } from "./horizons";
import { circuitPlan } from "./circuitPlan";
import { onInterrupt } from "./interrupt";

const power = ["#ff705b", "#62ed98", "#65bfff", "#ffd253"];
const warnings = [T.gridWarn0, T.gridWarn1, T.gridWarn2, T.gridWarn3];
const colors = [T.gridRed, T.gridGreen, T.gridBlue, T.gridGold];
function family(w: Word) {
  const key = w.cat.toLowerCase();
  return /comida|bebida|fruta|aliment|cocina/.test(key)
    ? 0
    : /animal|mascota|aves/.test(key)
      ? 1
      : /casa|hogar|mueble/.test(key)
        ? 2
        : 3;
}
const last = (a: number[]) => a[a.length - 1];
const titles = [
  "Puerto",
  "Molino",
  "Canal",
  "Taller",
  "Colina",
  "Mercado",
  "Muralla",
  "Valle",
  "Faro",
  "Ciudad",
];
export function townGrid(c: GameCtx, look: Look): Scene {
  const chapter = stageIndex(c),
    rank = tier(c),
    baseSize = [5, 6, 5, 6, 7, 6, 7, 8, 7, 9][chapter];
  let n = baseSize,
    N = n * n,
    u = 640 / n;
  const X = (j: number) => 40 + ((j % n) + 0.5) * u,
    Y = (j: number) => 260 + (Math.floor(j / n) + 0.5) * u;
  const cell = ({ x, y }: Pt) =>
    x < 40 || x >= 680 || y < 260 || y >= 900
      ? -1
      : Math.floor((x - 40) / u) + n * Math.floor((y - 260) / u);
  const adjacent = (j: number, k: number) =>
    j >= 0 &&
    j < N &&
    Math.abs((j % n) - (k % n)) +
      Math.abs(Math.floor(j / n) - Math.floor(k / n)) ===
      1;
  const direction = (d: number) =>
    d === 1
      ? T.gridRight
      : d === -1
        ? T.gridLeft
        : d === n
          ? T.gridDown
          : T.gridUp;
  const capacity = 81;
  const ends = new Int16Array(capacity),
    owner = new Int16Array(capacity),
    paid = new Uint8Array(8),
    scars = new Int16Array(capacity),
    zone = new Int16Array(capacity),
    fixedDeck = new Uint8Array(capacity),
    raisedCable = new Uint8Array(capacity),
    order = new Int16Array(capacity);
  let edge: number[] = [];
  function depth(j: number) {
    const x = j % n;
    const y = Math.floor(j / n);
    return Math.min(x, y, n - x - 1, n - y - 1);
  }
  function resize(size: number) {
    n = size;
    N = n * n;
    u = 640 / n;
    edge = Array.from({ length: N }, (_, j) => j).sort(
      (a, b) =>
        depth(a) - depth(b) ||
        ((a * 13 + chapter) % N) - ((b * 13 + chapter) % N),
    );
    edge.forEach((j, i) => {
      order[j] = i;
    });
  }
  const gates = new Map<number, number>();
  let words: Word[] = [],
    route: number[][] = [],
    paths: number[][] = [],
    offsets = new Int16Array(0),
    groups: number[] = [];
  let board = 0,
    lines = 4,
    split = false,
    live = -1,
    night = 0,
    freeze = 0,
    reveal = 0,
    bonus = 0,
    wait = 0,
    cut = false,
    count = 0,
    needed = 0,
    repair = false;
  let rail = 3,
    decoy = -1,
    lightning = 0,
    strikes = 0,
    charged = -1,
    backup = false,
    stormWins = 0,
    shielded = false;
  let bridge = -1,
    upper = -1,
    upperCount = 0,
    bridgeLatched = false,
    axis = 0,
    spare = 0,
    span = -1,
    top = -1,
    spanAxis = 0,
    river = -1;
  // The fixed bridge is one structure, even when its deck spans four cells.
  let collapse = 0,
    debris = -1;
  let lamp = 0,
    armed = false,
    spent = false,
    broken = false,
    sheltered = -1;
  let chain = 0,
    flash = 0,
    heat = 0,
    previous = -1,
    flood = 0,
    safe = 0,
    notice = "",
    noticeTime = 0,
    parade = -1;
  let crew = -1,
    remoteJob = false,
    vanFrom = -1,
    vanTo = -1,
    travel = 0;
  let banner = "",
    guide = "",
    opened = -1;
  const installed = new Uint8Array(8);
  // A feed can be swapped even if both words belong to the same category.
  const feeds = new Uint8Array(8);
  let repairs = 0,
    accurate = false;
  function relay(i: number) {
    return installed[i] ? feeds[i] : i;
  }
  const connected = (i: number) =>
    !installed[i] && last(paths[i]) === last(route[i]);
  const locked = (j: number) =>
    owner[j] === -1 &&
    ends[j] < 0 &&
    !fixedDeck[j] &&
    j !== span &&
    freeze <= 0 &&
    safe <= 0 &&
    order[j] < night * N * 0.8 &&
    zone[j] !== opened;
  const upperCell = (i: number, j: number) =>
    (!!fixedDeck[j] && i === 0) || (j === span && i === top);
  const touchesDeck = (i: number, j: number) =>
    !!(fixedDeck[j] || (offsets[i] && fixedDeck[j + offsets[i]]));
  function message(s: string, time = 2) {
    notice = s;
    noticeTime = time;
  }
  function gatesForTown() {
    gates.clear();
    for (let i = 0; i < lines; i++) {
      const a = route[i];
      for (const j of a) {
        zone[j] = i;
        if (offsets[i]) zone[j + offsets[i]] = i;
      }
      if (
        board >= 3 &&
        a.length > 3 &&
        !touchesDeck(i, a[2]) &&
        !touchesDeck(i, a[1])
      )
        gates.set(a[2], a[1]);
    }
  }
  let duel = false,
    racer = -1,
    rivalStep = 0,
    pace = 0,
    won = 0,
    lost = 0,
    jam = -1,
    claimed = false;
  // The rival races from the same word along a legal route. Its occupied
  // cells block other cables, but never answer a lesson for the player.
  const stolen = new Uint8Array(capacity);
  // The rival keeps the street. A flyover travels above two neighboring
  // cells so a full-cover plan remains solvable even on a packed final grid.
  const rivalOwns = new Uint8Array(8);
  const deck = new Int16Array(8);
  const climb = new Uint8Array(8);
  function rising(i: number) {
    return i >= 0 && rivalOwns[i] && paths[i].length === 1;
  }
  function nextDeck(i: number) {
    return climb[i] === 2 ? route[i][1] : route[i][climb[i]] + deck[i];
  }
  function tip(i: number) {
    return rising(i) && climb[i]
      ? route[i][climb[i] - 1] + deck[i]
      : last(paths[i]);
  }
  function challenge() {
    racer = jam = -1;
    stolen.fill(0);
    rivalStep = 0;
    claimed = false;
    if (!duel) return;
    for (let i = 0; i < lines; i++)
      if (!paid[i]) {
        racer = i;
        break;
      }
    if (racer < 0) return;
    pace = 2.5;
    c.say(words[racer].es);
  }
  function race(dt: number) {
    if (racer < 0 || claimed || (pace -= dt) > 0) return;
    const a = route[racer],
      j = a[rivalStep];
    pace = 1.25 - rank * 0.17;
    if (owner[j] >= 0 && owner[j] !== racer && !fixedDeck[j]) {
      if (jam !== j) {
        jam = j;
        c.fx.burst(X(j), Y(j), "#59fff5", 18);
        c.sfx("tick");
        message("Rival blocked · " + words[owner[j]].es);
      }
      return;
    }
    jam = -1;
    stolen[j] = 1;
    if (++rivalStep === a.length) {
      lost++;
      claimed = true;
      rivalOwns[racer] = 1;
      const step = Math.abs(a[0] - a[1]) === 1 ? n : 1;
      deck[racer] = adjacent(a[0] + step, a[0]) ? step : -step;
      night += 0.11;
      c.fx.burst(X(j), Y(j), "#ff6542", 35);
      c.sfx("bad");
      message("Rival +1 · Start at " + words[racer].es);
      if (live === racer) live = -1;
      clear(racer);
    }
  }
  // The engine passes positions only. Observe the ID on the same canvas
  // before dispatch, keeping its coordinate conversion and guardian input.
  const canvas = (c as Session).engine?.canvas;
  const held = new Map<number, number>();
  let pointer = -1,
    twin = 0,
    paired = false;
  const cueVersion = new Uint32Array(8);
  let cancelled = false;
  function identify(e: PointerEvent) {
    pointer = e.pointerId;
    cancelled = e.type === "pointercancel";
  }
  function releaseContact(id: number) {
    if (!held.delete(id)) return;
    paired = false;
    if (held.size) {
      const other = held.values().next().value!;
      live = connected(other) ? -1 : other;
    }
  }
  function loseCapture(e: PointerEvent) {
    releaseContact(e.pointerId);
  }
  function dropContacts() {
    held.clear();
    paired = false;
    remoteJob = false;
  }
  const events = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
  ] as const;
  for (const event of events) canvas?.addEventListener(event, identify, true);
  canvas?.addEventListener("lostpointercapture", loseCapture, true);
  const offInput = canvas ? onInterrupt(dropContacts) : undefined;
  if (canvas) window.addEventListener("resize", dropContacts);
  let transfers = 0,
    train = -1,
    previousStop = -1,
    slide = 0;
  function start() {
    crew = -1;
    travel = 0;
    rivalOwns.fill(0);
    climb.fill(0);
    transfers = slide = 0;
    train = previousStop = -1;
    reveal = 0;
    dropContacts();
    board++;
    const finale = chapter === 9 && c.goal - c.progress === 8;
    lines = finale ? 8 : 4;
    const rd = c.round(finale ? 8 : board >= 3 ? 5 : 4, { speak: false });
    words = rd.options.slice();
    split = words.length < lines;
    // A restricted focus pack can have fewer than eight distinct meanings.
    // Number the two districts so repeated translations are never ambiguous.
    if (split) {
      if (lines === 8) words.length = Math.min(4, words.length);
      const second = c.round(4, { speak: false }).options;
      while (words.length < lines)
        words.push(second[words.length % second.length]);
    }
    const plan = circuitPlan(baseSize, chapter, board, words, finale);
    resize(plan.n);
    route = plan.route;
    offsets = plan.offsets;
    bridge = plan.crossing;
    fixedDeck.fill(0);
    raisedCable.fill(0);
    for (const j of plan.bridgeCells) fixedDeck[j] = 1;
    upperCount = 0;
    bridgeLatched = false;
    if (bridge >= 0) spare = 0;
    collapse = 0;
    armed = spent = broken = false;
    sheltered = -1;
    lamp = bridge >= 0 ? 0 : (chapter + board) % lines;
    if (bridge < 0) {
      for (let k = 0; k < lines; k++) {
        const i = (lamp + k) % lines;
        if (!offsets[i]) {
          lamp = i;
          break;
        }
      }
    }
    paths = route.map(() => []);
    ends.fill(-1);
    owner.fill(-1);
    scars.fill(-1);
    zone.fill(-1);
    paid.fill(0);
    for (const j of plan.walls) owner[j] = -2;
    needed = N - plan.walls.length + plan.bridgeCells.length;
    decoy = words.length > lines && plan.walls.length ? plan.walls[0] : -1;
    groups = words.map(family);
    river = -1;
    if (bridge >= 0) {
      axis = Math.abs(bridge - route[0][route[0].indexOf(bridge) - 1]);
      groups[1] = 2;
      let exit = route[1].length - 1;
      while (exit > 0 && !fixedDeck[route[1][exit]]) exit--;
      river = route[1][exit + 1];
    }
    for (let i = 0; i < lines; i++) {
      const a = route[i];
      ends[a[0]] = i;
      ends[last(a)] = i + lines;
    }
    gatesForTown();
    repair = board === 4;
    installed.fill(0);
    repairs = 0;
    accurate = repair;
    for (let i = 0; i < lines; i++) feeds[i] = i;
    rail = 3;
    lightning = 20 - rank * 1.5;
    strikes = 0;
    shielded = cut = false;
    live = upper = span = top = charged = previous = parade = opened = -1;
    count = chain = night = heat = flash = flood = safe = noticeTime = wait = 0;
    if (repair) {
      const a = Math.floor(Math.random() * lines);
      const b = (a + 1 + Math.floor(Math.random() * (lines - 1))) % lines;
      feeds[a] = b;
      feeds[b] = a;
      for (let i = 0; i < lines; i++) {
        installed[i] = 1;
        for (const j of route[i]) place(i, j);
      }
    }
    guide =
      bridge >= 0
        ? "Puente · " +
          words[0].es +
          " " +
          (axis === 1 ? "↔" : "↕") +
          "   /   río · azul"
        : offsets[0]
          ? "×2   Keep the second lane clear"
          : repair
            ? "Fix 2 crossed colors first +3 · Trace all 4"
            : "Gold word → meaning · cover every tile";
    banner = titles[chapter] + "   " + board;
    c.setPrompt({
      say: T.match,
      es: "Conecta   ·   " + titles[chapter],
      en: guide,
    });
    challenge();
    if (duel) return;
    if (bridge >= 0) c.say(words[0].es);
    else if (board === 1) c.say(T.match);
  }
  c.goal = Math.max(28, Math.ceil(c.goal / 4) * 4);
  c.manualEnd = true;
  (c as Session).pushHud?.();
  start();
  onSurge(c, () => {
    freeze = reveal = 12;
    night = 0;
    crew = -1;
    scars.fill(-1);
  });
  function release(i: number, j: number) {
    if (j === sheltered && i === lamp) sheltered = -1;
    if (j === span && owner[j] === i && top >= 0) clear(top);
    if (fixedDeck[j] && i === 0) {
      raisedCable[j] = 0;
      if (!--upperCount) upper = -1;
    } else if (j === span && i === top) {
      span = top = -1;
      needed--;
    } else owner[j] = -1;
    count--;
    if (offsets[i]) {
      const q = j + offsets[i];
      if (fixedDeck[q] && i === 0) {
        raisedCable[q] = 0;
        if (!--upperCount) upper = -1;
      } else owner[q] = -1;
      count--;
    }
  }
  function clear(i: number) {
    if (i < 0) return;
    if (live === i) live = -1;
    installed[i] = climb[i] = 0;
    if (span >= 0 && owner[span] === i && top >= 0) clear(top);
    for (const [key, h] of held) if (h === i) held.delete(key);
    const a = paths[i];
    while (a.length) release(i, a.pop()!);
    if (charged === i) charged = -1;
  }
  function breakWire(i: number, j: number) {
    cut = true;
    chain = 0;
    night = Math.min(0.94, night + 0.055);
    if (
      j >= 0 &&
      ends[j] < 0 &&
      owner[j] === -1 &&
      !fixedDeck[j] &&
      j !== span &&
      board >= 3
    ) {
      crew = i;
      scars[j] = i;
      message("Repara   ·   " + words[i].es);
      c.say(words[i].es);
    }
  }
  // A crew call identifies one of the damaged streets. Dispatching the van
  // never pays for the circuit itself. Only connecting the far house can.
  function dispatch(j: number) {
    if (crew < 0 || scars[j] < 0) return;
    if (scars[j] !== crew) {
      c.answer(false, X(j), Y(j), words[crew]);
      c.fx.burst(X(j), Y(j), "#ff5848", 28);
      if (!c.over) c.say(words[crew].es);
      return;
    }
    vanFrom = route[crew][0];
    vanTo = j;
    travel = 0.68;
    scars[j] = -1;
    c.fx.burst(X(j), Y(j), "#82ffcb", 24);
    c.sfx("good");
    crew = -1;
    for (let k = 0; k < N; k++)
      if (scars[k] >= 0) {
        crew = scars[k];
        c.say(words[crew].es);
        break;
      }
    message(crew < 0 ? "Street repaired" : "Repara · " + words[crew].es);
  }
  function mend(i: number) {
    if (opened !== i) {
      opened = i;
      safe = Math.max(safe, 0.6);
    }
  }
  function place(i: number, j: number) {
    paths[i].push(j);
    if (fixedDeck[j] && i === 0) {
      upper = 0;
      raisedCable[j] = 1;
      upperCount++;
    } else if (!upperCell(i, j)) owner[j] = i;
    count++;
    if (offsets[i]) {
      const q = j + offsets[i];
      if (fixedDeck[q] && i === 0) {
        raisedCable[q] = 1;
        upper = 0;
        upperCount++;
      } else owner[q] = i;
      count++;
    }
  }
  function fits(i: number, j: number) {
    const d = offsets[i],
      q = j + d;
    return (
      !d ||
      (adjacent(q, j) &&
        (owner[q] === -1 || (!!fixedDeck[q] && i === 0 && owner[q] === 1)) &&
        ends[q] < 0 &&
        scars[q] < 0 &&
        !locked(q) &&
        q !== span)
    );
  }
  function short(i: number, h: number, j: number) {
    if (i === h) return;
    c.fx.burst(X(j), Y(j), "#ff6c28", 48);
    c.sfx("bad");
    clear(i);
    clear(h);
    live = -1;
    breakWire(h, j);
    message("Corto   ·   " + words[h].es + " + " + words[i].es);
  }
  function spendBridge(j: number, crossing: boolean) {
    spent = true;
    armed = false;
    if (!crossing) sheltered = j;
    c.fx.burst(X(j), Y(j), "#6affe5", 34);
    c.sfx("good");
    // Insulate the chosen wire. The thermal reset also works on two-lane
    // trunks where an extra crossing would conflict with the reserved lane.
    heat = 0;
    night = Math.max(0, night - 0.22);
    message("Puente   ·   " + words[lamp].es + "   ·   ⚡ 0");
  }
  function snapBridge(i: number, j: number) {
    if (bridge < 0) {
      spent = true;
      armed = false;
    } else broken = true;
    collapse = 0.64;
    debris = j;
    c.fx.burst(X(j), Y(j), "#ff7b49", 40);
    c.sfx("bad");
    message("Puente ×   ·   " + words[lamp].es);
    c.say(words[lamp].es);
    clear(i);
    live = -1;
    cut = true;
    chain = 0;
  }
  // The selected lead previews the same load the transformer will apply.
  const mixed = (i: number) =>
    i >= 0 && heat > 0 && previous >= 0 && previous !== groups[i];
  const limit = (i: number) => (mixed(i) ? 3 : 4);
  const load = (i: number) => heat + (mixed(i) ? 1.2 : 1);
  const trips = (i: number) =>
    i >= 0 &&
    freeze <= 0 &&
    !(armed && i === lamp) &&
    !(!paid[i] && chain === 2) &&
    load(i) >= limit(i);
  const rows = () => Math.min(n, Math.floor(night * n));
  function energize(i: number, j: number) {
    live = -1;
    const protectedLine = armed && i === lamp;
    if (protectedLine)
      spendBridge(paths[i][Math.floor(paths[i].length / 2)], false);
    if (!paid[i]) {
      paid[i] = 1;
      if (repair && feeds[i] !== i) {
        repairs++;
        if (repairs === 2 && accurate && !c.hintOn && !reveal) {
          c.extraCoins += 3;
          c.fx.burst(X(j), Y(j), power[i], 52);
          c.fx.popup(360, 545, "¡Reparado! +3", glow);
        }
        if (repairs === 2) guide = "Trace the remaining connections";
      }
      if (paired && held.size === 2) {
        let both = true;
        for (const id of held.values()) if (!connected(id)) both = false;
        if (both) {
          paired = false;
          twin++;
          c.extraCoins += 4;
          freeze = Math.max(freeze, 4);
          c.fx.confetti(720);
          message("Doble   +4", 3);
        }
      }
      if (i === racer) {
        if (!claimed) {
          won++;
          c.extraCoins += 2;
          message("¡Victoria!   +2");
        }
        challenge();
      }
      if (++chain === 3) {
        chain = 0;
        flash = 2;
        freeze = Math.max(freeze, 4);
        bonus++;
        c.extraCoins++;
        if (bridge < 0) spare = 1;
        c.fx.popup(
          360,
          545,
          bridge < 0 ? "¡cadena!   +1 puente" : "¡cadena!   +1",
          "#fdc45c",
        );
        c.say(T.gridChain);
      }
      c.answer(true, X(j), Y(j), words[i]);
      night = Math.max(0, night - 0.17);
    }
    const trip = trips(i);
    heat = protectedLine ? 0 : Math.min(4, load(i));
    previous = groups[i];
    if (trip) {
      heat = 0;
      clear(i);
      cut = true;
      chain = 0;
      c.fx.burst(X(j), Y(j), "#ff753b", 45);
      c.sfx("bad");
      message("¡Sobrecarga!   ·   " + words[i].es);
      return;
    }
    if (!paths.every((_, k) => connected(k))) return;
    if (count !== needed) {
      message("Fill the gaps   ·   " + (needed - count) + " left", 4);
      return;
    }
    if (!cut && lightning > 0) {
      backup = true;
      stormWins++;
      c.fx.burst(360, 430, "#55eaff", 40);
    }
    if (!cut) {
      bonus += 3;
      c.extraCoins += 3;
      c.fx.popup(360, 520, "¡cadena! +3", "#fff");
    }
    wait = !cut || lines === 8 ? lines * 1.18 : 1.25;
    parade = -1;
    if (night > 0) c.fx.burst(360, 855, "#5affef", 32);
    night = flood = 0;
    c.fx.confetti(720);
  }
  function trace(j: number) {
    if (live < 0 || j < 0 || wait > 0 || c.over) return;
    const i = live,
      p = paths[i],
      k = last(p);
    if (rising(i)) {
      if (j === tip(i)) return;
      if (j !== nextDeck(i)) {
        if (climb[i] && j === route[i][0]) climb[i] = 0;
        else if (climb[i] === 2 && j === route[i][0] + deck[i]) climb[i] = 1;
        else message("Rival · Follow 1 → 2 → 3");
        return;
      }
      if (climb[i] < 2) {
        climb[i]++;
        c.sfx("tick");
        c.fx.burst(X(j), Y(j), "#83faff", 8);
        return;
      }
    }
    if (!adjacent(j, k)) return;
    if (p.includes(j)) {
      const old = last(p);
      while (last(p) !== j) release(i, p.pop()!);
      if (p.length === 1) climb[i] = 0;
      breakWire(i, old);
      return;
    }
    if (j === decoy || (ends[j] >= lines && ends[j] !== i + lines)) {
      c.answer(false, X(j), Y(j), words[i]);
      clear(i);
      live = -1;
      cut = true;
      chain = 0;
      night += 0.08;
      return;
    }
    if (stolen[j] && i !== racer && !fixedDeck[j]) {
      message("Rival   ·   " + words[racer].es);
      return;
    }
    if ((ends[j] >= 0 && ends[j] < lines) || owner[j] === -2) return;
    if (j === river && groups[i] !== 2) {
      message("Río   ·   azul");
      c.say(T.gridBlue);
      return;
    }
    if (armed && i !== lamp && (chapter < 5 || !held.size)) {
      snapBridge(i, j);
      return;
    }
    if (i === 0 && bridgeLatched && !touchesDeck(i, k) && touchesDeck(i, j)) {
      message("Puente ×   ·   " + words[0].es);
      return;
    }
    if (touchesDeck(i, j) || touchesDeck(i, k)) {
      if (i > 1 || Math.abs(j - k) !== (i === 0 ? axis : axis === 1 ? n : 1)) {
        snapBridge(i, bridge);
        return;
      }
      if (broken && !bridgeLatched) {
        collapse = 0;
        broken = false;
        c.fx.burst(X(bridge), Y(bridge), "#75e9dd", 22);
        c.sfx("good");
        message("Repara   ·   " + words[lamp].es);
      }
    }
    if (
      k === span &&
      Math.abs(j - k) !== (i === top ? spanAxis : spanAxis === 1 ? n : 1)
    )
      return;
    if (scars[j] >= 0 || (offsets[i] && scars[j + offsets[i]] >= 0)) {
      message("Tap the damaged street · " + words[crew].es);
      return;
    }
    if (locked(j)) {
      const h = zone[j];
      if (i === h) mend(i);
      else {
        message("Repara   ·   " + words[h].es);
        c.say(words[h].es);
        return;
      }
    }
    if (gates.has(j) && gates.get(j) !== k) {
      const sign = direction(j - gates.get(j)!);
      message("Entrada   ·   " + sign);
      c.say(sign);
      return;
    }
    if (!fits(i, j)) {
      message("×2   Lane blocked");
      return;
    }
    if (owner[j] >= 0 && !upperCell(i, j)) {
      const h = owner[j];
      if (h === i || ends[j] >= 0) return;
      const a = paths[h],
        ix = a.indexOf(j);
      if (
        bridge < 0 &&
        (spare || (armed && i === lamp)) &&
        span < 0 &&
        !offsets[i] &&
        !offsets[h] &&
        j !== bridge &&
        ix > 0 &&
        ix + 1 < a.length &&
        a[ix + 1] - j === j - a[ix - 1] &&
        Math.abs(j - k) !== Math.abs(j - a[ix - 1])
      ) {
        span = j;
        top = i;
        spanAxis = Math.abs(j - k);
        if (armed && i === lamp) spendBridge(j, true);
        else spare = 0;
        needed++;
        c.fx.burst(X(j), Y(j), "#fff090", 22);
      } else {
        short(i, h, j);
        return;
      }
    }
    if (rising(i)) {
      climb[i] = 0;
      c.fx.burst(X(j), Y(j), "#4cffe2", 32);
      c.sfx("good");
      message(words[i].es + " · Follow the cable", 1.5);
    }
    place(i, j);
    if (i === 0 && touchesDeck(i, k) && !touchesDeck(i, j) && !bridgeLatched) {
      // Once the named cable leaves the upper span, the portable deck folds.
      // Its cable stays hung over the lower route. A cut permits rebuilding it.
      bridgeLatched = true;
      collapse = 0.64;
      debris = bridge;
      c.fx.burst(X(bridge), Y(bridge), "#ffe49b", 22);
      c.sfx("pop");
      message("✓ " + words[0].es);
    }
    if (ends[j] === i + lines) energize(i, j);
  }
  function speakWire(i: number) {
    const town = board;
    const order = ++cueVersion[i];
    // The two cable cues have to survive any train or storm announcements
    // made while the first recording is still playing.
    (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
      words[i].es,
      () => {},
      () => !c.over && board === town && cueVersion[i] === order && paths[i].length > 0,
    );
  }
  function begin(j: number) {
    if (j < 0 || wait > 0 || c.over) return;
    if (
      rising(live) &&
      (j === nextDeck(live) || j === route[live][1] || j === tip(live))
    ) {
      trace(j);
      return;
    }
    if (scars[j] >= 0) {
      remoteJob = live !== scars[j] || crew !== scars[j];
      dispatch(j);
      return;
    }
    if (
      charged >= 0 &&
      lightning <= 3 &&
      (owner[j] === charged ||
        (charged === 0 && raisedCable[j]) ||
        (charged === top && j === span))
    ) {
      shielded = true;
      c.sfx("pop");
      message("Escudo   ·   " + words[charged].es);
      return;
    }
    const i = ends[j];
    if (i >= 0 && i < lines) {
      if (held.size && Array.from(held.values()).includes(i)) return;
      if (armed && i !== lamp) {
        snapBridge(i, j);
        return;
      }

      if (live === i && paths[i].length === 1) {
        speakWire(i);
        return;
      }
      if (live >= 0 && live !== i) {
        const cancelledLine = live,
          a = paths[live],
          damage = a.length > 1 ? last(a) : -1;
        clear(cancelledLine);
        if (damage >= 0) breakWire(cancelledLine, damage);
      }
      if (installed[i]) {
        const fault = feeds[i] !== i;
        if (!fault && repairs < 2) accurate = false;
        clear(i);
        message((fault ? "Repara   ·   " : "Prueba   ·   ") + words[i].es);
      }
      if (paths[i].length) {
        const a = paths[i],
          hole = a[Math.floor(a.length / 2)];
        clear(i);
        breakWire(i, hole);
      }
      if (i === 0 && bridgeLatched && !upperCount) {
        bridgeLatched = false;
        broken = false;
        collapse = 0;
        message("Repara   ·   " + words[0].es);
      }
      mend(i);
      if (!fits(i, j)) {
        const q = j + offsets[i];
        if (q >= 0 && q < N && owner[q] >= 0) {
          short(i, owner[q], q);
          return;
        }
        if (scars[q] >= 0) {
          message("Repara   ·   " + words[crew].es);
          c.say(words[crew].es);
          return;
        }
        message("×2   Lane blocked");
        return;
      }
      live = i;
      place(i, j);
      speakWire(i);
    } else if (live < 0 && locked(j)) {
      const h = zone[j];
      c.say(words[h].es);
      message("Repara   ·   " + words[h].es);
    } else trace(j);
  }
  function drag(j: number) {
    if (j < 0 || live < 0) return;
    const k = tip(live);
    if (j === k || (j % n !== k % n && Math.floor(j / n) !== Math.floor(k / n)))
      return;
    const inc = (j % n === k % n ? n : 1) * Math.sign(j - k);
    for (let h = k + inc; h !== j + inc && live >= 0; h += inc) {
      trace(h);
      if (live >= 0 && tip(live) !== h) break;
    }
  }

  const railPairs = [0, 2, 1];
  function moveHouse() {
    // Adjacent segments share a rail. Transfer one empty boundary square,
    // keeping the route solved even when the player is partway along it.
    for (let k = 0; k < railPairs.length; k++) {
      const i = railPairs[(transfers + k) % railPairs.length];
      if (offsets[i] !== offsets[i + 1]) continue;
      const left = route[i],
        right = route[i + 1];
      if (paid[i] || paths[i + 1].length || paths[i].length + 3 >= left.length)
        continue;
      const grows = left.length <= right.length;
      const next = grows ? right[1] : left[left.length - 2];
      if (
        owner[next] !== -1 ||
        scars[next] >= 0 ||
        next === span ||
        !fits(i, next) ||
        !adjacent(last(left), right[0])
      )
        continue;
      previousStop = last(left);
      ends[previousStop] = ends[right[0]] = -1;
      if (grows) left.push(right.shift()!);
      else right.unshift(left.pop()!);
      ends[last(left)] = i + lines;
      ends[right[0]] = i + 1;
      gatesForTown();
      transfers++;
      train = i;
      slide = 0.6;
      c.sfx("tick");
      c.say(words[i].es);
      message("→   " + words[i].es, 1.2);
      c.fx.burst(X(last(left)), Y(last(left)), "#83eaff", 13);
      return;
    }
  }
  function floodStage() {
    const depth = rows();
    return depth >= n - 1 ? 3 : depth >= Math.ceil(n / 2) ? 2 : depth ? 1 : 0;
  }
  function update(dt: number) {
    if (travel > 0) travel = Math.max(0, travel - dt);
    if (collapse > 0) collapse -= dt;
    if (wait > 0) {
      if (!cut || lines === 8) {
        const k = Math.min(lines - 1, Math.floor((lines * 1.18 - wait) / 1.18));
        if (k > parade) {
          parade = k;
          const j = last(route[k]);
          c.say(words[k].es);
          c.fx.burst(X(j), Y(j), "#fff07b", 22);
        }
      }
      if ((wait -= dt) <= 0) {
        if (c.progress >= c.goal) c.finish(true);
        else start();
      }
      return;
    }
    slide = Math.max(0, slide - dt);
    if (repair && (reveal > 0 || c.hintOn)) accurate = false;
    reveal = Math.max(0, reveal - dt);
    flash = Math.max(0, flash - dt);
    safe = Math.max(0, safe - dt);
    heat = Math.max(0, heat - dt * 1.15);
    noticeTime -= dt;
    if ((freeze -= dt) > 0) return;
    race(dt);
    if (!duel && rank > 0 && !repair && bridge < 0 && (rail -= dt) <= 0) {
      rail = 3;
      moveHouse();
    }
    if (board > 1) {
      lightning -= dt;
      if (lightning < 3 && charged < 0 && paid.includes(1)) {
        const first = Math.floor(Math.random() * lines);
        for (let i = 0; i < lines; i++) {
          const h = (first + i) % lines;
          if (connected(h)) {
            charged = h;
            break;
          }
        }
        if (charged >= 0) {
          lightning = 3;
          shielded = false;
          const wire = charged, network = route, strike = strikes;
          timedCue(c, warnings[groups[wire]], () =>
            !c.over && !wait && route === network && charged === wire && strikes === strike && !shielded
              ? secondsUntil(c, lightning) : 0);
          c.sfx("tick");
        }
      }
      if (lightning <= 0 && charged >= 0) {
        const h = charged,
          j = route[h][0];
        charged = -1;
        strikes++;
        lightning = 20;
        c.fx.burst(X(j), Y(j), "#ffd241", 38);
        c.sfx("tick");
        if (backup || shielded) {
          if (!shielded) backup = false;
          message("Escudo   ·   " + words[h].es);
          stormWins++;
        } else {
          clear(h);
          cut = true;
          chain = 0;
          message("Repara   ·   " + words[h].es);
          c.say(words[h].es);
        }
      }
    }
    const floodPeriod = 50 + rank * 5;
    night += dt / floodPeriod;
    // Warn on first ingress, halfway up and just before overflow.
    const warning = floodStage();
    if (warning > flood) {
      flood = warning;
      const network = route;
      timedCue(c, T.ropeWater, () =>
        !c.over && !wait && route === network && flood === warning && floodStage() === warning
          ? secondsUntil(c, (1 - night) * floodPeriod) : 0);
      message(T.ropeWater);
    }
    if (night >= 1) {
      night = 0;
      flood = 0;
      safe = 4;
      c.fx.burst(360, 490, "#52cfff", 48);
      c.hurt(360, 490);
    }
  }
  const glow = "#ffdb73",
    paper = "#f3fbff",
    ink = "#13223d";
  function plate(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 10,
  ) {
    g.fillStyle = color;
    rr(g, x - w / 2, y - h / 2, w, h, r);
    g.fill();
  }
  function text(
    g: CanvasRenderingContext2D,
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    w = 650,
  ) {
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "800 " + size + "px system-ui";
    g.fillText(s, x, y, w);
  }
  function draw(g: CanvasRenderingContext2D) {
    g.fillStyle = "#071632";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    const blink = Math.sin(c.t * 9) > 0,
      hot = charged >= 0;
    plate(g, 360, 216, 684, 71, ink, 18);
    const offer = board === 1 && !count && !cut && !claimed;
    if (offer) plate(g, 133, 207, 180, 41, duel ? "#863449" : "#215e83");
    text(
      g,
      offer
        ? duel
          ? "Solo"
          : "Rival  ›"
        : duel
          ? won + "  vs  " + lost
          : banner,
      134,
      205,
      23,
      glow,
      180,
    );
    text(g, "Luz   " + count + " / " + needed, 357, 205, 25, paper, 222);
    text(
      g,
      (spare ? "Puente +1" : "+" + bonus) + "   ◆ " + stormWins,
      514,
      205,
      22,
      glow,
      114,
    );
    const cap = limit(live),
      danger = trips(live);
    for (let k = 0; k < 4; k++) {
      const x = 43 + 158 * k;
      g.fillStyle = k >= cap ? "#6c3044" : "#354460";
      g.fillRect(x, 228, 151, 10);
      if (k >= cap) {
        for (let h = 0; h < 145; h += 16)
          line(g, x + h, 238, x + h + 8, 228, "#ff9275", 3);
      } else if (heat > k) {
        g.fillStyle = danger ? "#ff7544" : (power[previous] ?? "#67e6c4");
        g.fillRect(x, 228, 151 * Math.min(1, heat - k), 10);
      }
    }
    if (live >= 0 && heat > 0 && freeze <= 0 && !(armed && live === lamp)) {
      const at = 43 + Math.min(cap, load(live)) * 158 - 6;
      g.fillStyle = danger ? "#ff7152" : "#ffffff";
      g.fillRect(at, 222, 6, 21);
    }
    for (let j = 0; j < N; j++) {
      const x = X(j),
        y = Y(j),
        e = ends[j],
        h = owner[j],
        dark = locked(j),
        scar = scars[j] >= 0;
      const lit =
        h >= 0 && connected(h) && (wait <= 0 || parade < 0 || h <= parade);
      plate(g, x, y + 2, u - 4, u - 4, "#050f24");
      plate(
        g,
        x,
        y - 2,
        u - 5,
        u - 7,
        j === river
          ? "#1274b2"
          : scar
            ? "#703039"
            : dark
              ? "#0a1120"
              : lit
                ? "#276161"
                : h >= 0
                  ? "#285071"
                  : "#203957",
      );
      if (h === -1 && e < 0 && !scar && !dark) {
        for (let i = 0; i < lines; i++) {
          if (!offsets[i]) continue;
          if (route[i][0] + offsets[i] === j) {
            const d = offsets[i];
            text(
              g,
              d === 1 ? "→ ×2" : d === -1 ? "×2 ←" : d > 0 ? "↓ ×2" : "↑ ×2",
              x,
              y,
              u * 0.21,
              glow,
            );
          }
        }
      }
      if (h === -2 && j !== decoy) {
        if (wait > 0) {
          plate(g, x, y, u * 0.85, u * 0.82, "#385844", 10);
          plate(g, x, y, u * 0.38, u * 0.4, "#ffe296", 5);
        }
        if ((chapter + board + j) % 2 === 0) {
          plate(g, x, y + u * 0.32, u * 0.58, u * 0.12, "#0a2030", 9);
          plate(g, x, y + u * 0.17, u * 0.14, u * 0.3, "#b58150", 4);
          for (let layer = 0; layer < 3; layer++) {
            const yy = y + u * (0.19 - layer * 0.16),
              w = u * (0.34 - layer * 0.055);
            g.fillStyle =
              layer === 0 ? "#17604e" : layer === 1 ? "#2b9571" : "#59c38f";
            g.beginPath();
            g.moveTo(x - w, yy);
            g.lineTo(x, yy - u * 0.3);
            g.lineTo(x + w, yy);
            g.fill();
          }
          continue;
        }
        plate(g, x, y + 4, u * 0.6, u * 0.45, "#6e8799", 4);
        plate(g, x, y - u * 0.19, u * 0.74, u * 0.17, "#ad795d", 3);
        plate(
          g,
          x,
          y + u * 0.12,
          u * 0.17,
          u * 0.25,
          wait > 0 ? "#ffdd90" : ink,
          3,
        );
        continue;
      }
      if (e >= 0 || j === decoy) {
        const i = j === decoy ? lines : e % lines,
          w = words[i],
          source = e >= 0 && e < lines;
        const active = source && i === live,
          alarm = hot && charged === i;
        const face =
          alarm && blink
            ? "#ff8b64"
            : active
              ? "#65ffe0"
              : lit
                ? "#a6ffdc"
                : source
                  ? "#ffd081"
                  : "#d4edff";
        plate(g, x, y - 2, u * 0.91, u * 0.9, face, 11);
        if (source) {
          plate(g, x, y - u * 0.37, u * 0.57, 6, power[groups[i]], 2);
          if (offsets[i]) text(g, "×2", x, y + u * 0.29, u * 0.19, ink);
          if (i === lamp && (bridge >= 0 || !spent)) {
            const lx = x + u * 0.32,
              ly = y - u * 0.25;
            g.fillStyle = blink ? "#fff48280" : "#ffb40044";
            g.beginPath();
            g.arc(
              lx,
              ly,
              u * (0.19 + 0.042 * Math.sin(c.t * 9)),
              0,
              Math.PI * 2,
            );
            g.fill();
            plate(g, lx, ly + u * 0.145, u * 0.055, u * 0.25, ink, 2);
            plate(g, lx, ly + u * 0.268, u * 0.17, u * 0.042, ink, 2);
            plate(g, lx, ly - u * 0.12, u * 0.28, u * 0.038, ink, 2);
            plate(g, lx, ly - u * 0.154, u * 0.066, u * 0.07, ink, 2);
            plate(g, lx, ly, u * 0.22, u * 0.24, ink, 4);
            plate(
              g,
              lx,
              ly,
              u * 0.15,
              u * 0.17,
              blink ? "#fffa9b" : "#ed931b",
              3,
            );
          }
        }
        if (!source && w.emoji) {
          c.item(g, w, "w2p", x, y - u * 0.09, u * 0.49);
          text(g, w.en, x, y + u * 0.29, u * 0.17, ink, u * 0.83);
        } else {
          const length = (source ? w.es : w.en).length;
          const scale = length < 4 ? 0.62 : length < 6 ? 0.51 : 0.395;
          c.item(g, w, source ? "p2w" : "w2e", x, y - 2, u * scale);
        }
        if (split && e >= 0)
          text(
            g,
            String(1 + Math.floor(i / 4)),
            x - u * 0.33,
            y - u * 0.3,
            u * 0.17,
            ink,
          );
        if (lit && (!source || flash > 0))
          text(
            g,
            "✦",
            x + u * 0.32,
            y - u * 0.31,
            u * 0.26,
            flash > 0 && blink ? "#fff" : "#126b55",
          );
        continue;
      }
      if (fixedDeck[j] || j === span) {
        plate(g, x, y, u * 0.88, u * 0.88, "#0c2031");
        const horizontal = (fixedDeck[j] ? axis : spanAxis) === 1;
        if (fixedDeck[j] && (broken || bridgeLatched)) {
          g.save();
          g.translate(x, y);
          if (!horizontal) g.rotate(Math.PI / 2);
          for (let side = -1; side <= 1; side += 2) {
            g.save();
            g.translate(side * u * 0.44, 0);
            g.rotate(-side * 0.65);
            plate(g, -side * u * 0.135, 0, u * 0.31, u * 0.24, "#bd683c", 4);
            g.restore();
          }
          g.restore();
        } else
          plate(
            g,
            x,
            y,
            horizontal ? u * 0.94 : u * 0.41,
            horizontal ? u * 0.41 : u * 0.94,
            blink ? glow : "#c48645",
            5,
          );
        if (j === bridge)
          text(
            g,
            broken ? "×" : horizontal ? "↔" : "↕",
            x,
            y,
            u * 0.34,
            broken ? "#ff553d" : ink,
          );
      } else if (scar || dark) {
        const i = scar ? scars[j] : zone[j];
        if (scar) {
          const w = words[i];
          plate(g, x, y, u * 0.84, u * 0.76, "#ffe7c3", 10);
          c.item(g, w, w.emoji ? "w2p" : "w2e", x, y, u * 0.45);
          text(g, "⚡", x + u * 0.29, y - u * 0.31, u * 0.21, "#ea5228");
        } else {
          plate(g, x, y + 5, u * 0.33, u * 0.27, "#58617d", 4);
          g.lineWidth = 4;
          g.strokeStyle = "#7282a2";
          g.beginPath();
          g.arc(x, y - 4, u * 0.11, Math.PI, 2 * Math.PI);
          g.stroke();
        }
      } else if (gates.has(j)) {
        const d = j - gates.get(j)!;
        text(
          g,
          d === 1 ? "→" : d === -1 ? "←" : d > 0 ? "↓" : "↑",
          x,
          y - u * 0.09,
          u * 0.35,
          glow,
        );
        text(g, direction(d), x, y + u * 0.22, u * 0.175, glow, u * 0.89);
      } else if (j === river) text(g, "≈ azul", x, y, u * 0.23, paper);
      else if (h < 0) {
        plate(g, x, y, u * 0.09, u * 0.09, "#486681", 3);
        if (live >= 0 && zone[j] === live && rows() >= Math.ceil(n / 2)) {
          const word = words[live];
          plate(g, x, y, u * 0.68, u * 0.68, "#effcff", 9);
          c.item(
            g,
            word,
            word.emoji ? "w2p" : "w2e",
            x,
            y,
            u * (word.emoji ? 0.55 : 0.34),
          );
        }
      }
    }
    g.lineJoin = g.lineCap = "round";
    for (let i = lines - 1; i >= 0; i--) {
      const demo = c.hintOn || reveal > 0;
      const ghost = installed[i] === 1 && !demo;
      const a = demo || ghost ? route[i] : paths[i];
      if (a.length < 2) continue;
      const colour =
        charged === i && blink
          ? "#ff542e"
          : flash > 0 && blink
            ? paper
            : power[groups[i]];
      const width = Math.min(u * 0.23, 7 + words[i].es.length * 1.35);
      for (let lane = 0; lane <= (offsets[i] ? 1 : 0); lane++) {
        g.beginPath();
        for (let k = 0; k < a.length; k++) {
          const j = a[k] + lane * offsets[i];
          let x = X(j),
            y = Y(j);
          if (ends[j] >= 0) {
            // Stop at the near edge so even an upward turn leaves the word visible.
            const near = a[k ? k - 1 : 1] + lane * offsets[i];
            x += (X(near) - x) * 0.46;
            y += (Y(near) - y) * 0.46;
          }
          if (!k || (k === 1 && rivalOwns[i] && !lane)) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.lineWidth = width + 6;
        g.strokeStyle = "#0c1839";
        g.stroke();
        g.lineWidth = width;
        g.strokeStyle = repair ? power[i] : colour;
        g.stroke();
        g.lineWidth = 3;
        g.strokeStyle = "#ffffff70";
        g.stroke();
      }
      if (!ghost && !demo) {
        // Current travels down the installed cable towards its house.
        const t = (c.t * 3.4 + i) % (a.length - 1),
          k = Math.floor(t),
          f = t - k;
        const j = a[k],
          q = a[k + 1];
        if (k || !rivalOwns[i]) {
          const fraction =
            f + 0.46 * ((ends[j] >= 0 ? 1 - f : 0) - (ends[q] >= 0 ? f : 0));
          const x = X(j) + (X(q) - X(j)) * fraction;
          const y = Y(j) + (Y(q) - Y(j)) * fraction;
          plate(g, x, y, 13, 13, "#ffffff69", 6);
          plate(g, x, y, 7, 7, "#ffffff", 3);
        }
      }
      if (offsets[i])
        for (const j of a) {
          const q = j + offsets[i];
          g.strokeStyle = colour;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(X(j), Y(j) + u * 0.18);
          g.lineTo(X(q), Y(q));
          g.stroke();
        }
    }
    if (slide > 0 && train >= 0) {
      const stop = last(route[train]),
        k = slide / 0.6;
      const sx = X(previousStop) * k + X(stop) * (1 - k),
        sy = Y(previousStop) * k + Y(stop) * (1 - k);
      plate(g, sx, sy, u * 0.95, u * 0.7, glow);
      text(g, words[train].es, sx, sy, u * 0.24, ink, u * 0.9);
      plate(g, sx - u * 0.26, sy + u * 0.34, 10, 10, ink, 5);
      plate(g, sx + u * 0.26, sy + u * 0.34, 10, 10, ink, 5);
    }
    if (repair) {
      // Render the actual incoming signal on the house. Dots duplicate
      // the color information so the comparison also works in grayscale.
      for (let i = 0; i < lines; i++) {
        for (let end = 0; end < 2; end++) {
          const j = end ? last(route[i]) : route[i][0];
          const x = X(j),
            y = Y(j) - u * 0.36;
          const feed = end ? relay(i) : i;
          const on = !end || installed[i] || connected(i);
          const revealFault = (c.hintOn || reveal > 0) && feed !== i;
          plate(
            g,
            x,
            y,
            u * 0.61,
            u * 0.17,
            revealFault && blink ? paper : ink,
            6,
          );
          if (!on) continue;
          plate(g, x, y, u * 0.56, u * 0.12, power[feed], 4);
          for (let n = 0; n <= feed; n++)
            plate(
              g,
              x + (n - feed / 2) * u * 0.114,
              y,
              u * 0.07,
              u * 0.07,
              ink,
              4,
            );
        }
      }
    }
    if (racer >= 0) {
      const a = route[racer];
      g.lineWidth = 7;
      g.strokeStyle = "#fb79ca";
      g.beginPath();
      for (let i = 0; i < rivalStep; i++) {
        const j = a[i];
        if (stolen[j]) g.lineTo(X(j), Y(j) + u * 0.22);
      }
      g.stroke();
      if (jam >= 0) {
        const size = 36 + 5 * Math.sin(c.t * 7);
        plate(g, X(jam), Y(jam), size, size, "#115364", 10);
        text(g, "Ⅱ", X(jam), Y(jam), 24, "#acffef");
      }
      const tip = a[Math.max(0, rivalStep - 1)];
      plate(g, X(tip), Y(tip) + u * 0.25, 46, 19, "#872152", 6);
      text(g, "Rival", X(tip), Y(tip) + u * 0.25, 14, paper);
    }
    if (span >= 0) {
      const x = X(span),
        y = Y(span);
      plate(
        g,
        x,
        y,
        spanAxis === 1 ? u * 0.78 : u * 0.35,
        spanAxis === 1 ? u * 0.35 : u * 0.78,
        ink,
      );
      plate(
        g,
        x,
        y,
        spanAxis === 1 ? u * 0.81 : 9,
        spanAxis === 1 ? 9 : u * 0.81,
        power[groups[top]],
      );
    }
    if (bridge >= 0 && upper === 0)
      for (const j of edge) {
        if (!raisedCable[j]) continue;
        const x = X(j),
          y = Y(j);
        plate(
          g,
          x,
          y,
          axis === 1 ? u * 0.72 : u * 0.32,
          axis === 1 ? u * 0.32 : u * 0.72,
          ink,
        );
        plate(
          g,
          x,
          y,
          axis === 1 ? u * 0.76 : 9,
          axis === 1 ? 9 : u * 0.76,
          power[groups[0]],
        );
      }
    if (collapse > 0) {
      const f = 1 - collapse / 0.64;
      g.save();
      g.translate(X(debris), Y(debris));
      g.globalAlpha = 1 - f * f;
      for (let k = 0; k < 8; k++) {
        const vx = (k % 2 ? 1 : -1) * (0.3 + 0.22 * k);
        g.save();
        g.translate(u * vx * f, u * (2.3 * f * f - (0.6 + 0.16 * (k % 4)) * f));
        g.rotate(vx * f * 5);
        plate(g, 0, 0, u * 0.11, u * 0.36, k % 2 ? "#ffad52" : "#d0632d", 3);
        plate(g, 0, -u * 0.13, u * 0.1, u * 0.04, "#ffe5a5", 2);
        g.restore();
      }
      g.restore();
    }
    if (sheltered >= 0) {
      const x = X(sheltered),
        y = Y(sheltered);
      g.lineWidth = 4;
      g.strokeStyle = "#9affeb";
      g.beginPath();
      g.arc(x, y, u * 0.3, 0, Math.PI * 2);
      g.stroke();
      text(g, "ϟ", x, y, u * 0.37, paper);
    }
    if (wait > 0 && parade >= 0) {
      const a = route[parade],
        k = Math.min(
          a.length - 1,
          Math.floor(((lines * 1.18 - wait - parade * 1.18) * a.length) / 1.18),
        ),
        j = a[Math.max(0, k)];
      person(g, X(j), Y(j) + 12, 0.55, look, c.t, { walk: 1, glow: true });
      text(g, "★", X(j), Y(j) - u * 0.42, 32, glow);
    }
    const waterRows = rows();
    if (waterRows > 0) {
      const surface = 900 - waterRows * u;
      g.fillStyle = "#299bd859";
      for (let j = N - n * waterRows; j < N; j++) {
        if (owner[j] === -1 && ends[j] < 0)
          g.fillRect(X(j) - u / 2, Y(j) - u / 2, u, u);
      }
      const foam = waterRows === n - 1 ? "#ff9566" : "#7aeaff";
      for (let x = 40; x < 680; x += 16) {
        const t = c.t * 3 + x * 0.04;
        line(
          g,
          x,
          surface + Math.sin(t) * 4,
          x + 16,
          surface + Math.sin(t + 0.64) * 4,
          foam,
          4,
        );
      }
      text(g, waterRows + "/" + n, 20, surface, 16, foam, 38);
    }
    if (travel > 0) {
      const t = 1 - travel / 0.68,
        x = X(vanFrom) + (X(vanTo) - X(vanFrom)) * t,
        y =
          Y(vanFrom) + (Y(vanTo) - Y(vanFrom)) * t - 32 * Math.sin(t * Math.PI);
      plate(g, x, y + 11, 66, 13, "#080e30aa", 7);
      plate(g, x, y, 56, 26, "#ff9f40", 5);
      plate(g, x + 16, y - 5, 16, 12, "#163d69", 3);
      plate(g, x - 5, y - 16, 14, 7, blink ? "#fff" : "#50e6f7", 3);
      for (let a = -17; a <= 17; a += 34) {
        plate(g, x + a, y + 12, 15, 15, "#081730", 8);
        plate(g, x + a, y + 12, 7, 7, "#9fb5d4", 4);
      }
      text(g, "+", x - 11, y, 22, ink);
    }
    if (duel)
      for (let i = 0; i < lines; i++) {
        if (!rivalOwns[i]) continue;
        const a = route[i][0],
          b = route[i][1],
          k = deck[i],
          x = (X(a) + X(b)) / 2,
          y = (Y(a) + Y(b)) / 2;
        const active = rising(i),
          done = paths[i].length > 1;
        // Retain the red ownership mark even after a later storm disconnects the lead.
        plate(g, x, y, 30, 30, "#8b133e", 8);
        text(g, "×", x, y, 25, "#ffe7dc");
        if (!active && !done) continue;
        const dx = X(a + k) - X(a),
          dy = Y(a + k) - Y(a);
        let x1 = X(a) + dx * 0.43,
          y1 = Y(a) + dy * 0.43;
        for (let z = 0; z < 3; z++) {
          const j = z === 2 ? b : route[i][z] + k;
          const color = done || z < climb[i] ? "#5dffda" : "#ffd14b";
          const offset = done && z < 2 ? 0.44 : 0;
          const x2 = X(j) - offset * dx,
            y2 = Y(j) - offset * dy;
          line(g, x1, y1 + 3, x2, y2 + 3, "#00162c", done ? 7 : 14);
          line(g, x1, y1, x2, y2, color, done ? 3 : 8);
          x1 = x2;
          y1 = y2;
        }
        if (active)
          for (let z = 0; z < 3; z++) {
            const j = z === 2 ? b : route[i][z] + k;
            const x2 = X(j),
              y2 = Y(j),
              color = z < climb[i] ? "#5dffda" : "#ffd14b";
            const size = z === climb[i] ? 44 + 4 * Math.sin(8 * c.t) : 34;
            plate(g, x2, y2, size, size, color, size / 2);
            text(g, String(z + 1), x2, y2, 25, "#00162c");
          }
      }
    plate(g, 360, 950, 688, 88, ink, 17);
    const button = wait <= 0 && (bridge >= 0 || !spent);
    if (button) {
      plate(
        g,
        593,
        951,
        202,
        72,
        broken ? "#913d27" : armed ? "#12674f" : "#235381",
        12,
      );
      text(
        g,
        armed
          ? "✓ " + words[lamp].es
          : broken
            ? "Puente ×"
            : bridge >= 0
              ? "♫ Puente"
              : "Puente  ›",
        593,
        950,
        27,
        glow,
        183,
      );
    }
    text(
      g,
      wait > 0
        ? parade >= 0
          ? "★   " + words[parade].es
          : "¡Luz!"
        : hot
          ? "¡Rayo!   " +
            colors[groups[charged]] +
            "   ·   " +
            words[charged].es +
            "   •   Tap to shield"
          : rising(live)
            ? "Overpass · Follow 1 → 2 → 3"
            : crew >= 0
              ? "Tap damaged street · " + words[crew].es
              : claimed && live < 0
                ? "Rival owns street · Start at " + words[racer].es
                : noticeTime > 0
                  ? notice
                  : guide,
      button ? 256 : 360,
      932,
      24,
      hot ? "#ffa563" : paper,
      button ? 445 : 650,
    );
    text(
      g,
      wait > 0
        ? "+" + bonus
        : danger
          ? "⚡ " + cap + "/4   ·   Wait for cooling"
          : racer >= 0
            ? "Rival   ·   " + words[racer].es + "   " + won + " / " + lost
            : freeze > 0
              ? "❄   " + Math.ceil(freeze)
              : count < needed && paths.every((_, k) => connected(k))
                ? "Rewire to fill gaps"
                : night > 0.45
                  ? "¡Sube el agua!   •   Tap locks for clues"
                  : (backup ? "Escudo   •   " : "") +
                    (board > 1
                      ? "Tormenta   " + Math.max(0, Math.ceil(lightning)) + " s"
                      : "") +
                    "   " +
                    (live >= 0 ? words[live].es : ""),
      button ? 256 : 360,
      968,
      21,
      glow,
      button ? 445 : 650,
    );
  }
  return {
    update,
    draw,
    down(p) {
      if (held.size >= (chapter < 5 ? 1 : 2) || held.has(pointer)) return;
      const j = cell(p);
      if (held.size && (j < 0 || ends[j] < 0 || ends[j] >= lines)) return;
      remoteJob = false;
      if (
        p.y >= 905 &&
        p.y < 997 &&
        p.x >= 487 &&
        p.x <= 695 &&
        wait <= 0 &&
        !held.size
      ) {
        if (bridge < 0 && !spent) armed = !armed;
        if (bridge >= 0 || armed) {
          c.say(words[lamp].es);
          message("Puente   ·   " + words[lamp].es, 3);
        } else if (!spent) message(guide);
        return;
      }
      if (
        board === 1 &&
        !held.size &&
        !claimed &&
        !count &&
        !cut &&
        p.x < 232 &&
        p.y >= 177 &&
        p.y < 248
      ) {
        duel = !duel;
        challenge();
        return;
      }
      const previous = live;
      if (held.size) live = -1;
      // Both cables can end on the same bridge tile. Keep the selected
      // deck when its tip is there, and otherwise allow either cable to resume.
      const resume =
        !held.size && j >= 0 && ends[j] < 0 && (live < 0 || tip(live) !== j)
          ? paths.findIndex(
              (path, i) => path.length > 1 && last(path) === j && !connected(i),
            )
          : -1;
      if (resume >= 0) live = resume;
      else begin(j);
      if (pointer < 0) return;
      if (live >= 0 && !remoteJob) {
        held.set(pointer, live);
        if (held.size === 2)
          paired = Array.from(held.values()).every((k) => !paid[k]);
      } else if (held.size) live = previous;
    },
    move(p) {
      if (remoteJob) return;
      const id = held.get(pointer);
      if (id !== undefined && !connected(id) && paths[id].length) {
        live = id;
        drag(cell(p));
      } else if (pointer < 0 && c.ptr.down) drag(cell(p));
    },
    up(p) {
      if (remoteJob) {
        remoteJob = false;
        return;
      }
      const id = held.get(pointer);
      if (id !== undefined) {
        live = connected(id) || !paths[id].length ? -1 : id;
        if (!cancelled) trace(cell(p));
        releaseContact(pointer);
      } else if (pointer < 0 && !cancelled) trace(cell(p));
    },
    destroy() {
      for (const event of events)
        canvas?.removeEventListener(event, identify, true);
      canvas?.removeEventListener("lostpointercapture", loseCapture, true);
      if (canvas) window.removeEventListener("resize", dropContacts);
      offInput?.();
    },
    hint() {
      accurate = false;
      freeze = reveal = 6;
    },
    solve() {
      if (wait > 0) return;
      if (crew >= 0) {
        dispatch(scars.indexOf(crew));
        return;
      }
      if (live < 0) {
        const i = paths.findIndex((_, h) => !connected(h));
        if (i >= 0) begin(route[i][0]);
        else if (count !== needed) for (let k = 0; k < lines; k++) clear(k);
      } else
        trace(rising(live) ? nextDeck(live) : route[live][paths[live].length]);
    },
    dbg: () => ({
      n,
      duel,
      racer,
      rivalStep,
      jam,
      bypass: claimed
        ? [route[racer][0] + deck[racer], route[racer][1] + deck[racer]]
        : [],
      bypassStep: climb[racer],
      rivalOwns: [...rivalOwns],
      claimed,
      won,
      lost,
      held: held.size,
      twin,
      board,
      lines,
      count,
      needed,
      words: words.map((w) => w.es),
      groups,
      ends: [...ends.slice(0, N)],
      owners: [...owner.slice(0, N)],
      paid: [...paid],
      route,
      paths,
      bridge,
      bridgeLatched,
      bridgeCells: edge.filter((j) => fixedDeck[j]),
      lamp,
      armed,
      spent,
      broken,
      sheltered,
      upper,
      transfers,
      train,
      slide,
      span,
      spare,
      river,
      offsets: [...offsets],
      gates: [...gates],
      decoy,
      split,
      cut,
      flash,
      freeze,
      reveal,
      lightning,
      charged,
      backup,
      shielded,
      stormWins,
      strikes,
      night,
      rows: rows(),
      limit: limit(live),
      overload: trips(live),
      parade,
      locked: edge.filter(locked),
      crew,
      travel,
      scars: [...scars.slice(0, N)],
      wait,
      live,
      chain,
      bonus,
      heat,
      installed: [...installed],
      feeds: route.map((_, i) => relay(i)),
      repairs,
      accurate,
      gapText: count + " / " + needed + " lit",
    }),
  };
}
