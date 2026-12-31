// A short encounter runs inside the sport, on the same simulation clock.
// Neither the random route nor any of its rewards can answer a question.
import type { Run, Input } from "./run";
import type { Id } from "./chart";
const { abs, hypot, min, max, sin } = Math;
const clamp = (x: number, a: number, b: number) => min(b, max(a, x));
export type Effect =
  | "bomb"
  | "rail"
  | "seeker"
  | "gate"
  | "switch"
  | "ripple"
  | "quiet"
  | "wake"
  | "ghost"
  | "escort"
  | "return"
  | "ice"
  | "skim"
  | "relay"
  | "nova";
type Signal = {
  effect: Effect;
  x: number;
  z: number;
  at: number;
  r: number;
  friendly: boolean;
  spent: boolean;
};
export class Sortie {
  launched = 0;
  next = 0;
  stage = -1;
  age = 0;
  kind = 0;
  side = 1;
  order = 0;
  active = false;
  wins = 0;
  strikes = 0;
  warning = 2;
  sweep = 0;
  mode = 0;
  span = 0;
  locks: Signal[] = [];
  private moved = 0;
  get still() {
    return this.moved < 0.65;
  }
  private lastX = 0;
  private lastZ = 0;
  private counter = 0;
  private seed: number;
  private turn = 0;
  readonly fixed: boolean;
  readonly vertical: boolean;
  constructor(id: Id, seed: number) {
    this.seed = seed >>> 0;
    this.fixed = id === "honda" || id === "selva" || id === "flipper";
    this.vertical = id === "capsulas";
  }
  private roll() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  // The fifteen numbers are physical rules, in flight order. Other campaigns
  // use their chart order. Warning time always depends on the mission number.
  private launch(s: Run) {
    const n = s.map.level,
      k = (this.kind = s.map.rule),
      x = clamp(s.arenaX, -3.95, 3.95),
      z = clamp(s.arenaZ, 1, 10.9);
    this.launched++;
    this.active = true;
    this.age = this.order = this.counter = this.moved = 0;
    this.locks.length = 0;
    this.lastX = x;
    this.lastZ = z;
    this.side = this.roll() > 0.5 ? 1 : -1;
    const w = (this.warning = (s.gentle ? 2.86 : 2.25) - 0.038 * (n - 1) + 0.21 * this.roll());
    const side = this.side;
    this.sweep = 1 + this.roll() * 1.7;
    this.mode = (s.stage + this.turn++) % 3;
    const lane = this.vertical ? z - 6 : x;
    const alt = lane > 0 ? -1 : 1;
    const add = (effect: Effect, a: number, b: number, r: number, after = 0, friendly = false) => {
      this.locks.push({
        effect,
        x: clamp(a, -4.45, 4.45),
        z: clamp(b, 0.82, 11.34),
        r,
        at: w + after,
        friendly,
        spent: false,
      });
    };
    const strip = (effect: Effect, a: number, r: number, after = 0, friendly = false) => {
      if (this.vertical) add(effect, x, 6 + a, r, after, friendly);
      else add(effect, a, z, r, after, friendly);
    };
    switch (k) {
      case 0: // One large shadow. Pick an escape side before the jet crosses.
        add("bomb", x, z, 1.45);
        break;
      case 1: // Two rails pinch a crosswind. The open lane moves between passes.
        strip("rail", lane, 1.03);
        strip("rail", lane + alt * 3, 1.02, 0.68);
        break;
      case 2: // A decoy follows, freezes, then breaks into two ice shards.
        add("seeker", x, z, 1.46);
        break;
      case 3: // Keep inside the break in a broadside.
        strip("gate", side * (this.mode === 1 ? 0 : 2.48), 1.86);
        break;
      case 4: // Catch a pair from opposite wingtips, in order.
        strip("switch", side * 2.6, 1.62, 0.34, true);
        strip("switch", -side * 2.6, 1.62, 1.94, true);
        break;
      case 5: // A hollow shock wave. Dive through or stay in its eye.
        add("ripple", x + alt * 2.02, z, 2.74);
        break;
      case 6: // The radar looks for movement only as the scan closes.
        add("quiet", x, z, 1.32);
        break;
      case 7: // Surf behind the formation. The prize follows a curved course.
        add("wake", x, z, 1.58, 0.72, true);
        break;
      case 8: // Three marked craters dim before the second jet comes back.
        for (let j = -1; j <= 1; j++)
          add("ghost", x + 2.68 * j, z + 1.45 * j * side, 1.01, (1 + j * side) * 0.54);
        break;
      case 9: // Escort the supply pod, collect it before the pursuer arrives.
        add("escort", x, z, 1.5, 0.42, true);
        add("bomb", x, z, 1.28, 1.37);
        break;
      case 10: // Reflect an incoming shot with the sport's action, or dodge it.
        add("return", x, z, 1.9);
        break;
      case 11: // A furnace blast chases a coolant drop, never covers it.
        const cool = Math.floor((s.t + w) / 4) % 2 === 0 ? -1 : 1;
        strip("ice", cool * 3, 1.48, 0.07, true);
        strip("rail", -cool * 3, 1.42, 0.29);
        strip("rail", 0, 1.17, 0.65);
        break;
      case 12: // Low pass, then a second pass in the other direction.
        add("skim", x, z, 1.06);
        add("skim", x + alt * 2.6, z - 1.52, 1.1, 1.28);
        break;
      case 13: // Three beacons light up in sequence, then a crossfire.
        for (let j = 0; j < 3; j++) strip("relay", side * (j - 1) * 3, 1.44, j * 1.24, true);
        break;
      case 14: // Rotate the endgame through three combinations, even on retry.
        if (this.mode === 0) {
          add("nova", x, z, 1.42);
          strip("gate", alt * 2.4, 1.82, 1.56);
        }
        if (this.mode === 1) {
          add("seeker", x, z, 1.26);
          add("ripple", x, z, 3.16, 1.74);
        }
        if (this.mode === 2) {
          strip("switch", side * 3, 1.56, 0.3, true);
          strip("rail", side * 3, 1.38, 1.38);
          add("return", x, z, 1.62, 2.35);
        }
    }
    this.span = this.locks[this.locks.length - 1].at + 0.86;
    this.next = s.age + this.span + (s.gentle ? 10.2 : 8.25) - 0.19 * (n - 1) + this.roll() * 1.9;
  }
  lane(a: Signal) {
    return ["rail", "gate", "ice", "switch", "relay"].includes(a.effect);
  }
  radius(a: Signal) {
    return a.effect === "ripple" ? max(0.15, a.r + (this.age - a.at) * 2.52) : a.r;
  }
  private bonus(s: Run, a: Signal) {
    this.wins++;
    s.impact(a.x, a.z, 9);
    s.boost = max(s.boost, 4.5);
    s.inv = max(s.inv, 1.7);
    s.event("power");
    if (a.effect === "ice") s.heat = 0;
    if (a.effect === "switch" || a.effect === "relay") this.order++;
    if (a.effect === "escort" || a.effect === "quiet" || this.order >= 2) s.shield = min(3, s.shield + 1);
    if (a.effect === "return" || this.order === 3) {
      s.danger.length = 0;
      s.impact(s.arenaX, s.arenaZ, 16);
    }
    // Temporary advantages benefit the sport. Never award objective points.
    switch (s.id) {
      case "carrera":
        s.charge = 2;
        break;
      case "flipper":
        s.shield = min(3, s.shield + 1);
        break;
      case "neon":
      case "laberinto":
      case "capsulas":
      case "aviones":
        s.cool = 0;
        break;
      case "defensor":
        if (s.carrying) s.block = 3;
        break;
      case "comando":
      case "zona":
      case "tunel":
      case "honda":
        s.fireAt = 0;
        break;
      case "meteoros":
        s.vx *= 0.6;
        s.vz *= 0.6;
        break;
      default:
        s.block = max(1, s.block);
    }
  }
  step(s: Run, dt: number, u: Input) {
    if (this.stage !== s.stage) {
      this.stage = s.stage;
      this.active = false;
      this.locks.length = 0;
      this.next = 2.08 + this.roll() * 1.15;
    }
    if (!this.active) {
      if (s.age >= this.next && !s.shell && s.age < s.span - 6.5) this.launch(s);
      return;
    }
    this.age += dt;
    const t = this.age,
      x = s.arenaX,
      z = s.arenaZ;
    if (t > this.span) {
      this.active = false;
      this.locks.length = 0;
      return;
    }
    // These courses use the attack clock for a local event, with its
    // own physical contact test. No detached bombs over roads or vines.
    if (s.nativeCourse) {
      if (t >= this.warning && !this.locks[0].spent) {
        for (const a of this.locks) a.spent = true;
        if (s.id === "carrera") {
          const challenger = s.foes[this.kind % s.foes.length];
          if (challenger) challenger.vz += 2;
        } else if (s.id === "laberinto" && s.room) {
          const trap = s.room.traps[this.kind % s.room.traps.length];
          trap.cool = Math.max(trap.cool, 1.6);
        } else if (s.id === "selva") s.boost = Math.max(s.boost, 1.8);
      }
      return;
    }
    this.counter = u.down || s.lastTap > 0 ? 0.68 : max(0, this.counter - dt);
    const moving = hypot(x - this.lastX, z - this.lastZ);
    this.lastX = x;
    this.lastZ = z;
    if (t > this.warning - 0.53) this.moved += moving;
    for (const a of this.locks) {
      if (a.spent) continue;
      const left = a.at - t,
        tag = a.effect;
      if (tag === "seeker" && left > (s.gentle ? 1.57 : 1.15)) {
        a.x = clamp(x, -4.4, 4.4);
        a.z = clamp(z, 1, 11);
      }
      if (tag === "quiet") {
        a.x = x;
        a.z = z;
      }
      if (tag === "wake" || tag === "escort") {
        const lateral = sin(this.side * 1.1 + t * (tag === "wake" ? 1.52 : 0.75)) * 3.3;
        if (this.vertical) a.z = 6 + lateral;
        else a.x = lateral;
        if (tag === "escort") {
          const bomb = this.locks[1];
          if (bomb.at - t > 1.58) {
            bomb.x = a.x;
            bomb.z = a.z;
          }
        }
      }
      const d = hypot(x - a.x, z - a.z),
        offset = this.vertical ? abs(z - a.z) : abs(x - a.x);
      const near = this.lane(a) ? offset < a.r : d < a.r;
      const timed = this.counter > 0;
      if (a.friendly) {
        const seq = tag === "switch" || tag === "relay";
        if (left < -0.24) {
          a.spent = true;
          if (seq) for (const m of this.locks) if (m.friendly) m.spent = true;
          continue;
        }
        if (
          (!seq || a === this.locks[this.order]) &&
          s.inputTime > 0 &&
          left < 1.27 &&
          (this.fixed ? timed : near)
        ) {
          a.spent = true;
          this.bonus(s, a);
        }
        continue;
      }
      if (tag === "ripple") {
        if (left > 0.8) continue;
        if (left < -0.68) {
          a.spent = true;
          continue;
        }
        if (abs(d - this.radius(a)) > 0.31) continue;
      } else if (left > 0) continue;
      a.spent = true;
      if (tag === "seeker" || tag === "nova") {
        for (const side of [-1, 1])
          if (s.danger.length < 25)
            s.danger.push({ x: a.x, z: a.z, vx: side * 2.5, vz: 0.62, t: 0, kind: 2 });
      }
      if (tag === "return" && timed) {
        this.bonus(s, a);
        continue;
      }
      if (tag === "quiet" && (this.fixed ? timed : this.moved < 0.65) && s.inputTime > 0) {
        this.bonus(s, a);
        continue;
      }
      const exposed =
        tag === "quiet"
          ? this.fixed || this.moved >= 0.65
          : tag === "gate"
            ? !near
            : tag === "ripple" || near;
      if (tag === "gate" && !exposed && s.inputTime > 0) this.bonus(s, a);
      if (exposed && (!this.fixed || !timed) && s.y < 0.56) {
        if (!s.block) {
          if (!s.inv) this.strikes++;
          s.strike();
        } else s.blast(x, z, "guard");
      } else if (tag !== "quiet" && tag !== "gate") s.blast(a.x, a.z, "blast");
    }
  }
}
