import { key, kid } from "../players";
import { BY_ID } from "../words";
import type { Game } from "./game";

export type Entry = {
  won: boolean;
  clean: boolean;
  stars: number;
  words: string[];
};
const blank = (): Entry => ({ won: false, clean: false, stars: 0, words: [] });
export const starCount = (n: number) =>
  Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0;
export function validWords(ids: unknown): string[] {
  return Array.isArray(ids)
    ? [
        ...new Set(
          ids.filter((id) => typeof id === "string" && BY_ID[id]?.emoji),
        ),
      ].slice(0, 3)
    : [];
}
export const journalKey = () => key("secret-journey:" + (kid() ?? ""));

export function readJournal(id: string): Entry[] {
  const book = Array.from({ length: 12 }, blank);
  try {
    const entries = JSON.parse(localStorage.getItem(id) ?? "null");
    if (Array.isArray(entries))
      entries.slice(0, 12).forEach((e, i) => {
        if (!e) return;
        book[i] = {
          won: e.won === true,
          clean: e.won === true && e.clean === true,
          stars: starCount(e.stars),
          words: validWords(e.words),
        };
      });
  } catch {
    /* Private browsing can still show the current expedition. */
  }
  return book;
}

// Last door's missed words first. Read-only practice, no grades or shortcuts.
export function remember(g: Game, previous: Entry): Entry {
  const win = g.phase === "win" || g.phase === "opening";
  const words = validWords([
    ...g.reviewWords,
    ...g.pack.rounds.slice(-g.lockCount).map((r) => r.word.id),
  ]);
  return {
    won: previous.won || win,
    clean: previous.clean || (win && g.tries === g.skills.revive),
    stars: Math.max(previous.stars, g.stars),
    words,
  };
}

export function recordJourney(g: Game, id: string) {
  const book = readJournal(id);
  const i = g.level - 1;
  book[i] = remember(g, book[i]);
  try {
    localStorage.setItem(id, JSON.stringify(book));
  } catch {
    /* no impact on the playable save */
  }
}
