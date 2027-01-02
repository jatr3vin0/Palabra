import { sharp } from "../speed";

// A device preference is independent of a child's progress and survives a new trip.
const key = "palabra.secret.economy";
function stored() {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
export let economy = stored();
export function chooseEconomy(on: boolean) {
  economy = on;
  try {
    localStorage.setItem(key, on ? "1" : "0");
  } catch {
    /* private browsing */
  }
}

// Measure visible moving frames, never loading, orientation changes or paused time.
// As in the flying game, isolated spikes are harmless. Climbing back is deliberately slow.
export class Pace {
  light = economy;
  tier = this.light ? 2 : 0;
  setEconomy(on: boolean) {
    if (on === this.light) return;
    this.light = on;
    this.tier = on ? Math.max(2, this.tier) : 0;
    this.clear();
  }
  private elapsed = 0;
  private samples: number[] = [];
  private fast = 0;
  fps = 0;
  p95 = 0;
  scale(area: number) {
    const detail = [1, 0.81, 0.66, 0.61, 0.56][this.tier];
    if (this.light)
      return Math.min(
        sharp(),
        Math.sqrt(430000 / area),
        [1, 1, 1, 0.89, 0.76][this.tier],
      );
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
    this.p95 = Math.round(
      this.samples[Math.ceil(0.95 * this.samples.length) - 1],
    );
    const late = this.samples.filter((t) => t > 36).length;
    const old = this.tier;
    if (this.fps < 30 || (late >= 4 && late > this.samples.length / 4)) {
      this.tier = Math.min(4, old + 1);
      this.fast = 0;
    } else if (this.fps > 53 && late < 2) {
      this.fast += this.elapsed;
      if (this.fast > 8000) {
        this.tier = Math.max(this.light ? 2 : 0, old - 1);
        this.fast = 0;
      }
    } else this.fast = 0;
    this.elapsed = this.samples.length = 0;
    return this.tier !== old;
  }
}
