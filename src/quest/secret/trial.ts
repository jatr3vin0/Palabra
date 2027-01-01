import type { Game } from "./game";
import { fairLines as F } from "./fairLines";
import { story } from "./stories";

// Durations are lower bounds. With the sound on, finish the spoken line before
// changing speaker. There is no reaction deadline for a child at the gate.
const script = {
  gift: { speaker: "fiel", line: F.gift, duration: 2.5, next: "offer" },
  offer: { speaker: "guardia", line: F.offer, duration: 2.3, next: "choice" },
  choice: { speaker: "fiel", line: F.book, duration: 4, next: "truth" },
  trap: { speaker: "fiel", line: F.trap, duration: 3.3, next: "truth" },
  truth: { speaker: "fiel", line: F.truth, duration: 2.24, next: "arrest" },
  arrest: { speaker: "guardia", line: F.halt, duration: 1.62, next: "warning" },
  warning: { speaker: "fiel", line: F.flee, duration: 3.38, next: "run" },
  run: {
    speaker: "esperanza",
    line: story.esperanza,
    duration: 5.5,
    next: null,
  },
} as const;
export type Step = keyof typeof script;

export class Trial {
  step: Step = "gift";
  age = 0;
  get cue() {
    return script[this.step];
  }
  get ready() {
    return this.step === "warning" && this.age >= this.cue.duration;
  }
  get deep() {
    return this.cue.speaker === "guardia";
  }
  snapshot() {
    return { step: this.step, age: this.age };
  }
  static restore(data: { step: Step; age: number }) {
    if (
      !Object.prototype.hasOwnProperty.call(script, data.step) ||
      !Number.isFinite(data.age) ||
      data.age < 0 ||
      data.age > script[data.step].duration
    )
      return;
    const result = new Trial();
    result.step = data.step;
    result.age = data.age;
    return result;
  }
  show(g: Game) {
    g.cue(this.cue.line, this.deep);
    if (this.step === "gift") g.audio.fx("sparkle", 0.9, 3);
    if (this.step === "offer") g.audio.fx("bell", 0.84, -4);
    if (this.step === "arrest") {
      g.audio.fx("gong");
      g.audio.fx("metal", 0.87, -3, 0.45);
    }
    if (this.step === "warning") g.audio.fx("chain", 0.7);
    if (this.step === "run") g.audio.fx("wind");
  }
  private advance(g: Game) {
    const next = this.cue.next;
    if (!next) return;
    this.age = 0;
    this.step = next;
    this.show(g);
  }
  choose(g: Game, item: "book" | "crown") {
    if (g.suspended || this.step !== "choice" || this.age < 0.38) return;
    if (item === "book") {
      if (g.heal()) g.audio.fx("sparkle");
      this.advance(g);
    } else {
      this.step = "trap";
      this.age = 0;
      this.show(g);
      g.audio.fx("metal");
    }
  }
  flee(g: Game) {
    if (this.step === "choice") this.choose(g, "book");
    else if (!g.suspended && this.ready) this.advance(g);
  }
  tick(g: Game, dt: number) {
    const old = this.age;
    this.age = Math.min(this.cue.duration, old + dt);
    if (this.step === "choice") return false;
    if (this.step === "warning") {
      if (old < 3.14 && this.age >= 3.14) {
        g.audio.fx("gate");
        g.shake = 0.075;
      }
      if (this.ready && old < this.age) g.changed++;
      return false;
    }
    if (
      this.step === "run" &&
      this.age > 1 &&
      Math.floor(old * 4) !== Math.floor(this.age * 4)
    )
      g.audio.fx("stepwood", 0.47, Math.floor(this.age * 4) % 2 ? 2 : -2);
    if (this.age < this.cue.duration || g.audio.busy) return false;
    if (this.step === "run") return true;
    this.advance(g);
    return false;
  }
}
