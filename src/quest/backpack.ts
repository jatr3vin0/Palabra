import { shuffle, sided } from "./draw";
import type { Pack } from "./pack";
import type { Word } from "./words";

/** The line records the current target through the end of its animation.
 * Only replace its seat. Refill order must never determine question order. */
export class BackpackDeck {
  readonly line: Word[];
  readonly seats: Word[];
  private readonly firstPass: number;
  choices: number;

  constructor(private pack: Pack, cols = 3) {
    this.line = shuffle([...pack.review]);
    this.firstPass = this.line.length;
    this.seats = sided(shuffle([...this.line, ...pack.words.filter(w => !this.line.includes(w))].slice(0, 6)), w => w.es, cols);
    this.choices = Math.min(this.firstPass, this.seats.length);
  }

  advance(step: number) {
    const word = this.line[step], next = step + 1;
    const rest = this.line.slice(next);
    if (!rest.length) return;
    // Prioritize unasked cards, including when every visible card was missed.
    const refill = rest.find(t => !this.seats.includes(t)) ??
      (rest.includes(word) ? undefined : this.pack.words.find(t => !this.seats.includes(t)));
    if (refill) this.seats[this.seats.indexOf(word)] = refill;
    // Keep corrections behind the first pass. A lone remaining possibility
    // is practice, even on a full board. Avoid immediate repeats where possible.
    const available = rest.filter((w, i) =>
      (next >= this.firstPass || next + i < this.firstPass) && this.seats.includes(w));
    const pool = available.length > 1 ? available.filter(w => w !== word) : available;
    this.choices = pool.length;
    const j = this.line.indexOf(pool[Math.floor(Math.random() * pool.length)], next);
    [this.line[next], this.line[j]] = [this.line[j], this.line[next]];
  }
}
