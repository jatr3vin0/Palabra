import type { Word } from "../words";
import { BY_ES, distinctPictures } from "./link";

// Read the frozen questions, including the flights. A second draw from the
// learning engine can legitimately choose a different set of reviews.
export function recapBoards(runs: readonly string[][]): Word[][] {
  const seen = new Set<string>();
  const boards: Word[][] = [];
  for (const es of runs.flat()) {
    const word = BY_ES.get(es);
    if (!word || seen.has(word.id)) continue;
    seen.add(word.id);
    const card = { ...word, es };
    const board = boards.find(row => row.length < 4 && row.every(other =>
      card.emoji ? !!other.emoji && distinctPictures(card, other) : !other.emoji));
    if (board) board.push(card);
    else boards.push([card]);
  }
  // Avoid a lone card when there is a compatible group to share.
  for (const row of boards) {
    if (row.length !== 1) continue;
    const card = row[0];
    const donor = boards.find(b => b.length >= 3 && b.some(w => card.emoji
      ? !!w.emoji && distinctPictures(card, w) : !w.emoji));
    if (donor) row.push(...donor.splice(donor.findIndex(w => !card.emoji || distinctPictures(card, w)), 1));
  }
  return boards;
}
