import { templeEscape } from "./templeEscape";
import { statueFloor, neighbor, floorX, floorY } from "./statueFloor";
import type { GameCtx, Scene, Pt, Session } from "../engine";
import type { Word } from "../words";
import { clamp, person, type Look } from "../draw";
import { T } from "../spoken";
import { stageIndex, onSurge } from "./review";
import { onBoardInterrupt } from "./interrupt";
import { setPiece } from "./scenery";
import { horizon } from "./horizons";
import { glass, line, oval, ring, slab, type G } from "./field";
import { templeRoutes } from "./templeRoutes";
import {
  templeDeck,
  powerWords,
  chambers,
  chamberCall,
  letters,
  letterName,
  countNames,
  vowel,
} from "./templeDeck";

const gold = "#ffda72",
  white = "#fff4dc",
  mint = "#76ffdc",
  fire = "#ff7957",
  ink = "#171931";
const rooms = [
  "Pórtico",
  "Cisterna",
  "Cantera",
  "Campanario",
  "Espejos",
  "Catacumbas",
  "Puentes",
  "Glaciar",
  "Torre",
  "Santuario",
];
const palette = [
  "#985735",
  "#27738e",
  "#85586e",
  "#847136",
  "#515ba1",
  "#3f406c",
  "#9d512b",
  "#267f99",
  "#932f37",
  "#60409b",
];
const accents = [
  "#ffbc55",
  "#92e2ff",
  "#f9a78b",
  "#ffe688",
  "#8cf4ff",
  "#c9a4ff",
  "#ff9966",
  "#86f3ff",
  "#ff715b",
  "#ffbaf2",
];
const floor = 820,
  door = 360;
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 24,
  color = white,
  max = 650,
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.fillText(s, x, y, max);
}
type Stone = {
  x: number;
  y: number;
  base: number;
  ch: string;
  used: boolean;
  heavy: boolean;
  spawn: number;
  drop: number;
  track: number;
  slide: number;
};
function runner() {
  return { x: 360, y: floor, vy: 0, vx: 0, ground: true, stand: -1, face: 1 };
}
const spellTip: Record<string, string> = {
  agua: "Float on the water",
  fuego: "Light the torches • dodge the jets",
  puente: "Cross the bridge with two light letters",
  luz: "Keep dark rooms lit",
  llave: "Open the vault • +4",
  hielo: "Slide on ice",
  viento: "Run with the wind",
  roca: "Stone armor • block one trap",
  sol: "Deliver in sunlight • +2",
  luna: "Float down • slow the rising tide",
};
type TempleContext = GameCtx & { say(text: string, side?: -1 | 1): void };
export function temple(c: TempleContext, look: Look): Scene {
  const chapter = stageIndex(c),
    level = chapter + 1,
    deck = templeDeck(c, level),
    back = setPiece("deletrea");
  const route = templeRoutes[chapter];
  const [ropeX, ropeY] = route.rope;
  let ropeIntent = false, ropeThrow = false, ropePrize = false, ropeFlash = 0;
  const players = [runner(), runner()];
  let active = 0,
    p = players[0],
    relay = false,
    lobby = false,
    started = false,
    finished = false;
  let w: Word,
    word = "",
    parts: string[] = [],
    part = 0,
    filled = 0,
    start = 0,
    end = 0;
  let stage = 0,
    time = 0,
    roomTime = 0,
    spent = 0,
    par = 0,
    pressure = 0,
    boost = 0,
    grace = 0,
    invincible = 0,
    rest = 0;
  let mistakes = 0,
    hits = 0,
    streak = 0,
    relics = 0,
    gems = 0,
    rank = 0,
    perfect = false;
  let spell = "",
    armor = false,
    breaks = 0,
    sun = 0,
    sunCoins = 0,
    sunFront = 0,
    gliding = false,
    echoLock = 0,
    vault = false,
    vaultOpen = false,
    shortcut = false,
    gem = false,
    lit = false;
  let boss = false,
    statues = false,
    ice = false,
    shaft = false,
    water = false,
    night = false,
    bridge = false;
  let echo = -1,
    echoTime = 0,
    breathe = 0,
    aim = 0,
    breath = 0,
    cracks = 0;
  // Picking up the first block arms the trap. A second block shares
  // the timer, so packing two makes a faster but riskier crossing.
  let fuse = 0,
    fuseMax = 0,
    rune = 0,
    sprung = false,
    seals = 0,
    flashSeal = 0;
  const runes = ["↓  caída", "↑  marea", "●  roca"];
  function armSeal() {
    if (parts.length < 2 || statues || fuse > 0) return;
    fuseMax = 3.85 - chapter * 0.12 + (tiles[cargo].heavy ? 0.7 : 0);
    fuse = fuseMax;
    c.sfx("tick");
  }
  function tickSeal(dt: number) {
    flashSeal = Math.max(0, flashSeal - dt);
    if (cargo < 0) {
      fuse = 0;
      return;
    }
    if (fuse <= 0) return;
    const before = fuse;
    fuse = Math.max(
      0,
      fuse -
        dt * (tiles[cargo].ch !== expected() ? 1.7 : packed >= 0 ? 1.24 : 1),
    );
    if (before > 1.15 && fuse <= 1.15) c.say(T.templeHurry);
    if (fuse > 0) return;
    sprung = true;
    flashSeal = 0.72;
    shake = 0.4;
    c.sfx("bad");
    c.fx.burst(p.x, p.y - 60, fire, 42);
    if (rune === 0) {
      for (const t of tiles)
        if (!t.used) {
          t.drop = 1.35;
          c.fx.burst(t.x, t.y, bronze, 10);
        }
      p.stand = -1;
      p.ground = false;
      p.vy = 215;
    } else if (rune === 1) {
      pressure = Math.min(1, pressure + 0.25);
      tide -= 62;
    } else {
      stoneX = Math.max(0, p.x - 145);
      stoneY = floor - 45;
      chaser = p.x > 360 ? 665 : 55;
    }
  }
  let hazard = 0,
    trapIndex = 0,
    chaser = -1,
    slam = 0,
    caught = -1,
    captures = 0,
    mimic = -1,
    mx = 0,
    my = 0,
    eject = 0,
    wrong = "",
    shake = 0,
    tide = 884;
  let wait = 0,
    exit = 0,
    scroll = 0,
    call = "",
    callIn = 0,
    warning = 0,
    bonusTime = 0;
  let target = -1,
    cargo = -1,
    packed = -1,
    pairIntroduced = false,
    intercepted = 0,
    volley = -1,
    home = false,
    launch = 0,
    tx = 0,
    ty = 0,
    drop = 0,
    charge = 0,
    charging = false,
    walking = 0,
    go = -1;
  let status = "",
    notice = 0;
  let stoneX = -60,
    stoneY = floor,
    slack = 0,
    patrol = 0,
    guardDir = 1;
  let speech = 0,
    clue = 0,
    stationary = 0;
  let chamberSpeechIn = 0,
    chamberCue = 0;
  const tiles: Stone[] = [];
  const role = (ch: string) => (vowel(ch) ? 0 : 1);
  const expected = () => word[filled] || "";
  const over = () => c.over || finished;
  function saySoon(text: string, delay: number) {
    call = text;
    callIn = delay;
  }
  function sayChamber() {
    chamberSpeechIn = 0;
    if (echo >= 0 || chase || exit > 0 || wait > 0 || parts.length < 2) return;
    const chunk = chamberCall(parts[part]);
    if (!chunk) {
      c.say(w.es);
      return;
    }
    const cue = ++chamberCue;
    const room = part;
    const target = w;
    const valid = () =>
      cue === chamberCue &&
      w === target &&
      part === room &&
      !lobby &&
      !over() &&
      !chase &&
      echo < 0 &&
      exit <= 0 &&
      wait <= 0;
    (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
      chunk,
      () => {},
      valid,
    );
  }
  function tell(s: string, t = 1.35) {
    status = s;
    notice = t;
  }
  function resetMotion() {
    holding = -1;
    charging = false;
    charge = walking = 0;
    go = -1;
    ropeIntent = false;
  }
  const off = onBoardInterrupt(c, resetMotion);
  function resetPosition() {
    for (const a of players) Object.assign(a, runner());
    if (relay) {
      players[0].x = 315;
      players[1].x = 405;
    }
    p = players[active];
    resetMotion();
    target = cargo = packed = volley = -1;
    home = false;
    drop = launch = 0;
  }
  const court = statueFloor();
  let pilgrim = 0,
    selected = -1,
    holding = -1,
    originX = 0,
    originY = 0,
    stepTo = -1,
    loaded = -1,
    landing = -1,
    pushStep = 1,
    alarm = 0,
    roll = 0,
    resets = 0,
    cleanFloor = true,
    grip = 0;
  function placeStone(i: number, cell: number) {
    const t = tiles[i];
    t.track = cell;
    t.x = floorX(cell);
    t.y = floorY(cell) + 22;
    t.slide = 0;
    if (!t.used) court.put(cell, i);
  }
  function resetFloor() {
    court.reset(2 + ((chapter + part + stage + (stage >> 2)) % 4));
    for (let i = 0; i < tiles.length; i++) placeStone(i, 10 + i * 8);
    pilgrim = 9;
    for (let j = 0; j < players.length; j++) {
      players[j].x = floorX(pilgrim);
      players[j].y = floorY(pilgrim) + 22;
    }
    selected = holding = loaded = stepTo = -1;
    alarm = 0;
    roll = 4.8;
    grip = 0;
  }
  function busy() {
    return loaded >= 0 || stepTo >= 0 || court.length > 0;
  }
  function request(i: number, step: number) {
    if (busy() || i < 0 || tiles[i].used) return;
    const t = tiles[i];
    if (relay && role(t.ch) !== active) {
      tell(
        "P" +
          (role(t.ch) + 1) +
          " • " +
          (role(t.ch) ? T.templeConsonant : T.templeVowel),
      );
      return;
    }
    selected = i;
    const end = court.end(t.track, step, ice);
    if (end === t.track || !court.walk(pilgrim, neighbor(t.track, -step))) {
      tell("Blocked • push from another side", 0.8);
      c.sfx("tick");
      return;
    }
    loaded = i;
    landing = end;
    pushStep = step;
    holding = -1;
    t.slide = 0.17 + 0.039 * Math.abs((end - t.track) / step);
    c.sfx("flip");
  }
  function stepOnFloor(step: number) {
    if (busy()) return;
    if (selected >= 0) {
      request(selected, step);
      return;
    }
    const n = neighbor(pilgrim, step),
      i = court.at(n);
    if (i >= 0) {
      request(i, step);
      return;
    }
    court.walk(pilgrim, n);
  }
  function boardDown(x: number, y: number) {
    if (y >= 866) {
      if (x >= 580) {
        if (busy()) return;
        resetFloor();
        cleanFloor = false;
        pressure = Math.min(0.95, pressure + 0.04);
        tell("↺  •  " + w.es);
        c.sfx("tick");
        return;
      }
      stepOnFloor(x < 145 ? -1 : x < 290 ? 1 : x < 435 ? -8 : 8);
      return;
    }
    if (busy() || y < 515) return;
    const col = clamp(Math.round((x - 52) / 86), 0, 7),
      row = clamp(Math.round((y - 537) / 41), 0, 7);
    const cell = col + 8 * row;
    holding = court.at(cell);
    originX = x;
    originY = y;
    if (holding >= 0) {
      selected = holding;
      return;
    }
    if (selected >= 0) {
      const from = tiles[selected].track;
      if (from >> 3 === row || from % 8 === col) {
        request(
          selected,
          from % 8 === col ? (cell > from ? 8 : -8) : cell > from ? 1 : -1,
        );
        return;
      }
    }
    selected = -1;
    court.walk(pilgrim, cell);
  }
  function boardUp(a: Pt) {
    const i = holding;
    holding = -1;
    if (i < 0 || busy() || over() || exit > 0 || wait > 0) return;
    const dx = a.x - originX,
      dy = a.y - originY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 17) {
      request(
        i,
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : dy > 0 ? 8 : -8,
      );
    } else c.sfx("tick");
  }
  function pushes(dt: number) {
    patrol += dt * guardDir * (61 + 4 * chapter);
    if (patrol < 531 || patrol > 831) {
      guardDir *= -1;
      patrol = clamp(patrol, 532, 830);
    }
    grip -= dt;
    if (stepTo < 0 && court.length) stepTo = court.next();
    if (stepTo >= 0) {
      const x = floorX(stepTo),
        y = floorY(stepTo) + 22;
      p.face = x >= p.x ? 1 : -1;
      p.x += clamp(x - p.x, -960 * dt, 960 * dt);
      p.y += clamp(y - p.y, -610 * dt, 610 * dt);
      if (p.x === x && p.y === y) {
        pilgrim = stepTo;
        stepTo = -1;
      }
    } else if (loaded >= 0) {
      const i = loaded,
        t = tiles[i],
        r = Math.min(1, dt / t.slide);
      t.slide = Math.max(0, t.slide - dt);
      t.x += (floorX(landing) - t.x) * r;
      t.y += (floorY(landing) + 22 - t.y) * r;
      p.face = pushStep === -1 ? -1 : 1;
      p.x += (floorX(t.track) - p.x) * r;
      p.y += (floorY(t.track) + 22 - p.y) * r;
      if (!t.slide) {
        pilgrim = t.track;
        court.put(pilgrim, -1);
        loaded = -1;
        if (landing === court.gate) {
          selected = -1;
          c.fx.burst(t.x, t.y - 20, t.ch === expected() ? mint : fire, 32);
          if (t.ch !== expected()) {
            // Preserve the accepted letters even on a failed delivery.
            deposit(t);
            resetFloor();
            cleanFloor = false;
          } else {
            t.track = landing;
            if (cleanFloor && filled + 1 === end) {
              c.extraCoins += 2;
              c.fx.popup(540, 600, "★  +2", gold);
              c.fx.burst(480, 580, gold, 42);
              boost = Math.max(boost, 2.4);
            }
            deposit(t);
          }
          return;
        }
        placeStone(i, landing);
        c.fx.burst(t.x, t.y, ice ? "#97faff" : gold, 5);
        c.sfx("tick");
      }
    }
    // A red warning precedes a catch. Return just the last moved stone
    // to a free starting square, never erase the completed letters.
    if (
      grip <= 0 &&
      boost <= 0 &&
      Math.abs(p.x - floorX(5)) < 52 &&
      Math.abs(p.y - 22 - patrol) < 59
    ) {
      alarm += dt;
      if (alarm > 0.55 && !busy()) {
        let i = selected;
        if (i < 0 || tiles[i].used || tiles[i].track % 8 === 2) {
          i = -1;
          for (let j = 0; j < tiles.length; j++)
            if (!tiles[j].used && tiles[j].track % 8 !== 2) {
              i = j;
              break;
            }
        }
        if (i >= 0) {
          for (let k = 0; k < 6; k++) {
            const n = 10 + ((i + k) % 6) * 8;
            if (court.at(n) >= 0 || n === pilgrim) continue;
            const t = tiles[i];
            court.put(t.track, -1);
            c.fx.burst(t.x, t.y, fire, 27);
            placeStone(i, n);
            pressure += 0.03;
            grip = 3;
            resets++;
            cleanFloor = false;
            holding = -1;
            c.sfx("bad");
            c.say(letterName(expected()));
            tell("¡Guardián!  ↺");
            break;
          }
        }
        alarm = 0;
      }
    } else alarm = 0;
    if (!ice && (roll -= dt) <= 0 && !busy() && holding < 0) {
      roll = 4.8;
      for (let j = 0; j < tiles.length; j++) {
        const t = tiles[j],
          n = t.track - 1;
        // Stop at the staging strip. One open column is required behind a turned stone.
        if (t.used || t.track % 8 < 5 || court.at(n) >= 0 || n === pilgrim)
          continue;
        court.put(t.track, -1);
        placeStone(j, n);
        c.sfx("tick");
      }
    }
  }
  function arrange() {
    tiles.length = 0;
    const chars = word.slice(start, end).split("");
    const extra = Math.min(6 - chars.length, 1 + Math.floor(chapter / 4));
    for (let i = 0; i < extra; i++) {
      let fake = "rnsalt"[deck.random(6)];
      if (chars.includes(fake))
        fake = "zqxkp".split("").find((ch) => !chars.includes(ch)) ?? "ñ";
      chars.push(fake);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = deck.random(i + 1);
      const a = chars[i];
      chars[i] = chars[j];
      chars[j] = a;
    }
    const high = deck.random(2);
    for (let i = 0; i < chars.length; i++) {
      const x = 74 + (i * 572) / (chars.length - 1);
      const slot = high ? chars.length - i - 1 : i;
      const ledge = route.shelves[slot % route.shelves.length];
      const y = statues ? 567 + (i * 251) / (chars.length - 1)
        : boss ? 714 : shaft ? Math.min(708, ledge) : ledge;
      tiles.push({
        x: statues ? 193 : x,
        y,
        base: y,
        ch: chars[i],
        used: false,
        heavy: bridge && (i === high || "mñwqr".includes(chars[i])),
        spawn: boss ? 0.16 + i * 0.077 : 0,
        drop: 0,
        track: 0,
        slide: 0,
      });
    }
    // The first bridge offers a legal double load and a contrasting
    // heavy carving even when the deck shuffles all the light tiles away.
    if (
      bridge &&
      !statues &&
      !boss &&
      !pairIntroduced &&
      end - start >= 2 &&
      tiles.length >= 3
    ) {
      const first = tiles.findIndex((t) => t.ch === word[start]);
      const second = tiles.findIndex(
        (t, i) => i !== first && t.ch === word[start + 1],
      );
      if (first >= 0 && second >= 0) {
        pairIntroduced = true;
        tiles[first].heavy = tiles[second].heavy = false;
        const other = tiles.findIndex((_, i) => i !== first && i !== second);
        tiles[other].heavy = true;
      }
    }
    trapIndex = deck.random(tiles.length);
  }
  function chamber() {
    roomTime = 0;
    hazard = 0;
    shake = 0;
    trapIndex = 0;
    echoTime = 0;
    patrol = 620;
    guardDir = -1;
    start = filled;
    end = filled + parts[part].length;
    fuse = flashSeal = 0;
    sprung = false;
    rune = (parts[part].charCodeAt(0) + parts[part].length + part) % 3;
    const kind = (stage + chapter + part) % 7;
    statues = !boss && chapter >= 2 && stage % 4 === 3;
    ice =
      spell === "hielo" ||
      (statues && (part + chapter + stage + (stage >> 2)) % 2 === 0);
    shaft = !boss && !statues && (kind === 3 || chapter === 3 || chapter === 8);
    water = spell === "agua" || (!boss && !statues && kind === 1);
    night = spell !== "sol" && !lit && !boss && (kind === 5 || chapter === 5);
    bridge =
      !boss && !statues && (spell === "puente" || kind === 2 || chapter === 6);
    echo =
      !boss &&
      !statues &&
      chapter >= 1 &&
      (kind === 4 || chapter === 4) &&
      part === 0
        ? deck.random(2)
        : -1;
    slack = 0;
    mimic = -1;
    // The guardian follows the player through the syllables of one word.
    if (!part) chaser = -1;
    else if (chaser >= 0) chaser = chaser < 360 ? 24 : 696;
    wrong = "";
    eject = 0;
    clue = 0;
    call = "";
    chamberSpeechIn = 0;
    chamberCue++;
    speech = 0;
    resetPosition();
    arrange();
    if (statues) {
      resetFloor();
      cleanFloor = true;
    }
    roomTime = 0;
    if (part > 0) {
      scroll = 0.32;
      // A new ledge layout must provide the full attack telegraph.
      invincible = Math.max(invincible, 1.15);
      breathe = 0;
      aim = p.x;
    }
    if (echo >= 0) {
      c.say(T.templeEcho);
      echoTime = 1;
    } else {
      if (parts.length > 1) chamberSpeechIn = part === 0 ? 1.27 : 0.24;
      if (statues) saySoon(letterName(expected()), 1);
    }
    if (shaft) tell("↑ arriba    •    ↓ abajo");
  }
  let chase: ReturnType<typeof templeEscape> | undefined;
  const canRun = () => !relay && !deck.daily() && !boss && stage + 2 < c.goal;
  function spawn(hard = false, run = false) {
    chase = undefined;
    slam = 0;
    caught = -1;
    stage = c.progress;
    ropeIntent = ropeThrow = ropePrize = gem = false;
    ropeFlash = 0;
    vault = hard;
    started = stage > 0 || deck.daily();
    boss = stage === c.goal - 1;
    w = deck.select(stage, hard);
    word = letters(w);
    parts = chambers(word);
    seals = 0;
    part = 0;
    filled = 0;
    tide = 884;
    time =
      spent =
      pressure =
      warning =
      mistakes =
      hits =
      cracks =
      exit =
      wait =
        0;
    breathe = 0;
    breath = 0;
    rest = 0;
    aim = 360;
    stoneX = -60;
    stoneY = floor;
    vaultOpen = false;
    armor = spell === "roca";
    sun = spell === "sol" ? 2.4 : 0;
    sunFront = 0;
    gliding = false;
    echoLock = 0;
    invincible = 1.4;
    grace = 1.2;
    perfect = false;
    rank = 0;
    if (run) {
      resetPosition();
      echo = -1;
      statues = false;
      call = "";
      chamberSpeechIn = 0;
      chamberCue++;
      chaser = -1;
      start = 0;
      end = word.length;
      chase = templeEscape(
        c,
        look,
        word,
        chapter,
        spell,
        label,
        () => {
          const old = hits;
          lose(229, 670);
          return hits !== old;
        },
        () => {
          mistakes++;
          streak = 0;
          c.answer(false, 229, 650, w);
          invincible = 2.4;
        },
        () => {
          filled++;
        },
        award,
      );
    } else chamber();
    par = run
      ? word.length * 4.4 + 2
      : 3.3 + word.length * (statues ? (ice ? 3.3 : 5) : 2.05) + (hard ? 1 : 0);
    c.setPrompt({
      say: w.es,
      es: level <= 2 || stage === 0 ? w.es : w.en,
      en: run
        ? "Slide under gates • jump to high letters"
        : boss
          ? "Throw the letters at the stone face"
          : statues
            ? "Swipe a letter to the green gate • ↺ resets"
            : "Jump to a letter • return to the gate",
    });
    c.say(w.es);
  }
  c.manualEnd = true;
  spawn();
  onSurge(c, () => {
    boost = 7;
    pressure = 0;
    stoneX = -60;
    invincible = 3;
    clue = 3;
    chaser = -1;
    lightUp();
  });
  function lightUp() {
    bonusTime = 3;
  }
  function lose(x: number, y: number, fork = false) {
    if (exit > 0 || over() || (!fork && (invincible > 0 || boost > 0))) return;
    // Stone withstands a physical impact. A rejected letter or a deliberate
    // wrong fork still carries its own cost and never consumes the armor.
    if (armor && !fork) {
      armor = false;
      breaks++;
      invincible = 2;
      stoneX = -160;
      chaser = -1;
      shake = 0.38;
      pressure = Math.max(0, pressure - 0.22);
      c.fx.burst(x, y - 32, "#9fe6ff", 65);
      c.fx.burst(x, y - 32, gold, 28);
      c.sfx("win");
      tell("roca  •  Impact blocked", 1.6);
      return;
    }
    hits++;
    c.hurt(x, y);
    invincible = 2.6;
    shake = 0.45;
    c.fx.burst(x, y, fire, 32);
    pressure = Math.max(0, pressure - 0.32);
    stoneX = -60;
    // A hit gives breathing room but the gate still has a pursuer to catch.
    if (chaser >= 0) chaser = p.x > 360 ? 24 : 696;
    tell("−1   •   ¡Cuidado!", 1.3);
  }
  function award() {
    perfect = !mistakes && !hits;
    streak = perfect ? streak + 1 : 0;
    const fast = spent <= par;
    rank = perfect && (fast || gem) ? 2 : mistakes + hits < 2 ? 1 : 0;
    const reward = 1 + rank + (vault ? 5 : 0) + (fast ? 1 : 0) + (gem ? 2 : 0);
    if (fast) relics++;
    c.extraCoins += reward;
    if (vault) gems += 3;
    vaultOpen = !boss && !deck.daily() && (rank === 2 || relics >= 2);
    shortcut = perfect;
    if (perfect) {
      boost = Math.max(boost, 3);
      c.say(T.templePerfect);
      saySoon(countNames[streak - 1] || T.pairExcellent, 0.82);
    } else c.say(w.es);
    spell =
      powerWords.find(
        (k) => word === k || word === "la" + k || word === "el" + k,
      ) || "";
    if (spell === "luz" || spell === "fuego") lit = true;
    if (spell === "llave") {
      c.extraCoins += 4;
      vaultOpen = !deck.daily() && !boss;
    }
    if (spell === "viento" || spell === "fuego") boost = Math.max(boost, 4);
    if (chaser >= 0) {
      caught = clamp(chaser, 88, 632);
      chaser = -1;
      mimic = -1;
      slam = 0.78;
    }
    if (boss) {
      c.fx.burst(360, 388, fire, 54);
      c.fx.burst(320, 417, gold, 50);
    }
    c.fx.confetti(720);
    c.sfx("win");
    // Strike the hinge, leaving the grade and the next-room power readable.
    c.answer(true, 97, 440, w);
    if (boss) deck.finish();
    exit = boss ? 2.4 : 2.8;
    tell("+" + reward, 1.5);
  }
  function reject(t: Stone) {
    mistakes++;
    streak = 0;
    wrong = t.ch;
    eject = 0.7;
    guardDir = 1;
    chaser = p.x > 360 ? 22 : 698;
    mimic = tiles.indexOf(t);
    mx = door;
    my = 428;
    shake = 0.4;
    c.answer(false, t.x, t.y, w);
    invincible = 2.4;
    pressure = Math.min(0.82, pressure + 0.085);
    if (boss && filled > start) {
      filled--;
      cracks = Math.max(0, cracks - 1);
      const previous = tiles.find((a) => a.used && a.ch === expected());
      if (previous) previous.used = false;
    }
    c.fx.burst(360, 425, fire, 42);
    c.sfx("bad");
    tell("↩   " + w.es + "   •   " + w.en, 2);
    saySoon(letterName(expected()), 1.05);
  }
  function awardRope() {
    ropePrize = gem = true;
    ropeFlash = 1.65;
    gems++;
    c.extraCoins += level === 5 ? 4 : 2;
    switch (level) {
      case 2: lit = true; night = false; break;
      case 3: armor = true; break;
      case 4: boost = Math.max(boost, 5); break;
      case 6: chaser = -1; break;
      case 7: pressure = Math.max(0, pressure - 0.45); break;
      case 8: invincible = Math.max(invincible, 5); break;
      case 9: hazard = pressure = 0; tide = 884; break;
      case 10:
        if (c.lives < ((c as Session).maxLives ?? 3)) {
          c.lives++;
          (c as Session).pushHud?.();
        } else armor = true;
        break;
    }
    c.fx.burst(ropeX, ropeY - 38, gold, 54);
    c.fx.burst(door, 427, mint, 33);
    c.sfx("win");
  }
  function deposit(t: Stone) {
    const deliveredOnRope = ropeThrow;
    ropeThrow = false;
    const intact = fuse > 0 && !sprung;
    fuse = 0;
    const second = packed;
    cargo = target = packed = -1;
    home = false;
    launch = 0;
    rest = 0.1;
    if (t.ch !== expected()) {
      sprung = true;
      reject(t);
      return;
    }
    if (deliveredOnRope && !ropePrize) awardRope();
    if (spell === "sol") {
      // Earn the pulse once for each new slot. A boss repair cannot farm it.
      if (sun > 0 && filled >= sunFront) {
        c.extraCoins += 2;
        sunCoins += 2;
        c.fx.burst(door, 417, gold, 44);
        c.fx.popup(door, 395, "sol +2", gold);
      }
      sunFront = Math.max(sunFront, filled + 1);
      sun = 2.4;
    }
    t.used = true;
    filled++;
    // Leave time to move out of the gate jet after a successful throw.
    invincible = Math.max(invincible, 0.82);
    cracks++;
    pressure = Math.max(0, pressure - 0.047);
    stoneX = Math.max(-60, stoneX - 57);
    c.fx.burst(360, 431, boss ? fire : mint, boss ? 42 : 19);
    c.sfx("good");
    if (filled === end && intact) {
      seals++;
      c.extraCoins++;
      c.fx.burst(360, 390, gold, 40);
      c.fx.popup(360, 385, "◆ +1", gold);
    }
    if (filled === word.length) {
      award();
      return;
    }
    if (filled === end) {
      part++;
      wait = 0.31;
      return;
    }
    if (second >= 0) {
      cargo = second;
      armSeal();
      c.say(letterName(tiles[second].ch));
      c.fx.burst(p.x, p.y - 90, mint, 14);
      tell("2 / 2  •  Puerta");
    }
    if (statues) saySoon(letterName(expected()), 0.35);
  }
  // Keep the delivery order. A heavy carving needs both hands, and a
  // paired load may not cross a syllable boundary or a relay handoff.
  function canPack(i: number) {
    return (
      bridge &&
      !statues &&
      !boss &&
      cargo >= 0 &&
      i !== cargo &&
      packed < 0 &&
      filled + 1 < end &&
      mimic !== cargo &&
      !tiles[cargo].heavy &&
      !tiles[i].heavy
    );
  }
  function lift(i: number) {
    const t = tiles[i];
    if (
      !t ||
      t.used ||
      t.spawn > 0 ||
      t.drop > 0 ||
      (cargo >= 0 && !canPack(i))
    )
      return;
    if (relay && role(t.ch) !== active) {
      tell(
        "P" +
          (role(t.ch) + 1) +
          "   •   " +
          (role(t.ch) ? T.templeConsonant : T.templeVowel),
      );
      return;
    }
    target = -1;
    if (cargo >= 0) {
      packed = i;
      tell("×2   •   Return both in order");
    } else {
      cargo = i;
      armSeal();
    }
    home = false;
    go = -1;
    c.say(letterName(t.ch));
    c.sfx("flip");
    c.fx.burst(t.x, t.y - 45, gold, 13);
    if (t.heavy) {
      tell(T.templeHeavy + "   ↓");
      saySoon(T.templeHeavy, 0.65);
    }
    if (
      packed < 0 &&
      !tiles.some((a) => !a.used && a.ch === t.ch && a !== t) &&
      !word.slice(filled, end).includes(t.ch)
    ) {
      saySoon(T.templeTrap, 0.55);
      mimic = i;
      mx = p.x;
      my = p.y - 25;
    }
  }
  function hop(power: number) {
    if (!p.ground || statues) return;
    p.vy =
      -(940 + power * 305) *
      (cargo < 0 ? 1 : tiles[cargo].heavy ? 0.74 : packed >= 0 ? 0.79 : 0.92);
    p.ground = false;
    p.stand = -1;
    c.sfx("jump");
  }
  function travel(i: number) {
    ropeIntent = false;
    const t = tiles[i];
    if (t.used || t.spawn > 0 || t.drop > 0) return;
    if (relay && role(t.ch) !== active) {
      tell(
        "P" +
          (role(t.ch) + 1) +
          "   •   " +
          (role(t.ch) ? T.templeConsonant : T.templeVowel),
      );
      return;
    }
    target = i;
    home = false;
    go = -1;
    if (p.ground) hop(cargo >= 0 || p.y - t.y > 155 ? 1 : 0.12);
  }
  function deliver() {
    if (cargo < 0 || launch > 0 || statues) return;
    ropeIntent = false;
    target = -1;
    home = true;
    go = -1;
    if (boss || Math.abs(p.x - door) < 38) throwStone();
    else if (p.ground) {
      drop = 0.38;
      p.ground = false;
      p.stand = -1;
      p.vy = 0;
    }
  }
  function throwStone() {
    tx = p.x;
    ty = p.y - 85;
    launch = boss ? 0.32 : 0.19;
    home = false;
    p.vx = 0;
    c.sfx("pop");
  }
  function activity() {
    if (
      p.stand >= 0 &&
      target < 0 &&
      canPack(p.stand) &&
      !tiles[p.stand].used &&
      (!relay || role(tiles[p.stand].ch) === active)
    ) {
      lift(p.stand);
      return;
    }
    if (cargo >= 0) {
      deliver();
      return;
    }
    if (statues) {
      selected = -1;
      c.say(letterName(expected()));
      return;
    }
    if (p.stand >= 0) lift(p.stand);
    else if (!p.ground && water) p.vy = -620;
    else hop(1);
  }
  function pickExit(hard: boolean) {
    if (exit <= 0 || boss || slam > 0) return;
    if (hard && vaultOpen) c.say(T.templeTreasure);
    spawn(hard && vaultOpen);
  }
  function selectEcho(side: number) {
    if (side !== echo) {
      if (echoLock > 0) return;
      echoLock = 1.1;
      lose(side ? 582 : 136, 610, true);
      pressure += 0.055;
      shake = 0.45;
      echoTime = 1.35;
      return;
    }
    echo = -1;
    if (parts.length > 1) chamberSpeechIn = 0.35;
    c.fx.burst(side ? 582 : 136, 610, mint, 30);
    c.extraCoins++;
    invincible = 1.3;
  }
  function swap() {
    if (
      !relay ||
      (statues && busy()) ||
      cargo >= 0 ||
      launch > 0 ||
      tiles.some((a) => a.slide > 0)
    )
      return;
    active = 1 - active;
    p = players[active];
    if (statues) {
      p.x = floorX(pilgrim);
      p.y = floorY(pilgrim) + 22;
      selected = holding = -1;
    }
    target = -1;
    go = -1;
    c.say(active ? T.templeConsonant : T.templeVowel);
  }
  function down(a: Pt) {
    if (over() || wait > 0 || launch > 0) return;
    const { x, y } = a;
    if (lobby) {
      if (y > 715) {
        lobby = false;
        if (x >= 210) {
          deck.enable();
          relay = false;
          spawn();
        }
      }
      return;
    }
    if (exit > 0) {
      if (slam > 0) return;
      if (
        exit < 2.5 &&
        canRun() &&
        y >= 634 &&
        y <= 736 &&
        x >= 290 &&
        x <= 466
      )
        spawn(false, true);
      else if (y > 505 && exit < 2.5) pickExit(x > 472);
      return;
    }
    if (chase) return chase.input(x >= 360);
    if (!started && y < 279) {
      if (x < 209) {
        relay = true;
        started = true;
        active = 0;
        resetPosition();
        c.say(relay ? T.templeVowel : w.es);
        return;
      }
      if (x > 219 && x < 520) {
        lobby = true;
        return;
      }
    }
    if (relay && x < 201 && y < 290) {
      swap();
      return;
    }
    started = true;
    if (echo >= 0) {
      selectEcho(x < 360 ? 0 : 1);
      return;
    }
    if (parts.length > 1 && y >= 260 && y <= 341) {
      sayChamber();
      clue = 1.15;
      return;
    }
    if (mimic >= 0 && x < 153 && y > 359 && y < 503) {
      if (cargo === mimic) {
        tiles[cargo].used = true;
        cargo = -1;
        home = false;
        target = -1;
      } else if (!word.slice(filled, end).includes(tiles[mimic].ch))
        tiles[mimic].used = true;
      mimic = -1;
      chaser = -1;
      c.extraCoins += 2;
      c.fx.burst(74, 460, gold, 30);
      c.say(T.templeTrash);
      tell("basura   +2");
      return;
    }
    if (
      shortcut &&
      !gem &&
      !boss &&
      !statues &&
      cargo >= 0 &&
      Math.abs(x - ropeX) < 49 &&
      Math.abs(y - (ropeY - 38)) < 40
    ) {
      ropeIntent = true;
      target = -1;
      home = false;
      go = ropeX;
      if (p.ground && p.y > ropeY + 46) hop(1);
      return;
    }
    ropeIntent = false;
    if (statues) {
      if (y < 485) c.say(letterName(expected()));
      else boardDown(x, y);
      return;
    }
    if (y >= 865) {
      if (x < 294) {
        walking = x < 146 ? -1 : 1;
        go = target = -1;
        home = false;
      } else if (x < 498) {
        charging = true;
        charge = 0;
      } else activity();
      return;
    }
    if (y < 482 && x > 191 && x < 529) {
      if (cargo >= 0) deliver();
      else c.say(w.es);
      return;
    }
    if (cargo >= 0) {
      if (bridge && !boss && !home && packed < 0 && y > 512) {
        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          if (
            i === cargo ||
            t.used ||
            Math.abs(t.x - x) > 50 ||
            Math.abs(t.y - 41 - y) > 49
          )
            continue;
          if (canPack(i)) travel(i);
          else if (t.heavy || tiles[cargo].heavy) {
            tell(T.templeHeavy + "   •   1");
            c.say(T.templeHeavy);
            c.sfx("tick");
          } else tell("Puerta   •   finish this load");
          return;
        }
      }
      if (Math.abs(x - door) < 110) deliver();
      else go = x;
      return;
    }
    let nearest = -1,
      d = 90;
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t.used) continue;
      const distance = Math.hypot(t.x - x, t.y - 40 - y);
      if (distance < d) {
        nearest = i;
        d = distance;
      }
    }
    if (nearest >= 0) travel(nearest);
    else {
      go = x;
      target = -1;
    }
  }
  function move(dt: number) {
    if (charging) {
      charge = Math.min(1, charge + dt * 2);
      if (!c.held("up") && !c.ptr.down) {
        charging = false;
        hop(charge);
        charge = 0;
      }
    }
    const axis = walking || Number(c.held("right")) - Number(c.held("left"));
    if (axis) {
      ropeIntent = false;
      target = go = -1;
      home = false;
      started = true;
    }
    const dest = target >= 0 ? tiles[target].x : home ? door : go;
    const step = dest >= 0 ? Math.sign(dest - p.x) : axis;
    const pace =
      (boost > 0 || spell === "viento" ? 820 : water ? 590 : 700) *
      (cargo < 0 ? 1 : tiles[cargo].heavy ? 0.61 : packed >= 0 ? 0.69 : 0.82);
    const speed = pace * step;
    p.vx =
      ice && dest < 0 ? p.vx + (speed - p.vx) * Math.min(1, dt * 6) : speed;
    if (step) p.face = step;
    if (dest >= 0 && Math.abs(dest - p.x) < pace * dt + 1) {
      p.x = dest;
      p.vx = 0;
      go = -1;
    } else p.x = clamp(p.x + p.vx * dt, 30, 690);
    if (ropeIntent && cargo >= 0) {
      go = ropeX;
      const gap = Math.abs(p.x - ropeX);
      if (p.ground && gap < 35 && p.y > ropeY + 49) {
        // The rope platform has a spring for a loaded pilgrim. Heavy
        // letters can still reach the high pulley from the floor.
        hop(1);
        p.vy = Math.min(p.vy, -1190);
        c.fx.burst(p.x, p.y, mint, 17);
      } else if (p.ground && p.y < ropeY - 49) {
        p.ground = false;
        drop = 0.3;
        p.stand = -1;
        p.vy = 0;
      }
      if (gap < 35 && Math.abs(p.y - ropeY) <= 49) {
        ropeIntent = false;
        ropeThrow = true;
        go = -1;
        throwStone();
        return;
      }
    }
    if (home && Math.abs(p.x - door) < 26) {
      throwStone();
      return;
    }
    if (
      p.stand >= 0 &&
      (Math.abs(tiles[p.stand].x - p.x) > 51 || tiles[p.stand].drop > 0)
    ) {
      p.stand = -1;
      p.ground = false;
    }
    if (p.ground && target >= 0 && tiles[target].spawn <= 0)
      hop(cargo >= 0 || p.y - tiles[target].y > 155 ? 1 : 0.12);
    const old = p.y;
    gliding = spell === "luna" && !p.ground && p.vy >= 0;
    const gravity = gliding ? 1370 : water ? 2100 : 2350;
    if (!p.ground) {
      p.vy += dt * gravity;
      p.y += dt * p.vy;
      if (p.vy > 0 && drop <= 0 && !home) {
        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          if (
            t.drop > 0 ||
            t.spawn > 0 ||
            (target >= 0 && i !== target) ||
            Math.abs(t.x - p.x) > 52 ||
            old > t.y ||
            p.y < t.y
          )
            continue;
          p.y = t.y;
          p.vy = 0;
          p.ground = true;
          p.stand = i;
          if (i === target) {
            if (
              trapIndex === i &&
              !sun &&
              hazard > 2.9 &&
              hazard < 3.55 &&
              boost <= 0 &&
              invincible <= 0
            ) {
              lose(t.x, t.y);
              target = -1;
              hazard = 0;
              return;
            }
            lift(i);
          }
          break;
        }
      }
    }
    const ground =
      water && !bridge
        ? floor - 40 - 17 * Math.sin(time * 2)
        : (bridge ? 786 : floor) + slack * Math.sin((p.x * Math.PI) / 720);
    if (p.stand < 0 && (p.ground || (p.y >= ground && p.vy >= 0))) {
      p.y = ground;
      p.vy = 0;
      p.ground = true;
    }
    if (
      p.ground &&
      p.stand < 0 &&
      pressure > 0.24 &&
      (p.x < 33 + Math.max(0, pressure - 0.24) * 218 ||
        p.x > 687 - Math.max(0, pressure - 0.24) * 195)
    ) {
      lose(p.x, p.y);
      p.x = 360;
      hop(0.4);
    }
    if (target >= 0 && tiles[target].drop > 0) target = -1;
  }
  function dangers(dt: number) {
    if (boost > 0 || grace > 0) return;
    const rate =
      (mimic >= 0 || (cargo >= 0 && tiles[cargo].ch !== expected())
        ? 1.75
        : 1) * (vault ? 1.32 : 1);
    pressure +=
      (dt * rate * (spell === "luna" ? 0.55 : 1)) /
      ((statues ? 23 : 15) + 2.45 * word.length - chapter * 0.46);
    if (pressure > 0.27 && !warning) {
      warning = -1;
      c.say(T.templeRun);
    }
    if (pressure > 0.45 && warning < 1) {
      warning = 1;
      c.say(T.templeHurry);
      shake = 0.42;
    }
    if (pressure > 0.76 && warning === 1) {
      warning = 2;
      c.say(T.templeFast);
      shake = 0.5;
    }
    tide = 884 - pressure * (shaft || water ? 294 : 87);
    if (pressure >= 1 || (!statues && p.y > tide && pressure > 0.56 && !home)) {
      lose(p.x, p.y);
      pressure = 0.18;
      warning = 0;
      tide = 880;
    }
    hazard += dt * (spell === "fuego" ? 1.38 : 1);
    if (hazard >= 3.8) {
      hazard = 0;
      trapIndex = (trapIndex + 1) % tiles.length;
      if (pressure > 0.45 && !statues) {
        const t = tiles[trapIndex];
        t.drop = 1.15;
        c.fx.burst(t.x, t.y, fire, 16);
        shake = 0.16;
      }
    }
    if (statues) return;
    if (
      (roomTime > 3 && stage % 2 === 1) ||
      chapter === 2 ||
      vault ||
      (sprung && rune === 2)
    ) {
      stoneX += dt * (59 + 4 * chapter) * rate;
      stoneY = floor - 35 - Math.abs(Math.sin(stoneX / 64)) * 18;
      if (stoneX >= 0 && Math.abs(stoneX - p.x) < 48 && p.y > stoneY - 30)
        lose(p.x, p.y);
      if (stoneX > 770) stoneX = -160;
    }
    if (chaser >= 0) {
      chaser += Math.sign(p.x - chaser) * dt * (45 + chapter * 4);
      if (Math.abs(chaser - p.x) < 25 && p.y > 755) lose(p.x, p.y);
    }
    // A carried decoy starts on the player's shoulder. Only a loose
    // mimic can chase and bite. Rejecting it already grades the word.
    if (mimic >= 0 && mimic !== cargo && eject <= 0) {
      mx += (p.x - mx) * dt * 0.87;
      my += (p.y - 24 - my) * dt * 0.95;
      if (Math.hypot(p.x - mx, p.y - 24 - my) < 19) {
        lose(p.x, p.y);
        mimic = -1;
      }
    }
    if (
      !home &&
      spell === "fuego" &&
      hazard > 2.65 &&
      hazard < 3.35 &&
      p.y > 751 &&
      Math.abs(p.x - 360) < 54
    )
      lose(p.x, p.y);
    if (boss && roomTime > 0.56) {
      breathe += dt;
      if (breathe < 0.76) aim = p.x;
      if (breathe >= 0.78 && breathe - dt < 0.78) {
        volley = -1;
        for (let j = 0; j < tiles.length; j++) {
          if (!tiles[j].used && tiles[j].ch === expected()) {
            volley = j;
            break;
          }
        }
        if (volley >= 0 && cargo < 0) c.say(letterName(tiles[volley].ch));
      }
      // Jump through the falling block to intercept the same physical
      // letter as on the ledge. Holding it earns no spelling credit.
      if (
        volley >= 0 &&
        breathe >= 1.8 &&
        !p.ground &&
        target < 0 &&
        cargo < 0 &&
        Math.abs(aim - p.x) < 50 &&
        Math.abs(425 + (breathe - 1.8) * 431 - (p.y - 61)) < 49
      ) {
        const t = tiles[volley];
        if (
          !t.used &&
          t.spawn <= 0 &&
          t.drop <= 0 &&
          (!relay || role(t.ch) === active)
        ) {
          lift(volley);
          intercepted++;
          volley = -1;
          breathe = 0;
          breath = breath ? 0 : 1;
          c.fx.burst(p.x, p.y - 57, mint, 37);
          c.sfx("good");
          tell("↑   ¡Lanza!", 1);
          return;
        }
      }
      if (breathe >= 2.7) {
        // Ground impact cannot hit a runner above its shockwave.
        if (Math.abs(p.x - aim) < 53 && p.y > 751) lose(p.x, p.y);
        c.fx.burst(aim, 801, fire, 30);
        breathe = 0;
        volley = -1;
        shake = 0.18;
        breath = breath ? 0 : 1;
      }
      if (breath && breathe > 1.75 && breathe < 2.22 && p.y > 786)
        lose(p.x, p.y);
    }
  }
  function update(dt: number) {
    if (lobby || over()) return;
    notice -= dt;
    ropeFlash -= dt;
    echoLock = Math.max(0, echoLock - dt);
    invincible -= dt;
    shake -= dt;
    drop -= dt;
    clue -= dt;
    rest -= dt;
    scroll -= dt;
    if (chamberSpeechIn > 0 && (chamberSpeechIn -= dt) <= 0) sayChamber();
    if (call && (callIn -= dt) <= 0) {
      c.say(call);
      call = "";
    }
    if (slam > 0) {
      const before = slam;
      slam = Math.max(0, slam - dt);
      if (before > 0.45 && slam <= 0.45) {
        captures++;
        c.extraCoins += 2;
        shake = 0.44;
        c.sfx("win");
        c.fx.burst(caught, 798, fire, 52);
        c.fx.burst(caught, 774, gold, 47);
        c.fx.popup(caught, 640, "◆ +2", gold);
      }
      return;
    }
    if (exit > 0) {
      if (exit > 0.91 && exit - dt <= 0.91) c.say(gradeNames[rank]);
      exit -= dt;
      if (exit <= 0) {
        if (boss) {
          finished = true;
          c.finish(true);
        } else spawn();
      }
      return;
    }
    if (!started) {
      if (echo >= 0 && (echoTime -= dt) <= 0) {
        echoTime = 2.7;
        c.say(w.es, echo ? 1 : -1);
      }
      return;
    }
    time += dt;
    roomTime += dt;
    spent += dt;
    grace -= dt;
    bonusTime -= dt;
    boost -= dt;
    if (chase) return chase.update(dt);
    deck.record(stage * 100 + part, p.x, p.y, dt);
    if (wait > 0) {
      if ((wait -= dt) <= 0) chamber();
      return;
    }
    stationary = p.ground && !p.vx && target < 0 ? stationary + dt : 0;
    speech += dt;
    if (echo < 0 && speech > 6.5 && stationary > 1.2) {
      speech = 0;
      c.say(statues ? letterName(expected()) : w.es);
      clue = 1.35;
    }
    if (echo >= 0) {
      if ((echoTime -= dt) <= 0) {
        echoTime = 2.7;
        c.say(w.es, echo ? 1 : -1);
      }
      return;
    }
    sun = Math.max(0, sun - dt);
    for (const t of tiles) {
      t.drop = Math.max(0, t.drop - dt);
      t.spawn = Math.max(0, t.spawn - dt);
    }
    if (eject > 0) {
      eject = Math.max(0, eject - dt);
      const k = 1 - eject / 0.7;
      mx = 360 + (139 - 360) * k;
      my = 428 + 326 * k - Math.sin(k * Math.PI) * 130;
    }
    slack +=
      ((bridge && cargo >= 0
        ? tiles[cargo].heavy
          ? 48
          : packed >= 0
            ? 44
            : 22
        : 0) -
        slack) *
      Math.min(1, dt * 8);
    if (launch > 0) {
      launch = Math.max(0, launch - dt);
      if (!launch) deposit(tiles[cargo]);
      return;
    }
    tickSeal(dt);
    if (statues) pushes(dt);
    else move(dt);
    if (wait <= 0 && exit <= 0 && launch <= 0) dangers(dt);
  }
  function direction(d: string) {
    if (over() || lobby || wait > 0 || launch > 0) return;
    started = true;
    if (exit > 0) {
      if (d === "down" && canRun()) spawn(false, true);
      else if (d === "right" || d === "left") pickExit(d === "right");
      return;
    }
    if (chase) return chase.input(d === "up" || d === "right");
    if (echo >= 0) {
      if (d === "right" || d === "left") selectEcho(d === "right" ? 1 : 0);
      return;
    }
    if (statues) {
      stepOnFloor(d === "up" ? -8 : d === "down" ? 8 : d === "left" ? -1 : 1);
      return;
    }
    if (d === "up") {
      charging = true;
      charge = 0;
    }
    if (d === "down") {
      if (relay && cargo < 0) swap();
      else {
        drop = 0.35;
        p.ground = false;
        p.stand = -1;
      }
    }
  }
  function solve(): (Pt & { to?: Pt }) | undefined {
    if (over() || wait > 0 || launch > 0 || rest > 0) return;
    if (lobby) return { x: 360, y: 803 };
    if (exit > 0) return boss || exit > 2.4 ? undefined : { x: 220, y: 694 };
    if (chase) return chase.solve();
    if (echo >= 0) return { x: echo ? 535 : 150, y: 625 };
    if (cargo >= 0) return home ? undefined : { x: 361, y: 407 };
    if (relay && role(expected()) !== active) return { x: 99, y: 222 };
    if (target >= 0) return;
    const i = tiles.findIndex((t) => !t.used && t.ch === expected());
    if (i < 0) return;
    const t = tiles[i];
    if (t.spawn > 0 || t.drop > 0 || t.slide > 0) return;
    if (
      !statues &&
      i === trapIndex &&
      hazard > 1.7 &&
      hazard < 3.5 &&
      boost <= 0
    )
      return;
    if (statues) {
      if (busy()) return;
      const delta = (court.gate >> 3) - (t.track >> 3),
        x = t.x,
        y = t.y - 22;
      if (t.track % 8 >= 4 && delta)
        return { x, y, to: { x, y: y + Math.sign(delta) * 50 } };
      return { x, y, to: { x: x + 62, y } };
    }
    return { x: t.x, y: t.y - 39 };
  }
  const bronze = palette[chapter],
    shine = accents[chapter];
  const gradeNames = [T.pairGood, T.pairGreat, T.pairExcellent];
  function block(
    g: G,
    x: number,
    y: number,
    ch: string,
    size: number,
    color: string,
  ) {
    const h = size / 2;
    slab(g, x - h, y - h + 7, size, size, "#341b31", 10);
    slab(g, x - h, y - h, size, size, color, 10);
    slab(g, x - h + 4, y - h + 3, size - 8, 5, "#fff4ca90", 2);
    slab(g, x - h + 3, y + h - 7, size - 6, 6, "#36152f45", 2);
    label(g, ch, x, y, size * 0.7, ink, size - 5);
  }
  function brazier(g: G, x: number, y: number, s: number) {
    const h = 3 * Math.sin(c.t * 16 + x);
    oval(g, x, y - 18 * s, 36 * s, 43 * s, "#ffb22e27");
    oval(g, x, y - 9 * s, 13 * s, (26 + h) * s, fire);
    oval(g, x, y - 4 * s, 7 * s, (19 - h) * s, gold);
    slab(g, x - 19 * s, y + 6 * s, 38 * s, 13 * s, "#693829", 4);
  }
  function gate(g: G) {
    const color = boss ? "#9d5051" : bronze;
    slab(g, 211, 357, 298, 126, "#120e24", 23);
    slab(g, 221, 347, 278, 121, color, 21);
    for (let k = -1; k <= 1; k += 2) {
      const x = door + 121 * k;
      slab(g, x - 19, 356, 38, 121, shine, 8);
      slab(g, x - 12, 361, 19, 110, color, 5);
      slab(g, x - 27, 450, 54, 22, bronze, 5);
      if (!boss) brazier(g, x, 363, 0.69);
    }
    if (boss) {
      for (let k = -1; k <= 1; k += 2) {
        const x = door + 53 * k;
        g.save();
        g.translate(x, 378);
        g.rotate(-k * 0.29);
        slab(g, -41, -14, 82, 29, ink, 8);
        oval(g, 0, 0, 28, 7, breathe > 1.75 ? gold : fire);
        oval(g, 0, 0, 6, 9, "#fff6bb");
        g.restore();
      }
      slab(g, 284, 409, 152, 38, ink, 11);
      for (let i = 0; i < 7; i++) slab(g, 293 + i * 20, 410, 13, 8, white, 2);
      for (let i = 0; i < cracks; i++) {
        const x = 265 + ((37 * i) % 188);
        line(g, x, 350, x + 14, 383, "#42142c", 6);
        line(g, x + 14, 383, x - 6, 415, fire, 4);
      }
      label(g, "↑  " + cracks + "/" + word.length, 360, 434, 23, gold);
    } else {
      slab(g, 263, 361, 194, 92, "#132037", 13);
      const open = filled / word.length;
      for (let i = 0; i < 6; i++)
        slab(g, 275 + 31 * i, 360, 8, 84 * (1 - open) + 1, "#efb765", 3);
      if (cargo >= 0) {
        slab(g, 272, 385, 176, 45, "#147965", 9);
        label(g, "↑ puerta", 360, 406, 29, white);
      } else c.item(g, w, w.emoji ? "w2p" : "w2e", 360, 406, 75);
    }
  }
  function dailyPage(g: G) {
    slab(g, 23, 186, 674, 794, ink, 28);
    label(g, "Templo diario", 360, 248, 39, gold);
    label(
      g,
      deck.old
        ? "Ghost   •   " + deck.old.score.toFixed(1) + " s"
        : "Scout the route before you run",
      360,
      310,
      26,
      mint,
    );
    for (let i = 0; i < deck.list.length; i++) {
      const x = 197 + 324 * (i % 2),
        y = 378 + 43 * Math.floor(i / 2);
      label(g, i + 1 + "   " + deck.list[i].es, x, y, 24, white, 296);
    }
    glass(g, 53, 740, 147, 88, "#533a65", 18);
    label(g, "‹", 126, 784, 45);
    glass(g, 216, 740, 446, 88, "#19725c", 18);
    label(g, "Jugar   ›", 439, 784, 32, white);
    label(g, "Beat your ghost to earn a blue torch", 360, 894, 24, gold);
  }
  function drawRoom(g: G) {
    const bob = Math.sin(c.t * 3);
    g.save();
    if (shake > 0)
      g.translate(
        8 * shake * Math.sin(c.t * 62),
        9 * shake * Math.cos(c.t * 48),
      );
    if (scroll > 0) g.translate(scroll * 380, 0);
    slab(g, 0, 265, 720, 615, "#0b0a2270", 0);
    for (let i = 0; i < 5; i++) {
      const x = 15 + 173 * i;
      slab(g, x - 26, 325, 52, 505, bronze + "67", 9);
      for (let k = 0; k < 6; k++)
        slab(g, x - 35, 349 + 83 * k, 70, 12, shine + "30", 3);
    }
    const size = Math.min(71, 648 / word.length);
    for (let i = 0; i < word.length; i++) {
      const x = 360 + (i + 0.5 - word.length / 2) * size;
      slab(
        g,
        x - size * 0.46,
        268,
        size * 0.92,
        62,
        i < filled ? mint : i === filled ? gold : ink,
        8,
      );
      if (i < filled || c.hintOn || clue > 0 || level === 1)
        label(
          g,
          word[i],
          x,
          299,
          Math.min(42, size * 0.81),
          i <= filled ? ink : paperColor(i),
          size * 0.84,
        );
      else if (i === filled) label(g, "↓", x, 298, 31, ink);
    }
    if (parts.length > 1) {
      const left = 360 + (start - word.length / 2) * size;
      line(g, left + 3, 334, left + (end - start) * size - 3, 334, mint, 5);
    }
    gate(g);
    if (flashSeal > 0) {
      g.strokeStyle = fire;
      g.lineWidth = 8 * flashSeal;
      g.beginPath();
      g.arc(p.x, p.y - 40, 42 + (0.72 - flashSeal) * 235, 0, 6.29);
      g.stroke();
    }
    if (mimic >= 0) {
      slab(g, 9, 379, 139, 94, "#42223c", 14);
      label(g, "basura", 77, 410, 25, gold);
      for (let i = 0; i < 4; i++)
        line(g, 30 + 30 * i, 437, 37 + 28 * i, 458, fire, 7);
    }
    if (shortcut && !gem && !boss && !statues) {
      const y = ropeY - 38;
      line(g, ropeX, 365, ropeX, y + 37, gold, 5);
      ring(g, ropeX, y, 37 + 5 * Math.sin(time * 5), cargo >= 0 ? mint : gold, .92);
      slab(g, ropeX - 22, y - 16, 44, 37, "#53334f", 8);
      label(g, "↑", ropeX, y, 30, gold);
      const base = water && !bridge ? floor - 40 - 17 * Math.sin(time * 2)
        : (bridge ? 786 : floor) + slack * Math.sin(ropeX * Math.PI / 720);
      slab(g, ropeX - 26, base - 8, 52, 14, "#6ae5c4", 5);
      line(g, ropeX - 21, base + 8, ropeX + 18, base - 5, "#fff3c4", 4);
    }
    if (ropeFlash > 0) label(g, route.reward, 360, 358, 21, mint);
    const edge = pressure > 0.24 ? Math.max(0, pressure - 0.24) * 209 : 0;
    for (let i = 0; i < 12; i++) {
      const x = i * 60;

      const y = bridge
        ? 786 + slack * Math.sin(((i + 0.5) * Math.PI) / 12)
        : floor;
      const fall = clamp((edge - Math.min(x, 660 - x)) * 2.3, 0, 106);
      const build =
        spell === "puente"
          ? Math.max(0, 1 - roomTime * 3 + i * 0.061) * 100
          : 0;
      slab(g, x + 1, y + fall + build, 58, 48, bridge ? "#855132" : bronze, 6);
      slab(g, x + 2, y + fall + build, 56, 8, shine, 3);
      if (bridge)
        line(g, x + 16, y + build, x + 16, y + build + 31, "#452133", 3);
    }
    if (bridge) {
      g.beginPath();
      g.moveTo(0, 782);
      g.quadraticCurveTo(360, 782 + slack * 2, 720, 782);
      g.lineWidth = 5;
      g.strokeStyle = "#f1bd63";
      g.stroke();
    }
    if (spell === "fuego") {
      for (const x of [178, 550]) brazier(g, x, 425, 0.7);
      if (hazard > 2.1)
        brazier(g, 360, 803, hazard > 2.65 && hazard < 3.35 ? 2.25 : 0.65);
    }
    if (water || shaft || pressure > 0.28) {
      const y = water ? Math.min(tide, floor - 29) : tide;
      for (let i = 0; i < 24; i++) {
        const wave = y + Math.sin(i * 1.7 + time * 4) * 7;
        g.fillStyle = water ? "#24b8f79c" : "#ff573d88";
        g.fillRect(30 * i, wave, 31, Math.max(0, 876 - wave));
        g.fillStyle = water ? "#95ffff" : "#ffdb73";
        g.fillRect(30 * i, wave, 31, 5);
      }
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (statues) break;
      const y =
        t.y + (t.drop > 0 ? Math.sin((t.drop / 1.15) * Math.PI) * 156 : 0);
      const col =
        t.drop > 0 ? fire : trapIndex === i && hazard > 2.1 ? gold : bronze;
      slab(g, t.x - 49, y, 98, 26, col, 7);
      slab(g, t.x - 50, y - 2, 100, 8, shine, 4);
      if (t.used || i === cargo || i === packed) continue;
      if (t.spawn > 0) {
        const u = clamp(1 - t.spawn / 0.56, 0, 1);
        block(
          g,
          door + (t.x - door) * u,
          427 + (y - 468) * u - 60 * Math.sin(u * Math.PI),
          t.ch,
          45,
          gold,
        );
        continue;
      }
      const glow =
        (c.hintOn && t.ch === expected()) ||
        (clue > 0 && t.ch === expected()) ||
        (stationary > 1.2 && word.slice(filled, end).includes(t.ch));
      const hidden =
        night && Math.abs(t.x - p.x) > 182 && !glow && bonusTime <= 0;
      if (sun > 0 && t.ch === expected()) {
        g.fillStyle = "#ffda5144";
        g.beginPath();
        g.moveTo(360, 356);
        g.lineTo(t.x - 38, y - 20);
        g.lineTo(t.x + 38, y - 20);
        g.fill();
        oval(g, t.x, y - 40, 50, 51, "#ffcc6466");
      }
      if (glow) oval(g, t.x, y - 40, 48 + 3 * bob, 47, "#afffec66");
      block(
        g,
        t.x,
        y - 41,
        hidden ? "?" : t.ch,
        67,
        glow ? mint : hidden ? "#69557d" : gold,
      );
      if (t.heavy) label(g, T.templeHeavy, t.x, y + 16, 17, white, 91);
      if (hazard > 2.1 && trapIndex === i && boost <= 0 && !sun) {
        label(
          g,
          hazard > 2.9 ? "¡fuego!" : "¡calor!",
          t.x,
          y - 92,
          20,
          fire,
          96,
        );
        if (hazard > 2.9 && hazard < 3.55) brazier(g, t.x, y - 4, 1.25);
      }
    }
    if (statues) {
      slab(g, 7, 514, 706, 334, "#13172e", 15);
      for (let cell = 0; cell < 64; cell++) {
        const x = floorX(cell),
          y = floorY(cell),
          col = cell % 8,
          row = cell >> 3;
        const curb = col === 0 || col === 7 || row === 0 || row === 7;
        const stripe = row === court.gate >> 3;
        const tint = curb
          ? "#2e2b47"
          : stripe
            ? "#166c6d"
            : ice
              ? "#26618a"
              : "#59384b";
        g.fillStyle = tint;
        g.fillRect(x - 41, y - 19, 82, 39);
        g.fillStyle = "#ffffff1c";
        g.fillRect(x - 40, y - 18, 80, 3);
        g.fillStyle = "#110b294a";
        g.fillRect(x - 40, y + 17, 80, 3);
        if (cell === court.gate) {
          slab(g, x - 39, y - 18, 78, 36, mint, 7);
          label(g, "➜", x + 6 * Math.sin(time * 6), y, 31, ink);
        } else if (!curb && col >= 3) {
          if (ice) {
            line(g, x - 27, y + 12, x - 1, y - 13, "#77e2ff70", 4);
            line(g, x - 13, y + 11, x + 1, y - 3, "#77e2ff70", 2);
          } else if (col >= 5) {
            const u = x + 12 - 24 * ((time * 1.3) % 1);
            const color = roll < 1 ? fire : "#d9a787";
            line(g, u + 6, y - 9, u - 4, y, color, 3);
            line(g, u + 6, y + 9, u - 4, y, color, 3);
          }
          if (stripe) line(g, x - 39, y + 16, x + 39, y + 16, mint, 2);
        }
      }
      const gx = floorX(5),
        gy = patrol + 2 * Math.sin(time * 13);
      g.save();
      g.beginPath();
      g.rect(8, 514, 704, 332);
      g.clip();
      g.globalAlpha = boost > 0 || grip > 0 ? 0.32 : 1;
      slab(
        g,
        gx - 52,
        patrol - 59,
        104,
        118,
        alarm > 0 ? "#fa372961" : "#ff50402d",
        9,
      );
      line(
        g,
        gx - 50,
        patrol + guardDir * 56,
        gx + 50,
        patrol + guardDir * 56,
        fire,
        3,
      );
      oval(g, gx, gy + 20, 25, 6, "#190829ad");
      slab(g, gx - 14, gy - 5, 28, 23, "#b33349", 4);
      oval(g, gx, gy - 9, 16, 16, "#401530");
      oval(g, gx, gy - 10, 13, 13, "#ea8644");
      slab(g, gx - 13, gy - 14, 26, 10, ink, 3);
      for (let j = -1; j <= 1; j += 2) {
        line(g, gx + j * 5, gy - 8, gx + j * 10, gy - 11, white, 3);
        line(g, gx + j * 12, gy - 16, gx + j * 19, gy - 25, gold, 4);
        oval(g, gx + j * 14, gy + 6, 7, 8, "#ffc076");
      }
      line(g, gx + 23, gy + 20, gx + 23, gy - 16, "#ffd07b", 3);
      oval(g, gx + 23, gy - 17, 5, 8, fire);
      if (alarm > 0) {
        label(g, "!", gx - 30, gy, 30, white);
        line(
          g,
          gx - 36,
          gy + 29,
          gx - 36 + 72 * Math.min(1, alarm / 0.55),
          gy + 29,
          gold,
          5,
        );
      }
      g.restore();
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        if (t.used) continue;
        const rim = selected === i ? white : "#70422b";
        slab(g, t.x - 34, t.y - 41, 68, 40, rim, 5);
        for (let j = -1; j <= 1; j += 2) {
          slab(g, t.x + j * 25 - 3, t.y - 36, 6, 28, "#d4a664", 2);
          slab(g, t.x + j * 25 - 6, t.y - 38, 12, 5, gold, 2);
          slab(g, t.x + j * 25 - 6, t.y - 10, 12, 5, gold, 2);
        }
        block(
          g,
          t.x,
          t.y - 24,
          t.ch,
          35,
          (clue > 0 || c.hintOn) && t.ch === expected()
            ? mint
            : selected === i
              ? "#ff935b"
              : gold,
        );
      }
    }
    if (night) {
      oval(g, p.x, p.y - 40, 105, 109, "#ffe09324");
      brazier(g, p.x + 25, p.y - 78, 0.66);
    }
    if (stoneX >= 0) {
      g.save();
      g.translate(stoneX, stoneY);
      g.rotate(stoneX / 38);
      oval(g, 0, 0, 44, 44, "#361e34");
      oval(g, -3, -4, 39, 38, "#a27554");
      for (let i = 0; i < 5; i++) {
        g.rotate(Math.PI * 0.4);
        slab(g, -9, 19, 19, 11, "#603744", 4);
      }
      oval(g, -6, -7, 12, 11, "#e5a966");
      g.restore();
    }
    if (boss && boost <= 0) {
      if (breathe > 0.78) {
        slab(g, aim - 47, 408, 94, 421, "#ff392844", 7);
        block(
          g,
          aim,
          425 + Math.max(0, breathe - 1.8) * 431,
          volley >= 0 ? tiles[volley].ch : expected(),
          66,
          volley >= 0 && !tiles[volley].used && cargo < 0 ? gold : fire,
        );
      }
      if (breath && breathe > 1.15) {
        g.fillStyle = breathe > 1.75 ? "#ff703cbe" : "#ffda7540";
        g.fillRect(0, 773, 720, 46);
        label(g, "↑ salto", 360, 802, 28, white);
      }
    }
    if (chaser >= 0 || slam > 0) {
      const cx = slam > 0 ? caught : clamp(chaser, 88, 632);
      const fall = clamp((0.78 - slam) / 0.33, 0, 1);
      const progress =
        slam > 0 ? 1 - (1 - fall * fall) / word.length : filled / word.length;
      const bottom =
        slam > 0
          ? 548 + 140 * progress + 128 * fall * fall
          : 548 + 140 * progress;
      const hit = slam > 0 && slam <= 0.45;
      g.save();
      g.translate(cx, 817);
      if (hit) g.scale(1.12, 0.5 + slam);
      person(g, 0, 0, 0.85, look, c.t * 4, {
        face: p.x > cx ? 1 : -1,
        walk: hit ? 0 : 1,
      });
      g.restore();
      slab(g, cx - 81, 533, 162, 17, bronze, 6);
      for (let k = -3; k <= 3; k++) {
        const x = cx + k * 22;
        slab(g, x - 6, 539, 12, bottom - 539, hit ? bronze : "#777e93", 4);
        line(g, x - 3, 542, x - 3, bottom - 6, shine, 2);
        oval(g, x, bottom - 9, 4, 4, hit ? gold : fire);
      }
      slab(g, cx - 79, bottom - 26, 158, 12, hit ? gold : bronze, 4);
      slab(g, cx - 81, 556, 162, 32, ink, 8);
      label(
        g,
        hit ? "◆ +2" : "¡guardián!",
        cx,
        573,
        22,
        hit ? gold : fire,
        150,
      );
    }
    if (mimic >= 0 && mimic !== cargo) {
      const hop = 8 * Math.sin(c.t * 16);
      line(g, mx - 13, my, mx - 23, my + 16 + hop, fire, 7);
      line(g, mx + 13, my, mx + 23, my + 16 - hop, fire, 7);
      block(g, mx, my - 28, wrong || tiles[mimic].ch, 54, fire);
      slab(g, mx - 16, my - 47, 32, 8, ink, 4);
    }
    if (deck.daily() && deck.old) {
      const i = Math.floor(deck.time() * 5) * 3,
        a = deck.old.points;
      if (a[i] === stage * 100 + part) {
        g.save();
        g.globalAlpha = 0.46;
        person(g, a[i + 1], a[i + 2], 0.71, look, c.t * 3, { walk: 1 });
        g.restore();
      }
    }
    if (relay && !statues) {
      const other = players[1 - active];
      g.save();
      g.globalAlpha = 0.53;
      person(g, other.x, other.y, 0.61, look, c.t);
      g.restore();
    }
    if (armor && !exit) {
      const y = p.y - (statues ? 25 : 50);
      oval(g, p.x, y, 45, 59, "#8ddcfe29");
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + c.t * 2.4,
          x = p.x + Math.cos(a) * 46,
          h = y + Math.sin(a) * 57;
        g.save();
        g.translate(x, h);
        g.rotate(a);
        slab(g, -9, -14, 18, 28, "#314465", 5);
        slab(g, -8, -13, 12, 22, "#7c99ba", 4);
        slab(g, -8, -11, 4, 14, "#cff7ff", 2);
        g.restore();
      }
    }
    if (gliding && !statues && !exit) {
      for (let i = 0; i < 5; i++) {
        const y = p.y + 14 + i * 9;
        oval(g, p.x + Math.sin(c.t * 5 + i) * 23, y, 5 - i * 0.6, 3, "#abedff");
      }
    }
    if (invincible <= 0 || Math.sin(c.t * 26) > -0.5) {
      person(
        g,
        p.x,
        p.y - (charging ? 0 : 2),
        statues ? 0.38 : charging ? 0.53 : 0.72,
        look,
        c.t * 3,
        {
          walk: (statues ? busy() : p.vx) ? 1 : 0,
          face: p.face,
          glow: boost > 0,
        },
      );
      if (deck.blue())
        oval(g, p.x + 21, p.y - (statues ? 36 : 85), 11, 21, "#40dafa");
    }
    if (cargo >= 0) {
      if (packed >= 0) {
        block(g, p.x, p.y - 166, tiles[packed].ch, 48, gold);
        label(g, "×2", p.x + 38, p.y - 140, 19, gold);
      }
      if (mimic === cargo && !launch) {
        const kick = 7 * Math.sin(c.t * 17);
        line(g, p.x - 10, p.y - 92, p.x - 31, p.y - 76 + kick, fire, 6);
        line(g, p.x + 10, p.y - 92, p.x + 31, p.y - 76 - kick, fire, 6);
      }
      const f = launch ? 1 - launch / (boss ? 0.32 : 0.19) : 0;
      block(
        g,
        launch ? tx + (door - tx) * f : p.x,
        launch ? ty + (423 - ty) * f - 90 * Math.sin(f * Math.PI) : p.y - 110,
        tiles[cargo].ch,
        51,
        mimic === cargo ? fire : mint,
      );
    }
    if (echo >= 0) {
      slab(g, 13, 484, 694, 340, ink, 23);
      label(g, T.templeEcho, 360, 528, 28, gold);
      for (let i = 0; i < 2; i++) {
        const x = i ? 531 : 189;
        slab(g, x - 107, 577, 214, 189, bronze, 55);
        slab(g, x - 79, 591, 158, 177, "#050d22", 50);
        label(g, i ? "→" : "←", x, 683, 51, white);
        if (echo === i && echoTime > 1.22)
          for (let k = 0; k < 3; k++) {
            g.strokeStyle = mint;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(x, 683, 25 + k * 14 + bob * 6, 0, 6.29);
            g.stroke();
          }
      }
      label(g, "Follow the ringing passage", 360, 797, 24, mint);
    }
    g.restore();
    if (pressure > 0.44) label(g, "¡Corre!", 114, 343, 27, fire);
    if (shaft) label(g, "↑ arriba", 611, 348, 22, mint);
    slab(g, 16, 181, 688, 73, ink, 15);
    label(
      g,
      relay
        ? "P" + (active + 1) + " · " + (active ? "consonante" : "vocal")
        : !started
          ? "2P · relevo"
          : "◆ " + gems + "    ×" + streak,
      105,
      217,
      21,
      gold,
      172,
    );
    label(
      g,
      (!started ? "Diario  ›" : rooms[chapter]) +
        "   " +
        (part + 1) +
        "/" +
        parts.length,
      360,
      207,
      23,
      white,
      293,
    );
    label(
      g,
      deck.daily()
        ? "tiempo  " + deck.time().toFixed(1) + " s"
        : "tiempo  " + Math.ceil(spent) + " / " + Math.ceil(par),
      360,
      237,
      18,
      mint,
    );
    label(
      g,
      !started ? rooms[chapter] : "reliquias  " + relics,
      610,
      216,
      21,
      gold,
      173,
    );
    if (!exit && (spell === "sol" || spell === "luna" || armor)) {
      const moon = spell === "luna",
        x = 544,
        y = 216;
      slab(g, 521, 187, 169, 61, ink, 12);
      if (moon) {
        oval(g, x, y, 18, 18, "#bceaff");
        oval(g, x + 8, y - 5, 15, 15, ink);
      } else if (armor) {
        slab(g, x - 15, y - 15, 30, 30, "#87bbd7", 7);
        slab(g, x - 11, y - 12, 16, 12, "#e3fcff", 4);
      } else {
        for (let i = 0; i < 8; i++) {
          const a = c.t + (i * Math.PI) / 4;
          line(
            g,
            x + Math.cos(a) * 14,
            y + Math.sin(a) * 14,
            x + Math.cos(a) * 20,
            y + Math.sin(a) * 20,
            gold,
            3,
          );
        }
        oval(g, x, y, 12, 12, sun > 0 ? gold : bronze);
      }
      label(g, spell, 620, 210, 22, white, 103);
      if (spell === "sol") {
        slab(g, 572, 229, 95, 6, bronze, 3);
        if (sun > 0) slab(g, 572, 229, (95 * sun) / 2.4, 6, gold, 3);
      } else label(g, moon ? "↓ 55%" : "×1", 620, 233, 17, mint);
    }
    slab(g, 19, 849, 682, 13, ink, 6);
    slab(
      g,
      21,
      851,
      Math.max(1, 678 * pressure),
      9,
      pressure > 0.7 ? fire : gold,
      4,
    );
    if (statues) {
      for (let i = 0; i < 5; i++) {
        glass(g, 8 + i * 145, 882, 125, 99, i === 4 ? "#633340" : ink);
        label(
          g,
          i === 0 ? "←" : i === 1 ? "→" : i === 2 ? "↑" : i === 3 ? "↓" : "↺",
          71 + i * 145,
          931,
          40,
        );
      }
    } else {
      glass(g, 12, 882, 125, 99, ink);
      glass(g, 148, 882, 125, 99, ink);
      glass(g, 287, 882, 197, 99, charging ? "#e39f36" : ink);
      glass(g, 496, 882, 211, 99, "#137a70");
      label(g, "←", 76, 931, 39);
      label(g, "→", 211, 931, 39);
      label(
        g,
        charging ? Math.ceil(charge * 100) + "%" : "↑ salto",
        385,
        931,
        28,
      );
      label(
        g,
        cargo >= 0 ? (boss ? "¡Lanza!" : "Puerta") : "Cargar",
        601,
        931,
        28,
      );
    }
    const tip =
      notice > 0
        ? status
        : statues
          ? ice
            ? "Hielo • swipe to slide into the green gate"
            : "Swipe to push • red belts roll back"
          : cargo >= 0
            ? boss
              ? "Throw at the face"
              : packed >= 0
                ? "×2  •  Tap gate for each letter"
                : bridge && !tiles[cargo].heavy && filled + 1 < end
                  ? "Tap a second light letter or return"
                  : shortcut && !gem
                    ? "Tap the gate, or climb to the gold rope"
                    : "Tap the gate to deliver"
            : boss
              ? "Jump to catch gold • throw at the face"
              : relay
                ? "P" +
                  (role(expected()) + 1) +
                  "   •   " +
                  (role(expected()) ? "consonante" : "vocal")
                : shaft
                  ? "Hold jump or tap a high ledge"
                  : "Tap a letter   •   " + w.en;
    if (echo < 0) {
      if (parts.length > 1 && !statues && wait <= 0) {
        const hue = flashSeal > 0 || (fuse > 0 && fuse < 1.15) ? fire : gold;
        slab(g, 24, 484, 672, 48, ink, 12);
        label(g, runes[rune], 114, 505, 23, hue, 159);
        label(g, tip, 449, 505, 21, mint, 466);
        if (fuse > 0)
          line(g, 36, 526, 36 + (648 * fuse) / fuseMax, 526, hue, 6);
      } else {
        slab(g, 90, 487, 540, 39, ink, 12);
        label(g, tip, 360, 506, 21, mint, 519);
      }
    }
  }
  function draw(g: G) {
    back(g, c.t);
    horizon(g, c, 0.4);
    if (lobby) return dailyPage(g);
    if (chase) {
      chase.draw(g);
      if (exit <= 0) return;
    } else drawRoom(g);
    if (exit > 0 && slam <= 0) {
      slab(g, 41, 402, 638, 397, ink, 31);
      g.strokeStyle = rank === 2 ? gold : mint;
      g.lineWidth = 4;
      g.stroke();
      label(g, gradeNames[rank], 360, 463, 47, gold);
      label(g, w.es + "   •   " + w.en, 360, 528, 29, white, 564);
      label(
        g,
        perfect
          ? "¡Perfecto!   ×" + streak
          : "◆ " + gems + "   •   " + mistakes + " errors",
        360,
        581,
        27,
        mint,
      );
      if (!boss) {
        if (canRun())
          label(g, "Fuga  •  Outrun the boulder", 360, 615, 18, white);
        if (spell) label(g, spellTip[spell], 360, 759, 22, gold, 560);
        if (canRun()) {
          slab(g, 60, 634, 218, 102, "#227168", 17);
          label(g, "Salir   ›", 169, 685, 30);
          slab(g, 290, 634, 176, 102, "#984834", 17);
          label(g, "Fuga ↓", 378, 685, 29);
        } else {
          slab(g, 85, 634, 336, 102, "#227168", 17);
          label(g, "Salir   ›", 253, 685, 31);
        }
        slab(g, 478, 634, 180, 102, vaultOpen ? "#fbb950" : "#483946", 17);
        label(g, "tesoro", 568, 685, 27, vaultOpen ? ink : "#bfafa1");
      } else
        label(
          g,
          deck.best()
            ? "New best   •   Blue torch unlocked"
            : "★   " + relics + "   ◆   " + gems,
          360,
          687,
          37,
          gold,
        );
    }
  }
  function paperColor(i: number) {
    return i < end ? "#f5edc3" : "#afa6cf";
  }
  return {
    update,
    draw,
    down,
    up(a) {
      if (statues && holding >= 0) boardUp(a);
      walking = 0;
      if (charging) {
        charging = false;
        hop(charge);
        charge = 0;
      }
    },
    dir: direction,
    act() {
      if (chase && exit <= 0 && !over()) return chase.input(true);
      if (over() || lobby || echo >= 0 || wait > 0 || exit > 0 || launch > 0)
        return;
      started = true;
      activity();
    },
    destroy: off,
    hint() {
      if (chase && exit <= 0) return chase.hint();
      clue = 4;
      c.say(w.es, echo < 0 ? undefined : echo ? 1 : -1);
    },
    solve,
    dbg: () => ({
      chase: chase?.stats(),
      fuse,
      slam,
      caught,
      captures,
      rune,
      sprung,
      seals,
      word,
      part,
      parts,
      start,
      end,
      stage,
      level,
      filled,
      started,
      statues,
      gateRow: court.gate >> 3,
      busy: busy(),
      selected,
      pilgrim,
      roll,
      resets,
      cleanFloor,
      alarm,
      patrol,
      ice,
      echo,
      echoTime,
      shaft,
      water,
      night,
      bridge,
      lit,
      vault,
      vaultOpen,
      spell,
      armor,
      breaks,
      sun,
      sunCoins,
      gliding,
      echoLock,
      pressure,
      stoneX,
      shake,
      mistakes,
      hits,
      streak,
      relics,
      gems,
      ropeX, ropeY, ropeIntent, ropePrize, shortcut, reward: route.reward,
      par,
      rank,
      perfect,
      exit,
      wait,
      slack,
      clue,
      boost,
      invincible,
      rest,
      relay,
      active,
      target,
      cargo,
      packed,
      intercepted,
      volley,
      home,
      launch,
      drop,
      charge,
      charging,
      p: { ...p },
      players: players.map((a) => ({ ...a })),
      mimic,
      chaser,
      eject,
      boss,
      cracks,
      breathe,
      aim,
      breath,
      hazard,
      trapIndex,
      daily: deck.daily(),
      lobby,
      time: deck.time(),
      blue: deck.blue(),
      best: deck.best(),
      ghost: deck.old?.score,
      signature: deck.signature,
      tiles: tiles.map((t) => ({ ...t })),
    }),
  };
}
