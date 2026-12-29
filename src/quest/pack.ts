// One run owns one vocabulary draw. Nothing here is persisted as a second save.
import { type Word } from "./words";
import { builtLine, markSeen, rec, practiceChoice, record } from "./store";
import { shuffle } from "./draw";

// One capacity calculation for both the opening and the actual session.
export function gameRoom(def: { goal: number; action?: boolean; exam?: boolean }, level: number) {
  return def.goal + (def.exam || def.action ? 0 : Math.min(def.goal, 2 * Math.floor((level - 1) / 2)));
}

export class Pack {
  readonly shown = new Set<string>();
  readonly asked = new Set<string>();
  readonly missed = new Set<string>();
  readonly outside: string[] = [];
  readonly first = new Map<string, { right: boolean; choices: number }>();
  private readonly charged = new Set<string>();
  private readonly repeats = new Set<string>();
  readonly targets: Word[];
  readonly forms = new Map<string, Word[]>();
  constructor(
    readonly room: number,
    readonly words: Word[],
    readonly fresh: Word[],
    readonly sentences: { line: Word; parts: Word[] }[] = [],
    readonly retry?: Set<string>,
  ) {
    this.targets = sentences.length ? sentences.map((p) => p.line) : words;
    for (const w of words) this.forms.set(w.es, [w]);
    for (const p of sentences) this.forms.set(p.line.es, p.parts);
  }
  get review() {
    return this.retry ? this.words.filter((w) => this.retry!.has(w.es)) : this.words;
  }
  again() {
    const run = new Pack(this.room, this.words, [], this.sentences, new Set(this.missed));
    for (const w of this.words) run.charged.add(w.id);
    for (const w of this.words) if (!this.missed.has(w.es)) run.shown.add(w.es);
    return run;
  }
  find(es: string) {
    const w = this.words.find((v) => v.es === es);
    if (w) return w;
    this.outside.push(es);
    return this.words.find((t) => !this.asked.has(t.es)) ?? this.words[0];
  }
  prompt(es: string) {
    if (this.forms.has(es)) return es;
    this.outside.push(es);
    return this.targets.find((w) => !this.asked.has(w.es))?.es ?? this.targets[0].es;
  }
  practice(w: Word, right: boolean, choices: number) {
    const refresh = rec(w.id).refresh;
    if (refresh && refresh !== "shown") return;
    this.shown.add(w.es);
    if (!right) this.missed.add(w.es);
    if (this.first.has(w.es)) return;
    this.first.set(w.es, { right, choices });
    if (right && choices < 2) return; // forced by elimination
    if (!this.fresh.includes(w) && !this.retry) {
      // Snapshot the first unassisted retrieval before any correction.
      record(w.id, right, false, choices, !!w.emoji);
      this.charged.add(w.id);
    }
    practiceChoice(w.id, choices, right && !this.missed.has(w.es) && !!w.emoji);
    if (!right && this.fresh.includes(w)) markSeen(w.id);
  }
  // A phrase is one game move. Award at most one successful retrieval
  // to each of its real words, never to an unrelated synthetic phrase id.
  // A sentence built wrong costs its heart, but it does not say WHICH word he did not know: it takes nothing from the words
  // (before, one wrong order pushed three to six known words back to the start and stopped every new word).
  sentence(es: string, correct: boolean, assisted: boolean, choices: number) {
    if (!this.forms.has(es)) return;
    // Rotate even after a miss. Recency never grants mastery.
    builtLine(es);
    if (assisted || !correct || choices === 1) return;
    for (const w of new Set(this.forms.get(es))) {
      if (this.charged.has(w.id) || this.missed.has(w.es)) continue;
      record(w.id, true, false, choices);
      this.charged.add(w.id);
    }
  }
  // A clean recap already paid the scheduler. It did not pay the game
  // (daily word, transfer, miles). Only the first attempt can do that.
  cleanReview(w: Pick<Word, "es" | "id">): boolean {
    const recap = this.first.get(w.es);
    return !this.retry && !this.asked.has(w.es) && !!recap?.right && recap.choices > 1 && !this.missed.has(w.es);
  }
  // Answering the same word just after the backpack cannot promote it twice.
  answer(w: Pick<Word, "es" | "id">, right: boolean) {
    const parts = this.forms.get(w.es) ?? [this.find(w.es)];
    for (const part of parts) {
      this.asked.add(part.es);
      if (!right) this.missed.add(part.es);
    }
    return right && (this.charged.has(w.id) || this.missed.has(w.es));
  }
  deal(n: number, recent: string[], remaining: number, recall?: string, from?: Word[]) {
    const missing = (w: Word) => this.forms.get(w.es)!.some((p) => !this.asked.has(p.es));
    const priority = (w: Word) => this.forms.get(w.es)!.some((p) => this.missed.has(p.es));
    const valid = from?.map((w) => this.targets.find((t) => t.es === w.es && t.id === w.id));
    if (valid?.some((w) => !w)) this.outside.push(...from!.filter((_, i) => !valid[i]).map((w) => w.es));
    const pool = shuffle(valid && valid.length >= n && valid.every(Boolean) ? (valid as Word[]) : [...this.targets]);
    const open = pool.filter(missing);
    const repeat = pool.find(
      (w) => priority(w) && !missing(w) && !this.repeats.has(w.es) && !recent.slice(-2).includes(w.id),
    );
    const due = pool.find((w) => w.id === recall);
    const again = remaining > open.length ? (due ?? repeat) : undefined;
    if (again) this.repeats.add(again.es);
    const target =
      again ??
      open.find(priority) ??
      open[0] ??
      pool.find((w) => !recent.includes(w.id)) ??
      pool.find((w) => w.id !== recent.at(-1)) ??
      pool[0];
    // Company of the same kind comes first: paintings beside a word with a painting, written meanings beside a word without one (Round.ink).
    const other = (w: Word) => Number(!!w.emoji !== !!target.emoji);
    const others = pool
      .filter((w) => w !== target)
      .sort((a, b) => other(a) - other(b) || Number(missing(b)) - Number(missing(a)) || Number(priority(b)) - Number(priority(a)));
    return [target, ...others.slice(0, n - 1)];
  }
}
