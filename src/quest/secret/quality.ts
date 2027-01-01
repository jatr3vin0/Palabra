import { sharp } from "../speed";

// Measure visible moving frames, never loading, orientation changes or paused time.
// As in the flying game, isolated spikes are harmless. Climbing back is deliberately slow.
export class Pace {
  tier = 0;
  private elapsed = 0;
  private samples: number[] = [];
  private fast = 0;
  fps = 0;
  p95 = 0;
  scale(area: number) {
    const detail = [1, 0.81, 0.66, 0.61, 0.56][this.tier];
    return Math.min(sharp(), Math.min(2, Math.sqrt(2080000 / area)) * detail);
  }
  clear() {
    this.elapsed = this.fast = this.samples.length = 0;
  }
  tick(ms: number) {
    if (!ms || ms > 600) return false;
    this.elapsed += ms;
    this.samples.push(ms);
    if (this.elapsed < 1350) return false;
    this.samples.sort((a, b) => a - b);
    this.fps = Math.round((this.samples.length * 1000) / this.elapsed);
    this.p95 = Math.round(this.samples[Math.ceil(0.95 * this.samples.length) - 1]);
    const late = this.samples.filter((t) => t > 36).length;
    const old = this.tier;
    if (late >= 4 && (this.fps < 29 || late > this.samples.length / 4)) {
      this.tier = Math.min(4, old + 1);
      this.fast = 0;
    } else if (this.fps > 53 && late < 2) {
      this.fast += this.elapsed;
      if (this.fast > 8000) {
        this.tier = Math.max(0, old - 1);
        this.fast = 0;
      }
    } else this.fast = 0;
    this.elapsed = this.samples.length = 0;
    return this.tier !== old;
  }
}
