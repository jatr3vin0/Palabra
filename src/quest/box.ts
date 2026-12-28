/**
 * THE PHONE'S STORE, WITH A SECOND ROOM. Everything the game remembers goes in and out here and nowhere else.
 *  - The usual place is localStorage: quick, but small. When it is full, first our own padding and the diary of old answers make room;
 *    if that is not enough (other things fill it: found by worker 1, 28 Dec 2026, the first session vanished without a word) the entry moves to the browser's big store (IndexedDB).
 *  - Which one counts at the next start? What lies in localStorage is always the newer one: an entry that moved out is taken away there.
 *  - `fill()` runs before the game starts; the big store is opened only if something may be in it.
 *  - Both refuse (the whole phone is full): `onFull` tells the player, nothing is lost in silence.
 * Check: scripts/inspect/full-phone.cjs
 */
export const EVENTS = "palabra.quest.events.v1", RESERVE = "palabra.quest.headroom";
const MORE = "familia.more"; // "0": nothing in the second room, "1": something. Written while there is room, so that it can always be changed
const over = new Map<string, string>();
const small = (): Storage | null => { try { return typeof window === "undefined" || typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };

export function look(k: string): string | null { try { return over.get(k) ?? small()?.getItem(k) ?? null; } catch { return null; } }
/** All names there are. */
export const names = (): string[] => { const l = small(), out = new Set(over.keys()); if (l) for (let i = 0; i < l.length; i++) out.add(l.key(i)!); return [...out]; };
export function drop(k: string): void { try { small()?.removeItem(k); } catch { /* */ } if (over.delete(k)) move(k); }
/** False only for the diary, which may be lost, or where there is no browser at all. */
export function lay(k: string, raw: string): boolean {
  if (typeof window === "undefined") return false;
  const l = small(), go = (): boolean => { try { l!.setItem(k, raw); return true; } catch { return false; } };
  let ok = !!l && go();
  if (!ok && k.endsWith(EVENTS)) return false;
  if (!ok && l) {
    l.removeItem(RESERVE); ok = go();
    const his = k.slice(0, /^p\d:/.test(k) ? 3 : 0) + EVENTS; // his own diary first, then the others'
    for (const d of [his, ...names().filter((n) => n.endsWith(EVENTS) && n !== his)]) { if (ok) break; if (l.getItem(d) !== null) { l.removeItem(d); ok = go(); } }
  }
  if (ok) { if (over.delete(k)) move(k); return true; }
  over.set(k, raw); move(k); return true;
}

// ---- the second room -------------------------------------------------------------------------------------------
const DB = "palabra-keep", ST = "copies", SIGN = "over|";
let db: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  return (db ??= new Promise((done) => {
    const no = () => done(null); window.setTimeout(no, 1500); // Safari sometimes never answers: the game does not wait for it
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => done(r.result); r.onerror = no; r.onblocked = no; } catch { no(); }
  }));
}
/** One step in the big store. `undefined` also when it failed; `sure` tells which. */
export async function tx<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T> | void, sure?: (ok: boolean) => void): Promise<T | undefined> {
  const d = await open(); if (!d) { sure?.(false); return undefined; }
  return new Promise((done) => {
    const bad = () => { sure?.(false); done(undefined); };
    try { const t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => { sure?.(true); done(r ? r.result : undefined); }; t.onerror = t.onabort = bad; } catch { bad(); }
  });
}
let line: Promise<unknown> = Promise.resolve(), full: (() => void) | null = null, refused = false, told = false;
const queued = new Set<string>();
/** Brings the second room up to date with `over`; several changes of one entry in a row are one step. */
function move(k: string): void {
  if (queued.has(k)) return; queued.add(k);
  line = line.then(async () => {
    queued.delete(k); const v = over.get(k); let ok = false;
    await tx("readwrite", (o) => { if (v === undefined) o.delete(SIGN + k); else o.put(v, SIGN + k); }, (y) => { ok = y; });
    const l = small();
    try { if (ok && v !== undefined && over.has(k)) { l?.removeItem(k); l?.setItem(MORE, "1"); } } catch { /* not even one letter fits: then `fill` looks anyway */ }
    if (!ok && v !== undefined) { if (full && !told) { told = true; full(); } else refused = true; }
  });
}
/** Everything has arrived: wait for this before the page is loaded again. */
export const settled = async (): Promise<void> => { await Promise.race([line, new Promise((r) => window.setTimeout(r, 2500))]); };
/** Told once in a visit, on the map. */
export function onFull(f: (() => void) | null): void { full = f; if (f && refused && !told) { told = true; f(); } }
/** Before anything is read. True: something lay in the second room. */
export async function fill(): Promise<boolean> {
  const l = small(); if (typeof window === "undefined" || (l && l.getItem(MORE) === "0")) return false;
  const all = ((await tx("readonly", (o) => o.getAllKeys())) as string[] | undefined ?? []).map(String).filter((n) => n.startsWith(SIGN));
  for (const n of all) {
    const k = n.slice(SIGN.length); if (l && l.getItem(k) !== null) { void tx("readwrite", (o) => { o.delete(n); }); continue; }
    const v = await tx("readonly", (o) => o.get(n) as IDBRequest<string>); if (typeof v === "string") over.set(k, v);
  }
  try { l?.setItem(MORE, over.size ? "1" : "0"); } catch { /* full: it will be opened again next time */ }
  return over.size > 0;
}
