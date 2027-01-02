import { Harbor, flow, turnPipe } from "./port";
import { Vault, tile, type Point, type Mark } from "./vault";
import type { Game } from "./game";
import { story } from "./stories";
import { lines } from "./directions";
import { prompts as P, harborLines as H } from "./prompts";
import { townLines as T } from "./tower";
import { crossing as L } from "../spoken";
import { grade, type Lesson } from "./lesson";

// One chart for collision, navigation, 3-D islands and the engraved map.
// The perimeter is a second road, not a wall. No required stop is a bridge.
export const waterways = [
  [
    [6, 19],
    [7, 19],
    [6, 18],
    [7, 18],
  ],
  [
    [14, 19],
    [13, 19],
    [14, 18],
    [13, 18],
  ],
  [
    [9, 13],
    [9, 14],
    [11, 13],
    [11, 14],
  ],
];
export function hollowPlan() {
  const map = Array.from({ length: 25 }, () => Array<string>(21).fill("#"));
  const fill = (x: number, z: number, r = x, b = z) => {
    for (let j = z; j <= b; j++) map[j].fill(".", x, r + 1);
  };
  fill(9, 1, 11, 4);
  fill(10, 5, 10, 7);
  fill(8, 8, 12, 11);
  fill(1, 9, 19, 9);
  fill(1, 8, 4, 10);
  fill(16, 8, 19, 10);
  fill(1, 9, 1, 17);
  fill(19, 9, 19, 17);
  fill(3, 12, 17, 12);
  fill(3, 12, 3, 15);
  fill(17, 12, 17, 15);
  fill(10, 10, 10, 22);
  fill(1, 15, 5, 19);
  fill(15, 15, 19, 19);
  fill(3, 17, 17, 17);
  fill(8, 15, 12, 19);
  fill(9, 19, 11, 21);
  fill(2, 22, 18, 22);
  fill(2, 18, 2, 22);
  fill(18, 18, 18, 22);
  fill(5, 21, 6, 23);
  fill(14, 21, 15, 23);
  fill(4, 5, 4, 9);
  fill(16, 5, 16, 9);
  fill(2, 5, 4, 6);
  fill(16, 5, 18, 6);
  fill(6, 12, 6, 17);
  fill(14, 12, 14, 17);
  fill(6, 9, 6, 12);
  fill(14, 9, 14, 12);
  fill(6, 17, 6, 22);
  for (const stream of waterways) for (const [x, z] of stream) map[z][x] = "+";
  for (const [k, ps] of Object.entries({
    S: [[10, 20]],
    D: [[10, 1]],
    O: [[10, 4]],
    "~": [[10, 6]],
    a: [[3, 17]],
    b: [[17, 17]],
    c: [[10, 9]],
    e: [[9, 18]],
    f: [[18, 8]],
    Y: [
      [14, 23],
      [1, 16],
      [2, 6],
    ],
    J: [
      [5, 21],
      [5, 15],
      [4, 8],
    ],
    ":": [
      [6, 20],
      [6, 14],
      [6, 10],
    ],
    Z: [
      [5, 23],
      [2, 10],
      [18, 5],
    ],
    C: [
      [2, 5],
      [19, 15],
      [15, 21],
      [1, 19],
      [12, 8],
      [11, 2],
    ],
    H: [
      [8, 18],
      [12, 15],
      [5, 19],
      [17, 19],
      [1, 15],
      [3, 10],
      [19, 8],
      [8, 10],
      [9, 3],
      [18, 6],
      [15, 23],
      [3, 5],
    ],
    V: [
      [11, 21],
      [12, 18],
      [9, 16],
      [15, 16],
      [4, 15],
      [17, 10],
      [11, 11],
      [9, 8],
      [11, 4],
      [19, 19],
      [2, 8],
      [6, 23],
    ],
    B: [
      [7, 17],
      [3, 14],
      [10, 13],
      [16, 7],
      [15, 9],
      [12, 22],
    ],
    G: [
      [10, 15],
      [13, 17],
      [4, 9],
      [18, 20],
      [2, 18],
      [10, 3],
    ],
    M: [
      [17, 14],
      [3, 22],
      [14, 12],
      [8, 9],
      [2, 17],
      [16, 17],
    ],
    X: [
      [7, 12],
      [10, 10],
      [19, 11],
      [1, 12],
      [4, 7],
      [17, 6],
    ],
  })) {
    for (const [x, z] of ps) map[z][x] = k;
  }
  return map.map((r) => r.join(""));
}
const wings = "abc";
const instruments = ["echo", "wheel", "garden", "coffer"] as const;
export function bloom(mask: number, i: number) {
  return mask ^ (1 << i) ^ (1 << ((i + 1) % 5)) ^ (1 << ((i + 4) % 5));
}
// Breadth first from the open flower. Every switch is reversible.
const hint = Array<number>(32).fill(-1);
const visited = new Set([31]);
for (const m of visited)
  for (let i = 0; i < 5; i++) {
    const n = bloom(m, i);
    if (!visited.has(n)) {
      visited.add(n);
      hint[n] = i;
    }
  }
export const blossomHint = (mask: number) => hint[mask];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export class Hollow extends Harbor {
  lights = [0, 0, 0];
  pin = "";
  companion = "";
  guided = false;
  // Lighting the first island gives a different advantage on the two others.
  get echo() {
    return this.device === "echo" && this.lights[0] === 2 && this.notes < 3;
  }
  get resonance() {
    return this.lights[0] === 4;
  }
  get current() {
    return this.lights[1] === 4;
  }
  get orchard() {
    return this.lights[2] === 4;
  }
  get speaker() {
    const m = this.pending ?? this.close;
    if (!m) return "";
    return (
      (
        {
          a: "discrecion",
          b: "ayuda",
          c: "interprete",
          e: "evangelista",
          f: "fiel",
          O: "vigilante",
          Y:
            m.z / tile >= 19
              ? "esperanza"
              : m.z / tile >= 12
                ? "obstinado"
                : "caridad",
        } as Record<string, string>
      )[m.kind] ?? ""
    );
  }
  get partner() {
    return this.companion === "e"
      ? "evangelista"
      : this.companion === "f"
        ? "fiel"
        : "";
  }
  get recruited() {
    return this.marks.filter((m) => "ef".includes(m.kind) && m.done);
  }
  switchPartner(g: Game) {
    if (g.suspended || this.foe || this.recruited.length < 2) return;
    this.companion = this.companion === "e" ? "f" : "e";
    g.cue(this.locationName(this.companion));
    g.audio.fx("bell");
    this.cooldown = 2;
    g.changed++;
  }
  wrongNote = -1;
  constructor(flip = false) {
    super(flip, false, false, true, false, hollowPlan());
    this.mask = flip ? 10 : 5;
  }
  get lit() {
    return this.lights.filter((n) => n === 4).length;
  }
  get wing() {
    return "abcO".indexOf(this.pending?.kind ?? this.objective);
  }
  get objective(): string {
    if (this.hasKey) return "D";
    if (this.count >= 12) return "O";
    if (this.pin && this.lights[wings.indexOf(this.pin)] < 4) return this.pin;
    return wings[this.lights.findIndex((x) => x < 4)];
  }
  get talking() {
    return false;
  }
  highlight(k: string) {
    return wings.includes(k)
      ? this.lights[wings.indexOf(k)] < 4
      : k === this.objective;
  }
  icon(k: string) {
    switch (k) {
      case "a":
        return "bell";
      case "b":
        return "water";
      case "c":
        return "star";
      case "e":
      case "f":
      case "Y":
        return "talk";
      case "Z":
        return "flame";
      case "C":
        return "chest";
      case "O":
        return "key";
      case "D":
        return "exit";
      default:
        return "blade";
    }
  }
  locationName(k: string): string {
    switch (k) {
      case "a":
        return H.bells;
      case "b":
        return H.water;
      case "c":
        return T.star;
      case "e":
        return story.evangelista;
      case "f":
        return story.fiel;
      case "Z":
        return story.reinforce;
      case "O":
        return lines.key;
      case "D":
        return lines.gate;
      case "H":
        return L.break;
      case "V":
        return L.hit;
      default:
        return super.locationName(k);
    }
  }
  get mission(): Harbor["mission"] {
    const k = this.objective;
    const icon =
      k === "a"
        ? "bell"
        : k === "b"
          ? "water"
          : k === "c"
            ? "star"
            : k === "D"
              ? "exit"
              : "key";
    return {
      mark: this.marks.find((m) => m.kind === k)!,
      icon,
      label: this.locationName(k),
      prize: k === "D" ? "scroll" : k === "O" ? "key" : "puzzle",
    };
  }
  get goal(): string {
    return this.guided || this.lit === 3
      ? this.mission.label
      : this.lit === 2
        ? P.lastLamp
        : this.lit === 1
          ? P.twoLamps
          : story.evangelista;
  }
  get request(): string {
    if (this.foe) return super.request;
    const k = this.close?.kind;
    if (k === "a") return story.discrecion;
    if (k === "b") return H.water;
    if (k === "c") return story.interprete;
    if (k === "O") return lines.open;
    return k ? this.locationName(k) : this.target.length ? L.follow : this.goal;
  }
  get close(): Mark | undefined {
    let best: Mark | undefined,
      reach = 3.23;
    for (const m of this.marks) {
      if (
        m.done ||
        "SBGMFX".includes(m.kind) ||
        ("OD".includes(m.kind) && !this.highlight(m.kind))
      )
        continue;
      if (Math.abs(this.x - m.x) > 3.23 || Math.abs(this.z - m.z) > 3.23)
        continue;
      const d = distance(this, m);
      if (d >= 3.23 || !this.visible(m)) continue;
      if (this.picked === m) return m;
      if (d < reach) {
        best = m;
        reach = d;
      }
    }
    return best;
  }
  bellKnown(row: number) {
    return (
      this.companion === "e" ||
      this.lit > 0 ||
      Math.abs(row - this.z / tile) < 3
    );
  }
  get waypoints() {
    const list = this.destinations;
    for (const group of ["efY", "HVC", "J", "Z"]) {
      const available = this.marks
        .filter(
          (m) =>
            !m.done &&
            group.includes(m.kind) &&
            (group === "efY" ||
              this.found.has(m.index) ||
              this.companion === "e" ||
              distance(m, this) < 15 ||
              this.lit > 0),
        )
        .sort((a, b) => distance(this, a) - distance(this, b))
        .find((m) => this.path(m).length);
      if (available) list.push(available);
    }
    return list;
  }
  travel(to: Point) {
    const ok = super.travel(to);
    if (ok && this.picked) {
      this.guided = true;
      if (wings.includes(this.picked.kind)) this.pin = this.picked.kind;
    }
    return ok;
  }
  floor(x: number, z: number) {
    if (!Vault.prototype.floor.call(this, x, z)) return false;
    const j = Math.round(z / tile),
      k = this.map[j][Math.round(x / tile)];
    if (k === "+") {
      const i = this.flip ? 20 - Math.round(x / tile) : Math.round(x / tile);
      return waterways.some((s, n) =>
        s.some(([a, b], l) => a === i && j === b && this.lights[n] > l),
      );
    }
    return k === "~" ? this.count >= 12 : k === ":" ? this.opened(j) : true;
  }
  get respawn() {
    const m =
      this.marks
        .filter((m) => m.done && wings.includes(m.kind))
        .sort((a, b) => distance(this, a) - distance(this, b))[0] ?? this.start;
    return { x: m.x, z: m.z, yaw: 0 };
  }
  board(p: Pick<Lesson,"tasks"|"rounds">) {
    const i = this.wing * 4 + (this.lights[this.wing] ?? 0);
    return i < 4 ? p.rounds[i] : p.tasks[i - 4];
  }
  get circuit() {
    return (
      this.device === "wheel" && this.lights[1] === 2 && !flow(this.pieces).full
    );
  }
  get blossom() {
    return this.device === "garden" && this.lights[2] === 2 && this.mask !== 31;
  }
  get advice() {
    if (this.echo) return this.sequence[this.notes];
    return this.blossom ? blossomHint(this.mask) : super.advice;
  }
  tick(g: Game, dt: number) {
    super.tick(g, dt);
    if (this.current && this.target.length && !this.foe && this.asleep <= 0)
      g.stepClock = Math.min(g.stepClock, 0.26);
  }
  act(g: Game) {
    const m = this.close;
    if (!m || this.foe || !"abcefO".includes(m.kind)) {
      super.act(g);
      return;
    }
    if (this.cooldown > 0 || this.reveal) return;
    this.guided = false;
    this.target = [];
    this.picked = undefined;
    if (m.kind === "e" || m.kind === "f") {
      this.companion = m.kind;
      m.done = true;
      this.cooldown = 2.85;
      g.cue(this.locationName(m.kind));
      g.audio.fx("power");
      g.heal();
      if (m.kind === "e")
        for (const v of this.marks)
          if ("JZCHV".includes(v.kind)) this.found.add(v.index);
      g.changed++;
      return;
    }
    this.pending = m;
    this.device = instruments[this.wing];
    this.hinted = this.wrongNote = -1;
    g.beginDevice();
    this.replay(g);
  }
  cancel(g: Game) {
    this.pending = undefined;
    this.device = null;
    this.cooldown = 0.85;
    this.hinted = this.wrongNote = -1;
    g.endDevice();
  }
  replay(g: Game) {
    if (this.device === "visit") return super.replay(g);
    if (this.echo)
      g.audio.say(
        lines.bell,
        false,
        ...this.sequence
          .slice(this.notes)
          .map((i) => this.board(g.pack).choices[i].es),
      );
    else if (this.circuit) g.audio.say(lines.turn);
    else if (this.blossom) g.audio.say(story.interprete);
    else g.audio.say(lines.choose, false, this.board(g.pack).word.es);
    g.listening = !!g.audio.busy;
    g.changed++;
  }
  operate(g: Game, n: number | "hint" | "replay") {
    if (this.device === "visit") return super.operate(g, n);
    if (!this.device || g.suspended || g.age < 0.3 || g.lock > 0) return;
    if (n === "replay") return this.replay(g);
    const b = this.board(g.pack),
      correct = this.echo ? this.advice : b.choices.indexOf(b.word);
    if (n === "hint") {
      this.hinted = this.blossom || this.circuit ? this.advice : correct;
      if (!this.circuit && !this.blossom) g.audio.say(b.choices[correct].es);
      else g.audio.fx("bell");
      g.changed++;
      return;
    }
    if (
      !Number.isInteger(n) ||
      n < 0 ||
      n >= (this.circuit ? 9 : this.blossom ? 5 : 3) ||
      (g.listening && this.hinted < 0)
    )
      return;
    const assisted = this.hinted >= 0 || this.wrongNote >= 0;
    this.hinted = -1;
    g.changed++;
    if (this.circuit || this.blossom) {
      if (this.blossom) this.mask = bloom(this.mask, n);
      else this.pieces[n] = turnPipe(this.pieces[n]);
      g.audio.fx("bell", 0.75, n);
      g.lock = 0.21;
      if (!this.blossom && !this.circuit) {
        g.audio.fx("power");
        this.replay(g);
      }
      return;
    }
    if (this.echo) {
      if (this.sequence.slice(0, this.notes).includes(n)) return;
      g.lock = 0.39;
      if (n === correct) {
        this.wrongNote = -1;
        this.notes++;
        g.audio.fx("bell", 0.98, 4 * n);
        if (this.notes === 3) this.replay(g);
      } else {
        this.wrongNote = n;
        g.audio.fx("wrong");
        g.audio.say(b.choices[correct].es);
      }
      return;
    }
    grade(b.word, n === correct, assisted);
      if(n===correct)g.company.charge(g,b.word.es);
    if (n !== correct) {
      this.wrongNote = n;
      g.audio.fx("wrong");
      g.audio.say(b.word.es);
      g.lock = 0.77;
      return;
    }
    this.wrongNote = -1;
    const i = this.wing,
      m = this.pending!;
    this.count++;

    g.lock = 0.5;
    g.audio.fx(
      i === 0 ? "bell" : i === 1 ? "wave" : i === 2 ? "sparkle" : "key",
      0.95,
      2 * ((this.count - 1) % 4),
    );
    g.burst = {
      x: m.x,
      y: 1.62,
      z: m.z,
      color: [0xffbf39, 0x47ffff, 0xff65da, 0xffdf55][i],
      wood: false,
    };
    if (i !== 3 && ++this.lights[i] < 4) {
      this.replay(g);
      return;
    }
    m.done = true;
    this.change = this.clock;
    if (i === 1) {
      g.blocks++;
      g.blessing = true;
    }
    if (i === 2) g.heal();
    this.pin = "";
    this.cancel(g);
    if (this.hasKey) this.delivered = this.earned = true;
    g.audio.fx(this.hasKey ? "key" : "power");
    g.cue(this.hasKey ? P.earned : this.goal);
    this.cooldown = 2;
    g.changed++;
  }
}
