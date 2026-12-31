// Real render intervals only. Game time is clamped and slowed for learners.
// A single slow request (voice, first shader, rotation) must not downgrade a device.
const scales = [1, 0.82, 0.68, 0.55];
export class FlightQuality {
  tier = 0;
  private last = -1;
  private frames = 0;
  private time = 0;
  private slow = 0;
  private stable = 0;
  get scale() {
    return scales[this.tier];
  }

  interrupt() {
    this.last = -1;
    this.frames = this.time = this.slow = this.stable = 0;
  }
  frame(now: number, moving = true) {
    const ms = this.last >= 0 ? now - this.last : 0;
    this.last = now;
    if (ms <= 0) return 0;
    // The diagnostic log includes the radio, but a still backdrop cannot
    // demonstrate GPU headroom. Start a fresh sample when moving again.
    if (!moving) {
      this.time = this.frames = this.slow = 0;
      return ms;
    }
    this.time += ms;
    this.frames++;
    if (ms > 35) this.slow++;
    if (this.time >= 1250) {
      // Leave a device with even 30 Hz delivery alone. Demand several slow
      // frames before stepping down, and sustained headroom before stepping up.
      const fps = (1000 * this.frames) / this.time;
      if (this.slow >= 4 && (fps < 29 || this.slow > this.frames / 4)) {
        this.tier = Math.min(scales.length - 1, this.tier + 1);
        this.stable = 0;
      } else if (fps > 54 && this.slow < 2) {
        this.stable += this.time;
        if (this.tier && this.stable >= 7500) {
          this.tier--;
          this.stable = 0;
        }
      } else this.stable = 0;
      this.frames = this.time = this.slow = 0;
    }
    return ms;
  }
}

// Only allocated by the optional diagnostic URL. Fixed size, no event log,
// no saves or words, no network. The histogram avoids sorting during play.
export class Times {
  frames = 0;
  ms = 0;
  worst = 0;
  stalls = 0;
  bins = new Uint32Array(501);
  add(ms: number) {
    this.ms += ms;
    this.frames++;
    if (ms > 50) this.stalls++;
    this.worst = Math.max(this.worst, ms);
    this.bins[Math.min(500, Math.round(ms))]++;
  }
  get fps() {
    return (this.frames * 1000) / this.ms;
  }
  get p95() {
    let left = Math.ceil(this.frames * 0.95);
    for (let i = 0; i < this.bins.length; i++) {
      left -= this.bins[i];
      if (left <= 0) return i === 500 ? "500+" : String(i);
    }
    return "–";
  }
}
export class FlightLog {
  rows = Array.from({ length: 9 }, () => new Times());
  minScale = 1;
  private count = 0;
  private interval = 0;
  private previous = 1;
  private onset = 0;
  record(ms: number, phase: string, leg: number, scale: number) {
    // This extra row overlaps the others. Include the interval that
    // constructed the prompt and the first half second of its rendering.
    if (phase === "supply" && this.previous !== 2) this.onset = 500;
    if (ms > 0) {
      if (this.onset > 0) {
        this.rows[8].add(ms);
        this.onset -= ms;
      }

      this.rows[0].add(ms);
      this.rows[this.previous].add(ms);
      this.interval += ms;
      this.count++;
      if (this.interval >= 1000) {
        const badge = document.getElementById("fps");
        if (badge) badge.textContent = Math.round((1000 * this.count) / this.interval) + " FPS";
        this.count = this.interval = 0;
      }
    }
    this.previous =
      phase === "operation" || phase === "upgrade"
        ? 7
        : phase === "supply"
          ? 2
          : phase === "chase"
            ? leg + 2
            : phase === "boss" || phase === "fall"
              ? 6
              : 1;
    this.minScale = Math.min(scale, this.minScale);
  }
}
