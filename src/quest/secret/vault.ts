import { Seal } from "./seal";
import type { Game } from "./game";
import { prompts as P } from "./prompts";
import { crossing as L } from "../spoken";
import { clamp } from "./valley";

// A floor square is a room-sized unit. Collision, route finding, the map
// and the rendered walls share this plan. A row runs west to east.
export const tile = 4.55;
export const entrances = [132, 74, 18];
export const plans = [
  [
    "#####D#####",
    "#..G...#..#",
    "#.###.##.B#",
    "#..C#..#..#",
    "###.##.#.##",
    "#...B.....#",
    "#.###.###.#",
    "#R#...G..K#",
    "###.#.#####",
    "#...#S..U.#",
    "###########",
  ],
  [
    "#####D#######",
    "#......#..T.#",
    "#.##.###.##.#",
    "#..G.#..B.#.#",
    "###.##.##.#.#",
    "#T..#..#..#C#",
    "#.#.#.###.###",
    "#.M..F...G..#",
    "###.#####.#.#",
    "#...#T.M..#.#",
    "#.###.#####.#",
    "#C.U..S.....#",
    "#############",
  ],
  [
    "#######D#######",
    "#...#..G..#...#",
    "#.B.#.###.#.#.#",
    "#.###.#3#.#.#1#",
    "#..G..#.#.F.#.#",
    "###.#.M...###.#",
    "#C..#.###.#...#",
    "###F#...#.#.###",
    "#2..###.#.B..C#",
    "#.#...#G###.###",
    "#.###...#...#M#",
    "#.M.#.#.#.###.#",
    "###...#S...U..#",
    "###############",
  ],
];
export type Point = { x: number; z: number };
export type Mark = Point & { kind: string; done: boolean; index: number };
export const breakable = (m?: Mark) => m?.kind === "H" || m?.kind === "V";
// Extra discoveries never replace a heart or part of a mechanism. Use the
// original positions, including broken jars, to keep the same trail on resume.
const glints = new WeakMap<Vault, Mark[]>();
export function lights(g: Game, room: Vault) {
  const old = glints.get(room);
  if (old) return old;
  const supplies = room.marks.filter(m => breakable(m) && !g.castle?.reserved(m));
  const distance = (m: Mark) => Math.hypot(m.x - room.start.x, m.z - room.start.z);
  supplies.sort((a,b) => distance(a)-distance(b));
  const n = Math.min(supplies.length, g.trip?(g.trip.chapter>1?12:20):g.level === 1 ? 2 : Math.min(9, 4 + Math.floor(supplies.length/8)));
  const selected: Mark[] = [];
  for (let i = 0; i < n; i++) {
    // Start within sight, then reward going out of the way on both layouts.
    const offset = i && room.flip ? .45 : 0;
    selected.push(supplies[Math.floor((i+offset)*supplies.length/n)]);
  }
  glints.set(room, selected);
  return selected;
}

// Cell, offset inside the cell, and shape. Keep the middle of each path
// free. One is within sword reach at each entrance, others reward exploring.
const supplies: [number, number, number, number, string][][] = [
  [
    [5, 8, 1.05, 1.67, "H"],
    [7, 9, 0, 1.12, "V"],
    [5, 5, 1.1, -1.1, "V"],
    [4, 1, 0, 1.1, "H"],
  ],
  [
    [5, 11, 1.67, 0.93, "V"],
    [4, 7, 0, -0.94, "H"],
    [9, 9, 0, 0.94, "V"],
    [4, 1, 0, -0.94, "H"],
  ],
  [
    [7, 11, 1.05, 1.67, "H"],
    [10, 12, 0, 1.1, "V"],
    [9, 5, 1.1, -1.1, "H"],
    [2, 8, 0, 1.1, "V"],
  ],
];
const mobile = (m: Mark) => "BGMFX".includes(m.kind);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const heading = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z);
const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export class Vault {
  route?:import("./field").FieldRoute;
  private stride=0;
  private nearPiece=false;
  readonly marks: Mark[] = [];
  readonly map: string[];
  readonly width: number;
  readonly cells: number;
  readonly start: Mark;
  readonly exit: Mark;
  readonly initialYaw: number;
  readonly want: string;
  readonly need: number;
  readonly level: number;
  x = 0;
  z = 0;
  yaw = 0;
  target: Point[] = [];
  picked?: Mark;
  foe?: Mark;
  life = 0;
  max = 0;
  enemyTime = 0;
  // The creature commits to where the player stood on the warning beat.
  // A resume rewinds to before the warning, so no hidden aim survives a call.
  aimed?: {x:number;z:number};
  get winding() {return !!this.foe && this.enemyTime>=1.12 && !this.hit}
  get evadeRadius() {return this.foe?.kind==="M"?1.65:this.foe?.kind==="X"?1.35:1.05}
  get clearOfBlow() {
    return !!this.aimed && Math.hypot(this.x-this.aimed.x,this.z-this.aimed.z)>this.evadeRadius
  }
  foeHit = 0;
  hit = false;
  count = 0;
  clock = 0;
  asleep = 0;
  exitTime = 0;
  cooldown = 0;
  blocked = 0;
  riposte = false;
  victory = 0;
  steer = 0;
  visited = new Set<number>();
  found = new Set<number>();
  carrying = false;
  delivered = false;
  earned = false;
  pending?: Mark;
  readonly seal?: Seal;
  get unlocked() {
    return this.hasKey && (!this.seal || this.seal.solved);
  }
  get hasKey() {
    return this.delivered && this.earned && this.count === this.need;
  }
  get destination() {
    return this.level === 1 ? this.want : this.level === 2 ? "T" : String(this.count + 1);
  }
  get objective() {
    return this.hasKey ? "D" : this.delivered || this.carrying ? this.destination : "U";
  }
  // The large buttons and the rings on the map always mean the same thing.
  get destinations() {
    return this.marks
      .filter((m) => !m.done && this.highlight(m.kind))
      .sort((a, b) => (this.level === 2 ? a.z - b.z : a.x - b.x));
  }
  lampMark(item: Mark) {
    // Use the original plan order, even on the reflected board or after lighting a lamp.
    return (["sun", "ice", "rose"] as const)[this.marks.filter((m) => m.kind === "T").indexOf(item)];
  }
  highlight(k: string) {
    if (this.objective === "U" || this.hasKey) return k === this.objective;
    if (this.level === 1) return k === "K" || k === "R";
    if (this.level === 3) return "123".includes(k);
    return k === "T";
  }
  get instruction() {
    return this.level === 1 ? (this.want === "K" ? P.blue : P.red) : this.level === 2 ? P.lamp : P.one;
  }
  get goal(): string {
    if (this.carrying) return this.instruction;
    if (!this.delivered) return this.close?.kind === "U" ? L.treasure : P.chest;
    if (this.hasKey) return L.door;
    if (this.level === 1) return this.want === "K" ? L.keyBlue : L.keyRed;
    if (this.level === 2) return this.count === 1 ? P.twoLamps : P.lastLamp;
    return L.order;
  }
  canInteract(m:Mark){return !m.done && !mobile(m) && m.kind!=="S"}
  get close() {
    let nearest: Mark | undefined;
    let radius = 3.18;
    for (const m of this.marks) {
      if (!this.canInteract(m)) continue;
      const d = dist(this, m);
      if (
        breakable(m) &&
        m !== this.picked &&
        (this.target.length || Math.abs(wrap(heading(this, m) - this.yaw)) > 1.1)
      )
        continue;
      if (d < radius && this.visible(m)) {
        nearest = m;
        radius = d;
      }
    }
    return nearest;
  }
  get doorReady() {
    return this.hasKey && dist(this, this.exit) < 2.95;
  }
  // A key immediately lifts the first gate. Later gates lift during the seal animation.
  get returnPortalScale() {
    if (!this.unlocked || dist(this, this.exit) > 12) return 0;
    return this.seal ? 0.705 * clamp((this.seal.opening - 0.86) * 1.64, 0, 1) : 0.705;
  }
  get defend() {
    return this.foe?.kind === "M" || this.foe?.kind==="X" ? L.jump : L.block;
  }
  get armored() {
    return (
      this.blocked <= 0 &&
      (this.foe?.kind === "F" || (this.foe?.kind === "G" && this.level >= 2 && this.life <= 2))
    );
  }
  get request(): string {
    if (this.foe) return this.armored || (this.enemyTime > 1.12 && !this.hit) ? this.defend : L.hit;
    if (this.target.length && this.picked?.kind === "U") return L.follow;
    if (!this.delivered && !this.carrying) return this.goal;
    const kind = this.close?.kind;
    if (kind === "H") return L.break;
    if (kind === "V") return L.hit;
    return kind === "C" ? L.treasure : this.goal;
  }
  constructor(
    level: number,
    red = false,
    readonly flip = false,
    layout?: string[],
    required = 10,
  ) {
    this.level = level;
    if (!layout && (level === 2 || level === 3)) this.seal = new Seal(level === 3, flip, red);
    this.want = red ? "R" : "K";
    this.need = layout ? required : level === 1 ? 1 : 3;
    this.map = (layout ?? plans[level - 1]).map((s) => (flip ? [...s].reverse().join("") : s));
    this.width = this.map[0].length;
    this.cells = this.width * this.map.length;
    this.map.forEach((row, j) =>
      [...row].forEach((kind, i) => {
        if (!"#.=+~:".includes(kind))
          this.marks.push({ kind, x: i * tile, z: j * tile, done: false, index: j * this.width + i });
      }),
    );
    for (const [col, row, dx, dz, kind] of layout ? [] : supplies[level - 1]) {
      const x = (flip ? this.width - 1 - col : col) * tile + (flip ? -dx : dx);
      const z = row * tile + dz;
      this.marks.push({ x, z, kind, index: this.index(x, z), done: false });
    }
    if(!layout)this.patrol(level===1?[[1,5,"B"]]:level===2?[[11,2,"M"]]:[[12,1,"G"]]);
    this.start = this.marks.find((m) => m.kind === "S")!;
    this.exit = this.marks.find((m) => m.kind === "D")!;
    this.x = this.start.x;
    this.z = this.start.z;
    // The lamp gallery starts at a T-junction. Face down the hall, toward
    // the chest, even if the layout is reflected.
    this.yaw = this.initialYaw = this.floor(this.x, this.z - tile) ? 0 : ((flip ? -1 : 1) * Math.PI) / 2;
  }
  // Append after the old actors and pickups so earlier bookmarks can
  // still identify an open chest, pending delivery or active opponent.
  addedPatrols=0;
  protected patrol(points:[number,number,"B"|"M"|"G"|"X"][]){
    for(const [col,row,kind] of points){
      const x=(this.flip?this.width-1-col:col)*tile,z=row*tile;
      this.marks.push({x,z,index:this.index(x,z),kind,done:false});
      this.addedPatrols++;
    }
  }
  index(x: number, z: number) {
    return Math.round(x / tile) + this.width * Math.round(z / tile);
  }
  floor(x: number, z: number) {
    const i = Math.round(x / tile),
      j = Math.round(z / tile);
    return i >= 0 && i < this.width && j >= 0 && j < this.map.length && this.map[j][i] !== "#";
  }
  private fits(x: number, z: number, creature = false) {
    // Arches project into the stone corridors. Allow room for a wing and
    // the pillar before an ambush, without narrowing the player's walk.
    const margin = this.level === 2 ? 1.04 : creature ? 1.25 : 0.41;
    for (const a of [-margin, margin])
      for (const b of [-margin, margin]) if (!this.floor(x + a, z + b)) return false;
    return true;
  }
  visible(m: Point, from: Point = this, walking = false) {
    // Seeing a point on the other side of a bend is not enough room for
    // a creature to cross the same line, especially above the water.
    const n = Math.ceil(dist(m, from) * 3);
    for (let i = 1; i < n; i++) {
      const x = from.x + ((m.x - from.x) * i) / n,
        z = from.z + ((m.z - from.z) * i) / n;
      if (walking ? !this.fits(x, z, true) : !this.floor(x, z)) return false;
    }
    return true;
  }
  get respawn() {
    return { x: this.start.x, z: this.start.z, yaw: this.initialYaw };
  }
  path(to: Point) {
    if (!this.floor(to.x, to.z)) return [];
    // Map, ground and destination taps are live while the pilgrim wakes.
    // Build their path from the lamp where walking will actually begin.
    const origin = this.asleep > 0 ? this.respawn : this,
      from = this.index(origin.x, origin.z),
      end = this.index(to.x, to.z);
    const queue = [from],
      prev = new Map([[from, -1]]);
    for (let i = 0; i < queue.length && !prev.has(end); i++) {
      const a = queue[i];
      for (const k of [a - this.width, a + 1, a - 1, a + this.width]) {
        if (prev.has(k)) continue;
        // Fixed supplies in outdoor chapters can sit in the middle of a tile.
        // Approach one when selected, but never steer through it on the way elsewhere.
        const row = Math.floor(k / this.width), col = k % this.width;
        if (k !== end && (this.map[row]?.[col] === "V" || this.map[row]?.[col] === "H") &&
            this.marks.some(m => m.index === k && !m.done && breakable(m))) continue;
        if (this.floor(col * tile, row * tile)) {
          queue.push(k);
          prev.set(k, a);
        }
      }
    }
    if (!prev.has(end)) return [];
    const steps: Point[] = [];
    for (let k = end; k !== -1; k = prev.get(k)!)
      steps.unshift({ x: (k % this.width) * tile, z: Math.floor(k / this.width) * tile });
    if (steps.length === 1) steps[0] = to;
    return steps;
  }
  travel(to: Point) {
    if (this.foe) return false;
    // Re-planning every time the same pin is tapped sends a walker who is
    // halfway out of a cell back to its center. A new destination still wins.
    if(this.target.length && this.picked && !this.picked.done &&
       this.picked.index===this.index(to.x,to.z))return true;
    const steps = this.path(to);
    if (!steps.length) return false;
    if (steps.length > 1 && (this.asleep > 0 || dist(this, steps[0]) < 0.62)) steps.shift();
    this.target = steps;
    const m = this.marks.find((item) => !item.done && item.index === this.index(to.x, to.z));
    this.picked = m && !mobile(m) && m.kind !== "S" ? m : undefined;
    this.steer = 0;
    return true;
  }
  turn(dx: number, dy: number, g: Game) {
    this.target = [];
    this.picked = undefined;
    this.yaw -= dx;
    this.steer = this.foe ? 0.42 : 1.7;
    g.tilt = clamp(g.tilt + dy, -0.62, 0.57);
  }
  act(g: Game) {
    const foe = this.foe;
    if (foe) {
      if (dist(this, foe) > 3.62 || !this.visible(foe)) return;
      // A broad melee arc leaves room for a thumb to drift. Turning away
      // deliberately should never hit an enemy behind the pilgrim.
      if (Math.abs(wrap(heading(this, foe) - this.yaw)) > 1.2) return;
      const answered = this.riposte && (this.blocked > 0 || (g.move === "slash" && g.returningTo === foe));
      if (this.armored && !answered) {
        g.signal("armor");
        g.audio.fx("metal", 0.73);
        g.burst = { x: foe.x, y: 1.15, z: foe.z, color: 0x58daff, wood: false };
        g.shake = 0.08;
        if (g.text !== this.defend && this.enemyTime >= 1.12) g.cue(this.defend);
        return;
      }
      const counter = (g.trip?.chapter===1?3:2) + Number(!!g.fair?.strong) + Number(g.hollow?.companion==="f") + Number(!!g.hollow?.resonance);
      const damage = Math.min(this.life, g.ravine?.kindled ? 3 : Number(g.company.edge>0)+(answered ? counter : 1));
      if(g.company.edge>0)g.company.edge--;
      this.riposte = false;
      if (g.trip?.chapter===1 && answered) {
        g.returningTo=undefined;
        g.audio.fx("wind",.65);
      }
      this.life -= damage;
      g.castle?.afterBlow(g, damage);
      g.signal("hit", damage);
      this.foeHit = 0.24;
      g.burst = { x: foe.x, y: 1, z: foe.z, color: g.trip?.chapter===1&&answered?0x78ffff:0xffcc55, wood: false };
      g.freeze = 0.045;
      g.shake = 0.16;
      g.audio.fx(foe.kind === "M" ? "squish" : "thud", 0.91, -1);
      if (this.life <= 0) {
        g.consumeGuard();
        foe.done = true;
        g.company.defeat(g);
        g.errands.find(g);
        if(g.hollow?.orchard&&this.marks.filter(m=>m.done&&mobile(m)).length%2===0)g.heal();
        this.foe = undefined;
        this.cooldown = 0.74;
        this.victory = 0.52;
        g.audio.fx("shatter", 0.63);
        g.cue(L.nice);
      } else if (this.armored && g.text !== this.defend) g.cue(this.defend);
      g.changed++;
      return;
    }
    const item = this.close;
    if (!item || this.cooldown > 0 || !this.visible(item)) return;
    const k = item.kind;
    // A heart picked up on a bend is a detour, not the end of a guided walk.
    if (item === this.picked || (k !== "C" && !breakable(item))) {
      this.target = [];
      this.picked = undefined;
    }
    if (breakable(item)) {
      item.done = true;
      g.errands.find(g);
      g.burst = {
        x: item.x,
        y: 0.73,
        z: item.z,
        color: k === "H" ? 0xffbe51 : g.castle ? 0xd67b50 : 0x73edff,
        wood: true,
        pottery: k === "V",
      };
      g.audio.fx(k === "H" ? "woodbig" : "shatter", 0.96, k === "H" ? -2 : 3);
      g.freeze = 0.062;
      g.shake = 0.15;
      if (!g.castle?.isPart(item)) {
        const healed = g.heal();
        if (g.stars < 3 && lights(g,this).includes(item)) {
          g.stars++;
          g.burst.color = 0xffd452;
          g.signal("star", Number(healed));
          g.audio.fx("sparkle", .84, g.stars * 2);
        } else if (healed) g.cue(L.nice);
      }
      this.cooldown = 0.67;
      return;
    }
    if (k === "D") {
      if (this.hasKey) this.leave(g);
      else {
        g.cue(this.goal);
        g.audio.fx("lock");
      }
      return;
    }
    if (k === "U") {
      this.pending = item;
      g.ask("fetch");
      return;
    }
    if (k === "C") {
      g.bonus++;
      g.hp++;
      g.signal("heart", 1);
      g.cue(L.nice);
      g.audio.fx("power");
    } else if ((!this.carrying && !this.delivered) || k !== this.destination) {
      g.cue(this.goal);
      g.audio.fx("wrong");
      this.cooldown = 0.85;
      return;
    } else {
      this.carrying = false;
      this.delivered = true;
      if (this.count + 1 === this.need) {
        this.pending = item;
        g.ask("riddle");
        return;
      }
      this.count++;
      g.audio.fx(k === "T" ? "fire" : "key", 0.96, this.count);
      g.cue(L.nice);
    }
    this.complete(item, g);
    this.cooldown = 1.2;
  }
  accept(g: Game) {
    const item = this.pending!;
    this.pending = undefined;
    this.complete(item, g);
    if (item.kind === "U") {
      this.carrying = true;
      this.cooldown = 0.34;
      g.cue(this.instruction);
    } else {
      this.count++;
      this.earned = true;
      if (this.level === 1) for (const m of this.marks) if (m.kind === "K" || m.kind === "R") m.done = true;
      this.cooldown = 1.94;
      g.cue(P.earned);
      g.audio.fx("gate", 0.81, 0, 0.38);
      if (item.kind === "T") g.audio.fx("fire");
    }
  }
  private complete(item: Mark, g: Game) {
    item.done = true;
    g.burst = { x: item.x, z: item.z, y: 1.35, color: 0x72faff, wood: false };
    g.changed++;
  }
  private leave(g: Game) {
    if (this.exitTime) return;
    if (!this.unlocked) {
      if (this.hasKey) {
        this.target = [];
        this.picked = undefined;
        g.inspectSeal();
      }
      return;
    }
    this.exitTime = 0.001;
    g.flash = 0.22;
    g.audio.fx("warp", 0.91);
    g.cue(L.victory);
  }
  private awake(g: Game, m: Mark) {
    this.foe = m;
    this.life = this.max = g.dream ? (m.kind==="B"?3:m.kind==="X"?5:m.kind==="M"?4:g.dream.count>=8?6:4) : g.castle ? g.castle.endurance(m) : m.kind === "B" ? 2 : m.kind==="X" ? 4 : m.kind === "G" ? 4 : 3;
    this.aimed=undefined;
    if(g.trip?.chapter===1) {
      // A fast bat can be turned in two swings after a parry. Heavier
      // opponents can survive that trade. The bell still disables turrets.
      this.max=this.life=m.kind==="B"?4:m.kind==="G"?6:m.kind==="F"?3:5
    }
    if(g.company.trap){this.max+=2;this.life=this.max;}
    this.foeHit = this.enemyTime = this.blocked = this.steer = 0;
    this.hit = this.riposte = false;
    g.tilt = 0;
    if (this.armored) g.cue(this.defend);
    else g.cue(L.warning, true);
    g.audio.fx(m.kind === "B" ? "flap" : "growl", 0.61, 4);
  }
  private combat(g: Game, m: Mark, dt: number) {
    const d = dist(this, m);
    this.foeHit = Math.max(0, this.foeHit - dt);
    const ranged=g.ravine?.disguised && !this.hit && this.blocked<=0;
    if (m.kind !== "F" && d > 2.36 && !ranged) {
      const step = Math.min((d - 2.36) / d, (dt * (m.kind === "B" ? 4.1 : 3.19)) / d);
      m.x += (this.x - m.x) * step;
      m.z += (this.z - m.z) * step;
    }
    if (!g.aiming && this.steer <= 0) this.yaw += wrap(heading(this, m) - this.yaw) * (1 - Math.exp(-dt * 10));
    if (d > 3.69 && m.kind !== "F" && !ranged) return;
    // Keep the warning window readable even when a wounded spider speeds up.
    let speed = 1;
    if (g.trip) speed=m.kind==="B"?1.18:m.kind==="M"?(this.life===1?1.23:.82):m.kind==="G"?(this.armored?.86:1.06):.94
    else if (g.castle) speed = g.castle.tempo;
    else if (g.ravine) speed = m.kind==="X" ? .85 : m.kind==="B" ? 1.03 : g.ravine.feint ? .9 : 1.17;
    else if (g.fair) speed = m.kind==="B" ? 1.18 : m.kind==="X" ? (this.life<3 ? 1.15 : .84) : m.kind==="M" ? .89 : 1.03;
    else if (g.hollow) speed = m.kind==="B" ? 1.17 : m.kind==="X" ? .86 : m.kind==="M" ? .94 : 1.06;
    else if (g.harbor) speed = m.kind==="B" ? 1.14 : m.kind==="X" ? (this.life<=2 ? 1.16 : .84) : m.kind==="M" ? .9 : 1;
    const city=g.trip?.chapter===1;
    if(city) {
      // Different approaches, consistent readable warnings. The spider
      // crouches, the bat circles, and the slime rushes at low health.
      const approach = m.kind==="B"?1.27:m.kind==="M"?(this.life<=2?1.44:.87):m.kind==="X"?.78:this.armored?1.32:1.03
      speed=this.enemyTime<1.12?approach:this.hit?(this.riposte?.75:1.23):1;
    }
    dt*=speed;
    this.enemyTime += dt;
    if(city&&!this.hit && this.enemyTime>=1.12 && !this.aimed) this.aimed={x:this.x,z:this.z};
    if (!this.hit && this.enemyTime >= 2.18) {
      this.hit = true;
      const leapt = (m.kind === "M" || m.kind === "X" || m.kind === "B") && g.move === "jump";
      if (g.consumeGuard() || leapt || (city && this.clearOfBlow) || g.ravine?.absorb() || this.route?.absorb() || g.company.absorb()) {
        this.blocked = 2.14;
        this.riposte = true;
        g.signal("block");
        this.foeHit = 0.28;
        g.burst = { x: m.x, y: 1.42, z: m.z, color: 0x77faff, wood: false };
        g.parry = 0.29;
        g.shake = 0.18;
        g.audio.fx("block", 1);
      } else {
        g.hp--;
        g.hurt = 0.43;
        g.shake = 0.22;
        g.audio.fx("ouch");
        if (!g.hp) {
          this.asleep = 1.46;
          this.foe = undefined;
          this.target = [];
          this.picked = undefined;
          g.guard = false;
          g.cue(L.again);
          return;
        }
      }
      g.changed++;
    }
    if (this.enemyTime >= 3.38) {
      this.enemyTime = 0;
      this.aimed=undefined;
      this.hit = false;
    }
    if (this.enemyTime >= 1.12 && this.enemyTime - dt < 1.12)
      g.audio.fx(m.kind === "F" ? "fire" : "swoop", 0.74);
    if (this.armored || (this.enemyTime >= 1.12 && !this.hit)) {
      if (g.text !== this.defend) g.cue(this.defend);
    } else if (this.hit && g.text !== this.request) g.cue(this.request);
    else if (this.enemyTime < 1.12 && this.blocked > 0 && g.text !== L.hit) g.cue(L.hit);
  }
  tick(g: Game, dt: number) {
    this.clock += dt;
    this.cooldown -= dt;
    this.blocked -= dt;
    if(this.riposte && this.blocked<=0 && !(g.move==="slash" && g.returningTo===this.foe))
      this.riposte=false;
    this.steer -= dt;
    this.victory -= dt;
    if (this.exitTime) {
      this.exitTime += dt;
      if (this.exitTime > 0.81) g.leaveVault();
      return;
    }
    if (this.asleep > 0) {
      this.asleep -= dt;
      if (this.asleep <= 0) {
        const at = this.respawn;
        this.x = at.x;
        this.z = at.z;
        this.yaw = at.yaw;
        g.hp = g.skills.lives + g.bonus;
        g.flash = 0.22;
        g.cue(g.field?.cue??this.goal);
        g.changed++;
      }
      return;
    }
    if (this.foe) {
      this.combat(g, this.foe, dt);
      if (this.asleep > 0) return;
    } else if (this.cooldown <= 0) {
      for (const m of this.marks) {
        if (
          m.done ||
          !mobile(m) ||
          dist(this, m) > (m.kind === "F" ? 3.43 : 6.65) ||
          !this.visible(m, this, m.kind !== "F")
        )
          continue;
        this.awake(g, m);
        break;
      }
      // An entrance heart should never silence the route instruction.
      const field=g.field&&!g.ravine?.ambush&&!(g.dream&&this.clock<2.7&&!this.target.length&&!g.field?.packed)?g.field:undefined;
      const cue=field?.cue??this.request;
      const intro=g.audio.dialogueBusy||(field&&this.clock<2.4&&!field.packed&&g.text&&g.audio.busy)||g.dream?.speaking;
      if (!this.foe && !intro && g.text !== cue && (field||!(this.clock < 2.6 && breakable(this.close)))){
        if(field&&field.announced===cue){g.text=cue;g.speaker="";g.changed++}
        else {if(field)field.announced=cue;g.cue(cue)}
      }
    }
    const focus = this.foe ?? this.picked;
    let remaining=Infinity;
    let f = -g.dz,
      r = g.dx;
    if (f || r) {
      this.target = [];
      this.picked = undefined;
    }
    // Finish opening a bonus chest before the new route takes us out of reach.
    const opening = g.move === "slash" && this.close?.kind === "C";
    if (!this.foe && !opening && this.target.length) {
      const to = this.target[0],
        d = dist(this, to);
      // Two stops can be just one tile apart. Walk past the midpoint
      // before releasing a guided target, so the closer item cannot steal it.
      const arrive = this.picked && this.target.length === 1 && dist(this, this.picked) < 2.92 &&
        !this.marks.some(m=>!m.done && m!==this.picked && !mobile(m) && dist(this,m)<=dist(this,this.picked!));
      if (arrive && breakable(this.picked)) this.yaw = heading(this, this.picked!);
      if (arrive || d < 0.16) {
        this.target.shift();
        if (!this.target.length) {
          this.picked = undefined;
          g.changed++;
        }
      } else {
        remaining=d;
        const yaw = heading(this, to);
        this.yaw += wrap(yaw - this.yaw) * (1 - Math.exp(-dt * 9));
        const a = wrap(yaw - this.yaw);
        f = Math.cos(a);
        r = -Math.sin(a);
      }
    } else if (
      !this.foe &&
      !g.aiming &&
      this.steer <= 0 &&
      !g.trip && !g.fair?.looking &&
      !g.ravine &&
      this.close &&
      !this.target.length &&
      !f &&
      !r &&
      dist(this, this.close) > 0.36
    ) {
      this.yaw += wrap(heading(this, this.close) - this.yaw) * (1 - Math.exp(-dt * 8));
    }
    if (!g.aiming && this.steer < 0 && (this.foe || this.target.length || this.close))
      g.tilt *= Math.exp(-dt * 3);
    if (this.foe?.kind === "F" && dist(this, this.foe) > 3.01 && !r && !f) f = 0.72;
    this.stride=(this.route||g.trip)&&!this.foe&&!g.guard&&!g.ravine?.ambush&&(f||r||this.target.length)?this.stride+dt:0;
    const pace=1+Math.min(1,Math.max(0,this.stride-1.1))*(this.target.length?.61:.4);
    const d = Math.min(remaining, (dt * pace * (g.city?.paceFactor??1) * (g.ravine?.speed??(g.company.haste>0?1.24:1)) * (g.guard ? 1.92 : (g.hollow?.current||g.fair?.bought("f"))&&!this.foe?4.16:3.58) * (1 + 0.42 * (1 - g.skills.slow))) / Math.max(1, Math.hypot(f, r)));
    const dx = (r * Math.cos(this.yaw) - f * Math.sin(this.yaw)) * d,
      dz = (-f * Math.cos(this.yaw) - r * Math.sin(this.yaw)) * d;
    // Keep the enemy in sight while the player sidesteps. Avoid pulling a
    // stationary tower around a corner, or walking into a creature's mesh.
    const can = (x: number, z: number) => {
      if (!this.fits(x, z)||g.city?.solid(x,z)) return false;
      for (const m of this.marks) {
        if (m.done || !breakable(m) || Math.abs(m.x - x) > 1 || Math.abs(m.z - z) > 1) continue;
        if (Math.hypot(m.x - x, m.z - z) < (m.kind === "H" ? 0.86 : 0.72)) return false;
      }
      // A player walking by hand should be able to sidestep a puzzle,
      // without passing through the centre of its vase or pedestal.
      const piece=g.field;
      if(piece&&!this.foe&&!this.target.length){
        const at=piece.target;
        const distance=Math.hypot(at.x-x,at.z-z);
        if(distance<1.15&&distance<dist(at,this))return false;
      }
      if (!focus) return true;
      const position = { x, z },
        next = dist(focus, position),
        before = dist(focus, this);
      if (next < (this.foe ? 1.86 : 1.24) && next <= before) return false;
      if (!this.foe) return true;
      return next <= Math.max(before, 3.48) && this.visible(focus, position, focus.kind !== "F");
    };
    if (can(this.x + dx, this.z)) this.x += dx;
    if (can(this.x, this.z + dz)) this.z += dz;
    const near=!!g.field?.near;
    if(this.nearPiece!==near){this.nearPiece=near;g.changed++}
    g.walk = !!(f || r);
    if (g.walk && g.stepClock <= 0) {
      g.stepClock = 0.34;
      g.audio.fx(this.level === 2 ? "stepwood" : "stepstone", 0.46);
    }
    const cell = this.index(this.x, this.z);
    if (!this.visited.has(cell)) {
      this.visited.add(cell);
      // Optional loot appears on the map only after the player spots its room.
      for (const item of this.marks) {
        if ((item.kind === "C" || breakable(item)) && dist(this, item) < tile * 2.6 && this.visible(item))
          this.found.add(item.index);
      }
      g.changed++;
    }
    if (this.doorReady && !this.foe && this.cooldown <= 0) this.leave(g);
  }
}
