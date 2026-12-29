/**
 * THE TRAVELLER'S BAG: food from the supper table of the palace. One of each kind fits in; the next game or road eats it all and lends its strength once.
 * It helps PLAY only, like the armor (never a better learning score, and an exam neither takes nor eats anything).
 */
import { finePerks, type Perks } from "./armor";
import { atFirstAnswer, S, commit } from "./store";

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
/**
 * THE HELPING HAND: whoever loses a game or a road gets one more heart for it the next time, and one more after every further loss (a game 2 at most, a road 3), until it is won.
 * It is saved: a child of six loses today, plays something else, and tries again tomorrow (the family of five, 28 Dec 2026: one road lost seven times in six days, because the help was forgotten
 * whenever the app was closed or another game came in between). Measured on 23 questions: who is right 78 times in 100 wins 34 of 100 roads without help, 56, 73 and 84 with it; who guesses between two pictures 0, 1, 3 and 5.
 */
export const helping = (id: string): number => S().fell?.[id] ?? 0;
export const comeback = (id: string, win: boolean): void => {
  const f = (S().fell ??= {});
  if (win) delete f[id]; else f[id] = Math.min(id.startsWith("camino-") ? 3 : 2, (f[id] ?? 0) + 1);
};
/** The strength for the play that starts now: the armor and whatever is in the bag. The bag is emptied with the first answer (or the end): a game that only opened has eaten nothing. */
export function playPerks(id = ""): Perks {
  const p = finePerks(), s = S(), n = (s.pn = (s.pn ?? 0) + 1);
  for (const k of ["lives", "hints", "shield", "revive"] as const) { const v = p[k], f = v % 1; p[k] = Math.floor(v) + (Math.floor((n + 1) * f) > Math.floor(n * f) ? 1 : 0); }
  eaten = FOODS.filter((f) => inBag(f.id));
  for (const f of eaten) p[f.gives] += 1;
  if (id) p.lives += helping(id);
  const now = eaten.map((f) => f.id); atFirstAnswer(now.length ? () => { const b = S(); b.bag = (b.bag ?? []).filter((f) => !now.includes(f as Food["id"])); commit(); } : null);
  commit();
  return p;
}
