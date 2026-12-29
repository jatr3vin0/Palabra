/** The checker of the saved entries (src/quest/heal.ts), fast and without a browser:   bun scripts/inspect/test-4/heal.ts
 *  1. a sound entry passes unchanged; 2. EVERY field of a real entry is replaced by every wrong kind of value, with and without a copy: afterwards the entry is sound, and with a copy the old value is back. */
import { ENGAGE, heal, MASTERY, poorer, SAVE, worth } from "../../../src/quest/heal";
let bad = 0, n = 0; const say = (what: string, ok: boolean, x = "") => { n++; if (!ok) { bad++; if (bad < 20) console.log("BAD ", what, x); } };
const save = { v: 1, examDrafts: { A1: { version: 2, ids: [4, 9], answers: [true, false] } }, unknownField: { of: ["a later version"] }, gender: "girl", skin: 2, coins: 77, stage: 2, owned: ["belt"], worn: [], gear: { belt: 3, sword: 8 }, chests: 2, pad: "arrows", slow: true, day: "2026-12-29", streak: 3, newDay: "2026-12-29", lines: ["a b"], route: 9, stops: { cruz: 2 }, cleared: { cruz: 3 }, lv: { "1-1": 3 }, stars: { conecta: 3 }, plays: { conecta: 5 }, basics: 1, heard: { a: 1 }, told: { a: 2 }, last: { conecta: 5 }, immersion: 1, muted: false, music: false, villages: { v1: ["pan"] }, pn: 4, fell: { conecta: 1 }, bag: ["pan"], vdone: ["v1"], mstars: { m: 1 }, exams: ["A1"], camp: { k: 1, n: 2, t: 3, left: 1 } };
const card = { box: 3, firstSuccessAt: 1e12, recoveryDue: 1e12, due: 1e12, last: 1e11, right: 5, wrong: 2, lapses: 1, streak: 2, lesson: ["pan"], practiceChoices: 3, ear: true, printMisses: 1, parked: false, firstDay: 1e12, firstGame: "x", otherDay: true, otherGame: true, easy: 1, challenge: true, refresh: "shown", recovering: 2, s: 1 };
const words = { a: card, b: { ...card, box: 1 }, old: { box: 5, right: 3, wrong: 0, last: 5 } };
const wx = { e: 5, c: 4, m: 1, g: ["conecta"], h: "1101", lc: 9, ret: 1, r14: 0, pk: 3, col: 1 };
const engage = { v: 1, words: { a: wx }, sinceDrop: 1, firstDone: 1, ink: 3, miles: 40.5, milesTotal: 400.5, chestsOpened: 2, days: 5, lastDay: "2026-12-29", sessions: 20, sessionsToday: { day: "2026-12-29", n: 1 }, goldenUntil: 5, gh: { day: "", given: false }, wod: { day: "d", id: "a", got: true }, wodWeek: { week: "w", days: ["d"] }, badges: ["x"], setsDone: ["y"], titles: ["z"], shelf: ["q"], pb: { conecta: 5 }, cleared: ["conecta|1"], nextSurprise: 2, visitor: { id: "x", seed: 1, at: 2 }, weekMastered: { week: "w", ids: ["a"] }, league: { week: "w", tier: 2, ghosts: [1, 2, 3].map((i) => ({ id: "g" + i, name: "P", look: 1, pace: 1, pts: 0 })), rival: "g1", podium: [], lastResult: { week: "v", rank: 2, promoted: true, tier: 2 } }, parent: { pin: "4711", competition: false, ghosts: true, limitMin: 30 }, hist: { d: 5 }, weekPts: { week: "w", pts: 5, last: 3 }, prevWeekPts: 3, ws: { n: 3, last: "w", best: 4 }, flags: { storm: 1 }, pendingChests: [{ type: "chest", kind: "camp", reason: "r" }] };
const WRONG: unknown[] = [null, "x", -3, 1.5, 1e999, NaN, [], {}, [null], { a: null }, true, 99999];
const copy = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
/** all places in the entry, two objects deep and inside lists */
function* places(o: Record<string, unknown>, at: string[] = []): Generator<string[]> { for (const k of Object.keys(o)) { yield [...at, k]; const v = o[k]; if (v && typeof v === "object" && at.length < 3) yield* places(v as Record<string, unknown>, [...at, k]); } }
const get = (o: unknown, p: string[]): unknown => p.reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], o);
for (const [name, good] of [[SAVE, save], [MASTERY, words], [ENGAGE, engage]] as [string, Record<string, unknown>][]) {
  const same = heal(name, copy(good)); say(`${name}: a sound entry stays as it is`, !!same && !same.hurt && JSON.stringify(same.v) === JSON.stringify(good), JSON.stringify(same?.v).slice(0, 80));
  for (const p of places(good)) for (const w of WRONG) {
    const o = copy(good), last = p[p.length - 1]; (get(o, p.slice(0, -1)) as Record<string, unknown>)[last] = w;
    const h = heal(name, copy(o)); if (!h) { say(`${name} ${p.join(".")} = ${JSON.stringify(w)}`, false, "nothing left"); continue; }
    const twice = heal(name, copy(h.v)); say(`${name} ${p.join(".")} = ${JSON.stringify(w)}: sound afterwards`, !!twice && (!twice.hurt || (name === SAVE && p[0] === "gender")), JSON.stringify(get(h.v, p)));
    const c = heal(name, copy(o), good); if (c && h.hurt && (w === null || Number.isNaN(w)) && p.length < 3 && !Array.isArray(get(good, p.slice(0, -1)))) say(`${name} ${p.join(".")} = null comes back from the copy`, JSON.stringify(get(c.v, p)) === JSON.stringify(get(good, p)) || get(good, p) === undefined, JSON.stringify(get(c.v, p)));
    say(`${name} ${p.join(".")}: the rest is untouched`, Object.keys(good).filter((k) => k !== p[0]).every((k) => JSON.stringify(h.v[k]) === JSON.stringify(good[k])));
  }
}
say("nonsense is refused", [null, 3, "x", []].every((v) => heal(SAVE, v) === null));
say("one word is worth less than 400", poorer(worth(MASTERY, JSON.stringify({ a: card })), worth(MASTERY, JSON.stringify(Object.fromEntries(Array.from({ length: 400 }, (_, i) => [i, card]))))));
say("spending coins is no loss", !poorer(worth(SAVE, JSON.stringify({ ...save, coins: 0 })), worth(SAVE, JSON.stringify(save))));
console.log(`heal: ${n} checks, ${bad} bad`); process.exit(bad ? 1 : 0);
