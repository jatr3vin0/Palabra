/**
 * SEVERAL PLAYERS ON ONE PHONE (owner, 28 Dec 2026). A family shares a phone, never a pilgrim: each player has his own words, coins, armor and road.
 *  - Player 1 keeps the names everything always had, so nobody's progress had to be moved. Player 2 writes "p2:" before every name.
 *  - Changing the player only changes one number (`familia.who`) and loads the page again: no progress is ever carried around, so nothing can be lost when the phone dies in that moment,
 *    and a second window that is still open goes on writing to its own player.
 *  - A player exists as soon as he has chosen his pilgrim. He has a name (owner, 30 Dec 2026: "players put in their name as soon as they open the app") and an animal: a five-year-old cannot read a name.
 *    Names stay on this phone: they are never sent anywhere. Who does not want to write one goes on without it and is called like his animal.
 *  - At every start the phone asks who plays, also when only one plays here: a brother who picks the phone up finds his own place and does not play on in somebody else's game.
 * The parents' PIN belongs to the phone, not to a player.   Check: scripts/inspect/players.cjs
 */
import { drop, lay as set, look as get } from "./box";

const KIDS = "familia.kids", CHOSEN = "palabra.chosen";
const WHO = "familia.who", SIGNS = "familia.signs", ASKED = "familia.asked", PIN = "familia.pin", NAMES = "familia.names", SAVE = "palabra.quest.save.v1";
/** A family (owner's own: five). What does not fit into the small store any more moves to the second room (box.ts). */
export const MOST = 6;
export const ANIMALS = ["león", "gato", "perro", "paloma", "pez", "caballo", "conejo", "oveja"] as const;

const table = (k: string): Record<string, string> => { try { const o = JSON.parse(get(k) ?? "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const signs = () => table(SIGNS), names = () => table(NAMES);
/** What may stand on a card: one short line. */
export const NAME_MAX = 12;
export const cleanName = (t: string): string => [...t.normalize("NFC").replace(/[\p{Cc}\p{Cf}<>]/gu, "").replace(/\s+/g, " ").trim()].slice(0, NAME_MAX).join("").trim();
/** His name; "" = he has none (or did not want to write one). */
export const nameOf = (id: number): string => { const n = names()[id]; return typeof n === "string" ? cleanName(n) : ""; };
/** Has he been asked for his name already? */
export const namedOnce = (id: number): boolean => typeof names()[id] === "string";
export const nameEntry = (id: number, name: string): [string, string] => [NAMES, JSON.stringify({ ...names(), [id]: cleanName(name) })];
export const setName = (id: number, name: string): void => { set(...nameEntry(id, name)); };
/** Another animal for a player: only one that nobody has. */
export const setSign = (id: number, sign: string): void => { if (freeSigns().includes(sign)) set(SIGNS, JSON.stringify({ ...signs(), ...Object.fromEntries(players().map((p) => [p.id, p.sign])), [id]: sign })); };
/** The phone lost its small store and a copy brought his game back: his animal and his name come back with it, where nothing stands yet. */
export function relabel(id: number, sign?: unknown, name?: unknown): void {
  if (!signs()[id] && typeof sign === "string" && (ANIMALS as readonly string[]).includes(sign) && !Object.entries(signs()).some(([k, v]) => v === sign && Number(k) !== id)) set(SIGNS, JSON.stringify({ ...signs(), [id]: sign }));
  if (!namedOnce(id) && typeof name === "string" && name) setName(id, name);
}

/**
 * WHOSE GAME IS IT? A place can be erased and given to another child. Every game therefore has a name of its own (random letters, `familia.kids`), which its copies carry too: a copy of the child who had
 * this place before is never brought back by itself, and the parents see whose it was. No name = the game that was there before there were names.
 */
const kids = (): Record<string, string> => { try { const o = JSON.parse(get(KIDS) ?? "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } };
export const kid = (id = me): string | undefined => { const k = kids()[id]; return typeof k === "string" ? k : undefined; };
export const kidEntry = (id: number, k: string): [string, string] => [KIDS, JSON.stringify({ ...kids(), [id]: k })];
export const setKid = (id: number, k: string): void => { set(...kidEntry(id, k)); };
export const newKid = (id: number): void => setKid(id, Math.random().toString(36).slice(2, 8));

const known = (n: number): number => (Number.isInteger(n) && n >= 1 && n <= MOST ? n : 1);
let me = known(Number(get(WHO)));
export const who = (): number => me;
/** The second room (box.ts) was opened: read again who played last. */
export const rereadWho = (): void => { me = known(Number(get(WHO))); };
export const pre = (id = me): string => (id === 1 ? "" : `p${id}:`);
/** The real name of a store entry of this player. */
export const key = (k: string, id = me): string => pre(id) + k;

export type Player = { id: number; sign: string; /** "" = none */ name: string; gender: "boy" | "girl"; skin: number; stage: number; gear: Record<string, number>; route: number };
export const signOf = (id: number): string => signs()[id] ?? ANIMALS[id - 1];
export function players(): Player[] {
  const out: Player[] = [];
  for (let id = 1; id <= MOST; id++) {
    try {
      const s = JSON.parse(get(key(SAVE, id)) ?? "null") as (Omit<Player, "id" | "sign" | "name" | "gear"> & { gear?: Record<string, number> }) | null;
      if (s?.gender) out.push({ id, sign: signOf(id), name: nameOf(id), gender: s.gender, skin: s.skin ?? 0, stage: s.stage ?? 0, gear: s.gear ?? {}, route: s.route ?? 0 });
    } catch { /* damaged: keep.ts brings it back */ }
  }
  return out;
}
/** Has this place ever been given to somebody? */
export const expected = (id: number): boolean => !!signs()[id];
/** Animals nobody on this phone has yet. */
export const freeSigns = (): string[] => { const taken = players().map((p) => p.sign); return ANIMALS.filter((a) => !taken.includes(a)); };
/** From now on this player plays. In the running game the page must be loaded again afterwards (`asked` = then nobody is asked a second time). */
export function become(id: number, reload: boolean): boolean {
  if (!set(WHO, String(known(id)))) return false;
  if (reload) set(ASKED, "1"); else me = known(id);
  return true;
}
/**
 * A free place with its animal; 0 = the phone is full. `stay`: nobody plays here, so it is the place that was open last: whoever was erased by mistake still finds his copies there (keep.ts). The player is real only when he has chosen his pilgrim. A place somebody else is choosing for at this very moment (another window), or that
 * another child had, comes last.
 */
export function newPlayer(sign: string, name?: string, stay = false): number {
  const taken = players().map((p) => p.id), free = Array.from({ length: MOST }, (_, i) => i + 1).filter((id) => !taken.includes(id)), given = signs();
  const id = stay && free.includes(me) ? me : free.find((n) => !given[n]) ?? free[0]; if (!id) return 0;
  if (!set(SIGNS, JSON.stringify({ ...given, ...Object.fromEntries(taken.map((t) => [t, signOf(t)])), [id]: sign }))) return 0;
  if (!stay) newKid(id); // else the big store may only not have answered yet, and his old game must still be able to come back
  const { [id]: _, ...rest } = names(); void _; set(NAMES, JSON.stringify(name === undefined ? rest : { ...rest, [id]: cleanName(name) }));
  try { sessionStorage.setItem(CHOSEN, JSON.stringify([id, sign])); } catch { /* then the shared note has to do */ }
  return id;
}
/** The pilgrim is chosen: now the animal is his, whatever another window has written in the meantime. */
export function confirmSign(): void {
  try {
    const [id, sign] = JSON.parse(sessionStorage.getItem(CHOSEN) ?? "[]") as [number, string]; sessionStorage.removeItem(CHOSEN);
    if (id === me && sign && signOf(id) !== sign && freeSigns().includes(sign)) set(SIGNS, JSON.stringify({ ...signs(), [id]: sign }));
  } catch { /* */ }
}
/** The tests that are not about players go straight into the game, as it was before 30 Dec 2026 (quality/direct.cjs). */
export const direct = (): boolean => typeof window !== "undefined" && !!(window as unknown as { __palDirect?: 1 }).__palDirect;
/** At the start: "who" = who plays? "new" = nobody has played here yet: what is his name? "" = he has just been chosen. */
export function mustAsk(): "" | "who" | "new" {
  if (get(ASKED)) { drop(ASKED); return ""; }
  const all = players();
  if (direct()) return all.length > 1 || (all.length === 1 && all[0].id !== me) ? "who" : "";
  return all.length ? "who" : "new";
}
// The roads keep their own small notes (which object was explained already); they ask here for the name.
if (typeof window !== "undefined") (window as unknown as { __palKey?: typeof key }).__palKey = key;
/** The PIN of the phone. `old`: where it stood before there were several players. */
export function phonePin(old?: string): string { const p = get(PIN); if (p) return p; if (old) set(PIN, old); return old ?? ""; }
export const setPhonePin = (p: string): void => { set(PIN, p); };
