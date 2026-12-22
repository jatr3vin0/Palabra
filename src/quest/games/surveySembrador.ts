import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { infer, spread, surveyNear } from "./surveyGrid";

export const sembradorOrders = [
  "Open safe ground and flag the mines. Cut the relay named by the radio.",
  "Chord numbered tiles between tremors, then cut both called relays.",
  "Disarm three relays, then cross the field before the tremor reaches you.",
] as const;

const fields = [
  { start: 30, exit: 5, mines: [0, 9, 12, 16, 21, 35], relays: [1, 15, 28] },
  {
    start: 35,
    exit: 0,
    mines: [1, 5, 7, 15, 21, 26, 27, 30],
    relays: [3, 19, 24],
  },
  {
    start: 30,
    exit: 5,
    mines: [0, 1, 2, 3, 4, 12, 14, 28, 34, 35],
    relays: [8, 17, 25],
  },
] as const;
const land = [
  "THE BURIED ORCHARD",
  "THE BROKEN TERRACE",
  "THE FAULT BELOW",
] as const;
const colors = ["#a9f5b7", "#ffca87", "#b4b5ff"] as const;
const dark = ["#101f25", "#321c1a", "#161531"] as const;
const dirt = ["#364e38", "#633c2b", "#3b3452"] as const;
const numbers = [
  "#8cbea7",
  "#9ef4ff",
  "#c6ffa3",
  "#ffb68d",
  "#ffb9ef",
  "#ffe686",
  "#f397ac",
  "#faf6eb",
  "#ddd",
];
const row = (i: number) => Math.floor(i / 6);
const col = (i: number) => i % 6;
const X = (i: number) => 85 + col(i) * 110;
const Y = (i: number) => 380 + row(i) * 80;
const dirs = ["up", "right", "down", "left"] as const;
const phaseNames = ["SURVEY", "TREMOR", "EXTRACTION"] as const;
const countText = Array.from({ length: 37 }, (_, n) => String(n));
const sweepRows = [2, 4, 1, 5, 0, 3] as const;
type Result = "none" | "strike" | "hurt" | "wrong";

function neighbor(i: number, d: Dir) {
  if (d === "left") return col(i) > 0 ? i - 1 : -1;
  if (d === "right") return col(i) < 5 ? i + 1 : -1;
  if (d === "up") return row(i) > 0 ? i - 6 : -1;
  return row(i) < 5 ? i + 6 : -1;
}
function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  tint = "#fff",
  width = 660,
) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = tint;
  g.fillText(text, x, y, width);
}
export type SurveyKit = { ward: boolean; sonar: boolean };

export function surveySembrador(c: GameCtx) {
  const stock = arenaWords(c);
  const words: Word[] = [];
  const clue = new Int8Array(36);
  const ground = new Uint8Array(36);
  const craters = new Uint8Array(36);
  const relayLive = new Uint8Array(3);
  const queue = new Int8Array(36);
  const previous = new Int8Array(36);
  const at = { x: X(30), y: Y(30) };
  let phase = 0,
    field: (typeof fields)[number] = fields[0],
    cursor = 30,
    pos = 30,
    from = 30;
  let index = 0,
    kit: SurveyKit | undefined,
    ward = false,
    scans = 0,
    spent = 0;
  let flags = 0,
    safe = 0,
    chords = 0,
    cuts = 0,
    goal = 1,
    word = 0,
    options = 0;
  let chordReward = false,
    redFlare = false;
  let walk = 0,
    dest = -1,
    time = 0,
    protection = 0,
    signal = 0,
    cooldown = 0;
  let hold = -1,
    downAt = 0,
    marking = false,
    hintCell = -1,
    hintFlag = false;
  let result: Result = "none";
  let unlocked = false,
    escape = false,
    completed = false,
    caption = false;
  let call = false,
    serial = 0,
    wait = 0,
    tip = "",
    tipTime = 0,
    flare = 0;
  const slot = (cell: number) =>
    (field.relays as readonly number[]).indexOf(cell);
  const voice = () => words[word]?.es ?? "";
  const cycle = () => (phase === 2 ? (escape ? 4.6 : 5.6) : 6.6);
  const sweepAge = () => Math.max(0, escape ? time + 0.92 : time - 2.7);
  const beat = () => sweepAge() % cycle();
  const sweep = () => {
    if (!phase || (!escape && time < 3.25) || beat() < 0.55 || beat() >= 2.75)
      return -1;
    return sweepRows[
      (Math.floor(sweepAge() / cycle()) + phase + (escape ? 2 : 0)) % 6
    ];
  };
  const impact = () => beat() >= (escape ? 1.9 : 2.1);
  const threatened = (cell: number) => sweep() === row(cell) && impact();
  const sayHint = (message: string, seconds = 1.25) => {
    tip = message;
    tipTime = seconds;
  };

  function carry(loadout?: SurveyKit) {
    kit = loadout;
  }
  function ask(next: boolean) {
    if (next) {
      // Keep all available labels, but select only relays still wired to the boss.
      word = (index + phase + cuts) % Math.max(1, options);
      while (options && relayLive[word]) word = (word + 1) % options;
    }
    call = options > 0;
    serial++;
    wait = 2.2;
    caption = false;
  }
  function acknowledge(token: number, readable = false) {
    if (token !== serial) return;
    caption ||= readable;
    wait = 0;
  }
  function reset(stage: number, next: number, earned: boolean) {
    phase = stage;
    index = next;
    field = fields[stage];
    cursor = pos = from = field.start;
    ground.fill(0);
    craters.fill(0);
    relayLive.fill(0);
    for (let i = 0; i < 36; i++) {
      clue[i] = 0;
      for (const mine of field.mines) {
        if (mine === i) {
          clue[i] = -1;
          break;
        }
        if (surveyNear[i].includes(mine)) clue[i]++;
      }
    }
    safe = spread(clue, ground, field.start);
    flags = chords = cuts = options = 0;
    goal = stage + 1;
    ward = earned || !!kit?.ward;
    scans = kit?.sonar ? 2 : 1;
    spent = 0;
    marking =
      unlocked =
      escape =
      call =
      completed =
      caption =
      chordReward =
      redFlare =
        false;
    result = "none";
    hold = dest = hintCell = -1;
    time = cooldown = wait = tipTime = flare = walk = protection = signal = 0;
    serial++;
  }
  function report(kind: Result, cell: number) {
    at.x = X(cell);
    at.y = Y(cell);
    result = kind;
  }
  function hurt(cell: number, wrong = false) {
    if (!wrong && protection > 0) return;
    const x = X(cell),
      y = Y(cell);
    flare = wrong ? 0.62 : 0.85;
    redFlare = true;
    protection = 1.12;
    c.fx.burst(x, y, wrong ? "#ff448b" : "#ff7e45", 72);
    c.fx.burst(x, y, "#fff3b0", 28);
    if (wrong) {
      sayHint("RADIO  ·  " + voice(), 1.9);
      cooldown = 0.5;
      ask(false);
      report("wrong", cell);
    } else if (ward) {
      ward = false;
      sayHint("WARD BROKE");
      c.sfx("flip");
    } else {
      sayHint("GROUND SHOCK");
      report("hurt", cell);
    }
  }
  function complete(cell: number) {
    completed = true;
    c.fx.burst(X(cell), Y(cell), colors[phase], 100);
    c.sfx("win");
    report("strike", cell);
  }
  function inspect() {
    if (
      unlocked ||
      safe !== 36 - field.mines.length ||
      flags !== field.mines.length
    )
      return;
    unlocked = true;
    options = stock.deal(words, index + phase);
    goal = Math.min(goal, options);
    ask(true);
    c.fx.burst(X(field.relays[0]), Y(field.relays[0]), colors[phase], 54);
    c.sfx("win");
  }
  function flag(i: number) {
    if (ground[i] === 1 || craters[i] || unlocked) return;
    const set = ground[i] !== 2;
    ground[i] = set ? 2 : 0;
    flags += set ? 1 : -1;
    c.sfx("tick");
    inspect();
  }
  function dig(i: number) {
    if (ground[i]) return;
    if (threatened(i)) {
      hurt(i);
      return;
    }
    if (clue[i] < 0) {
      craters[i] = 1;
      ground[i] = 2;
      flags++;
      hurt(i);
      return;
    }
    const opened = spread(clue, ground, i);
    safe += opened;
    c.fx.burst(X(i), Y(i), colors[phase], opened > 1 ? 30 : 12);
  }
  function chord(i: number) {
    let marked = 0;
    for (const j of surveyNear[i]) if (ground[j] === 2) marked++;
    if (marked !== clue[i]) {
      sayHint("Match the number of flags first");
      return;
    }
    const before = safe;
    let opened = false;
    for (const j of surveyNear[i]) {
      if (ground[j]) continue;
      opened = true;
      dig(j);
      if (protection > 0) break;
    }
    if (opened) {
      chords++;
      c.sfx("flip");
      if (!chordReward && phase && safe - before > 1) {
        chordReward = true;
        scans++;
        sayHint("CLEAN CHORD  ·  +1 SONAR");
        c.fx.burst(X(i), Y(i), "#9effed", 42);
      }
    }
  }
  function cut(i: number) {
    const relay = slot(i);
    if (
      relay < 0 ||
      relay >= options ||
      relayLive[relay] ||
      cooldown > 0 ||
      wait > 0
    )
      return;
    if (relay !== word) {
      hurt(i, true);
      return;
    }
    relayLive[relay] = 1;
    cuts++;
    flare = 0.43;
    redFlare = false;
    c.fx.burst(X(i), Y(i), "#fff8c6", 96);
    c.fx.burst(X(i), Y(i), colors[phase], 52);
    c.sfx("pop");
    if (cuts < goal) {
      ask(true);
      cooldown = 0.34;
    } else {
      serial++;
      call = false;
      if (phase < 2) complete(i);
      else {
        escape = true;
        pos = from = cursor = field.start;
        time = 0;
        sayHint("REACH THE FAR GATE", 2.5);
      }
    }
  }
  function nextStep(goalCell: number) {
    if (goalCell < 0 || ground[goalCell] !== 1 || pos === goalCell) return -1;
    previous.fill(-1);
    previous[pos] = pos;
    queue[0] = pos;
    let head = 0,
      tail = 1;
    const hazard = sweep();
    while (head < tail && previous[goalCell] < 0) {
      const p = queue[head++];
      for (const d of dirs) {
        const i = neighbor(p, d);
        if (i < 0 || previous[i] >= 0 || ground[i] !== 1 || row(i) === hazard)
          continue;
        previous[i] = p;
        queue[tail++] = i;
      }
    }
    if (previous[goalCell] < 0) return -1;
    let i = goalCell;
    while (previous[i] !== pos) i = previous[i];
    return i;
  }
  function walkTo(i: number) {
    if (i < 0 || ground[i] !== 1 || walk > 0) return;
    from = pos;
    pos = cursor = i;
    walk = 0.15;
  }
  function operate(i: number) {
    if (completed) return;
    if (escape) {
      if (ground[i] !== 1) {
        sayHint("Stay on the opened ground");
        return;
      }
      if (Math.abs(col(i) - col(pos)) + Math.abs(row(i) - row(pos)) !== 1) {
        sayHint("Step onto an adjacent open tile");
        return;
      }
      dest = i;
    } else if (unlocked) cut(i);
    else if (marking) flag(i);
    else {
      if (ground[i] === 1) chord(i);
      else dig(i);
      inspect();
    }
  }
  let pointer = -1;
  function cancel() {
    pointer = hold = dest = -1;
  }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const events = [
      "pointerdown",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const;
    // The grid takes one deliberate input at a time. Another finger must not
    // release the first finger's hold and turn a flag into an accidental dig.
    function isolate(event: PointerEvent) {
      if (!live() || event.pointerType !== "touch") return;
      if (event.type === "pointerdown" && pointer < 0) {
        pointer = event.pointerId;
        return;
      }
      if (event.pointerId === pointer) {
        pointer = -1;
        if (event.type === "pointerup") return;
        cancel();
      }
      event.stopImmediatePropagation();
    }
    for (const event of events) canvas.addEventListener(event, isolate, true);
    return () => {
      for (const event of events)
        canvas.removeEventListener(event, isolate, true);
    };
  }
  function down(p: Pt) {
    if (completed) return;
    if (p.y > 855 && p.y < 943) {
      hold = -1;
      if (escape) return;
      if (unlocked) {
        if (p.x > 465) {
          caption = true;
          serial++;
          call = !!voice();
        }
      } else if (p.x < 478) marking = p.x >= 251;
      else sonar();
      return;
    }
    const x = Math.floor((p.x - 30) / 110);
    const y = Math.floor((p.y - 340) / 80);
    if (x < 0 || x > 5 || y < 0 || y > 5) return;
    cursor = hold = y * 6 + x;
    downAt = c.t;
  }
  function up() {
    const tile = hold;
    hold = -1;
    if (tile >= 0) {
      if (!escape && !unlocked && c.t - downAt >= 0.5) flag(tile);
      else operate(tile);
    }
  }
  function dir(d: Dir) {
    const i = neighbor(escape ? pos : cursor, d);
    if (escape) {
      dest = -1;
      walkTo(i);
    } else if (i >= 0) cursor = i;
    else if (d === "down" && !unlocked) {
      marking = !marking;
      c.sfx("tick");
    }
  }
  function logic(free = false) {
    const move = infer(clue, ground);
    if (!move) {
      sayHint("Recheck your flags against the number");
      return;
    }
    if (!free) spent++;
    hintCell = Math.abs(move) - 1;
    hintFlag = move < 0;
    signal = 3;
    sayHint(hintFlag ? "SONAR  ·  FLAG THE RING" : "SONAR  ·  DIG THE RING");
    c.fx.burst(X(hintCell), Y(hintCell), "#a6fff9", 18);
  }
  function sonar() {
    if (spent < scans) logic();
    else sayHint("Sonar depleted");
  }
  function hint() {
    if (escape) {
      const i = nextStep(field.exit);
      if (i >= 0) {
        hintCell = i;
        hintFlag = false;
        signal = 2.6;
      } else sayHint("Wait for the marked terrace to settle");
    } else if (unlocked) {
      caption = true;
      serial++;
      call = !!voice();
    } else logic(true);
  }
  function guide() {
    if (completed) return;
    if (escape) {
      const i = nextStep(field.exit);
      if (i >= 0) walkTo(i);
      return;
    }
    if (unlocked) {
      cut(field.relays[word]);
      return;
    }
    const move = infer(clue, ground);
    if (move < 0) flag(-move - 1);
    if (move > 0) {
      const i = move - 1;
      if (row(i) === sweep()) return;
      // Chord only a cluster with safe neighbors outside the active tremor.
      for (const p of surveyNear[i]) {
        if (ground[p] !== 1 || !clue[p]) continue;
        let ready = true,
          marked = 0,
          closed = 0;
        for (const j of surveyNear[p]) {
          if (ground[j] === 2) marked++;
          if (!ground[j]) {
            if (row(j) === sweep()) ready = false;
            closed++;
          }
        }
        if (ready && closed > 1 && marked === clue[p]) {
          chord(p);
          inspect();
          return;
        }
      }
      dig(i);
      inspect();
    }
  }
  function step(dt: number) {
    time += dt;
    cooldown = Math.max(0, cooldown - dt);
    protection = Math.max(0, protection - dt);
    signal = Math.max(0, signal - dt);
    flare = Math.max(0, flare - dt);
    tipTime = Math.max(0, tipTime - dt);
    walk = Math.max(0, walk - dt);
    if (wait > 0) {
      wait -= dt;
      if (wait <= 0) caption = true;
    }
    if (hold >= 0 && !escape && !unlocked && c.t - downAt >= 0.5) {
      flag(hold);
      hold = -1;
    }
    if (escape && !completed) {
      if (threatened(pos) && protection <= 0) {
        hurt(pos);
        // An impact throws the surveyor back to the previous safe tile.
        if (row(from) !== sweep()) pos = cursor = from;
        dest = -1;
      } else if (pos === field.exit && walk <= 0) complete(pos);
      else if (dest >= 0 && walk <= 0) {
        walkTo(dest);
        dest = -1;
      }
    }
    const out = result;
    result = "none";
    return out;
  }
  let captionLine = "";
  let statusLine = "";
  const mineLabel = "MINEFIELD";
  function drawBoss(g: G, reduced: boolean) {
    const wave = reduced ? 0 : Math.sin(time * 2.3);
    const lunge = sweep() >= 0 ? (impact() ? 34 : -12) : 0;
    g.save();
    g.translate(374, 242 + wave * 8 + lunge);
    oval(g, 0, 46, 147, 24, "#080d14a5");
    for (let k = -1; k <= 1; k += 2) {
      const wing = 118 + wave * 17;
      g.strokeStyle = colors[phase];
      g.lineWidth = 3;
      g.fillStyle = dirt[phase];
      g.beginPath();
      g.moveTo(k * 24, -25);
      g.lineTo(k * wing, -50 - lunge);
      g.lineTo(k * 153, 16);
      g.lineTo(k * 75, 38);
      g.closePath();
      g.fill();
      g.stroke();
      line(g, k * 65, 21, k * wing, -45 - lunge, "#131a25", 9);
      line(g, k * 44, 29, k * 78, 48, "#141924", 8);
    }
    g.fillStyle = "#0b141f";
    g.strokeStyle = colors[phase];
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-57, -39);
    g.lineTo(0, -74);
    g.lineTo(57, -39);
    g.lineTo(39, 33);
    g.lineTo(0, 56);
    g.lineTo(-39, 33);
    g.closePath();
    g.fill();
    g.stroke();
    ring(g, 0, 0, 22 + flare * 24, colors[phase], 6);
    oval(g, 0, 0, 11, 11, sweep() >= 0 ? "#ff704e" : "#fff7bd");
    for (let i = 0; i < goal; i++) {
      const x = (i - (goal - 1) / 2) * 28;
      oval(g, x, 38, 5, 5, i < cuts ? "#647486" : "#fff9bd");
    }
    g.restore();
  }
  function paint(g: G, intro: boolean, done: boolean, reduced: boolean) {
    g.fillStyle = dark[phase];
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 7; i++) {
      const x = 15 + i * 113;
      line(g, x, 172, x - 58, 848, dirt[phase], 18);
      line(g, x, 172, x - 58, 848, dark[phase], 9);
    }
    drawBoss(g, reduced);
    label(g, land[phase], 360, 144, 24, colors[phase]);
    label(g, "SEMBRADOR DE TROPIEZOS", 360, 177, 30);
    label(
      g,
      tipTime > 0
        ? tip
        : escape
          ? "Reach the gate on open tiles"
          : unlocked
            ? caption
              ? captionLine
              : "Listen, then cut the matching relay"
            : sembradorOrders[phase],
      360,
      314,
      22,
    );
    slab(g, 20, 329, 680, 506, "#0a1119", 17);
    const sweeping = sweep();
    for (let i = 0; i < 36; i++) {
      const x = X(i),
        y = Y(i),
        open = ground[i] === 1,
        marked = ground[i] === 2;
      const relay = unlocked ? slot(i) : -1;
      const hot = row(i) === sweeping;
      slab(
        g,
        x - 50,
        y - 37,
        100,
        75,
        hot && impact() ? "#802d42" : open ? "#1b2d37" : dirt[phase],
        7,
      );
      if (!open) {
        slab(g, x - 47, y - 36, 94, 63, hot ? "#965347" : dirt[phase], 7);
        line(g, x - 35, y - 27, x + 35, y - 27, "#ffffff38", 2);
        line(g, x - 27, y + 28, x + 35, y + 28, "#111725", 4);
      }
      if (hot) {
        line(
          g,
          x - 45,
          y + 30,
          x + 45,
          y + 30,
          impact() ? "#ff553b" : "#ffb06a",
          impact() ? 8 : 3,
        );
        line(g, x - 45, y - 31, x + 45, y - 31, "#ffae6c", 2);
      }
      if (marked) {
        if (craters[i]) ring(g, x, y, 20, "#e5755f", 5);
        line(g, x - 10, y - 18, x - 10, y + 19, "#f8fce7", 4);
        g.fillStyle = craters[i] ? "#ff7952" : "#ffc578";
        g.beginPath();
        g.moveTo(x - 10, y - 19);
        g.lineTo(x + 20, y - 11);
        g.lineTo(x - 10, y + 1);
        g.fill();
      } else if (open && (!unlocked || relay < 0)) {
        if (clue[i]) label(g, countText[clue[i]], x, y, 34, numbers[clue[i]]);
        else oval(g, x, y, 4, 4, "#83a5a8");
      }
      if (relay >= 0 && relay < options && !escape) {
        const live = relayLive[relay] === 0;
        slab(g, x - 47, y - 30, 94, 60, live ? "#31464d" : "#172b30", 9);
        ring(g, x, y - 9, 8, live ? "#ffe7a6" : "#82c8b5", 3);
        label(
          g,
          live ? words[relay].en : "CUT",
          x,
          y + 13,
          17,
          live ? "#fff1c5" : "#9accbd",
          87,
        );
      }
      if (escape && i === field.exit) {
        slab(g, x - 27, y - 31, 54, 62, "#276255", 6);
        ring(g, x, y - 2, 16, "#dfffbd", 4);
        label(g, "EXIT", x, y + 22, 13, "#fff");
      }
      if (signal > 0 && i === hintCell) {
        ring(g, x, y, 32, "#affff5", 4);
        label(
          g,
          hintFlag ? "FLAG" : escape ? "STEP" : "DIG",
          x,
          y + 22,
          14,
          "#affff5",
        );
      }
    }
    if (escape) {
      const t = walk / 0.15;
      const x = X(pos) + (X(from) - X(pos)) * t;
      const y = Y(pos) + (Y(from) - Y(pos)) * t;
      oval(g, x, y + 18, 23, 8, "#0b1128");
      slab(g, x - 12, y - 13, 24, 32, "#73e6cf", 7);
      oval(g, x, y - 16, 11, 10, "#ffe2ab");
      line(g, x - 12, y - 21, x + 12, y - 21, "#bcfbde", 5);
    } else {
      ring(g, X(cursor), Y(cursor), 35, "#fff8c6a6", 2);
    }
    glass(g, 23, 850, 674, 90, "#142c39", 16);
    if (escape)
      label(
        g,
        "TAP AN ADJACENT TILE  ·  ARROWS STEP",
        360,
        893,
        23,
        colors[phase],
      );
    else if (unlocked) {
      label(
        g,
        "RELAYS " + countText[cuts] + " / " + countText[goal],
        249,
        892,
        24,
        colors[phase],
      );
      slab(g, 479, 868, 198, 53, "#3a5558", 10);
      label(g, "REPLAY", 578, 895, 24);
    } else {
      slab(g, 40, 864, 192, 43, marking ? "#263745" : "#36645f", 8);
      slab(g, 260, 864, 192, 43, marking ? "#855830" : "#263745", 8);
      slab(g, 480, 864, 192, 43, "#324860", 8);
      label(g, "DIG", 136, 888, 22);
      label(g, "FLAG", 356, 888, 22);
      label(g, "SONAR " + countText[scans - spent], 576, 888, 22);
      label(g, statusLine, 360, 923, 16, "#d7f2f7");
    }
    label(
      g,
      phaseNames[phase] +
        "  " +
        countText[phase + 1] +
        " / 3" +
        (ward ? "  ·  WARD" : ""),
      360,
      963,
      20,
      colors[phase],
    );
    if (flare > 0 && !reduced) {
      g.globalAlpha = flare * 0.18;
      g.fillStyle = redFlare ? "#ff6196" : "#fff2b2";
      g.fillRect(0, 152, 720, 680);
      g.globalAlpha = 1;
    }
    if (intro || done) {
      slab(g, 45, 454, 630, 119, "#0c1629eb", 12);
      label(
        g,
        done ? "THE ROAD IS OPEN" : phaseNames[phase],
        360,
        491,
        39,
        colors[phase],
      );
      label(
        g,
        done ? "Sembrador defeated" : sembradorOrders[phase],
        360,
        540,
        22,
      );
    }
  }
  function update(dt: number) {
    const out = step(dt);
    if (!statusLine || statusSafe !== safe || statusFlags !== flags) {
      statusSafe = safe;
      statusFlags = flags;
      statusLine =
        countText[safe] +
        " OPEN  ·  " +
        countText[flags] +
        " / " +
        countText[field.mines.length] +
        " FLAGS  ·  HOLD A TILE TO FLAG";
    }
    return out;
  }
  let statusSafe = -1,
    statusFlags = -1;
  return {
    reset,
    carry,
    down,
    up,
    dir,
    act: () => operate(cursor),
    hint,
    guide,
    step: update,
    paint,
    mark: () => at,
    remember: stock.remember,
    takeCall: () => {
      const pending = call;
      if (pending) captionLine = "CUT  ·  " + voice();
      call = false;
      return pending;
    },
    word: voice,
    version: () => serial,
    acknowledge,
    cancel,
    listen,
    gap: () =>
      escape
        ? "Reach the far gate"
        : unlocked
          ? "Cut the called relay"
          : mineLabel,
    debug: () => ({
      phase,
      time,
      walk,
      grounds: Array.from(ground),
      clues: Array.from(clue),
      safe,
      flags,
      chords,
      cuts,
      goal,
      ward,
      scans,
      spent,
      unlocked,
      word,
      serial,
      caption,
      wait,
      options,
      armed: Array.from(relayLive),
      words: words.slice(0, options).map((item) => item.es),
      relays: field.relays,
      tel: sweep(),
      impact: impact(),
      escape,
      pos,
      exit: field.exit,
      cursor,
      completed,
      hintCell,
      marking,
      craters: Array.from(craters),
    }),
  };
}
