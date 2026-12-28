import type { Lesson } from "./lesson";
import { isPic, picFailed, picHere, preparePics } from "./pictos";
import { isNew } from "./srs";
import { clash, pickWords, pool, rec } from "./store";
import { pictureOf, type Word } from "./words";

const token = (w: Word) => w.emoji || pictureOf(w.es);

/** Replace the *whole* word, never just its painting. Keep reviews within
 * the child's known vocabulary. Fixed instructions must retain their verb. */
export async function checkedWords(words: Word[], alternatives: () => Word[], fixed: Word[] = []) {
  await preparePics([...words, ...fixed].map(token));
  if (!words.some(w => picFailed(token(w)))) return words;
  const result = words.slice(), candidates = alternatives().filter(w => isPic(w.emoji));
  for (const [i, word] of words.entries()) {
    if (!picFailed(token(word)) || /^(ord|ph)-/.test(word.id)) continue;
    const eligible = candidates.filter(w => !picFailed(w.emoji) && (isNew(rec(word.id)) || !isNew(rec(w.id)))
      && ![...fixed, ...result].some(other => other.id === w.id || token(other) === w.emoji || clash(w, other)));
    while (eligible.length) {
      const ready = eligible.filter(w => picHere(w.emoji));
      const batch = pickWords(4, ready.length ? ready : eligible);
      if (!batch.length) break;
      await preparePics(batch.map(w => w.emoji));
      const next = batch.find(w => picHere(w.emoji));
      if (next) { result[i] = next; break; }
      for (const w of batch) eligible.splice(eligible.indexOf(w), 1);
    }
  }
  return result;
}

export async function checkedLesson(lesson: Lesson, focus?: Word[] | null) {
  if(lesson.pack) {
    await preparePics(lesson.pack.words.map(token));
    return lesson;
  }
  const available = () => focus && focus.length >= 5 ? focus : pool();
  // The arcade also draws reviews and distractors during play.
  const review = lesson.road == null ? pickWords(16, available().filter(w => !isNew(rec(w.id)) && isPic(w.emoji))) : [];
  const [items] = await Promise.all([
    checkedWords(lesson.items, available, [...lesson.basics, ...lesson.how]),
    preparePics(review.map(token)),
  ]);
  return { ...lesson, items };
}
