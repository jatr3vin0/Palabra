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
// Keep the original device comparison intact. The optional routes visit
// every sport once, with their own reports so a paused test can be resumed.
export const tours: readonly (typeof tour)[] = [
  tour,
  [
    ["aviones", 6, "Flight"],
    ["carrera", 11, "Race"],
    ["carriles", 7, "Runner"],
    ["defensor", 5, "Rescue"],
    ["tunel", 11, "Tunnel"],
    ["calle", 9, "Street"],
  ],
  [
    ["aventura", 7, "Cliffs"],
    ["laberinto", 12, "Maze"],
    ["piedras", 10, "Stones"],
    ["honda", 8, "Sling"],
    ["escuadron", 9, "Squad"],
    ["meteoros", 12, "Rocks"],
  ],
  [
    ["neon", 5, "Neon"],
    ["capsulas", 10, "Pods"],
    ["comando", 8, "Cover"],
    ["zona", 13, "Sonar"],
    ["flipper", 12, "Pinball"],
    ["selva", 11, "Jungle"],
  ],
];
export const legMs = 60000;
export const prompts = [7000, 9500, 12000, 31500, 34000, 54000, 56500];
export const radioMs = 1450;

export class AutoPilot {
  run: Run;
  private last = false;
  private grip = { center: 0, radius: 36 };
  private ticks = 0;
  private frames = 0;
  private x = 0;
  depth = 0;
  axis = 0;
  action = false;
  turns = 0;
  constructor(
    public index: number,
    private route: typeof tour = tour,
  ) {
    const [id, level] = route[index];
    this.run = new Run(id, level, true);
    // Advance only the flight simulation to the final encounter before
    // timing it. Do not synthesize a boss or include preparation in FPS.
    if (route === tour && index === tour.length - 1) {
      for (let i = 0; i < 11000 && !this.run.boss && !this.run.ended; i++) this.follow(1 / 30);
      if (!this.run.boss) throw Error("Route");
    }
  }
  private follow(dt: number) {
    const s = this.run,
      h = s.hint();
    const u = { aim: true, x: h.x, z: h.z, fire: h.action, down: h.action && !this.last };
    // Include a real bumper impact and one mistimed release in the
    // phone run. Steer and tap only. Never inject damage or move a prop.
    if (s.id === "carrera" && s.t > 2.8 && s.t < 6.8 && !s.skid && s.damage === 0) {
      const ahead = s.foes.filter((b) => b.z < s.z).sort((a, b) => b.z - a.z)[0];
      if (ahead) u.x = ahead.x;
    }
    if (s.id === "selva" && s.grove === 2 && !s.falls && s.latched && !s.pan) {
      u.fire = u.down = Math.sin(s.swing) > -0.24;
    }
    if (["honda", "piedras", "neon"].includes(s.id) && this.frames++ % 50 === 0) u.down = true;
    this.last = u.fire;
    this.action = u.fire;
    this.depth = Math.max(-1, Math.min(1, (u.z - s.z) * 2));
    this.axis = Math.max(-1, Math.min(1, (u.x - s.x) * 2));
    if (u.down) s.trigger(u.x, u.z);
    s.step(dt, u);
  }
  step() {
    // Exercise the same axis calculation as a thumb sliding through both
    // stops. Measure the resulting aircraft movement, not just the input.
    if (this.route[0][0] === "aviones" && this.index === 0 && this.ticks < 120) {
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
