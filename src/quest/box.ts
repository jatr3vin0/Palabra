/**
 * THE PHONE'S STORE, WITH A SECOND ROOM. Everything the game remembers goes in and out here and nowhere else.
 *  - The usual place is localStorage: quick, but small. When it is full, first our own padding and the diary of old answers make room;
 *    if that is not enough (other things fill it: found by worker 1, 28 Dec 2026, the first session vanished without a word) the entry moves to the browser's big store (IndexedDB).
 *  - Which one counts at the next start? An entry that moved out is taken away in localStorage. If both are there (the phone died in between, or an entry was written while the big store did
 *    not answer), a note says what lay in localStorage at the time of the move, and a clearly richer entry never gives way to a poorer one: that one becomes a copy for the parents.
 *  - `fill()` runs before the game starts; the big store is opened only if something may be in it.
 *  - Both refuse (the whole phone is full): `onFull` tells the player, nothing is lost in silence.
 *  - WHO PLAYS LIVES IN THE SMALL STORE (`closer`): an entry there is safe the moment it is written, one on its way to the big store is lost if the game is closed in the same instant. When six big games
 *    do not fit, those of the others move out, never his (30 Dec 2026: six players with 5,000 words each lost an answer in 4 of 24 sudden ends).
 * Check: scripts/inspect/full-phone.cjs, six-full.cjs
 */
export const EVENTS = "palabra.quest.events.v1", RESERVE = "palabra.quest.headroom";
const MORE = "familia.more"; // "00": surely nothing in the second room, "01": something. Written while there is room, so that it can always be changed
const over = new Map<string, string>();
const small = (): Storage | null => { try { return typeof window === "undefined" || typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };

export function look(k: string): string | null { try { return over.get(k) ?? small()?.getItem(k) ?? null; } catch { return null; } }
/** All names there are. */
export const names = (): string[] => { const l = small(), out = new Set(over.keys()); if (l) for (let i = 0; i < l.length; i++) out.add(l.key(i)!); return [...out]; };
export function drop(k: string): void { try { small()?.removeItem(k); } catch { /* */ } if (over.delete(k)) move(k); }
// WebKit can retain two bytes per character for Latin-1 text read from
// IndexedDB. At quota, rebuilding the identical string can let the active
// player's answers fit synchronously before the page closes. Never alter the
// serialized value or its fingerprint. Other cases keep the overflow path.
function writeSmall(l: Storage, k: string, value: string): void {
  try { l.setItem(k, value); }
  catch (error) {
    if (value.length < 400000 || (error as Error)?.name !== "QuotaExceededError" ||
        typeof TextEncoder === "undefined" || typeof TextDecoder === "undefined" ||
        /[^\x00-\xff]/.test(value)) throw error;
    const compact = new TextDecoder().decode(new TextEncoder().encode(value));
    if (compact !== value) throw error;
    l.setItem(k, compact);
  }
}
/** False only for the diary, which may be lost, or where there is no browser at all. */
export function lay(k: string, raw: string): boolean {
  if (typeof window === "undefined") return false;
  const l = small(), go = (): boolean => { try { writeSmall(l!, k, raw); return true; } catch { return false; } };
  let ok = !!l && go();
  if (!ok && k.endsWith(EVENTS)) return false;
  if (!ok && l) {
    l.removeItem(RESERVE); ok = go();
    const his = k.slice(0, /^p\d:/.test(k) ? 3 : 0) + EVENTS; // his own diary first, then the others'
    for (const d of [his, ...names().filter((n) => n.endsWith(EVENTS) && n !== his)]) { if (ok) break; if (l.getItem(d) !== null) { l.removeItem(d); ok = go(); } }
  }
  if (ok) { if (over.delete(k)) move(k); return true; }
  // Announce overflow before the async commit. A crash between commit and
  // oncomplete must not leave the next launch believing the room is empty.
  try { if (l?.getItem(MORE) === "00") l.setItem(MORE, "01"); } catch { /* retry after making room */ }
  over.set(k, raw); move(k); return true;
}

// ---- the second room -------------------------------------------------------------------------------------------
// Three answers, never two: it is there, it is not there, or NOBODY KNOWS YET (the store has not answered). "Not yet" was once taken for "nothing": the child was asked who he is, and his 400 words
// were written over by one (worker 4, 29 Dec 2026).
//   over|<name>   the entry itself, a plain string (older versions read it too)
//   was|<name>    what lay in the small store at that moment, and whose game it is: so the next start knows which of two is the newer one
//   kept|<name>   an entry that would have been written over before anybody could read it
const DB = "palabra-keep", ST = "copies", SIGN = "over|", WAS = "was|", KEPT = "kept|";
type Was = { h: string; kid?: string; removed?: boolean };
let db: IDBDatabase | null = null, opening: Promise<IDBDatabase | null> | null = null;
export const pause = (ms: number): Promise<void> => new Promise((ok) => window.setTimeout(ok, ms));
/** The big store itself; null when this browser has none or refuses. It may take as long as it likes: who asks decides how long he waits, and a late answer still counts for the next one. */
function open(): Promise<IDBDatabase | null> {
  if (db) return Promise.resolve(db);
  return (opening ??= new Promise((done) => {
    const no = () => { opening = null; done(null); };
    try {
      const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore(ST); }; r.onerror = no; // blocked: it opens by itself later
      r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; opening = null; }; db.onversionchange = () => { db?.close(); db = null; opening = null; }; done(db); };
    } catch { queueMicrotask(no); }
  }));
}
async function deadline<T, U>(task: Promise<T>, ms: number, fallback: U): Promise<T | U> {
  let timer = 0;
  try {
    return await Promise.race([task, new Promise<U>((resolve) => {
      timer = window.setTimeout(() => resolve(fallback), ms);
    })]);
  } finally { window.clearTimeout(timer); }
}
/** One step in the big store. `undefined` also when it failed; `sure` tells which. `wait`: how long it may take in all. */
export async function tx<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T> | void, sure?: (ok: boolean) => void, wait = 8000): Promise<T | undefined> {
  const end = Date.now() + wait, none = { late: 1 };
  for (let turn = 0; ; turn++) {
    const d = await deadline(open(), Math.max(0, end - Date.now()), none);
    if (d === none || !d) { sure?.(false); return undefined; }
    const got = await new Promise<{ v?: T } | null>((done) => {
      let t: IDBTransaction | undefined;
      const abort = () => { try { t?.abort(); } catch { /* already ended */ } };
      const late = window.setTimeout(() => { abort(); done(null); }, Math.max(500, end - Date.now()));
      const bad = () => { window.clearTimeout(late); done(null); };
      try {
        t = (d as IDBDatabase).transaction(ST, mode);
        const r = f(t.objectStore(ST));
        t.oncomplete = () => { window.clearTimeout(late); done({ v: r ? r.result : undefined }); };
        t.onerror = t.onabort = bad;
      } catch {
        // A synchronous exception from a second put does not undo the first.
        if (t) abort();
        else if (db === d) { db.close(); db = null; opening = null; }
        bad();
      }
    });
    if (got) { sure?.(true); return got.v; }
    if (turn || Date.now() >= end) { sure?.(false); return undefined; }
  }
}
/** Reads, and goes on writing in the same step. A step that ran out of time is over, but Safari may still deliver the answer, and what is written then falls into the void with an error
 * (seen in the iPhone's engine on a very slow computer, 29 Dec 2026). The step is given up as a whole, exactly as the browser does, only quietly: `tx` tries it again. */
export function after<T>(r: IDBRequest<T>, go: (v: T) => void): void {
  r.onsuccess = () => { try { go(r.result); } catch { try { r.transaction?.abort(); } catch { /* it is over already */ } } };
}
let line: Promise<unknown> = Promise.resolve(), full: (() => void) | null = null, refused = false, told = false;
// A queued single-key move must never pick up one part of a later group.
const queued = new Map<string, { value: string | undefined }>();
/** Everything that lies in the second room has been read in this visit: only then may something there be written over without a look at it. */
let read = false;
/** Short and good enough to tell two entries apart. */
export const mark = (s: string | null): string => { if (s === null) return ""; let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31 + c) | 0; } return `${s.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`; };
/** Whose game an entry belongs to (keep.ts sets it): what an erased game left behind is never used again. And whether this window may still write. */
let kidOf: (k: string) => string | undefined = () => undefined, may: (k: string) => boolean = () => true;
let stored: (keys: Iterable<string>) => void = () => {};
export function rules(kid: typeof kidOf, ok: typeof may, committed: typeof stored): void {
  kidOf = kid; may = ok; stored = committed;
}
/** Brings the second room up to date with `over`; several changes of one entry in a row are one step. */
function move(k: string, again = 0): void {
  const prior = queued.get(k);
  if (prior) { prior.value = over.get(k); return; }
  const edit = { value: over.get(k) };
  queued.set(k, edit);
  line = line.then(async () => {
    queued.delete(k); const v = edit.value, l = small(); let ok = false, there: string | null = null; try { there = l?.getItem(k) ?? null; } catch { /* */ }
    if (!may(k)) return; // another window has gone on with this game
    await tx("readwrite", (o) => {
      if (v === undefined) { o.delete(SIGN + k); o.delete(WAS + k); return; }
      const lay = () => { o.put(v, SIGN + k); const w: Was = { h: mark(there), kid: kidOf(k) }; o.put(w, WAS + k); };
      if (read) lay(); else { after(o.get(SIGN + k) as IDBRequest<string | undefined>, (was) => { if (typeof was === "string" && was.length * 0.7 > v.length) o.put(was, KEPT + k); lay(); }); }
    }, (y) => { ok = y; }, 20000);
    if (ok && v !== undefined) stored([k]);
    try { if (ok && v !== undefined && over.has(k)) { if (l && l.getItem(k) === there) l.removeItem(k); l?.setItem(MORE, "01"); } } catch { /* not even one letter fits: then `fill` looks anyway */ }
    if (!ok && v !== undefined) { if (full && !told) { told = true; full(); } else refused = true; if (again < 5) window.setTimeout(() => { if (over.get(k) === v) move(k, again + 1); }, 4000 * (again + 1)); }
  });
}
/** Drop the recovery note only when every part is durable. A newer event
 * can replace the note while this one waits in the storage queue. */
export function clearWhenStored(noteKey: string, raw: string, entries: Map<string, string>): void {
  const pending = [...entries].filter(([k]) => over.has(k));
  const clear = () => { if (look(noteKey) === raw) drop(noteKey); };
  if (!pending.length) { clear(); return; }
  line = line.then(async () => {
    let same = true;
    await tx("readonly", o => {
      for (const [k, v] of pending) {
        const r = o.get(SIGN + k);
        r.onsuccess = () => { if (r.result !== v) same = false; };
      }
    }, ok => { if (ok && same) clear(); });
  });
}

/** A restoration must have a durable copy of the whole replacement AND
 * the old game before touching any live entry. Reuse the overflow format.
 * Where even the recovery note for an event won't fit, commit it as a unit
 * here too. Event callers need to read their own changes immediately. */
export function bundle(entries: Map<string, string | null>, restore?: {
  kid: string | undefined; archive: (o: IDBObjectStore) => void;
}, event?: {
  current: () => boolean; finish: () => void; retryLocal: () => boolean;
}, again = 0): Promise<boolean> {
  const l = small();
  const current = () => (!event || event.current()) && [...entries.keys()].every(may);
  const failed = () => {
    if (!restore && current()) {
      // The local recovery note may fit again, even while the database
      // is still unavailable. Retry it only after the transaction aborts.
      if (event?.retryLocal()) { stored(entries.keys()); return true; }
      if (full && !told) { told = true; full(); } else refused = true;
      if (again < 5) window.setTimeout(() => {
        if (current()) void bundle(entries, undefined, event, again + 1);
      }, 4000 * (again + 1));
    }
    return false;
  };
  if (!restore) for (const [k,v] of entries) if (v !== null) over.set(k,v);
  const task = line.then(async () => {
    if (!current()) return false;
    const wasEmpty = note() === "empty";
    try { if (wasEmpty) l?.setItem(MORE, "01"); } catch { return failed(); }
    const previous = new Map<string, string | null>();
    let committed = false;
    await tx("readwrite", o => {
      restore?.archive(o);
      for (const [k, v] of entries) {
        const here = l?.getItem(k) ?? null;
        previous.set(k, here);
        if (restore) o.delete(KEPT + k);
        if (v === null) {
          o.delete(SIGN + k);
          // The phone can close after commit but before local cleanup.
          // Finish only the deletion of the exact entry we saw.
          if (here !== null) o.put({ h: mark(here), kid: restore?.kid, removed: true }, WAS + k);
          else o.delete(WAS + k);
          continue;
        }
        o.put(v, SIGN + k);
        o.put({ h: mark(here), kid: restore ? restore.kid : kidOf(k) }, WAS + k);
      }
    }, ok => { committed = ok; });
    if (!committed) {
      // No new overflow was created. Do not strand a local-only player
      // at the recovery gate after a refused import.
      if (restore && wasEmpty && !over.size && [...entries.keys()].every(may)) {
        try { l?.setItem(MORE, "00"); } catch { /* retry recovery at start */ }
      }
      return failed();
    }
    event?.finish();
    stored(entries.keys());
    for (const [k, v] of entries) {
      if (restore) { if (v === null) over.delete(k); else over.set(k, v); }
      try { if (l?.getItem(k) === previous.get(k)) l?.removeItem(k); } catch { /* was| records the old value */ }
    }
    // Old installations and companion readers still expect the normal
    // local keys. Move back only after the replacement transaction commits.
    if (restore && l) for (const [k,v] of entries) if (v !== null && may(k)) {
      try {
        if (l.getItem(k) === null) { writeSmall(l, k, v); over.delete(k); move(k); }
      } catch { /* durable in overflow */ }
    }
    return true;
  });
  line = task;
  return task;
}
/** Does anything of his lie in the second room? */
export const away = (mine: (k: string) => boolean): boolean => [...over.keys()].some(mine);
/** Brings home what lies in the second room and belongs to whoever plays now; if there is no room for it, entries of the others move out first, the biggest one first, each only after the big store has it. */
export async function closer(mine: (k: string) => boolean, others: (k: string) => boolean): Promise<void> {
  const l = small(); if (!l) return;
  const home = (): boolean => {
    for (const k of [...over.keys()].filter((n) => mine(n) && may(n))) { try { writeSmall(l, k, over.get(k)!); } catch { continue; } over.delete(k); move(k); }
    return ![...over.keys()].some(mine);
  };
  if (home()) return;
  l.removeItem(RESERVE);
  for (const k of names().filter((n) => others(n) && !over.has(n)).sort((a, b) => (l.getItem(b)?.length ?? 0) - (l.getItem(a)?.length ?? 0))) {
    if (home()) return;
    const v = l.getItem(k); if (v === null || !may(k)) continue;
    try { if (l.getItem(MORE) === "00") l.setItem(MORE, "01"); } catch { /* `fill` looks anyway */ }
    over.set(k, v); move(k); await line;
    if (over.get(k) === v && l.getItem(k) !== null) over.delete(k); // the big store did not take it: it stays where it was
  }
  home();
}
/** Everything has arrived: wait for this before the page is loaded again. */
export const settled = async (): Promise<void> => { await deadline(line, 2500, undefined); };
/** Told once in a visit, on the map. */
export function onFull(f: (() => void) | null): void { full = f; if (f && refused && !told) { told = true; f(); } }
/** What the note in the small store says about the second room. "0" and "1" are from versions that also wrote "0" when they had not been able to look: not believed. */
export const note = (): "empty" | "used" | "?" => { let m: string | null = null; try { m = small()?.getItem(MORE) ?? null; } catch { /* */ } return m === "00" ? "empty" : m === "01" || m === "1" ? "used" : "?"; };
export type Filled = { /** the second room was read completely */ sure: boolean; /** something came from there */ more: boolean; /** what had to give way to a richer entry: name → text */ beside: Map<string, string> };
/** Before anything is read. `wait`: how long the big store may take. `worth`: which of two is richer. */
export async function fill(wait: number, worth: (k: string, raw: string) => number, poorer: (now: number, was: number) => boolean): Promise<Filled> {
  const l = small(), out: Filled = { sure: true, more: false, beside: new Map() };
  if (read || typeof window === "undefined") return out;
  // An inaccessible database is never evidence that a known overflow is empty.
  // Let tx/open handle missing, blocked and throwing browser APIs alike.
  const found = new Map<string, unknown>(), end = Date.now() + wait; let ok = false;
  const all = (await tx("readonly", (o) => o.getAllKeys(), (y) => { ok = y; }, wait)) as string[] | undefined;
  if (!ok || !all) return { ...out, sure: false };
  const mine = all.map(String).filter((n) => n.startsWith(SIGN) || n.startsWith(WAS) || n.startsWith(KEPT));
  if (mine.length) {
    await tx("readonly", (o) => { for (const n of mine) { const r = o.get(n); r.onsuccess = () => { found.set(n, r.result); }; } }, (y) => { ok = y; }, Math.max(2000, end - Date.now()));
    if (!ok) return { ...out, sure: false };
  }
  const away: string[] = [];
  for (const k of [...new Set(mine.map((n) => n.slice(n.indexOf("|") + 1)))].sort((a, b) => Number(b.startsWith("familia.")) - Number(a.startsWith("familia.")))) { // the phone's own notes first: they tell whose game the others are
    const w = found.get(WAS + k) as Was | undefined, here = l?.getItem(k) ?? null, kid = kidOf(k);
    // an erased game that could not be taken away at that moment
    const old = kid !== undefined && (w?.kid ?? "") !== kid;
    let best = old || typeof found.get(SIGN + k) !== "string" ? null : (found.get(SIGN + k) as string); const kept = old ? undefined : found.get(KEPT + k);
    if (typeof kept === "string") { if (best === null || poorer(worth(k, best), worth(k, kept))) { if (best !== null) out.beside.set(k, best); best = kept; } }
    if (best === null) {
      if (!old && w?.removed && here !== null && w.h === mark(here)) l?.removeItem(k);
      away.push(SIGN + k, WAS + k, KEPT + k); continue;
    }
    if (here !== null && !(w && w.h === mark(here)) && !poorer(worth(k, here), worth(k, best))) { away.push(SIGN + k, WAS + k, KEPT + k); continue; } // the small store is the newer one
    if (here !== null && !(w && w.h === mark(here))) out.beside.set(k, here);
    over.set(k, best); out.more = true;
    if (here !== null || typeof kept === "string") move(k);
    if (typeof kept === "string") away.push(KEPT + k);
  }
  read = true;
  if (away.length) line = line.then(() => tx("readwrite", (o) => { for (const n of away) o.delete(n); }));
  try { l?.setItem(MORE, over.size ? "01" : "00"); } catch { /* full: it will be opened again next time */ }
  return out;
}
