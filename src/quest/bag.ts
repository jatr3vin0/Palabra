/**
 * THE TRAVELLER'S BAG: food from the supper table of the palace. One of each kind fits in; the next game or road eats it all and lends its strength once.
 * It helps PLAY only, like the armor (never a better learning score, and an exam neither takes nor eats anything).
 */
import { finePerks, type Perks } from "./armor";
import { S, commit } from "./store";

export type Food = { id: "pan" | "miel" | "queso"; say: string; en: string; icon: string; cost: number; gives: "lives" | "hints" | "shield"; pic: string };
export const FOODS: Food[] = [
  { id: "pan", say: "El pan", en: "the bread", icon: "🍞", cost: 10, gives: "lives", pic: "pwheart" },
  { id: "miel", say: "miel", en: "the honey", icon: "🍯", cost: 10, gives: "hints", pic: "pwhint" },
  { id: "queso", say: "El queso", en: "the cheese", icon: "🧀", cost: 15, gives: "shield", pic: "pwguard" },
];
export const inBag = (id: Food["id"]): boolean => (S().bag ?? []).includes(id);
export function buyFood(f: Food): boolean {
  const s = S();
  if (inBag(f.id) || s.coins < f.cost) return false;
  s.coins -= f.cost; (s.bag ??= []).push(f.id); commit();
  return true;
}
/** The food this play has just eaten: shown once, big, when the play begins (Fed in QuestApp). */
let eaten: Food[] = [];
export const justEaten = (): Food[] => { const e = eaten; eaten = []; return e; };
/** Whoever has just lost gets one more heart for the same game or road, two after a second loss: he comes back stronger instead of giving up. A win, or another game, ends it. */
let fell = { id: "", n: 0 };
export const comeback = (id: string, win: boolean): void => { fell = win ? { id: "", n: 0 } : { id, n: fell.id === id ? Math.min(2, fell.n + 1) : 1 }; };
/** The strength for the play that starts now: the armor and whatever is in the bag. The bag is empty afterwards. */
export function playPerks(id = ""): Perks {
  const p = finePerks(), s = S(), n = (s.pn = (s.pn ?? 0) + 1);
  for (const k of ["lives", "hints", "shield", "revive"] as const) { const v = p[k], f = v % 1; p[k] = Math.floor(v) + (Math.floor((n + 1) * f) > Math.floor(n * f) ? 1 : 0); }
  eaten = FOODS.filter((f) => inBag(f.id));
  for (const f of eaten) p[f.gives] += 1;
  if (id && id === fell.id) p.lives += fell.n;
  if (eaten.length) s.bag = [];
  commit();
  return p;
}
