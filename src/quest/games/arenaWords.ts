import type { GameCtx } from "../engine";
import type { Word } from "../words";

type CompletedWord = Pick<Word, "id" | "es" | "en" | "emoji">;

export function arenaWords(c: GameCtx) {
  const recent: Word[] = [];
  function remember(word: CompletedWord) {
    if (recent.some((w) => w.id === word.id || w.es === word.es || w.en === word.en)) return;
    if (recent.length === 9) recent.shift();
    recent.push({ ...word, cat: "" });
  }
  function deal(words: Word[], offset: number) {
    if (recent.length < 3)
      for (const word of c.round(3, { speak: false }).options) remember(word);
    for (let i = 0; i < 3; i++)
      words[i] = recent[(i + offset) % recent.length];
    return Math.min(3, recent.length);
  }
  return { remember, deal };
}
