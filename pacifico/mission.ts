// CONTRACT fixed: [] swappable: [airdrop supplies, radio calls]
import type { GameCtx, Hud, Prompt, Pt, Round, Scene, Session, Solution } from "~/quest/engine";
import { pace } from "~/quest/games/playHelp";
import { voicePhase } from "~/lib/voice";
import { clamp, limit, tau, World } from "./world";
import { Cockpit } from "./overlay";
import type { FlightLog } from "./performance";

import { routes, sectorTime } from "./routes";

type Phase = "upgrade" | "operation" | "sortie" | "supply" | "chase" | "boss" | "fall" | "deck" | "landed";
type Point = { x: number; y: number };
type Raider = Point & { home: number; age: number; hp: number; shot: boolean; live: boolean };
type Missile = Point & { dx: number; dy: number; age: number };
export class Mission implements Scene {
  session!: Session;
  c!: GameCtx;
  hud!: Hud;
  prompt: Prompt | null = null;
  correction: Solution | null = null;
  panel: Cockpit;
  phase: Phase = "sortie";
  age = 0;
  clock = 0;
  // One continuous route: supply run, rescue, sea battery, storm and command ship.
  leg = 0;
  stageHits = 0;
  steered = false;
  banked = 0;
  hoopX = 0.5;
  hoopY = 0;
  hoopCount = 0;
  collected = false;
  wave = 0;
  gap = 0.5;
  waveHit = false;
  lock = 0;
  private flightStart = 0;
  turbo = 0;
  get route() {
    return routes[this.w.level - 1];
  }
  sector = 0;
  successes = 0;
  objectiveX = 0.5;
  checkpoint = 0;
  charge = 0;
  chain = 0;
  upgrades = 0;
  overdrive = 0;
  medals: Round["target"][] = [];
  echo?: Round["target"];
  echoTime = 0;
  get required() {
    return Math.min(5, 2 + Math.floor((this.w.level - 1) / 4));
  }
  pulse = 0;
  repaired = 0;
  volley = 0;
  targets: number[] = [];
  get task() {
    return this.route.tasks[this.sector];
  }
  get armed() {
    return this.task === "lock" || this.task === "raid" || this.task === "convoy";
  }
  get sectionTime() {
    return this.route.tasks.length === 4 ? sectorTime * 0.85 : sectorTime;
  }
  get sectionSlots() {
    return this.task === "current" ? 14 : this.task === "twin" ? 12 : this.task === "raid" ? 7 : 9;
  }
  get fraction() {
    return limit((this.age * this.sectionSlots) / this.sectionTime - this.checkpoint);
  }
  get pattern() {
    return this.route.attacks[this.volley % this.route.attacks.length];
  }
  get count() {
    return this.round?.options.length ?? 3;
  }
  get quota() {
    // At the default pace four rings and eight intercepts fit the timed runs.
    // The final storm has no pending call. All six crossings are required.
    return this.leg === 1 ? 4 : this.leg === 2 ? 8 : 6;
  }
  get cargo() {
    return this.route.cargo[Math.min(3, Math.floor(this.c.progress / 2))];
  }
  get gunRun() {
    const cargo = this.cargo;
    return cargo === 2 || cargo === 3 || cargo === 5;
  }
  get objective() {
    return this.phase === "chase" && this.stageHits < this.quota;
  }
  x = 0.5;
  y = 0.765;
  tx = 0.5;
  ty = 0.765;
  vx = 0;
  bank = 0;
  rolling = 0;
  recharge = 0;
  inv = 0;
  power = 0;
  flash = 0;
  streak = 0;
  rank = 1;
  kills = 0;
  round?: Round;
  selected = -1;
  targetTime = 0;
  radioAt = 0;
  callNo = 0;
  readonly trackGrip = true;
  private dragging = false;
  private leftStop = 0;
  private rightStop = 1;
  private axis: number | null = null;
  private tapped = 0;
  private dragWidth = 0;
  private dragLandscape = false;
  private lastY = 0;
  private approach = false;
  private directionTime = 0;
  private lastDirection = 0;
  cool = 0;
  nextRaid = 0.48;
  enemies: Raider[] = Array.from({ length: 6 }, () => ({
    home: 0.5,
    x: 0,
    y: 0,
    age: 0,
    hp: 1,
    shot: false,
    live: false,
  }));
  missiles: Missile[] = [];
  leftRing = { x: 0, y: 0 };
  rightRing = { x: 0, y: 0 };
  bossX = 0.5;
  bossY = 0.31;
  bossTotal = 0;
  left = 0;
  right = 0;
  core = 0;
  attack = 0;
  warning = -1;
  warningX = 0.5;
  deckX = 0.5;
  landing = 0;
  wind = 0;
  private rollButton = document.getElementById("roll");
  constructor(
    public w: World,
    canvas: HTMLCanvasElement,
    readonly log?: FlightLog,
  ) {
    this.panel = new Cockpit(canvas);
  }
  open(c: GameCtx): Scene {
    this.c = c;
    c.manualEnd = true;
    this.inv = 10.8;
    this.left = this.right = 65 + this.w.level;
    this.core = 99 + this.w.level * 2;
    this.bossTotal = this.left + this.right + this.core;
    this.w.reset();
    this.resize();
    this.change("sortie");
    return this;
  }
  get span() {
    return Math.min(0.32, (this.w.u * 0.365) / this.w.w);
  }
  get bubble() {
    return Math.min(this.w.u * (this.count === 4 ? 0.19 : 0.234), this.w.h * 0.203, 155);
  }
  get craft() {
    return Math.min(this.w.u * 0.327, 256);
  }
  px(i: number) {
    return 0.5 + (i - (this.count - 1) / 2) * this.spacing;
  }
  get spacing() {
    return this.count === 4 ? this.span * 0.764 : this.span;
  }
  nearest(x: number) {
    return clamp(Math.round((x - 0.5) / this.spacing + (this.count - 1) / 2), 0, this.count - 1);
  }
  py(i: number) {
    return (
      0.445 +
      (this.count === 4 ? ((i + this.callNo) % 2 ? 0.062 : -0.062) : 0) +
      Math.sin(this.clock * 1.75 + i * 1.34) * 0.009 +
      0.045 * Math.sin(limit(this.age * 0.34) * Math.PI * 0.5) -
      0.026
    );
  }

  private resize() {
    const canvas = this.panel.canvas;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    this.w.resize(w, h);
    this.panel.resize(w, h, this.w.quality.tier);
  }
  change(phase: Phase) {
    this.phase = phase;
    this.age = 0;
    this.panel.canvas.dataset.phase = phase;
  }
  repeat() {
    if (this.prompt?.say && this.round && !this.session?.correcting) {
      this.c.say(this.prompt.say);
      this.radioAt = this.clock;
    }
  }
  private ask() {
    this.change("supply");
    this.steered = this.dragging || this.axis !== null;
    this.approach = this.dragging && this.lastY >= 0.59;
    this.selected = -1;
    this.callNo++;
    this.panel.clearShots();
    this.ty = 0.764;
    if (!this.dragging) this.tx = this.x;
    this.round = this.c.round(this.w.level >= 2 && this.streak >= 2 && this.c.pool().length >= 4 ? 4 : 3);
    this.radioAt = this.clock;
    this.c.sfx("cloth", { vol: 0.34 });
    this.missiles.length = 0;
    for (const e of this.enemies) e.live = false;
  }
  choose(i: number) {
    if (!this.round || i < 0 || i >= this.count || this.selected >= 0 || this.c.over || this.session.correcting) return;
    this.selected = i;
    this.targetTime = 0;
    this.approach = false;
    this.c.sfx("swoop", { vol: 0.55 });
  }
  private collect() {
    const r = this.round!,
      i = this.selected;
    const ok = r.options[i].id === r.target.id;
    this.selected = -1;
    this.ty = this.dragging && this.lastY > 0.59 ? clamp(this.lastY - 0.075, 0.54, 0.86) : 0.77;
    this.c.answer(ok, 720 * this.x, 1000 * this.y, r.target, false, r.options.length);
    this.panel.pick(this, i, ok, r);
    this.round = undefined;
    this.inv = 1.65;
    if (ok) {
      if (r.mode === "w2p" && !r.ink && r.target.emoji && !this.medals.some((w) => w.id === r.target.id))
        this.medals.push(r.target);
      this.streak++;
      if (this.streak % 2 === 0) this.banked = Math.min(3, this.banked + 1);
      this.turbo = 1.18;
      this.rank = Math.min(4, 1 + Math.floor((this.c.progress + 1) / 2));
      this.power = 4 + this.streak * 0.55;
      this.c.sfx("power", { vol: 0.6, pitch: this.rank * 2 });
    } else {
      this.streak = 0;
      this.power = 0;
      this.flash = 0.42;
      try {
        navigator.vibrate?.(58);
      } catch {
        /* optional */
      }
    }
    if (this.c.over) return;
    // Session owns the burst boundary (three attempts, misses included).
    // Never start a second play break based on correct answers alone.
    if (this.c.cruising || this.c.progress >= this.c.goal) {
      this.leg = this.c.progress >= this.c.goal ? 3 : (this.leg % 2) + 1;
      this.stageHits = 0;
      this.wave = 0;
      this.waveHit = false;
      this.gap = this.x < 0.5 ? 0.75 : 0.25;
      this.c.sfx(this.leg === 3 ? "thunder" : this.leg === 2 ? "gong" : "jet", { delay: 0.25 });
      this.change("chase");
      this.flightStart = this.c.t;
      this.nextRaid = 0.39;
      this.hoopCount = 0;
      this.hoopY = 0.18;
      this.collected = false;
      this.hoopX = this.x < 0.5 ? 0.74 : 0.26;
    } else {
      this.change("sortie");
      this.nextRaid = 0.23;
    }
  }
  // Bank toward a shield or the lightning bolt. Choosing a module is
  // optional, consumes no words and never costs health for a missed pickup.
  private upgrade() {
    if (this.age < 2.8) return;
    if (Math.abs(this.x - 0.5) > 0.085) {
      this.upgrades++;
      if (this.x < 0.5) {
        this.banked = 3;
        this.inv = 5;
      } else this.overdrive = 12;
      this.panel.burst(this.x, this.y, this.x < 0.5 ? "#7ffbff" : "#ffba24", 31);
      this.c.sfx(this.x < 0.5 ? "guard" : "power");
    }
    if (this.sector + 1 < this.route.tasks.length) {
      this.sector++;
      this.startSector();
    } else this.startBoss();
  }
  private startSector() {
    this.change("operation");
    this.successes = this.checkpoint = this.charge = this.chain = 0;
    this.missiles.length = 0;
    this.panel.clearShots();
    this.c.sfx("swoop");
    this.inv = Math.max(this.inv, 2);
    this.nextObjective();
  }
  private nextObjective() {
    const lanes = this.route.lanes;
    const k = (this.checkpoint + this.sector * 2) % lanes.length;
    this.objectiveX = this.task === "twin" ? (this.checkpoint % 2 ? 0.73 : 0.27) : lanes[k];
  }
  private operation(dt: number) {
    const a = this.fraction,
      kind = this.task;
    const radius = kind === "mines" ? 0.147 : kind === "raid" ? 0.113 : 0.125;
    if (kind === "current")
      this.objectiveX = 0.5 + 0.29 * Math.sin(this.age * 0.73 + this.sector) * Math.cos(this.age * 0.29);
    if (kind === "flare" || kind === "convoy")
      this.objectiveX = clamp(
        this.route.lanes[(this.checkpoint + 2 * this.sector) % this.route.lanes.length] + 0.105 * Math.sin(a * 4.2),
        0.18,
        0.82,
      );
    const onTrack = Math.abs(this.x - this.objectiveX) < radius;
    if (this.armed && this.charge < 1) {
      this.cool -= dt;
      if (this.cool <= 0) {
        this.cool = 0.19;
        this.panel.fire(this, onTrack ? this.objectiveX : this.x, this.objectiveY, onTrack);
        if (onTrack) this.c.sfx("zap", { vol: 0.13 });
      }
    }
    // Lock a moving interceptor, sustain a tractor beam, or make a timed crossing.
    if (onTrack && this.charge < 1) {
      const hold =
        kind === "raid" ? 1.62 : kind === "current" ? 0.9 : kind === "lock" ? 1.25 : kind === "lifeline" ? 0.78 : 0.72;
      if (this.armed || kind === "lifeline" || kind === "current")
        this.charge = Math.min(1, this.charge + (dt * (this.overdrive > 0 ? 1.7 : 1)) / hold);
      else if (a >= 0.73 && a < 0.97) this.charge = 1;
      if (this.charge === 1) {
        this.successes++;
        this.chain++;
        // Reunite already heard cargo with its voice, at most twice per
        // sector. No new question, practice record, hint or second grade.
        if (
          (this.successes === 1 || this.successes === this.sectionSlots - 2) &&
          this.medals.length &&
          voicePhase() === "idle"
        ) {
          this.echo = this.medals[(this.sector * 2 + Number(this.successes > 1)) % this.medals.length];
          this.echoTime = 1.95;
          this.c.say(this.echo.es);
        }
        this.panel.burst(this.objectiveX, this.objectiveY, this.armed ? "#ff7947" : "#69ffce", 32);
        this.c.sfx(this.armed ? "boom" : "coins", { vol: 0.55, pitch: this.chain });
        this.turbo = 0.92;
        this.c.arcadePoints(10);
        if (this.armed) this.kills++;
        if (this.chain % 3 === 0) {
          this.banked = Math.min(3, this.banked + 1);
          this.power = 3.1;
          this.c.sfx("guard");
        }
      }
    } else if (kind === "lock" && this.charge < 1) this.charge = Math.max(0, this.charge - dt * 0.45);
    if (a < 1) return;
    if (this.charge < 1) {
      this.chain = 0;
      if (kind === "mines" || kind === "raid" || kind === "convoy") this.hit();
    }
    this.checkpoint++;
    if (this.checkpoint >= this.sectionSlots && this.successes >= this.required) {
      this.banked = Math.min(3, this.banked + 1);
      this.c.sfx("levelup");
      this.change("upgrade");
      this.panel.clearShots();
      return;
    }
    this.charge = 0;
    this.nextObjective();
  }
  get objectiveY() {
    if (this.task === "raid" || this.task === "lock") return 0.34;
    return 0.24 + this.fraction * (this.task === "convoy" ? 0.29 : 0.54);
  }
  private startBoss() {
    this.lock = 0;
    this.change("boss");
    this.attack = 2.4;
    this.c.sfx("thunder");
    this.cool = 1.45;
    this.banked = Math.max(1, this.banked);
    for (const e of this.enemies) e.live = false;
    this.missiles.length = 0;
  }
  private hit() {
    if (this.inv || this.rolling || this.c.over) return;
    if ((this.phase === "chase" || this.phase === "boss" || this.phase === "operation") && this.banked > 0) {
      this.banked--;
      this.inv = 1.66;
      this.panel.burst(this.x, this.y, "#66eaff", 20);
      this.c.sfx("guard");
      return;
    }
    this.c.hurt(this.x * 720, this.y * 1000);
    this.panel.burst(this.x, this.y, "#ff6131", 26);
    this.flash = 0.35;
    this.inv = 1.85;
    this.power = 0;
  }
  roll() {
    if (!this.session || this.session.correcting || this.c.over || document.body.dataset.palHelp || this.selected >= 0)
      return;
    if (this.recharge > 0) {
      this.rollButton?.animate?.([{ transform: "scale(.84)" }, { transform: "scale(1)" }], { duration: 190 });
      return;
    }
    this.rolling = 0.72;
    this.recharge = this.w.frame === 1 ? 1.86 : 2.4;
    if (this.rank >= 3 && !this.round) {
      this.pulse = 0.48;
      this.missiles.length = 0;
      this.power = Math.max(this.power, this.w.frame === 4 ? 1.45 : 0.64);
    }
    this.c.sfx("swoop");
    this.panel.burst(this.x, this.y, "#59fffd", 10);
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const a = this.missiles[i];
      if (Math.abs(a.x - this.x) < 0.24 && Math.abs(a.y - this.y) < 0.33) {
        this.panel.burst(a.x, a.y, "#ffe881", 10);
        this.missiles.splice(i, 1);
      }
    }
  }
  // The thumb control is independent of the finger choosing a picture.
  // A hold has constant velocity and a release cancels the velocity immediately.
  turn(axis: number | null) {
    if (axis === null && this.axis === null) return;
    if (this.axis === null && axis !== null) this.tapped = axis;
    this.axis = axis;
    this.steered = true;
    if (this.phase === "landed" || this.selected >= 0) return;
    // Even a tap entirely between frames moves a little. Never queue it over
    // a correction, and never leave the previous steering destination active.
    this.tx = this.x + (axis === null && !this.session?.correcting ? this.tapped * 0.04 : 0);
    if (axis === null) this.tapped = 0;
  }

  // A wing stops at the screen edge before the finger does. Anchor the
  // return stroke to the furthest point the finger actually reached and
  // blend back to 1:1 by mid-screen. No invisible travel on a reversal.
  private steerTo(x: number) {
    const margin = this.flightEdge;
    x = clamp(x, 0, 1);
    if (x <= 0.5) {
      this.rightStop = 1 - margin;
      this.leftStop = Math.min(this.leftStop, x);
      this.tx = margin + ((x - this.leftStop) * (0.5 - margin)) / (0.5 - this.leftStop);
    } else {
      this.leftStop = margin;
      this.rightStop = Math.max(this.rightStop, x);
      this.tx = 0.5 + ((x - 0.5) * (0.5 - margin)) / (this.rightStop - 0.5);
    }
  }

  // A radio call or pickup must never take ownership of a held finger.
  // Browser chrome can change height without turning the phone. Keep capture
  // there, but cancel on rotation, loss of capture, interruption or pause.
  keepDragOnResize = () => {
    const { clientWidth: width, clientHeight: height } = this.panel.canvas;
    return this.dragging && width === this.dragWidth && width > height === this.dragLandscape;
  };
  down = (p: Pt) => {
    if (this.c.over || document.body.dataset.palHelp) return;
    const x = p.x / 720,
      y = p.y / 1000;
    this.dragging = true;
    this.leftStop = this.flightEdge;
    this.rightStop = 1 - this.flightEdge;
    this.dragWidth = this.panel.canvas.clientWidth;
    this.dragLandscape = this.dragWidth > this.panel.canvas.clientHeight;
    this.lastY = y;
    this.approach = y >= 0.59;
    this.steered = true;
    this.steerTo(x);
    if (!this.round) this.ty = clamp(y - 0.075, 0.54, 0.86);
    else if (this.selected < 0) {
      const i = this.nearest(x);
      if (
        Math.abs(x - this.px(i)) * this.w.w < this.bubble * 0.71 &&
        Math.abs(y - this.py(i)) * this.w.h < this.bubble * 0.87
      )
        this.choose(i);
    }
  };
  move = (p: Pt) => {
    if (!this.dragging) return;
    const x = p.x / 720,
      y = p.y / 1000;
    const rising = y < this.lastY;
    this.lastY = y;
    this.steerTo(x);
    if (!this.round) this.ty = clamp(y - 0.075, 0.54, 0.86);
    else if (this.selected < 0) {
      if (y >= 0.59) this.approach = true;
      // Steering across the pictures alone is never a selection. Cross into
      // the target row from below, including a drag that predates the call.
      if (this.approach && rising && y < 0.51) {
        const i = this.nearest(x);
        if (Math.abs(x - this.px(i)) < this.spacing * 0.47) this.choose(i);
      }
    }
  };
  up = () => {
    if (this.session.correcting) this.tx = this.x;
    this.dragging = false;
    this.approach = false;
  };
  cancel = () => {
    this.up();
    this.tx = this.x;
    this.ty = 0.76;
  };
  typed = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() === "r" && !e.repeat) this.repeat();
    if (this.round && /^[1234]$/.test(e.key) && !e.repeat) this.choose(+e.key - 1);
  };
  dir = (d: string) => {
    if (this.round && this.selected < 0) {
      this.steered = true;
      if (d === "up") this.choose(this.aim);
      if (d === "left" || d === "right")
        this.tx = this.px(clamp(this.aim + (d === "left" ? -1 : 1), 0, this.count - 1));
    }
  };
  get aim() {
    return this.nearest(this.tx);
  }
  act = () => {
    if (this.round) this.choose(this.aim);
    else this.roll();
  };
  hint = () => {
    this.repeat();
  };
  solve = () => {
    if (this.round) {
      const i = this.round.options.indexOf(this.round.target);
      return { x: this.px(i) * 720, y: this.py(i) * 1000 };
    }
  };
  dbg = () => ({ phase: this.phase, x: this.x, y: this.y, round: this.round });
  private shoot(x: number, y: number, offset = 0) {
    const vx = clamp(this.x + offset, 0.04, 0.96) - x;
    this.missiles.push({ x, y, dx: vx * 0.86, dy: Math.max(0.27, (this.y - y) * 0.86), age: 0 });
  }
  private slalom(dt: number) {
    const lanes = this.route.lanes;
    this.hoopY += dt * (0.299 + Math.min(this.hoopCount, 6) * 0.008);
    if (this.hoopY > 1.065) {
      this.hoopY = 0.134;
      this.hoopCount++;
      this.collected = false;
      this.hoopX = lanes[this.hoopCount % lanes.length];
    }
    if (!this.collected && Math.abs(this.hoopY - this.y) < 0.078 && Math.abs(this.hoopX - this.x) < 0.12) {
      this.collected = true;
      this.power += 2;
      this.inv = 1.45;
      this.banked = Math.min(this.banked + 1, 3);
      this.stageHits++;
      this.turbo = 0.99;
      this.panel.burst(this.hoopX, this.hoopY, "#ffda40", 28);
      this.c.sfx("coins");
      this.c.arcadePoints(10);
    }
  }
  private gauntlet(dt: number) {
    // Telegraph each safe channel for 2.5 seconds, then sweep it toward the pilot.
    if (this.wave === 0) this.c.sfx("thunder", { vol: 0.4 });
    this.wave += dt;
    if (this.wave > 2.54 && !this.waveHit) {
      this.waveHit = true;
      if (Math.abs(this.x - this.gap) < 0.148 || this.rolling) {
        this.stageHits++;
        this.power = 2.8;
        this.turbo = 0.97;
        this.panel.burst(this.x, this.y, "#13ffcf", 31);
        this.c.sfx("power", { pitch: 4 });
      } else this.hit();
    }
    if (this.wave > 3.29) {
      this.wave = 0;
      this.waveHit = false;
      this.gap =
        this.w.level > 1
          ? this.route.lanes[this.waveIndex++ % this.route.lanes.length]
          : this.gap === 0.5
            ? this.x > 0.5
              ? 0.25
              : 0.75
            : this.waveIndex++ % 2
              ? 0.5
              : 1 - this.gap;
    }
  }
  waveIndex = 0;
  private jets(dt: number) {
    this.nextRaid -= dt;
    if (this.nextRaid < 0) {
      this.nextRaid = this.phase === "chase" ? (this.leg === 2 ? 1.84 : 2.49) : 2.2;
      const n = this.phase === "chase" && this.leg === 2 ? 3 : 2;
      const home = 0.5 + 0.12 * Math.sin(this.clock * 2);
      for (let i = 0; i < n; i++) {
        const e = this.enemies.find((e) => !e.live);
        if (!e) break;
        e.home = home + (i - (n - 1) * 0.5) * this.span * 0.88;
        e.age = -i * 0.12;
        e.hp = 2 + (this.c.progress >= 3 ? 1 : 0);
        e.live = true;
        e.shot = false;
      }
    }
    for (const e of this.enemies) {
      if (!e.live) continue;
      e.age += dt;
      e.x = e.home + Math.sin(e.age * 2.8 + e.home * 9) * (this.c.progress >= 5 ? 0.143 : 0.082);
      const f = this.route.formation;
      if (f === 1) e.x = e.home + Math.sin(e.age * 1.7) * 0.18;
      if (f === 2) e.x = e.home + (0.5 - e.home) * Math.min(1.5, e.age * 0.66);
      if (f === 3) e.x = 0.5 + 0.31 * Math.sin(e.age * 1.85 + e.home * 5);
      if (f === 4) e.x = e.home + Math.sin(3.7 * e.age + 0.2) * 0.079;
      e.x = clamp(e.x, 0.06, 0.94);
      e.y = 0.19 + e.age * 0.187 + (f === 4 ? 0.06 * Math.sin(e.age * 4) : 0);
      if (e.age > 0.87 && !e.shot) {
        e.shot = true;
        if (this.phase === "chase" && this.leg !== 3 && Math.abs(this.x - e.x) < 0.3) this.shoot(e.x, e.y);
      }
      if (e.y > 1.1) e.live = false;
      if (this.leg !== 3 && Math.abs(e.x - this.x) < (this.craft * 0.25) / this.w.w && Math.abs(e.y - this.y) < 0.055) {
        e.live = false;
        this.hit();
      }
    }
  }
  private flagship(dt: number) {
    const t = this.age;
    // Both engines must stay inside the guide rail of the pilot's centre,
    // even on a phone held upright, where the wings use a third of the width.
    const sweep = Math.min(this.span * 0.74, 0.5 - this.flightEdge - this.port);
    const weave = t * (0.69 + 0.021 * this.w.level);
    const curve = this.route.formation;
    this.bossX =
      0.5 +
      sweep *
        (curve === 0
          ? Math.sin(weave * 1.48) * Math.sin(weave * 0.84)
          : curve === 1
            ? Math.sin(weave)
            : curve === 2
              ? Math.tanh(2 * Math.sin(weave * 0.8))
              : curve === 3
                ? 0.63 * Math.sin(weave) + 0.37 * Math.sin(2 * weave)
                : 0.84 * Math.cos(weave * 1.18));
    this.bossY = 0.326 + 0.043 * Math.sin(t * 1.86 + curve) - 0.28 * Math.pow(limit(1 - t / 1.5), 2);
    this.attack -= dt;
    if (this.attack < 1.02 && this.warning < 0) {
      this.warningX = this.x;
      this.warning = 1;
      const k = this.volley;
      const x = this.x;
      switch (this.pattern) {
        case "fan":
          this.targets = [x - 0.19, x, x + 0.19];
          break;
        case "scissors":
          this.targets = [0.25, 0.75];
          break;
        case "broadside":
          this.targets = [0.16, 0.39, 0.61, 0.84];
          break;
        case "spiral":
          this.targets = [0.5 + 0.31 * Math.sin(k * 1.26), 0.5 - 0.31 * Math.sin(k * 1.26)];
          break;
        case "wall":
          this.targets = [0.18, 0.39, 0.61, 0.82].filter((_, i) => i !== (k + this.w.level) % 4);
          break;
        case "comet":
          this.targets = [x - 0.065, x + 0.065];
          break;
        case "fork":
          this.targets = [this.bossX - 0.25, this.bossX, this.bossX + 0.25];
          break;
        case "sweep":
          this.targets = k % 2 ? [0.14, 0.29, 0.44, 0.59] : [0.41, 0.56, 0.71, 0.86];
          break;
      }
      this.targets = this.targets.filter((v) => v >= 0.045 && v <= 0.955);
      this.c.sfx("servo", { vol: 0.48 });
    }
    if (this.attack <= 0) {
      this.warning = -1;
      const last = !this.left && !this.right;
      this.attack = (last ? 2.26 : 2.92) - 0.023 * this.w.level;
      this.c.sfx("zapbig", { vol: 0.52 });
      const style = this.pattern;
      this.targets.forEach((v, i) => {
        const from = style === "scissors" ? 1 - v : style === "broadside" ? v : this.bossX;
        const velocity = style === "comet" ? 1.35 : style === "spiral" ? 0.73 + 0.38 * i : 1;
        this.missiles.push({
          x: from,
          y: this.bossY,
          dx: (v - from) * velocity,
          dy: Math.max(0.25, this.y - this.bossY) * velocity,
          age: 0,
        });
      });
      this.volley++;
    }
    // Each intact nacelle powers the cannons. Skilled continuous targeting
    // fabricates shield charges, so a young pilot can recover between volleys.
    if (
      Math.abs(
        this.x -
          (this.bossX + (this.left && (!this.right || this.x < this.bossX) ? -1 : this.right ? 1 : 0) * this.port),
      ) <
      this.span * 0.42
    ) {
      this.repaired += dt;
      if (this.repaired >= (this.w.frame === 3 ? 3.25 : 4.9)) {
        this.repaired = 0;
        this.banked = Math.min(3, this.banked + 1);
        this.c.sfx("guard", { vol: 0.4 });
      }
    }
    if (!this.core) {
      this.change("fall");
      this.panel.clearShots();
      this.inv = 0;
      this.missiles.length = 0;
      this.c.sfx("boombig");
      this.c.sfx("thunder", { delay: 0.35 });
      this.panel.burst(this.bossX, this.bossY, "#ff9a21", 78);
      this.warning = -1;
    }
  }
  get bossWidth() {
    return Math.min(this.w.u * 0.77, this.w.w * 0.68);
  }
  private get flightEdge() {
    return Math.max(0.065, (this.craft * 0.48) / this.w.w);
  }
  get port() {
    return (this.bossWidth * 0.385) / this.w.w;
  }
  private fire(dt: number) {
    this.cool -= dt;
    if (this.cool > 0) return;
    this.cool = this.power ? 0.151 : this.w.frame === 2 ? 0.19 : 0.228;
    const r = this.rank;
    let x = this.x,
      y = 0.206,
      hit = false;
    if (this.phase === "boss") {
      const side = this.left && (!this.right || this.x < this.bossX) ? -1 : this.right ? 1 : 0;
      x = this.bossX + side * this.port;
      y = this.bossY;
      const aligned = Math.abs(x - this.x) < this.span * 0.42;
      hit = aligned;
      if (aligned) {
        const damage = this.power ? 2 : 1;
        if (side === -1) this.left = Math.max(0, this.left - damage);
        else if (side === 1) this.right = Math.max(0, this.right - damage);
        else this.core = Math.max(0, this.core - damage);
        if (side && !(side < 0 ? this.left : this.right)) {
          this.panel.burst(x, y, "#ff792d", 34);
          this.c.sfx("boombig");
        }
      } else x = this.x;
    } else {
      let best = 0.1 + (r - 1) * 0.023,
        enemy: Raider | undefined;
      for (const e of this.enemies) {
        if (!e.live || e.y > this.y - 0.064) continue;
        const d = Math.abs(e.x - this.x);
        if (d < best) {
          best = d;
          enemy = e;
        }
      }
      if (enemy) {
        x = enemy.x;
        y = enemy.y;
        hit = true;
        enemy.hp -= this.power ? 2 : 1;
        if (enemy.hp <= 0) {
          enemy.live = false;
          this.kills++;
          if (this.phase === "chase" && this.leg === 2 && this.objective) {
            this.stageHits++;
            if (this.stageHits % 4 === 0) {
              this.banked = Math.min(3, this.banked + 1);
              this.c.sfx("guard");
            }
          }
          this.c.arcadePoints(10);
          this.c.sfx("boom", { vol: 0.55, pan: x * 2 - 1 });
          this.panel.burst(x, y, "#ff9631", 24);
        }
      }
    }
    if (hit) this.panel.burst(x, y, "#ffda51", 5);
    this.panel.fire(this, x, y, hit);
    if (hit) this.c.sfx("zap", { vol: 0.16, pitch: r });
  }
  update = (real: number) => {
    if (this.c.over) return;
    // Cap the arcade acceleration, keeping the engine's slow-play perk.
    const dt = real * pace() * Math.min(this.c.speed, this.c.calm * 1.08);
    this.pulse = Math.max(0, this.pulse - dt);
    this.echoTime = Math.max(0, this.echoTime - dt);
    if (!this.echoTime) this.echo = undefined;
    this.overdrive = Math.max(0, this.overdrive - dt);
    if (this.overdrive > 0) this.power = Math.max(this.power, 0.24);
    if (this.phase === "sortie" && !this.callNo && this.clock === 0) this.c.sfx("jet", { vol: 0.52 });
    this.age += dt;
    this.clock += dt;
    const dx = Number(this.c.held("right")) - Number(this.c.held("left"));
    const dy = Number(this.c.held("down")) - Number(this.c.held("up"));
    this.directionTime = dx && dx === this.lastDirection ? this.directionTime + real : 0;
    this.lastDirection = dx;
    if (this.round) {
      // A tap snaps one lane. Holding a key or stick keeps steering, even
      // when the radio comes on in the middle of a turn.
      if (dx && this.directionTime > 0.2 && this.selected < 0) {
        this.steered = true;
        this.tx = this.x + dx * (0.067 + dt * 0.38);
      }
      if (this.selected >= 0) {
        if (!this.dragging) this.tx = this.px(this.selected);
        this.ty = this.gunRun ? 0.74 : this.py(this.selected) + (this.cargo === 1 ? 0.15 : 0);
        if (this.gunRun && this.targetTime === 0) {
          this.c.sfx("zapbig");
          this.panel.fire(this, this.px(this.selected), this.py(this.selected), true);
        }
        this.targetTime += dt;
      } else if (this.clock - this.radioAt > 4.85 && voicePhase() === "idle") this.repeat();
    } else {
      if (dx) this.tx = this.x + dx * (0.067 + dt * 0.38);
      if (dy) this.ty = clamp(this.y + dy * 0.088, 0.54, 0.86);
    }
    if (this.phase === "landed") {
      this.tx = this.deckX;
      this.ty = 0.54;
      this.landing = limit(this.age / 1.3);
    }
    const min = this.flightEdge;
    const driving = this.axis !== null && (this.selected < 0 || this.gunRun) && this.phase !== "landed";
    if (driving) {
      this.tx = this.x + (this.axis ?? 0) * real * (0.86 + this.span);
      this.tapped = 0;
    }
    // Keep the wings above both thumb controls without moving the pilot
    // permanently upward after visiting the side of the screen.
    const onLeft = this.tx * this.w.w < Math.min(178, Math.max(134, this.w.u * 0.39)) + 14 + this.craft * 0.42;
    const onRight = this.tx * this.w.w > this.w.w - 102 - this.craft * 0.42;
    const safeY = 1 - (Math.min(88, Math.max(60, this.w.u * 0.16)) + 15 + this.craft * 0.36) / this.w.h;
    const flyY = onLeft || onRight ? Math.min(this.ty, Math.max(0.58, safeY)) : this.ty;
    this.tx = clamp(this.tx, min, 1 - min);
    // The plane follows the finger at the same rate even at beginner pace.
    const follow = this.dragging && this.phase !== "landed" ? real * 22 : dt * 12;
    this.vx = (this.tx - this.x) * (driving ? 1 : 1 - Math.exp(-follow));
    this.x += this.vx;
    this.y += (flyY - this.y) * (1 - Math.exp(-dt * 8));
    this.bank += (clamp((this.vx / Math.max(dt, 0.001)) * -0.53, -0.68, 0.68) - this.bank) * (1 - Math.exp(-dt * 8));
    if (this.selected >= 0 && this.targetTime > 0.38 && this.age > 0.76 && (voicePhase() === "idle" || this.age > 4.2))
      this.collect();
    this.turbo = Math.max(0, this.turbo - dt);
    this.recharge = Math.max(0, this.recharge - dt);
    this.rolling = Math.max(0, this.rolling - dt);
    this.inv = Math.max(0, this.inv - dt);
    this.power = Math.max(0, this.power - dt);
    if (!this.rollButton?.isConnected) this.rollButton = document.getElementById("roll");
    this.rollButton?.toggleAttribute("data-cool", !!this.recharge);
    if (this.phase === "sortie" || this.phase === "chase") {
      if (this.phase === "sortie" || this.leg !== 3) this.jets(dt);
      if (this.phase === "chase") {
        if (this.objective) {
          if (this.leg === 1) this.slalom(dt);
          if (this.leg === 3) this.gauntlet(dt);
          if (!this.objective) {
            this.c.sfx("levelup");
            this.panel.burst(0.5, 0.35, "#65ffbc", 52);
          }
        }
        if (this.c.progress >= this.c.goal) {
          // All eight words are in. Fly the storm, fight the flagship, then land.
          if (!this.objective) this.lock += dt;
          if (this.lock > 1.5) this.startSector();
        } else if (!this.c.cruising && this.c.t - this.flightStart >= 18) {
          // The engine's free-play minimum has expired. The timed run awards
          // shields and coins; missed rings never strand the next radio call.
          this.ask();
        }
      } else if (!this.c.cruising && this.age > (this.callNo ? 2.74 : 10.5)) this.ask();
    } else if (this.phase === "operation") this.operation(dt);
    else if (this.phase === "upgrade") this.upgrade();
    else if (this.phase === "boss") this.flagship(dt);
    else if (this.phase === "fall") {
      if (this.age < 1.36 && Math.random() < dt * 9)
        this.panel.burst(
          this.bossX + (Math.random() - 0.5) * this.port * 2,
          this.bossY + this.age * 0.22,
          "#ff8438",
          21,
        );
      if (this.age > 1.85) {
        this.change("deck");
        this.c.sfx("wave");
      }
    } else if (this.phase === "deck") {
      this.deckX = 0.5 + Math.sin(this.age * 0.72) * this.span * 0.56;
      if (this.age > 1.4 && Math.abs(this.x - this.deckX) < Math.max(this.span * 0.31, 0.045)) this.lock += dt;
      else this.lock = Math.max(0, this.lock - dt * 0.67);
      if (this.age > 3.45 && this.lock > 0.84) {
        this.change("landed");
        this.c.celebrating = true;
        this.c.sfx("land");
        this.c.sfx("cheer", { delay: 0.5 });
        this.panel.burst(this.x, this.y, "#53ffbe", 48);
      }
    } else if (this.phase === "landed" && this.age > 1.79) this.c.finish(true);
    if (this.phase === "sortie" || (this.phase === "chase" && this.leg !== 3) || this.phase === "boss") this.fire(dt);
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const a = this.missiles[i];
      a.age += dt;
      a.x += a.dx * dt;
      a.y += a.dy * dt;
      if (a.y > 1.08 || a.age > 3.1) this.missiles.splice(i, 1);
      else if (
        Math.abs(a.x - this.x) * this.w.w < this.craft * 0.245 &&
        Math.abs(a.y - this.y) * this.w.h < this.craft * 0.175
      ) {
        this.hit();
        this.missiles.splice(i, 1);
      }
    }
    this.wind =
      this.phase === "boss" || (this.c.progress >= 4 && this.phase !== "deck" && this.phase !== "landed")
        ? 0.94
        : this.leg === 1
          ? 0.34
          : 0;
    this.w.step(
      dt,
      this.round ? 5.8 : this.phase === "landed" ? 2 : this.turbo ? 29 : 13,
      this.wind,
      this.leg === 3 && this.phase === "chase",
      this.x - 0.5,
    );
  };
  draw = () => {
    const w = this.w;
    if (document.body.dataset.palHelp || document.hidden) {
      w.quality.interrupt();
      return;
    }
    const interval = this.clock > 0 ? w.quality.frame(performance.now()) : 0;
    const dt = Math.min(0.06, interval / 1000);
    if (this.clock > 0) this.log?.record(interval, this.phase, this.leg, w.quality.scale);
    this.resize();
    w.place(w.plane, this.x, this.y, 8, this.craft * (1 - this.landing * 0.55), 6.3);
    w.plane.rotation.set(
      0.16 + Math.sin(this.clock * 3) * 0.034 + (this.y - this.ty) * 0.45,
      -this.bank * 0.25,
      this.bank + (this.rolling ? tau * (1 - this.rolling / 0.72) : 0),
    );
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i],
        m = w.enemy[i];
      m.visible = e.live;
      if (e.live) {
        w.place(m, e.x, e.y, Math.max(5, 30 - e.age * 8), w.u * (0.084 + e.age * 0.058), 3.5);
        m.rotation.set(0.16, 0, Math.cos(e.age * 2.8 + e.home * 9) * -0.58);
      }
    }
    const rescue = !!this.round && this.cargo === 1;
    w.boats.forEach((boat, i) => {
      boat.visible = rescue && i < this.count;
      if (boat.visible) {
        w.place(boat, this.px(i), this.py(i) + (this.bubble * 0.49) / w.h, 16, this.bubble * 0.88, 3.3);
        boat.rotation.set(0.25, 0.39 * Math.sin(i * 4 + this.clock * 0.75), 0.043 * Math.sin(this.clock * 3 + i));
      }
    });
    if (this.phase === "operation" && this.charge < 1) {
      if (this.task === "convoy" || this.task === "lifeline") {
        const boat = w.boats[0];
        w.place(boat, this.objectiveX, this.objectiveY, 16, w.u * 0.196, 3.3);
        boat.rotation.set(0.32, Math.sin(this.clock) * 0.29, 0);
      }
      if (this.task === "convoy" || this.task === "lock") {
        const jet = w.enemy[0];
        w.place(jet, this.objectiveX, this.objectiveY - (this.task === "convoy" ? 0.064 : 0), 12, w.u * 0.18, 3.5);
        jet.rotation.set(0.26, 0, Math.sin(this.clock * 2) * 0.24);
      }
    }
    w.guns.visible = !!this.round && this.cargo === 2;
    if (w.guns.visible) {
      w.place(w.guns, 0.5, this.py(1) + (this.bubble * 0.46) / w.h, 17, w.w * this.span * 3.12, 14);
      w.guns.rotation.set(0.17, 0.04 * Math.cos(this.clock), 0.04 * Math.sin(this.clock));
    }
    if (this.phase === "operation" && this.task === "raid" && this.charge < 1) {
      w.place(w.guns, this.objectiveX, this.objectiveY, 17, w.u * 0.39, 14);
      w.guns.rotation.set(0.24, Math.cos(this.clock) * 0.24, 0);
    }
    w.boss.visible = this.phase === "boss" || this.phase === "fall" || (!!this.round && this.cargo === 3);
    if (w.boss.visible) {
      const f = this.phase === "fall" ? this.age : 0;
      w.place(
        w.boss,
        this.bossX,
        this.round ? 0.34 : this.bossY + f * f * 0.35,
        20,
        this.bossWidth * (f || this.round ? 1 : 0.4 + 0.6 * limit(this.age)),
        16,
      );
      w.boss.rotation.set(0.06 + f, 0.02, f * 1.64 + 0.048 * Math.sin(this.clock * 2));
      if (!this.round && !f) {
        for (const side of [-1, 1]) {
          const pos = w.project(w.boss, side * 6.2, 0.78, 2.54);
          const v = side < 0 ? this.leftRing : this.rightRing;
          v.x = pos.x;
          v.y = pos.y;
        }
      }
    }
    if (this.phase === "deck" || this.phase === "landed") {
      w.place(
        w.ship,
        this.deckX,
        0.26 + 0.3 * (this.phase === "landed" ? 1 : limit(this.age / 1.6)),
        15,
        w.u * 0.38,
        10,
      );
      w.ship.rotation.x = 0.33;
    }
    w.render();
    this.panel.draw(this, dt);
  };
}
