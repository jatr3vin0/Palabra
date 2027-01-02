import type { Run } from "./run";

// Both counters advance exclusively under player control. A duel stops
// the course clock and advances its own instead. Menus, the radio itself,
// corrections and the power picker advance neither.
export class RadioClock {
  private next: number;
  private time(s: Run) {
    return s.t + s.duel.elapsed;
  }
  constructor(s: Run, remaining = 16) {
    this.next = this.time(s) + remaining;
  }
  remaining(s: Run) {
    return this.next - this.time(s);
  }
  ready(s: Run) {
    const now = this.time(s);
    if (s.duel.blocking) {
      // Never interrupt a volley, even with a word already due.
      this.next = Math.max(this.next, now + 2);
      return false;
    }
    if (now < this.next) return false;
    this.next = now + 16;
    return true;
  }
}
