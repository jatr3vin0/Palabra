import { Duel } from "./duel";
import { Sortie } from "./sortie";
import { chart, type Id } from "./chart";
export const limit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const cycle = (a: number, b: number) => ((a % b) + b) % b;
const { abs, sin, cos, hypot, PI, atan2 } = Math,
  TAU = 2 * PI;
export type Input = { x: number; z: number; aim: boolean; fire: boolean; down: boolean };
export const idle = (): Input => ({ x: 0, z: 0, aim: false, fire: false, down: false });
type Body = { x: number; z: number; vx: number; vz: number; t: number; kind: number };
export const body = (x: number, z: number, vx = 0, vz = 0, kind = 0): Body => ({ x, z, vx, vz, t: 0, kind });
export const smooth = (a: number, b: number, d: number) => a + limit(b - a, -d, d);
export const forward = new Set<Id>(["aviones", "carrera", "carriles", "zona", "aventura", "escuadron"]);
export const lateral = new Set<Id>(["capsulas", "selva"]);
// Column pairs at the refuge and the far curb, in order of arrival.
const refugeRows = [0, 1, 0, -1, 0, 1, -1, 0, 1, -1, 0, 1, 0, -1, 0] as const;
const streets = [
  [
    [0, 1],
    [1, 0],
  ],
  [
    [1, -1],
    [-1, 1],
  ],
  [
    [0, 2],
    [1, 2],
  ],
  [
    [1, -2],
    [2, -1],
  ],
  [
    [2, 1],
    [1, 2],
    [2, 0],
  ],
  [
    [2, -2],
    [1, -1],
  ],
  [
    [0, 1],
    [0, 2],
    [0, -1],
  ],
  [
    [2, -1],
    [-1, 2],
    [1, -2],
  ],
  [
    [2, 0],
    [-1, 0],
    [1, 0],
  ],
  [
    [-1, 2],
    [2, -1],
    [-2, 1],
  ],
  [
    [1, 0],
    [2, 1],
    [1, 2],
    [2, 0],
  ],
  [
    [1, -2],
    [-2, 2],
    [2, -2],
    [-2, 1],
  ],
  [
    [-2, 0],
    [0, 2],
    [2, 0],
    [0, -2],
  ],
  [
    [2, -2],
    [2, -1],
    [1, -2],
    [2, -2],
  ],
  [
    [0, 2],
    [1, 0],
    [-1, -2],
    [-2, 0],
    [1, 2],
  ],
] as const;
// Simulation is in metres, positive Z towards the player. The renderer and
// pointer projection share this surface. The vocabulary session owns its clock.
export class Run {
  raid: Sortie;
  duel = new Duel(this);
  map: ReturnType<typeof chart>;
  id: Id;
  x = 0;
  z = 10;
  y = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  angle = 0;
  roll = 0;
  t = 0;
  age = 0;
  travel = 0;
  stage = 0;
  seals = 0;
  phasePoints = 0;
  flash = 0;
  points = 0;
  hits = 0;
  total = 0;
  damage = 0;
  get resistance() {
    return this.gentle ? 4 : 3;
  }
  hearts = 5;
  inv = 1;
  active = 0;
  cool = 0;
  special = 0;
  boost = 0;
  reward = 0;
  upgrade = 0;
  target = body(0, 3);
  foes: Body[] = [];
  shots: Body[] = [];
  danger: Body[] = [];
  sparks: Body[] = [];
  walls: { x: number; z: number; w: number; d: number }[] = [];
  ball = body(0, 6);
  bonusBall: Body | null = null;
  get rampHeight() {
    const b = this.bonusBall;
    return b && b.t < 1.3 ? 1.48 * Math.sin((Math.PI * b.t) / 1.3) : 0;
  }
  get training() {
    return this.gentle && this.map.level === 1 && this.t < 9;
  }
  lock = 0;
  heat = 0;
  clock = 0;
  fireAt = 0;
  wave = 0;
  cd = 0;
  burst = 0;
  beat = 0;
  inputTime = 0;
  private lastInput = idle();
  releaseControls() {
    this.lastInput = idle();
    this.lastTap = 0;
  }
  won = false;
  lost = false;
  carrying = false;
  shift = false;
  lastTap = 0;
  tapX = 0;
  tapZ = 0;
  charge = 0;
  shield = 0;
  chain = 0;
  block = 0;
  lastFlip = 0;
  loft = 0;
  swingReady = 0;
  relay = false;
  get springboard() {
    return this.id === "selva" && this.map.rule === 11 && !this.relay;
  }
  private previousFlip = false;
  private timedBat = false;
  private batMask = 0;
  // Magnetic tables hold a clean catch. Release the control and tap
  // again to shoot at the highlighted bumper as the bank turns.
  magnet = 0;
  get dropAfter() {
    // The second press needs a little of the airtime in each rally.
    return this.map.level % 2 ? 5.25 : 4.05;
  }
  get flipCue() {
    return this.magnet > 0 ? this.magnet > 0.38 : this.ball.z > 7.5 && this.ball.z < 11.1 && this.ball.vz > 0;
  }
  get litPin() {
    return (this.stage + this.returns + Math.floor(this.magnet / 0.86)) % this.pins;
  }
  returns = 0;
  rope = 0;
  swing = 0;
  latched = true;
  dest = 0;
  from = 0;
  takeoff = 0;
  aimed = false;
  left = 0;
  right = 0;
  waveAt = 1;
  timeSincePoint = 0;
  event: (s: string) => void = () => {};
  constructor(
    id: Id,
    level: number,
    public gentle = false,
    seed = level * 1069,
  ) {
    this.id = id;
    this.raid = new Sortie(id, seed);
    this.map = chart(id, level);
    this.x = id === "capsulas" ? -3 : 0;
    if (id === "calle") this.z = 10.85;
    if (id === "flipper") {
      this.ball = body(0, 8, 3.1, -9);
      this.z = 11;
    }
    if (id === "honda") this.z = 10.9;
    if (id === "selva") {
      this.x = -3;
      this.z = 6;
      this.swing = -0.9;
    }
    if (id === "laberinto") this.maze();
    if (id === "tunel") {
      this.angle = PI / 2;
      this.z = 10.5;
    }
    this.next();
    this.spawn();
  }
  get boss() {
    return this.stage === 4;
  }
  get span() {
    return this.boss ? (this.map.final ? 83 : 55) : this.map.final ? 59 : 52;
  }
  get difficulty() {
    return (this.gentle ? 0.72 : 1) * (0.78 + 0.028 * this.map.level + 0.045 * this.stage);
  }
  get need() {
    const r =
      (
        {
          laberinto: 2,
          defensor: 2,
          selva: 4,
          calle: 2,
          flipper: 3,
          aviones: 9,
          escuadron: 9,
          carrera: 5,
          tunel: 6,
          honda: 5,
          neon: 5,
          comando: 5,
          piedras: 6,
          aventura: 2,
        } as Partial<Record<Id, number>>
      )[this.id] ?? 3;
    return Math.max(
      1,
      Math.round(r * (this.boss ? 1.5 : 1) * (1 + this.map.level * 0.026) * (this.gentle ? 0.65 : 1)),
    );
  }
  get rule() {
    return this.map.rule === 14 ? Math.floor(this.t / 14 + this.map.index * 3) % 14 : this.map.rule;
  }
  get bossX() {
    return [
      sin(this.age * 0.94) * 3,
      sin(this.age * 0.5) * 2.3,
      cos(this.age * 1.7) * 1.2,
      0,
      sin(this.age * 1.1) * 2.7,
      cos(this.age * 0.7) * 2,
      sin(this.age * 0.4) * 3,
      2.8 * Math.tanh(sin(this.age) * 3),
      cos(this.age * 0.88) * 3,
      sin(this.age * 1.8) * 1.8,
      sin(this.age * 0.95) * 2.6,
      sin(this.age * 0.52) * 3.2,
      cos(this.age) * 2.4,
      0,
      sin(this.age * 1.2) * 2,
    ][this.map.boss];
  }
  get bossZ() {
    return this.map.boss === 12
      ? 2.3 + Math.pow(Math.max(0, sin(this.age * 1.6)), 5) * 4
      : 1.35 + 0.65 * sin(this.age * 1.3);
  }
  // Width, teeth and rotational phase change the orbit and firing distance.
  rail(a: number) {
    const k = this.map.land,
      teeth = [1, 2, 3, 4, 5, 6, 3, 2, 5, 4, 7, 6, 3, 2, 5][k];
    return (
      4.04 +
      0.69 * cos(teeth * a + k * 0.65 + this.stage * 0.72 + this.current * 0.55) +
      0.19 * sin(a * 3 + k) +
      0.16 * sin(this.t * 0.88 + a)
    );
  }
  // The same tide that bends a squadron also acts on the native mechanic
  // of each other game. Normalised position/speed signal, never a timer for
  // the player's answer. Bound sharp changes on the learner setting.
  current = 0;
  private weather() {
    const t = this.age + this.stage * 0.97,
      u = t * 0.83;
    switch (this.map.rule) {
      case 0:
        return 0; // calm
      case 1:
        return sin(u); // crosswind
      case 2:
        return 0.5 - 0.5 * cos((this.pulse * TAU) / 3.6); // pulse
      case 3:
        return this.gate / 2.6; // weave with the break
      case 4:
        return this.side; // switch sides
      case 5:
        return cos(u) * sin(u * 1.7); // two rotations
      case 6:
        return Math.max(0, cos(t * 1.4)) ** 4; // stop and go
      case 7:
        return sin(t * 1.55 - 1.13); // in the wake
      case 8:
        return this.pulse > 2.3 ? sin(((this.pulse - 2.3) * PI) / 1.3) : 0; // submerged
      case 9:
        return 0.62 * sin(t * 0.43) + 0.38 * cos(t * 1.7); // convoy
      case 10:
        return Math.tanh(sin(t * 1.63) * 3); // snap back
      case 11:
        return 0.5 * (1 + cos((t * PI) / 2)) * this.side; // cooling
      case 12:
        return 1 - (2 * Math.abs((t % 3) - 1.5)) / 1.5; // dive and pull out
      case 13:
        return this.training ? this.gateIndex * (0.45 + 0.32 * cos(t * 1.5)) : this.gateIndex; // ease into the first marked lane
      default:
        return sin(t * 1.24 + 1.47 * sin(t * 1.5)); // vortex
    }
  }
  // Vary the approach, not just the obstacle. Each course starts on its
  // own side of the screen and changes sides again at the next sector.
  get approach() {
    const pattern = [10, 21, 6, 25, 12, 19, 9, 22, 2, 29, 14, 17, 8, 23, 5];
    return (pattern[this.map.level - 1] >> this.stage) & 1 ? 1 : -1;
  }
  // Each street has a painted route. A pair names columns in steps
  // from the centre, first at the refuge, then at the far curb. Later
  // crossings bend back or use a different side on the next lap.
  get refuge() {
    return 6.05 + 1.6 * refugeRows[this.map.level - 1];
  }
  get island() {
    return this.z > this.refuge + 0.2;
  }
  get crossing() {
    const turns = streets[this.map.level - 1];
    const pair = turns[(this.hits + this.stage) % turns.length];
    return 1.45 * this.approach * pair[this.island ? 0 : 1];
  }
  get branch() {
    // The bough changes how far into the swing the next jump works.
    return [0.12, 0.3, 0.07, 0.25, 0.15, 0.32, 0.09, 0.24, 0.29, 0.11, 0.27, 0.17, 0.3, 0.075, 0.19][this.rule];
  }
  get anchor() {
    return -1 + 0.72 * sin(this.map.land * 1.46 + this.stage + this.hits * 0.76 + 0.42 * this.current);
  }
  get spokeSpeed() {
    return (
      (0.43 + 0.146 * this.phase) *
      this.difficulty *
      (this.part === 0 ? 1 : this.part === 1 ? -1 : 2 * sin(this.t * 1.6))
    );
  }
  get platformSpeed() {
    return (this.part === 2 ? 3.8 : 3.18) * this.difficulty * (1 + this.current * 0.165);
  }
  get releaseWindow() {
    const forward = sin(this.swing);
    return this.latched && forward > this.branch && forward < this.branch + 0.37 && cos(this.swing) > 0;
  }
  get lane() {
    return 3.05 * sin(this.t * 0.82 + this.stage);
  }
  get side() {
    return Math.floor(this.t / 4) % 2 === 0 ? -1 : 1;
  }
  get pulse() {
    return this.t % 3.6;
  }
  get waveZ() {
    return (this.t % 4.5) * 3 - 1;
  }
  get weak() {
    return this.rule !== 2 || this.pulse > 1.17;
  }
  get gate() {
    return Math.sin(this.t * 1.4) * 2.6;
  }
  get arenaX() {
    return this.id === "flipper" ? this.ball.x : this.x;
  }
  get arenaZ() {
    return this.id === "flipper" ? this.ball.z : this.z;
  }
  // Three different waves must be engaged. A missed crest can still be
  // recovered later. The last one opens during the final third of the fight.
  get phase() {
    return Math.min(2, Math.floor((this.age * 3) / this.span));
  }

  get part() {
    return (this.phase + this.stage + this.map.rule) % 3;
  }
  get dogfight() {
    return this.id === "aviones" || this.id === "escuadron";
  }
  get quota() {
    return Math.max(1, Math.ceil(this.need / 3));
  }
  // Each leg has a physical navigation job. The ring is placed on the same
  // surface as the stick. A pilot can let go, then press with one thumb.
  marks = 0;
  dock: number | undefined;
  heldFor = 0;
  get patrol() {
    return (
      this.dogfight ||
      this.id === "carrera" ||
      this.id === "carriles" ||
      this.id === "aventura" ||
      this.id === "comando" ||
      this.id === "zona" ||
      this.id === "capsulas" ||
      this.id === "neon" ||
      this.id === "tunel"
    );
  }
  get course() {
    if (this.duel.active || !this.patrol || this.age < 9 || this.marks >= this.routeLength) return null;
    const i = this.marks,
      clock = (this.age - 9) * (this.dogfight ? 1 : 0.47),
      m = this.map.level - 1;
    const side = this.approach * (this.id === "escuadron" ? -1 : 1);
    const k = m === 14 ? [3, 6, 10, 7, 12][i] : m;
    const q = m === 14 ? 0 : i;
    let x = side * 2.37,
      z = 7.39,
      hold = 0.12,
      action = false;
    switch (k) {
      case 0:
        break;
      case 1:
        x = side * sin(clock * 0.83) * 2.8;
        hold = 0.65;
        break;
      case 2:
        x = side * 1.77;
        z = 8.31;
        action = true;
        break;
      case 3:
        x = side * (q === 1 ? -1 : 1) * 2.37;
        z = q === 1 ? 10.12 : 7.4;
        break;
      case 4:
        x = side * (q === 0 ? 1 : -1) * 3.17;
        z = 8.32;
        action = q === 1;
        break;
      case 5:
        x = side * 3.35 * cos(clock * 0.78 + PI * q);
        z = 7.89 + 0.95 * sin(clock * 0.78 + PI * q);
        hold = 1.68;
        break;
      case 6:
        x = 0;
        z = 8.28;
        hold = 1.45;
        break;
      case 7:
        x = side * 3.23 * sin(clock * 0.65);
        z = 7.62 + 0.73 * cos(clock * 0.95);
        hold = 1.23;
        break;
      case 8:
        x = [-2.34, 2.36, 0.28][q] * side;
        z = [9.31, 7.29, 10.51][q];
        hold = 0.25;
        break;
      case 9:
        x = 1.69 * sin(clock * 0.58) + side;
        z = 8.24;
        hold = 1.96;
        break;
      case 10:
        x = 2.8 * side;
        z = 8.4;
        action = true;
        break;
      case 11:
        x = 3.12 * (q === 0 ? side : -side);
        z = 7.7;
        hold = 0.6;
        break;
      case 12:
        x = side * 1.74 * sin(clock * 0.87);
        z = 7.58;
        action = true;
        break;
      case 13:
        x = [0, -2.64, 2.64, 0][q] * side;
        z = [10.5, 8.65, 7.6, 7.6][q];
        action = q === 3;
        break;
    }
    let radius = this.gentle ? 1.42 : 1.07;
    // The course must live on each sport's controllable surface. A tunnel
    // runner follows an angle, a water runner has exactly three lanes, etc.
    const { id } = this;
    // Airborne pickups alternate between a dive and a high pass. A pilot
    // sweeping the horizon has to break formation and change depth.
    if (this.dogfight && this.stage % 2 === 1) z = 17.84 - z;
    let d = hypot(this.x - x, this.z - z);
    if (!this.dogfight) {
      // The second recovery is a change of lane or depth. Keep it well
      // clear of the central line used for ordinary shooting and passing.
      if (i === 1 && m !== 14 && m !== 13 && m !== 8) x = -side * 3.4;
      hold = Math.max(hold, 1.16);
    }
    if (id === "carrera" || id === "carriles" || id === "aventura") {
      if (k === 6 && i === 0) x = 0;
      if (id === "carriles") {
        // Three lanes cannot express a smooth orbit. Cross the river
        // laterally using the turbine direction for this river bend.
        x = i === 0 && k === 6 ? 0 : (i % 2 ? -1 : 1) * side * 3;
      }
      // Collect a final drafting boost or dock between the banks.
      if (i === 2 && m < 13 && (id === "carrera" || id === "carriles"))
        x = this.part === 1 || k === 4 ? 0 : 3 * side;
      x = this.dock ?? x;
      z = id === "carrera" ? 8.6 : 10;
      d = abs(this.x - x);
      radius = this.gentle ? 1.19 : 0.91;
      hold = id === "aventura" ? 2.18 : 2.54;
      if (id === "carrera") action = true;
    } else if (id === "capsulas") {
      z = this.dock ?? limit(6 + 1.24 * x, 1.9, 10);
      x = -3;
      d = abs(this.z - z);
      hold = 1.85;
    } else if (id === "neon" || id === "comando" || id === "zona") {
      // Duck back into the bunker, or pull out of the bombing dive.
      z =
        id === "zona"
          ? i % 2
            ? 7.1
            : 10.62
          : id === "comando"
            ? i % 2
              ? 4.4
              : 9.86
            : limit(z + (this.stage % 2 ? 1 : -3), 2, 10.3);
      d = hypot(this.x - x, this.z - z);
    } else if (id === "tunel") {
      // Send the return through the top of the loop instead of letting
      // a left-right sweep collect both ends at the tunnel rim.
      // The final multi-point routes already cross the entire loop.
      const angle = x * (i % 2 && m < 13 ? 0.27 : 0.54) - 1.58;
      const radiusHere = this.rail(angle);
      x = radiusHere * cos(angle);
      z = 6 + radiusHere * sin(angle);
      d = abs(atan2(sin(this.angle - angle), cos(this.angle - angle))) * 3.15;
      hold = 1.05;
      action = true;
    }
    const inside = d < radius;
    return { x, z, hold, action, inside, radius };
  }
  get routeLength() {
    const count = [1, 1, 1, 3, 2, 1, 1, 1, 3, 1, 1, 2, 1, 4, 5][this.map.level - 1];
    if (this.dogfight) return this.map.level === 6 ? 2 : count;
    if (this.id === "carrera" || this.id === "carriles") return Math.max(count, 3);
    return Math.max(count, 2);
  }
  private navigate(dt: number, u: Input) {
    const c = this.course;
    if (!c) return;
    const race = this.id === "carrera";
    // A clear line on the track charges up. Overshooting the lane resets
    // the charge. Keys have no target coordinates, only the actual position.
    const track = race || this.id === "carriles" || this.id === "aventura" || this.id === "capsulas";
    const aligning = !track || !u.aim || abs(this.id === "capsulas" ? u.z - c.z : u.x - c.x) < c.radius;
    // Keep charging when the stick has arrived and is still pointing at the
    // dock. An expired input timer used to pin a moving pickup forever.
    const near = c.inside && (this.inputTime > 0 || (track && u.aim)) && (!race || u.fire) && aligning;
    // Anchor a moving pickup on arrival so a child can finish charging it.
    if (track && near && this.dock === undefined) this.dock = this.id === "capsulas" ? c.z : c.x;
    this.heldFor = near ? this.heldFor + dt : Math.max(0, this.heldFor - 1.38 * dt);
    const act = u.down || u.fire || this.lastTap > 0 || this.y > 0.32;
    if (!near || this.heldFor + 1e-6 < (this.dogfight && c.action ? 0 : c.hold) || (c.action && !act)) return;
    this.dock = undefined;
    this.marks++;
    this.heldFor = 0;
    this.inv = Math.max(this.inv, 1.37);
    this.boost = Math.max(this.boost, 3);
    this.event("sparkle");
    this.impact(c.x, c.z, 10);
  }
  get mastery() {
    return (
      (!this.patrol || this.marks >= this.routeLength) &&
      this.points >= this.need &&
      this.seals === 3 &&
      (!this.boss || this.age - this.timeSincePoint >= this.span * 0.86)
    );
  }
  get weakX() {
    const f = this.map.boss;
    const d = [0, 1.42, 0.52, 1.55, 1.16, 1.42, 1.05, 0.46, 0, 1.28, 1.62, 0, 0.33, 1.68, 1.23][f];
    return this.bossX + d * (f === 10 ? 1 : Math.floor(this.age / 4.5) % 2 === 0 ? -1 : 1);
  }
  get shell() {
    return this.boss && this.mastery && this.age >= this.span * 0.86;
  }
  // A rescue hint only points to the physical goal. No lesson data enters the scene.
  hint() {
    if (this.duel.active) return this.duel.hint();
    const { id, x, z, target: q } = this;
    const goal = this.course;
    if (goal) return { x: goal.x, z: goal.z, action: goal.inside && goal.action };
    let a = q.x,
      b = q.z,
      action = false;
    switch (id) {
      case "aviones":
      case "escuadron":
        a = this.overheat ? this.safeX : this.boss ? this.weakX : (this.command?.x ?? this.lane);
        b = 9.6;
        break;
      case "carrera":
        a = (this.foes.find((f) => f.z > 5)?.x ?? 0) > 0 ? -3 : 3;
        b = 9;
        action = true;
        break;
      case "carriles": {
        const f = this.foes.find((f) => f.z < 10);
        a = f?.x ?? 0;
        b = 9;
        action = !!f && !f.kind && f.z > 7;
        break;
      }
      case "calle":
        a = this.crossing;
        b = this.island ? this.refuge : 1.25;
        break;
      case "comando":
        b = 7.15;
        action = abs(x - a) < 1;
        break;
      case "zona":
        b = limit(q.z + 4.5, 7, 10);
        action = abs(x - a) < 1;
        break;
      case "neon":
        a = 0;
        b = 6;
        action = true;
        break;
      case "aventura":
        b = 9.2;
        // The jump lasts just over one second. Use time to contact,
        // since the same gap can take far longer on a slow approach.
        action = q.z > z - 0.84 * this.platformSpeed && q.z < z - 0.14 * this.platformSpeed;
        break;
      case "tunel":
        {
          // Aim where a spoke will be when a human reacts, rather than
          // asking them to chase the trailing edge on the faster setting.
          const lead = this.gentle ? 0 : 0.27 * this.spokeSpeed;
          a = 3.65 * cos(q.vx + lead);
          b = 6 + 3.65 * sin(q.vx + lead);
          action = true;
        }
        break;
      case "capsulas":
        a = -2.8;
        b = this.foes.find((f) => f.x > -3)?.z ?? 6;
        action = true;
        break;
      case "flipper":
        a = this.ball.x < 0 ? -2 : 2;
        b = 10;
        action = this.flipCue;
        break;
      case "selva":
        a = x;
        b = z;
        action = this.releaseWindow;
        break;
      case "laberinto": {
        const sign = Math.sign(q.z - z);
        const wall = this.walls
          .filter((w) => w.x < 0 && (w.z - z) * sign > -0.66 && (q.z - w.z) * sign > 0.5)
          .sort((c, d) => sign * (c.z - d.z))[0];
        if (wall) {
          a = wall.w - 5 + 1.14;
          b = abs(a - x) < 0.54 ? wall.z + sign * 0.96 : z;
        }
        break;
      }
    }
    return { x: a, z: b, action };
  }
  // Two bends, expressed in lane coordinates. The projected verge, cars
  // and steering share this profile, including on short landscape screens.
  get bend() {
    if (this.id !== "carrera" || this.duel.active) return 0;
    const k = this.rule;
    const yaw = this.travel * (0.045 + 0.006 * (k % 5));
    return (k % 3 === 0 ? 1.35 : k % 3 === 1 ? -0.86 : 1.17) * sin(yaw + k * 0.41);
  }
  get chicane() {
    if (this.id !== "carrera" || this.duel.active) return 0;
    return 0.15 * (this.rule % 4) * cos(this.travel * 0.103 + this.rule);
  }
  get gateIndex() {
    return (this.beat % 3) - 1;
  }
  get overheat() {
    return this.dogfight && this.rule === 11 && this.heat > 0.88;
  }

  get safeX() {
    return (this.rule === 13 ? this.gateIndex : this.side) * 3;
  }
  get command() {
    return this.foes.filter((f) => f.z > 0 && f.z < 11.75).sort((a, b) => b.z - a.z)[0];
  }
  get pilotTarget() {
    return this.rule === 13 || this.rule === 9 ? this.command : null;
  }

  get ended() {
    return this.won || this.lost;
  }
  get role() {
    return this.boss ? this.map.boss : this.rule;
  }
  private shiftDoors() {
    // Sliding sluices. Never close a doorway around a character in transit.
    for (let j = 0; j < 4; j++) {
      const a = this.walls[2 * j],
        b = this.walls[2 * j + 1];
      if (Math.abs(this.z - a.z) < 1.02) continue;
      const lane = 2.94 * sin(j * 2.6 + this.map.land * 1.639 + this.stage * 1.27 + this.map.rule * 0.57 * j);
      const drift = 0.32 * (this.rule % 4) * sin(0.59 * this.age + j * 2.1);
      const gap = limit(lane + drift, -3.28, 3.28);
      a.w = gap + 3.86;
      b.w = 3.86 - gap;
      a.x = a.w / 2 - 5;
      b.x = 5 - b.w / 2;
      // A second route around a freestanding column on the wider banks.
      if (this.walls[8 + j].d > 0) {
        b.w = 1.9 - gap;
        b.x = gap + 1.14 + b.w / 2;
      }
    }
  }
  maze() {
    for (let row = 0; row < 4; row++) {
      const gap = 2.94 * sin(row * 2.6 + this.map.land * 1.639 + this.stage * 1.27 + this.map.rule * 0.57 * row);
      const z = 2.65 + row * 2.24;
      this.walls.push(
        { x: (gap - 1.14 - 5) / 2, z, w: gap - 1.14 + 5, d: 0.52 },
        { x: (gap + 1.14 + 5) / 2, z, w: 5 - gap - 1.14, d: 0.52 },
      );
    }
    for (let j = 0; j < 4; j++) {
      const b = this.walls[j * 2 + 1],
        split = b.w > 4.1;
      if (split) {
        b.w -= 1.96;
        b.x -= 0.98;
      }
      this.walls.push({ x: 4.96, z: b.z, w: 0.08, d: split ? 0.54 : 0 });
    }
  }
  next() {
    const previousAngle = this.target.vx;
    const k = this.hits + this.stage * 2,
      seed = this.map.rule * 3 + this.map.index * 7 + k * 5 + this.map.land + this.phase * 3;
    this.target = body(((seed % 7) - 3) * 1.15, 2 + (seed % 3));
    if (this.id === "laberinto") this.target.z = [1.33, 10.6, 3.77, 6.01, 8.25][k % 5];
    if (this.id === "defensor") {
      this.target.z = 1.7 + ((seed + 2 * k) % 5);
      this.carrying = false;
    }
    if (this.id === "piedras") {
      this.target.x = limit(
        this.x + (this.x > 2 ? -1 : this.x < -2 ? 1 : seed % 2 ? 1 : -1) * (1.6 + 0.55 * (seed % 3)),
        -3.95,
        3.95,
      );
      // Longer leaps skip the near row, short leaps stay on it.
      this.target.z = Math.max(1.35, this.z - (this.approach > 0 ? 4.36 : 1.82) - 0.22 * sin(k * 1.27));
    }
    if (this.id === "tunel") {
      // Advance relative to the last moving socket. Multiplying the old
      // seed stride by 1.27 landed within four degrees of a full turn.
      const gap = 1.18 + (seed % 7) * 0.216;
      const direction = this.part === 1 || (this.part === 2 && k % 2) ? -1 : 1;
      this.target.vx = cycle(this.hits ? previousAngle + direction * gap : seed * 1.27, TAU);
      this.target.x = 3.65 * cos(this.target.vx);
      this.target.z = 6 + 3.65 * sin(this.target.vx);
    }
    if (this.id === "honda") this.target.z = this.altitude;
    if (this.id === "meteoros") this.target.z = this.approach > 0 ? 8.5 + (seed % 3) : 1.8 + (seed % 3);
    if (this.id === "zona") this.target.z = 0;
    if (this.id === "aventura") this.target.z = 0.5;
    if (this.id === "selva") {
      this.target.x = this.anchor + 2.65 + 0.26 * (seed % 4);
      this.target.z = 5.08 - 0.86 * this.branch + 0.44 * (seed % 3);
    }
    this.lock = 0;
  }
  spawn() {
    const id = this.id,
      m = (this.map.rule + this.stage * 4 + this.phase * (1 + (this.map.index % 3))) % 15,
      i = this.wave++,
      p = i + m + this.stage;
    if (id === "aviones" || id === "escuadron") {
      const n = this.training ? 2 : [5, 3, 4, 5, 4, 6, 3, 4, 5, 3, 4, 5, 3, 4, 6][m];
      for (let k = 0; k < n; k++) this.foes.push(body(0, -1, k, n, m));
    } else if (id === "carrera") this.foes.push(body(((p % 3) - 1) * 2.9, -1, 0, 1.4 + (i % 3) * 0.27, p % 3));
    else if (id === "carriles" || id === "capsulas")
      this.foes.push(
        id === "carriles"
          ? body(((p % 3) - 1) * 3, -1, 0, 3.6, i % 2)
          : body(5.4, 2.2 + ((i * 5 + m) % 8), -3, 0, i % 2),
      );
    else if (id === "calle") {
      for (let j = 0; j < 5; j++)
        this.foes.push(
          body(
            cycle(p * 1.6 + 3 * j, 13) - 6.5,
            9.25 - j * 1.6,
            ((j + this.map.land + this.stage) % 2 ? -1 : 1) * (1.95 + 0.32 * ((j + m) % 5)),
            0,
            j % 3,
          ),
        );
    } else if (id === "meteoros" || id === "neon") {
      for (let j = 0; j < (i === 0 ? 5 : 2); j++)
        this.foes.push(
          body(
            4.55 * cos(p * 2 + j * 2.3),
            6 + 5.7 * sin(p * 2 + j * 2.3),
            sin(p + j) * 1.3,
            cos(p - j) * 1.7,
            j % 3,
          ),
        );
    }
  }
  impact(x: number, z: number, n = 7) {
    for (let i = 0; i < n; i++) {
      if (this.sparks.length > 36) this.sparks.shift();
      this.sparks.push(body(x, z, 3 * cos(i * 2.4), 3 * sin(i * 2.4), i % 2));
    }
  }
  strike() {
    if (this.inv > 0 || this.ended || this.t < 3) return;
    this.inv = this.gentle ? 6 : 5.4;
    this.impact(this.arenaX, this.arenaZ);
    this.event("ouch");
    this.chain = 0;
    if (this.shield > 0) {
      this.shield--;
      return;
    }
    if (++this.damage >= this.resistance) {
      this.damage = 0;
      this.boost = 0;
      if (--this.hearts === 0) this.lost = true;
    }
  }
  score(x: number, z: number) {
    if (this.inputTime <= 0 || !this.weak || this.ended || this.reward > 0.31) return false;
    this.points++;
    if (this.seals <= this.phase) {
      this.phasePoints++;
      if (this.phasePoints >= this.quota) {
        this.phasePoints = 0;
        this.seals++;
        // Scoring in the new wave buys a brief escape from the crossfire.
        this.inv = Math.max(this.inv, this.gentle ? 7 : 6);
        this.flash = 0.6;
        this.event(this.boss ? "shatter" : "sparkle");
        if (this.boss) this.impact(this.weakX, this.bossZ, 17);
      }
    }
    this.hits++;
    this.total++;
    this.chain++;
    this.reward = 0.52;
    this.timeSincePoint = 0;
    this.impact(x, z);
    this.event(this.boss ? "boom" : "pop");
    if (this.chain % 5 === 0) this.boost = Math.max(4, this.boost);
    return true;
  }
  success() {
    if (this.score(this.target.x, this.target.z)) {
      this.shots = [];
      this.next();
    }
  }
  power(repair = true) {
    this.boost = 10;
    if (repair) this.shield = Math.min(3, this.shield + 1);
    this.upgrade = Math.min(3, this.upgrade + 1);
  }
  // Called by a fresh pointer or key. Keeping a finger on a button only
  // sustains actions that make sense held down.
  trigger(x: number, z: number) {
    this.inputTime = 4;
    this.lastTap = 0.2;
    this.tapX = x;
    this.tapZ = z;
  }
  private volley() {
    const k = this.boss ? (this.map.boss === 14 ? Math.floor(this.age / 6) % 14 : this.map.boss) : this.rule;
    const x = this.boss ? this.bossX : sin(this.t * 1.6) * 3,
      z = this.boss ? this.bossZ : 1;
    const i = this.beat++,
      v = (this.boss ? 2.45 + 0.26 * this.phase : 2.15) * this.difficulty;
    if (this.shell) {
      this.waveAt = this.t + 0.5;
      return;
    }
    const shot = (a: number, b: number, dx: number, dz: number, kind = k) => {
      if (this.danger.length < 25) this.danger.push(body(a, b, dx * v, dz * v, kind));
    };
    if (k === 0) {
      for (let q = -1; q <= 1; q++) shot(x, z, q * 0.38, 1);
    }
    if (k === 1) {
      for (const s of [-1, 1]) shot(4.8 * s, 1, -s * 0.57, 1);
    }
    if (k === 2) {
      for (let l = -4; l <= 4; l += 2) if ((l / 2 + i) % 2 === 0) shot(l, 0, 0, 1.2);
    }
    if (k === 3) {
      for (const s of [-1, 1]) shot(s * 5, 3 + ((i * 3) % 7), -s, 0);
    }
    if (k === 4) {
      shot(-3, 1, 0.12, 1);
      shot(3, 1, -0.12, 1);
      shot(0, 1, 0, 1.35);
    }
    if (k === 5) {
      for (let l = 0; l < 6; l++) {
        const a = (l * TAU) / 6 + i * 0.84;
        shot(x, z + 1, cos(a), sin(a) + 0.35);
      }
    }
    if (k === 6) {
      for (let l = -4; l <= 4; l += 2) if (l !== (i % 5) * 2 - 4) shot(l, z, 0, 1);
    }
    if (k === 7) {
      for (const s of [-1, 1]) shot(x + s * 0.52, z, (this.x - x) / 8, 1.25);
    }
    if (k === 8) {
      for (let q = 0; q < 3; q++) shot(this.x + 0.35 * (q - 1), 12 + q * 0.5, 0, -1.3);
    }
    if (k === 9) {
      for (const s of [-1, 1]) for (let l = 0; l < 2; l++) shot(s * 4.5, 1 + l, -s * 0.39, 1.1);
    }
    if (k === 10) shot(x, z, 0, 1.35);
    if (k === 11) {
      for (let q = 0; q < 5; q++) shot(x, z - q * 0.52, sin(i) * 0.25, 1.55);
    }
    if (k === 12) for (let l = -2; l <= 2; l++) shot(x + l, z - abs(l) * 0.48, l * 0.2, 1.1);
    if (k === 13) {
      for (const s of [-1, 1])
        for (let q = 0; q < 3; q++) shot(s * 4.6, 1 + q * 1.7, -s * 0.67, 0.52 + 0.45 * sin(i));
    }
    // Guardians develop a counter to the pilot's position in the second wave.
    // In the third wave they fire a second pattern from their wings.
    if (this.boss && this.phase >= 1 && i % 2 === 0) {
      const a = atan2(this.arenaX - x, this.arenaZ - z);
      shot(x, z, 1.17 * sin(a), 1.17 * cos(a), 7);
      if (this.phase === 2) {
        // Keep the guardian's signature volley, then challenge the specific
        // manoeuvre of this sport. Attacks start away from the player.
        const side = i % 4 ? 1 : -1,
          q = this.target;
        switch (this.id) {
          case "aviones":
            for (const wing of [-1, 1]) shot(x + 1.2 * wing, z, sin(a + wing * 0.39), cos(a + wing * 0.39), 5);
            break;
          case "carrera": // cut off the outside passing lane
            shot(4.1 * side, 0, 0, 1.3, 12);
            shot(3.4 * side, -0.8, 0, 1.3, 12);
            break;
          case "carriles": // leave a chute free
            for (const col of [-1, 0, 1]) if (col !== side) shot(col * 3, 0, 0, 1, 6);
            break;
          case "defensor": // chase the rescue pad
            shot(-5 * side, 0, (q.x + 5 * side) * 0.1, 1, 1);
            break;
          case "tunel": // two opposite spokes, travelling out
            for (const d of [-1, 1]) shot(0, 6, d * cos(this.angle), d * sin(this.angle), 4);
            break;
          case "calle": // counterflow in the gaps between cars
            for (const d of [-1, 1]) shot(5.3 * d, 6.85 + 1.6 * d, -1.31 * d, 0, 3);
            break;
          case "aventura": // jump a staggered pair
            shot(q.x, 0, 0, 1.2, 5);
            shot(q.x + side, 0, 0, 1, 5);
            break;
          case "laberinto": // sweep through a doorway
            shot(5.3 * side, side === 1 ? 3 : 8.7, -side, 0, 13);
            break;
          case "piedras":
            shot(q.x, 0, 0, 1.2, 8);
            shot(this.x, 0, 0, 0.75, 8);
            break;
          case "honda":
            for (const d of [-1, 1]) shot(4.9 * d, 0, -d * 0.32, 1.24, 0);
            break;
          case "escuadron": // collapse the two wing lanes
            for (const d of [-1, 1]) shot(this.x + d * 2, 0, -d * 0.21, 1.19, 1);
            break;
          case "meteoros": // lead a fast tug, forcing it to brake
            shot(5 * side, 0, limit((this.x + this.vx * 0.61 - 5 * side) * 0.14, -1, 1), 1, 7);
            break;
          case "neon":
            for (const d of [-1, 1]) shot(5 * d, 6, -d, 0.19 * side, 10);
            break;
          case "capsulas":
            shot(5.35, this.z, -1.1, 0, 11);
            shot(5.35, this.z + 2 * side, -0.8, 0, 11);
            break;
          case "comando":
            for (const d of [-1, 1]) shot(2.25 * d, 0, 0, 1.21, 2);
            break;
          case "zona":
            shot(q.x, 12.5, 0, -1.05, 8);
            break;
          case "flipper":
            for (const d of [-1, 1]) shot(4.6 * d, 2, -0.61 * d, 1.05, 6);
            break;
          case "selva":
            shot(this.anchor, 0, 0, 0.95, 10);
            shot(this.anchor + 2.7, 0, 0, 1.16, 10);
            break;
        }
      }
    }
    this.waveAt =
      this.t + ((this.boss ? 1.74 - 0.12 * this.phase : 3.4) * (k === 10 ? 0.44 : 1)) / this.difficulty;
  }
  private field(dt: number, u: Input) {
    const k = this.rule,
      x = this.arenaX,
      z = this.arenaZ;
    this.block = Math.max(0, this.block - dt);
    if (this.training) return;
    if (this.t > this.waveAt) this.volley();
    if (k === 1) {
      this.vx += sin(this.t * 0.85) * 9 * dt;
      if (abs(x - this.lane) < 1.5) this.boost = Math.max(this.boost, 0.32);
    }
    if (k === 3 && abs(z - this.waveZ) < 0.28 && abs(x - this.gate) > 1.68 && this.y < 0.6) this.strike();
    if (k === 4 && x * this.side > 1) this.boost = Math.max(this.boost, 0.5);
    if (k === 5 || k === 8)
      for (let j = 0; j < 4; j++) {
        const m = this.mine(j);
        if ((k === 5 || this.pulse > 2.3) && hypot(m.x - x, m.z - z) < 0.78 && this.y < 0.45) this.strike();
      }
    if (k === 6) {
      this.charge =
        hypot(this.vx, this.vz) < 1 ? Math.min(2, this.charge + dt) : Math.max(0, this.charge - dt * 0.4);
      if (this.charge > 1.6) {
        this.shield = Math.min(3, this.shield + 1);
        this.charge = 0;
        this.event("guard");
      }
    }
    if (k === 7 && hypot(x - this.lane, z - 8) < 1.86) this.boost = Math.max(this.boost, 2);
    if (k === 9 && abs(x - this.lane) < 1.6 && z > 6) this.block = 0.55;
    if (k === 10 && (u.fire || this.lastTap > 0) && this.cd <= 0) {
      this.block = 0.69;
      this.cd = 1.4;
    }
    if (k === 11) {
      const safe = x * this.side > 1.05;
      this.heat = limit(this.heat + dt * (safe ? -1.4 : 0.37), 0, 1);
      if (this.heat >= 1) {
        this.strike();
        if (!this.dogfight) this.heat = 0.1;
      }
      if (safe) this.boost = Math.max(this.boost, 0.5);
    }
    if (k === 12 && abs(z - this.waveZ) < 0.45 && this.y < 0.45) this.strike();
    if (k === 13 && abs(x - ((this.beat % 3) - 1) * 3) < 1.2) this.boost = Math.max(this.boost, 0.35);
    for (let j = this.danger.length - 1; j >= 0; j--) {
      const b = this.danger[j];
      b.t += dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (b.kind === 10) b.x += dt * 3.3 * cos(3.8 * b.t);
      if (hypot(b.x - x, b.z - z) < (b.kind === 11 ? 0.69 : 0.51) && this.y < 0.58) {
        if (this.block > 0) {
          this.impact(x, z);
          this.boost = Math.max(2, this.boost);
        } else this.strike();
        this.danger.splice(j, 1);
      } else if (abs(b.x) > 5.4 || b.z > 13.5 || b.z < -2.5 || b.t > 10) this.danger.splice(j, 1);
    }
  }
  mine(j: number) {
    const a = this.t * 0.86 + (j * PI) / 2;
    return this.rule === 5
      ? { x: 3.35 * sin(a), z: 6 + 3.7 * cos(a) }
      : { x: 3.4 * sin(j * 2 + this.beat), z: 3 + j * 2.2 };
  }
  private formation(b: Body) {
    const i = b.vx,
      n = b.vz,
      p = i - (n - 1) / 2,
      t = b.t * this.difficulty,
      a = (i * TAU) / n,
      w = 1.74 * t;
    // V, gust riders, shield wheel, zipper, split, vortex, sentries,
    // pursuit, iceberg, escort, counters, dragon train, dive, fortress, helix.
    switch (b.kind) {
      case 0:
        b.x = p * 1.58 + 0.58 * sin(w);
        b.z = t * 1.87 - abs(p) * 0.95;
        break;
      case 1:
        b.x = sin(w * 0.65) * 2 + p * 1.54;
        b.z = 2 * t - p * 0.5;
        break;
      case 2:
        b.x = cos(a + w) * 3;
        b.z = 1.5 * t + sin(a + w) * 2;
        break;
      case 3:
        b.x = (i % 2 ? 1 : -1) * (3.7 - 2 * sin(w + i));
        b.z = 2 * t - i;
        break;
      case 4:
        b.x = p * 2.1 * cos(t * 0.73);
        b.z = 1.85 * t - sin(a) * 1.65;
        break;
      case 5:
        b.x = sin(w + a) * (1 + 0.39 * t);
        b.z = 1.72 * t + cos(w + a);
        break;
      case 6:
        b.x = p * 3.3;
        b.z = 2 + Math.max(0, t - 2.45) * 2.25 + sin(w + i) * 0.47;
        break;
      case 7:
        b.x = 3.45 * sin((t - 0.43 * i) * 1.55);
        b.z = 2.32 * t - i * 0.8;
        break;
      case 8:
        b.x = cos(a) * 3.24;
        b.z = 1.7 * t - abs(p) * 1.4;
        break;
      case 9:
        b.x = p * 2.35 + sin(t);
        b.z = t * 1.7 + (i === 1 ? 0 : 1.8);
        break;
      case 10:
        b.x = sin(t * 0.9 + a) * 3.45;
        b.z = 1.6 * t + cos(a) * 1.7;
        break;
      case 11:
        b.x = (i % 2 ? 1 : -1) * (2.55 + 0.67 * cos(w + i));
        b.z = t * 2.22 - i * 1.14;
        break;
      case 12:
        b.x = p * 2.7 + sin(t);
        b.z = t * t * 0.47 + i * 0.21;
        break;
      case 13:
        b.x = (i % 2 ? 1 : -1) * 2.2;
        b.z = 1.67 * t - (i > 1 ? 2 : 0);
        break;
      default:
        b.x = cos(w + a) * 3.6;
        b.z = t * 2.1 - i * 0.79;
    }
  }
  private fire(x: number, z: number, vx: number, vz: number, k = 0) {
    if (this.shots.length < 20) this.shots.push(body(x, z, vx, vz, k));
  }
  private wingAction() {
    // One thumb always rolls (or exchanges the wingmen). What it does to
    // surrounding robots and their rounds depends on the actual airframe.
    const k = this.map.level - 1,
      x = this.x,
      z = this.z - 0.38,
      dir = this.vx >= 0 ? 1 : -1;
    const shot = (dx: number, dz: number, vx: number, vz: number) => this.fire(x + dx, z + dz, vx, vz, 20 + k);
    const erase = (radius: number, returnShots = false) => {
      for (let i = this.danger.length - 1; i >= 0; i--) {
        const b = this.danger[i];
        if (hypot(b.x - x, b.z - z) > radius) continue;
        this.impact(b.x, b.z, 3);
        if (returnShots) this.fire(b.x, b.z, -b.vx, -10, 20 + k);
        this.danger.splice(i, 1);
      }
    };
    switch (k) {
      case 0: // Wingtip guns
        shot(-0.87, 0, 0, -12);
        shot(0.87, 0, 0, -12);
        break;
      case 1: // Bank into the wind to curve the burst.
        for (let j = 0; j < 3; j++) shot(0, j * 0.56, dir * (2 + j), -10);
        break;
      case 2: // A shield pulse gives the dart time to wait above the player.
        shot(0, -1, 0, -0.5);
        this.block = 0.62;
        break;
      case 3: // Opposite sides of a closing gate
        shot(-1, 0, 3, -9);
        shot(1, 0, -3, -9);
        break;
      case 4: // Outside wing fires back across the formation.
        for (let j = 0; j < 4; j++) shot(this.side * 1.04, j * 0.56, -this.side * (1 + 2 * j), -10);
        break;
      case 5: // Shockwave travels outward from the aircraft.
        erase(2.35);
        for (let j = 0; j < 8; j++) shot(0, 0, 8 * cos((j * PI) / 4), 8 * sin((j * PI) / 4));
        break;
      case 6: // Charge at rest, fire a longer piercing lance.
        for (let j = 0; j < 1 + Math.floor(3 * this.charge); j++) shot(0, -j * 0.83, 0, -19);
        this.charge = 0;
        break;
      case 7: // Two seekers chase the nearest robot.
        shot(-0.85, 0, -3, -9);
        shot(0.85, 0, 3, -9);
        break;
      case 8: // A depth charge sits behind your tail and breaks on a timer.
        shot(0, 0.98, 0, -1.2);
        break;
      case 9: // A moving pair protects the convoy lane.
        for (const a of [-1, 1]) this.fire(this.lane + 0.84 * a, 10, -a, -10, 29);
        this.block = 1.12;
        break;
      case 10: // Save the roll for a crowded screen.
        erase(3.75, true);
        this.block = 0.7;
        break;
      case 11: // Vent heat to launch a two stage rocket, strongest in coolant.
        if (x * this.side > 1.05) {
          this.heat = 0;
          shot(-0.64, 0, -0.64, -4);
          shot(0.64, 0, 0.64, -4);
        } else shot(0, 0, 0, -4);
        break;
      case 12: // A wide skip shot banks off the edge of the screen.
        shot(-0.5, 0, -12, -7);
        shot(0.5, 0, 12, -7);
        break;
      case 13: // Draw a line from each turret to the marked commander.
        for (const a of [-1, 0, 1])
          shot(
            a * 1.15,
            0,
            limit(((this.boss ? this.weakX : (this.command?.x ?? this.safeX)) - x - a * 1.15) * 1.6, -7, 7),
            -11,
          );
        break;
      case 14: // A rotating crescent clears the bow before splitting.
        erase(1.25);
        for (let j = -2; j <= 2; j++) shot(j * 0.42, abs(j) * 0.34, j * 2.3, -11);
        break;
    }
  }
  private wingShots(dt: number) {
    for (let j = this.shots.length - 1; j >= 0; j--) {
      const b = this.shots[j];
      switch (b.kind) {
        case 21:
          b.vx *= Math.exp(-3.2 * dt);
          break;
        case 22:
          if (this.weak || b.t > 0.93) b.vz = -17;
          break;
        case 27: {
          const aim = this.boss ? this.weakX : this.command?.x;
          if (aim !== undefined) b.vx = smooth(b.vx, limit((aim - b.x) * 4, -6.5, 6.5), dt * 31);
          break;
        }
        case 28:
          if (b.t >= 0.48) {
            this.shots.splice(j, 1);
            this.impact(b.x, b.z, 5);
            for (let q = -2; q <= 2; q++) this.fire(b.x, b.z, 4.2 * q, -10, 8);
          }
          break;
        case 31:
          b.vz = Math.max(-18, b.vz - 24 * dt);
          break;
        case 32:
          if (abs(b.x) > 4.52 && b.x * b.vx > 0) b.vx *= -1;
          break;
        case 34:
          b.vx += dt * 8 * sin(9 * b.t);
          break;
      }
    }
  }
  private squad(dt: number, u: Input, tap: boolean) {
    const split = this.id === "escuadron";
    // The yoke commands a direction. Do not carry a full fifth of a
    // second of unwanted travel into a reversal or a return to neutral.
    if (!u.aim && this.vx * u.x <= 0) this.vx = 0;
    this.drive(dt, u, split ? 8 : 7, true);
    if (tap && this.special <= 0) {
      this.wingAction();
      this.special = split ? 1.48 : 2;
    }
    this.wingShots(dt);
    if (tap && split) {
      this.shift = !this.shift;
      this.event("flip");
      this.inv = Math.max(this.inv, 0.4);
    }
    if (tap && !split && this.cool <= 0) {
      this.cool = 2;
      this.active = 0.65;
      this.inv = Math.max(this.inv, 0.83);
      this.event("jump");
    }
    this.roll = this.active > 0 ? (this.active / 0.65) * TAU : -this.vx * 0.067;
    if ((this.inputTime > 0 || u.aim || u.fire) && this.fireAt <= 0 && !this.overheat) {
      const r = this.rule,
        mode = split
          ? this.shift
            ? 2
            : (r + this.stage) % 2
              ? 3
              : 0
          : [0, 1, 3, 0, 2, 4, 3, 1, 2, 0, 4, 5, 1, 3, 5][r];
      const gap = split ? 1.48 : 0.49;
      if (mode === 2 || mode === 1 || (this.upgrade >= 2 && (!split || this.shift))) {
        for (const s of [-1, 1]) this.fire(this.x + s * gap, this.z - 0.3, s * (mode === 1 ? 2.35 : 0), -11, mode);
      }
      if (mode !== 2 || (this.boost > 0 && !split))
        this.fire(this.x, this.z - 0.4, 0, mode === 3 ? -20 : -12, mode);
      this.fireAt = (mode === 5 ? 0.52 : mode === 3 ? 0.41 : 0.285) * (this.boost > 0 ? 0.55 : 1);
    }
    for (const b of this.foes) {
      this.formation(b);
      b.x += this.current * (b.vx % 2 ? 0.78 : -0.78);
    }
    const commander = this.pilotTarget;
    for (const b of this.shots) if (b.kind === 4) b.vx = cos(b.t * 12) * 4;
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const b = this.foes[i];
      if (b.z > 13 || b.t > 13) {
        this.foes.splice(i, 1);
        continue;
      }
      if (hypot(this.x - b.x, this.z - b.z) < 0.82) this.strike();
      const j = this.shots.findIndex((a) => b.z > 0 && hypot(a.x - b.x, a.z - b.z) < (a.kind === 5 ? 1.07 : 0.74));
      if (j >= 0 && this.weak && !this.boss && (!commander || b === commander)) {
        this.score(b.x, b.z);
        if (this.shots[j].kind !== 3 && this.shots[j].kind !== 26) this.shots.splice(j, 1);
        this.foes.splice(i, 1);
      }
    }
    if (this.boss)
      for (let j = this.shots.length - 1; j >= 0; j--) {
        const b = this.shots[j];
        if (abs(b.x - this.weakX) < (this.gentle ? 1.16 : 0.94) && abs(b.z - this.bossZ) < 0.75 && this.weak) {
          this.score(b.x, b.z);
          this.shots.splice(j, 1);
        }
      }
  }
  private drive(dt: number, u: Input, v: number, behind = false) {
    const dx = u.aim ? limit((u.x - this.x) * 2, -1, 1) : u.x,
      dz = u.aim ? limit((u.z - this.z) * 2, -1, 1) : u.z;
    this.vx = smooth(this.vx, dx * v, dt * 34);
    this.vz = smooth(this.vz, dz * v, dt * 34);
    this.x = limit(this.x + this.vx * dt, -4.48, 4.48);
    this.z = limit(this.z + this.vz * dt, behind ? 6.8 : 1, 11.55);
  }
  // The mesa opens with two rows of distant targets. Then the sentry
  // changes elevation after every hit, including within a section.
  get altitude() {
    if (this.map.final && this.stage < 2)
      return this.stage === 0 ? 1.92 + 0.39 * sin(this.hits * 2.4) : this.hits % 2 ? 1.24 : 2.51;
    const high = this.map.final ? this.hits % 2 === 0 : this.approach > 0;
    return (high ? 6.27 : 2.23) + 0.35 * sin(this.hits * 1.78);
  }
  private arcade(dt: number, u: Input, tap: boolean) {
    const q = this.target,
      dist = () => hypot(q.x - this.x, q.z - this.z),
      d = this.difficulty;
    const dx = u.aim ? limit((u.x - this.x) * 2, -1, 1) : u.x,
      dz = u.aim ? limit((u.z - this.z) * 2, -1, 1) : u.z;
    const jump = (v: number) => {
      if (this.y <= 0.001) {
        this.vy = v;
        this.event("jump");
      }
    };
    const fall = () => {
      this.y += this.vy * dt;
      this.vy -= 11 * dt;
      if (this.y < 0) this.y = this.vy = 0;
    };
    switch (this.id) {
      case "aviones":
      case "escuadron":
        this.squad(dt, u, tap);
        break;
      case "carrera": {
        this.vx = limit(
          this.vx + (dx * 26 - this.vx * 3.5 + 4.7 * this.bend + 2.4 * this.chicane + 4 * this.current) * dt,
          -8,
          8,
        );
        this.x = limit(this.x + this.vx * dt, -4.14, 4.14);
        this.angle = -this.vx * 0.08;
        this.z = smooth(this.z, u.fire ? 8.6 : 10.6, dt * 4);
        if (this.foes.some((b) => abs(b.x - this.x) < 0.92 && b.z < this.z - 1.1 && b.z > this.z - 4))
          this.charge = Math.min(2, this.charge + dt);
        if (tap && this.charge > 0.2) {
          this.boost = 2 + this.charge * 2;
          this.charge = 0;
        }
        for (const b of this.foes) {
          b.x +=
            dt *
            (this.part === 0
              ? 0.66 * cos(b.t + this.rule)
              : this.part === 1
                ? 1.38 * cos(1.65 * b.t + this.rule)
                : -b.x * 0.22);
          b.z += dt * (b.vz * d + (u.fire ? 1.45 : 0) + (this.boost > 0 ? 2 : 0));
          if (abs(b.z - this.z) < 1.2 && abs(b.x - this.x) < 1.02) {
            this.strike();
            b.kind = -1;
          }
          if (b.z > this.z + 1.2 && b.kind >= 0) {
            this.score(b.x, b.z);
            b.kind = -1;
          }
        }
        break;
      }
      case "carriles":
        this.dest = limit(u.aim ? Math.round(u.x / 3) * 3 : this.dest, -3, 3);
        if (!u.aim && abs(dx) > 0.1 && this.clock <= 0) {
          this.dest = limit(this.dest + 3 * Math.sign(dx), -3, 3);
          this.clock = 0.2;
        }
        this.x = smooth(this.x, this.dest, dt * 12);
        this.roll = (this.x - this.dest) * 0.12;
        if (tap) jump(5.4);
        fall();
        for (const b of this.foes) {
          b.z += dt * b.vz * d * (1 + 0.22 * this.current);
          if (this.part === 1 && b.z > 4.3 && !b.vx) b.vx = b.x > 0 ? -1 : 1;
          if (b.vx && b.z < 6.9) b.x = limit(b.x + dt * 4.15 * b.vx * d, -3, 3);
          if (b.kind >= 0 && b.z > this.z - 0.4 && abs(b.x - this.x) < 1.3) {
            if (b.kind === 1 || this.y > 0.55) this.score(b.x, b.z);
            else this.strike();
            b.kind = -1;
          }
        }
        break;
      case "defensor":
        this.drive(dt, u, 5.6);
        this.roll = -this.vx * 0.05;
        if (!this.carrying && this.part > 0)
          q.x = limit(q.x + dt * (1.64 * cos(this.t * 1.35 + this.map.level) + this.current * 1.18), -3.8, 3.8);
        if (dist() < 1.3) {
          this.lock += dt * (u.fire ? 2.2 : 1);
          if (this.lock > 0.62) {
            if (this.carrying) this.success();
            else {
              this.carrying = true;
              this.lock = 0;
              q.x = q.x >= 0 ? -3.42 : 3.42;
              q.z = 10.1;
              this.event("flip");
            }
          }
        } else this.lock = 0;
        break;
      case "tunel": {
        this.angle +=
          dt *
          (u.aim
            ? limit(atan2(sin(atan2(u.z - 6, u.x) - this.angle), cos(atan2(u.z - 6, u.x) - this.angle)) * 6, -3, 3)
            : dx * 2.66);
        const radius = this.rail(this.angle);
        this.x = radius * cos(this.angle);
        this.z = 6 + radius * sin(this.angle);
        q.vx += dt * this.spokeSpeed;
        const r = 1.45 + cycle(this.t * 1.1, 2.6);
        q.x = cos(q.vx) * r;
        q.z = 6 + sin(q.vx) * r;
        if ((tap || u.fire) && this.fireAt <= 0) {
          this.fire(this.x, this.z, -this.x * 3, (6 - this.z) * 3);
          this.fireAt = 0.24;
        }
        if (this.shots.some((b) => hypot(b.x - q.x, b.z - q.z) < 0.86)) this.success();
        break;
      }
      case "calle": {
        for (const b of this.foes)
          b.x = cycle(b.x + b.vx * dt * d * (1 + 0.21 * this.current * Math.sign(b.vx)) + 6.5, 13) - 6.5;
        if (this.clock <= 0 && (tap || u.aim || abs(dx) + abs(dz) > 0.1)) {
          const side = u.aim ? abs(u.x - this.x) > 1 : !!dx;
          const step = u.aim ? Math.sign(u.z - this.z) : dz || -1;
          if (side) this.x = limit(this.x + 1.45 * Math.sign(dx), -4.35, 4.35);
          else if (!u.aim || abs(u.z - this.z) > 0.32 || tap) {
            const stop =
              (this.island ? this.z < this.refuge + 1.8 : this.z < 3.1) && abs(this.x - this.crossing) > 1;
            if (!stop || step > 0) this.z = limit(this.z + step * 1.6, 1.25, 10.85);
          }
          this.clock = 0.24;
        }
        this.y = 0.47 * sin((PI * this.clock) / 0.24);
        if (this.foes.some((b) => abs(b.x - this.x) < 1.1 && abs(b.z - this.z) < 0.45) && this.inv === 0) {
          this.strike();
          // Leave a child a clear attempt after a collision. The central
          // refuge and the exit may be four horizontal steps apart.
          if (this.gentle) this.inv = Math.max(this.inv, 4.8);
          this.z = 10.85;
        }
        if (this.z <= 1.4 && abs(this.x - this.crossing) < 1 && this.weak && this.score(this.x, this.z))
          this.z = 10.85;
        break;
      }
      case "aventura":
        this.x = limit(this.x + dt * dx * 6, -4.45, 4.45);
        if (tap) jump(5.8);
        fall();
        if (this.part === 1) q.x = limit(q.x + dt * 2.1 * cos(q.z), -3.65, 3.65);
        // Keep the ledge outside jumping range until the shield opens.
        // Otherwise a successful jump can arrive during each closed beat.
        const arrival = (9.1 - q.z) / this.platformSpeed;
        if (this.rule !== 2 || q.z > 6.1 || q.z < 5.79 || cycle(this.pulse + arrival, 3.6) > 1.28)
          q.z += dt * this.platformSpeed;
        if (abs(q.z - this.z) < 0.9 && abs(q.x - this.x) < 1.6 && this.y > 0.42) this.success();
        else if (q.z > 12) {
          q.z = 0;
          this.strike();
        }
        break;
      case "laberinto": {
        this.shiftDoors();
        const speed = tap || this.active > 0 ? 8 : 5 + 0.95 * this.current;
        if (tap && this.cool === 0) {
          this.cool = 2;
          this.active = 0.46;
          this.inv = Math.max(this.inv, 0.65);
        }
        const oldX = this.x,
          oldZ = this.z;
        const blocked = () =>
          this.walls.some(
            (w) => w.d > 0 && abs(this.x - w.x) < w.w / 2 + 0.34 && abs(this.z - w.z) < w.d / 2 + 0.34,
          );
        this.drive(dt, u, speed);
        const goalZ = this.z;
        this.z = oldZ;
        if (blocked()) this.x = oldX;
        this.z = goalZ;
        if (blocked()) this.z = oldZ;
        if (dist() < 0.83) this.success();
        break;
      }
      case "piedras":
        if (!this.active && this.part)
          q.x = limit(q.x + dt * (0.85 * sin(this.t * 2.7) + this.current * 0.68), -4, 4);
        if (this.active <= 0 && tap) {
          this.from = this.x;
          this.takeoff = this.z;
          this.aimed = !u.aim || abs(u.z - q.z) < (this.gentle ? 1.38 : 1.15);
          // The landing follows the selected stone in both coordinates.
          // Direction keys still aim the jump along the row.
          this.dest = u.aim
            ? this.aimed
              ? u.x
              : this.x
            : limit(this.x + (dx || Math.sign(q.x - this.x)) * 2.5, -4.5, 4.5);
          this.active = 0.59;
          this.event("jump");
        }
        if (this.active > 0) {
          const f = 1 - this.active / 0.59;
          this.x = this.from + (this.dest - this.from) * f;
          this.y = 1.65 * sin(f * PI);
          if (this.aimed) this.z = this.takeoff + (q.z - this.takeoff) * f;
          if (this.active <= dt) {
            this.active = 0;
            this.y = 0;
            this.x = this.dest;
            if (this.aimed && abs(this.x - q.x) < (this.gentle ? 1.35 : 1.14)) {
              if (this.score(q.x, q.z)) {
                this.z = q.z;
                if (this.z < 4) this.z = 10;
                this.next();
              } else {
                this.x = this.from;
                this.z = this.takeoff;
              }
            } else {
              this.z = this.takeoff;
              this.x = this.from;
              this.strike();
            }
          }
        }
        break;
      case "honda": {
        if (u.aim || tap) {
          q.vx = this.tapX;
          q.vz = this.tapZ;
          if (u.aim) {
            q.vx = u.x;
            q.vz = u.z;
          }
        } else {
          q.vx = limit(q.vx + u.x * dt * 6, -5, 5);
          q.vz = limit(q.vz + u.z * dt * 6, 0, 8);
        }
        const ridge = this.map.final && this.stage < 2;
        q.z = this.altitude + (ridge ? 0 : this.part * 0.6 * sin(this.t * d * 1.33));
        q.x += (cos(this.t * d) * (1.4 + this.part * 0.74) + this.current * 1.42) * dt * d;
        q.x = limit(q.x, -4, 4);
        if (tap && this.fireAt <= 0) {
          this.fire(this.x, this.z, (q.vx - this.x) / 0.56, (q.vz - this.z) / 0.56, 7);
          this.fireAt = 0.36;
        }
        // Match the landing in the rendered arc. Early in the flight
        // the stone can pass over a nearer sentry without hitting it.
        if (this.shots.some((b) => Math.abs(b.t - 0.56) <= 0.085 && hypot(b.x - q.x, b.z - q.z) < 1.25))
          this.success();
        break;
      }
      case "meteoros":
        this.vx = limit(this.vx + dx * dt * 7, -5.8, 5.8);
        this.vz = limit(this.vz + dz * dt * 7, -5.8, 5.8);
        if (u.fire || tap) {
          this.vx *= Math.exp(-13 * dt);
          this.vz *= Math.exp(-13 * dt);
        }
        this.x += this.vx * dt;
        this.z += this.vz * dt;
        if (abs(this.x) > 4.5) {
          this.x = Math.sign(this.x) * 4.5;
          this.vx *= -0.62;
        }
        if (this.z < 1 || this.z > 11.5) {
          this.z = limit(this.z, 1, 11.5);
          this.vz *= -0.62;
        }
        this.angle = atan2(this.vx, -this.vz);
        q.x = limit(q.x + dt * (0.6 + this.part * 0.5) * sin(this.t), -4, 4);
        q.z = limit(q.z + dt * 1.35 * cos(this.t * 0.9), 1.25, 10);
        if (dist() < 1.02) this.success();
        for (const b of this.foes) {
          b.x = cycle(b.x + (b.vx + this.current * 1.45) * dt + 5, 10) - 5;
          b.z = cycle(b.z + b.vz * dt, 12);
          if (hypot(b.x - this.x, b.z - this.z) < 0.85) this.strike();
        }
        break;
      case "neon":
        this.drive(dt, u, 5.4);
        for (const b of this.foes) {
          const a = atan2(this.z - b.z, this.x - b.x) + 0.65 * this.current * (b.kind === 0 ? 1 : -1);
          b.x += dt * cos(a + this.part * 0.39) * 2 * d;
          b.z += dt * sin(a + this.part * 0.39) * 2 * d;
        }
        if ((u.fire || tap) && this.cool <= 0) {
          this.cool = this.boost > 0 ? 0.7 : 1.36;
          this.active = 0.4;
          this.event("jump");
        }
        this.foes = this.foes.filter((b) => {
          const r = hypot(this.x - b.x, this.z - b.z);
          if (this.active > 0 && r < 3.14 && this.score(b.x, b.z)) return false;
          if (r < 0.68) this.strike();
          return true;
        });
        break;
      case "capsulas":
        this.z = limit(this.z + dt * dz * 6, 1.4, 11.3);
        this.x = smooth(this.x, this.active > 0 ? 2.4 : -3, dt * 13);
        if (tap && this.cool === 0) {
          this.active = 0.68;
          this.cool = 1.35;
          this.inv = Math.max(this.inv, 0.9);
          this.event("jump");
        }
        for (const b of this.foes) {
          b.x += b.vx * d * dt * (1 + 0.22 * this.current);
          if (this.part) b.z += dt * this.part * 1.46 * sin(b.t * 3);
          if (abs(this.z - b.z) < 1 && abs(this.x - b.x) < 1) {
            if (b.kind === 1 || this.active > 0) this.score(b.x, b.z);
            else this.strike();
            b.x = -7;
          }
        }
        break;
      case "comando":
        this.drive(dt, u, 5.2);
        if (this.part) q.x = limit(q.x + dt * (this.part * 1.6 * sin(this.t * 1.35) + this.current * 1.21), -4, 4);
        this.block = this.z > 8.6 && abs(this.x) > 1.75 ? 0.2 : 0;
        if (!this.block && (u.fire || tap) && this.fireAt <= 0) {
          this.fire(this.x, this.z, 0, -12, 1);
          this.fireAt = this.boost > 0 ? 0.15 : 0.27;
        }
        if (this.shots.some((b) => hypot(b.x - q.x, b.z - q.z) < 1.12)) this.success();
        break;
      case "zona":
        this.drive(dt, u, 6.1, true);
        q.z += dt * 2 * d * (1 + 0.28 * this.current);
        if (this.part) q.x = limit(q.x + dt * 1.28 * sin(q.z), -4, 4);
        if ((u.fire || tap) && this.fireAt <= 0) {
          this.fire(this.x, this.z, 0, -4, 6);
          this.fireAt = 0.73;
        }
        if (this.shots.some((b) => b.t > 0.55 && b.t < 0.95 && hypot(b.x - q.x, b.z - q.z) < 1.31)) this.success();
        if (q.z > 11.6) {
          this.strike();
          q.z = 0;
        }
        break;
      case "flipper":
        this.pinball(dt, u, tap);
        break;
      case "selva": {
        if (this.latched) {
          // Stay in the indicated launch arc long enough for a child to
          // react. The player still chooses the release and has to land.
          this.swing +=
            dt *
            (this.releaseWindow
              ? this.gentle
                ? 0.6
                : 0.74
              : 1.92 + 0.16 * this.part + 0.38 * this.current + 0.24 * this.approach);
          this.rope = sin(this.swing) * 1.15;
          this.x = this.anchor + 3.6 * sin(this.rope);
          this.z = 1.6 + 4.3 * cos(this.rope);
          if (tap) {
            this.latched = false;
            // A release well outside the lit arc cannot reach the next vine.
            const gap = sin(this.swing) - this.branch;
            const reach = gap >= -0.04 && gap <= 0.44 ? 9 : 0.5;
            this.vx = reach * cos(this.rope) * cos(this.swing);
            this.vz = reach < 1 ? 4 : -6 * sin(this.rope) * cos(this.swing);
            this.event("jump");
          }
        } else {
          this.x += dt * this.vx;
          this.z += dt * this.vz;
          this.vz += 10 * dt;
          // With a nearby gem the failed jump used to overlap it before
          // falling. Require forward launch speed as well as contact.
          if (this.vx > 0.5 && dist() < 1.42 && this.weak) {
            // On the caldera the first vine is a springboard. Link two
            // releases to collect a gem. Falling breaks the sequence.
            if (this.springboard) {
              this.relay = true;
              this.impact(q.x, q.z, 6);
              this.event("sparkle");
            } else {
              if (!this.score(q.x, q.z)) break;
              this.relay = false;
            }
            this.latched = true;
            this.swing = this.relay ? -0.77 : -1.06 + this.approach * 0.45 + 0.25 * this.current;
            this.next();
          } else if (this.z > 11.6 || abs(this.x) > 5) {
            this.strike();
            this.latched = true;
            this.swing = -1.28;
            this.relay = false;
          }
        }
        break;
      }
    }
  }
  // Build a controlled two-return rally before the first upgrade. The
  // upper tables light on the third return, including a magnetic release.
  private lightBank() {
    this.lastFlip = this.returns >= (this.stage < 2 ? 2 : 3) ? 3 : 0;
  }
  private pinball(dt: number, u: Input, tap: boolean) {
    const b = this.ball;
    const extra = this.bonusBall;
    if (extra) {
      extra.t += dt;
      if (extra.t < 1.3) {
        // Rising return rail. No collision with lower bumpers until it lands.
        const u = extra.t / 1.3;
        extra.x = 3.85 - 0.86 * Math.sin(u * PI);
        extra.z = 9 - 7.25 * u;
      } else {
        extra.x += extra.vx * dt;
        extra.z += extra.vz * dt;
        extra.vz += dt * 1.65;
        if (abs(extra.x) > 4.4) {
          extra.x = limit(extra.x, -4.4, 4.4);
          extra.vx *= -1;
        }
        if (extra.z < 1) extra.vz = abs(extra.vz);
        for (let j = 0; j < this.pins; j++) {
          const p = this.bumper(j),
            dx = extra.x - p.x,
            dz = extra.z - p.z,
            l = hypot(dx, dz);
          if (l < 1.1 && l > 0.001 && dx * extra.vx + dz * extra.vz < 0) {
            extra.vx = (7 * dx) / l;
            extra.vz = (7 * dz) / l;
            this.impact(p.x, p.z, 5);
          }
        }
        if (
          extra.vz > 0 &&
          extra.z > 9.25 &&
          extra.z < 11.1 &&
          (tap || (extra.x < 0 ? this.left : this.right) > 0.26)
        ) {
          extra.vz = -8;
          extra.vx = -extra.x;
          this.shield = Math.min(3, this.shield + 1);
          this.event("guard");
        }
        if (extra.z > 12 || extra.t > 11) this.bonusBall = null;
      }
    }
    // Keep tiny platform differences in trig from changing the side
    // of a bumper after a long series of deflections.
    b.x = Math.round(b.x * 1e6) / 1e6;
    b.z = Math.round(b.z * 1e6) / 1e6;
    b.vx = Math.round(b.vx * 1e6) / 1e6;
    b.vz = Math.round(b.vz * 1e6) / 1e6;
    // Keep a very short tap long enough to swing, including at 120 Hz.
    if (tap) {
      if (this.tapX <= 0) this.left = 1;
      if (this.tapX >= 0) this.right = 1;
    }
    this.left = smooth(
      this.left,
      (u.aim ? u.x < 0 : u.x < 0) || u.fire || (tap && this.tapX < 0) ? 1 : 0,
      dt * 11,
    );
    this.right = smooth(
      this.right,
      (u.aim ? u.x >= 0 : u.x > 0) || u.fire || (tap && this.tapX >= 0) ? 1 : 0,
      dt * 11,
    );
    this.loft = b.z > 8.85 ? 0 : this.loft + dt;
    const release = this.loft > this.dropAfter;
    if (release) b.vz = Math.max(b.vz, 6);
    const paddle = u.fire || (!u.aim && abs(u.x) > 0.2);
    const press = tap || (paddle && !this.previousFlip);
    if (this.magnet > 0) {
      const fire = press && this.flipCue;
      this.previousFlip = paddle;
      if (fire) {
        const pin = this.bumper(this.litPin);
        const dx = pin.x - b.x,
          dz = pin.z - b.z;
        const v = 14 / hypot(dx, dz);
        b.vx = dx * v;
        b.vz = dz * v;
        this.lightBank();
        this.magnet = 0;
        this.event("jump");
      } else if ((this.magnet += dt) > (this.gentle ? 1.95 : 1.55)) {
        this.magnet = 0;
        this.returns = 0;
        b.vz = -10;
        b.vx = -b.x * 1.2;
      }
      return;
    }
    this.swingReady =
      (tap && !paddle) || (paddle && !this.previousFlip)
        ? this.gentle
          ? 0.92
          : 0.68
        : Math.max(0, this.swingReady - dt);
    // A timed stroke sends the ball into the bumpers. An early press
    // can still save it, but leaving a bat raised won't farm points.
    if (press) {
      this.timedBat = b.vz > 0 && b.z > (this.gentle ? 6.8 : 7.35);
      const side = u.fire ? 0 : tap ? this.tapX : u.x;
      this.batMask = side === 0 ? 3 : side < 0 ? 1 : 2;
    }
    // Keep a deliberate stroke raised until the ball arrives. Remember
    // which bat was actually struck, even after a single-frame touch.
    if (this.timedBat && this.swingReady > 0 && b.vz > 0) {
      if (this.batMask & 1) this.left = 1;
      if (this.batMask & 2) this.right = 1;
    }
    // An extra stroke while the ball is still climbing disarms the
    // lit bank. Wait for the next green signal before pressing again.
    if (press && !this.timedBat && this.returns) {
      this.lastFlip = this.returns = 0;
      this.impact(b.x, b.z, 4);
    }
    this.previousFlip = paddle;
    // Moving magnets on the pinball table bend the ball between the
    // bumpers. Gravity and sideways pull follow the mission's field rule.
    if (!release && b.z < 8.2) b.vx = limit(b.vx + dt * (3.9 * this.current + 0.82 * this.approach), -10, 10);
    // A child sees the ball descend into the return zone before tapping.
    // Keep the ball in view for half a second after the cue.
    if (b.z > 7.2 && b.vz > 0) b.vz = Math.min(this.gentle ? 4.08 : 4.65, b.vz);
    b.vz += dt * (8.6 + 1.24 * this.approach + 0.8 * this.current);
    b.x += dt * b.vx;
    b.z += dt * b.vz;
    if (abs(b.x) > 4.47) {
      b.vx = -Math.sign(b.x) * abs(b.vx);
      b.x = Math.sign(b.x) * 4.47;
    }
    if (b.z < 1) {
      b.z = 1;
      b.vz = abs(b.vz);
    }
    for (let j = 0; !release && j < this.pins; j++) {
      const a = this.bumper(j),
        l = hypot(b.x - a.x, b.z - a.z);
      if (l < 1.14 && l > 0.001) {
        const nx = (b.x - a.x) / l,
          nz = (b.z - a.z) / l;
        if (b.vx * nx + b.vz * nz < 0) {
          b.vx = nx * 9;
          b.vz = nz * 9;
          this.impact(a.x, a.z);
          if (this.lastFlip > 0) this.score(a.x, a.z);
        }
      }
    }
    if (b.vz > 0 && b.z > 9.65 && b.z < 11.1 && (b.x < 0 ? this.left : this.right) > 0.26) {
      b.vz = -13.7;
      b.vx = limit(-b.x * 1.9 + 1.5 * sin(this.t * 5), -6, 6);
      this.event("jump");
      // A resting raised bat can save a ball but cannot score another
      // active return. Give the player time to press slightly early.
      // The first controlled return lights the table. Keep the rally
      // going to enable the bumpers; a drain means lighting it again.
      this.returns = this.swingReady > 0 && this.timedBat ? this.returns + 1 : 0;
      this.lightBank();
      if (this.returns >= 2 && !this.bonusBall) this.bonusBall = body(3.85, 9, -4.7, 3.8);
      this.swingReady = 0;
      if (this.returns && this.map.level % 2 === 0) {
        this.magnet = dt;
        b.vx = b.vz = this.lastFlip = 0;
        this.impact(b.x, b.z, 5);
        this.event("sparkle");
      }
    }
    if (b.z > 12.2) {
      this.swingReady = 0;
      this.strike();
      this.returns = 0;
      this.lastFlip = 0;
      this.ball = body(0, 8, 4 * cos(this.t), -10);
    }
  }
  get pins() {
    return 3 + ((this.map.land + this.stage) % 4);
  }
  bumper(i: number) {
    const a =
      (i * TAU) / this.pins + this.rule * 0.87 + this.part * 0.15 * sin(this.t * 0.71) + 0.36 * this.current;
    // The reef bank expands and folds back in the wake.
    const surge = this.rule === 7 ? 0.52 * cos(this.age * 1.45 + i) : 0;
    const r = 2.65 + 0.37 * cos(i * 1.34 + this.map.level) + surge;
    // Magnetic banks can slide, hinge, or fan out. The second shot must
    // follow the same moving centre the player sees on the table.
    if (this.map.level % 2 === 0) {
      const sweep = sin(this.age * 1.22 + i);
      switch (this.map.level) {
        case 2:
          return { x: 2.25 * sin(a) + 0.93 * sweep, z: 3.96 + 1.62 * cos(a) };
        case 4:
          return { x: 3.2 * cos(a), z: 3.9 + sin(a) * (1.73 + 0.55 * sweep) };
        case 6:
          return { x: 3.5 * sin(a + 0.25 * sweep), z: 3.67 + 1.94 * cos(a) };
        case 8:
          return { x: 3.5 * sin(a), z: 4.42 + 1.53 * cos(a * 2 + 0.44 * sweep) };
        case 10:
          return { x: 3.36 * sin(a), z: 4.12 + 1.54 * cos(a) + 0.54 * sweep };
        case 12:
          return { x: (2.64 + 0.71 * sweep) * cos(a), z: 3.83 + 1.9 * sin(a) };
        case 14:
          return { x: 3.26 * sin(a + this.age * 0.21), z: 4.2 + 1.88 * cos(a + this.age * 0.21) };
      }
    }
    // Clear the whole return lane. A rebound from the bottom row
    // used to hit a raised bat before a child could react to green.
    if (this.map.level % 2) return { x: r * sin(a), z: 4.85 + r * cos(a) };
    return { x: r * sin(a), z: 3.8 + 0.8 * r * cos(a) };
  }
  step(dt: number, u: Input) {
    if (this.ended) return;
    if (this.duel.step(dt, u)) {
      this.lastTap = 0;
      return;
    }
    this.t += dt;
    this.age += dt;
    this.current = smooth(this.current, this.weather(), dt * (this.gentle ? 1.45 : 2.13));
    this.timeSincePoint += dt;
    // A held finger keeps steering and firing. Only a fresh action or
    // intentional steering can engage the next wave, even on the easy setting.
    const prev = this.lastInput;
    if (u.down || (u.fire && !prev.fire) || (u.aim && !prev.aim) || abs(u.x - prev.x) + abs(u.z - prev.z) > 0.32) {
      this.inputTime = 7;
      prev.x = u.x;
      prev.z = u.z;
    }
    prev.aim = u.aim;
    prev.fire = u.fire;
    this.travel += dt * (this.id === "carrera" ? (u.fire || this.boost > 0 ? 16 : 9) : 6);
    for (const k of [
      "flash",
      "inputTime",
      "cd",
      "cool",
      "special",
      "fireAt",
      "inv",
      "active",
      "reward",
      "boost",
      "clock",
      "lastFlip",
    ] as const)
      this[k] = Math.max(0, this[k] - dt);
    for (const a of [this.shots, this.sparks])
      for (let j = a.length - 1; j >= 0; j--) {
        const b = a[j];
        b.t += dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        if (
          b.t > (a === this.sparks ? 0.48 : b.kind === 6 ? 0.95 : b.kind === 7 ? 0.72 : 1.6) ||
          abs(b.x) > 7 ||
          b.z < -2 ||
          b.z > 14
        )
          a.splice(j, 1);
      }
    for (const b of this.foes) b.t += dt;
    if (
      (this.id === "aviones" ||
        this.id === "escuadron" ||
        this.id === "carrera" ||
        this.id === "carriles" ||
        this.id === "capsulas" ||
        this.id === "neon") &&
      this.t >= this.burst &&
      !((this.id === "aviones" || this.id === "escuadron") && this.boss)
    ) {
      if (this.burst && this.foes.length < 12) this.spawn();
      this.burst =
        this.t +
        (this.id === "aviones" || this.id === "escuadron" ? 4.3 : this.id === "neon" ? 2.5 : 1.93) /
          this.difficulty;
    }
    const tap = this.lastTap > 0;
    this.arcade(dt, u, tap);
    this.field(dt, u);
    if (!this.training || !this.raid.active) this.raid.step(this, dt, u);
    if (this.patrol) this.navigate(dt, u);
    this.lastTap = 0;
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const b = this.foes[i];
      if (this.id === "capsulas" ? b.x < -6 : b.z > 13.5) this.foes.splice(i, 1);
    }
    if (this.lost) return;
    if (this.age >= this.span || this.shell) {
      if (this.mastery) {
        if (this.boss) {
          this.won = true;
          this.impact(this.bossX, this.bossZ, 30);
          this.event("giantfall");
          return;
        }
        this.stage++;
        this.marks = this.heldFor = 0;
        this.age = this.points = this.seals = this.phasePoints = 0;
        this.danger = [];
        this.inv = Math.max(this.inv, 2);
        this.hearts = Math.min(5, this.hearts + 2);
        this.event(this.boss ? "gong" : "levelup");
        this.foes = [];
        if (!this.boss || !(this.id === "aviones" || this.id === "escuadron")) this.spawn();
        this.shots = [];
        this.waveAt = this.t + 0.82;
        // The anchor moves between groves. Keep the landing gem in
        // reach on the new branch, including a jump across the boundary.
        if (this.id === "selva") {
          this.latched = true;
          this.relay = false;
          this.swing = -1.07 + this.approach * 0.44;
          this.next();
        }
        if (this.id === "laberinto") {
          this.walls = [];
          this.maze();
          this.z = 10.6;
        }
      } else if (this.age > this.span + (this.gentle ? 35 : 21)) this.lost = true;
    }
  }
}
