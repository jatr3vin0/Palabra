/**
 * SAFE KEEPING of everything the player has earned. The one place that writes to the phone's storage.
 *  - A second copy lives in another store of the browser (IndexedDB): the newest one ("last"; older versions wrote "now", and may still do so in an old window), and one for each of the last seven days.
 *  - `recover()` runs before the game starts: what is damaged or gone comes back from the copy by itself.
 *  - No room left: old notes make place, the progress is always written.
 *  - Several players on one phone (players.ts): every name here is the plain one; the real one carries the player. A copy holds plain names, so it fits any player and any phone.
 *  - Two windows open at once: before every write a window looks whether another one has written since (`familia.win…`). If so it stops writing and loads itself again at the next touch or key.
 *  - "The store has not answered yet" is never taken for "there is nothing". Who had to begin without an answer is looked up again at the next start (`familia.blind`), and the richer game wins.
 *  - A copy as a file, for another phone (the parents' page). Nothing ever leaves the phone by itself: no account, no server.
 * Check: scripts/inspect/keep.cjs
 */
import { after, away, bundle, clearWhenStored, closer, drop, fill, lay, look, mark, names, note, pause, RESERVE, rules, tx } from "./box";
import { ENGAGE, heal, MASTERY, parse, poorer, SAVE, total, worth } from "./heal";
import { expected, key, kid, kidEntry, MOST, nameEntry, nameOf, newKid, pre, relabel, rereadWho, setKid, signOf, who } from "./players";

const ERASED = "palabra.quest.erased", BLIND = "familia.blind", WIN = "familia.win", BEST = "familia.best";
// Keep headroom even for children with no disposable event diary. Never
// export the padding or consume it for a log write. Replenish once per launch.
function reserve(L: Storage) {
  try { if (!L.getItem(RESERVE)) L.setItem(RESERVE, " ".repeat(65536)); } catch { /* storage already full */ }
}
const DAYS = 8;
/** 2026-12-26T18:05, in the time of this phone. */
const stamp = (t: number): string => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
/** The plain name of an entry of this player; "" = not his. */
const plain = (k: string, id = who()): string => { if (!k.startsWith(pre(id))) return ""; const n = k.slice(pre(id).length); return (n.startsWith("palabra.") || n.startsWith("camino.")) && n !== ERASED && n !== RESERVE ? n : ""; };
export type Copy = { at: number; keys: Record<string, string>; /** whose game (players.ts) */ kid?: string; /** his animal */ sign?: string; /** his name */ name?: string };
export type CopyInfo = { id: string; at: number; words: number; coins: number; route: number; /** of the child who had this place before, with his animal */ former?: string };

const store = (): Storage | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };
/** The private link keeps two games apart (its tester and the journey): their copies too. */
const side = (id = who()): string => { let s = "-"; try { s = JSON.parse(look("pv-mode") ?? '""') || "-"; } catch { /* */ } return id === 1 ? s : `${s}~${id}`; };
const whole = (raw: string | null): boolean => { const v = parse(raw); return !!v && typeof v === "object"; };
const fits = (id: number, c: Copy): boolean => kid(id) === undefined || kid(id) === (c.kid ?? "");
const DATED = /\|\d{4,}-/;

/** After erasing or going back to a copy nothing of the old game may be written any more: the page is loaded again. */
let closed = false;
// ---- writing ---------------------------------------------------------------------------------------------------
/** Writes one key (box.ts finds the room). False: nothing was written; another window has gone on with this game, or it was just erased. */
export function put(k: string, v: unknown): boolean {
  if (group) { group.set(k, JSON.stringify(v)); return true; }
  if (closed || !claim()) return false;
  const raw = JSON.stringify(v);
  // A single follow-up save can change a receipt while its matching
  // debit is still waiting for the database.
  if (waiting.has(who()) || look(BOTH + who()) !== null) return writeEvent(new Map([[k, raw]]));
  const ok = lay(key(k), raw); if (ok) later(); return ok;
}
/**
 * WHAT BELONGS TO ONE EVENT is written completely or not at all: a won road is a step on the way, coins, a star AND a chest, and those lie in two entries; the phone may die between them.
 * First a note with both, then the entries, then the note goes. A note still there at the next start is carried out, but only on the very entries it was written for: whatever has been played since stands.
 */
const BOTH = "familia.both"; let group: Map<string, string> | null = null;
export function atomic(f: () => void): void {
  if (group) return f();
  const g = (group = new Map<string, string>());
  // Do not persist a partial event if the callback throws.
  try { f(); } finally { group = null; }
  if (g.size && !closed && claim()) writeEvent(g);
}
// Keep reading the three-field notes of installed versions. When a second
// change overtakes a pending write, the database can still hold either the
// original value or any of the intermediate values, never an unrelated one.
type Entry = [name: string, before: string, value: string, intermediate?: string[]];
// When even the note will not fit, remember its whole contents per child.
// Later edits inherit the unfinished parts until one store accepts them.
const waiting = new Map<number, Entry[]>();
function pending(id: number, raw: string | null): Entry[] {
  if (raw === null || look(key(ERASED, id)) !== null) return [];
  const rows = parse(raw);
  if (!Array.isArray(rows) || !rows.every(e => Array.isArray(e) && typeof e[0] === "string" &&
      typeof e[1] === "string" && typeof e[2] === "string" && plain(key(e[0], id), id) &&
      (e[3] === undefined || (Array.isArray(e[3]) && e[3].every(h => typeof h === "string"))) &&
      [e[1], mark(e[2]), ...(e[3] ?? [])].includes(mark(look(key(e[0], id)))))) return [];
  return rows as Entry[];
}
function writeEvent(g: Map<string, string>): boolean {
  const id = who(), L = store(), n = BOTH + id, earlierEvent = waiting.get(id);
  const prior = earlierEvent ?? pending(id, look(n));
  if (g.size === 1 && !prior.some(([k]) => g.has(k))) {
    const [k, v] = g.entries().next().value!;
    const ok = lay(key(k), v); if (ok) later(); return ok;
  }
  const rows = new Map(prior.map(e => [e[0], e]));
  for (const [k,v] of g) {
    const previous = rows.get(k);
    if (!previous) rows.set(k, [k, mark(look(key(k))), v]);
    else if (v !== previous[2]) {
      const [,before,value,earlier = []] = previous;
      rows.set(k, [k, before, v, [...new Set([...earlier, mark(value)])]]);
    }
  }
  const event = [...rows.values()];
  const entries = new Map(event.map(([k,,v]) => [key(k,id),v]));
  const current = () => waiting.get(id) === event;
  const finish = () => { if (current()) waiting.delete(id); };
  let ok = true;
  const journal = (): boolean => {
    if (!L) return false;
    const raw = JSON.stringify(event);
    try { L.setItem(n, raw); } catch {
      try { L.removeItem(RESERVE); L.setItem(n, raw); } catch { return false; }
    }
    finish();
    for (const [k,v] of entries) ok = lay(k,v) && ok;
    clearWhenStored(n,raw,entries);
    return true;
  };
  // Do not write local values in front of a database transaction that
  // could then mistake those new values for the ones it must remove.
  if (earlierEvent || !journal()) {
    waiting.set(id, event);
    // Retire a superseded note in the same transaction, even if a
    // refund put the balance back at a value the old note recognizes.
    const changes = new Map<string,string | null>(entries);
    if (look(n) !== null) changes.set(n, null);
    void bundle(changes, undefined, { current, finish, retryLocal: journal });
  }
  if (ok) later();
  return ok;
}
/** The game begins: what belongs to this player comes into the store where every answer is safe at once (box.ts). */
export async function near(): Promise<void> {
  // Opening the game is not playing: while he still has it open in another window, that one keeps it (the last window that WROTE owns a game), and nothing is moved under its feet.
  if (closed || note() === "empty" || !away((k) => plain(k) !== "") || !(await lone()) || closed || !claim()) return;
  await closer((k) => plain(k) !== "", (k) => plainAny(k) && !k.endsWith(ERASED) && plain(k) === "");
  const L = store(); if (L && !closed) reserve(L);
}
function finish(id: number): void {
  const n = BOTH + id, raw = look(n); if (raw === null) return;
  const entries = new Map(pending(id, raw).map(([k,,v]) => [key(k,id),v]));
  if (!entries.size) { drop(n); return; }
  for (const [k,v] of entries) lay(k,v);
  clearWhenStored(n,raw,entries);
}
let timer = 0, last = 0;
function later(): void { if (typeof window === "undefined" || timer) return; timer = window.setTimeout(() => void copyNow(), Math.max(4000, 30000 - (Date.now() - last))); }
function take(id = who()): Copy | null {
  if (!whole(look(key(SAVE, id)))) return null;
  const keys: Record<string, string> = {}; for (const k of names()) { const n = plain(k, id); if (n) keys[n] = look(k)!; }
  return { at: Date.now(), keys, kid: kid(id) ?? "", sign: signOf(id), ...(nameOf(id) ? { name: nameOf(id) } : {}) };
}
/** Far less than what the other copy holds: that is not one day's play, something went wrong. Only by length, because it happens in the middle of a game. */
const thin = (c: Copy, was: Copy): boolean => { const n = (x: Copy) => (x.keys[MASTERY]?.length ?? 0) + (x.keys[ENGAGE]?.length ?? 0); return n(was) > 900 && n(c) < n(was) * 0.7; };
/**
 * How far this game had come when it was last put away: "stop.letters". If an older program (another window, an old installation) lays old progress over it, that shows at the next start without opening a
 * single copy; only then are the copies looked at.
 */
const far = (id: number): [number, number] => [(parse(look(key(SAVE, id))) as { route?: number } | undefined)?.route ?? 0, (look(key(MASTERY, id))?.length ?? 0) + (look(key(ENGAGE, id))?.length ?? 0)];
const fellBack = (id: number): boolean => { const [r, n] = (look(BEST + id) ?? "0.0").split(".").map(Number), [r1, n1] = far(id); return r1 < r || n1 < n * 0.8; };
/** The other copy is richer: he had come further there, or had played clearly more. */
const richer = (now: Record<string, string>, was: Record<string, string>): boolean => { const r = (k: Record<string, string>) => (parse(k[SAVE]) as { route?: number } | undefined)?.route ?? 0, a = total(now), b = total(was); return poorer(a, b) || (r(was) > r(now) && b > a * 0.95); };
const dayOf = (t: number): string => stamp(t - 4 * 36e5).slice(0, 10); // a night owl's day ends at four
/** The copy is made a moment after something was earned (twice a minute at most) and whenever the player leaves. A richer copy, or one of another child, is never written over: it moves aside. */
export async function copyNow(): Promise<void> {
  window.clearTimeout(timer); timer = 0; last = Date.now();
  // A visibility backup can outlast the opening player chooser. Keep its
  // archive, high-water mark and pruning in the original slot.
  const id = who();
  if (closed || overtaken(id)) return;
  const c = take(id); if (!c) return;
  const s = side(id), day = dayOf(c.at), moved = new Set<number>(); // ("last" and today's copy are often the same one: it moves aside once)
  await tx("readwrite", (o) => {
    for (const k of [`${s}|last`, `${s}|${day}`]) {
      after(o.get(k) as IDBRequest<Copy | undefined>, (was) => { if (was?.keys && ((was.kid ?? "") !== c.kid || thin(c, was))) { const at = Number.isFinite(was.at) ? was.at : c.at; if (!moved.has(at)) { moved.add(at); archive(o, { ...was, at }, id); } } o.put(c, k); });
    }
  });
  if (!closed && !overtaken(id)) lay(BEST + id, far(id).join("."));
  // The clock of the phone may have been far ahead for a while (children turn it on). Those days are counted for themselves, so they never push out the real ones.
  const soon = dayOf(c.at + 2 * 864e5), dated = (await keysOf(id)).filter((k) => DATED.test(k)).sort(), date = (k: string) => k.slice(k.indexOf("|") + 1);
  const away = [dated.filter((k) => date(k) < soon), dated.filter((k) => date(k) >= soon)].flatMap((l) => l.slice(0, -DAYS));
  if (away.length) await tx("readwrite", (o) => { for (const k of away) o.delete(k); });
}

// ---- the other store (box.ts opens it) -------------------------------------------------------------------------
type Sure = (ok: boolean) => void;
const keysOf = async (id = who(), sure?: Sure, wait?: number): Promise<string[]> => ((await tx("readonly", (o) => o.getAllKeys(), sure, wait)) as string[] | undefined ?? []).map(String).filter((k) => k.startsWith(`${side(id)}|`));
const get = async (id: string, sure?: Sure, wait?: number): Promise<Copy | undefined> => { const c = await tx("readonly", (o) => o.get(id) as IDBRequest<Copy>, sure, wait); return c && c.keys && typeof c.keys === "object" ? c : undefined; };
/**
 * Daily copies replace each other on purpose. SAFETY copies never do, not even when two are made in the same minute or the clock of the phone repeats a time:
 * the name is looked for and taken inside one transaction, so nothing can come in between.
 */
function archive(o: IDBObjectStore, c: Copy, id: number): void {
  const base = `${side(id)}|${stamp(c.at)}-${c.at}`, keys = o.getAllKeys(IDBKeyRange.bound(base, base + "~"));
  after(keys, (all) => { const taken = new Set(all); let n = 0; while (taken.has(`${base}-${n}`)) n++; o.add(c, `${base}-${n}`); });
}
const aside = async (id: number, c: Copy): Promise<void> => { await tx("readwrite", (o) => archive(o, c, id)); };

// ---- coming back -----------------------------------------------------------------------------------------------
/** `back`: what was brought back. `stuck`: his progress lies in the big store, and that one does not answer; nothing was touched, ask again. */
export type Found = { back: string[]; stuck: boolean };
/**
 * Before the first screen, for every player of this phone. All is well: takes no time. Damaged or gone: the newest copy that is whole comes back.
 * `anyway`: do not wait for the big store any longer. The game begins with what there is; at the next start both are compared (BLIND).
 */
export async function recover(anyway = false): Promise<Found> {
  if (typeof window === "undefined") return { back: [], stuck: false };
  // fill() snapshots *every* player. Switching at the opening question
  // does not read IndexedDB again. Remember who wrote each slot before
  // that snapshot, including slots that are not currently selected.
  const snapshot = seen ?? owners();
  rules((k) => (plainAny(k) ? kid(idOf(k)) : undefined), (k) => !plainAny(k) ||
    ((!old || idOf(k) !== who()) && !overtaken(idOf(k), snapshot)), keys => {
      // A tab can have read the OLD value between our initial claim and
      // this commit (especially a retry). IndexedDB emits no storage event.
      if (seen && !old && !overtaken()) for (const k of keys) if (plain(k)) { claim(); break; }
    });
  const L = store(), ids = Array.from({ length: MOST }, (_, i) => i + 1), said = note(), somebody = ids.some((id) => look(key(SAVE, id)) !== null), back: string[] = [];
  let sure = true;
  if (said !== "empty") {
    const f = await fill(anyway ? 50 : said === "used" ? 10000 : somebody ? 1500 : 4000, worth, poorer); sure = f.sure;
    if (!sure && said === "used" && !anyway) return { back, stuck: true };
    if (f.more) { rereadWho(); back.push("more"); void alone(); }
    for (const id of ids) { const his = [...f.beside].filter(([k]) => plain(k, id)); const c = his.length ? take(id) : null; if (c) { for (const [k, v] of his) c.keys[plain(k, id)] = v; await aside(id, c); } }
  }
  if (sure || said !== "used") for (const id of ids) if (!overtaken(id, snapshot)) finish(id);
  if (L) reserve(L);
  const blind = look(BLIND) !== null, wiped = look(key(SAVE, 1)) === null; let all = sure || (somebody && said !== "used"); // `wiped`: seen before anybody comes back
  for (const id of ids) if (id === 1 || wiped || blind || expected(id)) { const r = await recoverOne(id, blind || fellBack(id), sure ? 8000 : 50); back.push(...r.back); all &&= r.sure; } // where there never was a player the other store is not even opened
  if (!all && !blind) lay(BLIND, "1"); else if (all && sure && blind) drop(BLIND);
  seen ??= snapshot;
  return { back, stuck: false };
}
async function recoverOne(id: number, blind: boolean, wait: number): Promise<{ back: string[]; sure: boolean }> {
  const at = (n: string) => key(n, id), have = (n: string) => look(at(n)), newest = [`${side(id)}|last`, `${side(id)}|now`], back: string[] = []; let sure = true; const ok: Sure = (y) => { sure &&= y; };
  let erased = have(ERASED);
  if (erased?.startsWith("!")) { for (const k of names()) if (plain(k, id)) drop(k); lay(at(ERASED), (erased = erased.slice(1))); } // the phone died while it was erasing
  if (erased) { drop(BEST + id); // erased on purpose: stays erased. The game has a new name since then (`kid`), so nothing of the old one fits any more; here it is only cleared away, as soon as the store answers.
    if (erased === "1") { newKid(id); lay(at(ERASED), "2"); } // by an older version
    const away = erased === "all" ? await keysOf(id, ok, wait) : newest;
    await tx("readwrite", (o) => { for (const k of away) { after(o.get(k) as IDBRequest<Copy | undefined>, (was) => { if (was && !fits(id, was)) o.delete(k); }); } }, ok, wait);
    if (sure) drop(at(ERASED));
  }
  const raw = have(SAVE), gone = raw === null, lost: string[] = [], hurt: string[] = [];
  for (const k of names()) { const n = plain(k, id); if (!n.endsWith(".v1")) continue; const h = heal(n, parse(look(k))); if (!h) lost.push(n); else if (h.hurt) hurt.push(n); }
  if (!gone && ((parse(raw) as { route?: number } | undefined)?.route ?? 0) > 0) for (const n of [MASTERY, ENGAGE]) if (have(n) === null) lost.push(n); // on the road, but not one word: the words are gone
  if (!gone && !lost.length && !hurt.length && !blind) return { back, sure };
  const ids = [...newest, ...(await keysOf(id, ok, wait)).filter((k) => DATED.test(k)).sort().reverse()];
  if (gone || blind) { // everything is gone, or he had to begin without an answer: the richest copy, the newest of those
    let best: Copy | undefined; for (const c of ids) { const copy = await get(c, ok, wait); if (copy && fits(id, copy) && whole(copy.keys[SAVE] ?? null) && (!best || richer(best.keys, copy.keys))) best = copy; }
    const here = gone ? null : take(id);
    if (best && (!here || richer(here.keys, best.keys))) {
      if (here) { await aside(id, here); for (const k of names()) if (plain(k, id)) drop(k); }
      if (kid(id) === undefined && best.kid) setKid(id, best.kid);
      relabel(id, best.sign, best.name);
      for (const n of Object.keys(best.keys)) if (plain(at(n), id) && whole(best.keys[n]) && lay(at(n), best.keys[n])) back.push(n);
      return { back, sure };
    }
    if (gone) return { back, sure };
  }
  // Only what is wrong comes from the copy, each entry from the newest one that has it; inside an entry only the wrong parts.
  const open = new Set([...lost, ...hurt]);
  for (const c of ids) {
    if (!open.size) break; const copy = await get(c, ok, wait); if (!copy || !fits(id, copy)) continue;
    for (const n of [...open]) { const from = parse(copy.keys[n]); if (!from || heal(n, parse(copy.keys[n]))?.hurt !== false) continue; const h = lost.includes(n) ? { v: from } : heal(n, parse(have(n)), from); // (a copy that has the same fault does not help)
       if (h && lay(at(n), JSON.stringify(h.v))) { back.push(n); open.delete(n); } }
  }
  return { back, sure };
}
/** "Erase my progress": the game begins again; the copies of the last days stay in the parents' page. `all`: the copies go too. */
export async function erase(all = false): Promise<void> {
  if (closed || !claim()) return;
  const c = take(), id = who(); waiting.delete(id); closed = true; window.clearTimeout(timer); timer = 0;
  if (c) await tx("readwrite", (o) => { if (!all) archive(o, c, id); for (const n of ["last", "now"]) o.delete(`${side(id)}|${n}`); }, undefined, 3000);
  const how = all ? "all" : "2"; newKid(id); drop(BEST + id); lay(key(ERASED), `!${how}`);
  for (const k of names()) if (plain(k)) drop(k);
  lay(key(ERASED), how);
  if (all) { const ks = await keysOf(id, undefined, 3000); await tx("readwrite", (o) => { for (const k of ks) o.delete(k); }, undefined, 3000); }
}
// Never hand an untrusted field to the parents' page. A bad daily copy
// must not make every other copy (or file recovery) inaccessible.
function summary(raw: string): { coins: number; route: number } | null {
  const s = parse(raw) as Record<string, unknown> | undefined;
  if (!s || typeof s !== "object" || Array.isArray(s)) return null;
  const { coins = 0, route = 0 } = s;
  if (typeof coins !== "number" || !Number.isFinite(coins) || coins < 0 ||
      typeof route !== "number" || !Number.isInteger(route) || route < 0 || route > 40) return null;
  // Legacy saves may omit v, route or gear.
  if (!(s.gender === "boy" || s.gender === "girl" || s.coins !== undefined || s.route !== undefined ||
        (s.stars && typeof s.stars === "object" && !Array.isArray(s.stars)))) return null;
  return { coins, route };
}
function info(id: string, c: Copy): CopyInfo | null {
  const s = summary(c.keys[SAVE]), m = parse(c.keys[MASTERY] ?? "{}");
  if (!s || !m || typeof m !== "object" || Array.isArray(m) || !Number.isFinite(c.at) ||
      !Number.isFinite(new Date(c.at).getTime()) || (c.kid !== undefined && typeof c.kid !== "string")) return null;
  return { id, at: c.at, words: Object.keys(m).length, ...s };
}
// A dated key is overwritten throughout the day. Its name alone cannot
// identify the copy that the parent actually saw.
export type StoredCopy = CopyInfo & { use: () => Promise<boolean> };
/** The copies of the last days, newest first; days that are still to come (the clock was wrong) after them, and last those of the child who had this place before. */
export async function copies(): Promise<StoredCopy[]> {
  const out: StoredCopy[] = [], end = Date.now() + 864e5, player = who();
  for (const id of (await keysOf(player)).filter((k) => DATED.test(k))) {
    const c = await get(id);
    if (!c) continue;
    const i = info(id, c);
    if (!i) continue;
    if (!fits(player, c)) i.former = typeof c.sign === "string" ? c.sign : "";
    out.push({ ...i, use: async () => player === who() && putBack(c) });
  }
  const last = (c: CopyInfo) => (c.former !== undefined ? 2 : 0) + (c.at > end ? 1 : 0);
  return out.sort((a, b) => last(a) - last(b) || b.at - a.at);
}
function restorable(keys: Copy["keys"]): boolean {
  if (Array.isArray(keys) || !Object.values(keys).every(v => typeof v === "string") || !summary(keys[SAVE])) return false;
  return [MASTERY, ENGAGE].every(k => keys[k] === undefined || !!heal(k, parse(keys[k])));
}
/** Puts a whole copy in the place of what is there now (which becomes a copy itself first). The page must be loaded again afterwards. */
async function putBack(c: Copy, mine = false): Promise<boolean> {
  if (closed || !restorable(c.keys) || !claim()) return false;
  const before = take(), id = who(), s = side();
  const nextKid = mine ? kid(id) : c.kid ?? "";
  const entries = new Map<string,string | null>([[BEST + id,null],[BOTH + id,null]]);
  for (const k of names()) if (plain(k)) entries.set(k,null);
  if (!mine && nextKid !== (kid(id) ?? "")) entries.set(...kidEntry(id,nextKid!));
  for (const [n,v] of Object.entries(c.keys)) if (plain(key(n))) entries.set(key(n),v);
  if (typeof c.name === "string" && c.name && !nameOf(id)) entries.set(...nameEntry(id, c.name)); // from another phone: he brings his name along
  // On a journey, startup treats missing records as damage and searches
  // older archives. An intentional replacement has its own empty history.
  // Use the same field defaults as a clean load, before opening any archive.
  const onRoad = summary(c.keys[SAVE])!.route > 0;
  for (const n of [SAVE, MASTERY, ENGAGE]) {
    if (c.keys[n] === undefined) {
      if (onRoad) entries.set(key(n), n === MASTERY ? "{}" : '{"v":1,"words":{}}');
    } else {
      const h = heal(n, parse(c.keys[n]));
      if (h?.hurt) entries.set(key(n), JSON.stringify(h.v));
    }
  }
  window.clearTimeout(timer); timer = 0; closed = true;
  const ok = await bundle(entries, { kid: nextKid, archive(o) {
    for (const n of ["last", "now"]) o.delete(s + "|" + n);
    if (before) { o.delete(s + "|" + dayOf(before.at)); archive(o,before,id); }
  } });
  if (ok) waiting.delete(id);
  else if (!old) { closed = false; later(); }
  return ok;
}

// ---- a file for another phone ----------------------------------------------------------------------------------
type File1 = { palabra: 1; at: number; keys: Record<string, string>; name?: string };
export function fileOf(): File | null { const c = take(); if (!c) return null; const f: File1 = { palabra: 1, ...c }; return new File([JSON.stringify(f)], `palabra-${new Date(c.at).toISOString().slice(0, 10)}.json`, { type: "application/json" }); }
/** Gives the file to the phone: its share page (Files, WhatsApp, mail) or a plain download. "" = the person closed the page. */
export async function giveFile(): Promise<"shared" | "saved" | ""> {
  const f = fileOf(); if (!f) return "";
  const n = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (n.canShare?.({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { try { await n.share({ files: [f] }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return ""; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(a.href), 5000); return "saved";
}
/** Reads a file. Null: it is not one of ours, nothing was touched. */
export async function readFile(f: Blob): Promise<{ info: CopyInfo; use: () => Promise<boolean> } | null> {
  if (f.size > 8e6) return null;
  const player = who();
  try {
    const o = JSON.parse(await f.text()) as File1; if (o?.palabra !== 1 || !o.keys || typeof o.keys !== "object" || !restorable(o.keys)) return null;
    const c: Copy = { at: Number(o.at) || Date.now(), keys: o.keys, ...(typeof o.name === "string" ? { name: o.name } : {}) }, i = info("file", c); return i && { info: i, use: async () => player === who() && putBack(c, true) };
  } catch { return null; }
}
/** Asks the browser not to clear us when the phone is short of room (says yes or no without asking the player; Firefox would ask, so not there). */
export function stay(): void { try { if (!/firefox/i.test(navigator.userAgent)) void navigator.storage?.persist?.().catch(() => {}); } catch { /* */ } }
// The test page and a startup still loading other profiles do not have
// a full snapshot. Backing up just the small store can replace a good copy.
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && seen && !closed) window.setTimeout(() => void copyNow(), 0); });
// ---- two windows ----------------------------------------------------------------------------------------------
// The last window that has written to a game owns it. A window looks before EVERY write, so nothing depends on a message arriving in time, nor on where the entry lies (small or big store).
// A tab may open AFTER the first claim but BEFORE another write by the
// same writer. Overflow edits have no storage event, so version each claim.
// Keep the marker the same size even at quota, independent of gameplay RNG.
function revision(): string {
  const n = globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0] ?? Math.floor(Math.random() * 2 ** 32);
  return n.toString(16).padStart(8, "0");
}
const idOf = (k: string): number => (/^p[2-9]:/.test(k) ? Number(k[1]) : 1);
const plainAny = (k: string): boolean => plain(k, idOf(k)) !== "" || k.endsWith(ERASED);
let old = false, seen: Map<number, string | null> | null = null, touched = -1e9, radio: BroadcastChannel | null = null;
const heard = new Map<number, string>();
const owner = (id: number): string | null => { try { return store()?.getItem(WIN + id) ?? null; } catch { return null; } };
const owners = () => new Map(Array.from({ length: MOST }, (_, i) => [i + 1, owner(i + 1)] as const));
/** A second begin (after the chooser) must never bless an outdated snapshot. */
export function begin(): void { seen ??= owners(); }
function overtaken(id = who(), snapshot = seen): boolean {
  if (!snapshot) return false;
  const foreign = (v: string | null | undefined) => v != null && v !== snapshot.get(id);
  return foreign(owner(id)) || foreign(heard.get(id));
}
export function needsReload(id: number): boolean { return old || overtaken(id); }
const fresh = (): void => { window.location.reload(); };
/** "¿Quién juega?" is open: nothing of a game is on the glass that could be out of date, and whoever is chosen is loaded anew anyway (needsReload, playAs). While the other window went on saving, every touch here only loaded the page again
 * and nobody could be chosen (F-74, 30 Dec 2026: test "newwhileopen"). */
const choosing = (): boolean => !!document.querySelector("[data-players]");
function stale(): void {
  old = closed = true; window.clearTimeout(timer);
  if (document.visibilityState === "visible" && performance.now() - touched < 1500 && !choosing()) window.setTimeout(fresh, 0); // he is touching it right now: what he sees is no longer true
}
/** Does no other window that somebody can see have the game open? Asked once, as soon as the store turns out to be too small, so the answer is there before he has touched his face. */
let lonely: Promise<boolean> | null = null, here = (): void => {};
const alone = (): Promise<boolean> => (lonely ??= new Promise((ok) => {
  if (!radio) { ok(true); return; }
  const t = window.setTimeout(() => ok(true), 300); here = () => { window.clearTimeout(t); ok(false); };
  try { radio.postMessage("?"); } catch { /* nobody can answer */ }
}));
/** A window that was closed a moment ago can still answer: the player who was let in then had his last answer on its way to the slow store when the game ended suddenly, and it was gone (iPhone's engine, 1 of 24 sudden ends, F-61, 30 Dec 2026).
 * So a "yes, I am here" is asked again for two and a half seconds; a window that really stands open beside this one still says it then. */
async function lone(): Promise<boolean> { for (let i = 0; !(await alone()); i++) { if (i > 7 || closed) return false; lonely = null; await pause(300); } return true; }
/** May this window write? It then owns the game. */
function claim(): boolean {
  if (typeof window === "undefined") return true;
  if (old) return false; if (overtaken()) { stale(); return false; }
  begin();
  const me = revision();
  const L = store(), k = WIN + who(); try { L?.setItem(k, me); } catch { try { L?.removeItem(RESERVE); L?.setItem(k, me); } catch { /* full: the others only hear it */ } }
  // When even the marker cannot fit, keep accepting the last value we
  // actually read, and use the channel to warn the other windows.
  if (owner(who()) === me) seen!.set(who(), me);
  heard.delete(who());
  try { radio?.postMessage(`${who()}.${me}`); } catch { /* */ }
  return true;
}
if (typeof window !== "undefined") {
  const look2 = (): void => { if (old || (seen && overtaken())) fresh(); };
  try {
    radio = new BroadcastChannel("palabra");
    radio.onmessage = (e) => {
      if (e.data === "?") { if (seen && !old && !closed && document.visibilityState === "visible") radio?.postMessage("!"); return; }
      if (e.data === "!") { here(); return; }
      if (typeof e.data !== "string" || !seen) return;
      const id = Number(e.data[0]);
      if (!seen.has(id) || e.data[1] !== ".") return;
      heard.set(id, e.data.slice(2)); if (overtaken()) stale();
    };
  } catch { /* an old browser: the note alone */ }
  // (the entries themselves too: a window with an older version writes no note)
  window.addEventListener("storage", (e) => { if (seen && !old && ([SAVE, MASTERY, ENGAGE].some((k) => e.key === key(k)) || (e.key === WIN + who() && overtaken()))) stale(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") look2(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) look2(); });
  for (const t of ["pointerdown", "keydown"] as const) window.addEventListener(t, (e) => { if (old && !choosing()) { e.stopPropagation(); e.preventDefault(); fresh(); } touched = performance.now(); }, { capture: true });
  window.addEventListener("pointerup", () => { touched = performance.now(); }, { capture: true, passive: true });
}
