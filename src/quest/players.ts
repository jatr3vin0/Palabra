/**
 * SEVERAL PLAYERS ON ONE PHONE (owner, 28 Dec 2026). A family shares a phone, never a pilgrim: each player has his own words, coins, armor and road.
 *  - Player 1 keeps the names everything always had, so nobody's progress had to be moved. Player 2 writes "p2:" before every name.
 *  - Changing the player only changes one number (`familia.who`) and loads the page again: no progress is ever carried around, so nothing can be lost when the phone dies in that moment,
 *    and a second window that is still open goes on writing to its own player.
 *  - A player exists as soon as he has chosen his pilgrim. He is recognised by his animal: a five-year-old cannot read a name, and nobody has to type one.
 * The parents' PIN belongs to the phone, not to a player.   Check: scripts/inspect/players.cjs
 */
const WHO = "familia.who", SIGNS = "familia.signs", ASKED = "familia.asked", PIN = "familia.pin", SAVE = "palabra.quest.save.v1";
/** Four fit into the room a phone gives (keep.ts). */
export const MOST = 4;
export const ANIMALS = ["león", "gato", "perro", "paloma", "pez", "caballo", "conejo", "oveja"] as const;

const store = (): Storage | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };
const get = (k: string): string | null => { try { return store()?.getItem(k) ?? null; } catch { return null; } };
const set = (k: string, v: string): boolean => { try { store()!.setItem(k, v); return true; } catch { return false; } };
const drop = (k: string): void => { try { store()?.removeItem(k); } catch { /* */ } };
const signs = (): Record<string, string> => { try { const o = JSON.parse(get(SIGNS) ?? "{}"); return o && typeof o === "object" ? o : {}; } catch { return {}; } };

const known = (n: number): number => (Number.isInteger(n) && n >= 1 && n <= MOST ? n : 1);
let me = known(Number(get(WHO)));
export const who = (): number => me;
export const pre = (id = me): string => (id === 1 ? "" : `p${id}:`);
/** The real name of a store entry of this player. */
export const key = (k: string, id = me): string => pre(id) + k;

export type Player = { id: number; sign: string; gender: "boy" | "girl"; skin: number; stage: number; gear: Record<string, number>; route: number };
export const signOf = (id: number): string => signs()[id] ?? ANIMALS[id - 1];
export function players(): Player[] {
  const out: Player[] = [];
  for (let id = 1; id <= MOST; id++) {
    try {
      const s = JSON.parse(get(key(SAVE, id)) ?? "null") as (Omit<Player, "id" | "sign" | "gear"> & { gear?: Record<string, number> }) | null;
      if (s?.gender) out.push({ id, sign: signOf(id), gender: s.gender, skin: s.skin ?? 0, stage: s.stage ?? 0, gear: s.gear ?? {}, route: s.route ?? 0 });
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
/** A free place with its animal; 0 = the phone is full. The player is real only when he has chosen his pilgrim. */
export function newPlayer(sign: string): number {
  const taken = players().map((p) => p.id);
  for (let id = 1; id <= MOST; id++) if (!taken.includes(id)) return set(SIGNS, JSON.stringify({ ...signs(), ...Object.fromEntries(taken.map((t) => [t, signOf(t)])), [id]: sign })) ? id : 0;
  return 0;
}
/** At the start: is the question "¿Quién juega?" needed? One player on the phone is never asked. */
export function mustAsk(): boolean {
  if (get(ASKED)) { drop(ASKED); return false; }
  const all = players();
  return all.length > 1 || (all.length === 1 && all[0].id !== me);
}
// The roads keep their own small notes (which object was explained already); they ask here for the name.
if (typeof window !== "undefined") (window as unknown as { __palKey?: typeof key }).__palKey = key;
/** The PIN of the phone. `old`: where it stood before there were several players. */
export function phonePin(old?: string): string { const p = get(PIN); if (p) return p; if (old) set(PIN, old); return old ?? ""; }
export const setPhonePin = (p: string): void => { set(PIN, p); };
