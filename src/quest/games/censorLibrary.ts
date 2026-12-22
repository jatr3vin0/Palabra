import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { foldCode } from "./codeLetters";
import { arrange, type Cell, type Entry } from "./crossGrid";
import { glass, line, oval, ring, runner, slab, type G } from "./field";

export type TestimonyKit = { vellum: boolean; coins: number; cross: boolean };
export const censorOrders = [
  "Fill two crossed clues. Walk their letters and collect both seals.",
  "Build the press routes. Brace a crossing to hold the clamp open.",
  "Collect the testimony. Take it to the far desk and bind it.",
] as const;
const titles = [
  "THE WITNESS GALLERY",
  "THE CLAMP PRESS",
  "THE TESTIMONY ARCHIVE",
] as const;
const inks = ["#adf3d9", "#ffd5a4", "#e5c6ff"] as const;
const dark = ["#152a36", "#41242b", "#25203e"] as const;
const stone = ["#44716c", "#96664c", "#64518e"] as const;
const clays = ["#baa579", "#dab27d", "#c6aae1"] as const;
const alpha = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const dirs = ["up", "left", "right", "down"] as const;
const arrows = ["↑", "←", "→", "↓"] as const;
const clueLabels = ["ACROSS", "DOWN A", "DOWN B"] as const;
const numbers = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
] as const;
const maxCells = 40;
type Result = "none" | "wrong" | "hurt" | "strike";
type Tile = {
  col: number;
  row: number;
  x: number;
  y: number;
  part: Cell | undefined;
  live: boolean;
  links: Int8Array;
};
type Clue = {
  w: Word;
  text: string;
  slots: number[];
  done: boolean;
  seal: number;
};

function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  width = 646,
) {
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y, width);
}

function buildCrossing(words: string[], limit: number) {
  const entries = arrange(words, limit);
  if (entries.length >= limit || !entries.length) return entries;
  const main = entries[0];
  // A restricted lesson with no other intersecting word can still rehearse
  // the available word through an honest shared letter. Normal packs prefer
  // distinct entries from the native builder.
  const used = new Set(entries.slice(1).map((entry) => entry.slots[0].x));
  for (const x of [0, main.slots.length - 1, 1, 2]) {
    if (entries.length >= limit || !main.slots[x] || used.has(x)) continue;
    const anchor = main.slots[x];
    const j = main.text.indexOf(anchor.k);
    const slots = Array.from(main.text, (k, i) =>
      i === j ? anchor : { x, y: i - j, k, letter: "", bad: false },
    );
    entries.push({ text: main.text, slots });
    used.add(x);
  }
  return entries;
}

export function censorLibrary(c: GameCtx) {
  const stock = arenaWords(c);
  const recent: Word[] = [];
  const tiles: Tile[] = [];
  const clues: Clue[] = [];
  const crossings: number[] = [];
  const queue = new Int8Array(maxCells);
  const previous = new Int8Array(maxCells);
  const xy = { x: 58, y: 520 };
  const murals: HTMLCanvasElement[] = [];
  let kit: TestimonyKit | undefined;
  let phase = 0,
    which = 0,
    origin = 0,
    exit = 0,
    at = 0,
    from = 0,
    cursor = 0,
    gap = 53;
  let time = 0,
    walk = 0,
    requested: Dir | undefined,
    to = -1,
    guideActive = false;
  let leaves = 0,
    carried = false,
    bound = 0,
    copies = 0,
    steps = 0,
    clueUsed = false;
  let shield = false,
    brace = 0,
    braces = 0,
    damageGrace = 0,
    press = 0,
    warn = 0,
    recheck = 0;
  let activePress = -1,
    nextPress = 0,
    armed = false,
    flash = 0,
    bad = false,
    notice = 0;
  let censor = -1,
    censorFrom = -1,
    lurch = 0,
    nextLurch = 0,
    bindingReady = false;
  let ready = 0,
    version = 0,
    call = false,
    caption = false,
    fallback = 0;
  let result: Result = "none",
    note = "",
    hint = -1,
    highlight = 0,
    complete = false;
  let status = "",
    heading = "",
    transcription = "";
  const current = () => clues[which];
  const voice = () => current()?.w.es ?? "";
  const allCopied = () => copies === clues.length;
  const allSealed = () => leaves === (1 << clues.length) - 1;
  const isCross = (i: number) => crossings.includes(i);
  const openPress = () => phase !== 1 || press <= 0 || brace > 0;
  const anchored = () => walk <= 0;
  function tell(message: string, seconds = 1.5) {
    note = message;
    notice = seconds;
  }
  function report(kind: Result, tile: number) {
    xy.x = tiles[tile].x;
    xy.y = tiles[tile].y;
    result = kind;
  }
  function updateLabel() {
    status =
      numbers[copies] +
      " / " +
      numbers[clues.length] +
      " COPIED   ·   " +
      numbers[
        clues.reduce((n, _, index) => n + Number(!!(leaves & (1 << index))), 0)
      ] +
      " / " +
      numbers[clues.length] +
      " SEALS";
    heading =
      phase === 1
        ? which === 0
          ? "DOWN"
          : which === 1
            ? "ACROSS A"
            : "ACROSS B"
        : clueLabels[which];
    const clue = current();
    transcription = clue
      ? heading +
        "  ·  " +
        voice() +
        (foldCode(clue.w.es).length > clue.text.length
          ? "  ·  FIRST EIGHT LETTERS"
          : "")
      : "";
  }
  function carry(loadout?: TestimonyKit) {
    kit = loadout;
  }
  function makeBoard(source: Entry[], glossary: Map<string, Word>) {
    tiles.length = clues.length = crossings.length = 0;
    const linked = new Map<Cell, number>();
    const all = source.flatMap((entry) => entry.slots);
    const head: Cell = { x: -1, y: 0, k: "", letter: "", bad: false };
    const tail: Cell = {
      x: source[0].slots.length,
      y: 0,
      k: "",
      letter: "",
      bad: false,
    };
    const outward: Cell = {
      x: tail.x + 1,
      y: 0,
      k: "",
      letter: "",
      bad: false,
    };
    const walk = [head, ...source[0].slots, tail, outward];
    const points = Array.from(new Set([...all, head, tail, outward]));
    const cols = points.map((p) =>
      phase === 1 ? -p.y : phase === 2 ? -p.x : p.x,
    );
    const rows = points.map((p) =>
      phase === 1 ? p.x : phase === 2 ? -p.y : p.y,
    );
    const minCol = Math.min(...cols),
      maxCol = Math.max(...cols),
      minRow = Math.min(...rows),
      maxRow = Math.max(...rows);
    gap = Math.min(
      87,
      610 / (maxCol - minCol + 1),
      450 / (maxRow - minRow + 1),
    );
    for (let i = 0; i < points.length; i++) {
      const cell = points[i];
      linked.set(cell, i);
      const links = new Int8Array(4);
      links.fill(-1);
      const live = cell === head || cell === tail || cell === outward;
      tiles.push({
        col: cols[i],
        row: rows[i],
        x: 360 + (cols[i] - (maxCol + minCol) / 2) * gap,
        y: 493 + (rows[i] - (maxRow + minRow) / 2) * gap,
        part: live ? undefined : cell,
        live,
        links,
      });
    }
    function connect(a: Cell, b: Cell) {
      const i = linked.get(a)!,
        j = linked.get(b)!;
      const p = tiles[i],
        q = tiles[j];
      const dir =
        p.col === q.col ? (p.row > q.row ? 0 : 3) : p.col > q.col ? 1 : 2;
      p.links[dir] = j;
      q.links[3 - dir] = i;
    }
    for (let i = 1; i < walk.length; i++) connect(walk[i - 1], walk[i]);
    for (let e = 0; e < source.length; e++) {
      const obj = source[e];
      const slots = obj.slots.map((cell) => linked.get(cell)!);
      for (let i = 1; i < obj.slots.length; i++)
        connect(obj.slots[i - 1], obj.slots[i]);
      // Use the end furthest from the trunk for each side witness.
      const first = obj.slots[0],
        last = obj.slots[obj.slots.length - 1];
      const seal =
        e && Math.abs(first.y) > Math.abs(last.y)
          ? slots[0]
          : slots[slots.length - 1];
      clues.push({
        w: glossary.get(obj.text)!,
        text: obj.text,
        slots,
        done: false,
        seal,
      });
    }
    for (let i = 0; i < tiles.length; i++) {
      if (clues.filter((entry) => entry.slots.includes(i)).length > 1)
        crossings.push(i);
    }
    origin = linked.get(head)!;
    exit = linked.get(outward)!;
  }
  function choose() {
    const size = stock.deal(recent, phase + version);
    const book = new Map<string, Word>();
    for (let i = 0; i < size; i++) {
      const w = recent[i],
        spelling = foldCode(w.es);
      if (spelling.length >= 2 && spelling.length <= 8) book.set(spelling, w);
    }
    const desired = phase ? 3 : 2;
    let chosen = arrange([...book.keys()], desired);
    if (chosen.length < desired) {
      const all = c.pool().filter((w) => {
        const size = foldCode(w.es).length;
        return size >= 2 && size <= 8;
      });
      const tally = c.round(Math.min(20, all.length || 1), {
        from: all.length ? all : undefined,
        speak: false,
      });
      for (const candidate of tally.options) {
        const s = foldCode(candidate.es).slice(0, 8);
        if (s.length && !book.has(s)) book.set(s, candidate);
      }
      chosen = buildCrossing([...book.keys()], desired);
    }
    // Native completion always supplies a nonempty word bank, including in focus-pack play.
    makeBoard(chosen, book);
  }
  function sayClue(visible = false) {
    if (!current()) return;
    version++;
    call = true;
    caption = visible;
    fallback = visible ? 0 : 2.5;
  }
  function ack(token: number, failed = false) {
    if (token !== version) return;
    if (failed) caption = true;
    fallback = 0;
  }
  function select(i: number, cell = 0) {
    if (!clues[i] || complete) return;
    const changed = which !== i;
    which = i;
    cursor = Math.min(clues[i].slots.length - 1, cell);
    updateLabel();
    if (changed) sayClue();
  }
  function reset(stage: number, _index: number, earned: boolean) {
    phase = stage;
    time = walk = bound = clearGrace = writeClock = 0;
    press = warn = brace = flash = notice = damageGrace = recheck = 0;
    copies = leaves = steps = braces = 0;
    which = cursor = 0;
    nextPress = 2.1;
    nextLurch = lurch = 0;
    ready = 0.63;
    carried = complete = armed = clueUsed = bad = bindingReady = false;
    activePress = censor = censorFrom = -1;
    highlight = 0;
    hint = -1;
    shield = !!kit?.vellum || earned;
    result = "none";
    choose();
    at = from = origin;
    cancel();
    updateLabel();
    sayClue();
  }
  let clearGrace = 0;
  function lose(wrong: boolean, copy: string) {
    if (!wrong && damageGrace > 0) return;
    damageGrace = 1.22;
    flash = 0.61;
    bad = true;
    tell(copy);
    const tile = tiles[at];
    c.fx.burst(tile.x, tile.y, "#ff6287", 73);
    c.fx.burst(tile.x, tile.y, "#ffd9ad", 32);
    if (!wrong && shield) {
      shield = false;
      tell("VELLUM SHIELD BROKE");
      c.sfx("flip");
    } else report(wrong ? "wrong" : "hurt", at);
  }
  function accept() {
    let count = 0;
    for (const clue of clues) {
      if (
        clue.done ||
        !clue.slots.every((i) => tiles[i].part!.letter === tiles[i].part!.k)
      )
        continue;
      clue.done = true;
      copies++;
      count++;
      for (const i of clue.slots) tiles[i].live = true;
      const foot = tiles[clue.seal];
      c.fx.burst(foot.x, foot.y, inks[phase], 67);
    }
    if (!count) return;
    bad = false;
    flash = 0.41;
    shield ||= count > 1;
    tell(
      count > 1
        ? "CROSSING CASCADE  ·  TWO ROUTES OPEN"
        : "CLUE SEALED  ·  WALK THE LETTERS",
    );
    c.sfx("win");
    updateLabel();
  }
  function edit(k: string) {
    if (!current() || complete || allCopied() || recheck > 0) return;
    const clue = current();
    if (clue.done) return;
    if (k === "Backspace") {
      if (!tiles[clue.slots[cursor]].part?.letter && cursor > 0) cursor--;
      const t = tiles[clue.slots[cursor]];
      if (!t.live && t.part) {
        t.part.letter = "";
        t.part.bad = false;
      }
      return;
    }
    if (k.length !== 1 || !alpha.includes(k)) return;
    const t = tiles[clue.slots[cursor]];
    if (!t.live && t.part) {
      t.part.letter = k;
      t.part.bad = k !== t.part.k;
    }
    cursor = Math.min(cursor + 1, clue.slots.length - 1);
    c.sfx("tick");
    accept();
  }
  function checkEntry() {
    const clue = current();
    if (!clue || clue.done || recheck > 0) return;
    if (clue.slots.some((i) => !tiles[i].part?.letter)) {
      tell("Fill the selected clue");
      return;
    }
    if (clue.slots.every((i) => !tiles[i].part?.bad)) {
      accept();
      return;
    }
    for (const i of clue.slots) {
      const p = tiles[i].part;
      if (p?.bad) {
        p.letter = "";
        p.bad = false;
      }
    }
    cursor = clue.slots.findIndex((i) => !tiles[i].part?.letter);
    recheck = 0.71;
    lose(true, "FALSE LINE  ·  SAME CLUE");
    sayClue(true);
  }
  function able(i: number, cautious: boolean) {
    return (
      i >= 0 &&
      tiles[i]?.live &&
      (!cautious ||
        i !== activePress ||
        !(warn > 0 || press > 0) ||
        brace > 0) &&
      (i !== exit || allSealed())
    );
  }
  function nextToward(from: number, goal: number, cautious: boolean) {
    if (from === goal || !able(goal, false)) return -1;
    previous.fill(-1);
    previous[from] = from;
    queue[0] = from;
    let head = 0,
      tail = 1;
    while (head < tail && previous[goal] < 0) {
      const cell = queue[head++];
      for (const n of tiles[cell].links) {
        if (!able(n, cautious) || previous[n] >= 0) continue;
        previous[n] = cell;
        queue[tail++] = n;
      }
    }
    if (previous[goal] < 0) return -1;
    let point = goal;
    while (previous[point] !== from) point = previous[point];
    return point;
  }
  function finish() {
    complete = true;
    const t = tiles[at];
    c.fx.burst(t.x, t.y, inks[phase], 112);
    c.fx.burst(t.x, t.y, "#fff5b8", 57);
    c.sfx("win");
    report("strike", at);
  }
  function enter(i: number) {
    if (
      !anchored() ||
      i < 0 ||
      !tiles[at].links.includes(i) ||
      complete ||
      bound > 0
    )
      return;
    if (!able(i, false)) {
      tell(
        i === exit
          ? "Collect every testimony seal"
          : "Complete the clue to lay this letter",
      );
      return;
    }
    if (i === activePress && !openPress()) {
      tell("Clamp down  ·  wait or brace at the crossing");
      return;
    }
    from = at;
    at = i;
    walk = kit?.cross ? 0.141 : 0.164;
    steps++;
    if (!armed && i !== origin) {
      armed = true;
      nextPress = time + 2.75;
    }
    for (let index = 0; index < clues.length; index++) {
      const page = clues[index];
      if (page.seal !== i || !page.done || leaves & (1 << index)) continue;
      leaves |= 1 << index;
      bad = false;
      flash = 0.25;
      const t = tiles[i];
      c.fx.burst(t.x, t.y, inks[phase], 54);
      c.sfx("win");
      tell("TESTIMONY SEAL COLLECTED");
      updateLabel();
    }
    if (allSealed() && !carried) {
      carried = true;
      shield = true;
      bindingReady = phase !== 2;
      if (phase === 2) {
        // The unbound ink starts behind the last leaf, with a readable head start.
        censorFrom = censor = from;
        nextLurch = time + 1.48;
        tell("CARRY THE TESTIMONY  ·  BIND AT THE FAR DESK", 2.3);
        c.fx.burst(tiles[at].x, tiles[at].y, "#fff0b6", 88);
      } else tell("STATEMENTS SEALED  ·  TAKE THE PRINTED EXIT");
    }
  }
  function use() {
    if (!anchored() || complete) return;
    if (phase === 2 && carried && at === exit) {
      if (bound > 0) return;
      if (!bindingReady) {
        tell("Wait for the gold binding mark");
        return;
      }
      bound = 0.61;
      clearGrace = 0.62;
      tell("BINDING THE TESTIMONY");
      c.sfx("jump");
      return;
    }
    if (isCross(at) && phase === 1 && brace <= 0 && braces < 3) {
      brace = 2.05;
      braces++;
      if (activePress >= 0) {
        press = warn = 0;
        activePress = -1;
      }
      nextPress = time + 2.56;
      c.fx.burst(tiles[at].x, tiles[at].y, "#acfff1", 57);
      c.sfx("good");
      tell("CLAMP BRACED  ·  CROSS NOW");
      return;
    }
    if (!allCopied()) checkEntry();
    else if (phase === 2)
      tell(
        carried
          ? "Bind the testimony at the far desk"
          : "Collect the witness seals",
      );
  }
  function attack(dt: number) {
    if (activePress >= 0 && warn > 0) {
      warn = Math.max(0, warn - dt);
      if (!warn) {
        press = phase === 1 ? 0.88 : 0.46;
        c.sfx("pop");
      }
    } else if (press > 0) {
      press = Math.max(0, press - dt);
      if (activePress === at && brace <= 0 && clearGrace <= 0)
        lose(false, "PRESS IMPACT  ·  MOVE OFF THE MARK");
      if (!press) activePress = -1;
    }
    if (armed && time > nextPress && !complete && brace <= 0) {
      activePress = phase === 1 ? crossings[steps % crossings.length] : at;
      if (at === origin) activePress = -1;
      if (activePress >= 0) {
        warn = phase === 0 ? 1.24 : phase === 1 ? 1.1 : 1.04;
        c.sfx("tick");
      }
      nextPress = time + (phase === 2 ? 3.32 : 3.6);
    }
  }
  function pursue(dt: number) {
    if (phase !== 2 || !carried) return;
    lurch = Math.max(0, lurch - dt);
    if (time > nextLurch) {
      nextLurch = time + 0.57;
      const next = nextToward(censor, at, false);
      if (next >= 0) {
        censorFrom = censor;
        censor = next;
        lurch = 0.25;
        c.fx.burst(tiles[censor].x, tiles[censor].y, "#ffc3f5", 13);
      }
    }
    if (censor === at && lurch <= 0 && clearGrace <= 0)
      lose(false, "CENSOR STRUCK THE TESTIMONY");
  }
  function guide() {
    guideActive = true;
  }
  let writeClock = 0;
  function autopilot(dt: number) {
    if (!allCopied()) {
      if (ready > 0) return;
      writeClock -= dt;
      if (writeClock > 0) return;
      writeClock = 0.056;
      const i = clues.findIndex((clue) => !clue.done);
      if (which !== i) select(i);
      const clue = current();
      const next = clue.slots.findIndex(
        (n) => tiles[n].part?.letter !== tiles[n].part?.k,
      );
      if (next >= 0) {
        cursor = next;
        edit(clue.text[next]);
      }
      return;
    }
    if (activePress === at && warn > 0) {
      if (phase === 1 && isCross(at) && braces < 3 && brace <= 0) use();
      else
        for (const n of tiles[at].links)
          if (able(n, true)) {
            enter(n);
            return;
          }
    }
    if (phase === 2 && carried && at === exit) {
      if (bindingReady) use();
      return;
    }
    let goal = exit;
    for (let i = 0; i < clues.length; i++)
      if (!(leaves & (1 << i))) {
        goal = clues[i].seal;
        break;
      }
    const step = nextToward(at, goal, true);
    if (step >= 0) enter(step);
  }
  function step(dt: number) {
    if (complete) return "none";
    time += dt;
    ready = Math.max(0, ready - dt);
    recheck = Math.max(0, recheck - dt);
    walk = Math.max(0, walk - dt);
    brace = Math.max(0, brace - dt);
    flash = Math.max(0, flash - dt);
    notice = Math.max(0, notice - dt);
    highlight = Math.max(0, highlight - dt);
    damageGrace = Math.max(0, damageGrace - dt);
    clearGrace = Math.max(0, clearGrace - dt);
    if (fallback > 0 && (fallback -= dt) <= 0) caption = true;
    if (phase === 2 && carried) bindingReady = time % 2.7 < 1.64;
    if (bound > 0 && (bound -= dt) <= 0) {
      bound = 0;
      finish();
    } else if (anchored() && !bound) {
      if (at === exit && phase < 2 && allSealed()) finish();
      else if (guideActive) autopilot(dt);
      else if (requested) {
        enter(tiles[at].links[dirs.indexOf(requested)]);
        requested = undefined;
      } else if (to >= 0) {
        const dir = to;
        to = -1;
        enter(dir);
      } else
        for (let i = 0; i < dirs.length; i++)
          if (c.held(dirs[i])) {
            enter(tiles[at].links[i]);
            break;
          }
    }
    if (!complete) {
      attack(dt);
      pursue(dt);
    }
    const out = result;
    result = "none";
    return out;
  }
  function direction(d: Dir) {
    requested = d;
  }
  function cancel() {
    requested = undefined;
    to = -1;
  }
  function clueHint() {
    if (allCopied()) {
      let goal = exit;
      for (let i = 0; i < clues.length; i++)
        if (!(leaves & (1 << i))) {
          goal = clues[i].seal;
          break;
        }
      hint = nextToward(at, goal, true);
      highlight = 2.8;
      if (hint < 0)
        tell(
          at === exit
            ? "Bind when the desk lights gold"
            : "Wait for a clear press",
        );
    } else if (!clueUsed && kit && kit.coins >= 4) {
      const clue = current();
      const i = clue.slots.findIndex(
        (n) => tiles[n].part?.letter !== tiles[n].part?.k,
      );
      if (i < 0) return;
      cursor = i;
      clueUsed = true;
      c.assisted = true;
      edit(clue.text[i]);
      tell("INHERITED INK REVEALED ONE LETTER");
    } else sayClue(true);
  }
  function down(p: Pt) {
    if (complete) return;
    if (p.y >= 935) {
      if (allCopied()) {
        if (p.x < 516) use();
        else clueHint();
      } else if (p.x < 159) edit("Backspace");
      else if (p.x < 516) checkEntry();
      else clueHint();
      return;
    }
    if (p.y >= 794) {
      if (allCopied()) {
        const i = Math.floor((p.x - 20) / 170);
        if (i >= 0 && i < 4) direction(dirs[i]);
      } else {
        const row = Math.floor((p.y - 794) / 46),
          col = Math.floor((p.x - 18) / 76);
        if (row < 3 && col >= 0 && col < 9) edit(alpha[row * 9 + col]);
      }
      return;
    }
    if (p.y >= 174 && p.y < 238) {
      const i = Math.floor((p.x - 35) / (650 / clues.length));
      if (i >= 0 && clues[i]) {
        if (i === which) sayClue(true);
        else select(i);
      }
      return;
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (Math.abs(p.x - t.x) >= gap / 2 || Math.abs(p.y - t.y) >= gap / 2)
        continue;
      if (i === at && allCopied()) {
        use();
        return;
      }
      if (tiles[at].links.includes(i) && t.live) {
        to = i;
        return;
      }
      if (!allCopied() && t.part) {
        // Tapping a shared letter again changes orientation. A solved line
        // cannot erase a shared letter from another clue.
        for (let offset = 1; offset <= clues.length; offset++) {
          const idx = (which + offset) % clues.length;
          const index = clues[idx].slots.indexOf(i);
          if (index < 0 || clues[idx].done) continue;
          select(idx, index);
          return;
        }
      }
      if (!t.live) tell("Copy the clue to lay this letter");
      else if (i !== at) tell("Step onto the neighboring printed letter");
      return;
    }
  }
  function listen(active: () => boolean) {
    if (typeof window === "undefined") return;
    function typed(e: KeyboardEvent) {
      if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
      const key = e.key.length === 1 ? foldCode(e.key) : e.key;
      if (
        key === "Enter" ||
        key === "Backspace" ||
        (key.length === 1 && alpha.includes(key))
      ) {
        if (key === "Enter") use();
        else edit(key);
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
    window.addEventListener("keydown", typed, true);
    return () => window.removeEventListener("keydown", typed, true);
  }
  function frame(g: G) {
    g.fillStyle = dark[phase];
    g.fillRect(0, 0, 720, 1000);
    const wash = g.createLinearGradient(23, 230, 640, 779);
    wash.addColorStop(0, "#f1c9a841");
    wash.addColorStop(0.45, "#68608616");
    wash.addColorStop(1, "#090c2a94");
    slab(g, 25, 239, 670, 489, "#090f28", 21);
    g.fillStyle = wash;
    g.fillRect(34, 251, 652, 466);
    for (let i = 0; i < 9; i++) {
      const x = 37 + i * 81;
      line(g, x, 246, x + 36, 715, stone[phase], 4);
      oval(g, x + 8, 261, 4, 4, clays[phase]);
    }
    if (phase === 1) {
      for (let i = 0; i < 4; i++) {
        const y = 331 + i * 108;
        slab(g, 39, y, 638, 17, "#2d1c2c", 6);
        line(g, 40, y + 1, 676, y + 1, "#d79b7163", 5);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const y = 289 + i * 94;
        line(g, 47, y, 672, y, "#ebcbac38", 3);
        if (phase === 2) ring(g, 360, 474, 67 + i * 63, "#f9bbff3c", 3);
      }
    }
  }
  function stamp(g: G, x: number, y: number, reduced: boolean) {
    const twist = reduced ? 0 : Math.sin(time * 5.6);
    g.save();
    g.translate(x, y);
    oval(g, 1, 23, 34, 15, "#0d1129");
    slab(g, -31, -23 + 3 * twist, 62, 49, stone[phase], 9);
    slab(g, -25, -25 + 3 * twist, 50, 38, clays[phase], 7);
    line(g, -21, 14, 19, 14, "#4b2448", 6);
    line(g, -17, -25, -12, -40 + 5 * twist, "#a66c93", 9);
    line(g, 17, -25, 12, -40 + 5 * twist, "#a66c93", 9);
    oval(g, -10, -7, 5, 7, "#1f1831");
    oval(g, 10, -7, 5, 7, "#1f1831");
    oval(g, -9, -8, 2.5, 3.5, "#ffe799");
    oval(g, 11, -8, 2.5, 3.5, "#ffe799");
    g.restore();
  }
  function documentPage(g: G, xx: number, yy: number, color: string) {
    slab(g, xx - 12, yy - 15, 24, 32, "#261c43", 4);
    slab(g, xx - 10, yy - 15, 21, 28, color, 5);
    line(g, xx - 7, yy - 7, xx + 6, yy - 7, "#53435f", 2);
    line(g, xx - 7, yy - 1, xx + 6, yy - 1, "#53435f", 2);
    ring(g, xx + 3, yy + 8, 4, "#a74683", 2);
  }
  function paint(g: G, intro: boolean, over: boolean, reduced: boolean) {
    if (!murals[phase] && typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 1000;
      const back = canvas.getContext("2d");
      if (back) {
        frame(back);
        murals[phase] = canvas;
      }
    }
    if (murals[phase]) g.drawImage(murals[phase], 0, 0);
    else frame(g);
    label(g, "CENSOR DEL TESTIMONIO", 348, 115, 20, inks[phase]);
    label(g, titles[phase], 348, 144, 31);
    if (censor < 0) {
      g.save();
      g.translate(651, 131);
      g.scale(0.62, 0.62);
      stamp(g, 0, 0, reduced);
      g.restore();
    }
    const w = 650 / clues.length;
    for (let i = 0; i < clues.length; i++) {
      const clue = clues[i];
      const left = 35 + i * w;
      slab(g, left + 3, 176, w - 6, 61, i === which ? "#593c63" : "#283951", 9);
      if (clue.done)
        line(g, left + 13, 232, left + w - 13, 232, inks[phase], 4);
      label(
        g,
        phase === 1
          ? i === 0
            ? "DOWN"
            : i === 1
              ? "ACROSS A"
              : "ACROSS B"
          : clueLabels[i],
        left + w / 2,
        192,
        14,
        inks[phase],
        w - 18,
      );
      label(g, clue.w.en, left + w / 2, 217, 18, "#fff1d7", w - 18);
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      for (const n of t.links) {
        if (n < i) continue;
        const across = tiles[n];
        const lit = t.live && across.live;
        line(
          g,
          t.x,
          t.y + 3,
          across.x,
          across.y + 3,
          lit ? inks[phase] : "#51486a",
          lit ? 8 : 4,
        );
      }
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i],
        p = t.part;
      const h = gap * 0.45;
      slab(g, t.x - h, t.y - h + 7, h * 2, h * 2, "#11142f", 7);
      const fill = p?.bad ? "#783547" : t.live ? stone[phase] : "#303455";
      slab(g, t.x - h, t.y - h, h * 2, h * 2, fill, 7);
      line(
        g,
        t.x - h + 6,
        t.y - h + 6,
        t.x + h - 6,
        t.y - h + 6,
        t.live ? inks[phase] : "#a7a3cb67",
        3,
      );
      if (isCross(i)) {
        oval(g, t.x - h + 8, t.y + h - 7, 3, 3, "#f8cd81");
        oval(g, t.x + h - 8, t.y + h - 7, 3, 3, "#f8cd81");
      }
      if (p?.letter)
        label(g, p.letter, t.x, t.y + 2, Math.min(31, gap * 0.48), "#fff2d8");
      if (!allCopied() && i === current()?.slots[cursor])
        ring(g, t.x, t.y, Math.min(29, h + 1), "#ffcf93", 3);
      if (i === hint && highlight > 0) ring(g, t.x, t.y, h + 8, "#c9ffed", 4);
      if (i === activePress && (warn > 0 || press > 0) && brace <= 0) {
        slab(
          g,
          t.x - h,
          t.y - h - 13,
          h * 2,
          h * 2 + 15,
          press > 0 ? "#b93465c9" : "#bb765576",
          6,
        );
        ring(g, t.x, t.y, h, press > 0 ? "#ff7ba2" : "#ffd28c", 4);
        const drop = press > 0 ? t.y - 8 : t.y - 26 - warn * 37;
        line(
          g,
          t.x - h * 0.57,
          drop - 25,
          t.x - h * 0.57,
          drop - 2,
          "#e8adab",
          6,
        );
        line(
          g,
          t.x + h * 0.57,
          drop - 25,
          t.x + h * 0.57,
          drop - 2,
          "#e8adab",
          6,
        );
        slab(
          g,
          t.x - h * 0.92,
          drop - 13,
          h * 1.84,
          14,
          press > 0 ? "#ff7097" : "#ffc090",
          5,
        );
        label(g, press > 0 ? "CLAMP" : "MOVE", t.x, t.y - 3, 14, "#fff5d4");
      }
    }
    for (let i = 0; i < clues.length; i++) {
      if (!clues[i].done || leaves & (1 << i)) continue;
      const t = tiles[clues[i].seal];
      documentPage(g, t.x, t.y - 17, "#fff2b0");
    }
    const counter = tiles[exit];
    const deskOpen = allSealed() && (phase < 2 || bindingReady);
    slab(
      g,
      counter.x - gap * 0.34,
      counter.y - 19,
      gap * 0.68,
      39,
      deskOpen ? "#40695c" : "#302d4e",
      5,
    );
    textSafe(g, counter.x, counter.y);
    if (phase === 2 && carried) {
      const a = tiles[censorFrom],
        b = tiles[censor],
        k = lurch / 0.25;
      if (a && b)
        stamp(g, b.x + (a.x - b.x) * k, b.y + (a.y - b.y) * k - 17, reduced);
    }
    const pos = tiles[at],
      old = tiles[from],
      f = walk / (kit?.cross ? 0.141 : 0.164);
    const xx = pos.x + (old.x - pos.x) * f,
      yy = pos.y + 12 + (old.y - pos.y) * f;
    g.save();
    g.translate(xx, yy);
    g.scale(0.57, 0.57);
    runner(g, 0, 0, walk > 0 ? time : 0, "#a5eccc");
    g.restore();
    if (shield || brace > 0)
      ring(
        g,
        xx,
        yy - 25,
        30,
        brace > 0 ? "#a9fff1" : "#b8ffe57d",
        brace > 0 ? 6 : 3,
      );
    if (carried && phase === 2) documentPage(g, xx + 18, yy - 22, "#fff6c4");
    glass(g, 21, 738, 678, 45, "#233451", 10);
    label(
      g,
      notice > 0
        ? note
        : caption && !allCopied()
          ? transcription
          : censorOrders[phase],
      360,
      761,
      18,
      "#fcefcf",
    );
    if (allCopied()) {
      for (let i = 0; i < 4; i++) {
        const left = 22 + 170 * i;
        glass(g, left, 803, 158, 108, "#3e4e75", 14);
        label(g, arrows[i], left + 78, 857, 36, "#f2f4ff");
      }
      slab(g, 169, 936, 350, 37, "#4b716e", 9);
      label(
        g,
        phase === 2
          ? "BIND TESTIMONY"
          : phase === 1
            ? "BRACE PRESS"
            : "CROSS THE LETTERS",
        344,
        956,
        21,
      );
      slab(g, 535, 936, 161, 37, "#516184", 9);
      label(g, "NEXT STEP", 616, 956, 18);
    } else {
      for (let i = 0; i < alpha.length; i++) {
        const x = 19 + (i % 9) * 76,
          y = 795 + Math.floor(i / 9) * 46;
        slab(g, x, y, 71, 41, "#344769", 7);
        label(g, alpha[i], x + 35, y + 21, 24);
      }
      slab(g, 20, 936, 126, 37, "#514369", 8);
      slab(g, 158, 936, 360, 37, "#45666a", 8);
      slab(g, 535, 936, 160, 37, "#51597a", 8);
      label(g, "ERASE", 83, 957, 19);
      label(g, "CHECK CLUE", 338, 957, 21);
      label(g, "CLUE", 612, 957, 19);
    }
    label(g, status, 360, 987, 15, inks[phase]);
    if (flash > 0 && !reduced) {
      g.globalAlpha = flash * 0.24;
      g.fillStyle = bad ? "#ff4d74" : "#fff1b0";
      g.fillRect(22, 241, 682, 492);
      g.globalAlpha = 1;
    }
    if (intro || over) {
      slab(g, 40, 441, 640, 132, "#1b1838e8", 15);
      label(
        g,
        over ? "THE TESTIMONY SURVIVES" : titles[phase],
        360,
        480,
        34,
        inks[phase],
      );
      label(
        g,
        over ? "The Censor's press is silent" : censorOrders[phase],
        360,
        535,
        22,
      );
    }
  }
  function textSafe(g: G, x: number, y: number) {
    label(
      g,
      phase === 2 ? (bound ? "BIND…" : "BIND") : "EXIT",
      x,
      y + 3,
      13,
      "#fff0bf",
      gap * 0.67,
    );
  }
  return {
    reset,
    carry,
    step,
    paint,
    down,
    dir: direction,
    act: use,
    hint: clueHint,
    guide,
    listen,
    cancel,
    remember: stock.remember,
    mark: () => xy,
    takeCall: () => {
      const pending = call;
      call = false;
      return pending;
    },
    word: voice,
    version: () => version,
    acknowledge: ack,
    gap: () =>
      carried
        ? "Deliver the collected testimony"
        : "Inscribe the shared letters",
    debug: () => ({
      phase,
      time,
      at,
      from,
      walk,
      origin,
      exit,
      leaves,
      copies,
      which,
      cursor,
      complete,
      steps,
      gap,
      crossings,
      carried,
      bindingReady,
      bound,
      braces,
      brace,
      warn,
      press,
      activePress,
      shield,
      censor,
      version,
      ready,
      recheck,
      clues: clues.map((q) => ({
        text: q.text,
        word: q.w.es,
        en: q.w.en,
        done: q.done,
        slots: q.slots,
        seal: q.seal,
      })),
      tiles: tiles.map((t) => ({
        x: t.x,
        y: t.y,
        live: t.live,
        letter: t.part?.letter,
        expect: t.part?.k,
        links: Array.from(t.links),
      })),
    }),
  };
}
