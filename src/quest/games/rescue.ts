import { onVoicePhase, speakSpanish, voicePhase } from "~/lib/voice";
import { interceptDecoys } from "../spoken";
import { convoy } from "./convoy";
import { harbor, doorColors } from "./harbor";
import type { GameCtx, Scene } from "../engine";
import type { Word } from "../words";
import { clamp, person, pilgrimLook } from "../draw";
import { S } from "../store";
import { stageIndex, tier, onSurge } from "./review";
import { setPiece } from "./scenery";
import { horizon } from "./horizons";
import { type G, slab, line, oval, ring } from "./field";
import {
  assignmentSlot,
  verbCards,
  book,
  saveBook,
  intercept,
  script,
  type Op,
} from "./intercepts";
import { onInterrupt } from "./interrupt";
import { radioBusy } from "./radio";

type Crate = { word: Word; x: number; y: number; slot: number; shake: number };
type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type Receiver = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<SpeechResult>; resultIndex?: number }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  abort(): void;
};
type MicWindow = Window & {
  SpeechRecognition?: new () => Receiver;
  webkitSpeechRecognition?: new () => Receiver;
};
const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\u0301/g, "")
    .normalize("NFC")
    .replace(/\p{P}+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
const ink = "#0c1a31",
  teal = "#63ffe0",
  gold = "#ffe299",
  coral = "#ff786d",
  sky = "#94d9ff";
const walk = { walk: 1, face: 1, glow: false };
const still = { walk: 0, face: 1 };
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 23,
  col = "#fff",
  max = 680,
) {
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, max);
}
function wheel(g: G, x: number, y: number, t: number) {
  oval(g, x, y, 20, 20, "#051529");
  ring(g, x, y, 14, "#6583ae");
  line(
    g,
    x - 10 * Math.cos(t),
    y - 10 * Math.sin(t),
    x + 10 * Math.cos(t),
    y + 10 * Math.sin(t),
    gold,
    5,
  );
}
function van(g: G, x: number, y: number, t: number, heading: number) {
  g.save();
  g.translate(x, y);
  g.scale(heading, 1);
  slab(g, -72, -71, 103, 55, "#178791", 12);
  slab(g, -70, -71, 103, 11, teal, 5);
  slab(g, 11, -61, 41, 42, "#286684", 8);
  slab(g, 21, -56, 27, 23, sky, 4);
  slab(g, -77, -36, 152, 26, "#26c3bb", 7);
  slab(g, 58, -31, 20, 11, gold, 4);
  wheel(g, -44, -14, t);
  wheel(g, 43, -14, t);
  line(g, -41, -49, -21, -49, "#fff", 6);
  line(g, -31, -59, -31, -39, "#fff", 6);
  g.restore();
}
function oak(g: G, x: number, y: number) {
  line(g, x, y, x - 8, y - 102, "#56363c", 17);
  line(g, x, y - 44, x + 28, y - 89, "#704238", 10);
  for (let i = 0; i < 4; i++) {
    const u = x + Math.cos(i * 2.1) * 29,
      v = y - 101 + Math.sin(i * 2.1) * 23;
    oval(g, u, v, 38, 34, "#0c514e");
    oval(g, u, v - 9, 36, 29, "#208e72");
    oval(g, u - 9, v - 19, 19, 10, "#5fc787");
  }
}
function gate(g: G, x: number, y: number, open: number, color: string) {
  slab(g, x - 50, y - 130, 100, 130, "#0b1729", 9);
  slab(g, x - 39, y - 119, 78, 119 * (1 - open) + 1, color, 5);
  for (let i = 0; i < 4; i++)
    line(
      g,
      x - 34,
      y - 110 + i * 28 * (1 - open),
      x + 34,
      y - 110 + i * 28 * (1 - open),
      "#11203977",
      4,
    );
  slab(g, x - 27, y - 141, 54, 10, open > 0.6 ? teal : coral, 3);
}
const profiles = [
  "#206694",
  "#7e4061",
  "#23457b",
  "#754338",
  "#2e6865",
  "#604871",
  "#2e4f7d",
  "#754157",
  "#2a6f7c",
  "#622c53",
];
const targetX = [124, 354, 594];
const rivalOrders = [
  "seal",
  "gate",
  "winch",
  "freight",
  "ferry",
  "redGate",
] as const;
export function rescue(
  c: GameCtx,
  legacy: Word[],
): Scene & { panelOpen: () => boolean } {
  const scenery = setPiece("frases"),
    level = stageIndex(c),
    rank = tier(c),
    journal = book(),
    day = Math.floor(Date.now() / 86400000);
  const suit = pilgrimLook(S().gender, S().skin, S().stage, {});
  const partner = { ...suit, robe: "#f59848" },
    guard = { ...suit, robe: "#b34259" };
  const browser =
    typeof window === "undefined" ? undefined : (window as MicWindow);
  const secureMic = browser?.isSecureContext !== false;
  const Recognition = secureMic
    ? browser?.SpeechRecognition ?? browser?.webkitSpeechRecognition
    : undefined;
  let receiver: Receiver | undefined;
  let listening = false;
  let micTimer: number | undefined;
  let voiceWatch: (() => void) | undefined;
  let voiceCrane = -1;
  const storm = level === 6 || level === 7 || level === 9;
  const sceneColor = profiles[level];
  c.goal = Math.max(11, c.goal);
  c.manualEnd = true;
  let op: Op = "gate",
    ph = legacy[0],
    words: string[] = [],
    crates: Crate[] = [],
    placed: Crate[] = [];
  let agents = 0,
    chain = 0,
    cleanRuns = 0,
    stolen = 0,
    armor = 0,
    miss = 0,
    intel = 0;
  let time = 0,
    elapsed = 0,
    travel = 0,
    ambient = 0,
    alarm = 0,
    cloak = 0,
    hunt = 0,
    radio = 0,
    dial = 100,
    tuned = false;
  const replayCost = rank > 0 ? 3 : 2;
  let orderBudget = 0,
    orderTime = 0,
    replaySpent = 0;
  let step = 0,
    dest = 0,
    hero = 90,
    bob = 0,
    cool = 0,
    boom = 0,
    success = 0,
    stage = 0;
  let objective = -1,
    marker = -1,
    repair = -1,
    repairPick = -1,
    repairTime = 0,
    hacked = false,
    light = false,
    bridge = false;
  let advancedReplay = false;
  let reserve = 0,
    relayAwards = 0;
  let ledger = false,
    chosen = -1,
    newVerb = -1,
    paid = false,
    dispatchFavor = false;
  const assignment = assignmentSlot(level, c.goal);
  const cardNames = verbCards.map((card) => script(card.earn).split(" ")[0]);
  const opening = () =>
    !agents && !placed.length && !upper && !drop && stage === 0 && !miss;
  function closeBook() {
    ledger = false;
    if (reserve) {
      signalShield(reserve);
      reserve = 0;
    }
    c.sfx("flip");
    c.say(ph.es);
  }
  function choose(x: number, y: number) {
    if (y > 837 || y < 270) {
      closeBook();
      return;
    }
    if (y < 334 || y > 807) return;
    const i = (y >= 574 ? 2 : 0) + (x >= 360 ? 1 : 0);
    const card = verbCards[i];
    if (!journal.verbs.includes(card.earn)) {
      c.sfx("tick");
      c.say(script(card.earn));
      return;
    }
    chosen = chosen === i ? -1 : i;
    if (chosen >= 0) advancedReplay = false;
    c.sfx("flip");
    c.say(script(chosen < 0 ? card.earn : card.mission));
  }
  let daily = false,
    dailyScore = 0,
    jammed = false,
    drop: Crate | undefined,
    dragX = 0,
    dragY = 0;
  let message = "",
    notice = "",
    noticeTime = 0,
    last = "",
    escaped = 0,
    rankText = "",
    repeat = 0,
    decoy = false,
    pilotTime = 0;
  let failed = false,
    evaded = false,
    voiceArmed = false,
    skipTimer = 0;
  let hostile = "",
    intercepted = false,
    rivalLine = "",
    rivalWords: string[] = [],
    rivalPlaced = 0,
    rivalLift = 0,
    rivalDelay = 0,
    rivalVoice = 0,
    duel = 0,
    snatched = "",
    inFlight = 0;
  let team = 0,
    runner = 0;
  const teamPosition = [317, 195, 267];
  let roadTime = 0,
    hazardX = 0,
    dodgeTime = 0,
    avoided = 0,
    roadReady = false;
  let stackCount = 0;
  let upper: Crate | undefined,
    lower: Crate | undefined,
    lift = 0;
  function crane(g: G, a: Crate, b: Crate) {
    const travel = clamp((lift - 0.17) / 0.56, 0, 1);
    const t = travel * travel * (3 - 2 * travel);
    const split = clamp((lift - 0.73) / 0.27, 0, 1);
    const first = slotX(placed.length),
      second = slotX(placed.length + 1);
    const center =
      b.x + ((first + second) / 2 - b.x) * t + Math.sin(t * Math.PI * 2) * 17;
    const y = b.y + (659 - b.y) * t;
    slab(g, 17, 566, 686, 8, "#75adc3", 3);
    slab(g, center - 41, 562, 82, 17, gold, 4);
    for (let i = -1; i <= 1; i += 2)
      line(g, center + 28 * i, 577, center + 35 * i, y - 53, gold, 4);
    for (let i = 0; i < 2; i++) {
      const x = center + ((i ? second : first) - center) * split;
      const h = 599 + (y - 599 + (i ? 23 : -23)) * (1 - split);
      const width = 150 + (Math.min(148, 640 / words.length) - 150) * split;
      slab(g, x - width / 2, h - 22, width, 44, "#633a26", 6);
      slab(
        g,
        x - width / 2 + 3,
        h - 20,
        width - 6,
        36,
        i ? "#985124" : "#145778",
        4,
      );
      label(g, i ? b.word.es : a.word.es, x, h, 23, "#fff", width - 12);
    }
  }
  const drivingNow = () => road() && !(stage === 2 && agents === c.goal - 5);
  const chase = convoy(level);
  const onRoad = () => stage === 1 && road();
  function drive(dir: number) {
    if (chase.press(dir)) c.sfx(dir ? "flip" : "jump");
  }
  function dodge() {
    if (ledger) {
      closeBook();
      return;
    }
    if (stage === 1 && !onRoad() && !c.over) {
      if (marker < 0) marker = Math.floor(port.agentX() / 240);
      port.steer({ x: targetX[marker], y: 651 });
      return;
    }
    if (onRoad()) {
      drive(0);
      return;
    }
    if (dodgeTime > 0) return;
    dodgeTime = 0.82;
    c.sfx("jump");
  }
  const port = harbor(suit, guard);
  const plan = new Set<string>();
  // stage 0 is a live intercept, 1 is field movement, 2 is execution, 3 is a botched transmission.
  const road = () => agents >= c.goal - 5;
  const slotX = (i: number) =>
    360 + (i - (words.length - 1) / 2) * Math.min(150, 656 / words.length);
  const announce = (s: string, duration = 2) => {
    notice = s;
    noticeTime = duration;
  };
  function stopMic() {
    const r = receiver;
    receiver = undefined;
    listening = false;
    voiceCrane = -1;
    if (micTimer !== undefined) browser?.clearTimeout(micTimer);
    micTimer = undefined;
    voiceWatch?.();
    voiceWatch = undefined;
    if (r) {
      r.onstart = r.onresult = r.onerror = r.onend = null;
      try {
        r.abort();
      } catch {}
    }
  }
  const narratorBusy = () => radioBusy(c) || voicePhase() !== "idle";
  function listen() {
    if (stage !== 0 || repair >= 0 || c.over || upper || drop) return;
    if (receiver || voiceCrane >= 0) {
      stopMic();
      return;
    }
    if (!Recognition) {
      announce(secureMic ? "Mic unavailable • use the crates" : "Mic blocked on this link • use the crates");
      return;
    }
    if (!voiceArmed) {
      voiceArmed = true;
      announce("Tap mic again to use browser speech recognition", 5);
      return;
    }
    if (narratorBusy()) {
      announce("Wait for the order to finish");
      return;
    }
    let r: Receiver;
    try {
      r = receiver = new Recognition();
      r.lang = "es-MX";
      r.continuous = false;
      r.interimResults = false;
      r.maxAlternatives = 1;
    } catch {
      stopMic();
      announce("Mic unavailable • use the crates");
      return;
    }
    noticeTime = 0;
    const order = ph;
    const current = () => receiver === r && stage === 0 && ph === order && !c.over && repair < 0;
    const ended = (message: string) => {
      if (receiver !== r) return;
      stopMic();
      announce(message);
    };
    r.onstart = () => {
      if (current()) listening = true;
    };
    r.onend = () => ended("No order heard • try again");
    r.onerror = ({ error }) => {
      if (error === "no-speech") ended("No order heard • try again");
      else if (error === "not-allowed" || error === "service-not-allowed")
        ended("Mic permission denied • use the crates");
      else ended("Mic unavailable • use the crates");
    };
    r.onresult = (event) => {
      if (!current()) return;
      const result = event.results[event.resultIndex ?? 0];
      if (!result || result.isFinal === false) return;
      if (narratorBusy()) {
        ended("Wait for the order to finish");
        return;
      }
      const said = clean(result[0]?.transcript ?? "");
      stopMic();
      if (document.body.dataset.palHelp) return;
      if (said !== clean(order.es)) {
        announce("Radio unclear • try again");
        return;
      }
      voiceCrane = 0.16;
      announce("Order received • watch the crane", 3.2);
    };
    voiceWatch = onVoicePhase((phase) => {
      if (phase !== "idle") ended("Wait for the order to finish");
    });
    micTimer = browser?.setTimeout(() => ended("Mic timed out • use the crates"), 9000);
    try {
      r.start();
    } catch {
      ended("Mic unavailable • use the crates");
    }
  }
  function advanceVoiceCrane(dt: number) {
    if (voiceCrane < 0) return;
    if (stage !== 0 || repair >= 0 || c.over || upper || drop) {
      stopMic();
      return;
    }
    voiceCrane -= dt;
    if (voiceCrane > 0) return;
    voiceCrane = -1;
    const next = ordered[placed.length];
    if (next && next.slot < 0) {
      load(next, true);
      if (stage === 0 && repair < 0 && placed.length < words.length && !c.over)
        voiceCrane = 0.43;
    }
  }
  function interrupt() {
    stopMic();
    drop = undefined;
  }
  const detach = onInterrupt(interrupt, () => {
    // A visible browser permission prompt can take focus before capture starts.
    if (!receiver || listening) interrupt();
  });
  function signalShield(n: number) {
    cloak = Math.max(cloak, 7);
    alarm = hunt = 0;
    armor += n;
    relayAwards += n;
    announce("Signal shield +" + n);
  }
  onSurge(c, () => {
    // Festival rewards can arrive even while the dispatch book is open.
    if (ledger) reserve++;
    else signalShield(1);
  });
  function startDuel() {
    const needsReplacement = duel === 1 && skipTimer > 0;
    duel = 0;
    if (needsReplacement) {
      announce("Palabra robada · el rival busca un repuesto");
      return;
    }
    const i = (level + agents) % rivalOrders.length;
    const proposed = script(rivalOrders[i]);
    rivalLine = proposed.startsWith(words[0] + " ")
      ? script(rivalOrders[(i + 1) % rivalOrders.length])
      : proposed;
    rivalWords = rivalLine.split(" ");
    rivalPlaced = rivalLift = skipTimer = 0;
    rivalDelay = 0.6;
    snatched = "";
  }
  function advanceDuel(dt: number) {
    if (rivalVoice > 0) {
      rivalVoice = Math.max(0, rivalVoice - dt);
      if (!receiver && voicePhase() === "idle") {
        rivalVoice = 0;
        (c.say as (text: string, side: 1) => void)(rivalLine, 1);
      }
    }
    if (duel) return;
    if (skipTimer > 0) {
      skipTimer = Math.max(0, skipTimer - dt);
      return;
    }
    if (rivalDelay > 0) {
      rivalDelay -= dt;
      return;
    }
    rivalLift += dt / (2.9 - 0.12 * level);
    if (rivalLift < 1) return;
    rivalLift -= 1;
    if (++rivalPlaced < rivalWords.length) {
      c.sfx("tick");
      return;
    }
    duel = -1;
    alarm = Math.max(alarm, 0.8);
    hunt = Math.max(hunt, 5);
    c.fx.burst(531, 329, coral, 24);
    c.sfx("bad");
    rivalVoice = 4;
    announce("El rival transmitió · patrulla en camino");
  }
  function transmit() {
    if (duel) return;
    duel = 1;
    if (skipTimer > 0) return;
    snatched = rivalWords[rivalPlaced];
    skipTimer = rivalPlaced === 0 ? 6 : 3.5;
    rivalLift = 0;
    stolen++;
    if (!miss) c.extraCoins += 2;
    c.fx.burst(530, 318, gold, 34);
    c.fx.popup(521, 356, "− " + snatched, gold);
    c.sfx("good");
  }
  let ordered: Crate[] = [];
  function spawn() {
    stopMic();
    drop = undefined;
    ({ op, word: ph } = intercept(
      c,
      level,
      agents,
      legacy,
      journal.verbs,
      daily && agents === 0 ? day : -1,
      journal.best,
      advancedReplay,
      chosen,
    ));
    newVerb = -1;
    words = ph.es.split(" ");
    // One budget covers the crates, the transmission and any field route.
    orderBudget = 22 + words.length * 2 - rank * 2 + (road() ? 7 : 0);
    orderTime = orderBudget;
    replaySpent = 0;
    placed = [];
    message = "";
    hacked = jammed = tuned = failed = evaded = decoy = false;
    step = elapsed = miss = cool = 0;
    marker = repair = repairPick = objective = -1;
    stage = 0;
    noticeTime = 0;
    repeat = rank === 0 ? 4.5 : 0;
    radio = 100 + ((level * 77 + agents * 113 + ph.es.length * 29) % 384);
    dial = 64;
    ordered = words.map((es) => ({
      word: { ...ph, es },
      x: 0,
      y: 0,
      slot: -1,
      shake: 0,
    }));
    crates = ordered.slice();
    stackCount = 0;
    runner = op === "hold" ? 1 : op === "vault" ? 2 : 0;
    if (op === "hold" || op === "vault" || op === "scout") {
      hero = teamPosition[runner];
      dest = hero;
    }
    roadTime = 0;
    dodgeTime = 0;
    roadReady = false;
    hazardX = agents % 2 ? 182 : 446;
    hostile = "";
    intercepted = false;
    rivalVoice = 0;
    startDuel();

    if (rank > 0 || op === "avoid" || op === "leave") {
      const es = interceptDecoys.find((w) => !words.includes(w));
      if (es && crates.length < 9) {
        hostile = es;
        crates.push({ word: { ...ph, es }, x: 0, y: 0, slot: -1, shake: 0 });
      }
    }
    let seed = (day + 31) * 71 + agents;
    for (let i = crates.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(
        (daily && !agents ? seed / 4294967296 : Math.random()) * (i + 1),
      );
      [crates[i], crates[j]] = [crates[j], crates[i]];
    }
    const rows = Math.ceil(crates.length / 3);
    crates.forEach((a, i) => {
      a.x =
        360 +
        ((i % 3) -
          (Math.min(3, crates.length - 3 * Math.floor(i / 3)) - 1) / 2) *
          222;
      a.y = 755 + (Math.floor(i / 3) - (rows - 1) / 2) * 86;
    });
    c.say(ph.es);
    if (op === "clue" || op === "night" || op === "agent")
      announce(
        script(op === "clue" ? "ask" : op === "night" ? "when" : "who"),
        4,
      );
  }
  function fail(box?: Crate, cause?: "clock" | "sabotage") {
    if (stage === 3 || c.over) return;
    stopMic();
    drop = undefined;
    upper = lower = undefined;
    stage = 3;
    boom = 1.7;
    miss++;
    chain = 0;
    alarm = 0.66;
    hunt = 5;
    repair = repairPick = -1;
    if (box) box.shake = 0.65;
    inFlight = 0;
    jammed = !!box;
    decoy = !!box && !ordered.includes(box);
    if (op === "redGate") {
      // A malformed order opens the wrong door. A misrouted runner trips
      // the alarm at the door they actually reached.
      if (marker < 0 || marker === dockIndex()) marker = (dockIndex() + 1) % 3;
      dest = targetX[marker];
    } else dest = hero < 360 ? 580 : 125;
    failed = true;
    if (cause) c.hurt(hero, 432);
    else c.answer(false, hero, 432, ph);
    c.fx.burst(dest, 435, coral, 42);
    c.sfx("bad");
    announce(
      cause === "clock"
        ? "Tiempo agotado"
        : cause === "sabotage"
          ? "El mensaje salió alterado"
          : (jammed ? "Belt jam • " : "Alarm • ") + ph.es,
      1.7,
    );
  }
  function complete() {
    if (c.over || stage === 2) return;
    stage = 2;
    success = 0;
    drop = undefined;
    stopMic();
    c.answer(true, hero, 455, ph);
    agents++;
    if (agents > c.goal - 5) escaped++;
    chain++;
    const newCode = !plan.has(ph.id);
    plan.add(ph.id);
    if (!miss) {
      cleanRuns++;

      if (tuned) armor++;
    }
    if (daily && agents === 1) {
      dailyScore = Math.max(
        1,
        Math.round(1000 - 30 * (elapsed + replaySpent) - 120 * miss),
      );
      if (journal.day !== day) {
        journal.streak = journal.day === day - 1 ? journal.streak + 1 : 1;
        journal.day = day;
        journal.top.push(dailyScore);
        journal.top.sort((a, b) => b - a);
        journal.top.length = Math.min(3, journal.top.length);
        saveBook(journal);
      }
    }
    if (
      (op === "gate" || op === "seal" || op === "freight" || op === "winch") &&
      !journal.verbs.includes(op)
    ) {
      newVerb = verbCards.findIndex((card) => card.earn === op);
      journal.verbs.push(op);
      c.fx.burst(560, 350, gold, 35);
      saveBook(journal);
      c.fx.popup(360, 316, "+ " + words[0], gold);
    }
    if (
      !paid &&
      chosen >= 0 &&
      agents === assignment + 1 &&
      op === verbCards[chosen].mission &&
      !miss
    ) {
      paid = true;
      c.extraCoins += 3;
      armor++;
      c.fx.burst(360, 420, teal, 48);
      c.fx.popup(360, 385, "+3   ◈ +1", gold);
    }
    if (newCode && plan.size % 3 === 0) {
      armor++;
      c.extraCoins += 2;
    }
    if (op === "lamp" || ph.id === "ph-luz-buena") {
      light = true;
      cloak = 8;
    }
    if (op === "bridge" || op === "winch") bridge = true;
    if ((op === "danger" || op === "past") && !miss) {
      armor++;
      c.fx.popup(360, 415, "Ruta segura  +1", teal);
    }
    if (op === "treasure") {
      armor++;
      c.extraCoins += 5;
      c.fx.confetti(720);
    }
    if (ph.id === "ph-tengo-pan") armor++;
    if (ph.id === "ph-camino-largo") c.extraCoins += 3;
    if (ph.id === "ph-tengo-agua" || ph.id === "ph-casa-blanca") armor++;
    if (op === "scout") team |= 1;
    if (op === "hold") team |= 2;
    if (op === "vault") {
      team |= 4;
      if (team === 7) {
        armor++;
        c.extraCoins += 3;
        c.fx.popup(357, 345, "3 / 3   +3", gold);
      }
    }
    const combo = !!last && words[0] === "Luego" && !miss && chain > 1;
    if (combo) {
      cloak = 8;
      c.extraCoins += 4;
      c.fx.confetti(720);
      c.fx.popup(360, 419, "Luego ×2   +4", teal);
    }
    last = ph.id;
    alarm = hunt = 0;
    c.fx.burst(hero, 428, teal, 28);
    c.sfx("win");
    if (agents === c.goal) {
      const grade = cleanRuns === agents ? 3 : cleanRuns >= agents - 2 ? 2 : 1;
      rankText = ["", "Agente", "Capitán", "Comandante"][grade];
      journal.best = Math.max(grade, journal.best);
      saveBook(journal);
      c.extraCoins += escaped + (grade === 3 ? 5 : 0);
      c.fx.confetti(720);
    }
    announce(
      rankText ||
        (op === "ask" || op === "when" || op === "who"
          ? script(op === "ask" ? "clue" : op === "who" ? "agent" : "night")
          : ph.es),
      2,
    );
  }
  const dockOrder = () => op === "ferry" || op === "redGate";
  const dockIndex = () =>
    objective < 0
      ? (level * 2 + agents + Number(op === "redGate")) % 3
      : objective;
  const boatX = () =>
    targetX[dockIndex()] +
    (dockIndex() === 2 ? -1 : 1) *
      (stage === 2
        ? 81 + Math.min(1, success * 0.85) * 155
        : stage === 1
          ? port.arrival() * 108
          : 0);
  function dispatch() {
    stopMic();
    transmit();
    if (road()) {
      stage = 1;
      cool = 0; // Crate debounce ends when control transfers to the driver.
      chase.begin(op, ph.es, agents - c.goal + 5);
      c.say(ph.es);
      return;
    }
    // Field orders require physically approaching the marked part of the level.
    switch (op) {
      case "redGate":
      case "ferry":
        objective = dockIndex();
        break;
      case "avoid":
      case "leave":
        objective = 2;
        break;
      case "button":
      case "lever":
        objective = 1;
        break;
      case "treasure":
      case "clue":
      case "ask":
        objective = (level + agents) % 3;
        break;
      case "danger":
        objective = 2;
        break;
      case "past":
      case "shelter":
        objective = 0;
        break;
      default:
        complete();
        return;
    }
    // Allow a corrected warning to be read before the two-second crossing.
    // The patrol resumes if the player lingers or takes the long way round.
    if ((miss || op === "redGate" || op === "ferry") && hunt > 0)
      hunt = Math.max(4, hunt);
    port.start(op, objective, level, !dispatchFavor);
    stage = 1;
    dest = hero;
    marker = -1;
    if (op === "ask") c.say(script("clue"));
    announce(op === "ask" ? script("clue") : ph.es, 6);
  }
  function load(a: Crate, voice = false) {
    if (a.slot >= 0 || stage !== 0 || repair >= 0 || c.over) return;
    if (a.word.es !== words[placed.length]) {
      fail(a);
      return;
    }
    if (cloak <= 0 && Math.abs(scan() - hero) < 56) {
      alarm += 0.22;
      c.sfx("tick");
    } else {
      alarm = Math.max(0, alarm - 0.09);
      if (++intel % 6 === 0) c.extraCoins++;
    }
    a.slot = placed.length;
    placed.push(a);
    message += (placed.length > 1 ? " " : "") + a.word.es;
    cool = voice ? 0 : 0.27;
    inFlight = 0.23;
    c.sfx("pop");
    const full = placed.length === words.length;
    if (
      !hacked &&
      rank &&
      ((full && (agents + level) % 3 === 0) ||
        (!voice &&
          rank >= 2 &&
          placed.length === words.length - 1 &&
          (agents + level) % 3 === 1)) &&
      scramble()
    )
      return;
    if (full) dispatch();
  }
  function scramble() {
    let i = placed.length - 2;
    while (i >= 0 && placed[i].word.es === placed[i + 1].word.es) i--;
    if (i < 0) return false;
    hacked = true;
    repair = i;
    repairPick = -1;
    repairTime = 7;
    [placed[i], placed[i + 1]] = [placed[i + 1], placed[i]];
    inFlight = 0;
    c.fx.burst(360, 570, coral, 46);
    c.sfx("bad");
    return true;
  }
  function replay() {
    if (stage > 1 || c.over) return;
    stopMic();
    c.say(ph.es);
    replaySpent += replayCost;
    orderTime = Math.max(0, orderTime - replayCost);
    if (orderTime <= 0) fail(undefined, "clock");
    else {
      c.fx.popup(654, 870, "−" + replayCost + " s", coral);
      if (repair < 0) announce("Radio  −" + replayCost + " s", 1.35);
    }
  }
  function tune(x: number) {
    dial = clamp(x, 42, 520);
    if (!tuned && Math.abs(dial - radio) < 35) {
      stopMic();
      tuned = true;
      cloak = Math.max(2.5, cloak);
      hunt = 0;
      rivalDelay = Math.max(2.5, rivalDelay);
      c.say(ph.es);
      c.sfx("good");
      announce("Clean signal • armor on a clean order");
    }
  }
  function scan() {
    return 360 + 285 * Math.sin(time * (1.1 + rank * 0.09));
  }
  spawn();
  function advance(dt: number) {
    if (ledger) return;
    if (receiver && narratorBusy()) {
      stopMic();
      announce("Wait for the order to finish");
    }
    // Browser consent can run on its own clock. The bounded mic timer
    // returns the order to normal play even if the browser never answers.
    if (receiver && !listening) return;
    if (stage <= 1) {
      orderTime = Math.max(0, orderTime - dt);
      if (orderTime <= 0) {
        fail(undefined, "clock");
        return;
      }
    }
    advanceVoiceCrane(dt);
    if (upper && lower && !c.over) {
      lift += dt / 0.94;
      if (lift >= 1) {
        const a = upper,
          b = lower;
        upper = lower = undefined;
        load(a);
        if (stage === 0 && repair < 0 && !c.over) {
          load(b);
          if (b.slot >= 0) {
            stackCount++;
            c.extraCoins++;
            inFlight = 0;
            c.fx.burst(slotX(b.slot), 600, gold, 24);
            c.fx.popup(slotX(b.slot), 599, "×2   +1", gold);
          }
        }
      }
    }
    if (onRoad()) {
      const result = chase.advance(dt);
      if (result === "crash") {
        miss++;
        chain = 0;
        if (armor > 0) armor--;
        else c.hurt(360, 635);
        c.fx.burst(360, 635, coral, 42);
        c.sfx("bad");
      } else if (result === "retry") c.say(ph.es);
      else if (result === "gate") {
        c.fx.burst(360, 582, gold, 24);
        c.sfx("good");
      } else if (result === "finish") {
        if (!miss) c.extraCoins += 2;
        c.fx.confetti(720);
        complete();
      }
      return;
    }
    time += dt;
    elapsed += dt;
    cool -= dt;
    noticeTime -= dt;
    cloak -= dt;
    inFlight -= dt;
    dodgeTime -= dt;
    if (
      stage === 0 &&
      !receiver &&
      !intercepted &&
      hostile &&
      elapsed > 3.8 &&
      elapsed < 5.7 &&
      voicePhase() === "idle" &&
      placed.length < words.length &&
      !tuned
    ) {
      intercepted = true;
      speakSpanish(hostile, { key: "villain" });
      announce("Enemy channel  •  " + hostile, 1.15);
    }
    if (stage === 0 && drivingNow()) {
      roadTime += dt;
      if (roadTime > 3.5 && !roadReady) {
        roadReady = true;
        hazardX = clamp(hero + (hero < 360 ? 30 : -30), 115, 605);
        announce("Roadblock • tap the van to jump", 1.75);
      }
      if (roadTime > 5.2) {
        if (Math.abs(hero - hazardX) < 111 && dodgeTime < 0.12 && cloak <= 0) {
          if (armor) armor--;
          else c.hurt(hero, 431);
          c.fx.burst(hero, 450, coral, 35);
          hunt = 4;
          if (c.over) return;
        } else {
          avoided++;
          c.extraCoins += 2;
          c.fx.burst(hero, 412, gold, 22);
          c.sfx("good");
        }
        roadTime = 0;
        roadReady = false;
      }
    }
    step += clamp(placed.length - step, -6 * dt, 6 * dt);
    const before = hero;
    if (stage === 2) {
      success += dt;
      const duration = agents === c.goal ? 2.3 : 1.46;
      const t = Math.min(1, success / duration);
      travel += dt * (op === "turbo" ? 710 : road() ? 409 : 214);
      const left = op === "left" || op === "scout";
      dest =
        op === "ferry"
          ? boatX()
          : op === "redGate"
            ? targetX[dockIndex()]
            : op === "hold" || op === "shelter"
              ? hero
              : left
                ? 85
                : 595;
      hero += clamp(dest - hero, -dt * 325, dt * 325);
      bob = op === "jump" || op === "vault" ? Math.sin(t * Math.PI) * 125 : 0;
      if (t >= 1) {
        if (agents === c.goal) {
          c.finish(true);
          return;
        }
        bob = 0;
        spawn();
      }
    } else if (stage === 3) {
      boom -= dt;
      hero += clamp(dest - hero, -dt * 416, dt * 416);
      if (boom <= 0) {
        stage = 0;
        placed = [];
        orderTime = orderBudget;
        message = "";
        step = 0;
        jammed = false;
        marker = objective = -1;
        for (const a of crates) a.slot = -1;
        c.say(ph.es);
        cool = 0.18;
      }
    } else {
      if (stage === 0) {
        advanceDuel(dt);
        if (c.held("left") || c.held("right"))
          dest = clamp(dest + dt * (c.held("left") ? -370 : 370), 55, 665);
        else if (op === "hold" || op === "scout" || op === "vault")
          dest = teamPosition[runner];
        else if (!c.ptr.down && (pilotTime -= dt) <= 0)
          dest = 90 + (step * 430) / words.length;
      }
      hero += clamp(dest - hero, -dt * 338, dt * 338);
      travel += dt * (road() ? 120 : 22);
      if (
        repeat > 0 &&
        (repeat -= dt) <= 0 &&
        !tuned &&
        !placed.length &&
        !receiver
      )
        c.say(ph.es);
      if (repair >= 0 && (repairTime -= dt) <= 0) {
        fail(undefined, "sabotage");
        return;
      }
      if (stage === 1) {
        const event = port.advance(dt, cloak > 0);
        if (dockOrder()) {
          hero = op === "ferry" && port.arrival() ? boatX() : port.agentX();
          dest = hero;
        }
        if (event === "dock") {
          c.sfx("flip");
          c.fx.burst(targetX[objective], 637, teal, 26);
        }
        if (event === "signal") {
          c.sfx("flip");
          c.fx.burst(port.agentX(), 828, gold, 24);
          announce("Sello recogido", 2);
        }
        if (event === "win") {
          const reward =
            port.signal() && !dispatchFavor ? port.route() : undefined;
          complete();
          if (reward) {
            dispatchFavor = true;
            c.extraCoins += reward.coins;
            armor += reward.armor;
            cloak = Math.max(cloak, reward.cloak);
            c.fx.burst(targetX[objective], 650, gold, 62);
            c.fx.confetti(720);
            c.fx.popup(360, 555, reward.favor, gold);
            announce(reward.favor, 3);
          }
          return;
        }
        if (event === "trap") {
          fail();
          return;
        }
        if (event === "patrol") {
          // A dock collision resolves the current pursuit too. Do not bill
          // the same approach twice through the independent hunt timer.
          hunt = 0;
          if (armor) armor--;
          else c.hurt(hero, 436);
          if (c.over) return;
        }
        if (event === "coin") {
          c.extraCoins++;
          c.fx.burst(360, 825, gold, 17);
          c.sfx("good");
        }
        if (event === "search") {
          alarm += 0.21;
          c.sfx("tick");
          announce(
            op === "past" ||
              op === "danger" ||
              op === "ferry" ||
              op === "redGate"
              ? ph.es
              : script("clue"),
          );
        }
      }
      if (cloak <= 0) {
        alarm +=
          dt *
          (0.042 + rank * 0.01 + (Math.abs(scan() - hero) < 56 ? 0.067 : 0));
        if (alarm >= 1) {
          alarm = 0;
          chain = 0;
          if (hunt <= 0) hunt = 5;
          c.sfx("tick");
        }
        if (hunt > 0 && (hunt -= dt) <= 0) {
          if (armor) {
            armor--;
            c.fx.burst(hero, 419, sky, 20);
          } else c.hurt(hero, 424);
        }
      }
    }
    if (op === "hold" || op === "scout" || op === "vault")
      teamPosition[runner] = hero;
    ambient += Math.abs(hero - before);
    for (const a of crates) a.shake = Math.max(0, a.shake - dt);
  }
  function field(g: G) {
    const driving = drivingNow();
    const t = stage === 2 ? Math.min(1, success * 0.85) : 0;
    const river = op === "jump" || op === "ferry" || op === "bridge";
    const lit = light || (op === "lamp" && t > 0.15);
    g.save();
    g.beginPath();
    g.rect(0, 275, 720, 241);
    g.clip();
    g.fillStyle = sceneColor;
    g.fillRect(0, 275, 720, 241);
    oval(g, 546, 332, 41, 41, lit ? gold : sky);
    for (let i = 0; i < 12; i++) {
      const px = ((i * 77 + 925 - ((travel * 0.28) % 924)) % 924) - 102,
        py = 302 + ((i * 67 + level * 37) % 89);
      slab(g, px, py, 75, 180, "#15243e", 2);
      for (let j = 0; j < 3; j++)
        slab(g, px + 10 + j * 20, py + 15, 9, 20, lit ? gold : "#314965", 2);
    }
    if (lit) {
      g.fillStyle = "#ffda6324";
      g.fillRect(0, 275, 720, 230);
      for (let i = 0; i < 3; i++) {
        const x = (220 * i + 770 - (travel % 710)) % 710;
        line(g, x, 340, x, 467, "#122035", 7);
        oval(g, x, 334, 10, 14, gold);
        oval(g, x, 334, 34, 35, "#ffd26031");
      }
    }
    slab(g, 0, 465, 720, 52, river ? "#057289" : "#263e56", 1);
    for (let i = 0; i < 11; i++) {
      const x = ((i * 72 + 792 - (travel % 792)) % 792) - 65;
      line(g, x, 486, x + 42, 486, river ? sky : "#97abbf", 4);
    }
    if (river || op === "winch") {
      for (let i = 0; i < 8; i++) {
        const y =
          op === "bridge" || op === "winch"
            ? 469 + Math.max(0, i * 6 - t * 55)
            : 468;
        if (bridge || op !== "jump" || i < 2 || i > 5)
          slab(g, i * 90, y, 88, 9, "#ac7145", 2);
      }
    }
    if (op === "ferry") {
      const x = boatX();
      slab(g, x - 79, 421, 170, 44, "#ce7444", 15);
      slab(g, x - 16, 382, 60, 42, "#f6dfbf", 7);
      slab(g, x - 8, 389, 41, 25, "#215977", 3);
      line(g, x - 43, 371, x - 43, 425, gold, 5);
    }
    if (op === "past" || op === "danger") {
      // Both roads are present. Reveal the consequence as the agent moves.
      const closing =
        stage === 3 ? 1 : stage === 1 ? port.progress() : stage === 2 ? 1 : 0;
      gate(g, 594, 466, op === "past" ? 1 - closing : 1, "#a9394c");
      slab(g, 36, 407, 176, 59, "#33405b", 8);
      for (let i = 0; i < 5; i++)
        line(g, 44 + i * 33, 438, 64 + i * 33, 438, "#ffe8b0", 4);
      if (op === "danger" && closing > 0) {
        for (let i = 0; i < 8; i++) {
          const x = 50 + i * 21,
            h = closing * (22 + 14 * Math.sin(time * 10 + i));
          oval(g, x, 456 - h, 14, h + 1, "#fc5237");
          oval(g, x, 457 - h * 0.6, 7, h * 0.65 + 1, "#ffcf55");
        }
      }
    }
    if (op === "redGate") {
      const red = dockIndex();
      for (let i = 0; i < 3; i++) {
        const open =
          stage === 3 && i === marker
            ? clamp((1.7 - boom) * 1.8, 0, 1)
            : i !== red
              ? 0
              : stage === 2
                ? 1
                : stage === 1
                  ? Math.min(1, port.arrival() * 1.7)
                  : 0;
        gate(g, targetX[i], 466, open, doorColors[(i + 3 - red) % 3]);
      }
    }
    if (op === "gate" || op === "seal") {
      gate(
        g,
        520,
        466,
        op === "seal" ? 1 - t : t,
        op === "gate" ? "#28719c" : "#a9394c",
      );
    }
    if (op === "hold" || op === "vault" || op === "scout") {
      if (op === "vault") slab(g, 362, 390, 73, 86, "#8c5445", 8);
      if (runner !== 1)
        person(g, teamPosition[1], 462, 0.67, partner, time, still);
      if (runner !== 2)
        person(g, teamPosition[2], 476, 0.65, guard, time, still);
      if (runner !== 0)
        person(g, teamPosition[0], 476, 0.73, suit, time, still);
      ring(g, hero, 456, 36, teal);
    }
    if (op === "treasure" || op === "ask" || op === "clue") {
      const tree = (level + agents - (stage === 2 ? 1 : 0)) % 3;
      oak(g, targetX[tree], 466);
      gate(g, targetX[(tree + 1) % 3], 466, 0.2, "#456393");
      if (op === "ask")
        person(g, targetX[(tree + 2) % 3], 468, 0.81, partner, time, still);
      if (stage === 1 || stage === 2) {
        slab(g, targetX[tree] - 27, 437 - 79 * t, 54, 30, "#cf8b3d", 6);
        line(
          g,
          targetX[tree],
          439 - 79 * t,
          targetX[tree],
          464 - 79 * t,
          gold,
          6,
        );
      }
    }
    if (op === "lever" || op === "leave" || op === "avoid" || op === "button") {
      slab(g, 331, 400, 48, 65, "#415475", 7);
      const lever = op === "lever" || op === "leave";
      const x = lever ? 320 + 70 * (op === "lever" ? t : 0) : 354;
      line(g, 354, 421, x, 375, "#ccdbee", 9);
      oval(g, x, 375, 26, 23, lever ? "#ff463b" : "#168cff");
      oval(g, x - 5, 368, 10, 6, "#fff7");
      gate(g, 610, 466, t, "#248668");
    }
    if (op === "freight") {
      slab(g, 345 + 230 * t, 394, 77, 77, "#ba7945", 7);
      line(g, 351 + 230 * t, 400, 416 + 230 * t, 465, gold, 6);
    }
    if (op === "winch") {
      line(g, 490, 280, 490, 395 + 64 * t, gold, 8);
      ring(g, 490, 395 + 64 * t, 17, gold);
    }
    if (op === "shelter") {
      slab(g, 22, 354, 212, 24, "#9b837b", 4);
      for (let i = 0; i < 3; i++)
        slab(g, 26 + 92 * i, 371, 17, 95, "#766562", 2);
    }
    if (storm || op === "shelter")
      for (let i = 0; i < 45; i++) {
        const x = (i * 283 + time * 56) % 765,
          y = 269 + ((i * 193 + time * 384) % 214);
        if (op !== "shelter" || x > 235 || y < 345)
          line(g, x, y, x - 6, y + 15, "#c9ebff99", 2);
      }
    if (stage === 1) {
      for (let i = 0; i < 3; i++) {
        const x = targetX[i];
        ring(
          g,
          x,
          447,
          37,
          (c.hintOn || op === "ask" || op === "treasure") && i === objective
            ? gold
            : "#9addee",
        );
        if (marker === i) oval(g, x, 447, 15, 9, teal);
      }
    }
    if (stage === 0) {
      const beam = scan();
      g.fillStyle = cloak > 0 ? "#3cfccb26" : "#ff4c474d";
      g.beginPath();
      g.moveTo(360, 301);
      g.lineTo(beam - 51, 479);
      g.lineTo(beam + 51, 479);
      g.fill();
      oval(g, 360, 303, 21, 11, alarm > 0.65 ? coral : gold);
    }
    if (hunt > 0) person(g, hero - hunt * 64, 477, 0.74, guard, time * 4, walk);
    oval(g, hero, 476, 53, 9, "#0007");
    if (driving) {
      const heading = op === "left" ? -1 : 1;
      van(
        g,
        hero,
        473 -
          bob -
          (dodgeTime > 0 ? Math.sin((dodgeTime * Math.PI) / 0.82) * 105 : 0),
        time * (op === "motor" && stage !== 2 ? 0 : 20),
        heading,
      );
      if (roadReady && stage === 0) {
        const v = clamp((roadTime - 3.5) / 1.7, 0, 1);
        const y = 326 + 128 * v;
        slab(g, hazardX - 57, y, 114, 27, "#e65037", 5);
        for (let i = -2; i <= 2; i++)
          line(
            g,
            hazardX + i * 20 - 8,
            y + 23,
            hazardX + i * 20 + 5,
            y + 4,
            gold,
            8,
          );
        ring(g, hazardX, 459, 57, coral);
      }
      if (op === "turbo" && stage === 2)
        for (let i = 0; i < 5; i++)
          line(
            g,
            hero - 66,
            450 + i * 5,
            hero - 125 - 45 * Math.sin(i + time * 28),
            450 + i * 5,
            i % 2 ? gold : coral,
            5,
          );
    } else {
      walk.walk =
        Math.abs(dest - hero) > 3 ||
        (stage === 1 && dockOrder() && marker >= 0 && !port.arrival())
          ? 1
          : 0;
      walk.face = dest < hero ? -1 : 1;
      walk.glow = cloak > 0;
      person(
        g,
        hero,
        474 -
          bob -
          (op === "ferry"
            ? stage === 2
              ? 58
              : stage === 1
                ? Math.min(1, port.arrival() * 3) * 58
                : 0
            : 0),
        0.84,
        runner === 1 ? partner : runner === 2 ? guard : suit,
        ambient * 0.025,
        walk,
      );
    }
    if (stage === 3) {
      if (op !== "redGate") gate(g, dest, 466, 1, "#a84036");
      for (let i = 0; i < 3; i++)
        ring(g, dest, 416, (1.71 - boom) * 75 + i * 17, coral);
      g.fillStyle = "#ff392537";
      g.fillRect(0, 280, 720, 230);
    }
    g.restore();
  }
  function submit(a: Crate) {
    if (c.over || cool > 0 || stage !== 0) return;
    load(a);
  }
  function hint() {
    c.hintOn = true;
    replay();
  }
  function clearRepair() {
    const i = repair;
    [placed[i], placed[i + 1]] = [placed[i + 1], placed[i]];
    repair = repairPick = -1;
    noticeTime = 0;
    c.sfx("good");
    cloak = Math.max(2, cloak);
    c.fx.burst(slotX(i) + (slotX(i + 1) - slotX(i)) / 2, 590, teal, 44);
    if (placed.length === words.length) dispatch();
  }
  function selectRepair(x: number) {
    const pitch = Math.min(150, 656 / words.length);
    const slot = Math.round((x - slotX(0)) / pitch);
    if (slot < 0 || slot >= placed.length) return;
    if (repairPick < 0 || repairPick === slot) {
      repairPick = slot;
      c.sfx("tick");
    } else if (
      Math.min(repairPick, slot) === repair &&
      Math.max(repairPick, slot) === repair + 1
    )
      clearRepair();
    else {
      repairPick = -1;
      c.sfx("tick");
    }
  }
  function markedSwap(slot: number) {
    return (
      repair >= 0 &&
      (repairTime < 2.5 || rank < 2 || c.hintOn) &&
      (slot === repair || slot === repair + 1)
    );
  }
  function crate(g: G, a: Crate, x: number, y: number) {
    const next = c.hintOn && a.word.es === words[placed.length];
    slab(g, x - 103, y - 37, 206, 76, next ? "#ffe063" : "#a46535", 11);
    line(g, x - 92, y - 27, x + 92, y + 27, "#ffd390", 7);
    line(g, x - 92, y + 27, x + 92, y - 27, "#ffd390", 7);
    if (!tuned && rank > 0 && elapsed % 7 > 5.6 && !c.hintOn)
      label(g, "≋ ≋", x, y, 33, gold);
    else c.item(g, a.word, "p2w", x, y, 84);
  }
  function codebook(g: G) {
    slab(g, 18, 176, 684, 808, ink, 25);
    label(g, "Código de misión", 360, 219, 40, gold);
    label(g, "Choose a verb for order " + (assignment + 1), 360, 280, 25, sky);
    for (let i = 0; i < 4; i++) {
      const card = verbCards[i],
        open = journal.verbs.includes(card.earn),
        selected = i === chosen;
      const x = i % 2 ? 370 : 40,
        y = i < 2 ? 333 : 578;
      slab(g, x, y + 9, 310, 216, selected ? "#167c6a" : "#0b101f", 17);
      slab(
        g,
        x,
        y,
        310,
        216,
        selected ? "#104d4c" : open ? "#264467" : "#212f47",
        17,
      );
      line(
        g,
        x + 20,
        y + 15,
        x + 290,
        y + 15,
        selected ? teal : open ? gold : "#546783",
        4,
      );
      label(g, cardNames[i], x + 155, y + 57, 35, open ? gold : sky);
      label(g, script(card.earn), x + 155, y + 97, 21, "#fff", 280);
      label(
        g,
        open ? script(card.mission) : "Nivel " + card.level,
        x + 155,
        y + 147,
        23,
        open ? teal : sky,
        284,
      );
      label(
        g,
        selected ? "✓   Selected" : open ? "Select   ›" : "Complete this order",
        x + 155,
        y + 187,
        20,
        open ? "#fff" : sky,
      );
    }
    label(g, "Clean delivery   •   +3 coins and armor", 360, 831, 22, gold);
    slab(g, 69, 865, 582, 89, "#177367", 16);
    label(
      g,
      chosen < 0 ? "Back to mission" : "Use   " + cardNames[chosen] + "   ›",
      360,
      909,
      30,
    );
  }
  function clockChip(g: G) {
    slab(g, 561, 203, 129, 34, "#10243e", 8);
    label(
      g,
      "Tiempo " + Math.ceil(orderTime) + " s",
      625,
      221,
      19,
      orderTime <= 6 ? coral : gold,
    );
  }
  function duelDesk(g: G, enemy: boolean) {
    const x = enemy ? 365 : 20;
    const accent = enemy ? coral : teal;
    const current = enemy ? rivalPlaced : placed.length;
    const limit = enemy ? rivalWords.length : words.length;
    const cols = limit > 4 ? 4 : limit;
    const size = 310 / cols;
    const blocked = enemy && skipTimer > 0;
    const title = enemy
      ? blocked
        ? "RIVAL · FALTA «" + snatched + "»"
        : duel < 0
          ? "RIVAL · ENVIADO"
          : "RIVAL"
      : "TU ORDEN · " + Math.ceil(orderTime) + " s";
    slab(g, x, 277, 335, 94, enemy ? "#391d36" : "#122f42", 10);
    slab(g, x + 13, 281, 309, 3, accent, 1);
    person(g, x + 28, 310, 0.22, enemy ? guard : suit, time, still);
    label(
      g,
      title,
      x + 178,
      300,
      21,
      !enemy && orderTime <= 6 ? coral : accent,
      278,
    );
    for (let i = 0; i < limit; i++) {
      const left = x + 13 + (i % cols) * size;
      const y = i < cols ? 314 : 342;
      const missing = blocked && i === current;
      const selected = !enemy && i === repairPick;
      const swapped = !enemy && markedSwap(i);
      slab(
        g,
        left,
        y,
        size - 4,
        23,
        selected
          ? "#305f8e"
          : missing || swapped
            ? "#a83f51"
            : i < current
              ? enemy
                ? "#824760"
                : "#17675d"
              : "#24364c",
        5,
      );
      label(
        g,
        missing
          ? "×"
          : i < current
            ? enemy
              ? rivalWords[i]
              : placed[i].word.es
            : "·",
        left + (size - 4) / 2,
        y + 12,
        18,
        "#fff",
        size - 10,
      );
    }
    if (enemy && !blocked && !duel && current < limit && rivalLift > 0.58) {
      const t = (rivalLift - 0.58) / 0.42;
      const end = x + 13 + ((current % cols) + 0.5) * size;
      const y = (current < cols ? 326 : 354) - 16 * Math.sin(t * Math.PI);
      const card = 676 + (end - 676) * t;
      slab(g, card - (size - 6) / 2, y - 12, size - 6, 24, "#a04c66", 5);
      label(g, rivalWords[current], card, y, 17, "#fff", size - 12);
    }
  }
  function show(g: G) {
    if (ledger) {
      codebook(g);
      return;
    }
    scenery(g, c.t);
    horizon(g, c);
    slab(g, 0, 190, 720, 810, "#081628ed", 1);
    field(g);
    slab(g, 25, 197, 670, 78, ink, 12);
    label(
      g,
      drivingNow()
        ? "ESCAPE  " +
            Math.min(5, agents - c.goal + (stage === 2 ? 5 : 6)) +
            " / 5"
        : "RESCATE  " + agents + " / " + c.goal,
      178,
      217,
      26,
      teal,
      282,
    );
    label(g, "×" + chain + "   ◈ " + armor, 389, 217, 22, sky, 209);
    if (opening() && assignment >= 0) {
      slab(g, 493, 194, 198, 67, "#29577d", 12);
      label(
        g,
        chosen >= 0
          ? cardNames[chosen] + " ✓"
          : "Verbos " + journal.verbs.length + "/4",
        592,
        226,
        25,
        gold,
        184,
      );
    } else if (stage !== 1)
      label(
        g,
        chosen === -1
          ? "Verbos " + journal.verbs.length + "/4"
          : cardNames[chosen] + (paid ? " ✓" : " · " + (assignment + 1)),
        594,
        218,
        21,
        gold,
        169,
      );
    if (time > 3)
      label(
        g,
        ph.en,
        opening() ? 255 : 360,
        260,
        22,
        "#fff",
        opening() ? 445 : 630,
      );
    if (onRoad()) {
      chase.draw(g, c.hintOn);
      clockChip(g);
      return;
    }
    if (stage === 0) {
      duelDesk(g, false);
      duelDesk(g, true);
    } else if (stage === 1) clockChip(g);
    const threat = alarm > 0.64 ? coral : gold;
    slab(g, 22, 501, 676, 10, "#151d38", 4);
    slab(g, 22, 501, 676 * alarm, 10, threat, 4);
    if (hunt > 0) label(g, "! " + Math.ceil(hunt), 72, 323, 25, coral);
    const info =
      stage === 3
        ? notice || ph.es
        : stage === 1
          ? op === "ask"
            ? script("clue")
            : ph.es
          : repair >= 0
            ? "↔  " + Math.ceil(repairTime) + "s   •   Tap both swapped words"
            : noticeTime > 0
              ? notice
              : receiver
                ? listening ? "Listening… • tap mic to cancel" : "Opening microphone…"
                : stage === 2
                  ? rankText || ph.es
                  : c.hintOn
                    ? ph.es
                    : road()
                      ? "Build the order to drive"
                      : upper
                        ? "Crane • tune green to hide from patrol"
                        : "Stack next two words • tune green for armor";
    slab(g, 17, 521, 686, 45, stage === 3 ? "#9b283f" : "#183653", 9);
    label(
      g,
      info,
      360,
      stage === 1 ? 536 : 543,
      23,
      stage === 1 ? gold : "#fff",
      660,
    );
    if (stage === 0 && (op === "clue" || op === "night" || op === "agent")) {
      person(g, 568, 465, 0.76, guard, time, still);
      if (!evaded) {
        slab(g, 36, 371, 178, 69, "#233654", 10);
        label(g, script("dodge"), 125, 406, 24, gold);
      }
    }
    if (stage === 1) {
      port.draw(g, c.hintOn);
      label(g, port.route().name, 360, 557, 18, gold);
      if (!dispatchFavor)
        label(
          g,
          port.signal() ? "◆  Entrega la orden" : "◆  Sello opcional",
          360,
          866,
          18,
          gold,
        );
    } else {
      const width = Math.min(148, 652 / words.length);
      for (let i = 0; i < words.length; i++) {
        const x = slotX(i);
        slab(
          g,
          x - width / 2,
          576,
          width - 3,
          47,
          i === repairPick
            ? "#305f8e"
            : markedSwap(i)
              ? "#ab3d4d"
              : i < placed.length
                ? "#17675d"
                : "#21344d",
          6,
        );
        label(
          g,
          placed[i]?.word.es ?? String(i + 1),
          x,
          599,
          23,
          i < placed.length ? "#fff" : "#91a8c0",
          width - 12,
        );
      }
      for (let j = 0; j < 18; j++)
        line(
          g,
          30 + j * 38,
          628,
          30 + j * 38 + (jammed ? 0 : 9),
          634,
          jammed ? coral : "#91a8c0",
          3,
        );
      if (stage === 0 || stage === 3)
        for (const a of crates) {
          if (a.slot >= 0 || a === drop || a === upper || a === lower) continue;
          crate(g, a, a.x + (a.shake > 0 ? Math.sin(time * 66) * 10 : 0), a.y);
        }
      if (inFlight > 0 && placed.length) {
        const box = placed[placed.length - 1],
          t = inFlight / 0.23;
        const xx = slotX(box.slot) * (1 - t) + box.x * t,
          yy = box.y * t + 599 * (1 - t) - 40 * Math.sin(t * Math.PI);
        line(g, xx, 571, xx, yy, gold, 4);
        slab(g, xx - 55, yy - 19, 110, 38, "#c6783e", 6);
        label(g, box.word.es, xx, yy, 21, "#fff", 102);
      }
      if (upper && lower) crane(g, upper, lower);
      if (drop) {
        line(g, dragX, 573, dragX, dragY - 40, gold, 5);
        slab(g, dragX - 49, dragY - 49, 98, 18, "#2a91ab", 6);
        crate(g, drop, dragX, dragY);
      }
      if (stage === 2) {
        label(g, rankText || ph.es, 360, 714, 38, teal, 641);
        if (rankText) {
          const stars =
            cleanRuns === agents ? 3 : cleanRuns >= agents - 2 ? 2 : 1;
          for (let i = 0; i < stars; i++) {
            const x = 360 + (i - (stars - 1) / 2) * 70;
            const y = 650 + 5 * Math.sin(success * 7 + i);
            ring(g, x, y, 23, gold);
            label(g, "★", x, y, 30, gold);
          }
          label(
            g,
            stars === 3
              ? "Nuevas órdenes · rutas secretas"
              : "Mensajes perfectos  " + cleanRuns + " / " + agents,
            360,
            837,
            25,
            gold,
          );
        }
        label(
          g,
          rankText
            ? "Escape   " + escaped + "/5   •   +" + c.extraCoins
            : daily && agents === 1
              ? "Racha " + journal.streak + "   •   " + dailyScore + " pts"
              : "✓   " + ph.en,
          360,
          783,
          25,
          gold,
        );
      }
    }
    slab(g, 24, 889, 488, 85, "#172d47", 11);
    for (let i = 0; i < 39; i++) {
      const x = 41 + 12 * i,
        v = 3 + Math.abs(Math.sin(i * 77 + time * 4)) * 12;
      line(
        g,
        x,
        919 - v,
        x,
        919 + v,
        Math.abs(x - radio) < 35 ? teal : "#657e9c",
        6,
      );
    }
    line(g, dial, 899, dial, 942, gold, 6);
    label(g, tuned ? "✓   +1" : "Radio   →   ▥", 257, 958, 20, teal);
    if (stage === 0) {
      slab(g, 520, 889, 85, 85, receiver ? "#ae3751" : Recognition ? "#27557b" : "#26354a", 11);
      label(g, receiver ? "■" : Recognition ? "MIC" : "MIC ×", 562, 930, 20);
      if (listening) ring(g, 562, 930, 27 + Math.sin(time * 7) * 3, gold, 2);
    }
    slab(g, 610, 889, 95, 85, "#265571", 11);
    label(g, "↻", 657, 918, 33, gold);
    label(g, "−" + replayCost + " s", 657, 950, 22, "#fff");
    if (stage === 2 && newVerb >= 0) {
      const size = Math.min(1, success * 5),
        cy = 411 - 50 * size;
      slab(g, 150, cy - 41, 420, 82, "#0b2438", 15);
      line(g, 169, cy + 36, 551, cy + 36, gold, 4);
      label(g, "★   " + cardNames[newVerb], 360, cy - 13, 28, gold);
      label(g, script(verbCards[newVerb].mission), 360, cy + 17, 22, teal, 390);
    }
    if (!agents && !placed.length && stage === 0) {
      const command = journal.best === 3 && level < 4;
      if (command) {
        slab(g, 401, 377, 289, 49, advancedReplay ? "#11695e" : "#5b4524", 10);
        label(
          g,
          advancedReplay ? "✓ Ruta secreta" : "★ Comandante",
          546,
          401,
          22,
          gold,
          265,
        );
      }
      slab(
        g,
        command ? 30 : 124,
        377,
        command ? 356 : 473,
        48,
        "#101c32ea",
        10,
      );
      label(
        g,
        daily
          ? "Racha " + journal.streak + "  •  " + journal.top.join("   ")
          : "Diaria  ◆   " +
              journal.streak +
              "   •   " +
              (journal.top[0] || "—"),
        command ? 208 : 360,
        401,
        22,
        gold,
        command ? 335 : 440,
      );
    }
  }
  return {
    panelOpen: () => ledger,
    update: advance,
    draw: show,
    hint,
    dir(d) {
      if (onRoad()) drive(d === "left" ? -1 : d === "right" ? 1 : 0);
      else if (stage === 1 && !port.arrival() && !c.over) {
        if (marker < 0)
          marker = port.agentX() < 240 ? 0 : port.agentX() > 480 ? 2 : 1;
        marker = clamp(
          marker + (d === "left" ? -1 : d === "right" ? 1 : 0),
          0,
          2,
        );
        dest = targetX[marker];
        port.steer({ x: dest, y: d === "up" ? 651 : 828 });
      }
    },
    down(p) {
      if (c.over) return;
      if (p.y < 884 || p.x < 515 || p.x >= 607) stopMic();
      if (ledger) {
        choose(p.x, p.y);
        return;
      }
      if (
        opening() &&
        assignment >= 0 &&
        p.x >= 490 &&
        p.y >= 190 &&
        p.y <= 268
      ) {
        stopMic();
        ledger = true;
        c.sfx("flip");
        return;
      }
      if (onRoad() && !c.over) {
        drive(chase.action() ? 0 : p.x < 240 ? -1 : p.x > 480 ? 1 : 0);
        return;
      }
      if (c.over || stage > 1 || (upper && !(p.y >= 884 && p.x < 515))) return;
      if (p.y >= 884) {
        if (p.x < 515) tune(p.x);
        else if (p.x < 607) listen();
        else replay();
        return;
      }
      if (stage === 1) {
        if (port.arrival()) return;
        if (p.y >= 575 && p.y < 884) {
          port.steer(p);
          dest = clamp(p.x, 55, 665);
          marker = clamp(Math.floor(p.x / 240), 0, 2);
        } else if (p.y >= 318 && p.y < 507) {
          marker = clamp(Math.floor(p.x / 240), 0, 2);
          dest = targetX[marker];
          port.steer({ x: dest, y: 651 });
        }
        return;
      }
      if (
        !agents &&
        !placed.length &&
        journal.best === 3 &&
        level < 4 &&
        p.y >= 377 &&
        p.y < 427 &&
        p.x >= 396 &&
        p.x <= 695
      ) {
        advancedReplay = !advancedReplay;
        if (advancedReplay) chosen = -1;
        c.sfx("flip");
        return;
      }
      if (
        !agents &&
        !placed.length &&
        p.y >= 377 &&
        p.y < 427 &&
        p.x > (journal.best === 3 && level < 4 ? 29 : 122) &&
        p.x < 599 &&
        !daily
      ) {
        daily = true;
        spawn();
        return;
      }
      if (repair >= 0) {
        if (p.y > 565 && p.y < 647) selectRepair(p.x);
        return;
      }
      if (
        !evaded &&
        (op === "clue" || op === "night" || op === "agent") &&
        p.y >= 371 &&
        p.y <= 440 &&
        p.x >= 36 &&
        p.x <= 214
      ) {
        evaded = true;
        alarm += 0.31;
        rivalDelay = Math.max(3.5, rivalDelay);
        c.say(script("dodge"));
        announce("Guard distracted • suspicion up");
        return;
      }
      if (p.y >= 313 && p.y <= 508) {
        if (drivingNow() && Math.abs(p.x - hero) < 97) {
          dodge();
          return;
        }
        pilotTime = 1.3;
        dest = clamp(p.x, 55, 665);
        return;
      }
      if (cool > 0) return;
      for (const a of crates)
        if (
          a.slot < 0 &&
          Math.abs(p.x - a.x) <= 104 &&
          Math.abs(p.y - a.y) <= 40
        ) {
          drop = a;
          dragX = p.x;
          dragY = p.y;
          return;
        }
    },
    move(p) {
      if (onRoad() || !c.ptr.down) return;
      if (stage === 1 && !port.arrival() && p.y >= 575 && p.y < 884) {
        port.steer(p);
        dest = clamp(p.x, 55, 665);
        return;
      }
      if (drop) {
        dragX = clamp(p.x, 90, 630);
        dragY = clamp(p.y, 590, 855);
      } else if (p.y >= 885 && p.x < 515) tune(p.x);
    },
    up(p) {
      const a = drop;
      drop = undefined;
      if (!a || c.over || stage !== 0 || repair >= 0) return;
      if (p.y > 559 && p.y < 639) {
        if (
          Math.abs(p.x - slotX(placed.length)) >
          Math.min(75, 328 / words.length)
        ) {
          fail(a);
          return;
        }
        submit(a);
      } else if (Math.abs(a.x - p.x) < 110 && Math.abs(a.y - p.y) < 56)
        submit(a);
      else {
        // Push the destination crate to the newly vacated position. A vertical
        // stack of consecutive words can be hoisted in a single crane stroke.
        const b = crates.find(
          (q) =>
            q !== a &&
            q.slot < 0 &&
            Math.abs(q.x - p.x) < 106 &&
            Math.abs(q.y - p.y) < 43,
        );
        if (!b) return;
        if (
          a.word.es === words[placed.length] &&
          b.word.es === words[placed.length + 1]
        ) {
          stopMic();
          upper = a;
          lower = b;
          lift = 0;
          c.sfx("flip");
        } else {
          const x = a.x,
            y = a.y;
          a.x = b.x;
          a.y = b.y;
          b.x = x;
          b.y = y;
          c.sfx("flip");
        }
      }
    },
    act: dodge,
    solve() {
      if (ledger) return { x: 360, y: 910 };
      if (stage > 1 || cool > 0 || upper) return;
      if (onRoad()) return chase.solve();
      if (stage === 1) return port.solve();
      if (roadReady && roadTime > 4.65 && dodgeTime <= 0)
        return { x: hero, y: 443 };
      if (repair >= 0)
        return {
          x: slotX(repairPick === repair ? repair + 1 : repair),
          y: 602,
        };
      const a = crates.find(
        (q) => q.slot < 0 && q.word.es === words[placed.length],
      );
      if (a) return { x: a.x, y: a.y, to: { x: slotX(placed.length), y: 599 } };
    },
    destroy() {
      stopMic();
      detach();
    },
    dbg: () => ({
      ledger,
      reserve,
      relayAwards,
      chosen,
      assignment,
      paid,
      newVerb,
      verbs: journal.verbs.slice(),
      op,
      alarmGate: stage === 3 && op === "redGate" ? dest : -1,
      agents,
      stage,
      repair,
      repairPick,
      repairTime,
      slots: placed.map((a) => a.word.es),
      orderTime,
      orderBudget,
      replaySpent,
      replayCost,
      duel,
      rivalPlaced,
      rivalVoice,
      rivalWords,
      snatched,
      marker,
      port: port.position(),
      dispatchFavor,
      message,
      objective,
      hero,
      placed: placed.length,
      micSpeechBusy: narratorBusy(),
      micState: receiver ? listening ? "listening" : "opening" : voiceCrane >= 0 ? "loading" : "idle",
      messageNotice: noticeTime > 0 ? notice : "",
      order: ph.es,
      alarm,
      hunt,
      armor,
      chain,
      stolen,
      escaped,
      chase: onRoad() ? chase.debug() : null,
      dailyScore,
      team,
      stackCount,
      lifting: !!upper,
      roadReady,
      avoided,
      runner,
      intercepted,
      skipTimer,
      evaded,
      rankText,
      rankBest: journal.best,
      advancedReplay,
      cleanRuns,
      streak: journal.streak,
      light,
      bridge,
      failed,
      decoy,
      jammed,
      tuned,
      radio,
      crates: crates.map((a) => [a.x, a.y, a.word.es, a.slot]),
    }),
  };
}
