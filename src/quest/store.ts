/**
 * Persistent state for the quest world:
 *  - MASTERY: one per-word record shared by EVERY game. Armor perks never touch it.
 *  - SAVE: the pilgrim (look, coins, gear), story stage, per-game stars.
 * Written and kept safe by keep.ts: what is damaged comes back from a copy before the game starts.
 */
import { ALL_WORDS, BY_ID, MUNDO, TWIN, UNIT_BY_ID, UNITS, type Unit, type Word } from "./words";
import { clash } from "./clash";
import { look } from "./box";
import { heal, parse } from "./heal";
import { put } from "./keep";
import { key } from "./players";
export { clash } from "./clash";
import { GAP, learned, MASTERED_BOX, isNew, newCard, priority, recallGap, roomForPractice, review, struggling, stageOf as cardStage, type Card, type Cue } from "./srs";
import { STATION_COUNT, stationWords, unlockedWords, STATIONS } from "./stations";

export type Rec = Card; // one card per word (src/quest/srs.ts) — shared by EVERY game; armor perks never touch it
export type Gear = "belt" | "breastplate" | "shoes" | "shield" | "helmet" | "sword";
export type Save = {
  v: 1;
  gender: "boy" | "girl" | null;
  skin: number;
  coins: number;
  stage: 0 | 1 | 2; // 0 rags (burden) · 1 white robe (after the Cross) · 2 armor started
  owned: Gear[]; // legacy (v1 saves): migrated into `gear`
  worn: Gear[];
  gear?: Partial<Record<Gear, number>>; // armor tier per piece: 0/absent = none, 1 wood … 8 glorious gold
  chests?: number; // treasure chests opened
  pad?: "stick" | "arrows"; // on-screen controls: joystick (default) or arrow buttons
  slow?: boolean; // slow voice for learners
  day?: string; // last local calendar day played (YYYY-MM-DD)
  streak?: number; // consecutive days played
  newDay?: string; // the last calendar day on which he met a new word
  lines?: string[]; // train attempts in recency order, not evidence of credit
  road?: number; // (old free-walk road, unused)
  route?: number; // furthest station reached on the 41-station journey (0-based); words are unlocked up to here
  stops?: Record<string, number>; // station id → games won there (three open the road onward)
  cleared?: Record<string, number>; // station id → best stars on its levels
  lv?: Record<string, number>; // platformer levels cleared: "world-level" → best stars
  stars: Record<string, number>; // best stars per game id (0-3)
  plays: Record<string, number>;
  basics?: number; // his thumbs have tried out right, left, jump and open (Meet.tsx)
  heard?: Record<string, number>; // how often each piece of a spoken instruction came by (gloss.ts): its help fades
  told?: Record<string, number>; // how many times a game's spoken how-to was heard (the first two starts)
  last: Record<string, number>;
  immersion: 0 | 1 | 2 | 3; // 0 = English glosses shown … 3 = none
  muted: boolean;
  /** the music; missing = on (music.ts) */
  music?: boolean;
  y?: number; // last position on the road
  villages?: Record<string, string[]>; // words touched per village
  gearGot?: number; // pieces of armor from chests and sets, and coins of the daily gift, that have reached this save (engage/state.ts: what is owed)
  coinsGot?: number;
  pn?: number; // plays begun, for the parts of a heart (bag.ts)
  fell?: Record<string, number>; // extra hearts for a game or road he has just lost, until it is won (bag.ts)
  bag?: string[]; // food from the palace, eaten by the next game or road (bag.ts)
  vdone?: string[]; // villages fully explored (reward paid once)
  mstars?: Record<string, number>; // best stars per mission
  examResults?: Record<string, { count: number; first?: number; last: number }>;
  examDrafts?: Record<string, { version: number; seed?: number; ids: number[]; answers: boolean[] }>;
  exams?: string[]; // bands passed
  palace?: 1; // he has met the two lions (the way up to the gate is short from then on)
  camp?: { /** road */ k: number; /** task */ n: number; /** seconds played until there */ t: number; /** how often he may still go on from here */ left: number }; // the last campfire he earned on the road he has not finished yet
  gates?: 1; // the first light portal of a path has been shown (it waits for the player's first move)
};

const MK = "palabra.quest.mastery.v1";
const SK = "palabra.quest.save.v1";

/** Every entry is looked at first (heal.ts): one impossible field used to end in a dark page at every start. */
function read<T>(k: string, fresh: () => T): T {
  const raw = look(key(k)), h = raw ? heal(k, parse(raw)) : null;
  return h ? (h.v as T) : fresh();
}
const write = (k: string, v: unknown): void => { put(k, v); }; // keep.ts makes room and keeps the copies

// ---------------- mastery ----------------
/** Cards are written to storage at most once per 600 ms (and when the page is hidden/closed): with 5,000 words the whole map is ~0.5 MB, too heavy to re-serialise on every answer. */
let flushTimer: ReturnType<typeof setTimeout> | null = null;
function saveMastery(): void {
  if (flushTimer) return;
  flushTimer = setTimeout(flushMastery, 600);
}
export function flushMastery(): void {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  if (mastery) write(MK, mastery);
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushMastery);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushMastery(); });
}
let mastery: Record<string, Rec> | null = null;
function M(): Record<string, Rec> {
  if (mastery) return mastery;
  mastery = read<Record<string, Rec>>(MK, () => ({}));
  // The phone's clock had run ahead (children turn it on for other games) and is right again: what was learned then counts as learned now, or those words would not come back for months.
  const now = Date.now();
  for (const c of Object.values(mastery)) if (c.last > now + 864e5) {
    const shift = c.last - now;
    c.due -= shift;
    if (c.firstSuccessAt !== undefined) c.firstSuccessAt -= shift;
    if (c.recoveryDue !== undefined) c.recoveryDue -= shift;
    if (c.checkedAt !== undefined) c.checkedAt -= shift;
    if (c.shownAt !== undefined) c.shownAt -= shift;
    if (c.introducedAt !== undefined) c.introducedAt -= shift;
    if (c.firstDay !== undefined && c.firstDay > now) c.firstDay -= Math.ceil(shift/864e5)*864e5;
    c.last = now;
  }
  for (const t in TWIN) if (mastery[t]) { const a = mastery[TWIN[t]]; if (!a || a.box < mastery[t].box) mastery[TWIN[t]] = mastery[t]; delete mastery[t]; } // one word, one card
  return mastery;
}
/** The card for a word. Cards saved by the old Leitner system (no `due`) are migrated on the fly. */
export function rec(id: string): Rec {
  const r = M()[TWIN[id] ?? id] as (Partial<Card> & { box: number; right: number; wrong: number; last: number; s?: number }) | undefined;
  if (!r) return newCard();
  if (r.due === undefined) {
    const box = r.box <= 1 ? r.box : r.box === 2 ? 2 : r.box === 3 ? 4 : 5; // old boxes 0..5 → new 0..7
    return { box, due: (r.last || 0) + GAP[box], last: r.last, right: r.right, wrong: r.wrong, lapses: 0, streak: Math.min(2, r.right), s: r.s };
  }
  if (r.s && r.parked === undefined && !r.right && !r.wrong) return { ...r as Card, parked: true };
  return r as Card;
}
// The lesson is opened once before each game, including games with no new items.
let activity = "", road = false, recent: string[] = [], warmAnswers = 0;
let board: string[] = [];
// Bound when the path actually starts, never while the cards are being read.
// A path with its own fixed portals can use this same list for the whole run.
let roadBank: readonly Word[] | null = null;
// A portal can put several words on stage but receive just one answer.
// Keep the unscored display history separate from persistent mastery.
const roadAttempts = new Map<string, {right: number; wrong: number; hadHelp?: boolean}>();
export function startRoadBank(words: Word[]): void {
  roadAttempts.clear();
  roadBank = words.filter(introduced);
}
export function roadResults(reported: readonly Pick<Word,"id" | "es" | "en" | "emoji">[]) {
  const rows = [];
  for (const [id, counts] of roadAttempts) {
    const w = reported.find(w => w.id === id) ?? roadBank?.find(w => w.id === id) ?? BY_ID[id];
    if (w) rows.push({id, es: w.es, en: w.en, emoji: w.emoji || "", ...counts});
  }
  return rows;
}
export function roadChoices(): readonly Word[] { return roadBank ?? []; }

/** Games with multiple targets can supply the final, possibly reshuffled board. */
export function noteBoard(options: Word[]): void {
  board = options.map(w => TWIN[w.id] ?? w.id);
}
export function beginPractice(id: string, onRoad: boolean): void {
  activity = onRoad ? "camino" : id;
  road = onRoad;
  roadBank = null;
  board = [];
  const last = Object.values(M()).reduce((t,c) => c.right || c.wrong ? Math.max(t, c.last || 0) : t, 0);
  if (last && Date.now() - last >= 7 * 86400e3) {
    recent = [];
    warmAnswers = 4;
    const m = M();
    for (const id of Object.keys(m)) {
      const c = rec(id);
      // Standalone commands have their own action picture but no album slot.
      const picture = BY_ID[id]?.emoji || (id.startsWith("ord-") && c.lesson?.includes(id.slice(4)));
      if (picture && c.right + c.wrong && c.refresh !== "retry" && (c.box < 2 || c.due <= Date.now())) m[id] = { ...c, refresh: "waiting" };
    }
    saveMastery();
  }
  if (!last) { recent = []; warmAnswers = 0; }
}
/** Record support without advancing the interval, recovering a lapse or
 * manufacturing a later success. Clear a completed refresher, even if the
 * last remaining choice was forced. Keep any existing due debt. */
export function supported(id: string): void {
  const key = TWIN[id] ?? id, c = rec(key);
  if (c.refresh && c.refresh !== "shown") return;
  const now = Date.now();
  if (!c.refresh && c.shownAt === now) return;
  const next = { ...c, shownAt: now };
  if (next.refresh === "shown") {
    next.last = now;
    delete next.refresh;
    if (warmAnswers) warmAnswers--;
  }
  M()[key] = next;
  saveMastery();
}
export function prepared(id: string): void {
  const key = TWIN[id] ?? id, c = rec(key);
  // A clean find plus an unassisted use in play can shorten the
  // introductory stage. The first real check is still outstanding.
  if (c.right || c.wrong || c.prepared) return;
  M()[key] = { ...c, prepared: true };
  saveMastery();
}
export function applied(id: string): void {
  const key = TWIN[id] ?? id, c = rec(key);
  if (c.applied || !c.cue) return;
  M()[key] = { ...c, applied: true, otherGame: true };
  saveMastery();
}
/** Record one answer. `assisted` (a hint was used) never changes anything. */
export function record(id: string, correct: boolean, assisted = false, choices?: number, byEar = false, prompted = false, cue?: Cue): void {
  if (roadBank) {
    const pair = roadAttempts.get(id) ?? {right: 0, wrong: 0};
    if (correct) pair.right++; else pair.wrong++;
    if (assisted) pair.hadHelp = true; // display only, cleared for the next road
    roadAttempts.set(id, pair);
  }
  if (assisted || (correct && choices === 1)) return;
  const m = M(); id = TWIN[id] ?? id;
  const before = rec(id), now = Date.now();
  const exam = activity.startsWith("examen_");
  // An assessment is not a lesson. Score its own result, but do not start
  // a review schedule for an untaught word or discharge a pending refresher.
  if (exam && !before.lesson?.length && !before.right && !before.wrong) return;
  if (before.refresh && before.refresh !== "shown") return;
  const c = review(before, correct, now);
  // Only the first unsupported choice in a pack can establish these facts.
  // A newly assigned host, by itself, says nothing about the evidence.
  if (cue && (before.checkedAt !== undefined || !learned(before))) {
    c.checkedAt = now;
    if (correct) {
      const gap = recallGap(before, now);
      if (before.cue && gap >= 12 * 3600e3) {
        c.delayed = true;
        if (before.cue !== cue) c.changedCue = true;
      }
      c.cue ??= cue;
    } else c.shownAt = now;
  }
  if (!exam && !road) {
    if (correct) {
      if (byEar) c.ear = true;
      delete c.printMisses;
    } else if (c.ear) {
      c.printMisses = (c.printMisses ?? 0) + 1;
      if (c.printMisses >= 3) {
        delete c.ear;
        delete c.printMisses;
      }
    }
  }
  const hard = !road && !prompted && (choices ?? (board.includes(id) ? board.length : 0)) >= 4;
  // A saved word already earned without choice metadata keeps its credit.
  if (before.challenge !== undefined || !learned(before)) {
    c.challenge = !!before.challenge || (correct && hard);
    if (correct && !hard) c.easy = (before.easy ?? 0) + 1;
  }
  // A high box can survive a two-box drop. Require three fresh points
  // before counting it again. An easy hit contributes just half a point.
  if (!correct && (c.box >= 2 || before.refresh || before.recovering)) {
    c.recovering = 6;
    c.recoveryDue = now + GAP[0];
  }
  // An immediate correction is practice. Count spaced returns only.
  if (correct && c.recovering && now >= (before.recoveryDue ?? before.last + GAP[0])) {
    c.recovering -= hard ? 2 : 1;
    if (c.recovering <= 0) { delete c.recovering; delete c.recoveryDue; }
    else c.recoveryDue = now + GAP[1];
  }
  if (before.refresh) {
    if (correct) delete c.refresh;
    else c.refresh = "retry";
  }
  if (road && (before.parked || isNew(before))) {
    // Keep the evidence from the road, including errors. Recognition there alone
    // cannot graduate an object, even if two portals repeat it.
    c.box = 0; c.parked = true;
  } else c.parked = false;
  if (correct && !(before.firstDay === undefined && before.box >= 2 && before.challenge === undefined)) {
    const d = new Date(now), day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    // Legacy cards have day evidence but no timestamp. Use their last
    // graded attempt conservatively until an overnight interval is known.
    c.firstSuccessAt ??= before.firstDay === undefined ? now : before.last;
    c.firstDay ??= day;
    if (activity) c.firstGame ??= activity;
    if (day > c.firstDay && now - c.firstSuccessAt >= 12 * 3600e3) c.otherDay = true;
    if (!cue && activity && activity !== c.firstGame) c.otherGame = true;
  }
  m[id] = c;
  recent = [...recent.slice(-19), id];
  if (warmAnswers) warmAnswers--;
  saveMastery();
}
/** A clean first listen-and-find can unlock type without grading the lesson. */
export function practiceChoice(id: string, choices: number, clean: boolean): void {
  const m = M(), key = TWIN[id] ?? id;
  if (!m[key]) return;
  m[key] = { ...rec(key), practiceChoices: choices };
  if (clean && choices >= 2) recognized(id);
  else saveMastery();
}
export function recognized(id: string): void {
  const m = M(), key = TWIN[id] ?? id;
  if (!m[key]) return;
  m[key] = { ...rec(key), ear: true, printMisses: 0 };
  saveMastery();
}
// Scoring, captions and in-game previews must never create this evidence.
export function introduced(w: {id: string; es: string}): boolean {
  return !!M()[TWIN[w.id] ?? w.id]?.lesson?.includes(w.es);
}
export function introduceForm(w: Word): void {
  markSeen(w.id, true);
  if (introduced(w)) return;
  const c = rec(w.id);
  if (!c.right && !c.wrong && !c.lesson?.length) { S().newDay = dayKey(new Date(Date.now())); commit(); }
  M()[TWIN[w.id] ?? w.id] = { ...c, introducedAt: c.introducedAt ?? Date.now(), shownAt: Date.now(), lesson: [...(c.lesson ?? []), w.es] };
  saveMastery();
}
/**
 * Forms he has met of a word whose first spelling he never met: a road said "cae", so the card "caer" is his, but no game ever asked it again (the lesson only looked for "caer").
 * One such word held every new word back for ten months in the family test.
 */
export function metForms(legacy = false): { id: string; es: string }[] {
  const out: { id: string; es: string }[] = [];
  for (const [id,c] of Object.entries(M())) {
    if (isNew(c)) continue;
    if (c.lesson?.length) {
      for (const es of c.lesson) if (BY_ID[id] || id === "ord-" + es) out.push({id, es});
    } else if (legacy && (c.right || c.wrong) && BY_ID[id]) {
      out.push({id, es: BY_ID[id].es});
    }
  }
  return out;
}
/** The sentences of the train: the ones attempted longest ago come first, so it is not the same five for a year. */
export const lineAge = (es: string): number => (S().lines ?? []).indexOf(es);
export function builtLine(es: string): void { S().lines = [...(S().lines ?? []).filter(x => x !== es), es]; commit(); }
export function lessonRoom(): number {
  if (noNew || warmAnswers) return 0;
  return roomNow(Object.keys(M()).filter(k => BY_ID[k]).map(rec));
}
/**
 * How many new words fit in now. NEVER A DAY WITHOUT A NEW WORD (the family of five, 28 Dec 2026): with only the brakes (one word he fails, eight words due, one word still to be
 * met again after a holiday) a teenager stood still at 124 words from March to December, because a single word that never came up held every other one back. The pile may make
 * new words slow, never stop them: allow one on a new day, less often during a run of failures.
 * A word that was only looked at (sword, shield, belt in the armory) holds no place: no lesson had it, so nobody asks it, and after one look round the armory
 * four of the six places were gone for ever.
 */
function roomNow(cards: ReturnType<typeof rec>[]): number {
  const room = Math.max(0, roomForPractice(cards, Date.now()) - cards.filter(c => c.parked && (c.right || c.wrong || c.lesson?.length)).length);
  if (room) return room;
  // A backlog of old lapses must not suppress discovery indefinitely.
  // Keep only one new card per active day while the learner catches up.
  const waiting = cards.filter(c => c.lesson?.length && !c.right && !c.wrong).length;
  const today = new Date(Date.now()), yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const last = S().newDay;
  return last !== dayKey(today) && (struggling(cards) < 3 ||
    (waiting < 3 && last !== dayKey(yesterday) && (!!last || cards.some(c => c.lesson?.length)))) ? 1 : 0;
}
export const byEar = (id: string) => rec(id).ear === true;
/** A word that has been shown (picture + sound) but not yet asked: it graduates from stage 0 without moving up a box. */
export function markSeen(id: string, presented = false): void {
  const m = M(); id = TWIN[id] ?? id;
  if (m[id]) {
    if (presented && m[id].refresh) { m[id].refresh = "shown"; m[id].shownAt = Date.now(); saveMastery(); }
    return;
  }
  m[id] = { ...newCard(), s: 1, parked: true, last: Date.now() };
  saveMastery();
}
/**
 * Where a word is in the picture-first ladder (0 new · 1 sound→picture · 2 picture→word · 3 word⇄English),
 * from its card. A miss drops boxes, so a word the child stumbles on comes back with pictures again.
 */
export function stageOf(id: string): 0 | 1 | 2 | 3 {
  const c = rec(id);
  // Meet already calls markSeen for stage zero. A missed return must get
  // another picture and voice before the next graded question.
  if (c.refresh === "waiting" || c.refresh === "retry") return 0;
  return c.refresh === "shown" ? 1 : cardStage(c);
}
/** Words not yet introduced, in teaching order: the most useful ones not met yet come first, wherever on the road the player is. */
let introKey = "", intro: Word[] = [];
/** …three words with a picture for every one that no picture can say, so the first hours are pictures and the small useful words (es, de, tengo) still come. */
export function introQueue(): Word[] {
  const ws = pool(), key = `${ws.length}|${ws[ws.length - 1]?.id}`;
  if (key === introKey) return intro;
  const pic = ws.filter((w) => w.emoji), text = ws.filter((w) => !w.emoji), out: Word[] = [];
  for (let i = 0, j = 0; i < pic.length || j < text.length; ) { for (let k = 0; k < 3 && i < pic.length; k++) out.push(pic[i++]); if (j < text.length) out.push(text[j++]); }
  introKey = key;
  return (intro = out);
}
/** The next few words the child has never met (picturable ones first), for the "palabras nuevas" lesson card before a game. */
export function teachSet(n = 4, must = 0): Word[] {
  // Fill unused places from encounters first. Only teach extra words when a board needs them.
  if (noNew) return [];
  const seenCards = pool().map((w) => rec(w.id)).filter((c) => !isNew(c));
  const room = warmAnswers ? 0 : roomNow(seenCards);
  if (room === 0 && !must) return [];
  n = Math.min(n, Math.max(Math.min(4, room), must)); // `must`: a board needs so many words he knows
  const fresh = introQueue().filter((w) => stageOf(w.id) === 0 && w.es.length <= 18);
  const pics = fresh.filter((w) => w.emoji);
  const out: Word[] = [];
  for (const w of [...pics, ...fresh.filter((x) => !x.emoji)]) {
    if (out.length >= n) break;
    if (!out.some((o) => clash(o, w))) out.push(w);
  }
  return out;
}
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Call once per visit. The first day is silent; coming back on a new day gives a gift that grows with the streak (a chest on every 7th day). */
export function claimDaily(): { streak: number; coins: number; chest: boolean } | null {
  const sv = S(), today = dayKey(new Date());
  if (sv.day === today) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const first = !sv.day;
  sv.streak = sv.day === dayKey(y) ? (sv.streak ?? 1) + 1 : 1;
  sv.day = today;
  if (first) { commit(); return null; }
  const coins = 10 + Math.min(sv.streak, 7) * 5, chest = sv.streak % 7 === 0;
  sv.coins += coins;
  if (chest) sv.chests = (sv.chests ?? 0) + 1;
  commit();
  return { streak: sv.streak, coins, chest };
}
/** Words learned (daily review plus transfer evidence on new saves): what the HUD, the armor goals and the map count. */
export function learnedCount(): number {
  return Object.keys(M()).filter((id) => BY_ID[id] && learned(rec(id))).length; // ids from an older word list are ignored
}
/** Successful practice includes a prepared introduction. Independent evidence has its own count. */
export function metCount(): number {
  return Object.keys(M()).filter((id) => BY_ID[id] && (rec(id).right > 0 || rec(id).prepared)).length;
}
/** Words truly mastered: answered correctly when due on several separate days over weeks. */
export function strongCount(): number {
  return Object.keys(M()).filter((id) => BY_ID[id] && learned(rec(id)) && rec(id).box >= MASTERED_BOX).length;
}
/** Mastery needs weeks of review. Belt milestones use learnedCount explicitly. */
export const masteredCount = strongCount;
/** The furthest station reached on the journey (0-based). */
export function route(): number {
  return Math.max(0, Math.min(STATION_COUNT - 1, S().route ?? 0));
}
/** Words unlocked = everything up to the furthest station reached, plus every word already met on a road (a road may teach a word of a later stop). */
let metKey = "", metAhead: Word[] = [];
// The immersive app and its launched rounds have a separate route, but the same
// review cards. Never copy the immersive stop into the classic save.
let immersiveStop:number|undefined;
export function studyChapter(chapter?:number) {
  const stations=[2,3,5,6,10,12,15,17,20,21,22,23,24,27,29,32,35,36,38,41]
  immersiveStop=chapter&&stations[chapter-1]?stations[chapter-1]-1:undefined
}
export function pool(): Word[] {
  const stop=immersiveStop??route();
  const base = unlockedWords(stop), key = `${stop}|${Object.keys(M()).length}`;
  if (key !== metKey) { metKey = key; metAhead = ALL_WORDS.slice(base.length).filter((w) => M()[w.id]); }
  if (stop > PICTURES_ONLY) return metAhead.length ? [...base, ...metAhead] : base;
  if (early.key !== key) early = { key, ws: [...base, ...metAhead].filter((w) => w.emoji) };
  return early.ws;
}
/** Up to this stop the games ask only words with a clear picture (owner: more pictures than words). A word still waiting for its drawing is played on the road, and joins the games with the drawing or after this stop. */
const PICTURES_ONLY = 2;
let early: { key: string; ws: Word[] } = { key: "", ws: [] };
export function unlockedCount(): number {
  return unlockedWords(route()).length;
}
/** How far the learner is in a station: words that have graduated from "new" (two right in a row) out of the station's words. */
export function stationProgress(i: number): { learned: number; total: number } {
  const ws = stationWords(i);
  return { learned: ws.filter((w) => rec(w.id).box >= 1).length, total: ws.length };
}
/** Three won games at a stop open the road onward, at the first stop too (owner, 30 Dec 2026: "start the player on the practice at City of Destruction"). */
export const GAMES_PER_STOP = 3;
export function canTravelOn(i: number): boolean {
  if (i < route()) return true;
  const p = stationProgress(i);
  return (S().stops?.[STATIONS[i].id] ?? 0) >= GAMES_PER_STOP || (p.total > 0 && p.learned >= Math.ceil(p.total * 0.6)); // (second half: saves from before the loop)
}
/** Spanish level shown to the child. */
export function level(): number {
  return 1 + Math.floor(learnedCount() / 6);
}
/** Words the child is struggling with right now: failed more than passed, or lapsed, and not yet strong. */
export function weakWords(n = 8): Word[] {
  return ALL_WORDS.filter((w) => {
    const r = rec(w.id);
    return (r.lapses > 0 || r.wrong > r.right) && r.box < MASTERED_BOX && r.right + r.wrong > 0;
  })
    .sort((a, b) => rec(b.id).lapses * 3 + rec(b.id).wrong - rec(b.id).right - (rec(a.id).lapses * 3 + rec(a.id).wrong - rec(a.id).right))
    .slice(0, n);
}
/**
 * The next words to ask (most urgent first) for ONE question round, chosen by the learning engine (src/quest/srs.ts): due and failed words
 * before early practice, new words paced in. Options never repeat a Spanish word OR an English meaning or picture
 * (so no two answers can both be right); very long phrases are left to the sentence games. The FIRST word is the target.
 */
let noNew = false;
/** Review-only stops (the Arbour, Beulah…): the engine asks only words already learned. */
export function setNoNew(v: boolean): void { noNew = v; }
export function pickWords(n: number, from: Word[] = pool(), exclude: string[] = []): Word[] {
  if (road && roadBank) {
    const eligible = from.filter(w => roadBank!.some(t => t.id === w.id && t.es === w.es));
    from = eligible.length >= n ? eligible : [...roadBank];
  }
  const long = from.some(w => /[.!?]$/.test(w.es)) ? 40 : 22;
  const fits = from.filter(w => w.es.length <= long);
  const known = fits.filter(w => !isNew(rec(w.id)));
  const now = Date.now(), skip = new Set(exclude);
  const ready = known.filter(w => stageOf(w.id) !== 0);
  const active = ready.filter(w => !rec(w.id).parked || rec(w.id).refresh === "shown");
  // Compute capacity BEFORE recent targets are excluded. Otherwise every
  // exclusion makes room for another new word on a small board.
  const room = warmAnswers ? 0 : roomForPractice(Object.keys(M()).filter(id => BY_ID[id]).map(rec), now);
  const waiting = ready.filter(w => rec(w.id).parked && !rec(w.id).refresh);
  const rank = (w: Word) => {
    const c = rec(w.id);
    return c.right > 0 ? 0 : c.wrong ? 1 : /^ord-/.test(w.id) ? 2 : 3;
  };
  waiting.sort((a,b) => rank(a) - rank(b) || rec(a.id).last - rec(b.id).last);
  // The opening hand must be large enough for a miss to rest. Once there
  // are five playable words, misses freeze admissions, even across games.
  const slots = warmAnswers || ready.length < known.length ? 0 : Math.max(room, 5 - active.length);
  const group = [...active, ...waiting.slice(0, slots)];
  const options = group.length ? group : known.length ? known : fits;
  // Only the target must rest. Previously a board of four needed eight
  // words in work to keep the last four out, and could silently ask a stranger.
  const rest = recent.slice(-3);
  const score = (w: Word) => {
    const c = rec(w.id);
    if (c.refresh === "shown") return 110;
    if (warmAnswers && c.right > 0 && c.streak) return 100 + c.box;
    if (!c.parked && c.box < 2 && !recent.includes(w.id)) return 95;
    if (c.wrong && !c.streak) return 90;
    if (!c.parked && c.due <= now) return 50 + priority(c, now, 0);
    if (c.parked) return 40;
    return c.box === 0 ? 30 : 0;
  };
  const best = (ws: Word[]) => {
    let winner: Word | undefined, high = -1;
    for (const w of ws) {
      const s = score(w);
      if (s > high || (s === high && winner && rec(w.id).last < rec(winner.id).last)) {
        winner = w; high = s;
      }
    }
    return winner;
  };
  const open = options.filter(w => !skip.has(w.id) && !rest.includes(w.id));
  const target = best(open) ?? best(options.filter(w => !rest.includes(w.id))) ??
    [...options].sort((a,b) => rest.lastIndexOf(a.id) - rest.lastIndexOf(b.id))[0];
  const out: Word[] = [];
  if (!target || n <= 0) return out;
  out.push(target);
  const fill = (ws: Word[]) => {
    if (out.length >= n) return;
    const start = Math.floor(Math.random() * ws.length);
    for (let i = 0; i < ws.length && out.length < n; i++) {
      const w = ws[(start+i) % ws.length];
      if (!out.some(o => clash(o,w))) out.push(w);
    }
  };
  // Matching, memory and market games ask other options too.
  if (n > 1 && options.length > n) fill(open);
  fill(options);
  if (out.length < n && ready.length < known.length) fill(known.filter(w => rec(w.id).refresh !== "retry"));
  fill(known);
  fill(fits);
  // Session.round may draw the picture distractors separately, excluding
  // the original target last. Ignore the 24-item artwork prefetch.
  if (n <= 6) {
    const ids = out.map(w => TWIN[w.id] ?? w.id);
    const first = exclude.at(-1);
    board = first && first === board[0] && !from.some(w => w.id === first) && board.length === n + 1 && ids.length === n && !ids.includes(first)
      ? [first, ...ids] : ids;
  }
  return out;
}
/** Where the child is on the A0 → C2 ladder. */
export function ladder(): { cefr: string; unit: Unit; done: number; total: number }[] {
  return UNITS.map((u) => {
    const ws = ALL_WORDS.filter((w) => w.u === u.id);
    return { cefr: u.cefr, unit: u, done: ws.filter((w) => learned(rec(w.id))).length, total: ws.length };
  });
}
/**
 * The level on the badge, by the words he has really learned (not only met). Held against the table of Milton & Alexiou (2009: words known at each level; English A1 under 1,500, A2 1,500-2,500, B1 2,750-3,250,
 * B2 from 3,250; there is none for Spanish). C1 and C2 are more than words, so the game never claims them.
 */
export const LEVEL_FROM: [string, number][] = [["A0", 0], ["A1", 300], ["A2", 1500], ["B1", 2500], ["B2", 3250]];
export function cefrNow(): { cefr: string; learned: number; share: (cefr: string) => number | null } {
  const learned = learnedCount(), end = (i: number) => LEVEL_FROM[i + 1]?.[1] ?? ALL_WORDS.length;
  return { cefr: LEVEL_FROM.filter(([, n]) => learned >= n).at(-1)![0], learned, share: (c) => { const i = LEVEL_FROM.findIndex(([b]) => b === c); return i < 0 ? null : Math.round(100 * Math.max(0, Math.min(1, (learned - LEVEL_FROM[i][1]) / (end(i) - LEVEL_FROM[i][1])))); } };
}
/** The newest unit that has been unlocked (the one the child is working in). */
export function currentUnit(): Unit {
  const last = pool()[pool().length - 1];
  return UNIT_BY_ID[last?.u ?? MUNDO] ?? UNITS[0];
}
// An equally large replacement save can contain different words.
function forgetPools(): void {
  metKey = introKey = early.key = "";
}
export function resetMastery(): void {
  forgetPools();
  mastery = {};
  write(MK, mastery);
}

// ---------------- save ----------------
const freshSave = (): Save => ({
  v: 1, gender: null, skin: 1, coins: 0, stage: 0, owned: [], worn: [],
  stars: {}, plays: {}, last: {}, immersion: 0, muted: false,
});
let save: Save | null = null;
export function S(): Save {
  if (!save) {
    save = { ...freshSave(), ...read<Partial<Save>>(SK, freshSave) };
    // migrate v1 saves (owned pieces) into tiers: everything owned starts at tier 1 (wood)
    const gear = (save.gear ??= {});
    for (const g of save.owned ?? []) gear[g] ??= 1;
  }
  return save;
}
/** Something came back from a copy (keep.ts): read it all again. */
export function rereadStore(): void { immersiveStop=undefined; forgetPools(); save = null; mastery = null; }
export function commit(): void {
  write(SK, S());
}
let first: (() => void) | null = null;
/** Something that counts from the first answer of a play on (the food of the bag is eaten then, not when the game opens). `null`: that play is over. */
export function atFirstAnswer(f: (() => void) | null): void { first = f; }
export function firstAnswer(): void { const f = first; first = null; f?.(); }

export function resetAll(): void {
  save = freshSave();
  forgetPools();
  mastery = {};
  write(SK, save);
  write(MK, mastery);
}
