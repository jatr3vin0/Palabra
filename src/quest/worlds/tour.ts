import type { Id } from "./chart";
import { Run, idle } from "./run";
import { turn } from "./Yoke";
import { Times } from "./performance";

// A fixed itinerary and seed let two phones compare the same course.
// Navigation and campaign progress have no part in this test.
export const tour: readonly [Id, number, string][] = [
  ["aviones", 1, "Flight"],
  ["flipper", 9, "Pinball"],
  ["carrera", 7, "Race"],
  ["selva", 4, "Jungle"],
  ["laberinto", 8, "Maze"],
  ["aviones", 12, "Boss"],
];
export const legMs = 60000;
export const prompts = [7000, 9500, 12000, 31500, 34000, 54000, 56500];
export const radioMs = 1450;

export class AutoPilot {
  run: Run;
  private last = false;
  private grip = { center: 0, radius: 36 };
  private ticks = 0;
  private x = 0;
  axis = 0;
  action = false;
  turns = 0;
  constructor(public index: number) {
    const [id, level] = tour[index];
    this.run = new Run(id, level, true);
    // Advance only the flight simulation to the final encounter before
    // timing it. Do not synthesize a boss or include preparation in FPS.
    if (index === tour.length - 1) {
      for (let i = 0; i < 11000 && !this.run.boss && !this.run.ended; i++) this.follow(1 / 30);
      if (!this.run.boss) throw Error("Route");
    }
  }
  private follow(dt: number) {
    const s = this.run,
      h = s.hint();
    const u = { aim: true, x: h.x, z: h.z, fire: h.action, down: h.action && !this.last };
    this.last = h.action;
    this.action = h.action;
    this.axis = Math.max(-1, Math.min(1, (h.x - s.x) * 2));
    if (u.down) s.trigger(u.x, u.z);
    s.step(dt, u);
  }
  step() {
    // Exercise the same axis calculation as a thumb sliding through both
    // stops. Measure the resulting aircraft movement, not just the input.
    if (this.index === 0 && this.ticks < 120) {
      const t = this.ticks++,
        u = idle();
      if (t === 0 || t === 30 || t === 90) this.x = this.run.x;
      u.x = this.axis = turn(this.grip, t < 30 ? 68 : t < 90 ? -70 : 4);
      this.run.step(1 / 60, u);
      if (((t === 29 || t === 119) && this.run.x > this.x + 1) || (t === 89 && this.run.x < this.x - 1))
        this.turns++;
    } else this.follow(1 / 60);
  }
}

// Only count intervals between actual 3D draws. Radio screens are mostly
// still, so measuring every animation callback there inflates the FPS.
// A separate sample includes the build and first 500 ms of each question.
export class Sample {
  play = new Times();
  radio = new Times();
  min = 1;
  pauses = 0;
  questions = 0;
  missing = 0;
  restarts = 0;
  elapsed = 0;
  opening = 0;
  private wasMoving = false;
  frame(ms: number, moving: boolean, scale: number) {
    if (ms > 0) {
      this.elapsed += ms;
      if (this.wasMoving) this.play.add(ms);
      if (this.opening > 0) this.radio.add(ms);
      this.opening = Math.max(0, this.opening - ms);
    }
    this.wasMoving = moving;
    this.min = Math.min(this.min, scale);
  }
  summary(turns: number, issue = "") {
    const { play, radio } = this;
    return {
      fps: play.frames ? play.fps.toFixed(1) : "–",
      p95: play.p95,
      worst: Math.round(play.worst),
      stalls: play.stalls,
      scale: Math.round(this.min * 100),
      prompts: this.questions,
      radioPeak: Math.round(radio.worst),
      radioSlow: radio.stalls,
      pauses: this.pauses,
      missing: this.missing,
      restarts: this.restarts,
      turns,
      issue,
    };
  }
}
export type Row = ReturnType<Sample["summary"]>;
