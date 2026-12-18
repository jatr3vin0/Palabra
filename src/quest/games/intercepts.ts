// Mission orders use the same radio catalogue as the rest of the quest.
// The engine selects each transmission within the current mission objective.
import { T } from "../spoken";
import type { Word } from "../words";
import type { GameCtx } from "../engine";

const signals = {
  gate: [T.rescueDoor, "Open the door"],
  redGate: [T.rescueGate, "Open the red door"],
  lamp: [T.rescueThen, "Then turn on the light"],
  ferry: [T.rescueBoat, "Call the boat"],
  button: [T.rescueBlue, "Press the blue button"],
  lever: [T.rescueRed, "Touch the red lever"],
  avoid: [T.rescueAvoid, "Don't press the blue button"],
  leave: [T.rescueLeave, "Don't touch the red lever"],
  hold: [T.rescueWait, "She waits here"],
  vault: [T.rescueJump, "He jumps the wall"],
  scout: [T.rescueLeft, "You go left"],
  ask: [T.rescueFind, "Where is the key?"],
  clue: [T.rescueKey, "It's under the tree"],
  treasure: [T.rescueCache, "The treasure is under the tree"],
  shelter: [T.rescueRain, "If it rains, wait under the stone bridge"],
  motor: [T.rescueStart, "Start the engine"],
  right: [T.rescueTurn, "Turn right"],
  left: [T.rescueDrive, "Turn left"],
  jump: [T.rescueFly, "Jump the river"],
  turbo: [T.rescueGo, "Floor it"],
  winch: [T.rescuePull, "Pull the rope"],
  freight: [T.rescuePush, "Push the crate"],
  seal: [T.rescueClose, "Close the door"],
  past: [T.rescuePast, "The guard closed the door"],
  danger: [T.rescueIdiom, "The road is red hot"],
  bridge: [T.rescueAfter, "Then cross the bridge"],
  when: [T.rescueWhen, "When does the boat leave?"],
  night: [T.rescueNight, "It leaves at night"],
  who: [T.rescueWho, "Who has the key?"],
  agent: [T.rescueAgent, "She has the key"],
  dodge: [T.rescueEvade, "I don't know"],
};
export type Op = keyof typeof signals | "supply";
type Objective = Op | Op[];
const sectors: Objective[][] = [
  ["gate", "lamp", "supply", "button", "ferry", "supply"],
  ["redGate", "lamp", "supply", "avoid", "button", "treasure"],
  ["scout", "hold", "vault", "supply", "ask", "clue"],
  ["gate", "lamp", "lever", "leave", "supply", "winch"],
  ["ask", "clue", "freight", "seal", "supply", "treasure"],
  ["who", "agent", "supply", "avoid", "ferry", "winch"],
  ["when", "night", "shelter", "bridge", "leave", "supply"],
  ["redGate", "lamp", "freight", "treasure", "shelter", "bridge"],
  ["scout", "hold", "vault", "who", "agent", "past"],
  ["past", "danger", "shelter", "bridge", "ask", "clue"],
];
export const fleet = ["motor", "right", "jump", "turbo", "bridge"] as const;
const extra: Objective[] = [
  ["avoid", "leave"],
  ["seal", "winch", "freight"],
  "supply",
  ["treasure", "ferry"],
  ["lever", "button"],
];
export const dailyOps: Op[] = [
  "gate",
  "hold",
  "turbo",
  "freight",
  "lever",
  "seal",
  "button",
  "ferry",
  "winch",
];
export const script = (op: Exclude<Op, "supply">) => signals[op][0];
// Only a supply slot or the last flexible order can become a card mission.
// Keep linked conversations and all five vehicle legs intact.
export const verbCards = [
  { earn: "gate", mission: "redGate", level: 1 },
  { earn: "seal", mission: "past", level: 5 },
  { earn: "freight", mission: "danger", level: 5 },
  { earn: "winch", mission: "ferry", level: 4 },
] as const;
export function assignmentSlot(chapter: number, goal: number) {
  const supply = sectors[chapter].indexOf("supply");
  return supply > 0 && supply < goal - 5
    ? supply
    : goal - 6 >= 6
      ? goal - 6
      : -1;
}
export function intercept(
  c: GameCtx,
  chapter: number,
  n: number,
  legacy: Word[],
  unlocks: string[],
  daily = -1,
  earnedRank = 0,
  advancedReplay = false,
  card = -1,
) {
  const final = n - (c.goal - 5);
  let objective: Objective =
    final >= 0 ? fleet[final] : (sectors[chapter][n] ?? extra[n - 6]);
  if (final === 1 && chapter % 2) objective = "left";
  // The first four chapters have no extra slot before the convoy. The
  // optional command replay trades one supply order for a route warning.
  if (
    earnedRank === 3 &&
    advancedReplay &&
    chapter < 4 &&
    objective === "supply" &&
    sectors[chapter].indexOf("supply") === n
  )
    objective = chapter % 2 ? "past" : "danger";
  if (final === -1 && n >= 6 && (unlocks.length || earnedRank === 3)) {
    const advanced: Op[] = [];
    if (unlocks.includes("gate")) advanced.push("redGate");
    if (unlocks.includes("winch")) advanced.push("ferry");
    if (unlocks.includes("seal")) advanced.push("past");
    if (unlocks.includes("freight")) advanced.push("danger");
    if (earnedRank === 3) {
      objective = chapter % 2 ? "past" : "danger";
    } else if (advanced.length) objective = advanced;
  }
  const choice = verbCards[card];
  if (
    choice &&
    unlocks.includes(choice.earn) &&
    n === assignmentSlot(chapter, c.goal)
  )
    objective = choice.mission;
  if (daily >= 0) objective = dailyOps[daily % dailyOps.length];
  const supply = objective === "supply";
  const pool: Word[] = supply
    ? legacy.filter((w) => chapter > 1 || w.es.split(" ").length === 3)
    : [];
  if (!supply)
    for (const k of Array.isArray(objective) ? objective : [objective]) {
      if (k === "supply") continue;
      const [es, en] = signals[k];
      // Keep the full recording and its stable ID. Long radio calls need two
      // clauses because the station picker caps a target at 22 characters.
      const i = es.length > 22 ? es.lastIndexOf(" ", 22) : es.length;
      pool.push({
        id: "intercept-" + k,
        es: es.slice(0, i),
        en: en.length <= 26 ? en : "Radio",
        emoji: "",
        cat: "phrase",
      });
    }
  const rd = c.round(1, { from: pool, mode: "w2e", speak: false });
  const op: Op = supply ? "supply" : (rd.target.id.slice(10) as Op);
  let word = rd.target;
  if (op !== "supply") {
    const [es, en] = signals[op];
    if (es !== word.es) {
      const tail = c.round(1, {
        from: [{ ...word, es: es.slice(word.es.length + 1) }],
        mode: "w2e",
        speak: false,
      });
      word = { ...word, es: word.es + " " + tail.target.es, en };
    }
  }
  c.setPrompt({ say: word.es, en: word.en });
  c.say(word.es);
  return { word, op };
}

export type RecordBook = {
  verbs: string[];
  best: number;
  day: number;
  streak: number;
  top: number[];
};
const storage = "pal.frases.dispatch.1";
export function book(): RecordBook {
  const empty = { verbs: [], best: 0, day: -1, streak: 0, top: [] };
  try {
    const record = JSON.parse(localStorage.getItem(storage) || "null");
    if (
      Array.isArray(record?.verbs) &&
      Array.isArray(record.top) &&
      [record.best, record.day, record.streak].every(Number.isFinite)
    )
      return record;
  } catch {}
  return empty;
}
export function saveBook(b: RecordBook) {
  try {
    localStorage.setItem(storage, JSON.stringify(b));
  } catch {}
}
