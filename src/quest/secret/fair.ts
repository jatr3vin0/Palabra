import { Trial } from "./trial";
import { Harbor } from "./port";
import {
  Vault,
  tile,
  heading,
  type Point,
  type Mark,
  breakable,
} from "./vault";
import type { Game } from "./game";
import { story } from "./stories";
import { lines } from "./directions";
import { prompts as P } from "./prompts";
import { crossing as L } from "../spoken";
import { fairLines as F } from "./fairLines";
import { grade, type Lesson } from "./lesson";

export const jobs = "abcd",
  stops = "rstuvwxyz123",
  shops = "efhmnp";
export const portraits: Record<string, string> = {
  a: "pasion",
  b: "fiel",
  c: "interprete",
  d: "piedad",
  e: "esperanza",
  f: "flexible",
  h: "caridad",
  m: "mundano",
  n: "obstinado",
  p: "paciencia",
};
export const greeting: Record<string, string> = {
  a: F.a,
  b: F.b,
  c: F.c,
  d: F.d,
  e: story.friend,
  h: story.gift,
  m: F.m,
  p: F.p,
  n: F.n,
  f: F.f,
};
export const total = [4, 4, 3, 3],
  base = [0, 4, 8, 11];
export const offers: Record<
  string,
  {
    cost: number;
    icon: "heart" | "shield" | "walk" | "diamond" | "bridge" | "blade";
  }
> = {
  e: { cost: 0, icon: "heart" },
  h: { cost: 0, icon: "shield" },
  f: { cost: 3, icon: "walk" },
  m: { cost: 4, icon: "bridge" },
  p: { cost: 2, icon: "diamond" },
  n: { cost: 3, icon: "blade" },
};
// The yards point into the same open square. Each has three separate
// work sites. Their positions survive both reflection and a restored job.
export const squares = [
  [4, 17],
  [16, 17],
  [4, 7],
  [16, 7],
];
export const pads = [
  [-1, -2],
  [0, -2],
  [1, -2],
];
export const bridges = [
  [
    [7, 16],
    [8, 16],
  ],
  [
    [13, 18],
    [12, 18],
  ],
  [
    [7, 8],
    [8, 8],
  ],
  [
    [12, 6],
    [13, 6],
  ],
];
export function fairPlan() {
  const rows = Array.from({ length: 25 }, () => Array<string>(21).fill("#"));
  const area = (x: number, z: number, r = x, b = z) => {
    for (let j = z; j <= b; j++) rows[j].fill(".", x, r + 1);
  };
  area(9, 1, 11, 4);
  area(10, 5, 10, 21);
  area(9, 6, 11, 9);
  area(8, 11, 12, 13);
  area(9, 15, 11, 22);
  area(1, 5, 19, 5);
  area(1, 5, 1, 21);
  area(19, 5, 19, 21);
  area(1, 21, 19, 21);
  area(2, 7, 18, 7);
  area(2, 17, 18, 17);
  area(4, 8, 4, 17);
  area(16, 7, 16, 17);
  area(1, 12, 19, 12);
  area(6, 9, 6, 15);
  area(14, 9, 14, 15);
  area(3, 19, 3, 23);
  area(17, 19, 17, 23);
  area(2, 22, 5, 23);
  area(15, 22, 18, 23);
  area(1, 2, 5, 3);
  area(3, 3, 3, 5);
  area(15, 2, 19, 3);
  area(17, 3, 17, 5);
  area(8, 11, 8, 17);
  area(12, 7, 12, 13);
  area(6, 19, 6, 21);
  for (const [i, [x, z]] of squares.entries()) {
    area(x - 2, z - 2, x + 2, z + 2);
    rows[z][x] = jobs[i];
    for (const [j, [dx, dz]] of pads.entries())
      rows[z + dz][x + dx] = stops[i * 3 + j];
  }
  for (const path of bridges) for (const [x, z] of path) rows[z][x] = "+";
  for (const [k, points] of Object.entries({
    S: [[10, 21]],
    D: [[10, 1]],
    O: [[10, 3]],
    "~": [
      [9, 5],
      [10, 5],
      [11, 5],
    ],
    e: [[11, 19]],
    f: [[5, 23]],
    h: [[18, 13]],
    m: [[8, 13]],
    n: [[2, 2]],
    p: [[18, 2]],
    C: [
      [2, 23],
      [18, 23],
      [19, 2],
      [1, 3],
      [11, 2],
      [9, 8],
      [16, 19],
    ],
    J: [
      [6, 21],
      [6, 12],
      [14, 7],
    ],
    ":": [
      [6, 20],
      [8, 14],
      [12, 10],
    ],
    Z: [
      [3, 22],
      [4, 2],
      [16, 2],
    ],
    H: [
      [4, 23],
      [11, 22],
      [6, 19],
      [2, 15],
      [9, 19],
      [8, 11],
      [2, 6],
      [11, 9],
      [18, 6],
      [15, 2],
      [15, 23],
      [9, 4],
      [14, 19],
      [14, 15],
    ],
    V: [
      [1, 16],
      [2, 19],
      [9, 22],
      [11, 15],
      [18, 15],
      [19, 18],
      [6, 5],
      [11, 6],
      [9, 11],
      [15, 3],
      [5, 3],
      [1, 10],
      [18, 22],
      [9, 2],
    ],
    B: [
      [2, 21],
      [8, 17],
      [4, 10],
      [13, 12],
      [17, 4],
      [19, 8],
      [10, 6],
    ],
    G: [
      [10, 18],
      [14, 17],
      [1, 13],
      [10, 12],
      [3, 4],
      [16, 10],
      [10, 2],
    ],
    M: [
      [6, 17],
      [15, 21],
      [6, 9],
      [2, 12],
      [12, 7],
      [16, 14],
      [17, 22],
    ],
    X: [
      [3, 20],
      [7, 7],
      [4, 14],
      [14, 10],
      [10, 15],
      [18, 5],
      [10, 4],
    ],
  })) {
    for (const [x, z] of points) rows[z][x] = k;
  }
  return rows.map((r) => r.join(""));
}
// Rail switches exchange pairs. At the windmill one vane turns its neighbor
// in the opposite direction. Both are actual, revisitable, reversible states.
export function twist(tracks: number[], i: number, wind: boolean) {
  const next = [...tracks],
    other = (i + 1) % 3;
  if (wind) {
    next[i] = (next[i] + 1) % 3;
    next[other] = (next[other] + 2) % 3;
  } else [next[i], next[other]] = [next[other], next[i]];
  return next;
}
export function moveHint(tracks: number[], wind: boolean) {
  const end = wind ? "000" : "012";
  const queue = [{ t: tracks, first: -1 }],
    seen = new Set<string>();
  for (const { t, first } of queue) {
    if (t.join("") === end) return first;
    if (seen.has(t.join(""))) continue;
    seen.add(t.join(""));
    for (let i = 0; i < 3; i++)
      queue.push({ t: twist(t, i, wind), first: first < 0 ? i : first });
  }
  return -2;
}
export const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export class Fair extends Harbor {
  doneJobs = [0, 0, 0, 0];
  active = -1;
  pin = 0;
  assisted = false;
  miss = false;
  purse = 2;
  deposit = -1;
  rails: number[];
  wind: number[];
  rush = 0;
  lastStop = "";
  trial?: Trial;
  flight?: { mark: Mark; age: number; duration: number; direction: number };
  get canFly() {
    return (
      this.bought("a") &&
      !this.foe &&
      !this.device &&
      !this.asleep &&
      !this.exitTime &&
      !this.flight && !this.trial &&
      this.doneJobs.some((n, i) => n < total[i])
    );
  }
  launch(g: Game, mark: Mark) {
    if (
      !this.canFly ||
      !jobs.includes(mark.kind) ||
      mark.done ||
      g.suspended ||
      this.region === mark.kind ||
      !this.marks.includes(mark)
    )
      return false;
    this.flight = {
      mark,
      age: 0,
      duration: 4.8,
      direction: heading(this, mark),
    };
    this.auto = "";
    this.target = [];
    this.picked = undefined;
    this.guided = false;
    g.dx = g.dz = 0;
    g.walk = false;
    g.tilt = 0;
    g.audio.fx("wind");
    g.cue(F.fly);
    g.changed++;
    return true;
  }
  pulse = -1;
  guided = false;
  talkingTo = "";
  auto = "";
  constructor(
    flip: boolean,
    readonly lesson: Pick<Lesson, "tasks" | "rounds">,
  ) {
    super(flip, false, false, true, false, fairPlan(), 14);
    this.rails = flip ? [2, 0, 1] : [1, 2, 0];
    this.wind = flip ? [2, 2, 2] : [1, 1, 1];
  }
  get job() {
    return this.active >= 0
      ? this.active
      : this.doneJobs[this.pin] < total[this.pin]
        ? this.pin
        : this.doneJobs.findIndex((n, i) => n < total[i]);
  }
  get boardIndex() {
    return base[this.job] + this.doneJobs[this.job];
  }
  get order() {
    const id = this.boardIndex;
    return id < 4 ? this.lesson.rounds[id] : this.lesson.tasks[id - 4];
  }
  get mechanism() {
    if (
      (this.active !== 1 && this.active !== 2) ||
      this.doneJobs[this.active] !== 2
    )
      return false;
    return this.active === 1
      ? this.rails.join("") !== "012"
      : this.wind.join("") !== "000";
  }
  get advice() {
    if (this.device) return 0;
    if (this.active < 0) return -1;
    if (this.mechanism)
      return moveHint(
        this.active === 1 ? this.rails : this.wind,
        this.active === 2,
      );
    const b = this.order;
    return b.choices.indexOf(b.word);
  }
  get objective(): string {
    if (this.count === 14) return this.hasKey ? "D" : "O";
    return this.active < 0
      ? jobs[this.job]
      : stops[this.active * 3 + this.advice];
  }
  get hasKey() {
    return this.earned && this.count === 14;
  }
  get talking() {
    return false;
  }
  get region() {
    return this.active < 0 ? "" : jobs[this.active];
  }
  get currentWord() {
    return this.active >= 0 && !this.mechanism ? this.order.word.es : "";
  }
  get requested() {
    return this.active >= 0
      ? this.mechanism
        ? lines.turn
        : this.currentWord
      : "";
  }
  get speaking() {
    if (this.foe) return "";
    const nearby = this.close?.kind;
    const person = this.device
      ? this.pending?.kind
      : this.talkingTo || this.region || nearby;
    return portraits[person ?? ""] ?? "";
  }
  get visitor() {
    return this.pending?.kind ?? "";
  }
  get offer() {
    return offers[this.visitor];
  }
  get compass() {
    return this.active >= 0 || !this.close;
  }
  get working() {
    return this.active >= 0 && !this.foe && !this.device;
  }
  get looking() {
    return (
      this.working &&
      this.lastStop !== "" &&
      this.isTool(this.lastStop) &&
      this.clock - this.pulse < 2
    );
  }
  private survey(g: Game, dt: number) {
    if (
      !this.working ||
      g.aiming ||
      g.walk ||
      this.steer > 0 ||
      this.target.length ||
      this.asleep ||
      (this.close && !this.looking)
    )
      return;
    const seller = this.marks.find((m) => m.kind === this.region)!;
    if (
      !this.looking &&
      (range(this, seller) > 3.18 || this.clock - this.pulse > 2.6)
    )
      return;
    // After a sale, frame the yard again. Swiping cancels the assist.
    const angle =
      heading(this, { x: seller.x, z: seller.z - 1.86 * tile }) - this.yaw;
    this.yaw +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 5));
  }
  // One optional deal per shop. A failed bid never spends a token.
  get bargaining() {
    return (
      this.device === "trade" && "mnf".includes(this.visitor) && this.notes < 3
    );
  }
  get price() {
    return Math.max(0, (this.offer?.cost ?? 0) - (this.notes === 3 ? 2 : 0));
  }
  get bid() {
    if (this.visitor === "m") return [2, 0, 1][this.notes];
    if (this.visitor === "n") return [0, 2, 1][this.notes];
    return [2, 1, 0][this.notes];
  }
  haggle(g: Game, i: number) {
    if (!this.bargaining || g.suspended || g.lock > 0) return;
    if (this.bid === i) {
      this.notes++;
      g.audio.fx(this.notes === 3 ? "power" : "bell", 1, this.notes * 2);
    } else {
      this.notes = 0;
      g.audio.fx("wrong");
    }
    g.lock = 0.18;
    g.changed++;
  }
  get strong() {
    return this.bought("n");
  }
  bought(k: string) {
    return !!this.marks.find((m) => m.kind === k)?.done;
  }
  get tools() {
    return this.marks.filter((m) => this.isTool(m.kind));
  }
  isTool(k: string) {
    return (
      this.active >= 0 &&
      stops.slice(3 * this.active, 3 * this.active + 3).includes(k)
    );
  }
  get respawn() {
    const m =
      this.marks
        .filter((m) => m.done && jobs.includes(m.kind))
        .sort((a, b) => range(this, a) - range(this, b))[0] ?? this.start;
    return { x: m.x, z: m.z + 1, yaw: 0 };
  }
  icon(k: string) {
    if (portraits[k]) return "talk";
    if (k === "C") return "heart";
    if (k === "Z") return "diamond";
    if (k === "O") return "key";
    if (k === "D") return "exit";
    if (this.isTool(k))
      return this.mechanism
        ? "again"
        : this.active === 0
          ? "jump"
          : this.active === 1
            ? "chest"
            : this.active === 2
              ? "mill"
              : "flame";
    return "blade";
  }
  locationName(k: string): string {
    if (greeting[k]) return greeting[k];
    if (this.isTool(k)) return this.requested;
    return k === "D"
      ? lines.gate
      : k === "O"
        ? lines.key
        : k === "Z"
          ? story.reinforce
          : k === "J"
            ? story.wall
            : k === "H"
              ? L.break
              : k === "V"
                ? L.hit
                : k === "C"
                  ? L.treasure
                  : F.start;
  }
  get mission(): Harbor["mission"] {
    const k = this.objective;
    const mark = this.marks.find((m) => m.kind === k)!;
    const icon =
      k === "O"
        ? "key"
        : k === "D"
          ? "exit"
          : jobs.includes(k)
            ? "talk"
            : this.mechanism
              ? "mill"
              : "star";
    return {
      mark,
      icon,
      prize: k === "O" ? "key" : k === "D" ? "scroll" : "word",
      label: this.locationName(k),
    };
  }
  get goal(): string {
    return (
      this.requested ||
      (this.count >= 14 ? this.locationName(this.objective) : F.start)
    );
  }
  get request(): string {
    if (this.foe) return super.request;
    const m = this.close;
    if (
      this.active >= 0 &&
      (!m || this.isTool(m.kind) || m.kind === this.region)
    )
      return this.requested;
    if (m) return this.locationName(m.kind);
    return this.target.length ? L.follow : this.goal;
  }
  highlight(k: string) {
    return jobs.includes(k)
      ? !this.bought(k)
      : k === "O" || k === "D"
        ? k === this.objective
        : this.guided && k === this.objective;
  }
  get close(): Mark | undefined {
    let closest: Mark | undefined,
      best = 3.15;
    for (const m of this.marks) {
      const k = m.kind;
      if (
        m.done ||
        Math.abs(m.x - this.x) > 3.15 ||
        Math.abs(m.z - this.z) > 3.15 ||
        "SBGMFX".includes(k) ||
        (stops.includes(k) && !this.isTool(k)) ||
        k === this.region ||
        ("OD".includes(k) && k !== this.objective)
      )
        continue;
      const d = range(m, this);
      if (d > 3.15 || !this.visible(m)) continue;
      if (this.picked === m) return m;
      if (d < best) {
        closest = m;
        best = d;
      }
    }
    return closest;
  }
  get waypoints() {
    const list = this.marks.filter(
      (m) =>
        !m.done &&
        (jobs.includes(m.kind) ||
          ("OD".includes(m.kind) && this.highlight(m.kind))),
    );
    const available = this.marks
      .filter((m) => !m.done)
      .sort((a, b) => range(a, this) - range(b, this));
    for (const kind of [shops, "J", "Z", "HVC"]) {
      const m = available.find(
        (m) =>
          kind.includes(m.kind) &&
          (kind === shops ||
            this.found.has(m.index) ||
            this.count >= 3 ||
            range(this, m) < 13) &&
          this.path(m).length,
      );
      if (m) list.push(m);
    }
    return list;
  }
  bellKnown(row: number) {
    return this.count >= 3 || Math.abs(row - this.z / tile) < 3;
  }
  floor(x: number, z: number) {
    if (!Vault.prototype.floor.call(this, x, z)) return false;
    const row = Math.round(z / tile),
      col = Math.round(x / tile),
      k = this.map[row][col];
    if (k === "~") return this.count === 14;
    if (k === ":") return this.opened(row) || this.bought("m");
    if (k === "+")
      return bridges.some(
        (path, i) =>
          this.doneJobs[i] === total[i] &&
          path.some(
            ([a, b]) => row === b && (this.flip ? 20 - col : col) === a,
          ),
      );
    return true;
  }
  travel(to: Point) {
    if (this.flight || this.trial) return false;
    const ok = super.travel(to);
    if (ok) {
      this.auto = "";
      const k = this.picked?.kind ?? "";
      if (k && jobs.includes(k) && k !== this.region) {
        this.pin = jobs.indexOf(k);
        this.active = -1;
        this.guided = false;
      }
    }
    return ok;
  }
  guide(g: Game) {
    if(this.trial)return;
    if (
      this.flight ||
      this.foe ||
      this.device ||
      g.suspended ||
      this.cooldown > 0
    )
      return;
    const m = this.mission.mark;
    if (this.active >= 0) {
      this.assisted = true;
      this.guided = true;
    }
    if (m === this.close) {
      this.act(g);
      return;
    }
    if (this.travel(m)) {
      this.guided = true;
      this.auto = m.kind;
      g.changed++;
    }
  }
  select(g: Game, m: Mark) {
    if (!this.isTool(m.kind) || this.foe || this.device || this.cooldown > 0)
      return;
    if (this.close === m) {
      this.act(g);
      return;
    }
    if (this.travel(m)) {
      this.auto = m.kind;
      g.changed++;
    }
  }
  tick(g: Game, dt: number) {
    if(this.trial){
      if(this.trial.tick(g,dt)){
        // The bridge belongs to Fiel and is open even if he was our first stop.
        this.trial=undefined;
        this.x=(this.flip?7:13)*tile;
        this.z=18*tile;
        this.yaw=this.flip?-Math.PI/2:Math.PI/2;
        this.cooldown=.65;this.steer=0;this.talkingTo="";
        g.tilt=0;g.dx=g.dz=0;g.flash=.16;g.audio.fx("bell");g.cue(this.goal);
      }
      return;
    }
    // The floor position is committed only at landing. A closed tab returns
    // to the last safe ground with every purchase and word intact.
    if (this.flight) {
      const f = this.flight;
      f.age += dt;
      if (f.age >= f.duration) {
        this.flight = undefined;
        this.x = f.mark.x;
        this.z = f.mark.z + 2.77;
        this.yaw = 0;
        this.steer = 0;
        this.pin = jobs.indexOf(f.mark.kind);
        this.active = -1;
        this.cooldown = 0.64;
        g.tilt = 0;
        g.cue(greeting[f.mark.kind]);
        g.audio.fx("bell");
        g.changed++;
      }
      return;
    }
    if (this.rush > 0 && this.rush <= dt) g.changed++;
    this.rush = Math.max(0, this.rush - dt);
    if (this.cooldown <= 0) this.talkingTo = "";
    super.tick(g, dt);
    this.survey(g, dt);
    if (
      this.auto &&
      !this.foe &&
      !this.target.length &&
      !this.asleep &&
      !this.exitTime &&
      this.cooldown <= 0
    ) {
      const k = this.auto;
      this.auto = "";
      if (this.close?.kind === k) this.act(g);
    }
  }
  private speakOrder(g: Game) {
    g.cue(this.requested);
    g.changed++;
  }
  private flashAt(g: Game, m: Mark, color = 0xffcd59) {
    this.lastStop = m.kind;
    this.pulse = this.clock;
    g.burst = { x: m.x, z: m.z, y: 1.48, color, wood: false };
    g.changed++;
  }
  private finish(g: Game, m: Mark) {
    m.done = true;
    this.flashAt(g, m);
    this.cooldown = 1.55;
    this.target = [];
    this.picked = undefined;
  }
  act(g: Game) {
    if(this.trial){this.trial.flee(g);return}
    if (this.flight) return;
    if (this.foe) {
      const f = this.foe;
      super.act(g);
      if (f.done) {
        this.purse++;
        g.changed++;
      }
      return;
    }
    const m = this.close;
    if (!m || this.cooldown > 0 || this.asleep > 0) return;
    const k = m.kind;
    this.auto = "";
    if (k === "J" || k === "Z" || breakable(m) || k === "C" || k === "D") {
      super.act(g);
      if (m.done) {
        if (k !== "D") this.purse += k === "C" ? 3 : 1;
        g.changed++;
      }
      return;
    }
    this.target = [];
    this.picked = undefined;
    this.guided = false;
    if (shops.includes(k)) {
      this.pending = m;
      this.device = "trade";
      this.hinted = -1;
      this.notes = 0;
      g.beginDevice();
      this.replay(g);
      return;
    }
    if (jobs.includes(k)) {
      this.pin = this.active = jobs.indexOf(k);
      this.talkingTo = k;
      this.lastStop = "";
      this.pulse = this.clock;
      this.cooldown = 0.74;
      this.rush = 14;
      this.miss = false;
      this.assisted = false;
      g.audio.fx("bell");
      this.speakOrder(g);
      g.changed++;
      return;
    }
    if (k === "O" && this.count === 14) {
      this.earned = this.delivered = true;
      this.finish(g, m);
      g.cue(P.earned);
      g.audio.fx("key");
      return;
    }
    if (!this.isTool(k)) return;
    const pick = stops.indexOf(k) % 3;
    if (this.mechanism) {
      const wind = this.active === 2;
      if (wind) this.wind = twist(this.wind, pick, true);
      else this.rails = twist(this.rails, pick, false);
      this.flashAt(g, m, 0x68fff4);
      g.audio.fx(this.mechanism ? "chain" : "gate");
      this.cooldown = 0.39;
      this.assisted = false;
      if (!this.mechanism) this.speakOrder(g);
      return;
    }
    const i = this.active,
      b = this.order,
      yes = pick === this.advice;
    grade(b.word, yes, this.assisted || this.miss);
      if(yes)g.company.charge(g,b.word.es);
    if (!yes) {
      this.miss = true;
      this.cooldown = 0.94;
      g.audio.fx("wrong");
      this.flashAt(g, m, 0xff5441);
      this.speakOrder(g);
      return;
    }
    this.flashAt(g, m);
    this.assisted = this.miss = false;
    this.count++;
    this.doneJobs[i]++;
    this.purse += i === 0 && this.rush > 0 ? 2 : 1;
    this.cooldown = 0.67;
    this.rush = 14;
    g.audio.fx(
      (["warp", "plank", "wind", "fire"] as const)[i],
      0.84,
      this.doneJobs[i] * 2,
    );
    if (this.deposit >= 0 && this.count >= this.deposit) {
      this.purse += 5;
      this.deposit = -1;
      g.audio.fx("sparkle");
    }
    if (this.doneJobs[i] === total[i]) {
      const owner = this.marks.find((m) => m.kind === jobs[i])!;
      owner.done = true;
      this.active = -1;
      this.talkingTo = owner.kind;
      this.cooldown = 1.6;
      if(i===1){
        g.walk=g.guard=g.attacking=g.aiming=g.queued=false;
        g.dx=g.dz=g.tilt=g.motion=0;g.move="none";g.burst=undefined;
        g.pendant=true;
        this.trial=new Trial();
        this.trial.show(g);
        return;
      }
      if (i === 3) g.heal();
      g.audio.fx("power");
      g.cue(i === 3 ? F.share : i === 0 ? F.fly : F.thanks, false, "", portraits[owner.kind]);
    } else this.speakOrder(g);
  }
  replay(g: Game) {
    if (this.device === "trade") {
      g.audio.say(greeting[this.visitor]);
      g.listening = !!g.audio.busy;
      g.changed++;
    }
  }
  operate(g: Game, n: number | "hint" | "replay") {
    if (this.device !== "trade" || g.suspended || g.age < 0.32 || g.lock > 0)
      return;
    if (n === "replay" || n === "hint") {
      this.replay(g);
      return;
    }
    if (n !== 0 && n !== 1) return;
    const m = this.pending!,
      k = m.kind;
    if (n === 0 && this.purse < this.price) {
      g.audio.fx("lock");
      return;
    }
    if (n === 0) {
      this.purse -= this.price;
      g.company.enlist(g,portraits[k]);
      if (k === "h") {
        g.blocks++;
        g.blessing = true;
      }
      if (k === "p") {
        if (this.count >= 13) this.purse += 5;
        else this.deposit = this.count + 2;
      }
      if (k === "e") g.heal();
      this.finish(g, m);
      g.audio.fx("power");
    } else this.cooldown = 1.24;
    this.pending = undefined;
    this.device = null;
    this.notes = 0;
    g.endDevice();
    this.talkingTo = k;
    g.cue(
      n === 1
        ? story.stand
        : k === "h"
          ? story.reinforce
          : k === "m"
            ? story.open
            : k === "e"
              ? story.heart
              : F.thanks,
      false, "", portraits[k],
    );
  }
}
