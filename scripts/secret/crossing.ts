import {cityChecks} from "./cityTest";
import {roadTripChecks} from "./roadTripTest";
import {frontChecks,duelChecks} from "./frontierTest";
import {sloughChecks} from "./sloughTest";
import similar from "../../src/quest/data/lookalikes.json";
import seenPairs from "../../src/quest/data/clash-seen.json";
import { deliveryLine, lines, routeUrl, routeClips, clockCalls } from "../../src/quest/secret/directions";
// The game and its real lifecycle handlers. No WebGL or player save needed.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Game, boxX, boxZ } from "../../src/quest/secret/game";
import { directions, sealLines, Seal, trace } from "../../src/quest/secret/seal";
import { Vault, tile } from "../../src/quest/secret/vault";
import { setup } from "../../src/quest/secret/Crossing";
import { fitGame, pointerSpace } from "../../src/quest/secret/viewport";
import { narration, prompts,harborLines, promptUrl } from "../../src/quest/secret/prompts";
import { chooseScroll, scrolls } from "../../src/quest/secret/scripture";
import { pool, clash } from "../../src/quest/store";
import { newCard } from "../../src/quest/srs";
import { galleryPictures, planAdventure, type Lesson } from "../../src/quest/secret/lesson";
const page = Object.assign(new EventTarget(), { hidden: false });
Object.assign(globalThis, {
  window: Object.assign(new EventTarget(), { setTimeout: () => 1, clearTimeout: () => {} }),
  document: page,
});
import { ALL_WORDS, SPELLED } from "../../src/quest/words";
cityChecks();
sloughChecks();
import {expeditionChecks} from "./expeditionTest";
roadTripChecks();
expeditionChecks();
frontChecks();
duelChecks();
const pictures = ALL_WORDS.filter((w) => w.emoji).slice(0, 3);
const tasks = Array.from({ length: 6 }, (_, i) => ({ word: pictures[i % 3], choices: pictures.slice() }));
const calls: string[][] = [];
const pack = {
  tasks,
  scripture: scrolls.mateo,
  pictures,
  solution: pictures[1],
  audio: {
    say(t: string, _deep: boolean, ...next: string[]) {
      calls.push([t, ...next]);
    },
    fx() {},
    stop() {},
  },
} as unknown as Lesson;
function fight() {
  const g = new Game(pack, { hero: "boy", gear: () => 7 });
  g.phase = "fight";
  g.attack = "rest";
  g.duration = 3.9;
  g.z = -3.8;
  g.bz = -8;
  return g;
}
const check = (ok: boolean, name: string) => {
  console.log(ok ? "ok" : "BAD", name);
  if (!ok) process.exitCode = 1;
};
check(
  Object.values(scrolls).every((s) => /\(RVR1960\)$/.test(s.reference)),
  "every scroll identifies Reina-Valera 1960",
);
check(
  scrolls.mateo.reference === "Mateo 6:11 (RVR1960)" &&
    scrolls.mateo.verse === "El pan nuestro de cada día, dánoslo hoy." &&
    scrolls.mateo.missing === "El ___ nuestro de cada día, dánoslo hoy.",
  "the Matthew scroll and bread question agree with Reina-Valera 1960",
);
check(
  scrolls.salmo.reference === "Salmo 119:105 (RVR1960)" &&
    scrolls.salmo.verse === "Lámpara es a mis pies tu palabra, Y lumbrera a mi camino." &&
    scrolls.salmo.missing === "Lámpara es a mis pies tu palabra, Y lumbrera a mi ___.",
  "the Psalm scroll and path question agree with Reina-Valera 1960",
);
for (const name of ["mateo", "salmo"] as const) {
  const scripture = chooseScroll(name);
  const hash = createHash("sha256")
    .update(readFileSync("public" + scripture.recording))
    .digest("hex");
  check(
    scripture === scrolls[name] && scripture.recording === `/secret/${name}-${hash.slice(0, 8)}.mp3`,
    "the reviewed recording belongs to the selected scroll " + name,
  );
  const player = new Game({ ...pack, scripture }, { hero: "boy", gear: () => 7 });
  player.phase = "scroll";
  player.cue(prompts.found);
  const reading = calls.at(-1)?.at(-1);
  player.phase = "question";
  player.cue(prompts.missing);
  check(
    reading === scripture.verse &&
      calls.at(-1)?.at(-1) === reading &&
      scripture.missing.replace("___", scripture.es) === reading,
    "the discovery, last question and restored verse agree for " + name,
  );
}
// The layout stays 852 × 345 while a 1.6x browser zoom crops its visible area.
const visible = Object.assign(new EventTarget(), {
  width: 532.5,
  height: 215.625,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1.6,
});
Object.assign(window, { visualViewport: visible });
const stage = { style: {} } as HTMLElement;
const detach = fitGame(stage);
import { Pace } from "../../src/quest/secret/quality";
import { drawAt } from "../../src/quest/speed";
import { crossing as L } from "../../src/quest/spoken";

// Render the adventure on a phone that the shared engine already measured.
const pixels = Object.getOwnPropertyDescriptor(globalThis, "devicePixelRatio");
Object.defineProperty(globalThis, "devicePixelRatio", { configurable: true, value: 2 });
const oldDocument = globalThis.document;
const oldCanvas = globalThis.CanvasRenderingContext2D;
Object.assign(globalThis, {
  document: { documentElement: { dataset: {} }, getElementById: () => ({}) },
  CanvasRenderingContext2D: class {},
});
const pace = new Pace();
const full = pace.scale(375 * 667);
drawAt(2);
check(
  full === 2 && pace.scale(375 * 667) <= 1,
  "the adventure follows the same sharpness limit as the other games",
);
drawAt(0);
Object.assign(globalThis, { document: oldDocument, CanvasRenderingContext2D: oldCanvas });
if (pixels) Object.defineProperty(globalThis, "devicePixelRatio", pixels);
else Reflect.deleteProperty(globalThis, "devicePixelRatio");
for (let n = 0; n < 200; n++) pace.tick(1000 / 30);
check(pace.tier === 0, "a steady 30 fps keeps full detail");
for (let n = 0; n < 90; n++) pace.tick(1000 / 12);
check(pace.tier >= 3, "a sustained 12 fps lowers detail");

const quiet = { ...pack.audio, busy: true } as Lesson["audio"];
const sample = {
  ...pack,
  rounds: Array.from({ length: 11 }, (_, i) => tasks[i % tasks.length]),
  audio: quiet,
};
const learner = new Game(sample, { hero: "girl", gear: () => 0 });
learner.phase = "hunt";
learner.z = boxZ[0] + 1.2;
learner.text = L.break;
learner.strike();
check(learner.move === "none" && !learner.go, "a sword tap cannot answer before the crate word");
const quickReader = new Game(sample, { hero: "girl", gear: () => 0 });
quickReader.phase = "scroll";
quickReader.cue(prompts.found);
quickReader.start();
check(quickReader.phase === "scroll", "a fast tap cannot skip the first reading of the scroll");
const rushed = new Game(sample, { hero: "girl", gear: () => 0 });
rushed.vault = new Vault(1);
rushed.ask("riddle");
rushed.tick(0.6);
rushed.choose(0);
check(rushed.picked === -1, "tapping during the key instruction cannot grade a word that has not played");
const testDoor = new Game(sample, { hero: "boy", gear: () => 8 });
testDoor.phase = "door";
testDoor.presenting = true;
testDoor.choose(testDoor.options.indexOf(testDoor.clue.word));
check(!testDoor.unlocked, "a visible teaching picture can never be submitted at the word door");
const cold = fight();
cold.phase = "vault";
cold.vault = new Vault(1);
cold.cue(cold.vault.goal);
const direction = cold.text;
cold.tick(0.04);
check(cold.text === direction, "the entrance supply does not cut off the first spoken route");
const wake = fight();
wake.attack = "fire";
wake.warn = 1.5;
wake.beat = 1.49;
wake.pause(true);
wake.pause(false);
check(wake.warn - wake.beat >= 0.7, "a manual pause leaves time to hear and react to a pending attack");

const blockedGesture = (type: string, fingers = 2) =>
  !page.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { touches: { length: fingers } }));
check(
  ["gesturestart", "gesturechange", "gestureend", "dblclick", "touchmove"].every((type) =>
    blockedGesture(type),
  ) && !blockedGesture("touchmove", 1),
  "the game catches browser zoom while keeping single-finger movement",
);
check(
  stage.style.width === "852px" &&
    stage.style.height === "345px" &&
    stage.style.transform.endsWith("scale(0.625)"),
  "a game opened in a zoomed browser fits the visible screen",
);
visible.offsetLeft = 104;
visible.offsetTop = 36;
visible.dispatchEvent(new Event("scroll"));
check(
  stage.style.transform === "translate(104px, 36px) scale(0.625)",
  "the controls follow a panned viewport",
);
const space = pointerSpace({
  clientWidth: 852,
  clientHeight: 345,
  getBoundingClientRect: () => ({ left: 104, top: 36, width: 532.5, height: 215.625 }),
} as HTMLCanvasElement);
check(
  space.x(370.25) === 426 &&
    space.y(143.8125) === 172.5 &&
    Math.abs(space.x(142) - space.x(122) - 32) < 1e-8 &&
    space.short === 345,
  "aiming, field taps and joystick travel keep their coordinates at zoom",
);
Object.assign(visible, { width: 375, height: 548, offsetTop: 0, offsetLeft: 0, scale: 1 });
visible.dispatchEvent(new Event("resize"));
check(
  stage.style.transform === "" && stage.style.width === "375px" && stage.style.height === "548px",
  "a rotation restores the full unzoomed screen",
);
detach();
visible.width = 800;
visible.dispatchEvent(new Event("resize"));
check(
  !blockedGesture("gesturestart") && !blockedGesture("touchmove") && stage.style.width === "375px",
  "leaving the adventure releases browser gestures and screen listeners",
);
const g = fight();
const input = setup(
  g,
  () => {},
  () => {},
);
window.dispatchEvent(new Event("blur"));
check(!g.paused, "a visible browser can lose focus without opening the pause menu");
page.hidden = true;
page.dispatchEvent(new Event("visibilitychange"));
const before = g.time;
g.tick(0.05);
check(g.time === before, "no blow lands on a hidden page");
page.hidden = false;
page.dispatchEvent(new Event("visibilitychange"));
g.tick(0.05);
check(!g.paused && g.time > before, "a transient interruption resumes on its own");
g.pause(true);
page.hidden = true;
page.dispatchEvent(new Event("visibilitychange"));
page.hidden = false;
page.dispatchEvent(new Event("visibilitychange"));
check(g.paused, "a manual pause belongs to the player");
input.close();
const call = fight();
const context = Object.assign(new EventTarget(), {
  state: "running",
  currentTime: 1,
  attempts: 0,
  resume() {
    this.attempts++;
    return Promise.resolve();
  },
});
const lifecycle = setup(
  call,
  () => {},
  () => {},
  () => {},
  context as unknown as AudioContext,
);
context.state = "interrupted";
context.dispatchEvent(new Event("statechange"));
const time = call.time;
call.tick(0.05);
window.dispatchEvent(new Event("pointerdown"));
check(
  context.attempts > 0 && call.time === time && !call.paused,
  "a call without a hidden page stops damage and a touch wakes audio",
);
context.state = "running";
const spoken = calls.length;
context.dispatchEvent(new Event("statechange"));
call.tick(0.05);
check(
  !call.suspended && call.time > time && calls.length === spoken + 1,
  "returning sound replays the current cue once",
);
lifecycle.close();
const held = fight();
held.attacking = true;
for (let i = 0; i < 63; i++) held.tick(1 / 60);
held.attacking = false;
check(held.combo >= 2, "a held attack chains swings without waiting for another touch");
const a = fight();
a.strike();
check(a.move === "slash" && !a.go, "sword responds before moving into reach");
for (let i = 0; i < 13; i++) a.tick(1 / 60);
check(a.dragon < 100, "one opening strike reaches the opponent in a fifth of a second");
a.strike();
for (let i = 0; i < 22; i++) a.tick(1 / 60);
check(a.combo === 2, "a second tap chains into a follow-up");
const b = fight();
b.attack = "fire";
b.warn = 1.5;
b.aimZ = b.z;
b.strike();
for (let i = 0; i < 35; i++) b.tick(1 / 60);
check(b.dragon === 100, "a blind attack into a wind-up does not win");
check(
  boxZ[0] - boxZ.at(-1)! >= 120,
  "the journey between the first and last crates spans at least 120 metres",
);

// A hint must work after an arbitrary mistake, not just on the ideal path.
for (const glass of [false, true])
  for (const flip of [false, true])
    for (const variant of [false, true]) {
      const s = new Seal(glass, flip, variant);
      const starts = Array.from({ length: glass ? 32 : 25 }, (_, i) => i).filter((i) => !s.rocks.includes(i));
      const lengths = starts.map((position) => {
        let state = position;
        for (let n = 0; n <= 10; n++) {
          if (s.matches(state)) return n;
          s.state = state;
          const hint = s.advice();
          if (hint < 0) return -1;
          state = s.next(state, hint);
        }
        return -1;
      });
      check(
        lengths.every((count) => count >= 0) && lengths[starts.indexOf(s.start)] === (glass ? 3 : 5),
        "one-step hints recover every " + s.kind + " position in " + flip + "/" + variant,
      );
    }
const canal = new Seal(false, false, false);
check(
  !canal.move(2) && canal.state === 20 && canal.move(1) && Number(canal.state) === 24 && !canal.move(0),
  "the crate stops on the rim and ignores a second push in motion",
);
check(
  canal.next(13, 3) === 12 && canal.next(7, 2) === 22 && !canal.matches(22),
  "the plate only takes weight on a stop, even when a slide crosses it",
);
check(
  [8, 0, 20].every((mask, i) => trace(mask).window === i) && trace(2).window === -1,
  "distinct mirror routes reach each picture and a stray ray stays locked",
);
for (const level of [2, 3]) {
  const g = fight();
  g.phase = "vault";
  const v = (g.vault = new Vault(level));
  g.inspectSeal();
  check(!g.seal && !v.unlocked, "the seal cannot replace a key in hall " + level);
  v.count = v.need;
  v.delivered = v.earned = true;
  g.inspectSeal();
  const s = v.seal!;
  const initial = s.state,
    hp = g.hp,
    tries = g.tries;
  g.tick(0.5);
  g.operate("hint");
  const move = s.hinted;
  g.strike();
  g.start();
  g.choose(0);
  check(
    s.state === initial && move >= 0 && !v.unlocked && !v.exitTime && hp === g.hp && tries === g.tries,
    "asking for help or tapping a weapon cannot bypass a puzzle or spend a life in hall " + level,
  );
  g.operate(move);
  const position = s.state,
    remaining = s.motion;
  g.interrupt("hidden", true);
  g.tick(2);
  g.operate("reset");
  check(
    position !== initial && s.state === position && s.motion === remaining,
    "a call preserves an unfinished move in hall " + level,
  );
  g.interrupt("hidden", false);
  g.tick(0.7);
  g.operate("reset");
  check(s.state === initial && s.hinted === -1 && v.hasKey, "reset keeps the earned key in hall " + level);
}

// Exercise actual navigation, collisions, attacks and locks, including the
// reflected floor plans. No teleporting, damage overrides or shortcut exits.
function cross(level: number, mirror: boolean, gear: number) {
  const g = new Game(pack, { hero: gear ? "boy" : "girl", gear: () => gear });
  const v = new Vault(level, mirror, mirror);
  g.phase = "vault";
  g.round = level;
  g.vault = v;
  const goals = [v.want, "TTT", "123"][level - 1] + "D";
  const screens = new Set<string>(),
    missed = new Set<string>();
  let stayed = true;

  const open = v.floor(v.x - Math.sin(v.yaw) * tile, v.z - Math.cos(v.yaw) * tile);
  let fights = 0;
  let fighting = false;
  for (let frame = 0; frame < 60 * 180 && g.vault; frame++) {
    if (g.seal) {
      if (!g.seal.busy && g.age > 0.4) {
        g.operate("hint");
        g.operate(g.seal.hinted);
      }
    } else if (g.puzzle) {
      screens.add(g.phase);
      if (g.delay <= 0 && g.lock <= 0) {
        const good = g.options.findIndex((w) => w.id === g.clue.word.id);
        const wrong = !missed.has(g.phase);
        g.choose(wrong ? (good + 1) % 3 : good);
        if (wrong) missed.add(g.phase);
      }
      if (g.wrong && (v.unlocked || (String(g.phase) === "fetch" && v.carrying))) stayed = false;
    } else if (v.foe) {
      if (!fighting) fights++;
      fighting = true;
      const warning = v.enemyTime > 1.17 && !v.hit;
      g.guard = warning && v.foe.kind !== "M";
      if (warning && !g.guard && g.move !== "jump") g.evade("up");
      if (!warning && frame % 8 === 0) g.strike();
    } else {
      fighting = false;
      g.guard = false;
      const dest = v.marks.find(
        (m) => !m.done && m.kind === (!v.carrying && !v.delivered ? "U" : goals[v.count]),
      );
      if (!dest) break;
      if (v.close === dest && v.cooldown <= 0) g.strike();
      if (!v.target.length && dest !== v.close && !v.exitTime) v.travel(dest);
    }
    g.tick(1 / 60);
    if (!v.floor(v.x, v.z)) break;
  }
  return {
    open,
    solved: stayed && screens.size === 2 && missed.size === 2 && v.delivered && v.earned,
    clear: g.visited === level && !g.vault && v.unlocked && fights > 0,
  };
}
for (const level of [1, 2, 3]) {
  const runs = [false, true].flatMap((mirror) => [0, 7].map((gear) => cross(level, mirror, gear)));
  check(
    runs.every((r) => r.solved),
    "a wrong pickup or answer grants nothing and a delivery and answer earn key " + level,
  );
  check(
    runs.every((r) => r.open),
    "the entrance faces an open hall in dungeon " + level,
  );
  check(
    runs.every((r) => r.clear),
    "both heroes can fight, solve and leave dungeon " + level,
  );
}

function ambush(kind: string) {
  const g = fight();
  g.phase = "vault";
  const v = (g.vault = new Vault(2));
  const m = v.marks.find((m) => m.kind === kind)!;
  m.x = v.x - 2.54;
  m.z = v.z;
  v.foe = m;
  v.max = v.life = 3;
  v.enemyTime = 2.04;
  return { g, v, m };
}
for (const kind of ["M", "G", "F", "B"]) {
  const { g, v, m } = ambush(kind);
  const hp = g.hp;
  v.life = 1;
  g.guard = true;
  for (let i = 0; i < 24; i++) g.tick(1 / 60);
  check(g.hp === hp && g.parry > 0 && v.blocked > 0, "held shield stops " + kind);
  g.strike();
  for (let i = 0; i < 20; i++) g.tick(1 / 60);
  check(m.done && !v.foe && g.hp === hp, "sword answers the block with the shield still held " + kind);
}
const slime = ambush("M");
slime.v.life = 1;
slime.v.enemyTime = 0;
slime.g.strike();
for (let i = 0; i < 20; i++) slime.g.tick(1 / 60);
check(slime.m.done, "the slime never has an invulnerable last heart");
const bare = ambush("M");
const hpBefore = bare.g.hp;
for (let i = 0; i < 20; i++) bare.g.tick(1 / 60);
check(bare.g.hp === hpBefore - 1, "an undefended splash still costs one heart");
const bomb = fight();
bomb.attack = "bomb";
bomb.warn = 1.95;
bomb.beat = 1.72;
bomb.aimZ = bomb.z;
const charges = bomb.blocks;
const hearts = bomb.hp;
bomb.guard = true;
for (let i = 0; i < 18; i++) bomb.tick(1 / 60);
check(
  bomb.hp === hearts && bomb.blocks === charges - 1 && bomb.counter > 0,
  "a charged shield stops falling fire and opens a counter",
);
bomb.strike();
for (let i = 0; i < 14; i++) bomb.tick(1 / 60);
check(bomb.dragon < 100, "a guarded counter hits the dragon");

for (const level of [1, 2, 3]) {
  for (const flipped of [false, true]) {
    const g = fight();
    const v = (g.vault = new Vault(level, false, flipped));
    g.phase = "vault";
    const loot = v.marks.filter((m) => "HV".includes(m.kind));
    const item = v.close;
    check(
      loot.some((m) => m.kind === "H") &&
        loot.some((m) => m.kind === "V") &&
        loot.every((m) => v.path(m).length) &&
        !!item &&
        loot.includes(item),
      "visible heart container and reachable pots and boxes in " + level + "/" + flipped,
    );
    const hp = --g.hp;
    g.strike();
    for (let i = 0; i < 35; i++) g.tick(1 / 60);
    g.strike();
    for (let i = 0; i < 30; i++) g.tick(1 / 60);
    check(
      !!item?.done && g.hp === hp + 1 && g.bonus === 0 && !v.count && !v.unlocked,
      "one sword break heals once, without solving a puzzle " + level + "/" + flipped,
    );
  }
}

// Known and merely attempted vocabulary are deliberately interleaved.
// A returning child and a new preview must never be given the same fake history.
const knownCards = [
  "pan",
  "olla",
  "leche",
  "uva",
  "árbol",
  "rojo",
  "casa",
  "estrella",
  "caballo",
  "corona",
  "campo",
  "azul",
  "verde",
  "piedra",
  "ventana",
  "puerta",
  "sal",
  "oveja",
  "cesta",
  "castillo",
  "mesa",
  "ciudad",
  "agua",
  "fuego",
].map((es) => SPELLED.get(es)!);
const eligible = new Set(knownCards.map((w) => w.id));
const onlyBread = (id: string) => ({
  ...newCard(),
  right: eligible.has(id) ? 5 : 1,
  box: eligible.has(id) ? 3 : 0,
});
const deck = planAdventure([...knownCards, ...pool(), SPELLED.get("camino")!], onlyBread, null);
const door = deck.rounds.slice(boxZ.length);
check(
  deck.solution.es === "pan" &&
    deck.scripture.missing === scrolls.mateo.missing &&
    deck.pictures.every((w) => eligible.has(w.id)),
  "only the learned verse word and familiar pictures reach the dragon",
);
check(
  door.length === 7 &&
    new Set(door.map((r) => r.word.id)).size === 7 &&
    door.every((r) => r.choices.every((w) => eligible.has(w.id))),
  "seven distinct door words and pictures use learned cards",
);
const returning = planAdventure(
  pool(),
  () => ({ ...newCard(), right: 8, box: 4, refresh: "waiting" as const }),
  null,
);
const retaught = new Set([...returning.rounds.slice(0, 4), ...returning.tasks].map((t) => t.word.id));
check(
  returning.rounds.slice(4).every((r) => retaught.has(r.word.id)),
  "words pending a refresher must first be heard in the dungeon before the door",
);
const starter = planAdventure(pool(), () => newCard(), null);
const first = [...starter.rounds.slice(0, boxZ.length), ...starter.tasks];
const solved = new Set(first.map((r) => r.word.id));
check(
  first[0].word === starter.solution &&
    solved.size === 10 &&
    starter.rounds.slice(boxZ.length).every((r) => solved.has(r.word.id)),
  "a blank preview can only be tested on words already required to pass the halls",
);
check(
  starter.pictures.every((w) => solved.has(w.id)) &&
    starter.rounds.slice(boxZ.length).every((r) => r.choices.every((w) => solved.has(w.id))),
  "a new player knows every picture used for the final tests",
);
check(
  [deck, starter].every((d) =>
    [...d.rounds, ...d.tasks].every(
      (r) =>
        r.choices.length === 3 &&
        r.choices.includes(r.word) &&
        r.choices.every((a, i) => r.choices.slice(i + 1).every((b) => !clash(a, b))),
    ),
  ),
  "every engine board has three distinct unambiguous pictures",
);

const ambiguous = tasks.map((t, i) => ({
  ...t,
  word: SPELLED.get(["manzana", "espada", "leche", "corona", "fruta", "agua"][i])!,
}));
const display = galleryPictures(ambiguous);
check(
  display[0] === ambiguous[4].word &&
    display.length === 3 &&
    !display.includes(ambiguous[0].word) &&
    display.every((w) => ambiguous.some((t) => t.word === w)),
  "a fruit target replaces a confusing apple with a different earned tile",
);
const recordings = JSON.parse(readFileSync("public/voice-clips/manifest.json", "utf8")).clips.narrator;
check(
  [...directions, ...Object.values(sealLines)].every(
    (t) => recordings[t] && readFileSync("public/voice-clips/" + recordings[t]).length > 0,
  ),
  "each instruction, direction and hint has a playable narrator file",
);
const otherLearned = new Set([...eligible].filter((id) => id !== deck.solution.id));
const unmatched = planAdventure(
  knownCards,
  (id) => ({ ...newCard(), right: 5, box: otherLearned.has(id) ? 3 : 0 }),
  null,
);
check(
  !deck.challenge &&
    !!unmatched.challenge &&
    unmatched.challenge.choices.every((w) => otherLearned.has(w.id)),
  "if neither scroll contains a learned word the dragon also asks a learned picture before the verse",
);
check(
  !!starter.challenge &&
    starter.challenge.word !== starter.solution &&
    starter.challenge.choices.every((w) => solved.has(w.id)),
  "even a blank preview has to recall an earlier answer at the dragon",
);
const finalTest = new Game({ ...pack, ...unmatched }, { hero: "girl", gear: () => 2 });
finalTest.phase = "stagger";
finalTest.age = 1.3;
finalTest.tick(1 / 60);
check(
  String(finalTest.phase) === "challenge" && finalTest.clue.word === unmatched.challenge?.word,
  "the dragon presents the engine's challenge first",
);
if (String(finalTest.phase) === "challenge") {
  const answer = () => finalTest.options.indexOf(finalTest.clue.word);
  const waitForTurn = () => {
    for (let i = 0; i < 150; i++) finalTest.tick(1 / 60);
  };
  waitForTurn();
  finalTest.choose((answer() + 1) % 3);
  waitForTurn();
  check(
    String(finalTest.phase) === "challenge",
    "a wrong vocabulary answer cannot unlock the dragon's last blow",
  );
  finalTest.choose(answer());
  waitForTurn();
  check(
    String(finalTest.phase) === "question" && finalTest.options === unmatched.pictures,
    "a learned answer opens the exact verse from the scroll",
  );
}

const gallery = new Vault(2);
gallery.carrying = true;
check(gallery.goal === "Lleva la ficha a una lámpara.", "the delivery names a lamp in Mexican Spanish");
gallery.carrying = false;
gallery.delivered = true;
gallery.count = 1;
const two = gallery.goal;
gallery.count++;
check(
  two === "Prende las otras dos lámparas." && gallery.goal === "Prende la última lámpara.",
  "the flooded hall says how many lamps still need lighting",
);
const lampCues = [prompts.lamp, prompts.twoLamps, prompts.lastLamp].map((t) => narration.get(t));
const guideHash = createHash("sha256")
  .update(readFileSync("public" + promptUrl))
  .digest("hex");
check(
  promptUrl === `/secret/prompts-${guideHash.slice(0, 8)}.mp3` &&
    lampCues.every((cue) => cue && cue[1] > 1) &&
    new Set(lampCues.map((cue) => cue?.[0])).size === 3,
  "each lamp instruction has its own recorded cue",
);
const thief = fight();
thief.phase = "vault";
const locked = (thief.vault = new Vault(1));
const key = locked.marks.find((m) => m.kind === locked.want)!;
locked.x = key.x;
locked.z = key.z;
locked.act(thief);
check(!locked.unlocked && !key.done, "the key cannot be taken before bringing the named object");
const scroll = fight();
scroll.phase = "question";
scroll.text = "Completa el versículo";
scroll.repeat();
check(
  calls.at(-1)?.includes(pack.scripture.verse) === true,
  "the final question lets a child hear the verse on the found scroll",
);
const explorer = fight();
explorer.phase = "vault";
const room = (explorer.vault = new Vault(1));
const goblin = (room.foe = room.marks.find((m) => m.kind === "G")!);
goblin.x = room.x;
goblin.z = room.z - 2.5;
explorer.dx = 1;
for (let i = 0; i < 15; i++) explorer.tick(1 / 60);
check(room.x > room.start.x + 0.4 && room.foe === goblin, "a player can circle a nearby dungeon foe");
const fighter = fight();
fighter.strike();
fighter.guard = true;
check(
  fighter.guard && fighter.move === "none" && !fighter.queued,
  "raising the shield interrupts a swing immediately",
);

// Use the same starting position, attack sequence rules and input cadence
// for a player who ignores the warnings and one who reacts to them.
function afterScroll(gear: number,lesson=pack) {
  const player = new Game(lesson, { hero: "girl", gear: () => gear });
  player.z = 0.3;
  player.phase = "scroll";
  player.start();
  return player;
}
function playDuel(gear: number, listen: boolean,lesson=pack) {
  const player = afterScroll(gear,lesson);
  let handled = false,
    lastBeat = 0;
  for (let i = 0; i < 60 * 95 && player.dragon > 0; i++) {
    if (player.phase === "fight") {
      if (player.beat < lastBeat) handled = false;
      lastBeat = player.beat;
      const respond = listen && player.attack !== "rest" && player.counter <= 0;
      player.guard = respond && (player.attack === "fire" || player.attack === "gale" || player.attack==="howl" || player.attack==="sand") && player.beat > 0.75;
      if (respond && !handled && player.beat > 0.84) {
        handled = true;
        if (player.attack === "tail") player.evade("up");
        if (player.attack === "bite" || player.attack==="arrows") player.evade("down");
        if (player.attack === "bomb" || player.attack==="charge") player.evade(player.x > 0 ? "left" : "right");
      }
      if (!respond && i % 9 === 0) player.strike();
    }
    player.tick(1 / 60);
  }
  return player;
}
check(playDuel(8, false).dragon === 100, "even the strongest sword cannot mash through the wyvern");
const steel = playDuel(7, true);
check(steel.dragon === 0 && steel.cycle >= 2, "the armored hero must answer at least two attack sequences");
check(playDuel(0, true).dragon === 0, "the unarmored hero can win by responding to each call");

// Simulate closing the page rather than a temporary loss of focus.
import { bookmark, reopen } from "../../src/quest/secret/bookmark";
{
  const recover = (g: Game, raw = bookmark(g)) => {
    const saved = reopen(raw);
    if (!saved) return;
    const fresh = new Game({ ...saved.lesson, audio: g.audio }, g.outfit);
    saved.resume(fresh);
    return fresh;
  };
  const trip = new Game({ ...pack, ...starter }, { hero: "girl", gear: () => 7 });
  trip.phase = "vault";
  trip.round = 2;
  trip.hp = 2;
  const room = (trip.vault = new Vault(2, true, true));
  room.carrying = true;
  room.marks.find((m) => m.kind === "U")!.done = true;
  room.found.add(3);
  const back = recover(trip);
  check(
    back?.vault?.carrying === true &&
      back.hp === 2 &&
      back.vault.found.has(3) &&
      back.vault.map.join() === room.map.join() &&
      back.vault.marks.find((m) => m.kind === "U")!.done === true,
    "reopen the same reflected hall with tile, health and discoveries",
  );
  trip.phase = "seal";
  room.earned = room.delivered = true;
  room.count = 3;
  room.carrying = false;
  room.seal!.move(room.seal!.advice());
  check(recover(trip)?.seal?.state === room.seal!.state, "close during a slide and keep the push");
  trip.vault = undefined;
  trip.phase = "door";
  trip.foundScroll = true;
  trip.tries = 1;
  const exact = trip.options.indexOf(trip.clue.word);
  trip.choose(exact);
  const lock = recover(trip);
  lock?.tick(1);
  check(
    lock?.unlocked === 1 &&
      lock.order.length === 6 &&
      lock.clue.word.id === trip.pack.rounds[boxZ.length + 1].word.id,
    "a correct answer survives closing during the chime, with the same next lock",
  );
  trip.tick(1);
  trip.tick(1);
  const retryId = trip.clue.word.id;
  trip.choose((trip.options.indexOf(trip.clue.word) + 1) % 3);
  const missed = recover(trip);
  missed?.tick(2);
  check(
    missed?.tries === 0 &&
      missed.unlocked === 1 &&
      missed.order.at(-1) === 1 &&
      missed.pack.rounds[boxZ.length + 1].word.id === retryId,
    "closing on a forgiven miss consumes the try and still asks that word again",
  );
  trip.tick(2);
  trip.tick(1);
  let finalSave: string | null = "stale";
  trip.checkpoint = () => {
    finalSave = bookmark(trip);
  };
  trip.choose((trip.options.indexOf(trip.clue.word) + 1) % 3);
  check(
    finalSave === null && !recover(trip),
    "the last miss clears the bookmark synchronously before the laugh",
  );
  check(!reopen('{"state":{}}') && !reopen("["), "broken bookmarks are discarded safely");
}

const mapped = (v: Vault) =>
  v.destinations
    ?.map((m) => m.kind)
    .sort()
    .join("");
const map1 = new Vault(1, true);
check(mapped(map1) === "U", "a large map target leads to the chest before delivery");
map1.carrying = true;
check(mapped(map1) === "KR", "map offers both keys without giving away the requested color");
const map2 = new Vault(2);
map2.carrying = true;
check(mapped(map2) === "TTT", "a separate tappable lamp for each branch");
const map3 = new Vault(3);
map3.carrying = true;
check(mapped(map3) === "123", "all numbered targets remain choices on the gallery map");

{
  const a = new Game({ ...pack, ...starter }, { hero: "boy", gear: () => 7 });
  a.phase = "hunt";
  a.cue(a.clue.word.es);
  const bad = a.clue.choices[0] === a.clue.word ? 2 : 0;
  a.x = bad === 0 ? -1.69 : 1.69;
  a.z = boxZ[0] + 1.22;
  a.strike();
  for (let i = 0; i < 155; i++) a.tick(1 / 60);
  check(
    a.wrong && Math.abs(a.x) < 0.12 && a.z > boxZ[0] + 3.92,
    "a wrong crate backs out to show all three choices without steering",
  );
  a.phase = "trail";
  a.round = 1;
  a.x = -1.68;
  a.z = 171;
  a.advance();
  for (let i = 0; i < 375; i++) a.tick(1 / 60);
  check(
    a.obstacle === "strike" && Math.abs(a.x) < 0.1 && a.z >= a.trial.z + 2.4,
    "auto-walk centers the barricade with room to see the full swing",
  );
  const room = new Vault(1);
  a.phase = "vault";
  a.vault = room;
  a.cue(room.goal);
  for (let i = 0; i < 240; i++) a.tick(1 / 60);
  check(
    a.text === prompts.chest,
    "the optional heart cannot take over the map directions while a child thinks",
  );
  room.travel(room.marks.find((m) => m.kind === "U")!);
  a.tick(0.05);
  check(a.text !== prompts.chest && a.text !== L.break, "stop asking for a tap after accepting a route");
}

{
  const second = new Game(sample, { hero: "girl", gear: () => 0 });
  second.phase = "door";
  second.choose(second.options.indexOf(second.clue.word));
  second.tick(0.71);
  second.tick(0.35);
  second.choose(second.options.indexOf(second.clue.word));
  check(
    second.unlocked === 1 && second.listening,
    "all seven locks wait for the voice even when a frame runs past the chime",
  );
}

// A bend can put a distant cliff inside an earlier stretch of road.
import * as Three from "three";
import { trail } from "../../src/quest/secret/trail";
import { at } from "../../src/quest/secret/path";
{
  const road = new Three.Scene();
  const g = new Game({ ...pack, ...starter }, { hero: "boy", gear: () => 7 });
  g.phase = "trail";
  g.round = 1;
  g.z = 148.55;
  const draw = trail(road, {} as Parameters<typeof trail>[1], new Three.Texture(), g);
  draw(0, 1);
  road.updateMatrixWorld();
  const walls: Three.Mesh[] = [];
  road.traverseVisible((obj) => {
    if (obj instanceof Three.Mesh && obj.geometry.attributes.position.count > 2000) walls.push(obj);
  });
  const see = [-1.6, 0, 1.6].every((x) => {
    const start = at(x, g.z, 1.62),
      end = at(0, g.trial.z, 1.1);
    const v = new Three.Vector3(end.x - start.x, end.y - start.y, end.z - start.z);
    return !new Three.Raycaster(
      new Three.Vector3(start.x, start.y, start.z),
      v.clone().normalize(),
      0,
      v.length() - 0.15,
    ).intersectObjects(walls, false).length;
  });
  check(walls.length > 0 && see, "no scenery between the approach lanes and the first barrier");
}
import { arms } from "../../src/quest/secret/arms";
import { token } from "../../src/quest/secret/crypt";
{
  const soft = new Three.Texture();
  const post = (kind: string) => token({ kind, done: true, x: 0, z: 0, index: 0 }, soft);
  const lamp = post("T").getObjectByName("flameCore")!;
  const hazard = post("F").getObjectByName("flameCore");
  // A cyan additive sprite over the white of a waterfall has no contrast.
  check(
    lamp instanceof Three.Mesh && !lamp.material.transparent && lamp.material.depthWrite &&
      lamp.material.blending !== Three.AdditiveBlending,
    "a lit lamp has a solid silhouette even on the brightest waterfall",
  );
  const box = new Three.Box3().setFromObject(lamp);
  check(box.min.y >= 1.69 && box.min.y <= 1.75 && box.max.y > 2.35 && box.max.x - box.min.x > 0.42,
    "the visible flame rises from the bowl and stays large enough on a phone");
  check(hazard instanceof Three.Sprite, "the fire tower keeps its own warning effect");

  for (const gear of [0, 7]) {
    const g = new Game(sample, { hero: "girl", gear: () => gear });
    g.phase = "vault";
    g.vault = new Vault(1);
    const fist = new Three.Mesh(), sleeve = new Three.Mesh(), scene = new Three.Group();
    fist.name = "Fist";
    sleeve.name = "Sleeve";
    scene.add(fist, sleeve);
    // Only the grasp and projected tip are measured. The staff paints
    // its wood texture on a canvas on the phone.
    const ink = { fillRect() {}, beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {}, ellipse() {} };
    Object.assign(page, { createElement: () => ({ getContext: () => ink }) });
    const rig = arms({ hand: { scene } } as unknown as Parameters<typeof arms>[0], g, soft);
    Reflect.deleteProperty(page, "createElement");
    let clear = true;
    const renderer = {
      clearDepth() {},
      render(_s: Three.Scene, c: Three.PerspectiveCamera) {
        const point = new Three.Vector3(0, gear ? 1.09 : 0.83, 0).applyMatrix4(fist.parent!.matrixWorld).project(c);
        clear &&= point.x > 0.4 && point.x < 0.94 && Math.abs(point.y) < 0.62;
      },
    };
    for (const ratio of [375 / 667, 390 / 844, 375 / 548]) {
      for (const t of [0, 1, 2, 3]) {
        g.time = t;
        rig.draw(renderer as unknown as Three.WebGLRenderer, ratio, 1 / 60);
      }
    }
    check(clear, "portrait idle weapon clears the center of the heart crate, gear " + gear);
    rig.dispose();
  }
}
const screen = readFileSync("src/quest/secret/Crossing.tsx", "utf8");
const walkIcon = screen.slice(screen.indexOf("sw-round sw-next")).match(/<Icon name="(\w+)"/)?.[1];
check(
  !!walkIcon && walkIcon !== "jump" &&
    screen.slice(screen.indexOf("const prompt = g?.vault"), screen.indexOf("<main")).includes(`"${walkIcon}"`),
  "the road instruction shows the walk button symbol and jumping has a different one",
);
check(
  screen.split('className="sw-cta sw-continue"').length === 2 &&
    !screen.slice(screen.indexOf('className={"sw-result')).includes("sw-continue"),
  "an abandoned bookmark cannot be restored from the pause or loss panel after a restart",
);

// A child can pick the next destination during the wake animation. The old
// route may begin in an entirely different branch on the other side of a wall.
{
  let runs = 0,
    cleared = 0;
  for (const level of [1, 2, 3])
    for (const flip of [false, true]) {
      const v = new Vault(level, false, flip);
      const g = new Game({ ...pack, ...starter }, { hero: "girl", gear: () => 0 });
      g.phase = "vault";
      g.vault = v;
      g.round = level;
      for (const m of v.marks) if ("GBMF".includes(m.kind)) m.done = true;
      for (const goal of v.marks.filter((m) => "UKRT123D".includes(m.kind))) {
        v.x = v.exit.x;
        v.z = v.exit.z;
        v.asleep = 0.3;
        g.hp = 0;
        v.travel(goal);
        for (let i = 0; i < 1500 && (v.asleep > 0 || v.target.length); i++) g.tick(0.05);
        runs++;
        if (!v.target.length && Math.hypot(v.x - goal.x, v.z - goal.z) < 3.18 && g.hp === g.skills.lives)
          cleared++;
      }
    }
  console.log("wake results", cleared, runs);
  check(
    cleared === runs && runs === 28,
    "directions picked while waking start from the lamp in all six plans",
  );
}

{
  const v = new Vault(2, true, true);
  v.carrying = true;
  const lamps = v.destinations;
  const labels = lamps.map((m) => v.lampMark?.(m));
  check(
    labels.length === 3 && new Set(labels).size === 3 && labels.every(Boolean),
    "each lamp has its own symbol for the map and the thumb button",
  );
  lamps[0].done = true;
  check(
    labels[1] !== undefined && v.lampMark?.(lamps[1]) === labels[1],
    "lighting one lamp cannot change the identity of the other shortcuts",
  );
  const keys = new Vault(1, false);
  keys.delivered = true;
  keys.pending = keys.marks.find((m) => m.kind === keys.want);
  keys.accept(new Game({ ...pack, ...starter }, { hero: "girl", gear: () => 0 }));
  check(
    keys.hasKey && keys.marks.filter((m) => m.kind === "K" || m.kind === "R").every((m) => m.done),
    "once the right key is earned the other pedestal is no longer a target",
  );
}

{
  // A clear center line can still hide half the enemy behind an arch.
  for (const [level, col, row, from] of [[1, 6, 7, 5], [1, 4, 5, 5], [3, 2, 2, 1]]) {
    for (const flip of [false, true]) {
      const hall = new Vault(level, false, flip);
      const x = (i: number) => (flip ? hall.width - 1 - i : i) * tile;
      const foe = hall.marks.find(m => m.x === x(col) && m.z === row * tile)!;
      const hero = new Game(pack, { hero: "girl", gear: () => 0 });
      hero.phase = "vault";
      hero.round = level;
      hero.vault = hall;
      for (const mark of hall.marks) if (mark !== foe) mark.done = true;
      hall.x = x(from);
      hall.z = (row + 0.6) * tile;
      hero.tick(1 / 60);
      const waited = !hall.foe && hall.visible(foe);
      hall.z = row * tile;
      hero.tick(1 / 60);
      check(waited && hall.foe === foe, "a clear view before combat around the arch " + [level, foe.kind, flip]);
    }
  }
  for (const level of [1, 2, 3]) {
    const hall = new Vault(level);
    hall.x = hall.exit.x;
    hall.z = tile;
    const locked = hall.returnPortalScale === 0;
    hall.earned = hall.delivered = true;
    hall.count = hall.need;
    const keyAlone = hall.returnPortalScale > 0;
    if (hall.seal) hall.seal.opening = 1.7;
    check(locked && keyAlone === (level === 1) && hall.returnPortalScale > 0.65,
      "the route back is visible behind the raised door and waits for its lock in hall " + level);
  }
}
{
  const bridge = new Vault(2);
  const goblin = bridge.marks.find((m) => m.kind === "G" && m.z > 5 * tile)!;
  const g = new Game({ ...pack, ...starter }, { hero: "boy", gear: () => 0 });
  g.phase = "vault";
  g.round = 2;
  g.vault = bridge;
  // The previous encounter brought the goblin partway down a plank.
  // The new approach is from the other side of the turn.
  goblin.z = tile * 8.15;
  for (const other of bridge.marks) if (other !== goblin) other.done = true;
  bridge.x = goblin.x - 4.6;
  bridge.z = goblin.z + 4.2;
  for (let i = 0; i < 55; i++) g.tick(1 / 30);
  check(!bridge.foe && g.hp === 3, "a goblin cannot walk diagonally through a bridge railing to attack");
  bridge.x = 9 * tile;
  bridge.z = 9 * tile;
  for (let i = 0; i < 10; i++) g.tick(1 / 30);
  check(bridge.foe === goblin, "the same goblin can still engage on the clear side of the bend");
}
{
  const tap = (g: Game) => {
    g.guard = true;
    g.releaseGuard();
  };
  for (const kind of ["G", "M", "F", "B"]) {
    const { g, v } = ambush(kind);
    v.life = 2;
    v.enemyTime = 1.2;
    g.cue(v.defend);
    const hp = g.hp;
    tap(g);
    for (let i = 0; i < 64; i++) g.tick(1 / 60);
    check(
      g.hp === hp && v.blocked > 0 && !g.defending && g.text === L.hit,
      "tapping a shield covers one announced hit and opens a counter against " + kind,
    );
    g.strike();
    for (let i = 0; i < 20; i++) g.tick(1 / 60);
    check(!v.foe, "a child can tap block then tap strike against " + kind);
  }
  const g = fight();
  g.attack = "fire";
  g.warn = 1.65;
  g.beat = 0.5;
  g.aimZ = g.z;
  g.cue(L.block);
  const hp = g.hp;
  tap(g);
  for (let i = 0; i < 78; i++) g.tick(1 / 60);
  check(
    g.hp === hp && g.counter > 0 && !g.defending,
    "one tap can answer the dragon's shield call without carrying into the next attack",
  );
}
{
  const g = fight();
  g.phase = "trail";
  g.round = 3;
  g.visited = 2;
  g.z = g.trial.z + 3;
  g.cue(L.block);
  g.guard = true;
  g.releaseGuard();
  g.tick(0.02);
  check(g.cleared, "a quick shield tap between two frames can clear the fire crossing");
}

{
  const { g, v } = ambush("F");
  v.foe = undefined;
  v.enemyTime = 0;
  g.tick(1 / 30);
  check(v.armored && g.text === L.block, "the fire tower asks for the shield from first contact");
  const { g: knight, v: guard } = ambush("G");
  guard.enemyTime = 0;
  guard.life = 3;
  knight.cue(L.hit);
  guard.act(knight);
  knight.tick(1 / 30);
  check(
    guard.life === 2 && guard.armored && knight.text === L.block,
    "an armored goblin never keeps asking for an ineffective strike",
  );
  const late = ambush("F");
  late.v.blocked = 0.02;
  late.v.enemyTime = 0.9;
  late.g.cue(L.hit);
  late.g.tick(1 / 30);
  check(late.v.armored && late.g.text === L.block, "the counter cue ends as soon as armor returns");
}
for (const flip of [false, true]) {
  for (const [row, to, fps] of [[11, 9, 60], [5, 1, 60], [11, 5, 30]]) {
    const g = fight();
    const v = (g.vault = new Vault(2, false, flip));
    g.phase = "vault";
    g.round = 2;
    v.delivered = true;
    v.count = 1;
    const chest = v.marks.find((m) => m.kind === "C" && m.z === row * tile)!;
    const lamp = v.marks.find((m) => m.kind === "T" && m.z === to * tile)!;
    for (const m of v.marks) if ("BGFMU".includes(m.kind)) m.done = true;
    // Walk to the treasure on a real bridge. Start the next route as the player swings.
    v.travel(chest);
    for (let i = 0; i < 2300 && v.target.length; i++) g.tick(1 / 60);
    const hp = g.hp;
    g.strike();
    v.travel(lamp);
    // The far lamp takes twelve cells, the two nearby ones take five.
    for (let i = 0; i < 610; i++) g.tick(1 / fps);
    check(
      chest.done && g.hp === hp + 1 && !v.target.length && v.close === lamp,
      "opening the optional chest keeps walking to the chosen lamp " + chest.index + "/" + flip + "/" + to,
    );
  }
}

{
  // Push into the choices by hand, keep the joystick down and tap a
  // different box. Also exercise the approach from both edges of the path.
  for (const [round, row] of boxZ.entries()) {
    const g = new Game({ ...sample, audio: pack.audio }, { hero: "girl", gear: () => 0 });
    g.phase = "hunt";
    g.round = round;
    g.z = row + 4.15;
    g.text = g.clue.word.es;
    let framed = true;
    let centered = true;
    for (const dx of [0, 1, -1]) {
      g.dx = dx;
      g.dz = -1;
      for (let i = 0; i < 100; i++) g.tick(1 / 60);
      const eye = at(g.x, g.z + 0.24);
      const target = at(0, row);
      const yaw = Math.atan2(eye.x - target.x, eye.z - target.z);
      framed &&= g.z - row >= 4 && Math.abs(g.x) <= boxX[2] && g.picked === -1 && !g.walk;
      centered &&= Math.abs(Math.sin(g.crateYaw - yaw)) < 0.09 && Math.cos(g.crateYaw - yaw) > 0;
    }
    check(framed, "holding forward or diagonal leaves all choices at reading distance in row " + round);
    check(centered, "the camera faces the middle picture from both sides in row " + round);
    const i = g.clue.choices.indexOf(g.clue.word);
    g.route({ x: boxX[i], z: row + 1.22, box: i });
    for (let n = 0; n < 160 && g.picked < 0; n++) g.tick(1 / 60);
    check(g.picked === i && !g.wrong, "a second thumb selects the requested box in row " + round);
  }
}

{
  const g = new Game({ ...sample, audio: pack.audio }, { hero: "boy", gear: () => 7 });
  g.phase = "hunt";
  g.text = g.clue.word.es;
  g.z = boxZ[0] + 4.15;
  g.start();
  for (let i = 0; i < 70; i++) g.tick(1 / 60);
  check(!g.go && g.picked < 0 && g.z >= boxZ[0] + 4, "a generic attack cannot pick the middle answer");
  check(
    g.actionIcon === null && screen.includes('name="touch"') && screen.includes("{actionIcon &&"),
    "the player taps a labeled crate instead of a separate attack button",
  );
  for (const level of [2, 3]) {
    g.phase = "vault";
    const v = g.vault = new Vault(level);
    const steps = v.marks.filter(m => level === 2 ? m.kind === "T" : "123".includes(m.kind));
    check(steps.length === 3 && steps.every((m, n) => {
      v.x = m.x;
      v.z = m.z;
      v.carrying = n === 0;
      v.delivered = n !== 0;
      v.count = n;
      return v.close === m && g.actionIcon === (level === 2 ? "flame" : "check");
    }), "the same control works at all three stops in hall " + level);
    v.foe = v.marks.find(m => m.kind === "G");
    check(!!v.foe && g.actionIcon === "blade", "an enemy always takes priority over a switch in hall " + level);
  }
}

{
  // A finger goes down during a lesson and comes up on a different picture.
  const g = new Game(sample, { hero: "girl", gear: () => 0 });
  const press = () => g.tapPhase;
  const release = (from: ReturnType<typeof press>) => !!from && from === g.tapPhase;
  g.phase = "hunt";
  g.text = L.break;
  const instruction = press();
  g.text = g.clue.word.es;
  g.presenting = true;
  const lesson = press();
  g.presenting = false;
  g.listening = true;
  const audio = press();
  g.listening = false;
  g.delay = 0.4;
  const correction = press();
  g.delay = 0;
  const ready = press();
  check(
    release(ready) && ![instruction, lesson, audio, correction].some(release),
    "only a fresh tap after hearing the crate word can choose an answer",
  );
  g.phase = "trail";
  check(
    !release(ready) && release(press()) && screen.includes("a.phase === g.tapPhase"),
    "lifting a finger on the next screen does not send it an old field tap",
  );
}

{
  const guard = screen.slice(screen.indexOf("sw-round sw-guard"), screen.indexOf("aria-pressed={g.defending}"));
  check(
    guard.includes('prompt === "shield"') && !guard.includes('"jump"') &&
      screen.includes('["dodge", "jump", "duck"].includes(prompt)'),
    "the jump instruction lights the jump control alone even when a shield can also stop a splash",
  );
}

import { Harbor, bellWords, flow, itinerary, layouts, spans, turnPipe } from "../../src/quest/secret/port";
const portDeck = () => ({ ...planAdventure(pool(), () => newCard(), "mateo", 2), audio: pack.audio });
check(
  Object.values(harborLines).every(
    (t) => recordings[t] && readFileSync("public/voice-clips/" + recordings[t]).length > 0,
  ),
  "every lake instruction has recorded narration",
);
check(
  !screen.match(/<i style=\{picStyle\(w.emoji,\s*96\)/) && screen.includes("sw-bells"),
  "the bell illustration scales with the medallion instead of overrunning it at 320px",
);
for (const flip of [false, true]) {
  const v = new Harbor(flip),
    p = portDeck();
  const g = new Game(p, { hero: flip ? "girl" : "boy", gear: () => (flip ? 0 : 7) });
  g.phase = "vault";
  g.round = 1;
  g.vault = v;
  const tag = flip ? "west" : "east";
  check(
    g.level === 2 &&
      g.order.length === 8 &&
      p.rounds.slice(4).every((b) => [...p.rounds.slice(0, 4), ...p.tasks].some((x) => x.word === b.word)),
    tag + " lake door draws eight practiced words for a beginner",
  );
  check(
    bellWords(p).length === 3 && new Set(bellWords(p).map((w) => w.emoji)).size === 3,
    tag + " bells use three distinguishable pictures",
  );
  check(
    !flow(v.pieces).full &&
      flow(layouts[+flip]).full &&
      layouts[+flip].every((x) => turnPipe(turnPipe(turnPipe(turnPipe(x)))) === x),
    tag + " each aqueduct starts dry and has a working solution",
  );
  check(
    !v.path(v.exit).length && v.path(v.destinations[0]).length > 0,
    tag + " submerged spans prevent a shortcut from pier to exit",
  );
  g.cue(prompts.chest);
  g.tick(0.05);
  check(
    g.text === prompts.chest,
    tag + " the first route instruction is not cut off on the first walking frame",
  );
  const stages = new Set<number>(),
    wrong = new Set<number>(),
    devices = new Set<string>(),
    fights = new Set<number>(),
    saved = new Set<string>();
  let valid = true,
    shut = true,
    route = true;
  for (let frame = 0; frame < 60 * 245 && g.vault; frame++) {
    if (!v.floor(v.x, v.z)) {
      route = false;
      break;
    }
    const key = g.phase + "-" + v.stage + "-" + v.notes + "-" + v.pieces.join() + "-" + (v.foe?.index ?? "");
    if (!saved.has(key) && !g.delay) {
      const raw = bookmark(g),
        opened = reopen(raw, 2);
      const copy = new Game(p, g.outfit);
      opened?.resume(copy);
      valid &&=
        !!opened &&
        !reopen(raw, 1) &&
        copy.harbor?.stage === v.stage &&
        copy.harbor.notes === v.notes &&
        copy.harbor.device === v.device &&
        String(copy.harbor.pieces) === String(v.pieces) &&
        String(copy.harbor.sequence) === String(v.sequence);
      saved.add(key);
    }
    if (v.device) {
      devices.add(v.device);
      if (v.device === "bells" && v.notes === 0 && !wrong.has(12) && g.lock <= 0) {
        v.operate(g, (v.sequence[0] + 1) % 3);
        wrong.add(12);
        shut &&= v.notes === 0 && v.stage === 5;
      } else if (g.lock <= 0) {
        v.operate(g, "hint");
        v.operate(g, v.hinted);
      }
    } else if (g.puzzle) {
      if (g.choosing) {
        const idx = g.options.findIndex((w) => w === g.clue.word);
        stages.add(v.indexInPack);
        if (!wrong.has(v.stage)) {
          const n = v.stage;
          g.choose((idx + 1) % 3);
          wrong.add(n);
          shut &&= g.wrong && v.stage === n && !v.hasKey;
        } else g.choose(idx);
      }
    } else if (v.foe) {
      fights.add(v.foe.index);
      const defend = v.enemyTime > 1.15 && !v.hit;
      g.guard = defend;
      if (!defend && frame % 8 === 0) g.strike();
    } else if (!v.reveal && !v.exitTime) {
      g.guard = false;
      const target = v.destinations[0];
      if (!target || target.kind !== itinerary[v.stage]) {
        route = false;
        break;
      }
      if (v.close === target && v.cooldown <= 0) g.strike();
      else if (!v.target.length && v.close !== target) v.travel(target);
    }
    g.tick(1 / 60);
  }
  check(
    valid && saved.size > 26,
    tag + " chapter saves keep the route, notes and channel orientations separate from the first world",
  );
  check(
    shut && wrong.size === 11 && stages.size === 10,
    tag + " no wrong word or incorrect bell earns a crossing",
  );
  check(
    devices.size === 2 && flow(v.pieces).full && v.notes === 3,
    tag + " both mechanisms solve using one requested hint at a time",
  );
  check(
    route && fights.size >= 5 && v.hasKey && !g.vault && String(g.phase) === "cache",
    tag + " a player crosses all three spans, battles the guards and reaches the scripture",
  );
  for (const [kind, limit] of Object.entries(spans)) {
    const row = v.map.findIndex((s) => s.includes(kind)),
      col = v.map[row].indexOf(kind);
    v.count = limit - 1;
    const closed = !v.floor(col * tile, row * tile);
    v.count++;
    v.x = col * tile;
    v.z = row * tile;
    g.phase = "vault";
    g.round = 1;
    g.vault = v;
    check(
      closed && v.floor(v.x, v.z) && !!reopen(bookmark(g), 2),
      tag + " crossing " + kind + " becomes solid at step " + limit + " and stays open on reload",
    );
  }
}
const theater = readFileSync("src/quest/secret/scene.ts", "utf8");
check(
  theater.includes("serpentFraming") && theater.includes("boss.position.z -= serpentFraming"),
  "a long neck gets room behind the combat point on short screens",
);
const portUI = screen.slice(screen.indexOf("function Device("), screen.indexOf("function SealPanel("));
const portCSS = readFileSync("src/quest/secret/Crossing.css", "utf8");
check(
  !portUI.includes("sw-clue") && portUI.includes("sealLines.hint"),
  "portrait hint is independent of the old sliding tile dock which moves controls outside the panel",
);
check(
  /\[data-level="2"\][^\{]*\.sw-cue\s*\{[^}]*max-width/.test(portCSS),
  "portrait directions reserve room for both the map and compass",
);
{
  const p = portDeck();
  const listener = playDuel(0, true, p),
    mashing = playDuel(8, false, p);
  check(
    listener.level === 2 && listener.dragon === 0 && listener.cycle >= 2,
    "a staff and the spoken commands can defeat the sea serpent",
  );
  check(mashing.dragon === 100, "even the strongest sword cannot ignore the water attacks");
  const g = new Game(p, { hero: "girl", gear: () => 0 });
  g.start();
  for (let frame = 0; frame < 126; frame++) g.tick(1 / 60);
  const v = g.harbor!;
  check(
    v.stage === 0 && inPort(g) && v.foe === undefined,
    "the level two portal drops the player at the pier before any fight",
  );
  function inPort(g: Game) {
    return g.phase === "vault" && !!g.harbor;
  }
  v.pending = v.destinations[0];
  v.accept(g);
  const c = v.waypoints[1];
  check(c?.kind === "C" && v.path(c).length > 0, "the first learned word reveals a reachable treasure detour");
  v.x = c.x;
  v.z = c.z;
  v.cooldown = 0;
  const before = g.hp;
  v.act(g);
  v.act(g);
  check(
    c.done && g.hp === before + 1 && g.bonus === 1,
    "optional treasure increases the heart limit once even under double taps",
  );
  v.count = 6;
  v.asleep = 0.01;
  g.tick(0.03);
  check(
    Math.hypot(v.x - v.start.x, v.z - v.start.z) > tile * 4 && v.floor(v.x, v.z) && v.stage === 6,
    "wake up beside the working bell tower instead of walking back across two bridges",
  );
  g.vault = undefined;
  g.phase = "door";
  g.round = 3;
  g.tries = 1;
  g.delay = g.lock = 0;
  const id = g.order[0];
  g.choose((g.options.indexOf(g.clue.word) + 1) % 3);
  const raw = bookmark(g),
    saved = reopen(raw, 2);
  const back = new Game(p, g.outfit);
  saved?.resume(back);
  for (let f = 0; f < 150; f++) back.tick(1 / 60);
  check(
    !!saved && !reopen(raw, 1) && back.tries === 0 && back.order.length === 8 && back.order[7] === id,
    "closing on a forgiven eighth-lock error spends the try and retains the same eight cards",
  );
  back.choose((back.options.indexOf(back.clue.word) + 1) % 3);
  check(
    back.tries < 0 && bookmark(back) === null,
    "the lake door cannot undo a final miss by quitting during the laugh",
  );
}
const portArt = readFileSync("src/quest/secret/harborView.ts", "utf8");
check(
  portArt.includes('getObjectByName("Jaw_End")') &&
    portArt.includes("drawbridge") &&
    theater.includes("waterline"),
  "the serpent emerges from the lake with a jaw-anchored jet and leaves a bridge to the door",
);
{
  const address = "https://example.invalid/?secreto=1&level=2&verse=mateo&gear=3&hero=girl";
  let next = address;
  const previous = globalThis.location;
  Object.assign(globalThis, { location: { href: address, reload() {}, replace(url: string) { next=url } } });
  const g = new Game(portDeck(), { hero:"girl", gear:()=>3 });
  g.phase="lost";
  g.start();
  Object.assign(globalThis,{ location: previous });
  const params = new URL(next).searchParams;
  check(params.get("level")==="1" && params.get("gear")==="3" && params.get("hero")==="girl",
    "keyboard and touch replay after a failed lake door restart at level one with the same pilgrim");
}
check(!/TorusGeometry\(r,[^;]*gold, 0, 0, -pi/.test(portArt),"the quay inlay stays on the near stone bank, clear of the open channel");
check(
  screen.includes('name={k === "C" ? "heart" : k === "D" ? "exit" : "diamond"}') &&
    portCSS.includes('[data-goal="C"]'),
  "the optional heart detour and required diamond have different symbols as well as colors on the expanded map",
);
{
  const g = new Game(portDeck(), { hero:"boy", gear:()=>7 });
  const v = new Harbor();
  v.device="water";
  v.replay(g);
  check(calls.at(-1)?.length===1 && calls.at(-1)?.[0]===lines.turn && routeClips.has(lines.turn) && portUI.includes("turnInstruction"),
    "the fountain names the tap gesture in the recorded instruction and the replay button");
}

// A key repeat must honor a disabled bell just like a tap.
function bellSession() {
  const g = new Game(portDeck(), {hero:"girl",gear:()=>0});
  const v = new Harbor();
  g.phase="device";g.round=1;g.vault=v;g.age=1;
  v.device="bells";v.count=5;v.pending=v.marks.find(m=>m.kind==="Q");
  return {g,v};
}
{
  const {g,v}=bellSession();
  v.operate(g,v.sequence[0]);
  g.lock=0;
  const messages=calls.length;
  v.operate(g,v.sequence[0]);
  check(g.lock===0 && v.notes===1 && calls.length===messages, "a repeated number on a disabled bell cannot grade the next word as a mistake");
}
{
  const {g,v}=bellSession();
  v.operate(g,"hint");
  const copy=new Game(g.pack,g.outfit);
  reopen(bookmark(g),2)?.resume(copy);
  check(copy.harbor?.hinted===v.sequence[0],"closing on a bell hint preserves the help and the assisted grade");
  const old=JSON.parse(bookmark(g)!);
  delete old.port.hinted;
  check(!!reopen(JSON.stringify(old),2),"pre-hint port saves can still continue");
  v.operate(g,v.sequence[0]);
  check(v.hinted===-1,"a used hint cannot mark the next bell as assisted");
}
for(const level of [2,3]){
  const {g}=bellSession();
  g.vault=new Vault(level);g.round=level;g.phase="seal";
  g.operate("hint");
  // Stage-one seals belong to the seven-lock lesson.
  const lesson={...planAdventure(pool(),()=>newCard(),"salmo",1),audio:pack.audio};
  const a=new Game(lesson,g.outfit), b=new Game(lesson,g.outfit);
  a.vault=g.vault;a.round=level;a.phase="seal";
  reopen(bookmark(a),1)?.resume(b);
  check(g.seal!.hinted>=0 && b.seal?.hinted===g.seal?.hinted,"active hint survives closing on seal "+level);
}
for (const flip of [true,false]) {
  let kept=true;
  for(const step of [3,6,9]){
    const v=new Harbor(flip),g=new Game(portDeck(),{hero:"girl",gear:()=>0});
    g.vault=v;g.phase="vault";g.round=1;v.count=step;v.asleep=0.01;
    const dest=v.destinations[0];
    v.travel(dest);
    g.tick(.03);
    kept &&= v.picked===dest && v.target.length>0 && Math.hypot(v.x-v.target[0].x,v.z-v.target[0].z)<tile*1.6;
  }
  check(kept,"tapping the map while waking follows the route from the working landmark, mirrored "+flip);
}
{
  const v=new Harbor();
  v.x=10*tile;v.z=16*tile;v.count=1;
  const chest=v.destinations[0];
  const point=v.bearing(chest);
  check(!v.visible(chest)&&v.visible(point)&&point.x<v.x,"the walking arrow at the first fork goes around the water to the west chest");
}
{
  const v=new Harbor();
  const distant = v.marks.find(m=>m.kind==="F")!;
  check(!v.path(distant).length && screen.includes("if (v.travel(cell)) toggle()") && Boolean(v.travel(v.destinations[0])) && !Boolean(v.travel(distant)),
    "the map stays open for a disconnected tile, keeping any active walk");
}
check(screen.includes('name="deliver"') && screen.includes("g.delivery"),
  "a carried object is separated from its destination by an arrow only during a delivery");
{
  const {g,v}=bellSession();
  v.device=null;g.phase="vault";v.carrying=true;
  let spoken=true;
  for (const i of [2,5,8]) {
    v.count=i;
    v.carriedWord=g.task.word.es;
    g.cue(v.goal);
    g.repeat();
    const expected=deliveryLine(2,v.objective,g.task.word.es);
    spoken &&= !!g.delivery && v.mission.label===expected && screen.includes("picStyle(g.task.word.emoji") &&
      routeClips.has(expected) && calls.slice(-2).every(line=>line.length===1&&line[0]===expected);
  }
  check(spoken,"both live and replayed instructions name the object and its destination");
}
{
  const v=new Harbor();
  const jar=v.marks.find(m=>m.kind==="V"&&m.z===17*tile)!;
  v.found.add(jar.index);
  check(v.waypoints[1]===jar,"a spotted jar still has a large heart button when no uncovered gold chest remains");
}

import { canyonPlan, rollStone, stoneHint, sunLines, wall } from "../../src/quest/secret/canyon";
import { chapterOf } from "../../src/quest/secret/bookmark";
const canyonPack=()=>({...planAdventure(pool(),()=>newCard(),"salmo",3),audio:pack.audio});
check(chapterOf(new URLSearchParams("level=3"))===3 && chapterOf(new URLSearchParams("level=6"))===6 && chapterOf(new URLSearchParams("level=7"))===7 && chapterOf(new URLSearchParams("level=8"))===8 && chapterOf(new URLSearchParams("level=9"))===9 && chapterOf(new URLSearchParams("level=10"))===10 && chapterOf(new URLSearchParams("level=11"))===11 && chapterOf(new URLSearchParams("level=11x"))===1 && chapterOf(new URLSearchParams("level=12"))===12 && chapterOf(new URLSearchParams("level=13"))===1 && chapterOf(new URLSearchParams("level=20"))===1,"the canyon remains playable and unpublished chapters stay closed after opening the valley");
check(Object.values(sunLines).every(t=>recordings[t]&&readFileSync("public/voice-clips/"+recordings[t]).length>0),"all canyon instructions have a recording");
check(canyonPlan().every(row=>row.length===21)&&new Set(canyonPlan()).size>=18,"a connected high trail has its own 21-column map");
for (const flip of [true,false]) {
  const tag=flip?"east canyon":"west canyon";
  const p=canyonPack(),g=new Game(p,{hero:"boy",gear:()=>0});
  check(g.order.length===9 && p.rounds.slice(4).every(x=>[...p.tasks,...p.rounds.slice(0,4)].some(w=>x.word===w.word)),tag+" tests nine practiced words for a beginner");
  let valid=true;
  for(let i=0;i<25;i++){
    if(wall(i,flip))continue;
    let pos=i;
    for(let j=0;j<8&&pos!==12;j++){
      const dir=stoneHint(pos,flip);
      if(dir<0){valid=false;break}
      pos=rollStone(pos,dir,flip);
    }
    valid &&= pos===12;
  }
  check(valid,tag+" every possible stopping place can reach the sun plate");
  const v=new Harbor(flip,true);
  g.vault=v;g.phase="vault";g.round=1;
  const c=v.marks.find(m=>m.kind==="C"&&m.z===16*tile)!;
  const start=v.destinations[0];
  v.x=start.x;v.z=start.z;v.count=1;
  const direct=v.path(v.destinations[0]).length;
  c.done=true;
  const short=v.path(v.destinations[0]).length;
  check(short>0&&short<direct&&v.shortcut,tag+" bonus opens a shorter path");
  v.x=5*tile;v.z=16*tile;
  if(flip)v.x=20*tile-v.x;
  check(!!reopen(bookmark(g),3)&&!reopen(bookmark(g),2),tag+" a bookmark on the shortcut keeps the path underfoot");
  c.done=false;v.x=v.start.x;v.z=v.start.z;v.count=0;
  const seen=new Set<string>(),guards=new Set<number>();
  let resumed=true,steps=0,wrong=false;
  for(let frame=0;frame<60*320 && g.vault;frame++){
    if(v.device && g.lock<=0){
      const raw=bookmark(g),copy=new Game(p,g.outfit);
      reopen(raw,3)?.resume(copy);
      resumed &&= !!copy.harbor && copy.harbor.device===v.device && copy.harbor.notes===v.notes && copy.harbor.stone===v.stone;
      seen.add(v.device);
      if(v.device==="steps"&&!wrong) {
        v.operate(g,(v.stepBoard(g).choices.indexOf(v.stepBoard(g).word)+1)%3);
        wrong=v.notes===0&&v.stage===8;
      } else {
        if(v.device==="stone")steps++;
        v.operate(g,"hint");v.operate(g,v.hinted);
      }
    }else if(g.puzzle){
      if(g.choosing)g.choose(g.options.indexOf(g.clue.word));
    }else if(v.foe){
      guards.add(v.foe.index);
      g.guard=v.enemyTime>1.12&&!v.hit;
      if(!g.guard && frame%8===0)g.strike();
    }else if(!v.device&&!v.reveal&&!v.exitTime){
      g.guard=false;
      const target=v.destinations[0];
      if(v.close===target&&v.cooldown<=0)g.strike();
      else if(!v.target.length && v.close!==target)v.travel(target);
    }
    g.tick(1/60);
  }
  check(resumed&&seen.size===2&&steps===5,tag+" solve the boulder in five moves and restore both mechanisms");
  check(wrong&&v.notes===3,tag+" three different deliveries make footholds and a wrong answer does not");
  check(!g.vault&&String(g.phase)==="cache"&&guards.size>=8&&v.stage===10,tag+" walk the rim through eight or more guards and reach the scroll");
}
const giant=playDuel(0,true,canyonPack());
check(giant.dragon===0&&giant.cycle>=2,"listen and defeat the golem with a staff");
check(playDuel(8,false,canyonPack()).dragon===100,"ignoring all four giant calls never earns a hit");
{
  const g=afterScroll(0,canyonPack());
  g.phase="fight";g.attack="fire";g.warn=1.65;g.duration=2.53;g.beat=1.55;
  g.x=g.aimX=0;g.z=g.aimZ=-3;g.bz=-8;g.blocks=1;
  const before=g.hp;
  g.guard=true;g.releaseGuard();
  for(let i=0;i<40;i++)g.tick(1/60);
  check(g.hp===before && g.dragon===94 && g.counter>0,"one shield tap returns the rock and leaves time for a strike");
}

const sunStyle=readFileSync("src/quest/secret/Crossing.css","utf8");
check(/\.sw-steps button i\s*\{[^}]*aspect-ratio:\s*1/.test(sunStyle)&&/\.sw-steps button\s*\{[^}]*position:\s*relative/.test(sunStyle),"the bridge pictures have a square of their own inside each answer, even when its height is auto");
check(theater.includes("beyondArch")&&theater.includes("port.device"),"the reveal and listening view look from beyond the high arch, clear of its lintel");
for(const canyon of [true,false]) {
  let accessible=true;
  for(const flip of [true,false]) {
    const v = new Harbor(flip,canyon);v.count=10;
    for(const m of v.marks.filter(m=>"CUNWALQPIORD".includes(m.kind))) {
      const path=v.path(m);
      const blocked=path.some(pt=>v.marks.some(q=>"HV".includes(q.kind)&&q.x===pt.x&&q.z===pt.z));
      if(blocked) console.log("blocked route",m.kind,m.x/tile,m.z/tile);
      accessible&&= !!path.length&&!blocked;
    }
  }
  check(accessible,"no automatic route to treasure or an objective drives through an unbroken vase or crate in "+(canyon?"the canyon":"the port"));
}
const ravineArt=readFileSync("src/quest/secret/canyonView.ts","utf8");
check(!/b\.block\(0, -0\.43, 0, tile - 0\.045, 0\.86/.test(ravineArt),
 "the bridge base stops under its cap so no faces shimmer during the reveal");
for (const canyon of [false,true]) {
  const v=new Harbor(false,canyon),g=new Game(canyon?canyonPack():portDeck(),{hero:"girl",gear:()=>0});
  g.phase="device";g.vault=v;g.round=1;g.age=1;
  v.device=canyon?"steps":"bells";v.count=canyon?8:5;
  v.pending=v.destinations[0];
  const right=canyon?v.stepBoard(g).choices.indexOf(v.stepBoard(g).word):v.sequence[0];
  const wrong=(right+1)%3;
  v.operate(g,wrong);
  check(v.hinted===right && v.notes===0 && g.lock>0 && g.audio===pack.audio,
   "teach the correct picture after a miss instead of repeating just sound on "+v.device);
  v.operate(g,right);
  check(v.notes===0,"rushing past a correction never awards a move on "+v.device);
}
{
  const g=new Game(canyonPack(),{hero:"girl",gear:()=>0}),v=new Harbor(false,true);
  g.vault=v;g.phase="device";g.age=1;v.count=8;v.device="steps";
  const b=v.stepBoard(g);
  v.operate(g,b.choices.indexOf(b.word));
  const next=calls.at(-1)?.join("|");
  v.replay(g);
  check(next===calls.at(-1)?.join("|")&&next===sunLines.listen+"|"+v.stepBoard(g).word.es,"the next stepping word, visible prompt and voice replay use exactly the same call");
}
for(const level of [1,2,3]) {
 const p={...planAdventure(pool(),()=>newCard(),"salmo",level),audio:pack.audio};
 const g=new Game(p,{hero:"girl",gear:()=>0});
 const v=level===1?new Vault(1):new Harbor(false,level===3);
 g.vault=v;g.phase="vault";g.round=1;
 const m=v.marks.find(m=>m.kind==="G")!;
 v.x=m.x;v.z=m.z;v.foe=m;v.max=v.life=4;
 m.x+=.33;v.enemyTime=2.17;g.guard=true;g.tick(.04);g.guard=false;
 const copy=new Game(p,g.outfit);reopen(bookmark(g),level)?.resume(copy);
 check(v.blocked>0&&v.riposte&&copy.vault?.riposte===true&&copy.vault.blocked===v.blocked,
  "keep a successful shield counter after closing chapter "+level);
 check(copy.vault?.foe?.x===m.x,"an approaching guard resumes at the same spot in chapter "+level);
}
for(const canyon of [true,false]) {
  const v=new Harbor(false,canyon);
  v.clock=8;v.count=1;
  check(v.request===prompts.chest && v.goal===prompts.chest,"after a chest or a wake-up, tell how to find the next one, canyon "+canyon);
  const m=v.destinations[0];v.x=m.x;v.z=m.z;
  check(v.request===L.treasure,"only call for opening a chest when in reach, canyon "+canyon);
}
{
  const line=ravineArt.matchAll(/gate\(details, (\d+) \* tile, ([\d.]+) \* tile, ([\d.]+)\);/g);
  let gates=0,clear=true;
  const grid=canyonPlan();
  for (const [,x,z,r] of line) {
    gates++;
    for (const d of [-1,1]) {
      const px=+x*tile+d*Number(r);
      const i=Math.round(px/tile),j=Math.round(+z);
      if(grid[j][i]!=="#" && (grid[j][i-d]!=="#" || grid[j][i+d]!=="#"))clear=false;
    }
  }
  check(gates>=4&&clear,"side entries to the landmarks never route the camera through an arch column");
}
check(ravineArt.includes("earnedSlab"),"the last reveal keeps the first two earned stones above the canyon");
for(const canyon of [true,false]) {
  for(const flip of [true,false]){
    const v=new Harbor(flip,canyon);
    v.count=1;v.x=10*tile;v.z=16*tile+2.82;
    const point=v.bearing(v.destinations[0]);
    check((point.x-v.x)*(flip?1:-1)>0 && v.visible(point),"the hand compass anticipates the turn at the first chest, "+canyon+" "+flip);
  }
}
{
 const p=canyonPack(),g=new Game(p,{hero:"girl",gear:()=>7});
 g.phase="door";g.round=3;g.tries=1;
 g.choose((g.options.indexOf(g.clue.word)+1)%3);
 const raw=bookmark(g), opening=reopen(raw,3);
 const back=new Game(opening?{...opening.lesson,audio:p.audio}:p,g.outfit);
 opening?.resume(back);
 for(let i=0;i<150;i++)back.tick(.016);
 check(!!opening && back.tries===0 && back.order.length===9 && back.order.at(-1)===g.order[0]&&!reopen(raw,2),"a forgiven canyon word still needs an answer after closing on the feedback");
 back.choose((back.options.indexOf(back.clue.word)+1)%3);
 check(bookmark(back)===null&&back.tries<0,"a final canyon miss cannot be undone by closing during the laugh");
 const address="https://example.invalid/?level=3&gear=7&hero=girl&verse=salmo";
 let next=address;const previous=globalThis.location;
 Object.assign(globalThis,{location:{href:address,replace(url:string){next=url;},reload(){}}});
 for(let i=0;i<220;i++)back.tick(.016);
 back.start();Object.assign(globalThis,{location:previous});
 check(new URL(next).searchParams.get("level")==="1" && next.includes("gear=7") && next.includes("hero=girl"),"retry after losing to the giant door returns the same pilgrim to chapter one");
}
for (const flip of [false,true]){
 const g=new Game(canyonPack(),{hero:"girl",gear:()=>0}),v=new Harbor(flip,true);
 g.vault=v;g.phase="vault";g.round=1;v.pending=v.destinations[0];v.accept(g);
 const c=v.waypoints[1];
 check(c?.kind==="C"&&c.z===16*tile,"the first canyon reward reveals the optional shortcut for "+flip);
 const m=v.marks.find(m=>m.kind==="W")!;
 v.x=c.x;v.z=c.z;v.cooldown=0;
 const long=v.path(m).length;v.act(g);
 check(v.shortcut && g.bonus===1 && v.path(m).length<long && v.reachable(v.index(5*tile,tile*16)+(flip?10:0)),
 "open a chest, earn a heart, and actually cross the new cut for "+flip);
}
{
 const slowPhone=new Pace();
 for(let i=0;i<125;i++)slowPhone.tick(1000/28);
 check(slowPhone.tier>=2,"a sustained 28 fps also sheds detail before input lags");
 check(chapterOf(new URLSearchParams("level=4"))===4,"the fourth portal opens the tower");
}
import { clockEye,towerPlan, clockHint, townLines, lanternWords } from "../../src/quest/secret/tower";
const towerPack=()=>({...planAdventure(pool(),()=>newCard(),"salmo",4),audio:pack.audio});
check(Object.values(townLines).every(t=>recordings[t]&&readFileSync("public/voice-clips/"+recordings[t]).length>0),"the town uses recorded Mexican vocabulary and instructions");
check(towerPlan().every(row=>row.length===21)&&towerPlan().length===21,"a 21 by 21 town");
for(const flip of [true,false]){
 const tag=flip?"tower east":"tower west";
 const p=towerPack(),g=new Game(p,{hero:"boy",gear:()=>0}),v=new Harbor(flip,false,true);
 g.vault=v;g.phase="vault";g.round=1;
 check(g.order.length===10 && new Set(p.rounds.slice(4).map(r=>r.word.id)).size===10 && p.rounds.slice(4).every(x=>[...p.tasks,...p.rounds.slice(0,4)].some(w=>x.word===w.word)),tag+" door asks ten already practiced words");
 const people=lanternWords(p);
 check(people.length===3&&people.every((w,i)=>people.every((a,j)=>i===j||(!clash(w,a)&&w!==a))),tag+" no ambiguous lanterns");
 let gated=true;
 for(const [n,kind] of [[2,"N"],[5,"L"],[8,"O"]] as const){v.count=n;gated &&= !v.path(v.marks.find(m=>m.kind===kind)!).length;}
 check(gated,tag+" no path around any lock");
 v.count=0;
 const states=new Set<string>(),battles=new Set<number>();
 let resumed=true,corrected=false;
 for(let frame=0;frame<60*480&&g.vault;frame++){
  if(v.device&&g.lock<=0){
    states.add(v.device);
    v.operate(g,"hint");
    const copy=new Game(p,g.outfit);
    reopen(bookmark(g),4)?.resume(copy);
    resumed &&= copy.harbor?.device===v.device&&copy.harbor.targetHour===v.targetHour&&copy.harbor.hour===v.hour&&copy.harbor.quarter===v.quarter&&copy.harbor.notes===v.notes&&copy.harbor.hinted===v.advice;
    if(v.device==="lights"&&!corrected){
      v.operate(g,(v.advice+1)%3);corrected=v.notes===0&&v.hinted===v.advice;
    }else v.operate(g,v.advice);
  }else if(g.puzzle){
    if(g.choosing)g.choose(g.options.indexOf(g.clue.word));
  }else if(v.foe){
    battles.add(v.foe.index);
    g.guard=v.enemyTime>1.12&&!v.hit;
    if(!g.guard&&frame%8===0)g.strike();
  }else if(!v.device&&!v.reveal&&!v.exitTime){
    g.guard=false;
    const target=v.destinations[0];
    if(v.close===target&&v.cooldown<=0)g.strike();
    else if(!v.target.length&&v.close!==target&&!v.travel(target))break;
  }
  g.tick(1/60);
 }
 check(resumed&&states.size===2&&clockHint(v.hour,v.quarter,v.targetHour)===-1,tag+" both mechanisms resume on the exact hint");
 check(corrected&&v.notes===3,tag+" a wrong lantern teaches and the three correct lanterns stay on");
 check(!g.vault&&String(g.phase)==="cache"&&battles.size>8&&v.stage===10,tag+" on foot to the scroll via "+battles.size+" fights, reached "+v.objective);
}
const guardian=playDuel(0,true,towerPack());
check(guardian.dragon===0&&guardian.cycle>=2,"a staff can defeat the stone guardian");
check(playDuel(8,false,towerPack()).dragon===100,"missed calls give no free hits on the stone guardian");

{
 const model=readFileSync("src/quest/secret/towerView.ts","utf8");
 check(!model.includes('getObjectByName("Head")?.add(hat.mesh())')&&model.includes("hatHeight"),"accessories sit above the eyes on both rigged neighbors");
 check(model.includes("frontPlaza")&&model.includes("entryArch"),"the clock and arch occupy the opening sightline before the first row of houses");
}
{
 for(const flip of [true,false]){
  const v=new Harbor(flip,false,true), q=v.marks.find(m=>m.kind==="Q")!;
  const eye=clockEye(q,flip,0);
  check(v.floor(eye.x,eye.z)&&v.visible(q,eye),"clock camera and dial face the same open street "+flip);
 }
}
{
 const clockModel=readFileSync("src/quest/secret/towerView.ts","utf8");
 check(portArt.includes("!v.device && !v.reveal")&&clockModel.includes("clockPlinth"),"no route marker or post hides the hands at twelve and six");
}
import {districtFor} from "../../src/quest/secret/tower";
for(const flip of [false,true]){
 const p=towerPack(),g=new Game(p,{hero:"girl",gear:()=>7}),v=new Harbor(flip,false,true);
 g.vault=v;g.phase="vault";g.round=1;
 for(let i=0;i<3;i++){
   v.count=i*3+1;
   const bell=v.marks.find(m=>m.kind==="J"&&districtFor(Math.round(m.z/tile))===i)!;
   const origin=v.marks.find(m=>m.kind==="UNL"[i])!;
   v.x=origin.x;v.z=origin.z;
   const dest=v.destinations[0],d=v.path(dest).length;
   const near=v.waypoints.includes(bell);
   v.x=bell.x;v.z=bell.z;v.cooldown=0;v.act(g);
   v.x=origin.x;v.z=origin.z;
   check(near && g.chimes===i+1 && v.path(dest).length<d && v.path(dest).length>0,"bell "+(i+1)+" opens a real shortcut from the speaker to the delivery on "+flip);
   const restored=new Game(p,g.outfit);
   reopen(bookmark(g),4)?.resume(restored);
   check(restored.chimes===i+1&&restored.harbor?.opened(bell.z/tile) === true,"bell and companion survive closing in district "+(i+1)+" "+flip);
 }
 v.count=3;v.x=v.start.x;v.z=v.start.z;v.travel(v.destinations[0]);
 check(v.request!==harborLines.cross,"the fountain opens a gate, no call to cross water in town "+flip);
}

{
 const townArt=readFileSync("src/quest/secret/towerView.ts","utf8");
 check(townArt.includes("leanPaving")&&townArt.includes("compactTown"),"reduce paving triangles and the number of distant buildings at the two slowest tiers");
 const v=new Harbor(false,false,true);
 check(!v.waypoints.some(m=>m.kind==="J")&&v.marks.filter(m=>m.kind==="J").length===3,"side quests are discovered instead of giving every bell away on arrival");
}

for (const flip of [true,false]) {
  const v=new Harbor(flip,false,true);
  for (const stage of [0,3,6]) {
    v.count=stage;
    const person=v.destinations[0], dir=(flip?-1:1)*(stage===3?-1:1);
    v.x=person.x+dir*3.98;v.z=person.z;v.target=[];
    check(v.close===person,"talk before the weapon occludes the neighbor "+stage+" "+flip);
    v.x=person.x+dir*5.6;
    check(v.travel(person)&&v.target.length===1&&Math.sin(v.yaw)*dir>0.99,"do not turn back to the tile center on approach "+stage+" "+flip);
  }
}
check(readFileSync("src/quest/secret/towerView.ts","utf8").includes("bellBracket"),"keep the opening of the bell visible from cross streets");
for (const [chimes,hp,left] of [[2,100,94],[3,100,88],[3,8,1]]) {
  const g=afterScroll(0,towerPack());
  g.phase="fight";g.attack="fire";g.warn=1.65;g.duration=2.53;g.beat=1.55;
  g.x=g.aimX=0;g.z=g.aimZ=-3;g.bz=-8;g.blocks=1;g.chimes=chimes;g.dragon=hp;
  g.guard=true;g.releaseGuard();
  for(let i=0;i<40;i++)g.tick(1/60);
  check(g.dragon===left,"only three bells double reflected fire and the scripture still decides the last hit at "+hp+" / "+chimes);
}

{
  const model=readFileSync("src/quest/secret/towerView.ts","utf8");
  check(!model.includes("big.minute.rotation.z = t")&&model.includes("big.minute.rotation.z = 0"), "the tower still shows the time the player set after leaving the street");
  check(theater.includes("gateEye(")&& !theater.includes("port.stage===6)cz=pivot.z+1.62"),"gate reveal is north of the edge-on dial and the wall behind the star");
  check(sunStyle.includes(".sw-lanterns::before")&&sunStyle.includes(".sw-lantern i"),"each word lantern hangs from a visible cord under the canopy");
}

import { gateEye } from "../../src/quest/secret/tower";
for(const flip of [false,true]){
  const town = new Harbor(flip,false,true);
  for(const [n,kind] of ["A","Q","I"].entries()){
    town.count=3*(n+1);
    const pivot=town.marks.find(m=>m.kind===kind)!;
    const gate={x:pivot.x,z:pivot.z-tile};
    const clear=[2.48,1.8,1.2,.6,0].every(remaining=>{
      const eye={x:pivot.x,...gateEye(pivot,town.stage,remaining)};
      return town.floor(eye.x,eye.z) && town.visible(gate,eye) &&
        (kind==="A"?eye.y>1.2:eye.z<pivot.z-.4) && eye.z>gate.z+2;
    });
    check(clear,"clear view of gate "+kind+" on the moving camera path "+flip);
  }
}

for (const [canyon,tower] of [[false,false],[true,false],[false,true]]) {
  for (const flip of [true,false]) {
    const v=new Harbor(flip,canyon,tower);
    v.clock=10;v.count=1;
    const m=v.destinations[0];
    const last=v.path(m).at(-2)!;
    v.x=last.x;v.z=last.z;
    check(v.request===L.follow && v.travel(m) && v.request===L.follow,"no more map prompts with a visible chest one step ahead "+[canyon,tower,flip]);
    v.target=[];v.x=m.x;v.z=m.z;
    check(v.request===L.treasure,"call for opening the chest when close "+[canyon,tower,flip]);
  }
}
check([1,4,7].every(count=>{const v=new Harbor();v.count=count;return v.isDeliveryChest(v.objective)&&v.mission.icon==="chest"})&&screen.includes('<Icon name={v.mission.icon}/>'),"the map shows an actual chest on the delivery route button");

{
  const model = readFileSync("src/quest/secret/towerView.ts","utf8");
  check(model.includes("clock.dial.visible = !!v && !v.reveal"),"a turned dial cannot clip the gate camera even when its center is behind the lens");
}
check(!sunStyle.includes('[data-goal]:not([data-goal="D"]) svg path') && sunStyle.includes('[data-goal="C"] svg path'),"a map reward may be solid but never flood-fill a chest, bell or speech bubble");

check(chapterOf(new URLSearchParams("level=5"))===5,"owner opens the valley and the first Apolión duel");
try {
 const valley=planAdventure(pool(),()=>newCard(),"efesios",5);
 check(valley.tasks.length===7&&valley.rounds.length===15,"a new profile has a way to learn all eleven words");
} catch {check(false,"a fresh profile cannot draw an eleventh word from only ten tasks");}
check(!screen.includes('g.level < 4 &&'),"the fourth door leads into the Valley of Humiliation");
import {pushHint,pushCrate,obstructions,passPlan,beam} from "../../src/quest/secret/pass";
check(Array.from({length:25},(_,i)=>i).every(i=>obstructions.includes(i)||i===12||(pushHint(i)>=0&&pushCrate(i,pushHint(i))!==i)),"a missed crate move can never leave it stuck on an edge");
check(beam(8).solved&&Array.from({length:16},(_,i)=>i).every(mask=>{for(let i=0;i<4&&!beam(mask).solved;i++)mask^=1<<beam(mask).hint;return beam(mask).solved}),"a beam can reach the shield again from any mirror setting");
check(passPlan()[22].slice(2,8)==="W...:J","a wall behind the brittle rock must lead through to the western chest");

import {story,castClips} from "../../src/quest/secret/stories";
import { performances, womenUrl, womanCut, visitorVoice, dialoguePortrait } from "../../src/quest/secret/peregrinas";
{
  const v = new Harbor(false,false,true);
  check(!!womanCut(v.request,"discrecion"),"tower welcome uses the same cast as the guide");
  for(const [i,actor] of ["discrecion","prudencia","caridad"].entries()){
    v.count = i*3;
    const m = v.mission.mark;
    v.x=m.x;v.z=m.z;
    check(v.speaker===actor && !!womanCut(v.request, actor), actor+" greets the player before opening her request");
  }
}
import { visitors as pilgrims } from "../../src/quest/secret/ravine";
{
  check(!dialoguePortrait("la casa","","esperanza") &&
    dialoguePortrait(story.heart,"cristiana","esperanza")==="mama" &&
    dialoguePortrait(story.friend,"","")==="esperanza",
    "a nearby portrait never claims a narrator word or another woman's response");
  const mp3 = readFileSync("public"+womenUrl);
  const digest = createHash("sha256").update(mp3).digest("hex").slice(0,8);
  check(womenUrl === "/secret/peregrinas-"+digest+".mp3" && mp3.length < 900000, "women's recordings are local, versioned and under 900 KB");
  check(new Set(performances.map(p=>p[0])).size===8 && performances.length===25 &&
    performances.every(([who,t,start,len], i) => {
      const cut=womanCut(t,who), prev=performances[i-1];
      return cut?.[0]===start && cut[1]===len && len>1 && start+len<=80.13 &&
        (!prev || prev[2]+prev[3]+.09<start);
    }), "all 25 whole cast takes have distinct, separated playback windows inside the reviewed track");
  check([story.esperanza,story.caridad,story.prudencia,story.discrecion,story.friend,story.gift].every(t=>
    womanCut(t) && !castClips.has(t)), "no old narrator cuts under new female dialogue");
  for(const actor of ["discrecion","prudencia","caridad"]){
    check(!!womanCut(lines.choose,actor) && !!womanCut("¡Gracias!",actor) && !!womanCut(story[actor as "discrecion"|"prudencia"|"caridad"],actor),
      actor+" speaks introduction, drawing prompt and response");
  }
  for(const k of "decyr") {
    const {face,call,reply}=pilgrims[k],who=visitorVoice(face);
    check(!!womanCut(call,who) && !!womanCut(reply,who), who+" has an offer and an answer in her voice bank");
  }
  check([lines.choose,"¡Gracias!",story.heart,story.stand,story.reinforce].every(t =>
    !womanCut(t) && !womanCut(t,"fiel") && !!womanCut(t,"caridad")),
    "shared phrases keep narrator and male performances outside female dialogue");
  check(Object.values(scrolls).every(s=>!womanCut(s.verse)) && !womanCut(story.voice) && !womanCut(story.roar),
    "scripture and enemy cues are independent of the new cast");
}
{
  const roles: string[] = [];
  const player = new Game({ ...pack, audio: { ...pack.audio, sayAs(who: string, words: string) {
    roles.push(who + "/" + words);
  }} as Lesson["audio"] }, {hero:"girl",gear:()=>0});
  player.phase = "vault";
  player.cue(story.heart, false, "", "cristiana");
  player.repeat();
  player.cue(story.heart, false, "", "esperanza");
  player.repeat();
  check(roles.join("|") === ["cristiana", "cristiana", "esperanza", "esperanza"].map(name => name + "/" + story.heart).join("|"),
    "same heart line uses the speaking pilgrim on first play and replay");
}
const passPack=()=>({...planAdventure(pool(),()=>newCard(),"efesios",5),audio:pack.audio});
check(["sí","no","caja","botón","espejo","puente","escudo"].every(t=>recordings[t])&&Object.values(story).every(t=>castClips.has(t)||!!womanCut(t)),"all valley instructions have recorded lines");
for(const flip of [true,false]){
 const tag="valley "+flip;
 const p=passPack(),g=new Game(p,{hero:"girl",gear:()=>0}),v=new Harbor(flip,false,false,true);
 g.vault=v;g.phase="vault";g.round=1;
 const got=new Set<string>(),seen=new Set<string>(),fights=new Set<number>();
 let saved=true,locked=true;
 for(const [n,k] of [[2,"N"],[5,"L"],[8,"O"]] as const){v.count=n;locked &&= !v.path(v.marks.find(m=>m.kind===k)!).length}
 v.count=0;
 check(locked,tag+" no back door around gate words");
 for(let frame=0;frame<60*650&&g.vault;frame++){
  if(v.device&&g.lock<=0&&g.age>.32){
    seen.add(v.device);
    v.operate(g,"hint");
    const copy=new Game(p,g.outfit);
    reopen(bookmark(g),5)?.resume(copy);
    saved &&= copy.harbor?.device===v.device&&copy.harbor.mask===v.mask&&copy.harbor.stone===v.stone&&copy.harbor.hinted===v.advice;
    v.operate(g,v.advice);
  }else if(g.puzzle){
    if(g.choosing){got.add(g.clue.word.id);g.choose(g.options.indexOf(g.clue.word));}
  }else if(v.foe){
    fights.add(v.foe.index);
    g.guard=v.enemyTime>1.12&&!v.hit;
    if(!g.guard&&frame%8===0)g.strike();
  }else if(!v.device&&!v.reveal&&!v.exitTime){
    g.guard=false;
    const target=v.waypoints.find(m=>"JY".includes(m.kind))??v.destinations[0];
    if(v.close===target&&v.cooldown<=0)g.strike();
    else if(!v.target.length&&v.close!==target&&!v.travel(target))break;
  }
  g.tick(1/60);
 }
 check(saved&&seen.size===3,tag+" both mechanisms and the side stories resume on the exact hint");
 check(!g.vault&&String(g.phase)==="cache"&&fights.size>=14&&v.stage===10,tag+" on foot to scroll via "+fights.size+" fights, reached "+v.objective);
 check(g.chimes===3&&g.blessing&&v.marks.filter(m=>m.kind==="Y"&&m.done).length===3,tag+" six secrets can all be visited");
 check(got.size===11&&p.rounds.slice(4).every(r=>got.has(r.word.id)),tag+" fresh player practices all eleven before the door");
}
const lord=playDuel(0,true,passPack());
check(lord.dragon===0&&lord.cycle>=2,"a listener with only a staff can defeat Apolión");
check(playDuel(8,false,passPack()).dragon===100,"gear and mashing cannot defeat Apolión");

{
 const place=readFileSync("src/quest/secret/passView.ts","utf8");
 check(place.includes("hoodMesh.position.y") && place.includes("hoodMesh.scale"),"a pilgrim's cap sits above the eyes in the conversation close-up");
 check(screen.includes('k==="Y"')&&screen.includes("HVCFJY")&&screen.includes('data-secret'),"companions and cracks are distinct on the big map");
 const walk=readFileSync("src/quest/secret/crypt.ts","utf8");
 check(walk.includes("g.harbor?.pass"),"a monster on an open lava bridge can be seen before it strikes");
 check(/tier\s*>=\s*3/.test(place)&&place.includes("sparks.count")&&place.includes("s.trim.visible"),"the valley can drop distant masonry and embers while keeping its road");
}
check(!screen.includes('<div className="sw-push">')&&sunStyle.includes(".sw-crate-arrows"),"crate arrows must not inherit the full-screen lever hit area");

check(!sunStyle.includes(".sw-valley .sw-pause{top:auto"),"opening a side conversation never moves pause under the thumb that pressed talk");
{
 const g=new Game(passPack(),{hero:"boy",gear:()=>0}),v=new Harbor(false,false,false,true);
 g.phase="device";g.vault=v;v.device="cargo";v.count=5;g.age=.53;
 v.operate(g,"hint");g.listening=true;
 const dest=pushCrate(v.stone,v.advice);
 v.operate(g,v.advice);
 check(v.stone===dest,"a child can follow the highlighted arrow immediately while the hint is spoken");
}

check(screen.includes("sw-study")&&!screen.includes("{lessonPic || (g.listening"),"a teaching picture is never the button that becomes the middle answer");
check(readFileSync("src/quest/secret/passView.ts","utf8").includes("i === 3 || i === 5"),"Esperanza and Caridad match their portraits for both heroes");
check(sunStyle.includes(".sw-places [data-primary]"),"the map distinguishes the next required task from a detour");
for(const flip of [false,true]){
 const v=new Harbor(flip,false,false,true);
 for(let i=0;i<3;i++){
   const source=v.marks.find(m=>m.kind==="UNL"[i])!;
   v.x=source.x;v.z=source.z;v.count=3*i+1;
   const before=v.path(v.marks.find(m=>m.kind==="WQI"[i])!).length;
   const secret=v.waypoints.find(m=>m.kind==="J")!;
   secret.done=true;
   const after=v.path(v.marks.find(m=>m.kind==="WQI"[i])!).length;
   check(before-after>=4&&after>0,"opening the crack shortens district "+i+" by at least four cells "+flip);
 }
}
check(sunStyle.includes(".sw-glass button i{position:absolute"),"the mirror vane crosses the disk and cannot collapse to the width of an empty label");
{
 const g=new Game(passPack(),{hero:"boy",gear:()=>0});g.vault=new Harbor(false,false,false,true);
 g.phase="vault";g.vault.pending=g.vault.destinations[0];g.ask("fetch");g.tick(.5);
 check(g.text===lines.choose&&g.instruction===lines.choose&&calls.at(-1)?.[0]===lines.choose,"a conversation ends with the same explicit spoken selection cue as the label");
}

{
 let safe=true;
 for(let i=0;i<48;i++){
   const g=new Game(passPack(),{hero:"girl",gear:()=>0});
   g.phase="arrive";g.age=5;g.dragon=i%2?25:100;g.tick(.05);
   const attacks=[g.attack,...g.pattern];
   safe &&= attacks.includes("charge")&&attacks.filter(k=>k==="fire").length===(i%2?2:1)&&
     attacks.every((k,j)=>!(k==="charge"&&attacks[j+1]==="bomb"||k==="fire"&&attacks[j+1]==="fire"));
 }
 check(safe,"even in the second phase Apolión never chains two identical dodge or block calls");
 const g=new Game(passPack(),{hero:"girl",gear:()=>0});
 g.phase="fight";g.dragon=34;g.attack="bite";g.warn=1.5;g.duration=2.5;g.beat=2.49;
 g.pattern=["fire","bomb","rest"];g.blocks=0;g.tick(.05);
 check(g.blocks===1,"the second fire cue gives even a staff player one fresh block");
}
{
 const model=readFileSync("src/quest/secret/apolion.ts","utf8");
 check(model.includes("RightWingUpper")&&model.includes("Tail Swipe")&&model.includes("Breathe Fire")&&!model.includes("Hand_R"),"Apolión uses a dragon body, opening wings, jaws and a sweeping tail");
 const g=new Game(passPack(),{hero:"boy",gear:()=>0});g.phase="arrive";g.age=5;g.tick(.05);
 check(new Set([g.attack,...g.pattern]).size===7&&[g.attack,...g.pattern].some(k=>String(k)==="arrows"),"a volley of arrows has a separate call from fireballs and dives");
}
{
 const art=readFileSync("src/quest/secret/apolion.ts","utf8");
 check(/normalize\(normalMatrix\s*\*\s*normal\)/.test(art),"the molten fireball keeps a lit rim at every radius");
 check(art.includes("slerp")&&art.includes("Finger"),"independent wing animation while the dragon attacks on foot");
 const view=readFileSync("src/quest/secret/scene.ts","utf8");
 check(view.includes("sealGate.visible"),"unlit word door waits behind the boss until he leaves");
}

{
 const spells=readFileSync("src/quest/secret/apolion.ts","utf8");
 check(spells.includes("g.aimZ - 1.1") && !spells.includes('k === "arrows" && u < 1.16'),"the arrowheads disappear at the player instead of crossing the lens during a duck");
}

{
 for(const dodge of [false,true]){
   const g=new Game(passPack(),{hero:"girl",gear:()=>1});
   g.phase="fight";g.x=dodge?0:3;g.z=dodge?-4:-1;g.bx=0;g.bz=-8;g.attack="rest";g.beat=.18;g.duration=2.72;
   if(dodge)g.evade("right");
   g.strike();
   for(let n=0;n<54;n++)g.tick(1/60);
   check(g.dragon<100,"one tap on the lit sword must land even "+(dodge?"during recovery from a dodge":"after a sidestep to the edge"));
 }
 check(screen.includes("warningEnded"),"a spent attack call cannot leave the dodge or shield glowing");
}

{
 const g=new Game(passPack(),{hero:"boy",gear:()=>0});
 g.phase="fight";g.attack="fire";g.beat=.99;g.warn=1;g.duration=2;
 g.x=g.aimX=0;g.z=g.aimZ=-3;g.bz=-8;
 g.signal("armor");g.tick(.03);
 check(String(g.feedback?.kind)==="loss"&&g.hp===2,"lost hearts show a red loss instead of sparks for a successful action");
 g.beat=1.99;g.pattern=["rest"];g.signal("armor");g.tick(.1);g.tick(.04);
 check(!g.feedback&&g.text===L.hit,"an old block never floats over a fresh attack call");
 check(readFileSync("src/quest/secret/arms.ts","utf8").includes("clearFace"),"the resting blade leaves the dragon's head visible during dives");
}

// The player must never hear a reward that this stop cannot grant.
{
 const source=(file:string)=>readFileSync("src/quest/secret/"+file,"utf8");
 const play=source("game.ts"),layout=source("Crossing.css");
 const port=new Harbor(),g=new Game(portDeck(),{hero:"boy",gear:()=>0});g.vault=port;
 port.count=9;
 check(/llave.*cofre/i.test(port.goal)&&!port.hasKey,"01 final chest contains the key, before the scroll");
 port.count=2;g.phase="riddle";
 check(!g.instruction.includes("llave")&&/paso/.test(g.instruction),"02 district answers open passage, never give the final key");
 port.device="water";port.replay(g);
 check(calls.at(-1)?.length===1 && !play.includes('say("lleva"'),"03 no assembly of speech from separate words");
 check(!play.includes('next("cache", L.scroll)')&&play.includes("praise"),"04 no duplicate scroll announcement and spaced praise");
 check(screen.includes("v.hinted >= 0 ? b.word.es")&&screen.includes("i === v.notes && v.hinted"),"05 only reveal written answers after help or an error");
 check(new Set(Array.from({length:12},()=>new Harbor(false,false,true).clockLine)).size>1,"06 the clock has more than one recorded target");
 check(clash(SPELLED.get("hola")!,SPELLED.get("adiós")!),"07 waving pictures cannot appear together");
 check(source("scene.ts").includes("harborEye"),"08 every port reveal uses an unobstructed canal sightline");
 check(layout.includes("--chart")&&!screen.includes('"#3c5061"'),"09 readable routes on both maps");
 check(portArt.includes("waterDrop")&&portArt.includes("foamRing"),"10 translucent water drops and surface foam");
 check(source("scene.ts").includes("wyvernScales"),"11 colored relief on the first dragon");
 check(source("towerView.ts").includes("clearMarket"),"12 clear the roof behind each merchant");
 check(screen.includes("sw-journey")&&screen.includes("sw-foe-life"),"13 progress stays separate from monster health");
 check(layout.includes("--pause-bottom"),"14 the scroll has a full gap under pause including the safe area");
 check(layout.includes('grid-template-areas: ". up ." "left hub right" ". down ."'),"15 directional stone cross");
 check(source("arms.ts").includes("clearCenter"),"16 resting weapon leaves a clear sightline across levels");
 check(screen.includes("sw-medal")&&screen.includes("sw-advance"),"17 celebrate and make the next level the primary action");
 const f=fight();f.hp=1;f.dragon=43;f.attack="fire";f.beat=.99;f.warn=1;f.duration=2;f.z=f.aimZ=-3;f.x=f.aimX=0;
 f.tick(.03);const regained=f.dragon;
 for(let i=0;i<160;i++)f.tick(1/60);
 check(regained===63&&f.dragon===63&&f.hp>0&&f.battle,"18 boss regains twenty once, resume in the same fight");
 const route=(v:Harbor)=>Array.from(itinerary,(_,i)=>{v.count=i;return v.objective}).join("");
 check(route(new Harbor(false,false,false,true))!==itinerary&&play.includes('"arrows"'),"19 fifth itinerary and dragon signature differ from previous districts");
 check(screen.includes('preview &&')&&source("../Start.tsx").includes("<Crossing preview"),"20 only the explicit preview offers costume controls");
}

// Check actual words sent to audio, landmark, destination, on-map route,
// interaction and prize against an independent route sheet, on both layouts.
{
 const icons=[["mill","bell","water"],["mountain","diamond","bridge"],["water","clock","star"],["bridge","plate","mirror"]];
 const names=[["al molino","a la campana","a la fuente"],["a la montaña","al cristal","al puente"],["a la fuente","al reloj","a la estrella"],["al puente","al botón","al espejo"]];
 for(const [j,deck] of [portDeck,canyonPack,towerPack,passPack].entries()){
   for(const flip of [false,true]){
     const v=new Harbor(flip,j===1,j===2,j===3);
     const g=new Game(deck(),{hero:"girl",gear:()=>0});
     g.vault=v;g.phase="vault";
     const expected=j<3?"UWANRQLPIOD":flip?"UWANRQPLIOD":"UWARNQLPIOD";
     let matched=true;
     for(const [step,k] of Array.from(expected).entries()){
       v.count=step;
       const d="AQI".indexOf(k),talk=j>=2&&"UNL".includes(k);
       const prize=k==="O"?"key":k==="D"?"scroll":d>=0?(d===0?"passage":"puzzle"):"WRP".includes(k)?"token":"word";
       const icon=d>=0?icons[j][d]:talk?"talk":k==="O"?"key":k==="D"?"exit":"chest";
       v.carrying=d>=0;
       if(v.carrying)v.carriedWord=g.task.word.es;
       const m=v.mission,goal=v.goal;
       g.cue(goal);g.repeat();
       matched &&= m.mark.kind===k && m.prize===prize && m.icon===icon && v.waypoints[0]===m.mark &&
         v.destinations[0]===m.mark && v.highlight(k) && Number.isFinite(v.bearing(m.mark).x) &&
         calls.slice(-2).every(row=>row.length===1&&row[0]===goal) &&
         (d<0 || (g.delivery===true&&goal===m.label&&goal.endsWith(names[j][d]+"."))) &&
         (step!==9||(goal===lines.key&&!v.hasKey)) && (step!==10||(goal===lines.gate&&v.hasKey));
       v.x=m.mark.x;v.z=m.mark.z;
       matched &&= v.close===m.mark&&g.actionIcon===icon;
       if(d>=0){
         g.phase="riddle";matched &&= g.instruction===(d===0?lines.passage:lines.puzzle);g.phase="vault";
       }
       m.mark.done=true;
     }
     check(matched,"goal, prize, live and repeated audio, icon, arrow and map, 11 stops level "+(2+j)+" mirror "+flip);
   }
 }
 check(portArt.includes("v.mission.mark")&&portArt.includes("v.bearing(mark)")&&screen.includes("v.travel(v.mission.mark)")&&screen.includes("g.harbor.mission.icon")&&screen.includes("v.mission.prize"),"map and both compass arrows draw and select the tested destination");
 let end=0;
 check(createHash("sha256").update(readFileSync("public"+routeUrl)).digest("hex").startsWith("d607017a") &&
   routeClips.size===Object.keys(lines).length&&Array.from(routeClips.values()).every(([t,d])=>{const valid=t>=end&&d>.6;end=t+d;return valid}) &&
   Object.values(clockCalls).every(line=>routeClips.has(line)), "the reviewed route audio bank has one distinct clip per sentence and clock target");
 check(deliveryLine(4,"Q","la olla")==="Lleva la olla al reloj."&&deliveryLine(2,"A","leche")==="Lleva la leche al molino."&&
   [...Object.values(lines),...Object.values(prompts)].every(s=>!(/\b(?:al|a) el\b/i.test(s))&&(!/^Lleva /.test(s)||/^Lleva (?:la|el) \S+ (?:al |a (?:la|una ))/.test(s))),"no doubled or missing articles in delivery recordings");
 const pictures=new Map(ALL_WORDS.map(w=>[w.emoji.slice(4),w]));
 const bare=(s:string)=>s.toLowerCase().replace(/^(el|la|los|las|the|a|an|to) /,"").replace(/\s*\(.*?\)/g,"").trim();
 const words=new Map(ALL_WORDS.map(w=>[bare(w.es),w]));
 let count=0;
 const verify=(map:typeof words,a:string,b:string)=>{
   const x=map.get(a),y=map.get(b);
   if(!x||!y)return true; // retired art or a spelling outside this deck
   count++;return clash(x,y)&&clash(y,x);
 };
 check(Object.entries(similar).every(([a,bs])=>bs.every(b=>verify(pictures,a,b)))&&seenPairs.every(([a,b])=>verify(words,bare(a),bare(b)))&&count>100,"both answer orders for "+count+" active recorded look-alikes");
 const old=new Game(portDeck(),{hero:"girl",gear:()=>0});
 old.phase="vault";old.round=1;old.vault=new Harbor();old.vault.destinations[0].done=true;old.vault.count=1;
 const saved=JSON.parse(bookmark(old)!);
 const hello=SPELLED.get("hola")!,bye=SPELLED.get("adiós")!;
 saved.tasks[0]=[hello.id,bye.id,hello.id,SPELLED.get("pan")!.id];
 const resumed=reopen(JSON.stringify(saved),2);
 check(!!resumed&&resumed.lesson.tasks[0].word===hello&&!resumed.lesson.tasks[0].choices.includes(bye),"repair a saved waving pair without losing the answer or the run");
}
{
 let guided=true;
 for(const target of Object.keys(clockCalls).map(Number)){
   const v=new Harbor(false,false,true),g=new Game(towerPack(),{hero:"boy",gear:()=>0});
   g.phase="device";g.age=1;g.lock=0;g.vault=v;v.device="clock";v.targetHour=target;v.count=5;v.pending=v.destinations[0];
   v.hour=(target+11)%12;v.quarter=2;
   v.operate(g,"hint");
   v.operate(g,0);
   guided &&= v.hinted===1 && v.advice===1;
 }
 check(guided,"one hint keeps guiding both clock hands without repeating the whole instruction after every tap");
}
{
 const audio={...pack.audio,busy:true};
 const g=new Game({...sample,audio:audio as Lesson["audio"]},{hero:"boy",gear:()=>0});
 g.phase="cache";g.x=g.scrollX=0;g.z=g.scrollZ=0;g.dz=1;
 for(let i=0;i<56;i++)g.tick(1/60);
 audio.busy=false;g.tick(1/60);
 check(g.foundScroll&&String(g.phase)==="scroll","holding the stick cannot take you past a scroll while its instruction plays");
}
{
 const g=new Game(portDeck(),{hero:"girl",gear:()=>0});
 g.vault=new Harbor();g.phase="vault";g.vault.foe=g.vault.marks.find(m=>m.kind==="G");
 const start=calls.length;
 for(let i=0;i<9;i++){g.cue(L.nice);g.cue(L.warning,true);}
 const heard=calls.slice(start).map(row=>row[0]);
 check(heard.filter(x=>x===L.warning).length===3&&heard.length===6&&
   new Set(heard.filter(x=>x!==L.warning)).size===3,"nine encounters play three varied praise lines and three spoken cautions");
}
{
 const state=new Map<string,string>();
 Object.assign(globalThis,{sessionStorage:{getItem:(k:string)=>state.get(k),setItem:(k:string,x:string)=>state.set(k,x)}});
 let previous=0,good=true;
 for(let i=0;i<40;i++){
   const v=new Harbor(!!(i%2),false,true);
   if(previous)v.targetHour=previous; // force a repeated random draw after a reload
   v.startClock();
   good &&= v.targetHour!==previous&&v.clockLine===clockCalls[v.targetHour]&&((v.targetHour-v.hour+12)%12)<=4;
   previous=v.targetHour;
 }
 Reflect.deleteProperty(globalThis,"sessionStorage");
 check(good,"forty new clock games avoid repeats even when a reload draws the last hour");
}
check(readFileSync("src/quest/secret/Crossing.css","utf8").includes(".sw-foe-life{top:66vh"),"portrait life meter stays below the enemy's face on compact phones");
check(portArt.includes("v.talking && v.close === mark"),"the gold route marker clears the pilgrim's head when talking is in reach");

import {hillPlan,windHint,spin} from "../../src/quest/secret/hill";
const hillPack=()=>({...planAdventure(pool(),()=>newCard(),"salmo",6),audio:pack.audio});
const trails=hillPlan().join("");
check(trails.replace(/[^MGBX]/g,"").length===18&&trails.replace(/[^HV]/g,"").length>=17,"hill supplies cover eighteen encounters");
check(Array.from({length:256},(_,i)=>i).every(mask=>{
 for(let i=0;i<12&&windHint(mask)>=0;i++)mask=spin(mask,windHint(mask));
 return windHint(mask)===-1;
}),"every setting has a way to carry the wind to the flag");
check(screen.includes("g.level < 12 &&")&&screen.includes('g.level<12'),"doors five through eleven offer a tap or Enter to reach the next chapter");
for(const dt of [.061,.05,1/60])for(const flip of [true,false]){
 const detours=dt===1/60;
 const tag="ascent "+flip+" dt "+dt;
 const p=hillPack(),g=new Game(p,{hero:"girl",gear:()=>0}),v=new Harbor(flip,false,false,true,true);
 g.vault=v;g.phase="vault";g.round=1;
 const got=new Set<string>(),seen=new Set<string>(),fights=new Set<number>();
 let saved=true,locked=true;
 for(const [n,k] of [[2,"N"],[5,"L"],[8,"O"]] as const){v.count=n;locked &&= !v.path(v.marks.find(m=>m.kind===k)!).length}
 v.count=0;
 check(locked,tag+" no back door around gate words");
 for(let frame=0;frame<60*650&&g.vault;frame++){
  if(v.device&&g.lock<=0&&g.age>.32){
    seen.add(v.device);
    v.operate(g,"hint");
    const copy=new Game(p,g.outfit);
    reopen(bookmark(g),6)?.resume(copy);
    saved &&= copy.harbor?.device===v.device&&copy.harbor.mask===v.mask&&copy.harbor.stone===v.stone&&copy.harbor.hinted===v.hinted&&copy.feathers===g.feathers;
    v.operate(g,v.hinted);
  }else if(g.puzzle){
    if(g.choosing){got.add(g.clue.word.id);g.choose(g.options.indexOf(g.clue.word));}
  }else if(v.foe){
    fights.add(v.foe.index);
    g.guard=v.enemyTime>1.12&&!v.hit;
    if(!g.guard&&frame%8===0)g.strike();
  }else if(!v.device&&!v.reveal&&!v.exitTime){
    g.guard=false;
    const target=(detours?v.waypoints.find(m=>"JYZ".includes(m.kind)):undefined)??v.destinations[0];
    if(v.close===target&&v.cooldown<=0)g.strike();
    else if(!v.target.length&&v.close!==target&&!v.travel(target))break;
  }
  g.tick(dt);
 }
 if(g.vault)console.log("stalled",v.x,v.z,v.close?.kind,v.target.length,v.picked?.kind,v.objective,v.foe?.kind);
 check(saved&&seen.size===(detours?3:2),tag+" both mechanisms and any side stories resume on the exact hint");
 check(!g.vault&&String(g.phase)==="cache"&&fights.size>=(detours?14:8)&&v.stage===11,tag+" on foot to scroll via "+fights.size+" fights, reached "+v.objective);
 if(detours)check(g.feathers===3&&g.chimes===3&&g.blessing&&v.marks.filter(m=>m.kind==="Y"&&m.done).length===3,tag+" nine secrets can all be visited");
 check(got.size===12&&p.rounds.slice(4).every(r=>got.has(r.word.id)),tag+" fresh player practices all twelve before the door");
}

const summit=playDuel(0,true,hillPack());
check(summit.dragon===0&&summit.cycle>=2,"the chimera yields to a staff and timely responses without any feather");
check(playDuel(8,false,hillPack()).dragon===100,"swinging through the wind is not enough");
for(const n of [0,1,2,3]){
 const g=afterScroll(0,hillPack());
 g.feathers=n;for(let i=0;i<180&&g.phase==="arrive";i++)g.tick(1/60);
 const hp=g.hp;
 for(let j=0;j<142;j++){g.guard=g.beat>.78;g.tick(1/60)}
 check(g.attack==="gale"&&g.hp===hp&&g.dragon===96-4*n,"returned wind under a shield with "+n+" feathers costs "+(4+4*n)+" health");
}
const gardens=readFileSync("src/quest/secret/hillView.ts","utf8");
check(!gardens.includes('getObjectByName("Head")?.add(cap)')&&gardens.includes('actor.body.traverse'),"no oversized prop can cover the eyes during conversations");
check(gardens.includes("planter(edge")&&gardens.includes("planter(b"),"trees have an island under their trunks at the portal and in town");
check(readFileSync("src/quest/secret/scene.ts","utf8").includes("chimeraFrame")&&
  [0,1].every(portrait=>{const angle=Math.atan((3.7-1.57)/3.85)-.15;return angle<(69+portrait*14)*Math.PI/360*.7}),
  "reserve space for the chimera's face underneath the nameplate during a rush");
const hillLayout=readFileSync("src/quest/secret/Crossing.css","utf8");
check(hillLayout.includes("var(--chart) * 26 / 21")&&hillLayout.includes("var(--badge-room)"),"the compass clears both a tall district map and its prize strip");
check(readFileSync("src/quest/secret/scene.ts","utf8").includes("pitch-=chimeraFrame.lift"),"lift the battle view for the lion's raised head under the crown");
for(const flip of [false,true]){
 const g=new Game(hillPack(),{hero:"girl",gear:()=>0});
 const v=new Harbor(flip,false,false,true,true);
 g.phase="vault";g.vault=v;
 const w=v.mission.mark;
 for(let i=0;i<125&&!v.close;i++){
   if(i%9===0)v.travel(w);
   g.tick(.061);
 }
 check(v.close===w,"repeated compass taps still reach the first coffer in under eight seconds "+flip);
}
check(screen.includes("v.width/v.map.length")&&hillLayout.includes("var(--plan-ratio)"),"size opened maps by their real row and column counts in both orientations");
check(gardens.includes("rotor.rotation.y")&&gardens.includes("rotor.position.z"),"mill blades face the walker from either entrance");
check(screen.includes("g.actionIcon")&&screen.includes("g.harbor?.hill&&g.harbor.close"),"the cue for an optional mill or feather matches its action button");
check(readFileSync("src/quest/secret/arms.ts","utf8").includes("g.level>=5&&g.battle"),"later guardians retain the clear resting pose with a staff as well as a sword");

for(const flip of [true,false]){
  const v=new Harbor(flip,false,false,true,true),g=new Game(hillPack(),{hero:"boy",gear:()=>0});
  g.vault=v;g.phase="vault";v.count=11;
  const items=v.marks.filter(m=>"HV".includes(m.kind));
  check(items.length>=17 && items.every(m=>{
    const path=v.path(m);if(!path.length)return false;
    g.hp=1;v.x=m.x;v.z=m.z+1.3;v.yaw=0;v.cooldown=0;v.picked=m;
    v.act(g);
    return m.done&&g.hp===2;
  }),"every vase and crate has a reachable heart on the hill "+flip);
}
check(readFileSync("src/quest/QuestApp.tsx","utf8").includes("Chimera"),"the level six model has a settings credit");
check(!readFileSync("src/quest/secret/scene.ts","utf8").includes('p==="flee"?"Death"'),"the chimera escapes the palace after the last blow");

import {Hollow,bloom,blossomHint,hollowPlan} from "../../src/quest/secret/hollow";
const valleyPack=()=>({...planAdventure(pool(),()=>newCard(),"salmo",7),audio:pack.audio});
const coast=hollowPlan().join("");
check(coast.replace(/[^BMGX]/g,"").length===24&&coast.replace(/[^HV]/g,"").length===24,"the lake balances 24 encounters with 24 breakables");
check(Array.from({length:32},(_,mask)=>{
 for(let i=0;i<5&&mask!==31;i++)mask=bloom(mask,blossomHint(mask));
 return mask===31;
}).every(Boolean),"all five lights can be lit from every arrangement");
for(const order of ["abc","acb","bac","bca","cab","cba"])for(const flip of [true,false]){
 const p=valleyPack(),g=new Game(p,{hero:"girl",gear:()=>0}),v=new Hollow(flip);
 g.vault=v;g.phase="vault";g.round=1;
 const tag="moon lake "+order+" "+flip;
 const detour=order==="bca", queue=(detour?"eYYYJJJZZZf":"")+order+"OD";
 const got=new Set<string>(),fights=new Set<number>();
 let saved=true,misses=0,invoked=0;
 check(v.destinations.length===3&&v.destinations.every(m=>v.path(m).length)&&!v.path(v.exit).length,tag+" all islands accessible, exit sealed");
 for(let frame=0;frame<32000&&g.vault;frame++){
  if(v.device&&g.lock<=0&&g.age>.32){
    if(!v.blossom&&!v.circuit&&v.device!=="visit"){
      const b=v.board(p);got.add(b.word.id);
      if(misses===0){v.operate(g,(b.choices.indexOf(b.word)+1)%3);misses++;continue}
    }
    v.operate(g,"hint");
    const copy=new Game(p,g.outfit);
    reopen(bookmark(g),7)?.resume(copy);
    saved &&= copy.hollow?.device===v.device&&copy.hollow.hinted===v.hinted&&copy.hollow.mask===v.mask&&String(copy.hollow.lights)===String(v.lights)&&copy.hollow.companion===v.companion&&copy.feathers===g.feathers;
    invoked++;
    v.operate(g,v.hinted);
  }else if(v.foe){
    fights.add(v.foe.index);
    g.guard=v.enemyTime>1.12&&!v.hit;
    if(!g.guard&&frame%7===0)g.strike();
  }else if(!v.device&&!v.exitTime){
    g.guard=false;
    const target=Array.from(queue,k=>v.marks.find(m=>!m.done&&m.kind===k)).find(Boolean)!;
    if(v.close===target&&v.cooldown<=0)g.strike();
    else if(!v.target.length&&v.close!==target&&!v.travel(target))break;
  }
  g.tick(flip?.05:1/60);
 }
 if(g.vault)console.log("stuck",tag,v.x,v.z,v.close?.kind,v.target.length,v.picked?.kind,v.objective,v.foe?.kind,v.device,v.count);
 check(saved&&invoked>16,tag+" resume inside every mechanism");
 check(!g.vault&&String(g.phase)==="cache"&&v.count===13&&got.size===13&&p.rounds.slice(4).every(b=>got.has(b.word.id)),tag+" all door words practiced before scroll, "+fights.size+" encounters");
 if(detour)check(g.chimes===3&&g.feathers===3&&v.companion==="f"&&g.blessing,tag+" recruit both friends and raid all secret sites");
}
check(playDuel(0,true,valleyPack()).dragon===0,"shield and staff can defeat the wolf");
check(playDuel(8,false,valleyPack()).dragon===100,"sword mashing cannot defeat the wolf");
for(const n of [0,1,2,3]){
 const g=afterScroll(0,valleyPack());
 g.feathers=n;for(let i=0;i<180&&g.phase==="arrive";i++)g.tick(1/60);
 const hp=g.hp;
 for(let j=0;j<142;j++){g.guard=g.beat>.78;g.tick(1/60)}
 check(g.attack==="howl"&&g.hp===hp&&g.dragon===95-5*n,"return the howl with "+n+" embers");
}

for(const flip of [false,true]){
 const v=new Hollow(flip);
 const unreachable=v.marks.filter(m=>!"OD".includes(m.kind)&&m.z>=7*tile&&!v.path(m).length || m.z<7*tile&&Math.abs(m.x/tile-10)>3&&!v.path(m).length);
 check(!unreachable.length,"no supply cuts off a pilgrim, encounter or secret "+unreachable.map(m=>m.kind+m.index));
}
check(readFileSync("src/quest/secret/hollowView.ts","utf8").includes("stone.wrapS = stone.wrapT = T.RepeatWrapping"),"lake paving repeats outside the texture origin");

// The prepared wolf measures 1.95 standing and 2.25 at the top of a pounce.
// Its deformed bounds before the first skeleton update are not a scale reference.
check(readFileSync("src/quest/secret/scene.ts","utf8").includes("dragon.body.scale.setScalar(wolfFrame.scale)")&&
 [0,1].every(portrait=>Math.atan((2.25*2.16-1.57)/(7.08+.84-.64-1.11*2.16))<.227+(72+portrait*14)*Math.PI/360*.68),"every wolf attack fits under the health ribbon");


import {waterways} from "../../src/quest/secret/hollow";
check(hillLayout.includes(".sw-valley .sw-faces,.sw .sw-byline")&&hillLayout.includes("object-position:50% 0"),"keep a tall pilgrim's eyes inside a circular portrait");
check(screen.includes("v instanceof Hollow&&v.highlight(k)?")&&screen.includes('fill="#13223e"'),"give each bright lake instrument a dark map backing");
check(readFileSync("src/quest/secret/hollowView.ts","utf8").includes("landmarkReach")&&
 [3,17].every(x=>Math.hypot(x-10,17-20)*tile<52)&&11*tile<52,"all landmarks remain visible from the arrival deck in light mode");
for(const flip of [false,true]){
 const v=new Hollow(flip),g=new Game(valleyPack(),{hero:"girl",gear:()=>0});
 g.vault=v;g.phase="vault";g.round=1;
 check(waterways.every((row,i)=>row.every(([x,z],j)=>{
   v.lights[i]=j;
   const px=(flip?20-x:x)*tile;
   if(v.floor(px,z*tile))return false;
   v.lights[i]++;return v.floor(px,z*tile);
 })), "each of twelve words adds an actual walking surface "+flip);
 v.count=12;
 check(v.marks.filter(m=>"HV".includes(m.kind)).every(m=>{
   g.hp=1;v.x=m.x;v.z=m.z+1.3;v.yaw=0;v.cooldown=0;v.picked=m;
   v.act(g);
   return g.hp===2&&m.done;
 }),"all 24 lake supplies heal under a wooden staff "+flip);
 const escorts=v.marks.filter(m=>"ef".includes(m.kind));
 for(const m of escorts){v.x=m.x;v.z=m.z+1.2;v.cooldown=0;v.act(g)}
 const was=v.companion;v.switchPartner(g);
 check(escorts.length===2&&v.companion!==was&&v.found.size>=30,"both allies stay available after changing the active partner "+flip);
}

import {Fair,twist,moveHint,fairPlan,greeting,bridges} from "../../src/quest/secret/fair";
import {fairLines} from "../../src/quest/secret/fairLines";
const fairPack=()=>({...planAdventure(pool(),()=>newCard(),"mateo",8),audio:pack.audio});
const market=fairPlan().join("");
check(market.replace(/[^BMGX]/g,"").length===28&&market.replace(/[^HV]/g,"").length===28&&market.split("C").length===8,"market has 28 creatures, 28 breakables and seven heart chests");
const missingCuts=[...Object.values(fairLines),...Object.values(greeting)].filter(t=>!castClips.has(t)&&!womanCut(t)&&(!recordings[t]||!readFileSync("public/voice-clips/"+recordings[t]).length));
check(!missingCuts.length,"all market voices exist "+missingCuts.join(","));
for(const wind of [false,true]){
 let states=0;
 check(Array.from({length:27},(_,i)=>{
 let t=[i%3,Math.floor(i/3)%3,Math.floor(i/9)];
 if(wind?(t[0]+t[1]+t[2])%3!==0:new Set(t).size!==3)return true;
 states++;
 for(let n=0;n<6;n++){
 const hint=moveHint(t,wind);
 if(hint<0)return hint===-1&&t.join("")===(wind?"000":"012");
 t=twist(t,hint,wind);
 }
 return false;
 }).every(Boolean)&&states===(wind?9:6),"one press at a time from every possible "+(wind?"wind":"rail")+" setting");
}
for(const flip of [true,false])for(const order of ["abcd","bcda","cdab","dabc","bdac"]){
 const p=fairPack(),g=new Game(p,{hero:"girl",gear:()=>0}),v=new Fair(flip,p);
 g.vault=v;g.phase="vault";g.round=1;
 const tag="fair "+order+" "+flip,detour=order==="bdac";
 const queue=(detour?"eZJZhZpfmnJJ":"")+order+"OD";
 const got=new Set<string>(),fights=new Set<number>();
 let saved=true,misses=0,invoked=0;
 const lost=v.marks.filter(m=>!(m.z<5*tile&&Math.abs(m.x-10*tile)<2*tile)&&!v.path(m).length);
 check(!lost.length&&!v.path(v.exit).length,tag+" visit every optional stop before the key "+lost.map(m=>m.kind+m.index));
 for(let frame=0;frame<38000&&g.vault;frame++){
  if(v.device&&g.lock<=0&&g.age>.32){
    v.operate(g,0);
  }else if(v.foe){
    fights.add(v.foe.index);
    g.guard=v.enemyTime>1.12&&!v.hit;
    if(!g.guard&&frame%7===0)g.strike();
  }else if(v.trial){
    if(v.trial.ready||v.trial.step==="choice")g.strike();
  }else if(!v.device&&!v.exitTime&&!v.target.length&&v.cooldown<=0){
    g.guard=false;
    const target=v.active>=0?v.mission.mark:Array.from(queue,k=>v.marks.find(m=>!m.done&&m.kind===k)).find(Boolean)!;
    if(v.active>=0){
      if(!v.mechanism){
        got.add(v.order.word.id);
        if(!misses){const wrong=v.tools.find(m=>m!==target)!;v.select(g,wrong);misses++;continue}
      }
      const copy=new Game(p,g.outfit);reopen(bookmark(g),8)?.resume(copy);
      saved &&= !!copy.fair&&copy.fair.active===v.active&&String(copy.fair.rails)===String(v.rails)&&String(copy.fair.wind)===String(v.wind)&&String(copy.fair.doneJobs)===String(v.doneJobs)&&copy.fair.purse===v.purse&&copy.fair.miss===v.miss;
      invoked++;
      v.guide(g);
    }else if(v.close===target)g.strike();
    else if(!v.travel(target))break;
  }
  g.tick(flip?.05:1/60);
 }
 if(g.vault)console.log("stuck",tag,v.x,v.z,v.close?.kind,v.target.length,v.picked?.kind,v.objective,v.foe?.kind,v.device,v.count,v.purse);
 check(saved&&invoked>=18,tag+" saves every mechanism, price and job");
 check(!g.vault&&String(g.phase)==="cache"&&v.count===14&&got.size===14&&p.rounds.slice(4).every(b=>got.has(b.word.id)),tag+" all door words practiced before scroll, "+fights.size+" encounters");
 if(detour)check(g.chimes===3&&g.feathers===3&&v.strong&&v.bought("m")&&v.bought("f")&&v.deposit<0,tag+" optional shops and all secret sites");
}
check(playDuel(0,true,fairPack()).dragon===0,"staff defeats the worm");
check(playDuel(8,false,fairPack()).dragon===100,"mashing fails against the worm");

import {pads as fairPads,squares as fairSquares} from "../../src/quest/secret/fair";
const standsSource=readFileSync("src/quest/secret/fairView.ts","utf8");
check(standsSource.includes("signRadius")&&standsSource.includes("framing")&&standsSource.includes("m.kind !== v.region"),"a working vendor yields the view and every sign stays within its viewing cone");
check(fairSquares.every(([x,z])=>fairPads.every(([a,b])=>b<0&&"rstuvwxyz123".includes(fairPlan()[z+b][x+a]))),"all three stands are ahead of each counter");
for(const flip of [true,false]){
 const p=fairPack(),v=new Fair(flip,p);
 check(bridges.every((row,i)=>row.every(([a,b])=>{
 const x=(flip?20-a:a)*tile;v.doneJobs[i]=0;
 if(v.floor(x,b*tile))return false;
 v.doneJobs[i]=i<2?4:3;
 return v.floor(x,b*tile);
 })),"each merchant finishes a different bridge "+flip);
}


for(const k of "mfnphe"){
 const p=fairPack(),v=new Fair(false,p),g=new Game(p,{hero:"boy",gear:()=>0});
 g.vault=v;g.phase="vault";g.round=1;
 const m=v.marks.find(m=>m.kind===k)!;
 v.x=m.x;v.z=m.z+1.8;
 v.act(g);g.age=1;g.lock=0;
 const price=v.price;
 if(v.bargaining){
   v.haggle(g,(v.bid+1)%3);
   check(v.notes===0&&v.purse===2,k+" missed discount is free");
   let recover=true;
   for(let n=0;n<3;n++){
    g.lock=0;v.haggle(g,v.bid);
    const back=new Game(p,g.outfit);
    reopen(bookmark(g),8)?.resume(back);
    recover &&= back.fair?.visitor===k&&back.fair?.price===v.price&&back.fair?.notes===n+1;
   }
   check(recover&&price===v.price+2,k+" all three bids and the new price survive reopening");
 }
 g.lock=0;
 const fee=v.price;
 v.operate(g,1);
 check(!m.done&&v.purse===2&&!v.device,k+" can leave and return without charge");
 v.cooldown=0;v.act(g);g.age=1;g.lock=0;
 v.purse=0;
 if(price>0){
 v.operate(g,0);
 check(!m.done&&v.purse===0&&v.device==="trade",k+" prevents overdraft");
 }
 v.purse=12;v.operate(g,0);v.operate(g,0);
 check(m.done&&v.purse===12-price&&fee<=price&&(!v.device),k+" double tap buys only once");
}


for(const flip of [false,true]){
 const p=fairPack(),v=new Fair(flip,p),g=new Game(p,{hero:"boy",gear:()=>0});
 g.vault=v;g.phase="vault";g.round=1;
 const at=(k:string)=>v.marks.find(m=>m.kind===k)!;
 check(!v.launch(g,at("b")),"finish a balloon before a flight "+flip);
 v.count=v.doneJobs[0]=4;at("a").done=true;
 check(!v.launch(g,at("D"))&&!v.launch(g,at("O")),"flight cannot skip the key or use an arbitrary landing spot "+flip);
 for(const k of "bcd"){
   const before=[v.x,v.z,v.purse];
   check(v.launch(g,at(k))&&!v.launch(g,at(k))&&!v.travel(at("p")),"one ride at a time to "+k+" "+flip);
   for(let i=0;i<31;i++)g.tick(.05);
   const restore=new Game(p,g.outfit);reopen(bookmark(g),8)?.resume(restore);
   check(!!restore.fair&&restore.fair.count===4&&restore.fair.canFly&&String(before)===String([restore.fair.x,restore.fair.z,restore.fair.purse]),"reopening in flight keeps the last safe floor "+k+" "+flip);
   for(let i=0;i<66;i++)g.tick(.05);
   check(!v.flight&&v.close===at(k)&&v.floor(v.x,v.z)&&v.purse===before[2],"safe arrival and no unearned tokens "+k+" "+flip);
 }
}

check(screen.includes("{g.moving && !g.river?.rescue && !g.fair?.flight && (")&&hillLayout.includes(".sw[data-stall][data-gearbox] .sw-turn")&&hillLayout.includes('.sw[data-stall][data-level="8"] .sw-compass'),"flight stows the walking controls, portrait steering clears the gears and the left stall is tappable");

check(!standsSource.includes("hat.visible = j >= 0;")&&!readFileSync("src/quest/secret/trialView.ts","utf8").includes("faithful.hat.visible=true"),"no disconnected cap above Fiel in either appearance");
for (const flip of [false,true]) {
 const lesson=fairPack(),g=new Game(lesson,{hero:flip?"boy":"girl",gear:()=>0}),v=new Fair(flip,lesson);
 g.vault=v;g.round=1;g.phase="vault";v.active=v.pin=1;v.count=v.doneJobs[1]=3;v.rails=[0,1,2];
 const final=v.mission.mark;
 v.x=final.x;v.z=final.z+1.72;v.act(g);
 check(g.pendant&&v.trial?.step==="gift"&&v.bought("b")&&!v.canFly,"Faithful stays to help after the fourth delivery "+flip);
 if(!v.trial)continue;
 const seen=new Set<string>();
 const hp=g.hp;
 let recovered=true;
 for(let i=0;i<500&&v.trial;i++){
   const t=v.trial;
   if(!seen.has(t.step)){
     seen.add(t.step);
     const copy=new Game(lesson,g.outfit);
     reopen(bookmark(g),8)?.resume(copy);
     recovered &&= copy.fair?.trial?.step===t.step&&copy.text===g.text&&copy.pendant===true&&copy.fair?.count===4;
     g.pause(true);const was=t.age;g.tick(.5);g.strike();recovered &&= t.age===was;
     g.pause(false);
   }
   if(t.step==="choice"&&t.age>=1.4)t.choose(g,flip?"book":"crown");
   if(t.ready)g.strike();
   g.tick(.05);
 }
 check([...seen].join(" ")===(flip?"gift offer choice truth arrest warning run":"gift offer choice trap truth arrest warning run"),"Fair rejects truth before Hope leads the escape "+flip);
 check(g.hp===hp+Number(flip),"the book adds a heart, the crown never costs one "+flip);
 check(recovered,"pause and reload on each line preserve the speaker and gift "+flip);
 check(!v.trial&&v.floor(v.x,v.z)&&v.count===4&&!v.hasKey&&v.purse===3&&v.path(v.mission.mark).length>0,"safe landing keeps the route and cannot duplicate rewards "+flip);
}
{
 const g=afterScroll(0,fairPack());g.pendant=true;
 for(let n=0;n<200&&g.phase==="arrive";n++)g.tick(.02);
 const hp=g.hp;
 for(let n=0;n<135;n++)g.tick(.02);
 check(!g.pendant&&g.hp===hp&&!g.earnedOpening&&g.dragon===100,"Fiel can absorb one missed blast without winning a counter or a lock");
 const copy=new Game(g.pack,g.outfit);reopen(bookmark(g),8)?.resume(copy);
 check(copy.phase==="fight"&&!copy.pendant,"reloading after the save cannot renew Fiel's gift");
}

import { trialCamera,trialItem,uniforms } from "../../src/quest/secret/trialView";
import { GLTFLoader as FairLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder as fairDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
{
  // Keep the original vertex layout, skin and morphs. The soldiers replace
  // the textures, so this check doesn't need a browser image decoder.
  const bytes = readFileSync("src-art/secret/ready/heroes/armor.glb");
  const armor = await new FairLoader().setMeshoptDecoder(fairDecoder)
    .register(() => ({name:"unpainted",loadMaterial:async () => new Three.MeshStandardMaterial()}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  const parts = (body: Three.Group) => {
    const result: Three.SkinnedMesh[] = [];
    body.traverse(part => { if(part instanceof Three.SkinnedMesh)result.push(part); });
    return result;
  };
  const guard = uniforms(armor);
  const original = parts(armor.scene), joined = parts(guard.scene);
  const count = (list: Three.SkinnedMesh[]) => list.reduce((sum,p) => sum + p.geometry.attributes.position.count, 0);
  check(joined.length<=8 && !joined.some(p=>p.name==="Sword") &&
    count(joined)===count(original.filter(p=>p.name!=="Sword")) && original.length===30,
    "the fair guard keeps every unarmed vertex in at most eight skinned draws without changing the player");
  const pose = (model: typeof armor) => {
    const mixer=new Three.AnimationMixer(model.scene);
    mixer.clipAction(model.animations.find(a=>a.name==="Walk")!).play();
    mixer.update(.32);
    model.scene.updateMatrixWorld(true);
    const box=new Three.Box3();
    for(const piece of parts(model.scene)){
      if(piece.name==="Sword")continue;
      piece.computeBoundingBox();
      box.union(piece.boundingBox!.clone().applyMatrix4(piece.matrixWorld));
    }
    return box;
  };
  const expected=pose(armor), actual=pose(guard);
  check(expected.min.distanceTo(actual.min)<.002 && expected.max.distanceTo(actual.max)<.002,
    "the walking guard retains the fitted armor silhouette to within two millimeters");
}

import { Trial as FairTrial } from "../../src/quest/secret/trial";
{
  const lesson=fairPack(), g=new Game(lesson,{hero:"boy",gear:()=>0}),v=new Fair(false,lesson);
  const t=new FairTrial();
  g.vault=v; g.phase="vault"; v.trial=t; t.step="choice"; t.age=4;
  const binding=setup(g,()=>{},()=>{});
  const replay=Object.assign(new Event("keydown",{cancelable:true}),{code:"Enter"});
  Object.defineProperty(replay,"target",{value:{tagName:"BUTTON"}});
  window.dispatchEvent(replay);
  check(!replay.defaultPrevented && t.step==="choice","keyboard replay cannot spend the fair choice");
  binding.close();
  t.step="choice"; t.age=4;
  for (const aspect of [375/812,320/454,667/331,740/304]){
    const view=trialCamera(t,aspect), lens=new Three.PerspectiveCamera(view.fov,aspect,.1,100);
    lens.position.set(view.x,view.y,view.z);
    lens.rotation.set(-view.pitch,view.yaw,0,"YXZ");
    lens.updateMatrixWorld();
    const ray=new Three.Raycaster();
    check([-1,1].every(side=>{
      const rim=new Three.Vector3(side*1.14,.93,-244+1.02).project(lens);
      const center=new Three.Vector3(side*.62,.94,-244+.65).project(lens);
      ray.setFromCamera(new Three.Vector2(center.x,center.y),lens);
      return Math.abs(rim.x)<.97 && trialItem(ray.ray)===(side>0?"book":"crown");
    }),"the full crown and open book fit with separate touch targets at aspect "+aspect.toFixed(2));
  }
}

import { Ravine, sections, helpLamp, toggle, danger, host } from "../../src/quest/secret/ravine";
import { powers9 } from "../../src/quest/secret/ravineLines";
const gorgePack = () => ({ ...planAdventure(pool(), () => newCard(), "efesios", 9), audio: pack.audio });
for (const flip of [false, true]) {
  const p = gorgePack(),
    v = new Ravine(flip, p),
    g = new Game(p, { hero: flip ? "girl" : "boy", gear: () => (flip ? 0 : 7) });
  g.vault = v;
  g.phase = "vault";
  g.round = 1;
  const tags = (k: string) => v.marks.filter((m) => k.includes(m.kind)),
    tag = "shadow " + flip + " ";
  check(
    v.stages.length === 15 &&
      new Set(v.stages.map((s) => s.word.es)).size === 15 &&
      v.stages.every((s) => s.choices.every((w) => powers9.includes(w.es))),
    tag + "fifteen physical powers",
  );
  check(
    tags(danger).length >= 24 &&
      tags("W").length === 6 &&
      tags("Z").length === 12 &&
      v.marks.filter((m) => host(m)).length === 15,
    tag + "enemies, hidden roads, caches and pilgrims",
  );
  const fights = new Set<number>();
  let saved = true,
    t = 0,
    rest = 0;
  for (let i = 0; i < 46000 && g.vault; i++) {
    if (v.foe) {
      fights.add(v.foe.index);
      g.guard = v.enemyTime > 1.12 && !v.hit;
      if (!g.guard && i % 7 === 0) g.strike();
    } else if (!v.exitTime && !v.target.length && v.cooldown <= 0) {
      g.guard = false;
      if (v.atFire) {
        if (!v.count && !v.miss) v.learn(g, (v.pick + 1) % 3);
        else v.learn(g, v.pick);
        const copy = new Game(p, g.outfit);
        reopen(bookmark(g), 9)?.resume(copy);
        if (!copy.ravine || JSON.stringify(v.snapshot()) !== JSON.stringify(copy.ravine.snapshot()))
          saved = false;
      } else if (v.doorReady) g.strike();
      else v.guide(g);
    }
    const dt = flip ? 0.05 : 1 / 60;
    g.tick(dt);
    t += dt;
    if (v.asleep > 0) rest += dt;
  }
  if (g.vault)
    console.log(
      "stuck",
      tag,
      v.x,
      v.z,
      v.close?.kind,
      v.target.length,
      v.picked?.kind,
      v.objective,
      v.foe?.kind,
      v.count,
      v.coins,
      v.atFire,
      v.sector,
      g.hp,
      v.cooldown,
      v.gate.z,
    );
  check(saved, tag + "all gates and half-lit braziers survive closure");
  check(
    !g.vault && String(g.phase) === "cache" && v.count === sections && t - rest >= 300,
    tag +
      "road to scroll " +
      Math.round(t) +
      "s, " +
      fights.size +
      " encounters, " +
      rest.toFixed(1) +
      "s recovering",
  );
}
for (let n = 0; n < 7; n++) {
  let state = n;
  for (let j = 0; j < 3 && state !== 7; j++) state = toggle(state, helpLamp(state));
  check(state === 7, "linked fires can always recover from " + n);
}

import { patron as guides9 } from "../../src/quest/secret/pass";
import { N as nightLines } from "../../src/quest/secret/ravineLines";
const nightHUD = readFileSync("src/quest/secret/Crossing.tsx", "utf8");
check(
  !!guides9[8] &&
    readFileSync("public/hero/cast/" + guides9[8] + ".webp").length > 0 &&
    nightHUD.includes("F.welcome,N.guide") &&
    nightHUD.includes('"VIII","IX"'),
  "the ninth portal has a real guide, introduction and victory medal",
);
check(
  readFileSync("src/quest/secret/Crossing.css", "utf8").includes(".sw .sw-nightmap small svg{width:1em"),
  "night map loot icon wins specificity over drawing sizes",
);
check(
  /\?\s*"la lámpara"\s*:\s*"unlit"/.test(readFileSync("src/quest/secret/ravineView.ts", "utf8")),
  "an extinguished lamp must use a visibly dark model",
);
check(
  Object.values(nightLines).every(
    (t) => recordings[t] && readFileSync("public/voice-clips/" + recordings[t]).length > 0,
  ),
  "all ravine phrases exist",
);
for (const flip of [true, false]) {
  const p = gorgePack(),
    v = new Ravine(flip, p),
    g = new Game(p, { hero: "boy", gear: () => 0 });
  g.vault = v;
  g.phase = "vault";
  g.round = 1;
  const exposed = new Set<number>();
  let traps = 0,
    shops = 0,
    offers = true;
  for (let i = 0; i < 37500 && g.vault; i++) {
    if (v.foe) {
      g.guard = v.enemyTime > 1.12 && !v.hit;
      if (!g.guard && i % 7 === 0) g.strike();
    } else if (v.trade) {
      const m = v.trade,
        price = host(m)!.cost,
        copy = new Game(p, g.outfit);
      reopen(bookmark(g), 9)?.resume(copy);
      offers &&= copy.ravine?.trade?.kind === m.kind;
      if (v.coins < price) {
        v.bargain(g, true);
        offers &&= !!v.trade;
        v.bargain(g, false);
        m.done = true;
      } else {
        const before = v.coins;
        v.bargain(g, true);
        offers &&= v.coins === before - price;
        if ("mhpn".includes(m.kind)) traps++;
        else shops++;
      }
    } else if (!v.target.length && !v.exitTime && v.cooldown <= 0) {
      g.guard = false;
      const nearby = v.routeMarks[Math.min(14, v.count)];
      const m =
        nearby.find((x) => !x.done && !!host(x)) ??
        nearby.find((x) => !x.done && x.kind === "W") ??
        nearby.find((x) => !x.done && x.kind === "Z");
      if (m) {
        if (v.close === m) {
          if (m.kind === "W") {
            const hidden = nearby.find((o) => o.kind === "Z")!;
            if (!v.path(hidden).length && v.hidden(hidden.x, hidden.z)) exposed.add(m.index);
          }
          g.strike();
        } else if (!v.travel(m)) break;
      } else if (v.atFire) v.learn(g, v.pick);
      else if (v.doorReady) g.strike();
      else v.guide(g);
    }
    g.tick(0.05);
  }
  if (g.vault)
    console.log(
      "stuck",
      v.count,
      v.sector,
      v.close?.kind,
      v.target.length,
      v.x,
      v.z,
      v.trade?.kind,
      v.foe?.kind,
      g.hp,
      v.secrets,
      exposed.size,
    );
  check(
    v.secrets === 12 && exposed.size === 6 && g.feathers === 3 && !g.vault,
    "walk all six concealed paths, both optional areas and all twelve caches " + flip,
  );
  check(
    offers && shops >= 5 && traps >= 7,
    "prices, closed deals, refusals and honest help " +
      flip +
      " accepted " +
      traps +
      " lies, " +
      shops +
      " friends",
  );
}
for (const gear of [0, 7]) {
  const p = gorgePack(),
    g = new Game(p, { hero: "girl", gear: () => gear });
  g.z = 0.3;
  g.phase = "scroll";
  g.start();
  let miss = false,
    restored = false,
    turned = false,
    handled = false,
    lastBeat = 0;
  const moves = new Set<string>();
  for (let i = 0; i < 16800 && String(g.phase) !== "win"; i++) {
    const phase = String(g.phase);
    if (phase === "fight") {
      if (g.beat < lastBeat) handled = false;
      lastBeat = g.beat;
      const respond = g.attack !== "rest" && g.counter <= 0;
      moves.add(g.attack);
      g.guard = respond && g.attack === "fire" && g.beat > 0.65;
      if (respond && !handled && g.beat > 0.84) {
        handled = true;
        if (g.attack === "tail") g.evade("up");
        if (g.attack === "bite" || g.attack === "arrows") g.evade("down");
        if (g.attack === "bomb" || g.attack === "charge") g.evade(g.x > 0 ? "left" : "right");
      }
      if (!respond && i % 9 === 0) g.strike();
      if (g.promise && !turned) {
        turned = g.wounds === 0;
        const back = new Game(p, g.outfit);
        reopen(bookmark(g), 9)?.resume(back);
        restored = back.promise && back.dragon === g.dragon;
      }
    } else if (phase === "question" && g.choosing) {
      const k = g.pack.pictures.indexOf(g.pack.solution);
      if (!miss) {
        g.choose((k + 1) % 3);
        miss = true;
      } else {
        g.wounds = 7;
        g.choose(k);
      }
    } else if ((phase === "challenge" || phase === "door") && g.choosing)
      g.choose(g.options.indexOf(g.clue.word));
    else if (phase === "finish" || phase === "gate") g.strike();
    g.tick(1 / 60);
  }
  if (String(g.phase) !== "win")
    console.log(
      "stuck dragon",
      gear,
      g.phase,
      g.dragon,
      g.hp,
      g.cycle,
      g.attack,
      g.order.length,
      g.z,
      g.promise,
    );
  check(
    miss && turned && restored && moves.size >= 7,
    "a missed promise, six attacks, healing and resuming the second half " + gear,
  );
  check(String(g.phase) === "win", "from the Ephesians scroll to the fifteenth lock " + gear);
}
for (const leap of [true, false]) {
  const p = gorgePack(),
    v = new Ravine(false, p),
    g = new Game(p, { hero: "boy", gear: () => 7 });
  g.vault = v;
  g.phase = "vault";
  g.round = 1;
  const spike = v.marks.find((m) => m.kind === "T")!;
  v.x = spike.x;
  v.z = spike.z + 2;
  const hp = g.hp;
  g.tick(0.05);
  check(v.ambush && g.text === "¡Salta!", "the warning comes before the spike " + leap);
  if (leap) g.evade("up");
  for (let j = 0; j < 30; j++) g.tick(0.05);
  check(
    g.hp === hp - Number(!leap),
    "a single jump as soon as the trap calls protects, standing still costs a heart " + leap,
  );
}
const nightArt = readFileSync("src/quest/secret/ravineView.ts", "utf8");
check(
  nightArt.includes("uv.setY") && nightArt.includes("sky.geometry"),
  "the tall sky never stretches the top row into curtains above the dragon",
);
for (const flip of [true, false]) {
  const p = gorgePack(),
    v = new Ravine(flip, p),
    g = new Game(p, { hero: "boy", gear: () => 7 });
  g.vault = v;
  g.phase = "vault";
  const words = new Set<string>();
  let activations = 0;
  for (const w of powers9) {
    v.lastWord = w;
    v.charged = true;
    words.add(v.power);
    g.hp = 1;
    v.haste = v.hintTime = 0;
    v.ward = v.kindled = false;
    const before = v.coins,
      stored = v.marks.filter((m) => m.kind === "W" && m.done).length;
    v.invoke(g);
    if (
      !v.charged &&
      (v.ward ||
        v.kindled ||
        v.haste ||
        v.hintTime ||
        g.hp !== 1 ||
        v.coins > before ||
        stored < v.marks.filter((m) => m.kind === "W" && m.done).length)
    )
      activations++;
  }
  check(
    activations === powers9.length && words.size === 6,
    "every possible card has a usable second effect " + flip,
  );
  const limit = (v.start.z - v.exit.z) / (3.58 * 1.24 * (1 + 0.42 * 0.3));
  check(
    limit > 300 && v.speed <= 1.24,
    "even straight ahead at constant maximum haste takes at least " +
      Math.floor(limit) +
      "s before the valley " +
      flip,
  );
}

import { Castle } from "../../src/quest/secret/castle";
import { nextPart, strikes, benchFor, fitsBench, adjust } from "../../src/quest/secret/mechanisms";
import { K } from "../../src/quest/secret/castleLines";
check(
  [...Object.values(K),...strikes].every(
    (t) => recordings[t] && readFileSync("public/voice-clips/" + recordings[t]).length > 0,
  ),
  "all castle cues have a whole Mexican take",
);
const keepPack = () => ({ ...planAdventure(pool(), () => newCard(), "salmo", 10), audio: pack.audio });
for (const flip of [false, true]) {
  const p = keepPack(),
    g = new Game(p, { hero: "boy", gear: () => 0 }),
    v = new Castle(flip, p),
    tag = "Castle " + flip + " ";
  g.phase = "vault";
  g.vault = v;
  g.round = 1;
  const tags = (k: string) => v.marks.filter((m) => k.includes(m.kind));
  check(
    tags("GBX").length >= 30 &&
      tags("Z").length === 12 &&
      tags("W").length === 8 &&
      tags("HVRJL").length >= 65,
    tag + "population, concealed cells and supplies",
  );
  check(
    v.stages.length === 16 &&
      new Set(v.stages.map((b) => b.word.es)).size === 16 &&
      v.stages.every((b) => b.choices.every((w) => powers9.includes(w.es))) &&
      p.solution.es === "la lámpara",
    tag + "physical lesson and Psalm",
  );
  let saved = true,
    t = 0,
    miss = false,
    locks = 0,
    trades = 0,
    doors = 0,
    revived = 0,
    points = 0;
  const mobs = new Set<number>();
  for (let i = 0; i < 52000 && g.vault; i++) {
    if (v.reunion) {
      v.returnWith(g, flip ? "a" : "r");
      v.assist(g);
    }
    if (v.foe) {
      mobs.add(v.foe.index);
      g.guard = v.enemyTime > 1.12 && !v.hit;
      if (!g.guard && i % 7 === 0) g.strike();
    } else if (v.trade) {
      const m = v.trade;
      const pay = v.coins >= host(m)!.cost;
      v.bargain(g, pay);
      if (pay) trades++;
      else m.done = true;
    } else if (!v.exitTime && !v.target.length && v.cooldown <= 0 && v.asleep <= 0) {
      g.guard = false;
      const side = flip ? v.routeMarks[Math.min(15, v.count)] : [];
      const m =
        side.find((x) => !x.done && host(x)) ??
        side.find((x) => !x.done && x.kind === "W") ??
        side.find((x) => !x.done && x.kind === "Z");
      if (m) {
        if (v.close === m) g.strike();
        else if (!v.travel(m)) break;
      } else if (v.workshop) {
        if(v.echo<0){v.guide(g);v.turnPart(g,v.advice)}
      } else if(v.missing){
        if(v.close && v.isPart(v.close))g.strike();else v.guide(g);
      } else if (v.atFire) {
        if (v.listening) {
          v.remember(g);
          locks++;
        } else if (!miss) {
          v.learn(g, (v.pick + 1) % 3);
          miss = v.miss;
        } else {
          v.learn(g, v.pick);
          doors++;
        }
        const copy = new Game(p, g.outfit);
        reopen(bookmark(g), 10)?.resume(copy);
        saved &&=
          !!copy.castle &&
          JSON.stringify(v.memory()) === JSON.stringify(copy.castle.memory()) &&
          JSON.stringify(v.snapshot()) === JSON.stringify(copy.castle.snapshot());
        if (v.charged) {
          v.invoke(g);
          points++;
        }
      } else if (v.doorReady) g.strike();
      else v.guide(g);
    }
    if (v.onWatch && !v.foe) g.guard = true;
    g.tick(0.05);
    t += 0.05;
    if (v.asleep > 0) revived++;
  }
  if (g.vault)
    console.log(
      "stuck",
      v.count,
      v.x / tile,
      v.z / tile,
      v.close?.kind,
      v.target.length,
      v.sector,
      v.atFire,
      g.hp,
      v.trade?.kind,
    );
  console.log(
    tag,
    "stats",
    Math.floor(t),
    mobs.size,
    revived,
    v.hunts,
    v.dodges,
    locks,
    trades,
    v.secrets,
    v.coins,
    doors,
    points,
    v.count,
    g.phase,
  );
  check(
    saved && miss && locks === 3 && doors > 16 && points === 15,
    tag + "mistake, powers, lanterns, Promise and restore",
  );
  check(
    v.count === 16 && v.hasKey && !g.vault && mobs.size >= 16 && t > 300 && v.hunts >= 8 && v.dodges >= 6,
    tag + "guarded staff journey, attacks and escape",
  );
  if (flip) check(trades >= 12 && v.secrets === 12 && g.feathers === 3, tag + "trades and all caches");
}

{
  const p = keepPack(),
    g = new Game(p, { hero: "boy", gear: () => 0 }),
    v = new Castle(false, p);
  g.phase = "vault";
  g.vault = v;
  g.round = 1;
  v.z = (v.row(1) - 1.1) * tile;
  g.tick(0.05);
  check(
    v.onWatch && v.visible(v.hunter),
    "the keeper is in the hall in front of the player when the chain sounds",
  );
  const copy = new Game(p, g.outfit);
  reopen(bookmark(g), 10)?.resume(copy);
  check(
    !!copy.castle?.onWatch && copy.castle.advance < 0.08,
    "reopening a hunt gives a fresh warning without erasing the danger",
  );
  const hp = g.hp;
  for (let i = 0; i < 95; i++) g.tick(0.05);
  check(g.hp === hp - 1, "ignoring a single visible club costs one heart");
  check(
    readFileSync("src/quest/secret/ravineView.ts", "utf8").includes("sky.visible = !river&&!garden&&(!castle || !v)"),
    "castle halls never show the distant sky at the draw limit",
  );
}
check(
  readFileSync("src/quest/secret/scene.ts", "utf8").includes(
    "if(g.level>=10)dragon.body.updateMatrixWorld(true)",
  ),
  "measure Despair with the animated skeleton in world space before sizing him",
);
check(
  readFileSync("src/quest/QuestApp.tsx", "utf8").includes("Ogre"),
  "the giant model has a settings credit",
);
for (const flip of [true, false]) {
  const p = keepPack(),
    g = new Game(p, { hero: "girl", gear: () => 7 }),
    v = new Castle(flip, p);
  g.phase = "vault";
  g.vault = v;
  g.round = 1;
  let moved = 0,
    paid = 0,
    protectedOnce = false;
  for (let n = 0; n < v.need; n++) {
    if (v.reunion) {
      v.returnWith(g, flip ? "a" : "r");
      v.assist(g);
      protectedOnce = !v.aid;
    }
    v.z = (v.row(n) - 4) * tile;
    v.x = v.start.x;
    v.cooldown = 0;
    const beam = v.z - tile;
    if (v.map[v.row(n) - 5][12] === "+" && !v.floor(v.x, beam)) {
      const l = v.routeMarks[n].find((x) => x.kind === "L")!;
      v.x = l.x;
      v.picked = l;
      v.act(g);
      v.x = v.start.x;
      if (v.floor(v.x, beam) && v.quiet) moved++;
    }
    if(v.bench){
      for(const part of v.parts.filter(m=>!m.done)){
        v.x=part.x;v.z=part.z;v.cooldown=0;v.picked=part;v.act(g);
      }
      v.cooldown=0;
      for(let j=0;j<16 && v.workshop;j++)v.turnPart(g,nextPart(v.bench,v.code));
    }
    if (n === 3) {
      const m = v.routeMarks[n].find((x) => x.kind === "d")!;
      v.x = m.x;
      v.z = m.z;
      v.cooldown = 0;
      v.picked = m;
      v.act(g);
      const coins = v.coins;
      v.bargain(g, true);
      if (m.done && v.coins === coins - 3) paid++;
    }
    v.x = v.gate.x;
    v.z = v.gate.z + 6.5;
    for (let j = 0; j < 6 && v.count === n; j++) {
      v.cooldown = 0;
      v.learn(g, v.pick);
    }
  }
  const b = bookmark(g),
    copy = new Game(p, g.outfit);
  reopen(b, 10)?.resume(copy);
  check(
    moved === 5 &&
      paid === 1 &&
      protectedOnce &&
      copy.castle?.openPass === v.openPass &&
      copy.castle?.companion === v.companion &&
      !copy.castle?.aid,
    "all five hidden passages, Diffidence's price and a single saved rescue " + flip,
  );
  if (!b) throw Error("missing castle save");
  const bad = JSON.parse(b);
  bad.castle.keys = 1;
  check(!reopen(JSON.stringify(bad), 10), "a late save cannot discard a used Promise key " + flip);
}
{
  const p = keepPack(),
    g = new Game(p, { hero: "girl", gear: () => 0 }),
    v = new Castle(false, p);
  g.phase = "vault";
  g.vault = v;
  g.round = 1;
  v.z = (v.row(1) - 1) * tile;
  g.tick(0.05);
  const hp = g.hp;
  g.guard = true;
  g.releaseGuard();
  for (let i = 0; i < 95; i++) g.tick(0.05);
  check(
    g.hp === hp && v.dodges === 1 && !g.defending,
    "a tap on the lit shield blocks exactly one hunt, even with the staff",
  );
  check(
    readFileSync("src/quest/secret/Crossing.css", "utf8").includes(
      '[data-level="10"] .sw-lord-name span svg',
    ),
    "all twelve cache rewards fit beside the giant name",
  );
}
{
  const p = keepPack(),
    g = new Game(p, { hero: "boy", gear: () => 7 }),
    v = new Castle(false, p);
  g.phase = "vault";
  g.vault = v;
  g.round = 1;
  v.z = (v.row(1) - 1.1) * tile;
  v.travel({ x: v.x, z: (v.row(1) - 4) * tile });
  let nearest = 100;
  for (let j = 0; j < 98; j++) {
    g.tick(0.05);
    if (v.onWatch) nearest = Math.min(nearest, Math.hypot(v.x - v.hunter.x, v.z - v.hunter.z));
  }
  check(nearest >= 4.85, "a guided walker never enters the patrol model, even at full stride");
  const side = v.start.x;
  g.tick(0.05);
  for (const offset of [-1.4, -0.7, 0, 0.9, 1.38]) {
    v.z = (v.row(1) - 4) * tile;
    v.x = side + tile * offset;
    nearest = Math.min(nearest, Math.hypot(v.x - v.hunter.x, v.z - v.hunter.z));
  }
  check(nearest >= 4.85, "turning at the T-junction keeps the club and body outside the camera");
}

// Player reports from the first castle preview.
{
  for (const level of [9,10]) {
    const p = {...planAdventure(pool(), () => newCard(), "salmo", level),audio:pack.audio};
    const g = new Game(p, {hero:"boy",gear:()=>7});
    const v = level===10 ? new Castle(false,p) : new Ravine(false,p);
    g.phase="vault";g.vault=v;v.clock=10;
    const start=calls.length;
    for(let i=0;i<8;i++){
      g.text=L.jump;
      g.tick(.05);
    }
    check(calls.slice(start).every(([line])=>line && line!==nightLines.hint) && !g.text,"quiet after an interruption in chapter "+level);
  }
  const p=keepPack(),g=new Game(p,{hero:"boy",gear:()=>7}),v=new Castle(false,p);
  g.vault=v;g.phase="vault";
  check(v.row(0)-v.row(v.need)<=16*16,"castle corridors cut by at least a third");
  v.guide(g);
  check(v.picked?.kind==="V","the first discovery is a pot that hides part of a mechanism");
  const bat=v.marks.find(m=>m.kind==="B")!;
  v.target=[];v.picked=undefined;v.x=bat.x;v.z=bat.z+2;
  g.tick(.05);
  check(v.foe===bat&&v.life>=5,"a sentry survives one counter even in the first halls");
  g.vault=undefined;g.phase="fight";g.attack="rest";g.duration=3;g.z=-3.8;g.bz=-8;
  const before=g.dragon;
  g.strike();
  for(let i=0;i<9;i++)g.tick(.05);
  check(g.dragon<before&&before-g.dragon<6,"Despair resists an ordinary sword hit even at full gear");
}

for(const flip of [true,false]){
  const p=keepPack(),gear={hero:"boy" as const,gear:()=>7};
  const make=()=>{const g=new Game(p,gear);g.phase="vault";g.round=1;g.vault=new Castle(flip,p);return g};
  let robust=true, order=true, safe=true;
  for(const n of [0,3,6,10,13,15]){
    const g=make(),v=g.castle!;
    v.count=n;v.lastWord=v.stages[n-1]?.word.es??"";
    for(let k=0;k<n;k++)v.routeMarks[k].find(m=>m.kind==="A")!.done=true;
    v.keys=n===0?0:n<=5?1:n<=9?2:3;
    if(n>=10)v.companion="a";
    const b=benchFor(n)!;
    v.x=v.gate.x;v.z=v.gate.z+6.7;
    v.learn(g,v.pick);
    safe&&=v.sealed&&v.count===n&&!v.atFire&&!v.scored;
    const parts=v.parts.slice();if(flip)parts.reverse();
    for(const m of parts){
      v.x=m.x;v.z=m.z;v.picked=m;v.cooldown=0;
      order&&=m.kind==="H"||v.request!==L.break;
      v.act(g);
      const c=make();
      reopen(bookmark(g),10)?.resume(c);
      robust&&=m.done&&!!c.castle&&c.castle.parts.filter(t=>t.done).length===v.parts.filter(t=>t.done).length;
    }
    v.cooldown=0;
    if(b.kind==="echo"){v.turnPart(g,(b.values[0]+1)%3);safe&&=v.echo===0&&!v.code;for(let t=0;t<125;t++)g.tick(.05)}
    for(let j=0;j<24&&v.workshop;j++){
      v.guide(g);v.turnPart(g,v.advice);
      const c=make();
      reopen(bookmark(g),10)?.resume(c);
      robust&&=!!c.castle&&c.castle.code===v.code&&c.castle.sealed===v.sealed;
    }
    safe&&=!v.sealed;
  }
  check(order,"part cues never call a vase or cart a box "+flip);
  check(robust,"six mechanisms preserve each fragment and partial solution "+flip);
  check(safe,"no seal bypass, safe retries, optional help to the last piece "+flip);
  const old=make();old.vault=new Castle(flip,p,true);
  const disk=JSON.parse(bookmark(old)!);delete disk.castle.layout;delete disk.castle.mechanism;delete disk.castle.salvage;
  const loaded=make();reopen(JSON.stringify(disk),10)?.resume(loaded);
  check(loaded.castle?.span===24&&!loaded.castle.sealed,"old floor and progress retained "+flip);
  let arrived=true;
  for(const frame of [1/60,.033,.05,.06,.065]){
    const g=make(),v=g.castle!;
    v.x=v.start.x;v.z=(v.row(0)-6)*tile;v.yaw=0;
    v.travel({x:v.x,z:v.gate.z+1.45*tile});
    for(let i=0;i<1200&&v.target.length;i++)g.tick(frame);
    arrived&&=!v.target.length;
  }
  check(arrived,"full gear guided sprint stops on each waypoint at 15 to 60 fps "+flip);
}
{
  let solved=0;
  for(let n=0;n<16;n++){
    const b=benchFor(n);
    if(!b)continue;
    const size=b.kind==="echo"?b.values.length:1<<(b.values.length*(b.kind==="wheel"?2:1));
    for(let start=0;start<size;start++){
      let code=start;
      for(let j=0;j<12&&!fitsBench(b,code);j++)code=adjust(b,code,nextPart(b,code));
      if(fitsBench(b,code))solved++;
    }
  }
  check(solved===138,"a helpful move exists from every reachable mechanism state");
}
{
 const p=keepPack(), g=new Game(p,{hero:"girl",gear:()=>7}), v=new Castle(false,p);
 g.vault=v;g.phase="vault";g.round=1;
 const start=calls.length;
 g.cue(L.hit);g.cue(L.block);g.cue(L.hit);
 const repeats=()=>calls.slice(start).filter(([s])=>s===L.hit).length;
 check(repeats()===1 && g.text===L.hit,"the next opening stays visible without a second shouted attack");
 g.repeat();
 check(repeats()===2,"an explicit replay still speaks the attack");
 v.foe=v.marks.find(m=>m.kind==="X")!;v.life=v.max=v.endurance(v.foe);
 v.salvage=3;v.enemyTime=2;
 v.snare(g);v.snare(g);
 const copy=new Game(p,g.outfit);
 reopen(bookmark(g),10)?.resume(copy);
 check(!v.salvage&&!v.armored&&v.riposte&&v.enemyTime===0&&!!copy.castle?.riposte&&!copy.castle.salvage,"one chain interrupts the wind-up and survives closing during a counter");
 const markup=readFileSync("src/quest/secret/Workshop.tsx","utf8");
 check(markup.includes('viewBox="0 0 260 108"'),"the lower pan and double digit label fit at maximum tilt");
}

for(const flip of [true,false]){
 const p=keepPack(),g=new Game(p,{hero:"boy",gear:()=>7}),v=new Castle(flip,p);
 g.vault=v;g.phase="vault";g.round=1;
 let spans=0;
 for(const n of [4,8,11,14]){
    v.count=n;v.keys=n<5?1:n<9?2:3;
    if(n>=10)v.companion="r";
    v.lastWord=v.stages[n-1].word.es;
    for(let i=0;i<n;i++)v.routeMarks[i].find(m=>m.kind==="A")!.done=true;
    v.z=(v.row(n)-4)*tile;v.salvage=2;
    const end={x:v.x,z:(v.row(n)-8)*tile},before=v.path(end).length;
    v.bridge(g);
    if(v.salvage!==2||v.floor(v.x,v.z-tile))continue;
    v.salvage=4;v.bridge(g);v.bridge(g);
    const copy=new Game(p,g.outfit);
    reopen(bookmark(g),10)?.resume(copy);
    if(v.salvage===1 && before>5 && v.path(end).length===5 && copy.castle?.path(end).length===5 && copy.castle.salvage===1)spans++;
 }
 check(spans===4,"four two-tile bridges trade a single chain for a saved shortcut "+flip);
}
import {exerciseRoutes} from "./fieldTest";
exerciseRoutes(pack,check);
import {auditCampaign,testCampLayout,testCompany} from "./campaignTest";
auditCampaign(pack.audio,check);
testCampLayout(check);
testCompany(pack.audio,check);
import {auditRequests} from "./requestTest";
auditRequests(pack.audio,check);
// Drive the real monitor with exact frame gaps, including a short cluster
// of expensive frames during a scene change. No real clocks or GPU needed.
import { watchSpeed as monitorDisplay } from "../../src/quest/speed";
{
  let frame: FrameRequestCallback, tierChanges=0, remembered="";
  Object.assign(window, { __palSpeed: "auto" });
  Object.assign(document, { documentElement: {dataset:{}}, getElementById:()=>({}) });
  Object.assign(globalThis, {
    localStorage: {getItem:()=>remembered||null, setItem:(_k:string,v:string)=>{remembered=v}},
    requestAnimationFrame:(cb:FrameRequestCallback)=>{frame=cb;return 1},
    cancelAnimationFrame:()=>{},
    CanvasRenderingContext2D:class {},
  });
  const stop=monitorDisplay(()=>tierChanges++);
  let ms=performance.now();
  const show=(n:number,gap:number)=>{for(let i=0;i<n;i++)frame(ms+=gap)};
  show(76,1000/60);show(8,140);show(140,1000/60);
  check(tierChanges===0&&!remembered,"one bad second during a scene change never marks a fast phone as slow");
  show(54,1000/6);
  check(tierChanges===2&&JSON.parse(remembered||"{}").tier===2,"sustained six fps still reaches and records the lightest tier in nine seconds");
  stop();
}

// Every actual patrol and fight animation must be present on that chapter's model.
{
 const {enemyMotion, riverBeasts}=await import("../../src/quest/secret/beasts");
 for(const chapter of [9,10,11,12]){
   for(const kind of ["G","M","X","B"] as const){
    const name=kind==="G"?"goblin":kind==="M"?"slime":kind==="B"?(riverBeasts(chapter)?"fire-dragon":"bat"):(riverBeasts(chapter)?"minotaur":"giant-spider");
    const binary=readFileSync("src-art/secret/ready/villains/"+name+".glb");
    const names=new Set(JSON.parse(binary.subarray(20,20+binary.readUInt32LE(12)).toString()).animations.map((a:{name:string})=>a.name));
    check(["patrol","run","idle","strike","throw"].every(state=>names.has(enemyMotion(chapter,kind,state))),chapter+" has every patrol and attack clip for "+name);
   }
 }
}

// One listener, same input cadence and no side rewards. Count successful
// weapon contacts separately from reflected damage or shots fired.
function measureLast(chapter:number,gear:number,listen=true){
 const lesson={...planAdventure(pool(),()=>newCard(),null,chapter),audio:pack.audio};
 const g=afterScroll(gear,lesson);
 let strikes=0,elapsed=0,once=false,last=0,shortest=20,warn=20,surges=0, deaths=0;
 const seen=new Set<string>();
 for(let frame=0;frame<60*250&&g.phase!=="finish";frame++){
    if(g.phase==="fight"){
       if(g.vision)g.dispel(g.mirrors.indexOf(g.sigil));
       if(g.beat<last){once=false;if(g.surge)surges++}
       last=g.beat;
       seen.add(g.attack);
       if(g.attack==="rest")shortest=Math.min(shortest,g.duration);
       else warn=Math.min(warn,g.warn);
       const respond=listen&&g.attack!=="rest"&&g.counter<=0;
       g.guard=respond&&["fire","gale","howl","sand"].includes(g.attack)&&g.beat>.75;
       if(respond&&!once&&g.beat>.84){
          once=true;
          if(g.attack==="tail")g.evade("up");
          if(g.attack==="bite"||g.attack==="arrows")g.evade("down");
          if(g.attack==="bomb"||g.attack==="charge")g.evade(g.x>0?"left":"right");
       }
       if(!respond&&frame%9===0)g.strike();
    }
    if(g.choosing&&(g.phase==="question"||g.phase==="challenge")){
       if(!listen)break;
       const goal=g.phase==="question"?lesson.solution:g.clue.word;
       g.choose(g.options.findIndex(w=>w.id===goal.id));
    }
    const hp=g.dragon, recoil=g.recoil, phase=g.phase;
    g.tick(1/60);
    if(g.dragon<hp&&g.recoil>recoil&&g.recoil>.28)strikes++;
    if(g.phase==="wake"&&phase!=="wake")deaths++;
    elapsed+=1/60;
 }
 const result={chapter,gear,elapsed:Math.round(elapsed),strikes,shortest,warn:warn.toFixed(2),deaths,surges,moves:seen.size,phase:g.phase,hp:Math.round(g.dragon)};
 console.log("Duel",JSON.stringify(result));
 return result;
}
for(const gear of [0,8]){
 const trial=Array.from({length:12},(_,i)=>measureLast(i+1,gear)),end=trial.pop()!;
 check([end,...trial].every(d=>d.phase==="finish"&&+d.warn>=.7),gear+" listener gets the final strike in all twelve duels");
 check(trial.every(d=>end.elapsed>d.elapsed*1.15&&end.strikes>d.strikes*1.15&&end.shortest<d.shortest),gear+" final boss lasts longer, needs more weapon hits and recovers faster than everyone");
 check(end.moves>=9&&end.surges>0&&end.deaths===0,gear+" river assault, flight and all three phases can be answered without dying");
}
check(measureLast(12,8,false).hp===100,"12 ignoring every warning cannot mash past the dragon");

{
 const {River}=await import("../../src/quest/secret/river");
 const {riverLines:R,bank}=await import("../../src/quest/secret/riverPlan");
 check(Object.values(R).every(line=>recordings[line]&&readFileSync("public/voice-clips/"+recordings[line]).length>0),"12 every new line has a complete Mexican Spanish recording");
 const p={...planAdventure(pool(),()=>newCard(),"salmo",12),audio:pack.audio};
 const learned=new Set([...p.rounds.slice(0,4),...p.tasks].map(r=>r.word.id));
 check(learned.size===18&&p.rounds.slice(4).every(r=>learned.has(r.word.id))&&p.scripture.verse===scrolls.efesios.verse,"12 fresh door uses only its eighteen practiced powers and Ephesians 6:16");
 const fresh=()=>new Game(p,{hero:"girl",gear:()=>0});
 for(const flip of [false,true]){
   const g=fresh(),v=new River(flip,p);g.phase="vault";g.round=1;g.vault=v;g.startRoute();
   const stage=(n:number)=>{
     v.count=n;v.x=v.start.x;v.z=(bank(n)-1)*tile;v.cooldown=0;
     for(const m of v.marks)if(m.kind==="A")m.done=v.area(m)<n;
     v.lastWord=v.stages[n-1].word.es;
     v.route!.done=v.route!.sites.filter(([stage])=>stage<n).length;
     g.tick(.05);
   };
   stage(2);
   const before=g.hp;
   g.guard=true;g.releaseGuard();
   for(let i=0;i<48;i++)g.tick(.05);
   check(g.hp===before&&v.ward&&v.past===3&&v.surge===0,"12 shield tap saves against the flood "+flip);
   v.ward=false;
   stage(6);
   const rescue=fresh();
   reopen(bookmark(g),12)?.resume(rescue);
   check(rescue.river?.rescue===1&&rescue.river.faith===0&&rescue.text===R.hand,"12 reopen underwater with the right invitation "+flip);
   g.paused=true;
   for(let i=0;i<50;i++)g.tick(.04);
   check(v.elapsed===0&&g.hp===before,"12 interruption cannot drown a pilgrim "+flip);
   g.paused=false;
   for(let i=0;i<32;i++)g.tick(.05);
   g.strike();
   check(v.rescued===1&&v.faith===4&&v.ward&&g.speaker==="esperanza","12 Hopeful pulls you out and answers in her voice "+flip);
   const healed=g.hp;v.ward=false;stage(7);
   for(let i=0;i<48;i++)g.tick(.05);
   check(g.hp===healed-1&&v.faith===2,"12 unguarded surge costs one heart and makes the water deeper "+flip);
   stage(13);
   const back=fresh();
   reopen(bookmark(g),12)?.resume(back);
   for(let i=0;i<26;i++)back.tick(.05);
   const turned=back.river?.yaw===Math.PI;
   back.strike();
   check(turned&&back.river?.rescued===2&&back.speaker==="cristiana","12 turn back and take Christiana's hand after continuing "+flip);
   const side=fresh(),c=new River(flip,p);side.phase="vault";side.round=1;side.vault=c;side.startRoute();
   let opened=0;
   for(const room of c.routeMarks){
     const wall=room.find(m=>m.kind==="W"),star=room.find(m=>m.kind==="Z");
     if(!wall||!star)continue;
     c.x=wall.x;c.z=wall.z;c.cooldown=0;c.hintTime=0;
     const closed=c.hidden(star.x,star.z)&&!c.travel(star);
     c.act(side);
     const through=wall.done&&c.travel(star);
     c.x=star.x;c.z=star.z;c.cooldown=0;c.target=[];
     c.act(side);
     if(closed&&through&&star.done)opened++;
   }
   check(opened===12&&c.secrets===12&&side.feathers===3,"12 earn all three reflections in sealed coves "+flip);
 }
 const art=readFileSync("src/quest/secret/ravineView.ts","utf8");
 check(art.includes("reachHand(")&&art.includes('npc.index===-1'),"12 rescue pose extends a real hand only during the crossing");
}

import { previewBookmark } from "../../src/quest/secret/bookmark";
{
 const store=new Map<string,string>();
 Object.assign(globalThis,{localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,x:string)=>store.set(k,x),removeItem:(k:string)=>store.delete(k)}});
 const chapter=(verse:string,hero="girl",gear=3)=>previewBookmark(new URLSearchParams("level=12&gear="+gear+verse),hero);
 const p={...planAdventure(pool(),()=>newCard(),"salmo",12),audio:pack.audio};
 const g=new Game(p,{hero:"girl",gear:()=>3});
 g.phase="door";g.tries=0;
 const end=chapter("&verse=salmo").attach(g);
 g.checkpoint!();
 check(!!chapter("&verse=efesios").saved&&!!chapter("").saved,"the twelfth door reached from XI is still there through both direct links");
 check(!chapter("","boy").saved&&!chapter("", "girl",0).saved,"campaign saves never leak across hero or equipment");
 end();
}

{
 const css=readFileSync("src/quest/secret/Crossing.css","utf8");
 check(/\.sw \.sw-terms strong span\s*\{[^}]*white-space:\s*normal/.test(css),"all long trader replies wrap on a narrow phone, including the river");
 for(const level of [9,10,11,12]){
   const p={...planAdventure(pool(),()=>newCard(),null,level),audio:pack.audio};
   const g=new Game(p,{hero:"girl",gear:()=>0});
   g.phase="pull";g.age=1.55;g.tick(.04);
   const v=g.ravine!,foe=v.marks.find(m=>"XMB".includes(m.kind))!;
   v.foe=foe;foe.x=v.x;foe.z=v.z-1.9;v.max=v.life=4;v.enemyTime=2.16;v.ward=true;
   const hp=g.hp;g.evade("up");
   for(let n=0;n<4;n++)g.tick(.04);
   check(v.hit&&g.hp===hp&&v.ward&&v.riposte,"a clean leap earns the counter without spending protection "+level);
 }
}

{
 const {River}=await import("../../src/quest/secret/river");
 const p={...planAdventure(pool(),()=>newCard(),null,12),audio:pack.audio};
 const g=new Game(p,{hero:"boy",gear:()=>7});
 const v=new River(false,p);
 g.phase="vault";g.vault=v;g.round=1;g.startRoute();
 v.trade=v.marks.find(m=>m.kind==="c");
 v.bargain(g,true);
 check(v.ward&&g.blessing,"Caridad's shield protects against the current she mentions and the later boss");
 v.ward=true;v.surge=.02;
 g.tick(.04);
 check(!v.ward&&g.feedback?.kind==="block","a wave actually spends an automatic river shield");
 const journal=readFileSync("src/quest/secret/TravelBook.css","utf8");
 check(!journal.includes(".sw-recall ") && !journal.includes(".sw-recall{"),"journal words stay dark on parchment and never inherit the turquoise glass puzzle caption");
}

for (const dt of [1/60,.064]){
 const a=fight();
 a.attack="fire";a.beat=2;a.warn=1.5;a.counter=.08;
 const hp=a.dragon;
 a.strike();for(let t=0;t<.32;t+=dt)a.tick(dt);
 check(a.dragon<hp&&a.counter===0,"an on-time counter lands despite the swing animation at "+dt);
 const {g,v}=ambush("G");
 v.blocked=.08;v.hit=v.riposte=true;v.life=2;
 g.strike();for(let t=0;t<.32;t+=dt)g.tick(dt);
 check(v.life===0,"counter started while the enemy is open still beats its armor at "+dt);
}

import { lights as trailLights } from "../../src/quest/secret/vault";
import { remember, readJournal, recordJourney } from "../../src/quest/secret/journey";
import { chapterVerse } from "../../src/quest/secret/scripture";
for (let level=1;level<=12;level++){
  const p={...planAdventure(pool(),()=>newCard(),chapterVerse(level,null),level),audio:pack.audio};
  const fresh=()=>new Game(p,{hero:"girl",gear:()=>0});
  const g=fresh();
  g.phase="pull";g.age=1.55;g.tick(.03);
  const rooms=level===1?[1,2,3].map(n=>new Vault(n)): [g.vault!];
  const sources=rooms.flatMap(v=>trailLights(g,v));
  check(sources.length>=3&&sources.every(m=>"HV".includes(m.kind)&&!g.castle?.isPart(m)),
    level+" optional lights never cost a puzzle part");
  g.vault=undefined;g.phase="fight";g.z=-3.8;g.bz=-8;g.hp=1;g.stars=3;g.attack="fire";g.beat=1.49;g.warn=1.5;g.duration=3;g.aimX=g.x;g.aimZ=g.z;
  g.tick(.03);
  const copy=fresh();reopen(bookmark(g),level)?.resume(copy);
  const spent=g.spentLight&&g.hp===1&&copy.spentLight&&copy.stars===3;
  copy.beat=1.49;copy.tick(.03);
  check(spent&&copy.hp===0&&copy.phase==="wake",level+" three lights protect the last heart just once, including after a reload");
  const old=JSON.parse(bookmark(g)!);
  delete old.stars;delete old.spentLight;delete old.review;
  check(!!reopen(JSON.stringify(old),level),level+" original chapter saves still load without journal fields");
  const door=fresh();door.phase="door";
  const target=door.clue.word.id;
  door.choose(door.options.findIndex(w=>w.id!==target));
  const review=remember(door,readJournal("empty")[0]);
  check(door.tries===-1&&bookmark(door)===null&&!review.clean&&!review.won&&review.words[0]===target,level+" a wrong answer without a helmet starts review, never awards a medal or restores a try");
}
{
  const p={...planAdventure(pool(),()=>newCard(),null,1),audio:pack.audio};
  const g=new Game(p,{hero:"boy",gear:()=>7});
  g.phase="vault";g.round=1;
  for (let i=1;i<=2;i++){
    const v=new Vault(i);g.vault=v;
    for (const m of trailLights(g,v)) {
      v.cooldown=0;v.picked=m;v.x=m.x;v.z=m.z;
      v.act(g);
    }
  }
  check(g.stars===3&&g.bonus===2,"a full heart bar still lets the explorer gather lights, capped at three");
  g.vault=undefined;g.phase="win";
  recordJourney(g,"album-a");
  g.phase="lost";g.tries=-1;g.stars=0;recordJourney(g,"album-a");
  const a=readJournal("album-a")[0];
  check(a.stars===3&&a.won&&a.clean&&!readJournal("album-b")[0].won,"the best chapter stays earned after a loss and is separate for each player");
}
{
 const {River}=await import("../../src/quest/secret/river");
 const {bank,inlets}=await import("../../src/quest/secret/riverPlan");
 const p={...planAdventure(pool(),()=>newCard(),"efesios",12),audio:pack.audio};
 for (const flip of [false,true]) for (const n of inlets) {
   const g=new Game(p,{hero:"girl",gear:()=>7});
   const v=new River(flip,p);
   g.vault=v;g.phase="vault";g.round=1;g.startRoute();
   v.count=n;v.z=(bank(n)-1)*tile;v.lastWord=v.stages[n-1].word.es;
   v.rescued=n>13?2:n>6?1:0;
   v.route!.done=v.route!.sites.filter(([stage])=>stage<n).length;
   for(const m of v.marks)if(m.kind==="A")m.done=v.area(m)<n;
   const closed=!v.spring;
   v.charged=true;v.invoke(g);
   const spring=v.spring!;
   const x=spring.x*tile,z=spring.z*tile;
   const route=v.travel({x,z});
   v.x=x;v.z=z;v.target=[];
   const copy=new Game(p,g.outfit);
   reopen(bookmark(g),12)?.resume(copy);
   const restored=copy.river;
   const here=restored?.spring;
   const coins=restored?.coins??0;
   copy.tick(.04);copy.tick(.04);
   check(closed&&route&&!!here&&!!restored&&!restored.spring&&restored.coins===coins+3&&restored.ward&&restored.faith===4&&restored.count===n,
      "a learned word opens one real channel, resume inside, one pearl, no lock bypass "+n+"/"+flip);
 }
}

{
 const p={...planAdventure(pool(),()=>newCard(),"efesios",12),audio:pack.audio};
 const fresh=()=>new Game(p,{hero:"boy",gear:()=>3});
 const old=fresh();old.phase="door";old.tries=1;
 const params=new URLSearchParams("level=12&gear=3");
 const legacy="secret-v12::boy:3:salmo";
 localStorage.setItem(legacy,bookmark(old)!);
 const canonical=previewBookmark(params,"boy"), restored=fresh();
 canonical.saved?.resume(restored);
 const detach=canonical.attach(restored);
 restored.checkpoint!();
 check(restored.phase==="door"&&restored.tries===1&&!localStorage.getItem(legacy)&&!!previewBookmark(params,"boy").saved,
   "legacy XI to XII save is read, migrated and retired only on successful checkpoint");
 restored.tries=0;
 restored.choose(restored.options.findIndex(w=>w.id!==restored.clue.word.id));
 check(restored.tries<0&&!previewBookmark(params,"boy").saved&&!previewBookmark(new URLSearchParams("level=12&gear=3&verse=salmo"),"boy").saved,
   "neither river URL can resurrect a loss during feedback");
 detach();
}

{
  const css=readFileSync("src/quest/secret/Crossing.css","utf8");
  check(/\.sw \.sw-faith\{[^}]*display:inline-flex/.test(css)&&
    /\.sw\[data-phase=vault\] \.sw-journey \.sw-faith svg\{[^}]*display:block/.test(css),
    "the river shield stays visible and beside faith in both phone orientations");
}

for (const dt of [1/60,.064]) {
  const g=fight(),hp=g.dragon;
  g.duration=.08;g.pattern=["fire","rest"];
  const lit=g.strikeWindow>0;
  g.strike();
  for(let t=0;t<.32;t+=dt)g.tick(dt);
  check(lit&&g.dragon<hp&&g.attack==="fire","the lit last instant of a rest accepts the actual button press at "+dt);
}
// A new app session needs its own storage and window-ownership markers.
// This process has already replaced storage twice to simulate interruptions.
import { execFileSync } from "node:child_process";
execFileSync(process.execPath,["scripts/secret/requestRegistry.ts"],{stdio:"inherit"});
