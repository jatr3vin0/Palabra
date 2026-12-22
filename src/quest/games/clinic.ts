import type { WardKit } from "./rencorWard";
import type { GameCtx, Round, Scene, Pt } from "../engine";
import { clamp } from "../draw";
import { T } from "../spoken";
import { stageIndex, onSurge } from "./review";
import { onBoardInterrupt } from "./interrupt";
import { earnedPower } from "./coach";
import {
  Bottle,
  H,
  W,
  order,
  wave,
  type Exposure,
  type GermAction,
  type Wave,
  type Dose,
} from "./wardBoard";
import { setPiece } from "./scenery";
import { horizon } from "./horizons";
import { oval, slab, line, type G } from "./field";
import { clinicPlans } from "./clinicPlans";
const colors = ["#f94865", "#ffbe21", "#359eff", "#c278ff"],
  ink = "#081630",
  mint = "#69ffce",
  gold = "#ffdd71",
  white = "#fff";
const names = [T.gridRed, T.gridGold, T.gridBlue],
  verbs = [T.wardMove, T.wardMultiply, T.wardFreeze],
  parts = [T.wardThroat, T.wardStomach, T.wardEar],
  symptoms = [T.wardHigh, T.wardHead, T.wardCough],
  counts = [
    T.pairCount1,
    T.pairCount2,
    T.pairCount3,
    T.pairCount4,
    T.pairCount5,
  ],
  stars = [T.wardStar, T.wardTwo, T.wardThree],
  attack = [T.wardRed, T.wardGold, T.wardBlue],
  agents = [T.wardAntRed, T.wardAntGold, T.wardAntBlue],
  thermal = [T.wardNormal, T.wardHot, T.wardHigh];
const label = (
  g: G,
  s: string,
  x: number,
  y: number,
  size = 22,
  col = white,
  max = 680,
) => {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(s, x, y, max);
};
function icon(
  g: G,
  x: number,
  y: number,
  r: number,
  k: number,
  germ = false,
  t = 0,
) {
  const col = colors[k] || white;
  if (germ)
    for (let j = 0; j < 7; j++) {
      const a = j * 0.897 + t,
        d = r * (1 + 0.07 * Math.sin(t * 6 + j));
      line(g, x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, col, r * 0.23);
      oval(
        g,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        r * 0.14,
        r * 0.14,
        col,
      );
    }
  oval(g, x, y + r * 0.14, r, r, "#02091d");
  oval(g, x, y, r * 0.96, r * 0.96, col);
  oval(g, x - r * 0.3, y - r * 0.51, r * 0.4, r * 0.23, "#ffffff81");
  if (k === 0) oval(g, x, y, r * 0.36, r * 0.36, ink);
  if (k === 1) {
    g.beginPath();
    g.moveTo(x, y - r * 0.5);
    g.lineTo(x - r * 0.5, y + r * 0.35);
    g.lineTo(x + r * 0.5, y + r * 0.35);
    g.fillStyle = ink;
    g.fill();
  }
  if (k === 2) slab(g, x - r * 0.36, y - r * 0.36, r * 0.72, r * 0.72, ink, 2);
  if (k === 3) label(g, "★", x, y, r * 1.4);
  if (germ)
    for (let j = -1; j <= 1; j += 2)
      line(
        g,
        x + j * r * 0.12,
        y - r * 0.28,
        x + j * r * 0.58,
        y - r * 0.55,
        white,
        r * 0.14,
      );
}
const isCore = (a: Bottle["a"][number]) => a?.kind === "core";
const size = 37,
  Y = 288;
type Mode = "clinic" | "ward" | "duel" | "endless";
type Activity = {
  time: number;
  next: number;
  offset: number;
  pending?: GermAction;
  completed?: GermAction;
  animation: number;
  announced: boolean;
  listening: boolean;
  voiceWait: number;
};
const windup = 1.4;
const voiceGrace = 3;
const hop = 0.38;
const noSpeechAction = () => {};
const behaviorCue = (action: GermAction) =>
  action.parent.k === 0 &&
  Math.floor(action.source / W) !== Math.floor(action.cell / W)
    ? T.wardJump
    : verbs[action.parent.k];
export function clinic(c: GameCtx): Scene & { wardKit: () => WardKit } {
  c.manualEnd = true;
  const stage = stageIndex(c),
    level = stage + 1,
    plan = clinicPlans[stage],
    treatmentLabel = names[plan.color] + " · " + plan.prize,
    back = setPiece("pildoras");
  let mode: Mode = level === 10 ? "ward" : "clinic",
    rooms: Bottle[] = [],
    activeBottles: Bottle[] = [],
    activity: Activity[] = [],
    room = 0,
    b: Bottle,
    enemy: Bottle,
    rd: Round;
  let dose: Dose,
    queue: Dose[] = [],
    hold: Dose | undefined,
    swap = false,
    armed = false,
    x = 3,
    y = 1,
    rot = 0,
    split = false,
    tail = -1,
    turn = 0,
    score = 0,
    heat = 0,
    slow = 0,
    fall = 0,
    age = 0,
    clock = 0,
    flip = 0,
    flipped = false,
    spread = 0,
    threatened = -1,
    queuedRoom = -1,
    nextRoom = 1,
    contained = 0,
    infections = 0,
    quarantine = 0,
    alertSpoken = false,
    rival = 0,
    combo = 0,
    limit = 0,
    outbreak = 0,
    won = 0,
    ended = false,
    notice = "",
    note = 0,
    delay = 0,
    dropTime = 0,
    dropY = 0,
    shaking = 0,
    aim = -1,
    drag = false,
    lastX = 0,
    injury = 0,
    first = true,
    charge = 0,
    feverTime = 0,
    rapid = 0,
    inspect = false,
    wild = false,
    spun = false,
    preview = 1,
    tri = false,
    shield = false,
    treatment = false,
    balanceTime = 0;
  const campaign = () => mode === (level === 10 ? "ward" : "clinic");
  let exposure: Exposure | undefined;
  const prev = [0, 0, 0],
    voice: string[] = [];
  let voiceTime = 0;
  const left = () => 360 - (b.width * size) / 2;
  const col = (i: number) => left() + (i + 0.5) * size;
  const row = (i: number) => Y + ((b.up ? H - i - 1 : i) + 0.5) * size;
  function say(s: string) {
    if (!voice.includes(s) && voice.length < 4) voice.push(s);
  }
  function flash(s: string) {
    notice = s;
    note = 1.65;
  }
  function reward(s: string) {
    flash(s);
    say(s);
  }
  function read() {
    rd = c.round(2, { speak: false });
    armed = false;
    c.say(rd.target.es);
    voiceTime = 1.3;
  }
  function unlock() {
    try {
      return Number(localStorage.getItem("pal.ward.stars")) || 0;
    } catch {
      return 0;
    }
  }
  let bank = unlock(),
    aimX = 360,
    aimY = 550,
    boltColor = 0,
    shotTime = 0,
    shotLength = 0,
    shotBit = 0,
    shotX = 360,
    serum = 0,
    pulse = 0,
    patientTime = 0;
  const symptom = () => (b.hp ? order[b.max - b.hp] : (stage + room) % 3);
  function roll(): Dose {
    const k = Math.floor(Math.random() * 3);
    return {
      colors: [k, Math.floor(Math.random() * 3)],
      spot: false,
      super: false,
    };
  }
  function start(m: Mode) {
    mode = m;
    room = 0;
    turn =
      score =
      clock =
      outbreak =
      heat =
      combo =
      spread =
      flip =
      won =
      age =
      delay =
        0;
    flipped = false;
    threatened = queuedRoom = -1;
    nextRoom = (level % 2) + 1;
    contained = infections = quarantine = 0;
    alertSpoken = false;
    exposure = undefined;
    first = true;
    treatment = false;
    balanceTime = 0;
    voice.length = 0;
    serum = pulse = patientTime = 0;
    rooms =
      m === "ward"
        ? [0, 1, 2].map(
            (i) =>
              new Bottle(
                level,
                i,
                Math.ceil(c.goal * 0.61) + 1,
                i === 2 ? 3 : 0,
              ),
          )
        : [
            new Bottle(
              level,
              0,
              c.goal + Math.ceil(c.goal * 0.85),
              level === 5 ? 3 : 0,
            ),
          ];
    b = rooms[0];
    enemy = new Bottle(1, 0, 14);
    activeBottles = m === "duel" ? [...rooms, enemy] : rooms;
    activity = activeBottles.map((_, i) => ({
      time: 2.3 + (10 - level) * 0.075 + i * 0.62,
      next: i % Math.max(1, Math.min(3, level - 1)),
      offset: i + level,
      animation: 0,
      announced: false,
      listening: false,
      voiceWait: 0,
    }));
    limit = rooms.reduce((n, a) => n + a.par, 0) + c.goal + 9;
    preview = bank >= 1 ? 3 : 1;
    tri = bank >= 3;
    wild = bank >= 2;
    queue = [roll(), roll(), roll()];
    hold = undefined;
    charge = feverTime = rapid = 0;
    inspect = false;
    shield = false;
    slow = 0;
    rival = 0;
    prev.fill(0);
    read();
    say(b.narrow ? T.wardNarrow : b.width === 9 ? T.wardWide : T.wardCure);
    if (b.hp) say(T.wardOrder);
    else say(symptoms[symptom()]);
    next();
  }
  function next() {
    if (ended || won) return;
    if (queuedRoom >= 0) {
      if (queuedRoom !== room && !rooms[queuedRoom].sealed) select(queuedRoom);
      queuedRoom = -1;
    }
    if (armed && c.progress < c.goal) read();
    dose = queue.shift()!;
    queue.push(roll());
    const suggest = bestTarget();
    // Once visible in the queue, the colors stay fixed until a power-up upgrades them.
    if (suggest >= 0) queue[2].colors[0] = b.a[suggest]!.k;
    if (!turn && suggest >= 0) dose.colors[0] = b.a[suggest]!.k;
    if (wild && dose.colors.length === 2) {
      dose.colors[1] = 3;
      wild = false;
    }
    if (tri && (turn + 3) % 6 === 4) {
      const first = queue[2].colors[0];
      queue[2].colors = [first, (first + 1) % 3, (first + 2) % 3];
    }
    dose.super = charge >= 3;
    if (dose.super) {
      charge = 0;
      reward(T.wardFever);
    }
    dose.spot = level >= 3 && turn % 7 === 4;
    split = swap = spun = false;
    tail = -1;
    rot = 0;
    y = 1;
    x = Math.floor(b.width / 2) - 1;
    age = fall = 0;
    // A stack under the center nozzle need not block the entire neck.
    // Shift to the nearest full-width inlet before spending shield or life.
    if (!inlet()) {
      if (!shield) {
        c.hurt(360, Y);
        injury = 1;
      } else shield = false;
      for (let i = 0; i < b.a.length; i++) {
        const a = b.a[i];
        if (a && (a.kind === "dose" || a.kind === "junk")) b.a[i] = null;
      }
      if (!inlet()) fail();
    }
  }
  function inlet() {
    for (let offset = 0; offset < b.width; offset++) {
      if (fit(x - offset, y, 0)) {
        x -= offset;
        return true;
      }
      if (offset && fit(x + offset, y, 0)) {
        x += offset;
        return true;
      }
    }
    return false;
  }
  function bestTarget() {
    let id = -1,
      score = -1e9;
    for (let j = 0; j < b.width; j++) {
      const h = b.top(j),
        a = b.a[h * W + j];
      if (!a || a.kind === "wall") continue;
      const s =
        (a.kind === "core" ? 300 : a.kind === "germ" ? 100 : 0) +
        (a.k === symptom() ? 4 : 0) -
        h;
      if (s > score) {
        score = s;
        id = h * W + j;
      }
    }
    return id;
  }
  function dx(r: number) {
    return r === 0 ? 1 : r === 2 ? -1 : 0;
  }
  function dy(r: number) {
    return r === 1 ? 1 : r === 3 ? -1 : 0;
  }
  function fit(cx: number, cy: number, r: number, n = dose.colors.length) {
    for (let i = 0; i < n; i++) {
      const u = cx + i * dx(r),
        v = cy + i * dy(r);
      if (u < 0 || u >= b.width || v < 0 || v >= H || b.a[v * W + u])
        return false;
    }
    return true;
  }
  function bottom(cx = x, cy = y, r = rot, n = dose.colors.length) {
    while (fit(cx, cy + 1, r, n)) cy++;
    return cy;
  }
  function move(nx: number) {
    if (fit(nx, y, rot)) x = nx;
  }
  function rotate() {
    for (const d of [0, -1, 1, -2, 2])
      if (fit(x + d, y, (rot + 1) % 4)) {
        x += d;
        rot = (rot + 1) % 4;
        c.sfx("tick");
        return;
      }
  }
  function separate() {
    if (split || dose.colors.length !== 2) return;
    split = true;
    tail = dose.colors.pop()!;
    reward(T.wardSplit);
    say(T.wardHalf);
    c.sfx("flip");
  }
  function keep() {
    if (swap || split) return;
    const other = hold ?? queue[0];
    if (!fit(x, y, 0, other.colors.length)) return;
    if (!hold) {
      queue.shift();
      queue.push(roll());
    }
    hold = dose;
    dose = other;
    swap = true;
    rot = 0;
    c.sfx("flip");
  }
  // A fast physical cure (or an early bank in Epidemia) can leave
  // prescriptions outstanding. Keep the cure, then deliver those doses.
  let dispatch = 0,
    rail = 0,
    flight = 0,
    recovery = 0,
    receipt = 0;
  const nozzle = () => 360 + 242 * Math.sin(rail);
  const bay = () => (nozzle() < 280 ? 0 : nozzle() > 440 ? 1 : -1);
  function discharge(grade: number) {
    if (c.progress >= c.goal) {
      won = grade;
      delay = mode === "endless" ? 1 : 3.1;
      return;
    }
    dispatch = grade;
    aim = -1;
    drag = false;
    voice.length = 0;
    if (armed) read();
    else c.say(rd.target.es);
  }
  function delivery(dt: number) {
    if (recovery > 0) {
      recovery = Math.max(0, recovery - dt);
      if (!recovery) {
        if (receipt === 1) read();
        else c.say(rd.target.es);
        receipt = 0;
      }
      return;
    }
    if (!flight) {
      rail += dt * (slow > 0 ? 0.85 : 1.24 + stage * 0.046);
      return;
    }
    flight = Math.max(0, flight - dt);
    if (flight) return;
    const i = bay(),
      x = nozzle();
    const correct = i >= 0 && rd.options[i] === rd.target;
    if (i < 0) {
      c.hurt(x, 703);
    } else c.answer(correct, x, 703, rd.target);
    receipt = correct ? 1 : -1;
    c.fx.burst(x, 703, correct ? mint : colors[0], 42);
    if (correct) {
      score += 75;
      c.extraCoins++;
      if (c.progress >= c.goal) {
        won = dispatch;
        dispatch = 0;
        delay = 2;
        c.fx.confetti(720);
        return;
      }
    }
    recovery = correct ? 0.85 : 1.65;
  }
  function drawDelivery(g: G) {
    const x = nozzle(),
      y = 394 + 302 * (1 - flight / 0.5) ** 2;
    slab(g, 24, 192, 672, 777, ink, 30);
    label(g, "Deliver the last doses", 360, 238, 34, mint);
    label(
      g,
      "Drop over the matching bin  •  " + c.progress + " / " + c.goal,
      360,
      286,
      25,
    );
    label(g, rd.target.es, 360, 332, 33, gold, 605);
    for (let i = 0; i < 2; i++) {
      const cx = i ? 566 : 154;
      const selected = bay() === i;
      slab(g, cx - 126, 430, 252, 371, "#122d48", 22);
      slab(g, cx - 126, 665, 252, 136, selected ? "#157c82" : "#345579", 22);
      slab(g, cx - 126, 661, 252, 11, selected ? mint : "#66a7d0", 5);
      c.item(
        g,
        rd.options[i],
        rd.options[0].emoji && rd.options[1].emoji ? "w2p" : "w2e",
        cx,
        565,
        115,
        {
          hl: c.hintOn && rd.options[i] === rd.target ? 1 : 0,
        },
      );
    }
    slab(g, 293, 660, 134, 144, "#872e43", 15);
    label(g, "×", 360, 728, 75, white);
    line(g, 75, 377, 645, 377, "#718dab", 12);
    line(g, x, 402, x, 655, bay() < 0 ? "#ff7346" : "#76e4ff", 3);
    slab(g, x - 47, 363, 94, 29, gold, 10);
    if (!recovery) {
      const cy = flight ? y : 408;
      oval(g, x, cy, 33, 19, "#f9f4f0");
      oval(g, x - 15, cy, 19, 19, "#fa505d");
      oval(g, x - 17, cy - 7, 9, 4, "#ffbec6");
    }
    slab(
      g,
      67,
      835,
      586,
      104,
      recovery ? (receipt > 0 ? "#11865c" : "#923246") : "#23658c",
      24,
    );
    label(
      g,
      recovery
        ? receipt > 0
          ? "✓   +75   ◆ +1"
          : rd.target.es + " · " + rd.target.en
        : "▼   Soltar",
      360,
      886,
      33,
      white,
      555,
    );
  }
  function fire() {
    if (dispatch) {
      if (!flight && !recovery && !c.over) {
        flight = 0.5;
        c.sfx("tick");
      }
      return;
    }
    if (dropTime || delay || won || ended) return;
    dropY = bottom();
    dropTime = 0.27;
    drag = false;
    if (dropY - y >= 4 && voiceTime <= 0) {
      c.say(dropY - y >= 8 ? T.wardTaller : T.wardTall);
      voiceTime = 0.74;
    }
    if (dropY - y >= 8) flash(T.wardTaller);
    else if (dropY - y >= 4) flash(T.wardTall);
  }
  function fail() {
    if (!ended) {
      ended = true;
      c.finish(false);
    }
  }
  function cure(w: Wave) {
    if (room === threatened) resolveThreat(true);
    b.sealed = true;
    const par = b.turns <= b.par,
      grade = par ? (w.chain > 1 ? 3 : 2) : 1;
    c.extraCoins += grade * 2;
    score += grade * 500;
    bank += grade;
    try {
      localStorage.setItem("pal.ward.stars", String(bank));
    } catch {}
    voice.length = 0;
    voiceTime = 0;
    if (par) say(T.wardPar);
    say(stars[grade - 1]);
    c.fx.confetti(720);
    c.sfx("win");
    if (mode === "ward" && rooms.some((a) => !a.sealed)) {
      flash(stars[grade - 1]);
      wild = bank >= 2;
      tri = bank >= 3;
      preview = 3;
      select(rooms.findIndex((a) => !a.sealed));
      return;
    }
    discharge(grade);
  }
  function select(i: number) {
    if (!rooms[i] || rooms[i].sealed) return;
    room = i;
    b = rooms[i];
    flash(parts[i]);
    if (b.hp) voice.length = 0;
    if (i !== threatened) say(parts[i]);
    if (b.hp) say(T.wardOrder);
    announceActivity(i);
  }
  // Stagger the two unattended rooms. The first outbreak still lands at
  // 13 active seconds, with five seconds to hear and act on each call.
  function resolveThreat(treated: boolean, matched = false) {
    if (!exposure || threatened < 0) return;
    const at = 92 + 184 * threatened;
    if (treated) {
      contained++;
      const earnsSerum = matched && serum < 3;
      if (matched) {
        c.extraCoins++;
        serum = Math.min(4, serum + 1);
        quarantine++;
      }
      c.fx.burst(at, 224, mint, matched ? 46 : 25);
      c.fx.popup(
        at,
        308,
        matched
          ? earnsSerum
            ? "✓ +1 ◆  +1 ⚡"
            : "✓ +1 ◆"
          : "✓ " + parts[threatened],
        mint,
      );
      c.sfx("good");
    } else if (rooms[threatened].infect(exposure)) {
      infections++;
      c.fx.burst(at, 223, colors[0], 36);
      c.fx.popup(at, 308, "+1 virus", colors[0]);
      c.sfx("bad");
      flash(parts[threatened] + " +1");
    }
    threatened = -1;
    exposure = undefined;
    alertSpoken = false;
    spread = 6.5;
  }
  function triage(dt: number) {
    spread += dt;
    if (spread >= 8 && threatened < 0) {
      for (let i = 0; i < 3; i++) {
        const j = (nextRoom + i) % 3;
        if (j === room || rooms[j].sealed) continue;
        const site = rooms[j].exposure(turn + infections);
        if (!site) continue;
        threatened = j;
        nextRoom = (j + 1) % 3;
        exposure = site;
        spread = 8;
        c.sfx("tick");
        break;
      }
      if (threatened < 0) {
        spread = 6.5;
        return;
      }
    }
    if (threatened < 0) return;
    if (!alertSpoken && voiceTime <= 0) {
      c.say(parts[threatened]);
      voiceTime = 1.35;
      alertSpoken = true;
      spread = Math.min(spread, 8.75);
    }
    if (!alertSpoken) spread = Math.min(spread, 8.75);
    if (spread >= 13) resolveThreat(threatened === room);
  }
  function triggerFlip() {
    for (let i = 0; i < rooms.length; i++) {
      if (rooms[i].sealed) continue;
      rooms[i].flip();
      const event = activity[i];
      if (event.pending) event.time = 0.65;
      event.pending = event.completed = undefined;
      event.animation = 0;
    }
    reward(T.wardFlip);
  }
  function blockedActivity(i: number, source: number, cell: number) {
    if (
      i === threatened &&
      exposure &&
      (source === exposure.source ||
        source === exposure.cell ||
        cell === exposure.source ||
        cell === exposure.cell)
    )
      return true;
    if (i !== room || delay > 0) return false;
    for (let j = 0; j < dose.colors.length; j++) {
      const lane = x + j * dx(rot);
      if (dropTime > 0) {
        if (lane === source % W || lane === cell % W) return true;
      } else if (cell === (y + j * dy(rot)) * W + lane) return true;
    }
    return false;
  }
  function announceActivity(i: number) {
    const event = activity[i],
      action = event.pending;
    if (!action || event.announced) return;
    event.announced = true;
    event.listening = true;
    event.voiceWait = voiceGrace;
    const valid = () =>
      room === i &&
      event.pending === action &&
      !activeBottles[i].sealed &&
      !dispatch &&
      !won &&
      !ended &&
      !c.over;
    const settle = () => {
      if (valid()) event.listening = false;
    };
    (c.say as (
      text: string,
      played: () => void,
      valid: () => boolean,
      started: () => void,
      pace: undefined,
      unavailable: () => void,
    ) => void)(
      behaviorCue(action),
      noSpeechAction,
      valid,
      () => {
        if (!valid()) return;
        settle();
        event.time = Math.max(event.time, 0.52 * c.speed);
      },
      undefined,
      settle,
    );
  }
  function germActivity(dt: number) {
    for (let i = 0; i < activeBottles.length; i++) {
      const bottle = activeBottles[i],
        event = activity[i];
      if (bottle.sealed) continue;
      event.animation -= dt;
      if ((event.time -= dt) > 0) continue;
      const action = event.pending;
      if (action) {
        if (blockedActivity(i, action.source, action.cell)) {
          event.pending = undefined;
          event.time = 0.65;
          continue;
        }
        // Let a visible warning wait behind the lesson cue. The caption
        // still resolves the move if the radio stalls or the room is offscreen.
        if (i === room && event.listening && (event.voiceWait -= dt) > 0) {
          event.time = 0;
          continue;
        }
        event.pending = undefined;
        if (!bottle.actOnGerm(action)) {
          event.time = 0.65;
          continue;
        }
        const k = action.parent.k;
        event.completed = action;
        event.animation = hop;
        event.time = 2 + (10 - level) * 0.22;
        if (i === room) {
          if (k === 1) heat++;
          const cx = col(action.cell % W),
            cy = row(Math.floor(action.cell / W));
          c.fx.burst(cx, cy, colors[k], 24);
          c.sfx("pop");
        }
        continue;
      }
      const hues = Math.max(1, Math.min(3, bottle.level - 1));
      event.time = 0.8;
      for (let n = 0; n < hues; n++) {
        const k = event.next % hues;
        event.next = (k + 1) % hues;
        const next = bottle.germAction(k, event.offset++, (source, cell) =>
          blockedActivity(i, source, cell),
        );
        if (!next) continue;
        event.pending = next;
        event.announced = false;
        event.time = windup;
        if (i === room) announceActivity(i);
        break;
      }
    }
  }
  function resolve(w: Wave) {
    const n = w.kills[0] + w.kills[1] + w.kills[2];
    for (const i of w.spots)
      c.fx.burst(
        col(i % W),
        row(Math.floor(i / W)),
        n ? mint : gold,
        n ? 18 : 7,
      );
    if (w.healed) {
      flash("+1   •   " + T.wardKing);
      shaking = 0.55;
      c.sfx("bad");
    }
    if (w.king && b.hp) {
      voice.length = 0;
      voiceTime = 0.1;
      say(b.hp === 2 ? T.wardNext : T.wardLast);
      flash(symptoms[symptom()]);
      say(symptoms[symptom()]);
      b.add((turn + 1) % 3, "germ", 5);
    } else if (w.king && level === 10 && mode === "ward") {
      // The last core's collapse gives the player time to clean up
      // the loose cultures it was sustaining.
      const event = activity[room];
      event.pending = undefined;
      event.time = Math.max(event.time, 9);
      serum = 4;
      heat = 0;
      c.fx.burst(360, 475, mint, 68);
      c.fx.burst(360, 475, gold, 40);
      shaking = .48;
      flash("Núcleo sellado · Suero lleno");
      c.sfx("win");
    }
    if (w.antibody >= 0) {
      const j = w.spots[w.spots.length - 1];
      if (j != null) {
        aimX = col(j % W);
        aimY = row(Math.floor(j / W));
        pulse = 0.65;
        boltColor = w.antibody;
      }
    }
    if (w.crush) reward(T.wardCrush);
    if (w.powder) reward(T.wardTaller);
    if (w.infected) reward(T.wardInfected);
    if (w.chain > 1) {
      reward(counts[Math.min(w.chain, 5) - 1]);
      if (w.antibody >= 0) say(agents[w.antibody]);
    }
    if (w.vitamin) {
      reward(T.wardVitamin);
      say(T.wardSpace);
    }
    if (n) {
      if (b.first < 0) {
        b.first = w.kills[symptom()] ? 1 : 0;
        if (b.first) {
          wild = true;
          reward(T.wardWild);
        }
      }
      // Only time spent steering the dose counts. Keep earned progress
      // after the sprint expires so slow readers can still reach fever.
      const quick = feverTime > 0 || n > 1;
      if (quick && charge < 3) {
        rapid++;
        c.fx.popup(360, 530, "fiebre +1", gold);
      }
      charge = Math.min(3, charge + n + Number(quick));
      feverTime = charge < 3 ? 4 : 0;
      heat = Math.max(0, heat - n);
      score += n * 240 * Math.max(1, w.chain);
      c.sfx("good");
      shaking = 0.2;
    } else {
      heat = Math.min(9, heat + 1);
      c.sfx("tick");
    }
    if (w.chain > 1)
      c.fx.popup(
        360,
        446,
        "×" + w.chain + "   " + counts[Math.min(w.chain, 5) - 1],
        gold,
      );
    if (w.chain) score += w.broken * 40 * w.chain;
    combo = w.chain;
    const temp = Math.floor(Math.min(8, heat) / 3);
    if (temp !== prev[0]) {
      prev[0] = temp;
      say(thermal[temp]);
    }
    if (mode === "duel") {
      if (w.chain > 1)
        for (let j = 0; j < 3; j++) enemy.add(turn % 3, "junk", j);
      for (let k = 0; k < 3; k++)
        if (w.kills[k] && !b.a.some((a) => a?.kind === "germ" && a.k === k)) {
          if (enemy.crown(2, 2, 4)) reward(T.wardKing);
        }
    }
  }
  function claimTreatment(w: Wave, kingColor: number) {
    if (
      !campaign() || !armed || treatment ||
      (!w.kills[plan.color] && !(w.king && kingColor === plan.color))
    ) return;
    treatment = true;
    c.extraCoins++;
    switch (stage) {
      case 0: c.extraCoins += 3; break;
      case 1: slow = Math.max(slow, 11); break;
      case 2: serum = 4; break;
      case 3: preview = 3; break;
      case 4: charge = 3; break;
      case 5:
        for (const bottle of rooms) for (const item of bottle.a)
          if (item) item.ice = 0;
        break;
      case 6: wild = true; break;
      case 7:
        if (flip > 0) flip += 6;
        else if (!flipped) balanceTime = 6;
        else slow = Math.max(slow, 6);
        break;
      case 8: tri = true; break;
      case 9: outbreak = Math.max(0, outbreak - 36 / 225); serum = 4; break;
    }
    flash(plan.prize);
    earnedPower(c, plan.prize, 791);
    shaking = 0.45;
    c.fx.burst(col(x), row(dropY), colors[plan.color], 54);
    c.fx.burst(360, 747, mint, 42);
    c.sfx("win");
  }
  // Two placements recharge one targeted antibody. Reach blocked corners
  // without clearing arbitrary viruses on a timer.
  function inject(id: number) {
    const a = b.a[id];
    if (!a || a.kind !== "germ" || serum < 2) return;
    inspect = false;
    serum -= 2;
    const w = wave();
    w.antibody = a.k;
    if (room === threatened && id === exposure?.source)
      resolveThreat(true, true);
    b.hit(id, w);
    reward(agents[a.k]);
    resolve(w);
    pulse = 0.55;
    if (!b.remaining()) {
      if (mode === "endless") b.add(turn % 3);
      else {
        cure(w);
        if (!won && !dispatch) {
          next();
          delay = 0.45;
        }
      }
    }
  }
  function lock() {
    const ids = dose.colors.map(
      (_, i) => (dropY + i * dy(rot)) * W + x + i * dx(rot),
    );
    if (room === threatened && exposure)
      resolveThreat(
        true,
        dose.colors.includes(exposure.parent.k) || dose.colors.includes(3),
      );
    const kingColor = b.hp ? order[b.max - b.hp] : -1;
    const w = b.land(ids, dose.colors, dropY - y, split, dose);
    if (dose.super) {
      shotTime = 0.52;
      shotX = col(x);
      shotLength = row(dropY);
      shotBit = dose.colors[0];
      shaking = 0.44;
    }

    resolve(w);
    claimTreatment(w, kingColor);
    if (tail >= 0 && b.remaining()) {
      const second = tail;
      tail = -1;
      dose = { colors: [second], spot: false, super: false };
      x = Math.floor(b.width / 2);
      y = 1;
      if (!inlet()) {
        fail();
        return;
      }
      fall = 0;
      rot = 0;
      delay = 0.15;
      return;
    }
    tail = -1;
    turn++;
    serum = Math.min(4, serum + 1);
    if (mode !== "endless" && !b.remaining()) {
      cure(w);
      if (won || dispatch) return;
    }
    if (mode === "endless" && (!b.remaining() || turn % 2 === 0)) {
      b.add(turn % 3, "germ", turn % b.width);
      if (!b.remaining()) return fail();
    }
    if (mode !== "endless" && turn >= limit) return fail();
    if ((level >= 6 || mode === "ward") && !flipped && turn === 5) {
      flipped = true;
      triggerFlip();
      flip = 15 + balanceTime;
    }
    if (flip < 0) {
      triggerFlip();
      flip = 0;
    }
    if (b.hp && turn % 6 === 0) b.add(turn % 3, "germ", turn % b.width);
    delay =
      0.39 +
      Math.min(1.1, w.chain * 0.29) +
      (w.kills.some(Boolean) ? (level <= 2 ? 0.71 : 0.32) : 0);
    next();
  }
  function duel() {
    rival = 0;
    // The rival plays a pair against the actual surface. Garbage shields
    // exposed viruses and a delivered king needs two distinct landings.
    let lane = -1,
      highest = H;
    for (let j = 0; j < enemy.width - 1; j++) {
      const h = enemy.top(j);
      if (h > 0 && h < highest && enemy.top(j + 1) >= h) {
        lane = j;
        highest = h;
      }
    }
    if (lane < 0) {
      for (let j = 0; j < enemy.width; j++)
        if (enemy.top(j) > 0 && enemy.top(j) < H) {
          lane = j;
          highest = enemy.top(j);
          break;
        }
    }
    if (lane < 0) return;
    const ids = [(highest - 1) * W + lane];
    if (lane < enemy.width - 1 && enemy.top(lane + 1) >= highest)
      ids.push(ids[0] + 1);
    const cols = ids.map((i) => Math.max(0, enemy.a[i + W]?.k ?? 0));
    const q = enemy.land(ids, cols, highest - 1, false, {
      colors: cols,
      spot: false,
      super: false,
    });
    if (q.chain > 1 || q.kills[0] + q.kills[1] + q.kills[2] >= 2) {
      reward(attack[cols[0]]);
      for (let j = 0; j < 3; j++) b.add(cols[0], "junk", j);
    }
    if (!enemy.remaining()) fail();
  }
  function tick(dt: number) {
    if (c.over || ended) return;
    if (dispatch) {
      slow -= dt;
      delivery(dt);
      return;
    }
    shotTime -= dt;
    pulse -= dt;
    note -= dt;
    shaking -= dt;
    slow -= dt;
    injury -= dt;
    voiceTime -= dt;
    if (voiceTime <= 0 && voice.length && (threatened < 0 || alertSpoken)) {
      c.say(voice.shift()!);
      voiceTime = 1.28;
    }
    if (!won) germActivity(dt);
    if (delay > 0) {
      delay = Math.max(0, delay - dt);
      if (won && delay <= 0) {
        ended = true;
        c.finish(true);
      }
      return;
    }
    if (dropTime > 0) {
      dropTime = Math.max(0, dropTime - dt);
      if (!dropTime) lock();
      return;
    }
    feverTime = Math.max(0, feverTime - dt);
    patientTime += dt;
    clock += dt;
    age += dt;
    if (flip > 0 && (flip -= dt) <= 0) flip = -1;
    if (mode === "ward") {
      outbreak += dt / 225;
      if (outbreak >= 1) return fail();
      triage(dt);
    }
    if (mode === "duel" && (rival += dt) > 7 && y < 2) duel();
    if (b.hp && !spun && age > 2.65) {
      spun = true;
      rotate();
      shaking = 0.42;
      reward(T.wardKing);
    }
    fall += dt;
    if (
      fall >
      Math.max(0.33, 1.05 - stage * 0.041 - heat * 0.044) *
        (slow > 0 ? 1.75 : 1)
    ) {
      fall = 0;
      if (fit(x, y + 1, rot)) y++;
      else fire();
    }
  }
  function down(p: Pt) {
    if (ended || c.over || dropTime || delay) return;
    if (dispatch) {
      fire();
      return;
    }
    first = false;
    const a = p.x,
      h = p.y;
    if (h < 259) {
      if (mode === "ward") {
        if (a > 552) return;
        const i = Math.min(2, Math.floor(a / 184));
        if (rooms[i].sealed) return;
        if (i === room || queuedRoom === i) {
          queuedRoom = -1;
          return;
        }
        if (y <= 2 && !split) {
          const oldX = x,
            oldRot = rot,
            oldBoard = b;
          b = rooms[i];
          x = Math.floor(b.width / 2) - 1;
          rot = 0;
          if (inlet()) {
            select(i);
            queuedRoom = -1;
            return;
          }
          b = oldBoard;
          x = oldX;
          rot = oldRot;
        }
        queuedRoom = i;
        c.sfx("tick");
      } else if (
        !turn &&
        y <= 2 &&
        !split &&
        !armed &&
        mode === "clinic" &&
        a < 552
      ) {
        start(a < 184 ? "duel" : a < 368 ? "ward" : "endless");
      } else if (mode === "endless" && turn >= c.goal) {
        discharge(1);
      }
      return;
    }
    if (serum >= 2 && h >= 732 && h < 772 && a >= 200 && a <= 520) {
      inspect = !inspect;
      c.sfx("tick");
      return;
    }
    if (h >= 813) {
      if (a < 180) move(x - 1);
      else if (a < 360) rotate();
      else if (a < 540) move(x + 1);
      else fire();
      return;
    }
    if (a < 159 || a > 561) {
      if (h < 408) {
        keep();
        return;
      }
      if (h < 538) {
        if (a < 159) separate();
        else if (dose.colors.length > 1) {
          dose.colors.reverse();
          c.sfx("flip");
        }
        return;
      }
      if (h < 715 && !armed && c.progress < c.goal) {
        const i = a > 360 ? 1 : 0;
        if (!rd.options[i]) return;
        const ok = rd.options[i] === rd.target;
        c.answer(ok, a, 620, rd.target);
        if (ok) {
          armed = true;
          slow = 4;
          shield = true;
          score += 75;
          flash("+75  •  " + rd.target.es);
        }
        return;
      }
      return;
    }
    const j = Math.floor((a - left()) / size),
      i = Math.floor((h - Y) / size);
    const t =
      j >= 0 && j < b.width && i >= 0 && i < H
        ? b.a[(b.up ? H - 1 - i : i) * W + j]
        : null;
    if (t?.kind === "germ" && serum >= 2 && !split && !inspect) {
      inject((b.up ? H - 1 - i : i) * W + j);
      return;
    }
    if (t && t.k >= 0 && t.k < names.length) {
      inspect = false;
      flash(names[t.k]);
      c.say(names[t.k]);
      return;
    }
    for (let n = 0; n < dose.colors.length; n++) {
      if (j === x + n * dx(rot) && (b.up ? H - 1 - i : i) === y + n * dy(rot)) {
        const name = names[dose.colors[n]] ?? T.wardWild;
        flash(name);
        c.say(name);
        break;
      }
    }
    aim = j;
    drag = false;
    lastX = a;
  }
  function up() {
    if (aim >= 0 && !drag) rotate();
    aim = -1;
    drag = false;
  }
  function direction(d: string) {
    if (delay > 0 || dropTime || ended) return;
    if (dispatch) {
      if (d === "down") fire();
      return;
    }
    if (d === "left" || d === "right") move(x + (d === "left" ? -1 : 1));
    else if (d === "up") rotate();
    else fire();
  }
  const off = onBoardInterrupt(c, () => {
    aim = -1;
    drag = false;
  });
  onSurge(c, () => {
    slow = 9;
    if (dispatch) return;
    shield = true;
    const id = b.a.findIndex((u) => u?.kind === "germ");
    if (id >= 0 && !split && !dropTime && !delay && !won) {
      serum = Math.max(serum, 2);
      inject(id);
      b.gravity();
    }
    dose.super = true;
    wild = true;
    charge = 3;
    serum = Math.min(4, serum + 2);
    c.fx.burst(360, 455, gold, 45);
  });
  start(mode);
  function solve(): Pt | undefined {
    if (ended || delay > 0 || dropTime > 0 || c.over) return;
    if (dispatch) {
      const i = bay();
      if (!flight && !recovery && i >= 0 && rd.options[i] === rd.target)
        return { x: 360, y: 887 };
      return;
    }
    if (!armed && c.progress < c.goal)
      return { x: rd.options[0] === rd.target ? 82 : 638, y: 615 };
    if (serum >= 2 && !split) {
      let id = -1,
        priority = -1e6;
      for (let i = 0; i < b.a.length; i++) {
        const t = b.a[i];
        if (t?.kind !== "germ") continue;
        const score =
          Math.floor(i / W) -
          b.top(i % W) +
          (b.a[i % W]?.kind === "wall" ? 90 : 0) +
          (t.k === 1 ? 20 : 0) +
          (t.k === symptom() ? 1 : 0);
        if (score > priority) {
          priority = score;
          id = i;
        }
      }
      if (
        id >= 0 &&
        (rooms.reduce((a, v) => a + v.remaining(), 0) >
          c.goal - c.progress + 1 ||
          c.progress === c.goal)
      )
        return { x: col(id % W), y: row(Math.floor(id / W)) };
    }
    // Plan only reachable drops. Use the same rotation, steering and hard drop as play.
    let best = -1e9,
      dest = x,
      r = rot;
    for (let j = 0; j < b.width; j++) {
      if (!fit(j, y, rot)) continue;
      for (let i = 0; i < 4; i++) {
        if (!fit(j, y, i)) continue;
        const v = bottom(j, y, i);
        const q = Object.assign(Object.create(Bottle.prototype) as Bottle, b);
        q.a = b.a.map((t) => (t ? { ...t } : null));
        const ids = dose.colors.map(
          (_, n) => (v + n * dy(i)) * W + j + n * dx(i),
        );
        const w = q.land(ids, dose.colors, v - y, split, dose);
        const cost = q.remaining() - b.remaining();
        let s =
          -1000 * cost +
          300 * w.king +
          80 * w.broken +
          25 * w.best +
          v * 11 -
          Math.abs(j - x) -
          ((i - rot + 4) % 4);
        if (
          c.progress < c.goal &&
          rooms.reduce((a, v) => a + v.remaining(), 0) + cost <
            c.goal - c.progress + 1
        )
          s -= 20000 - 1000 * cost;
        if (w.healed) s -= 10000;
        for (let a = 0; a < b.width; a++)
          for (let l = 0; l < H; l++) {
            const t = q.a[l * W + a];
            if (t?.kind === "dose" || t?.kind === "junk") s -= (H - l) ** 2;
          }
        if (s > best) {
          best = s;
          dest = j;
          r = i;
        }
      }
    }
    if (dest !== x && fit(x + Math.sign(dest - x), y, rot))
      return { x: dest > x ? 452 : 90, y: 875 };
    if (r !== rot && fit(x, y, (rot + 1) % 4)) return { x: 271, y: 875 };
    return { x: 620, y: 875 };
  }
  function draw(g: G) {
    back(g, c.t);
    horizon(g, c, 0.81);
    if (dispatch) return drawDelivery(g);
    const skin = [
      "#23b8ae",
      "#849dfb",
      "#ffc458",
      "#de6cc3",
      "#fc6373",
      "#52bdd3",
      "#ce6aed",
      "#3ae5b4",
      "#ff9467",
      "#ecbc48",
    ][stage];
    slab(g, 8, 182, 704, 76, ink, 17);
    for (let j = 0; j < 3; j++) {
      const v = rooms[j],
        xx = 92 + 184 * j;
      if (mode === "ward") {
        const alert =
          j === threatened &&
          !!exposure &&
          (room === j || spread >= 11 || c.hintOn);
        slab(
          g,
          xx - 89,
          187,
          178,
          64,
          alert
            ? j === room
              ? "#176557"
              : Math.sin(c.t * 10) > 0
                ? "#a72f51"
                : "#762344"
            : j === room
              ? "#185b6f"
              : "#142640",
          15,
        );
        mini(g, v, xx - 86, 193, 4, activity[j].pending);
        label(g, parts[j], xx + 21, 207, 20, v.sealed ? mint : white, 130);
        label(
          g,
          v.sealed
            ? "✓"
            : alert
              ? (j === queuedRoom ? "↪ " : "⚠ ") + Math.ceil(13 - spread) + " s"
              : j === queuedRoom
                ? "↪ " + v.remaining()
                : String(v.remaining()),
          xx + 24,
          234,
          23,
          mint,
        );
      } else
        label(
          g,
          !turn && mode === "clinic" && !armed && !split
            ? ["Duelo", "Tres salas", "Epidemia"][j]
            : j === 0
              ? plan.title
              : j === 1
                ? mode === "endless" && turn >= c.goal
                  ? "Salir  ›"
                  : T.wardCure
                : score + " pts",
          xx,
          219,
          22,
          j === 1 ? gold : white,
          177,
        );
    }
    if (exposure && threatened >= 0) {
      icon(g, 585, 217, 17, exposure.parent.k, true, c.t);
      label(
        g,
        threatened === room
          ? "▼"
          : queuedRoom === threatened
            ? "↪"
            : Math.ceil(13 - spread) + " s",
        655,
        218,
        33,
        gold,
        65,
      );
      const a = rooms[threatened],
        idx = exposure.cell;
      if (room === threatened || spread >= 11 || c.hintOn)
        oval(
          g,
          8 + 184 * threatened + 4 * (idx % W),
          195 + 4 * (a.up ? H - 1 - Math.floor(idx / W) : Math.floor(idx / W)),
          5,
          5,
          white,
        );
    } else label(g, "★ " + bank, 625, 218, 20, gold, 118);
    if (mode === "duel") {
      slab(g, 195, 186, 159, 65, ink, 11);
      mini(g, enemy, 203, 191, 4.5, activity[1].pending);
      label(g, "VS " + enemy.remaining(), 297, 218, 19, gold, 94);
    }
    if (mode === "ward") slab(g, 12, 246, 696 * outbreak, 6, colors[0], 3);
    const leftEdge = left();
    const event = activity[room];
    const jumping =
      event.animation > 0 &&
      event.completed?.parent.k === 0 &&
      b.a[event.completed.cell] === event.completed.parent
        ? event.completed
        : undefined;
    g.save();
    if (shaking > 0)
      g.translate(
        Math.sin(c.t * 75) * shaking * 13,
        Math.cos(c.t * 58) * shaking * 10,
      );
    slab(g, leftEdge - 10, Y - 9, b.width * size + 20, H * size + 17, skin, 19);
    slab(
      g,
      leftEdge - 5,
      Y - 5,
      b.width * size + 10,
      H * size + 9,
      "#071831",
      16,
    );
    for (let i = 0; i < H; i++)
      for (let j = 0; j < b.width; j++) {
        const xx = col(j),
          yy = row(i),
          u = b.a[i * W + j];
        slab(
          g,
          xx - 18,
          yy - 18,
          36,
          36,
          (i + j) % 2 ? "#122c49" : "#112643",
          7,
        );
        if (room === threatened && exposure && exposure.cell === i * W + j) {
          g.save();
          g.globalAlpha = 0.52 + 0.25 * Math.sin(c.t * 9);
          icon(g, xx, yy, 14, exposure.parent.k, true, c.t);
          g.restore();
          g.strokeStyle = gold;
          g.lineWidth = 2;
          g.strokeRect(xx - 16, yy - 16, 32, 32);
        }
        if (!u || (jumping && jumping.cell === i * W + j)) continue;
        if (u.kind === "wall") {
          slab(g, xx - 20, yy - 18, 40, 36, "#647a92", 6);
          line(g, xx - 14, yy - 11, xx + 14, yy - 11, white, 3);
          continue;
        }
        if (u.kind === "core") continue;
        if (u.link) {
          if (j < b.width - 1 && b.a[i * W + j + 1]?.link === u.link)
            line(g, xx, yy, xx + size, yy, white, 10);
          if (b.a[(i + 1) * W + j]?.link === u.link)
            line(g, xx, yy, xx, row(i + 1), white, 10);
        }
        icon(g, xx, yy, 16, u.k, u.kind === "germ", c.t);
        if (u.armor || u.ice || u.infected || u.kind === "junk") {
          slab(
            g,
            xx - 17,
            yy - 17,
            34,
            34,
            u.ice ? "#92faff91" : "#29193280",
            7,
          );
          label(
            g,
            u.ice ? "❄" : u.armor ? "◆" : u.infected ? String(u.infected) : "×",
            xx,
            yy,
            21,
          );
        }
      }
    if (jumping) {
      const t = 1 - event.animation / hop,
        sx = col(jumping.source % W),
        sy = row(Math.floor(jumping.source / W)),
        tx = col(jumping.cell % W),
        ty = row(Math.floor(jumping.cell / W)),
        xx = sx + (tx - sx) * t,
        yy = sy + (ty - sy) * t - Math.sin(Math.PI * t) * 22;
      oval(g, xx, yy, 24, 24, "#f9486555");
      icon(g, xx, yy, 16, 0, true, c.t);
    }
    const forecast = event.pending;
    if (forecast && b.a[forecast.source] === forecast.parent) {
      const k = forecast.parent.k,
        sx = col(forecast.source % W),
        sy = row(Math.floor(forecast.source / W)),
        xx = col(forecast.cell % W),
        yy = row(Math.floor(forecast.cell / W));
      g.save();
      const tint = colors[k];
      g.globalAlpha = 0.62 + 0.29 * Math.sin(c.t * 12);
      line(g, sx, sy, xx, yy, tint, 5);
      if (!b.a[forecast.cell]) icon(g, xx, yy, 13, k, true, c.t);
      g.strokeStyle = tint;
      g.lineWidth = 3;
      g.strokeRect(xx - 16, yy - 16, 32, 32);
      g.restore();
      slab(g, xx - 69, yy - 37, 138, 21, ink, 7);
      label(g, behaviorCue(forecast), xx, yy - 26, 15, white, 135);
      slab(
        g, xx - 66, yy - 17, 132 * clamp(1 - event.time / windup, 0, 1),
        3, tint, 2,
      );
    }
    if (b.hp) {
      const id = b.a.findIndex(isCore);
      const xx = col(id % W) + size / 2,
        yy = row(Math.floor(id / W)) + ((b.up ? -1 : 1) * size) / 2;
      icon(g, xx, yy, 31, order[b.max - b.hp], true, c.t * 2);
      label(g, "♛", xx, yy - 32, 27, gold);
      slab(g, xx - 35, yy + 24, 70, 7, ink, 3);
      slab(g, xx - 35, yy + 24, (70 * b.hp) / b.max, 7, mint, 3);
    }
    if (!won && delay <= 0) {
      const dest = bottom();
      for (let j = 0; j < dose.colors.length; j++) {
        const xx = col(x + j * dx(rot)),
          yy = row(
            (dropTime > 0 ? dropY - (dropY - y) * (dropTime / 0.27) ** 2 : y) +
              j * dy(rot),
          );
        g.globalAlpha = 0.33;
        icon(g, xx, row(dest + j * dy(rot)), 17, dose.colors[j]);
        g.globalAlpha = 1;
        if (j)
          line(
            g,
            xx,
            yy,
            xx - size * dx(rot),
            yy - size * dy(rot) * (b.up ? -1 : 1),
            white,
            11,
          );
        if (dose.super) oval(g, xx, yy, 21, 21, gold);
        icon(g, xx, yy, 17, dose.colors[j]);
        if (!j && dose.spot) {
          oval(g, xx + 10, yy, 5, 5, ink);
          oval(g, xx - 9, yy + 8, 4, 4, ink);
          label(g, "5", xx, yy, 15);
        }
      }
    }
    g.restore();
    if (serum >= 2) {
      slab(g, 200, 732, 320, 33, ink, 12);
      label(
        g,
        inspect
          ? "Inspect color · Tap to cancel"
          : "◎  " + Math.floor(serum / 2) + "  •  Tap germ  |  Inspect",
        360,
        749,
        19,
        mint,
      );
    }
    if (feverTime > 0) {
      slab(g, 18, 699, 127, 8, ink, 4);
      slab(g, 18, 699, (127 * feverTime) / 4, 8, gold, 4);
    }
    if (pulse > 0) {
      const f = Math.min(1, (0.65 - pulse) * 2.45),
        xx = 82 + (aimX - 82) * f,
        yy = 694 + (aimY - 694) * f - Math.sin(f * Math.PI) * 180;
      line(g, xx, yy, xx - 10, yy + 21, colors[boltColor], 8);
      oval(g, xx, yy, 23, 23, colors[boltColor]);
      oval(g, xx, yy, 17, 17, white);
      oval(g, xx, yy, 9, 9, mint);
      if (f >= 1) {
        g.strokeStyle = white;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(xx, yy, Math.max(1, 70 - pulse * 230), 0, 6.29);
        g.stroke();
      }
    }
    if (shotTime > 0) {
      const r = 1 - shotTime / 0.52;
      line(
        g,
        Math.max(left(), shotX - 760 * r),
        shotLength,
        Math.min(720 - left(), shotX + 760 * r),
        shotLength,
        colors[shotBit],
        37 * (1 - r),
      );
      line(
        g,
        Math.max(left(), shotX - 760 * r),
        shotLength,
        Math.min(720 - left(), shotX + 760 * r),
        shotLength,
        white,
        17 * (1 - r),
      );
    }
    for (let j = 0; j < 2; j++) {
      const xx = j ? 637 : 83;
      slab(g, xx - 73, 272, 146, 132, ink, 19);
      label(g, j ? "Siguiente" : "Reserva", xx, 292, 21, mint, 139);
      if (!j && hold) sample(g, hold, xx, 352, 18);
      if (!j && !hold) label(g, "+", xx, 354, 41, white);
      if (j)
        for (let z = 0; z < preview; z++)
          sample(g, queue[z], xx, 323 + z * 31, 13);
      slab(g, xx - 73, 416, 146, 97, "#13465e", 16);
      label(g, j ? "⇆" : split ? "½" : "↔", xx, 444, 36, gold);
      label(
        g,
        j ? "Cambiar" : split ? T.wardHalf : T.wardSplit,
        xx,
        487,
        21,
        white,
        136,
      );
      slab(g, xx - 73, 529, 146, 165, ink, 19);
      if (!armed && c.progress < c.goal) {
        if (rd.options[j])
          c.item(g, rd.options[j], rd.mode, xx, 614, 78, {
            hl: c.hintOn && rd.options[j] === rd.target ? 1 : 0,
          });
      } else if (!j && mode === "duel") {
        mini(g, enemy, xx - 39, 533, 10);
        label(g, "VS " + enemy.remaining(), xx, 675, 21, gold);
      } else {
        label(
          g,
          j ? "par " + b.par : thermal[Math.min(2, Math.floor(heat / 3))],
          xx,
          561,
          19,
          gold,
          138,
        );
        label(g, j ? String(b.turns) : "⚡ " + charge + "/3", xx, 610, 28);
        label(g, j ? "dosis" : "fiebre", xx, 660, 19, mint);
      }
    }
    label(
      g,
      b.narrow ? T.wardNarrow : b.width >= 9 ? T.wardWide : "×" + combo,
      82,
      721,
      19,
      white,
      148,
    );
    label(g, b.remaining() + " virus", 637, 721, 20, white, 148);
    if (campaign() && !treatment) {
      slab(g, 166, 255, 388, 30, "#092038d9", 12);
      label(g, treatmentLabel, 360, 270, 17, armed ? gold : "#e0eaf2", 347);
    }
    slab(g, 14, 767, 692, 44, ink, 15);
    label(
      g,
      b.hp
        ? [T.wardFirst, T.wardNext, T.wardLast][b.max - b.hp]
        : symptoms[symptom()] + "  •  " + names[symptom()],
      186,
      789,
      21,
      gold,
      322,
    );
    label(
      g,
      exposure && threatened >= 0
        ? parts[threatened] +
            " · " +
            names[exposure.parent.k] +
            " " +
            (room === threatened ? "▼" : queuedRoom === threatened ? "↪" : "→")
        : note > 0
          ? notice
          : (flip > 0 ? "↑ " + Math.ceil(flip) + " s   •   " : "") +
            (mode === "endless" ? "∞" : limit - turn + " dosis") +
            "  •  " +
            (armed
              ? "⚡ " + rd.target.es
              : "4 × " + (names[dose.colors[0]] ?? T.wardWild)),
      531,
      789,
      21,
      mint,
      320,
    );
    for (let j = 0; j < 4; j++) {
      const xx = 90 + 180 * j;
      slab(g, xx - 82, 823, 164, 141, "#020c22bb", 24);
      slab(g, xx - 81, 816, 162, 139, j === 3 ? "#b7572de6" : "#135370db", 24);
      slab(g, xx - 67, 822, 134, 4, j === 3 ? gold : mint, 2);
      label(
        g,
        j === 0 ? "◀" : j === 1 ? "↻" : j === 2 ? "▶" : b.up ? "▲" : "▼",
        xx,
        872,
        44,
      );
      label(g, ["izquierda", "girar", "derecha", "soltar"][j], xx, 925, 20);
    }
    if (injury > 0) {
      g.strokeStyle = colors[0];
      g.lineWidth = 20;
      g.strokeRect(0, 0, 720, 1000);
    }
    if (won) {
      slab(g, 42, 351, 636, 304, ink, 32);
      label(g, "★".repeat(won), 360, 432, 74, gold);
      label(g, stars[won - 1], 360, 511, 38);
      label(g, turn + " dosis   •   " + score + " pts", 360, 580, 29, mint);
    }
  }
  function sample(g: G, d: Dose, xx: number, yy: number, r: number) {
    for (let j = 0; j < d.colors.length; j++)
      icon(g, xx + (j - (d.colors.length - 1) / 2) * r * 2, yy, r, d.colors[j]);
  }
  function mini(
    g: G,
    v: Bottle,
    xx: number,
    yy: number,
    r: number,
    pending?: GermAction,
  ) {
    slab(g, xx - 2, yy - 2, v.width * r + 4, H * r + 4, "#041320", 4);
    for (let i = 0; i < v.a.length; i++) {
      const u = v.a[i];
      if (!u) continue;
      g.fillStyle = colors[u.k] || white;
      g.fillRect(
        xx + (i % W) * r,
        yy + (v.up ? H - 1 - Math.floor(i / W) : Math.floor(i / W)) * r,
        r - 1,
        r - 1,
      );
    }
    if (pending) {
      const y = Math.floor(pending.cell / W);
      g.strokeStyle = white;
      g.lineWidth = 1.5;
      g.strokeRect(
        xx + (pending.cell % W) * r - 1,
        yy + (v.up ? H - 1 - y : y) * r - 1,
        r + 2,
        r + 2,
      );
    }
  }
  return {
    wardKit: () => ({ shield, serum, slow }),
    update: tick,
    draw,
    down,
    move(p) {
      if (aim >= 0 && Math.abs(p.x - lastX) > 18) {
        drag = true;
        move(x + Math.sign(p.x - lastX));
        lastX = p.x;
      }
    },
    up,
    dir: direction,
    act: fire,
    destroy: off,
    hint() {
      slow = 5;
      c.say(rd.target.es);
    },
    solve,
    dbg: () => ({
      mode,
      turn,
      score,
      won,
      dispatch,
      bay: bay(),
      ready: !!dispatch && !flight && !recovery,
      room,
      activity,
      rooms,
      enemy,
      b,
      armed,
      side: rd.options[0] === rd.target ? 0 : 1,
      x,
      y,
      rot,
      dose,
      split,
      tail,
      hold,
      delay,
      dropTime,
      dropY,
      heat,
      serum,
      patientTime,
      flip,
      outbreak,
      threatened,
      queuedRoom,
      spread,
      exposure,
      contained,
      infections,
      quarantine,
      alertSpoken,
      clock,
      spun,
      charge,
      feverTime,
      rapid,
      inspect,
      notice,
      queue,
      bank,
      preview,
      tri,
      shield,
      treatment,
      treatmentColor: plan.color,
      balanceTime,
      limit,
      first,
      verbs,
      gapText: b.remaining() + " germs left",
    }),
  };
}
