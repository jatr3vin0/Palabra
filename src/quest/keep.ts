/**
 * SAFE KEEPING of everything the player has earned. The one place that writes to the phone's storage.
 *  - A second copy lives in another store of the browser (IndexedDB): the newest one, and one for each of the last seven days.
 *  - `recover()` runs before the game starts: what is damaged or gone comes back from the copy by itself.
 *  - No room left: old notes make place, the progress is always written.
 *  - Several players on one phone (players.ts): every name here is the plain one; the real one carries the player. A copy holds plain names, so it fits any player and any phone.
 *  - Two windows open at once: the older one stops writing and loads itself again at the next touch, so it never lays old progress over new.
 *  - A copy as a file, for another phone (the parents' page). Nothing ever leaves the phone by itself: no account, no server.
 * Check: scripts/inspect/keep.cjs
 */
import { expected, key, MOST, pre, who } from "./players";

const SAVE = "palabra.quest.save.v1", MASTERY = "palabra.quest.mastery.v1", EVENTS = "palabra.quest.events.v1", ERASED = "palabra.quest.erased";
// Keep headroom even for children with no disposable event diary. Never
// export the padding or consume it for a log write. Replenish once per launch.
const RESERVE = "palabra.quest.headroom";
function reserve(L: Storage) {
  try { if (!L.getItem(RESERVE)) L.setItem(RESERVE, " ".repeat(65536)); } catch { /* storage already full */ }
}
const DB = "palabra-keep", ST = "copies", DAYS = 8;
/** 2026-12-26T18:05, in the time of this phone. */
const stamp = (t: number): string => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
/** The plain name of an entry of this player; "" = not his. */
const plain = (k: string, id = who()): string => { if (!k.startsWith(pre(id))) return ""; const n = k.slice(pre(id).length); return (n.startsWith("palabra.") || n.startsWith("camino.")) && n !== ERASED && n !== RESERVE ? n : ""; };
export type Copy = { at: number; keys: Record<string, string> };
export type CopyInfo = { id: string; at: number; words: number; coins: number; route: number };

const store = (): Storage | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };
/** The private link keeps two games apart (its tester and the journey): their copies too. */
const side = (id = who()): string => { let s = "-"; try { s = JSON.parse(store()?.getItem("pv-mode") ?? '""') || "-"; } catch { /* */ } return id === 1 ? s : `${s}~${id}`; };
const whole = (raw: string | null): boolean => { try { const v = JSON.parse(raw ?? ""); return !!v && typeof v === "object"; } catch { return false; } };

/** After erasing or going back to a copy nothing of the old game may be written any more: the page is loaded again. */
let closed = false;
// ---- writing ---------------------------------------------------------------------------------------------------
/** Writes one key. False only if the phone lets nothing be written at all (private window). */
export function put(k: string, v: unknown): boolean {
  const L = store(); if (!L || closed) return false; const raw = JSON.stringify(v);
  const go = (): boolean => { try { L.setItem(key(k), raw); return true; } catch { return false; } };
  const free = (id: number): boolean => { L.removeItem(key(EVENTS, id)); return go(); }; // the diary of old answers makes room: first his own, then the others'
  const ok = go() || (k !== EVENTS && (L.removeItem(RESERVE), go() || free(who()) || Array.from({ length: MOST }, (_, i) => i + 1).some(free)));
  if (ok) later(); return ok;
}
let timer = 0, last = 0;
function later(): void { if (typeof window === "undefined" || timer) return; timer = window.setTimeout(() => void copyNow(), Math.max(4000, 30000 - (Date.now() - last))); }
function take(): Copy | null {
  const L = store(); if (!L || !whole(L.getItem(key(SAVE)))) return null;
  const keys: Record<string, string> = {}; for (let i = 0; i < L.length; i++) { const k = L.key(i)!, n = plain(k); if (n) keys[n] = L.getItem(k)!; }
  return { at: Date.now(), keys };
}
/** The copy is made a moment after something was earned (twice a minute at most) and whenever the player leaves. */
export async function copyNow(): Promise<void> {
  window.clearTimeout(timer); timer = 0; last = Date.now(); const c = take(); if (!c) return;
  const s = side(), day = stamp(c.at - 4 * 36e5).slice(0, 10); // a night owl's day ends at four
  await tx("readwrite", (o) => { o.put(c, `${s}|now`); o.put(c, `${s}|${day}`); });
  const old = (await keysOf()).filter((k) => /\|\d{4}-/.test(k)).sort().slice(0, -DAYS); if (old.length) await tx("readwrite", (o) => { for (const k of old) o.delete(k); });
}

// ---- the other store -------------------------------------------------------------------------------------------
let db: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  return (db ??= new Promise((done) => {
    const no = () => done(null); window.setTimeout(no, 1500); // Safari sometimes never answers: the game does not wait for it
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => done(r.result); r.onerror = no; r.onblocked = no; } catch { no(); }
  }));
}
async function tx<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await open(); if (!d) return undefined;
  return new Promise((done) => { try { const t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => done(r ? r.result : undefined); t.onerror = t.onabort = () => done(undefined); } catch { done(undefined); } });
}
const keysOf = async (id = who()): Promise<string[]> => ((await tx("readonly", (o) => o.getAllKeys())) as string[] | undefined ?? []).filter((k) => String(k).startsWith(`${side(id)}|`));
const get = (id: string): Promise<Copy | undefined> => tx("readonly", (o) => o.get(id) as IDBRequest<Copy>);

// ---- coming back -----------------------------------------------------------------------------------------------
/** Before the first screen, for every player of this phone. All is well: takes no time. Damaged or gone: the newest copy that is whole comes back. Returns what was brought back. */
export async function recover(): Promise<string[]> {
  const L = store(); if (!L) return [];
  reserve(L); const back: string[] = [], wiped = L.getItem(key(SAVE, 1)) === null; // seen before anybody comes back
  for (let id = 1; id <= MOST; id++) if (id === 1 || wiped || expected(id)) back.push(...(await recoverOne(L, id))); // where there never was a player the other store is not even opened
  return back;
}
async function recoverOne(L: Storage, id: number): Promise<string[]> {
  const at = (n: string) => key(n, id), have = (n: string) => L.getItem(at(n)), now = `${side(id)}|now`;
  if (have(ERASED)) { L.removeItem(at(ERASED)); await tx("readwrite", (o) => { o.delete(now); }); return []; } // erased on purpose: stays erased
  const raw = have(SAVE), gone = raw === null, hurt: string[] = [];
  for (let i = 0; i < L.length; i++) { const k = L.key(i)!, n = plain(k, id); if (n.endsWith(".v1") && !whole(L.getItem(k))) hurt.push(n); }
  if (!gone && whole(raw) && have(MASTERY) === null && ((JSON.parse(raw) as { route?: number }).route ?? 0) > 0) hurt.push(MASTERY); // on the road, but not one word: the words are gone
  if (!gone && !hurt.length) return [];
  const ids = [now, ...(gone ? [] : (await keysOf(id)).filter((k) => /\|\d{4}-/.test(k)).sort().reverse())], back: string[] = [];
  for (const c of ids) {
    const copy = await get(c); if (!copy) continue;
    for (const n of gone ? Object.keys(copy.keys) : hurt) if (!back.includes(n) && whole(copy.keys[n] ?? null) && plain(at(n), id)) { try { L.setItem(at(n), copy.keys[n]); back.push(n); } catch { /* no room: the next one may fit */ } }
    if (gone || back.length === hurt.length) break;
  }
  return back;
}
/** "Erase my progress": the game begins again; the copies of the last days stay in the parents' page. `all`: the copies go too. */
export async function erase(all = false): Promise<void> {
  const c = take(); if (!all && c) await tx("readwrite", (o) => { o.put(c, `${side()}|${stamp(c.at)}`); });
  closed = true;
  const L = store(); if (L) { for (const k of Object.keys(L)) if (plain(k)) L.removeItem(k); try { L.setItem(key(ERASED), "1"); } catch { /* */ } }
  window.clearTimeout(timer); timer = 0; if (all) { const ks = await keysOf(); await tx("readwrite", (o) => { for (const k of ks) o.delete(k); }); }
}
const info = (id: string, c: Copy): CopyInfo | null => {
  try { const s = JSON.parse(c.keys[SAVE]) as { coins?: number; route?: number }, m = JSON.parse(c.keys[MASTERY] ?? "{}") as Record<string, unknown>; return { id, at: c.at, words: Object.keys(m).length, coins: s.coins ?? 0, route: s.route ?? 0 }; } catch { return null; }
};
/** The copies of the last days, newest first. */
export async function copies(): Promise<CopyInfo[]> {
  const out: CopyInfo[] = []; for (const id of (await keysOf()).filter((k) => /\|\d{4}-/.test(k))) { const c = await get(id), i = c && info(id, c); if (i) out.push(i); }
  return out.sort((a, b) => b.at - a.at);
}
/** Puts a whole copy in the place of what is there now (which becomes a copy itself first). The page must be loaded again afterwards. */
async function putBack(c: Copy): Promise<boolean> {
  const L = store(); if (!L || !whole(c.keys[SAVE] ?? null)) return false;
  const before = take();
  const old = Object.keys(L).filter((k) => plain(k)).map(k => [k,L.getItem(k)!] as const);
  L.removeItem(RESERVE);
  for (const [k] of old) L.removeItem(k);
  try { for (const [n, v] of Object.entries(c.keys)) if (plain(key(n)) && typeof v === "string") L.setItem(key(n), v); }
  catch {
    // The imported file may have filled the store with new keys before
    // failing. Clear that partial write before restoring the original bytes.
    for (const k of Object.keys(L)) if (plain(k)) L.removeItem(k);
    for (const [k, v] of old) L.setItem(k, v);
    return false;
  }
  window.clearTimeout(timer); timer = 0; closed = true; if (before) await tx("readwrite", (o) => { o.put(before, `${side()}|${stamp(before.at)}`); }); return true;
}
export async function useCopy(id: string): Promise<boolean> { const c = await get(id); return !!c && putBack(c); }

// ---- a file for another phone ----------------------------------------------------------------------------------
type File1 = { palabra: 1; at: number; keys: Record<string, string> };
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
  try {
    const o = JSON.parse(await f.text()) as File1; if (o?.palabra !== 1 || !o.keys || typeof o.keys !== "object" || !whole(o.keys[SAVE] ?? null) || (o.keys[MASTERY] !== undefined && !whole(o.keys[MASTERY]))) return null;
    const c: Copy = { at: Number(o.at) || Date.now(), keys: o.keys }, i = info("file", c); return i && { info: i, use: () => putBack(c) };
  } catch { return null; }
}
/** Asks the browser not to clear us when the phone is short of room (says yes or no without asking the player; Firefox would ask, so not there). */
export function stay(): void { try { if (!/firefox/i.test(navigator.userAgent)) void navigator.storage?.persist?.().catch(() => {}); } catch { /* */ } }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && !closed) window.setTimeout(() => void copyNow(), 0); });
// ---- two windows ----------------------------------------------------------------------------------------------
/** The browser tells the OTHER windows when something was written. This one is now the older one: it writes no more and starts afresh as soon as somebody comes back to it. */
if (typeof window !== "undefined") {
  let old = false; const fresh = (): void => { if (old) window.location.reload(); };
  window.addEventListener("storage", (e) => { if (e.key === key(SAVE) || e.key === key(MASTERY)) { old = closed = true; window.clearTimeout(timer); } });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") fresh(); });
  window.addEventListener("pointerdown", (e) => { if (old) { e.stopPropagation(); e.preventDefault(); fresh(); } }, { capture: true });
}
