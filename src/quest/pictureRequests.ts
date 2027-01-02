// A host decides where a picture belongs. Only the shared engine can decide
// which words this player should hear. One canonical Word carries the ID,
// exact narrator key and checked atlas tile through the entire interaction.
import { hasClip } from "~/lib/voice";
import { BY_ID, SPELLED, type Word } from "./words";
import { isOwn, pictureLabel } from "./pictos";
import { clash } from "./clash";
import { isNew, plan, type Card } from "./srs";
import { pool, rec, lessonRoom } from "./store";

export type PictureRequest = { word: Word; choices: Word[] };
export function pictured(w: Word | undefined, voiced = hasClip): w is Word {
  return (
    !!w &&
    BY_ID[w.id] === w &&
    isOwn(w.emoji) &&
    SPELLED.get(pictureLabel(w.emoji)) === w &&
    voiced(w.es)
  );
}

function different(a: Word, b: Word) {
  return a.id !== b.id && a.emoji !== b.emoji && !clash(a, b);
}

export function validRequest(
  { word, choices }: PictureRequest,
  voiced = hasClip,
) {
  return (
    choices.length === 4 &&
    choices.includes(word) &&
    choices.every(
      (w, i) =>
        pictured(w, voiced) &&
        choices.slice(0, i).every((a) => different(a, w)),
    )
  );
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// For a physical prop, pass a compatibility predicate. A picture token can
// stand for any painted word, including a verb. Never fill with a text card.
export function pictureRequests({
  words = pool(),
  cards = rec,
  voiced = hasClip,
  room = lessonRoom(),
  fits = () => true,
  now = Date.now(),
  avoid = new Set<string>(),
}: {
  words?: readonly Word[];
  cards?: (id: string) => Card;
  voiced?: (text: string) => boolean;
  room?: number;
  fits?: (w: Word) => boolean;
  now?: number;
  avoid?: ReadonlySet<string>;
} = {}): PictureRequest[] {
  const bank = [...new Set(words)].filter((w) => pictured(w, voiced));
  if (bank.length < 4) return [];
  const targets = bank.filter((w) => !avoid.has(w.id) && fits(w));
  const missed = targets
    .filter(({ id }) => {
      const c = cards(id);
      return c.wrong > 0 && !c.streak && c.due <= now;
    })
    .sort((a, b) => cards(a.id).due - cards(b.id).due);
  // Give the oldest due miss the first free encounter.
  const priority = missed[0]?.id;
  const remaining = targets.filter((w) => w.id !== priority);
  const old = bank.filter((w) => !isNew(cards(w.id)));
  const ids = shuffle(remaining.map((w) => w.id));
  const next = plan({
    pool: ids,
    current: ids,
    cards,
    now,
    n: priority ? 2 : 3,
    maxNew: old.length ? Math.min(room, 1) : Math.min(room, 3),
  });
  if (priority) next.unshift(priority);
  // In a small starter pool prefer a second use over an unrelated new word.
  if (next.length < 3)
    for (const w of targets) {
      if (!isNew(cards(w.id)) && !next.includes(w.id)) next.push(w.id);
      if (next.length === 3) break;
    }
  const requests: PictureRequest[] = [];
  for (const id of next) {
    const word = BY_ID[id],
      choices = [word];
    for (const group of [old, bank]) {
      for (const w of shuffle(group.slice())) {
        if (choices.every((a) => different(a, w))) choices.push(w);
        if (choices.length === 4) break;
      }
      if (choices.length === 4) break;
    }
    if (choices.length === 4)
      requests.push({ word, choices: shuffle(choices) });
  }
  return requests;
}
