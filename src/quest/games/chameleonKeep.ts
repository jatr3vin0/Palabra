import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { foldCode, grade } from "./codeLetters";
import { glass, line, oval, ring, runner, slab, type G } from "./field";

export type VaultKit = { ward: boolean; replay: boolean; coins: number };
export const chameleonOrders = [
  "Test a word to find its green slots. Cross each keyed arch.",
  "Use yellow clues to find the right slots. Cross between the shutters.",
  "Complete the word and all three seals. Escape before the Chameleon catches you.",
] as const;

const floors = [
  ["#######", "#..3.X#", "#.#.###", "#2....#", "#.#.#.#", "#S.1..#", "#######"],
  ["#######", "#X2.B.#", "###.#1#", "#...#B#", "#B###.#", "#S.3..#", "#######"],
  ["#######", "#X#3..#", "#.#.#.#", "#1..#.#", "#.#.#2#", "#S#B.H#", "#######"],
] as const;
const rooms = [
  "THE GREEN ARCHES",
  "THE MIRROR VAULT",
  "THE CHAMELEON'S KEEP",
] as const;
const inks = ["#9ef4b8", "#99f2ff", "#f9b7f6"] as const;
const dark = ["#142c32", "#162745", "#2b1b42"] as const;
const stone = ["#33644d", "#30536a", "#644472"] as const;
const gradeColors = ["#596685", "#f2bd57", "#64e5a8"] as const;
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const dirOrder = ["up", "left", "right", "down"] as const;
const arrows = ["↑", "←", "→", "↓"] as const;
const cells = 49;
const indexRow = (n: number) => Math.floor(n / 7);
const indexCol = (n: number) => n % 7;
const X = (n: number) => 72 + indexCol(n) * 96;
const Y = (n: number) => 270 + indexRow(n) * 73;
const count = Array.from({ length: 32 }, (_, n) => String(n));
const map = floors.map((rows) => rows.join(""));
const stage = map.map((grid) => ({
  grid,
  start: grid.indexOf("S"),
  exit: grid.indexOf("X"),
  lair: grid.indexOf("H"),
  seals: [grid.indexOf("1"), grid.indexOf("2"), grid.indexOf("3")],
}));
const bit = (number: number) => 1 << number;
type Result = "none" | "wrong" | "hurt" | "strike";
type Probe = { text: string; result: number[] };

function neighbor(p: number, d: Dir) {
  if (d === "up") return p >= 7 ? p - 7 : -1;
  if (d === "down") return p < 42 ? p + 7 : -1;
  if (d === "left") return indexCol(p) > 0 ? p - 1 : -1;
  return indexCol(p) < 6 ? p + 1 : -1;
}
function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color = "#fff",
  width = 660,
) {
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y, width);
}
export function chameleonKeep(c: GameCtx) {
  const stock = arenaWords(c);
  const options: Word[] = [];
  const known = new Uint8Array(7);
  const keyboard = new Uint8Array(27);
  const path = new Int8Array(cells);
  const trail = new Int8Array(cells);
  const probes: Probe[] = [];
  const positions = new Uint8Array(3);
  const hit = { x: 71, y: 630 };
  let kit: VaultKit | undefined;
  let phase = 0,
    room = stage[0],
    word: Word | undefined,
    secret = "",
    entry = "",
    lengthText = "";
  let captionLine = "";
  let roomIndex = 0,
    history = 0,
    seals = 0,
    steps = 0,
    solved = false,
    clueUsed = false,
    charges = 0;
  let x = room.start,
    from = x,
    walk = 0,
    dest = -1,
    requested: Dir | undefined;
  let animal = -1,
    animalFrom = -1,
    leap = 0,
    nextPursuit = 0,
    escaped = false;
  let time = 0,
    ready = 0,
    recover = 0,
    flash = 0,
    cooldown = 0,
    armor = false,
    done = false;
  let warning = -1,
    warned = 0,
    volley = 0,
    axis = false,
    attackOn = false,
    hitZone = 0;
  let version = 0,
    call = false,
    caption = false,
    fallback = 0,
    result: Result = "none";
  let note = "",
    notice = 0,
    hintTile = -1,
    hintTime = 0,
    armed = false,
    hunterWake = 0;
  let status = "",
    lastRed = false;
  const total = () =>
    Number(!!(seals & 1)) + Number(!!(seals & 2)) + Number(!!(seals & 4));
  const voice = () => word?.es ?? "";
  const inner = (i: number) => i >= 0 && room.grid[i] !== "#";
  const safeStone = (i: number) => i === room.start;
  const gate = (i: number) => room.seals.indexOf(i);
  const shutterOpen = (i: number) =>
    (time + (indexCol(i) + 1) * 0.26) % 3.14 < 1.79;
  const shutterWarn = (i: number) =>
    (time + (indexCol(i) + 1) * 0.26) % 3.14 > 1.5;
  const seek = (i: number) =>
    axis ? indexCol(i) === warning : indexRow(i) === warning;
  function tell(message: string, duration = 1.65) {
    note = message;
    notice = duration;
  }
  function setStatus() {
    status =
      count[total()] +
      " / 3 SEALS  ·  " +
      (solved
        ? seals === 7
          ? "EXIT OPEN"
          : "CODE OPEN"
        : count[charges] + " PROBES BEFORE A HIT");
  }
  function dispatch(kind: Result, where: number) {
    hit.x = X(where);
    hit.y = Y(where);
    result = kind;
  }
  function carry(loadout?: VaultKit) {
    kit = loadout;
  }
  function callWord(show = false) {
    caption = show;
    fallback = show ? 0 : 2.6;
    call = !!word;
    version++;
  }
  function acknowledge(token: number, readable = false) {
    if (token !== version) return;
    if (readable) caption = true;
    fallback = 0;
  }
  function choose() {
    const size = stock.deal(options, roomIndex + phase * 2);
    word = undefined;
    for (let i = 0; i < size; i++) {
      const next = options[(roomIndex + phase + i) % size];
      const n = foldCode(next.es).length;
      if (n >= 3 && n <= 7) {
        word = next;
        break;
      }
    }
    if (!word) {
      const pool = c.pool().filter((item) => {
        const n = foldCode(item.es).length;
        return n >= 3 && n <= 7;
      });
      word = c.round(1, {
        speak: false,
        from: pool.length ? pool : undefined,
      }).target;
    }
    const folded = foldCode(word.es);
    secret = folded.slice(0, 7);
    lengthText =
      folded.length > 7
        ? "FIRST " + count[secret.length] + " LETTERS"
        : count[secret.length] + " LETTERS";
    positions[0] = 0;
    positions[1] = Math.floor(secret.length / 2);
    positions[2] = Math.max(0, secret.length - 1);
    captionLine = "CODE  ·  " + voice();
    callWord();
  }
  function reset(next: number, index: number, earned: boolean) {
    phase = next;
    roomIndex = index;
    room = stage[phase];
    x = from = room.start;
    entry = "";
    known.fill(0);
    keyboard.fill(0);
    probes.length = 0;
    seals = 0;
    status = "";
    charges = phase === 2 ? 4 : 5;
    steps = history = 0;
    solved = clueUsed = escaped = done = armed = attackOn = lastRed = false;
    armor = !!kit?.ward || earned;
    time =
      walk =
      leap =
      nextPursuit =
      recover =
      flash =
      cooldown =
      notice =
      hitZone =
        0;
    hunterWake = 0;
    animal = animalFrom = -1;
    warning = -1;
    warned = 0;
    volley = 2.55;
    version++;
    result = "none";
    ready = 0.48;
    cancel();
    setStatus();
    choose();
  }
  function harm(wrong: boolean, message: string) {
    if (cooldown > 0 && !wrong) return;
    cooldown = 1.16;
    flash = 0.65;
    lastRed = true;
    c.fx.burst(X(x), Y(x), "#ff4b86", 70);
    c.fx.burst(X(x), Y(x), "#ffd8ab", 41);
    tell(message);
    if (!wrong && armor) {
      armor = false;
      c.sfx("flip");
      tell("WARD SHATTERED");
    } else dispatch(wrong ? "wrong" : "hurt", x);
  }
  function probe() {
    if (done || solved || recover > 0) return;
    if (entry.length !== secret.length) {
      tell("Fill every letter slot");
      return;
    }
    if (probes.some((p) => p.text === entry)) {
      tell("Already tested. Try a new spelling");
      return;
    }
    const marks = grade(secret, entry);
    let greens = 0;
    for (let i = 0; i < entry.length; i++) {
      const k = alphabet.indexOf(entry[i]);
      if (k >= 0) keyboard[k] = Math.max(keyboard[k], marks[i] + 1);
      if (marks[i] === 2) {
        if (!known[i]) greens++;
        known[i] = 1;
      }
    }
    probes.push({ text: entry, result: marks });
    if (probes.length > 12) probes.shift();
    history = 0;
    if (entry === secret) {
      solved = true;
      armor = true;
      lastRed = false;
      flash = 0.57;
      call = false;
      version++;
      tell("CODE OPEN  ·  WARD RESTORED", 1.95);
      c.fx.burst(X(x), Y(x), "#a9ffe4", 81);
      c.fx.burst(X(x), Y(x), "#fff0b0", 41);
      c.sfx("win");
    } else {
      charges--;
      if (greens) {
        tell("NEW GREEN SLOT  ·  CHECK THE ARCHES");
        c.fx.burst(X(x), Y(x), inks[phase], 40);
        c.sfx("good");
      } else c.sfx("tick");
      if (charges <= 0) {
        charges = phase === 2 ? 4 : 5;
        recover = 0.75;
        harm(true, "VAULT STRIKE  ·  SAME CODE");
        callWord(false);
      }
    }
    entry = "";
    setStatus();
  }
  function key(k: string) {
    if (done || solved || recover > 0) return;
    if (k === "Backspace") {
      entry = entry.slice(0, -1);
      return;
    }
    if (k === "Enter") {
      probe();
      return;
    }
    if (
      k.length !== 1 ||
      !alphabet.includes(k) ||
      entry.length >= secret.length
    )
      return;
    entry += k;
    c.sfx("tick");
  }
  function lockReady(i: number) {
    const n = gate(i);
    return n < 0 || !!known[positions[n]];
  }
  function well(i: number, cautious: boolean) {
    return (
      inner(i) &&
      lockReady(i) &&
      (!cautious ||
        ((room.grid[i] !== "B" || shutterOpen(i)) &&
          !(warning >= 0 && seek(i) && !safeStone(i))))
    );
  }
  function direction(start: number, end: number, cautious: boolean) {
    if (start === end || !inner(end)) return -1;
    path.fill(-1);
    path[start] = start;
    trail[0] = start;
    let head = 0,
      tail = 1;
    while (head < tail && path[end] < 0) {
      const from = trail[head++];
      for (const d of dirOrder) {
        const to = neighbor(from, d);
        if (!well(to, cautious) || path[to] >= 0) continue;
        path[to] = from;
        trail[tail++] = to;
      }
    }
    if (path[end] < 0) return -1;
    let to = end;
    while (path[to] !== start) to = path[to];
    return to;
  }
  function freeToLeave() {
    return seals === 7 && solved;
  }
  function finish() {
    done = true;
    c.fx.burst(X(x), Y(x), inks[phase], 111);
    c.fx.burst(X(x), Y(x), "#fff0b2", 58);
    c.sfx("win");
    dispatch("strike", x);
  }
  function enter(i: number) {
    if (i < 0 || walk > 0 || !inner(i) || done) return;
    if (!lockReady(i)) {
      tell("Need green position " + count[positions[gate(i)] + 1]);
      return;
    }
    if (room.grid[i] === "B" && !shutterOpen(i)) {
      tell("Shutter down  ·  wait for the opening");
      return;
    }
    if (i === room.exit && !freeToLeave()) {
      tell(
        solved
          ? "Cross all three arches first"
          : "Finish the vault code and cross three arches",
      );
      return;
    }
    if (i === room.exit && phase === 2 && !escaped) {
      tell("Break the crest before using the exit");
      return;
    }
    steps++;
    from = x;
    x = i;
    walk = kit?.coins && kit.coins >= 5 ? 0.151 : 0.174;
    const n = gate(i);
    if (n >= 0 && !(seals & bit(n))) {
      seals |= bit(n);
      lastRed = false;
      flash = 0.32;
      c.fx.burst(X(i), Y(i), inks[phase], 65);
      c.sfx("win");
      tell("GREEN ARCH OPEN  ·  SEAL " + count[total()] + " / 3");
      setStatus();
    }
    if (!armed && i !== room.start) {
      armed = true;
      volley = time + 2.1;
    }
  }
  function attack(dt: number) {
    if (warning >= 0 && !attackOn) {
      warned -= dt;
      if (warned <= 0) {
        attackOn = true;
        hitZone = phase === 2 ? 0.42 : 0.31;
        c.sfx("pop");
      }
    }
    if (attackOn) {
      if (!safeStone(x) && seek(x))
        harm(false, "TONGUE STRIKE  ·  MOVE OFF THE MARKED LINE");
      hitZone -= dt;
      if (hitZone <= 0) {
        attackOn = false;
        warning = -1;
      }
    }
    if (warning < 0 && armed && time > volley) {
      axis = phase === 1 || (phase === 2 && steps % 2 === 0);
      warning = axis ? indexCol(x) : indexRow(x);
      warned = phase === 0 ? 1.15 : phase === 1 ? 1.08 : 0.99;
      volley = time + (phase === 2 ? 2.97 : 3.5);
      c.sfx("tick");
    }
    if (room.grid[x] === "B" && !shutterOpen(x) && walk === 0)
      harm(false, "SHUTTER STRIKE");
  }
  function pursuit(dt: number) {
    if (phase !== 2 || !freeToLeave()) return;
    if (!escaped) {
      escaped = true;
      // The broken crest opens the far lair rather than summoning the pursuer
      // in the exit corridor. The renewed ward gives a readable first escape.
      animalFrom = animal = room.lair;
      hunterWake = time + 1.47;
      nextPursuit = hunterWake;
      armor = true;
      c.fx.burst(X(x), Y(x), "#fff4ab", 95);
      tell("CREST BROKEN  ·  REACH THE EXIT", 2.7);
      c.sfx("win");
      return;
    }
    leap = Math.max(0, leap - dt);
    if (time < hunterWake) return;
    if (time >= nextPursuit) {
      nextPursuit = time + 0.48;
      const next = direction(animal, x, false);
      if (next >= 0) {
        animalFrom = animal;
        animal = next;
        leap = 0.24;
        c.fx.burst(X(animal), Y(animal) + 14, "#d39ef2", 10);
      }
    }
    if (animal === x && !leap) harm(false, "CHAMELEON CAUGHT UP");
  }
  let guideActive = false;
  function guide() {
    guideActive = true;
  }
  function navigate() {
    if (!solved && ready <= 0 && recover <= 0) {
      entry = secret;
      probe();
    }
    if (
      (warning >= 0 && seek(x) && !safeStone(x)) ||
      (room.grid[x] === "B" && shutterWarn(x))
    ) {
      for (const d of dirOrder) {
        const next = neighbor(x, d);
        if (well(next, true)) {
          enter(next);
          return;
        }
      }
    }
    let goal = room.exit;
    for (let i = 0; i < 3; i++)
      if (!(seals & bit(i))) {
        goal = room.seals[i];
        break;
      }
    const move = direction(x, goal, true);
    if (move >= 0) enter(move);
  }
  function step(dt: number) {
    if (done) return "none";
    time += dt;
    ready -= dt;
    recover = Math.max(0, recover - dt);
    flash = Math.max(0, flash - dt);
    cooldown = Math.max(0, cooldown - dt);
    notice = Math.max(0, notice - dt);
    hintTime = Math.max(0, hintTime - dt);
    walk = Math.max(0, walk - dt);
    if (fallback > 0 && (fallback -= dt) <= 0) caption = true;
    if (walk <= 0) {
      if (x === room.exit && freeToLeave()) finish();
      else if (guideActive) navigate();
      else if (requested) {
        enter(neighbor(x, requested));
        requested = undefined;
      } else if (dest >= 0) {
        const i = dest;
        dest = -1;
        enter(i);
      } else {
        for (const d of dirOrder)
          if (c.held(d)) {
            enter(neighbor(x, d));
            break;
          }
      }
    }
    if (!done) {
      attack(dt);
      pursuit(dt);
    }
    const out = result;
    result = "none";
    return out;
  }
  function cancel() {
    dest = -1;
    requested = undefined;
  }
  function raiseHint() {
    if (solved) {
      let target = room.exit;
      for (let i = 0; i < 3; i++)
        if (!(seals & bit(i))) {
          target = room.seals[i];
          break;
        }
      hintTile = direction(x, target, true);
      hintTime = 3;
      if (hintTile < 0) tell("Wait for a clear passage");
    } else if (!clueUsed && (kit?.replay || (kit?.coins && kit.coins >= 4))) {
      const i = known.indexOf(0);
      if (i >= 0 && i < secret.length) {
        known[i] = 1;
        clueUsed = true;
        tell("INHERITED CLUE  ·  SLOT " + count[i + 1], 2.3);
        c.assisted = true;
      }
    } else callWord(true);
  }
  function tileAt(p: Pt) {
    const a = Math.floor((p.x - 24) / 96);
    const b = Math.floor((p.y - 233.5) / 73);
    return a >= 0 && a < 7 && b >= 0 && b < 7 ? b * 7 + a : -1;
  }
  function down(p: Pt) {
    if (done) return;
    if (p.y >= 936 && solved) {
      raiseHint();
    } else if (p.y >= 936) {
      if (p.x < 160) key("Backspace");
      else if (p.x < 493) probe();
      else raiseHint();
    } else if (p.y >= 797 && solved) {
      const i = Math.floor((p.x - 22) / 170);
      if (i >= 0 && i < 4) requested = dirOrder[i];
    } else if (p.y >= 797) {
      const col = Math.floor((p.x - 18) / 76);
      const row = Math.floor((p.y - 797) / 46);
      if (row < 3 && col >= 0 && col < 9) key(alphabet[row * 9 + col]);
    } else if (p.y >= 746 && p.x >= 589 && probes.length > 2) {
      history = (history + 1) % (probes.length - 1);
    } else if (p.y < 169 && p.x >= 595) callWord(true);
    else {
      const i = tileAt(p);
      if (inner(i) && i !== x) {
        const near =
          Math.abs(indexCol(i) - indexCol(x)) +
          Math.abs(indexRow(i) - indexRow(x));
        if (near === 1) dest = i;
        else tell("Step to a neighboring floor tile");
      }
    }
  }
  function dir(d: Dir) {
    requested = d;
  }
  function listen(active: () => boolean) {
    if (typeof window === "undefined") return;
    function handle(event: KeyboardEvent) {
      if (!active() || event.ctrlKey || event.altKey || event.metaKey) return;
      const k = event.key.length === 1 ? foldCode(event.key) : event.key;
      if (
        k === "Backspace" ||
        k === "Enter" ||
        (k.length === 1 && alphabet.includes(k))
      ) {
        key(k);
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    window.addEventListener("keydown", handle, true);
    return () => window.removeEventListener("keydown", handle, true);
  }
  const murals: HTMLCanvasElement[] = [];
  function scenery(g: G) {
    g.fillStyle = dark[phase];
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < cells; i++) {
      const xx = X(i),
        yy = Y(i);
      if (!inner(i)) {
        slab(g, xx - 45, yy - 38, 90, 74, "#0b1029", 9);
        slab(g, xx - 44, yy - 36, 88, 58, stone[phase], 8);
        line(g, xx - 32, yy - 27, xx + 31, yy - 27, "#e5d2ff52", 3);
        if ((indexCol(i) + indexRow(i)) % 2) {
          line(g, xx - 13, yy + 13, xx - 13, yy - 18, "#090e25", 9);
          line(g, xx + 14, yy + 13, xx + 14, yy - 18, "#090e25", 9);
          oval(g, xx, yy - 14, 13, 6, "#050b22");
        }
      } else {
        slab(g, xx - 44, yy - 32, 88, 64, "#101d34", 8);
        line(g, xx - 34, yy + 22, xx + 32, yy + 22, "#b2b1dc47", 3);
        if (phase === 1)
          line(g, xx - 35, yy + 16, xx + 34, yy - 19, "#9cd3f350", 5);
        if (phase === 2) ring(g, xx, yy, 15 + (i % 5), "#e7a5f441", 3);
      }
    }
    if (phase === 0) {
      for (let i = 0; i < 7; i++)
        line(g, 67 + i * 97, 240, 67 + i * 97, 712, "#92f0c054", 4);
    } else if (phase === 1) {
      for (let i = 0; i < 6; i++)
        line(g, 52, 268 + i * 82, 662, 273 + i * 82, "#b1f3ff37", 3);
    } else {
      for (let i = 0; i < 5; i++)
        ring(g, 360, 486, 48 + i * 61, "#ed84ff30", 5);
    }
  }
  function face(g: G, xx: number, yy: number, scale: number, reduced: boolean) {
    const wave = reduced ? 0 : Math.sin(time * 5);
    g.save();
    g.translate(xx, yy);
    g.scale(scale, scale);
    oval(g, 3, 18, 46, 18, "#08132cab");
    ring(g, 28, 6, 22 + wave * 3, inks[phase], 7);
    oval(g, -3, 0, 32, 25, stone[phase]);
    oval(g, -21, -5, 19, 18, inks[phase]);
    oval(g, -17, -7, 9, 9, "#0d1c31");
    oval(g, -20, -10, 3, 4, "#fff1b2");
    g.fillStyle = inks[phase];
    g.beginPath();
    g.moveTo(-36, -14);
    g.lineTo(-18, -39);
    g.lineTo(-6, -20);
    g.lineTo(7, -29);
    g.lineTo(25, -12);
    g.closePath();
    g.fill();
    for (let i = 0; i < 4; i++) {
      const u = -8 + i * 12;
      line(g, u, 0, u + 4, 14 + wave * 3, "#f5d797", 5);
    }
    g.restore();
  }
  function paint(g: G, intro: boolean, over: boolean, reduced: boolean) {
    if (!murals[phase] && typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 1000;
      const layer = canvas.getContext("2d");
      if (layer) {
        scenery(layer);
        murals[phase] = canvas;
      }
    }
    if (murals[phase]) g.drawImage(murals[phase], 0, 0);
    else scenery(g);
    label(g, "CAMALEÓN DE LA MENTIRA", 344, 116, 19, inks[phase]);
    label(g, rooms[phase], 344, 144, 29);
    if (!escaped) face(g, 649, 118, 0.81, reduced);
    label(
      g,
      notice > 0
        ? note
        : caption && !solved
          ? captionLine
          : escaped
            ? "RUN TO THE OPEN EXIT"
            : solved
              ? chameleonOrders[phase]
              : "Probe letters. Green slots unlock the arches.",
      343,
      172,
      20,
    );
    const width = Math.min(74, 484 / secret.length);
    for (let i = 0; i < secret.length; i++) {
      const xx = 360 - (width * (secret.length - 1)) / 2 + i * width;
      slab(
        g,
        xx - width / 2 + 4,
        190,
        width - 8,
        39,
        known[i] ? "#376c64" : "#252c52",
        7,
      );
      label(
        g,
        entry[i] || (known[i] ? secret[i] : "·"),
        xx,
        209,
        27,
        known[i] ? "#b7ffce" : "#f3e7ff",
      );
    }
    if (!solved) label(g, lengthText, 113, 208, 13, "#cdeffa");
    if (!solved) {
      slab(g, 624, 143, 85, 40, "#5a497c", 9);
      label(g, "REPLAY", 665, 162, 14, "#fff1e4");
    }
    for (let i = 0; i < cells; i++) {
      if (!inner(i)) continue;
      const xx = X(i),
        yy = Y(i),
        tile = room.grid[i],
        n = gate(i);
      if (warning >= 0 && seek(i) && !safeStone(i)) {
        slab(
          g,
          xx - 42,
          yy - 29,
          84,
          58,
          attackOn ? "#aa2b60be" : "#99643c8c",
          6,
        );
        line(
          g,
          xx - 36,
          yy + 24,
          xx + 36,
          yy + 24,
          attackOn ? "#ff6499" : "#ffdb98",
          attackOn ? 8 : 3,
        );
        if (attackOn)
          line(
            g,
            axis ? xx : xx - 41,
            axis ? yy - 33 : yy,
            axis ? xx : xx + 41,
            axis ? yy + 33 : yy,
            "#ffadad",
            8,
          );
      }
      if (n >= 0) {
        const open = lockReady(i);
        slab(g, xx - 32, yy - 29, 64, 58, open ? "#2b735d" : "#4d3655", 9);
        line(
          g,
          xx - 26,
          yy + 20,
          xx - 26,
          yy - 18,
          open ? "#adffd7" : "#daacdc",
          6,
        );
        line(
          g,
          xx + 26,
          yy + 20,
          xx + 26,
          yy - 18,
          open ? "#adffd7" : "#daacdc",
          6,
        );
        label(
          g,
          open ? secret[positions[n]] : count[positions[n] + 1],
          xx,
          yy - 3,
          24,
          open ? "#dbffe5" : "#f1d7fa",
        );
        if (seals & bit(n)) oval(g, xx, yy + 18, 6, 4, "#ddffb2");
      }
      if (tile === "B") {
        slab(
          g,
          xx - 39,
          yy - 29,
          78,
          58,
          shutterOpen(i) ? "#285664" : "#562f54",
          7,
        );
        for (let bar = -2; bar <= 2; bar++) {
          line(
            g,
            xx + bar * 14,
            yy - 25,
            xx + bar * 14,
            yy + (shutterOpen(i) ? -10 : 25),
            shutterWarn(i) ? "#ffd486" : "#aad7df",
            5,
          );
        }
        label(g, shutterOpen(i) ? "OPEN" : "WAIT", xx, yy + 11, 14);
      }
      if (i === room.lair) {
        oval(g, xx, yy - 9, 26, 24, "#190e38");
        ring(g, xx, yy - 9, 27, "#e794f2", 4);
        label(g, "LAIR", xx, yy + 14, 14, "#f6c8ff");
      }
      if (i === room.exit) {
        const open = freeToLeave();
        slab(g, xx - 31, yy - 35, 62, 62, open ? "#2b715f" : "#382a4e", 9);
        ring(g, xx, yy - 3, 20, open ? "#caffb5" : "#9c91bc", 4);
        label(g, "EXIT", xx, yy + 19, 13, "#fff2e7");
      }
      if (hintTime && i === hintTile) ring(g, xx, yy, 36, "#bafff4", 5);
    }
    if (animal >= 0) {
      const t = leap / 0.24;
      face(
        g,
        X(animal) + (X(animalFrom) - X(animal)) * t,
        Y(animal) + (Y(animalFrom) - Y(animal)) * t,
        0.81,
        reduced,
      );
    }
    const u = walk / (kit?.coins && kit.coins >= 5 ? 0.151 : 0.174);
    const xx = X(x) + (X(from) - X(x)) * u;
    const yy = Y(x) + 16 + (Y(from) - Y(x)) * u;
    g.save();
    g.translate(xx, yy);
    g.scale(0.59, 0.59);
    runner(g, 0, 0, walk > 0 ? time : 0, "#8ae4d8");
    g.restore();
    if (armor || cooldown > 0)
      ring(g, xx, yy - 22, 24, "#bbfff28f", armor ? 3 : 2);
    glass(g, 21, 747, 678, 44, "#243552", 8);
    const first = Math.max(0, probes.length - 2 - history);
    for (let j = 0; j < 2; j++) {
      const p = probes[first + j];
      if (!p) continue;
      for (let i = 0; i < p.text.length; i++) {
        const lx = 50 + j * 276 + i * 35;
        slab(g, lx - 14, 752, 29, 33, gradeColors[p.result[i]], 4);
        label(g, p.text[i], lx, 768, 19, "#101830");
      }
    }
    if (!probes.length)
      label(g, "GREEN · HERE     YELLOW · ELSEWHERE", 300, 768, 18, "#ffedb8");
    if (probes.length > 2) label(g, "HISTORY", 640, 769, 15, "#e6efff");
    if (solved) {
      for (let i = 0; i < 4; i++) {
        const left = 22 + 170 * i;
        glass(g, left, 806, 158, 104, "#334b6a", 16);
        label(g, arrows[i], left + 79, 858, 38, "#e7ecff");
      }
      slab(g, 517, 940, 184, 35, "#454670", 8);
      label(g, "NEXT STEP", 608, 958, 19);
    } else {
      for (let k = 0; k < alphabet.length; k++) {
        const kx = 19 + (k % 9) * 76;
        const ky = 798 + Math.floor(k / 9) * 46;
        const rating = keyboard[k];
        slab(
          g,
          kx,
          ky,
          71,
          41,
          rating ? gradeColors[rating - 1] : "#3b4d70",
          7,
        );
        label(
          g,
          alphabet[k],
          kx + 34,
          ky + 20,
          24,
          rating ? "#11182c" : "#fff1e2",
        );
      }
      slab(g, 18, 940, 124, 35, "#53436c", 8);
      slab(g, 161, 940, 329, 35, "#2e645c", 8);
      slab(g, 497, 940, 205, 35, "#454670", 8);
      label(g, "ERASE", 78, 958, 20);
      label(g, "TEST CODE", 321, 958, 20);
      label(g, "CLUE", 600, 958, 19);
    }
    label(g, status, 360, 988, 15, "#e3f4ec");
    if (flash > 0 && !reduced) {
      g.globalAlpha = flash * 0.19;
      g.fillStyle = lastRed ? "#ff547f" : "#fff0b5";
      g.fillRect(22, 240, 680, 567);
      g.globalAlpha = 1;
    }
    if (intro || over) {
      slab(g, 39, 451, 643, 133, "#15192de9", 18);
      label(
        g,
        over ? "THE CREST IS BROKEN" : rooms[phase],
        360,
        495,
        37,
        inks[phase],
      );
      label(
        g,
        over ? "The way out is clear" : chameleonOrders[phase],
        360,
        549,
        22,
      );
    }
  }
  return {
    reset,
    carry,
    step,
    paint,
    down,
    dir,
    act: probe,
    hint: raiseHint,
    listen,
    guide,
    cancel,
    remember: stock.remember,
    takeCall: () => {
      const had = call;
      call = false;
      return had;
    },
    word: voice,
    version: () => version,
    acknowledge,
    mark: () => hit,
    gap: () =>
      escaped ? "Escape the keep" : "Green slots open physical arches",
    debug: () => ({
      phase,
      time,
      x,
      steps,
      walk,
      entry,
      secret,
      word: voice(),
      en: word?.en,
      positions: Array.from(positions),
      known: Array.from(known),
      probes: probes.map((p) => ({ ...p })),
      seals,
      solved,
      charges,
      clueUsed,
      armor,
      warning,
      warned,
      axis,
      attackOn,
      animal,
      escaped,
      done,
      ready,
      recover,
      caption,
      version,
      grid: room.grid,
      start: room.start,
      exit: room.exit,
      gates: room.seals,
      shutters: [...room.grid].flatMap((tile, i) =>
        tile === "B" ? [{ i, open: shutterOpen(i) }] : [],
      ),
    }),
  };
}
