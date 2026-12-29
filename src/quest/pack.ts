// One run owns one vocabulary draw. Nothing here is persisted as a second save.
import { type Word } from "./words";
import { GAP, recallGap, type Cue } from "./srs";
import { applied, prepared, supported, builtLine, markSeen, rec, practiceChoice, record } from "./store";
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
  private readonly corrections = new Set<string>();
  // Repeat a missed call once. On another miss the hand-guided correct
  // action itself finishes that card. Its original error stays recorded.
  retryMiss(w: Word, phase: "recap" | "find") {
    const key = phase + "/" + w.es;
    if (this.corrections.has(key)) return false;
    this.corrections.add(key);
    return true;
  }
  private readonly ready = new Set<string>();
  private readonly guided = new Set<string>();
  // The review and its use in play are one observation. Keep the gap
  // from BEFORE the review, even when the player pauses during play.
  private readonly gaps = new Map<string, number>();
  recallGap(id: string) { return this.gaps.get(id) ?? 0; }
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
    // A single record would repeat for the entire track. Reuse its
    // real cargo between crossings, including its recorded sound and art.
    this.targets = sentences.length === 1 ? [sentences[0].line, ...words]
      : sentences.length ? sentences.map((p) => p.line) : words;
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
  help(w: Word) {
    this.shown.add(w.es);
    this.guided.add(w.id);
    this.charged.add(w.id);
    supported(w.id);
  }
  practice(w: Word, right: boolean, choices: number, cue: Cue = w.emoji ? "picture" : "meaning") {
    const c = rec(w.id);
    if (c.refresh && c.refresh !== "shown") return;
    this.shown.add(w.es);
    if (!right) this.missed.add(w.es);
    if (this.first.has(w.es) || this.guided.has(w.id) || this.retry) {
      supported(w.id);
      return;
    }
    this.first.set(w.es, { right, choices });
    const fresh = this.fresh.includes(w);
    const gap = recallGap(c, Date.now());
    const warm = fresh || !!c.refresh || gap < GAP[0];
    if (fresh && right && choices > 1) this.ready.add(w.id);
    if (right && (choices < 2 || warm)) {
      // Accept the choice and keep play rewards. Never count a newly shown
      // answer, or the last possibility, as an independent test.
      this.help(w);
    } else if (!fresh) {
      if (right) this.gaps.set(w.id, gap);
      record(w.id, right, false, choices, !!w.emoji, false, cue);
      this.charged.add(w.id);
    }
    if (choices > 1) practiceChoice(w.id, choices, right && !this.missed.has(w.es) && !!w.emoji);
    if (!right && fresh) { markSeen(w.id); this.help(w); }
  }
  // Order is evidence about a whole phrase. Its individual words can
  // receive independent credit in a later word-level check.
  sentence(es: string, _correct: boolean, _assisted: boolean, _choices: number) {
    if (this.sentences.some(p=>p.line.es === es)) builtLine(es);
  }
  independent(w: Pick<Word, "es" | "id">) {
    return this.cleanReview(w) && !this.guided.has(w.id);
  }
  // A clean recap already paid the scheduler. It did not pay the game
  // (daily word, transfer, miles). Only the first attempt can do that.
  cleanReview(w: Pick<Word, "es" | "id">): boolean {
    const recap = this.first.get(w.es);
    return !this.retry && !this.asked.has(w.es) && !!recap?.right && recap.choices > 1 && !this.missed.has(w.es);
  }
  // Answering the same word just after the backpack cannot promote it twice.
  answer(w: Pick<Word, "es" | "id">, right: boolean, assisted = false) {
    if (!this.sentences.length && right && !assisted && this.cleanReview(w)) {
      if (this.ready.has(w.id)) prepared(w.id);
      else if (this.independent(w)) applied(w.id);
    }
    const parts = this.forms.get(w.es) ?? [this.find(w.es)];
    for (const part of parts) {
      // Immediate feedback, including a guided landing or the words of
      // a sentence, is a new exposure for the NEXT pack only.
      if (this.shown.has(part.es)) supported(part.id);
      this.asked.add(part.es);
      if (!right) this.missed.add(part.es);
    }
    // A second observation amid movement, collisions or timing cannot
    // overrule the deliberate first choice, in either direction.
    return this.charged.has(w.id) || (right && this.missed.has(w.es));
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
    const cargo = this.sentences.length === 1;
    const full = cargo ? pool.find(w => w === this.sentences[0].line) : undefined;
    const target =
      (full && (!this.asked.size || !recent.slice(-2).includes(full.id)) ? full : undefined) ??
      again ??
      open.find(priority) ??
      open[0] ??
      // Two starter recordings should not teach ABAB. Draw either,
      // but never play one three times in succession.
      (this.sentences.length === 2 && recent.at(-1) !== recent.at(-2) ? pool[0] : undefined) ??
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
