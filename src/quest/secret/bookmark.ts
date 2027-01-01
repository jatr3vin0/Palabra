// A bookmark for this one preview, separate from rewards and the live map.
// Save word IDs, not definitions, URLs, audio buffers, input or render objects.
import { BY_ID } from "../words";
import { clash } from "../clash";
import { kid, key } from "../players";
import { boxZ, type Game } from "./game";
import { galleryPictures, locks, withBlank, type Lesson } from "./lesson";
import { scrolls } from "./scripture";
import { Vault } from "./vault";

const player = [
  "phase",
  "age",
  "time",
  "text",
  "x",
  "z",
  "angle",
  "side",
  "round",
  "foundScroll",
  "reviewed",
  "visited",
  "cleared",
  "scrollX",
  "scrollZ",
  "hp",
  "bonus",
  "blocks",
  "dragon",
  "bx",
  "bz",
  "aimX",
  "aimZ",
  "attack",
  "beat",
  "duration",
  "warn",
  "cycle",
  "earnedOpening",
  "counter",
  "tries",
  "unlocked",
  "picked",
  "miss",
  "wrong",
  "delay",
  "lock",
  "listening",
] as const;
const hall = [
  "level",
  "flip",
  "want",
  "x",
  "z",
  "yaw",
  "count",
  "carrying",
  "delivered",
  "earned",
  "life",
  "max",
  "enemyTime",
  "hit",
  "clock",
  "asleep",
  "exitTime",
  "cooldown",
  "victory",
] as const;
function fields<T, K extends keyof T>(src: T, keys: readonly K[]) {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = src[k];
  return out;
}
const encode = (b: Lesson["rounds"][number]) => [b.word.id, ...b.choices.map((w) => w.id)];
function snapshot(g: Game) {
  const v = g.vault,
    p = g.pack;
  return {
    state: fields(g, player),
    gems: [...g.gems],
    pattern: g.pattern,
    order: g.order,
    rounds: p.rounds.map(encode),
    tasks: p.tasks.map(encode),
    question: encode({ word: p.solution, choices: p.pictures }),
    challenge: p.challenge && encode(p.challenge),
    room: v && {
      data: fields(v, hall),
      done: v.marks.map((m) => m.done),
      found: [...v.found],
      visited: [...v.visited],
      foe: v.foe && v.marks.indexOf(v.foe),
      pending: v.pending && v.marks.indexOf(v.pending),
      seal: v.seal?.state,
    },
  };
}
export function bookmark(g: Game) {
  if (g.tries < 0 || ["lost", "win", "portal", "pull"].includes(g.phase)) return null;
  return JSON.stringify(snapshot(g));
}
function decode(ids: string[]) {
  const [word, ...choices] = ids.map((id) => BY_ID[id]);
  if (
    ids.length !== 4 ||
    !word?.emoji ||
    !choices.includes(word) ||
    choices.some((w, i) => !w?.emoji || choices.slice(0, i).some((other) => other === w || clash(other, w)))
  )
    throw Error("picture");
  return { word, choices };
}
const stages =
  "hunt trail vault seal fetch riddle cache scroll arrive fight wake stagger challenge question retry finish flee gate door opening".split(
    " ",
  );
export function reopen(raw: string | null) {
  if (!raw || raw.length > 16000) return;
  try {
    const b: ReturnType<typeof snapshot> = JSON.parse(raw),
      s = b.state,
      r = b.room;
    if (
      !stages.includes(s.phase) ||
      !player.every((k) => Object.prototype.hasOwnProperty.call(s, k)) ||
      !Number.isInteger(s.round) ||
      s.round < 0 ||
      s.round >= boxZ.length ||
      s.tries < 0 ||
      b.rounds.length !== boxZ.length + locks[0] ||
      b.tasks.length !== 6 ||
      !Array.isArray(b.gems) ||
      !Array.isArray(b.pattern) ||
      new Set(b.order).size !== b.order.length ||
      b.order.some((i) => !Number.isInteger(i) || i < 0 || i >= locks[0]) ||
      (s.phase === "door" && !b.order.length) ||
      (s.phase === "challenge" && !b.challenge) ||
      !!r !== ["vault", "fetch", "riddle", "seal"].includes(s.phase)
    )
      return;
    const tasks = b.tasks.map(decode),
      q = decode(b.question);
    const reading = Object.values(scrolls).find((v) => v.blanks.includes(q.word.es));
    if (!reading) return;
    const lesson = {
      tasks,
      rounds: b.rounds.map(decode),
      challenge: b.challenge ? decode(b.challenge) : undefined,
      scripture: withBlank(reading, q.word),
      solution: q.word,
      pictures: q.choices,
      glass: galleryPictures(tasks),
    };
    let vault: Vault | undefined;
    if (r) {
      const d = r.data;
      if (d.level !== s.round || !hall.every((k) => Object.prototype.hasOwnProperty.call(d, k))) return;
      const v = new Vault(d.level, d.want === "R", d.flip);
      if (v.marks.length !== r.done.length || !v.floor(d.x, d.z)) return;
      Object.assign(v, fields(d, hall));
      v.found = new Set(r.found);
      v.visited = new Set(r.visited);
      v.marks.forEach((m, i) => (m.done = r.done[i]));
      if (r.foe !== undefined) v.foe = v.marks[r.foe];
      if (r.pending !== undefined) v.pending = v.marks[r.pending];
      if ((s.phase === "fetch" || s.phase === "riddle") && !v.pending) return;
      if (s.phase === "seal" && !v.seal) return;
      if (v.seal && r.seal !== undefined) {
        v.seal.from = v.seal.state = r.seal;
        if (v.seal.matches(r.seal)) v.seal.opening = 0.01;
      }
      if (v.foe && !v.hit) v.enemyTime = Math.min(v.enemyTime, 0.6);
      vault = v;
    }
    return {
      lesson,
      state: s,
      resume(g: Game) {
        Object.assign(g, fields(s, player));
        g.vault = vault;
        g.gems = new Set(b.gems);
        g.order.splice(0, g.order.length, ...b.order);
        g.pattern = b.pattern;
        if (g.phase === "fight" && g.beat < g.warn) g.beat = Math.min(g.beat, 0.1);
        g.changed++;
        // Resolve a committed answer once, without calling record a second time.
        if (g.delay > 0 && g.wrong) g.audio.say(g.options[g.miss].es);
        else g.repeat();
      },
    };
  } catch {
    return;
  }
}
export function previewBookmark(params: URLSearchParams, hero: string) {
  const id = key(["secret-v1", kid() ?? "", hero, params.get("gear"), params.get("verse")].join(":"));
  let saved;
  try {
    saved = reopen(localStorage.getItem(id));
  } catch {
    /* storage disabled */
  }
  return {
    saved,
    attach(g: Game) {
      const write = () => {
        if (g.phase === "portal") return;
        try {
          const raw = bookmark(g);
          if (raw) localStorage.setItem(id, raw);
          else localStorage.removeItem(id);
        } catch {
          /* A full or private store must never freeze play. */
        }
      };
      g.checkpoint = write;
      window.addEventListener("pagehide", write);
      document.addEventListener("visibilitychange", write);
      return () => {
        window.removeEventListener("pagehide", write);
        document.removeEventListener("visibilitychange", write);
        g.checkpoint = undefined;
      };
    },
  };
}
