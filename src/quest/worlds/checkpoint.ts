import { Run } from "./run";
import { stamp, type Id } from "./chart";
import { Pack } from "../pack";
import { S, commit, flushMastery } from "../store";
import { flushEngage } from "../engage/state";
import type { Session, Round, Prompt } from "../engine";
import type { Word } from "../words";

export type Deal = {
  round: Round;
  p: Prompt | null;
  when: number;
  echo: boolean;
  rig: number;
  last: boolean;
};
type Logbook = {
  pack: Pack;
  session: ReturnType<Session["flightState"]>;
  known: { r: Round; p: Prompt | null }[];
  recent: string[];
  repeat: string[];
  echo: number;
  attempts: number;
  delay: number;
  spaced?: boolean; // Older checkpoints saved the short delay within a batch.
  deal: Deal | null;
  power: boolean;
  retry: boolean;
  anchor: string;
  position: string;
};
export const slot = (id: Id, n: number, easy: boolean) => stamp(id, n) + (easy ? "-easy" : "-fast");
// Never persist callbacks, GL objects, particles, contacts, or Duel's back reference.
export function position(s: Run) {
  return JSON.stringify(s, (key, v) =>
    key === "impacts" || key === "sparks" ? [] : key === "s" || key === "lastInput" ? undefined : v,
  );
}
export function restore(raw: string, id: Id, n: number, easy: boolean) {
  const data = JSON.parse(raw),
    s = new Run(id, n, easy);
  if (
    data.id !== id ||
    data.map.level !== n ||
    data.gentle !== easy ||
    data.lost ||
    data.won ||
    !Number.isInteger(data.stage) ||
    data.stage < 0 ||
    data.stage > 4 ||
    !Number.isFinite(data.t) ||
    !Array.isArray(data.foes) ||
    !data.duel ||
    !data.raid
  )
    throw Error("invalid position");
  // Copy only fields on a new simulation. Keep prototypes and the owner pointer.
  const copy = (to: object, from: Record<string, unknown>) => {
    for (const k of Object.keys(to))
      if (
        k !== "s" &&
        k !== "event" &&
        k !== "map" &&
        k !== "raid" &&
        k !== "duel" &&
        Object.prototype.hasOwnProperty.call(from, k)
      )
        Reflect.set(to, k, from[k]);
  };
  copy(s, data);
  copy(s.duel, data.duel);
  copy(s.raid, data.raid);
  if (s.nativeCourse && !Object.prototype.hasOwnProperty.call(data, "grove")) {
    s.danger = [];
    s.foes = [];
    s.setupCourse();
  }
  s.lastTap = 0;
  return s;
}
export function saveFlight(key: string, log: Logbook) {
  const saves = (S().flights ??= {});
  const raw = JSON.stringify(log, (_, v) =>
    v instanceof Set ? { setValues: [...v] } : v instanceof Map ? { mapValues: [...v] } : v,
  );
  // Bounded per-player history. Keep space for mastery on a shared phone.
  delete saves[key];
  saves[key] = raw;
  while (Object.keys(saves).length > 1 && Object.values(saves).reduce((a, b) => a + b.length, 0) > 175000)
    delete saves[Object.keys(saves)[0]];
  flushMastery();
  flushEngage();
  commit();
}
export function loadFlight(id: Id, n: number, easy: boolean, key = slot(id, n, easy)) {
  const raw = S().flights?.[key];
  if (!raw) return;
  try {
    const log: Logbook = JSON.parse(raw, (k, v) =>
      k === "__proto__"
        ? undefined
        : Array.isArray(v?.mapValues)
          ? new Map(v.mapValues)
          : Array.isArray(v?.setValues)
            ? new Set(v.setValues)
            : v,
    );
    const p = log.pack,
      b = log.session;
    if (
      !p.words.length ||
      !Array.isArray(p.targets) ||
      !(p.shown instanceof Set) ||
      !(p.first instanceof Map) ||
      b.progress !== b.correct ||
      !Number.isInteger(b.correct) ||
      b.correct < 0 ||
      (!log.retry && b.lives <= 0)
    )
      return;
    const run = restore(log.position, id, n, easy);
    restore(log.anchor, id, n, easy);
    const pack = new Pack(p.room, p.words, p.fresh, p.sentences, p.retry);
    for (const k of Object.keys(pack))
      if (Object.prototype.hasOwnProperty.call(p, k)) Reflect.set(pack, k, Reflect.get(p, k));
    log.pack = pack;
    // Round scoring and first-meeting protection use reference identity.
    const word = (w: Word) => pack.targets.find((t) => t.id === w.id && t.es === w.es) ?? w;
    const link = (r: Round) => {
      r.target = word(r.target);
      r.options = r.options.map(word);
      if (!pack.targets.includes(r.target) || r.options.filter((w) => w === r.target).length !== 1)
        throw Error("bad deal");
    };
    if (b.cur) b.cur = word(b.cur);
    if (log.deal) link(log.deal.round);
    for (const k of log.known) link(k.r);
    return { log, run };
  } catch {
    return;
  }
}
