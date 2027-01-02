import { Vault, tile, heading, type Point, type Mark, breakable } from "./vault";
import { visitorVoice } from "./peregrinas";
import { K } from "./castleLines";
import { N } from "./ravineLines";
import { story } from "./stories";
import { crossing as L } from "../spoken";
import { grade, type Lesson } from "./lesson";
import type { Game } from "./game";

export const sections = 15,
  run = 24,
  middle = 12,
  origin = sections * run + 3;
export const startRow = (i: number) => origin - i * run;
export const reach = (p: Point, m: Point) => Math.hypot(p.x - m.x, p.z - m.z);
export const bend = (i: number) => [3, -4, 5, -3, -5, 4, -3, 4, 5, -4, 3, -5, 4, -3, 4][i];
export const visitors: Record<
  string,
  {
    face: string;
    call: string;
    reply: string;
    cost: number;
    icon: "heart" | "shield" | "bridge" | "diamond" | "blade" | "walk";
  }
> = {
  d: { face: "mujer", call: "Mi esposo duerme. Por tres monedas te muestro un atajo.", reply: "¡Ja, ja! Ahora sí te va a encontrar.", cost: 3, icon: "bridge" },
  a: { face: "guardia", call: K.rescue, reply: story.reinforce, cost: 2, icon: "shield" },
  y: { face: "esperanza", call: "Dame una moneda y lo distraigo.", reply: story.stand, cost: 1, icon: "walk" },
  r: { face: "mama", call: "Tengo pan. ¿Me das una moneda para los cautivos?", reply: story.heart, cost: 1, icon: "heart" },
  m: { face: "mundano", call: N.toll, reply: N.thief, cost: 3, icon: "bridge" },
  p: { face: "pasion", call: N.greed, reply: N.mean, cost: 1, icon: "diamond" },
  h: { face: "hipocresia", call: N.gift, reply: N.lie, cost: 2, icon: "shield" },
  n: { face: "obstinado", call: story.stubborn, reply: story.joker, cost: 0, icon: "walk" },
  e: { face: "esperanza", call: story.friend, reply: story.heart, cost: 0, icon: "heart" },
  c: { face: "caridad", call: story.gift, reply: story.reinforce, cost: 0, icon: "shield" },
};
export const host = (m?: Mark) => m && visitors[m.kind];
export const names9: Record<string, string> = {
  d:"Desconfianza", a:"Gran Corazón", y:"Esperanza", r:"Cristiana",
  m: N.crook,
  h: N.mask,
  n: N.timid,
  p: "Pasión",
  e: "Esperanza",
  c: "Caridad",
  w: "Vigilante",
};
visitors.w = { face: "vigilante", call: N.offer, reply: story.heart, cost: 3, icon: "heart" };
const cells = "mpewcnhmnepwhcm";
export const powerOf = (w: string) =>
  /pan|manzana|botella|taza|olla|flor/.test(w)
    ? ("heart" as const)
    : /escudo|corona|anillo/.test(w)
      ? ("shield" as const)
      : /espada|martillo|fuego/.test(w)
        ? ("flame" as const)
        : /reloj|rueda/.test(w)
          ? ("walk" as const)
          : /llave|moneda|caja/.test(w)
            ? ("key" as const)
            : ("bulb" as const);
export const danger = "GBXM";
const tools = "RJKHLVW";
export const switches = [3, 6, 10, 13];
// Every row is a real stretch of road. A ledge on the far side of the
// fork can be a through route, a blind passage, or a sealed place of refuge.
export function ravinePlan() {
  const grid = Array.from({ length: origin + 2 }, () => Array<string>(25).fill("#"));
  for (let i = 0; i < sections; i++) {
    const z = startRow(i),
      b = bend(i),
      s = Math.sign(b);
    const put = (x: number, d: number, k = ".") => (grid[z - d][middle + x] = k);
    const row = (d: number, a: number, c: number) => {
      for (let x = Math.min(a, c); x <= Math.max(a, c); x++) put(x, d);
    };
    for (let d = 0; d < run; d++) put(d > 5 && d < 11 ? b : 0, d);
    row(5, 0, b);
    row(11, 0, b);
    const hidden = [0, 2, 4, 7, 9, 12].includes(i);
    const refuge = i === 4 || i === 12;
    const loop = (i % 3 === 1 || i === 11 || i === 14) && !hidden;
    // Across the high bog the trail folds round a second spur. In the
    // ruined abbey the player can go through the cloister or round it.
    if (i === 2 || i === 5 || i === 8 || i === 11 || i === 13) {
      put(b, 7, "#");
      row(6, b, b + 2 * s);
      row(8, b, b + 2 * s);
      put(b + 2 * s, 7);
    }
    if (i === 3 || i === 6 || i === 10 || i === 14) {
      row(7, b, b - 2 * s);
      row(10, b, b - 2 * s);
      put(b - 2 * s, 8);
      put(b - 2 * s, 9);
      put(b - s, 7, "L");
    }
    if (i === 5 || i === 9 || i === 13) {
      row(3, s, 3 * s);
      put(3 * s, 3, "K");
      put(3 * s, 4, "V");
    }
    row(5, 0, -5 * s);
    if (hidden) {
      put(-2 * s, 5, "W");
      put(-3 * s, 5, "~");
    }
    if (loop) row(11, -5 * s, 0);
    for (let d = 6; d <= (loop ? 11 : 9); d++) put(-5 * s, d);
    if (refuge) {
      for (let d = 6; d <= 13; d++) row(d, -5 * s, -10 * s);
      put(-8 * s, 8, "B");
      put(-9 * s, 12, "X");
      put(-10 * s, 9, "V");
      put(-8 * s, 6, "K");
      put(-9 * s, 7, "L");
      put(-6 * s, 12, "H");
    }
    if (hidden) {
      put(-5 * s, 9, "Z");
      put(-4 * s, 5, "Z");
    } else put(-5 * s, 9, i % 2 ? "V" : "H");
    if (loop) put(-5 * s, 7, "G");
    // Quiet crossroads, a false turn, and the last stretch under the lamps.
    row(4, 0, -s);
    put(-s, 4, cells[i]);
    put(b, 8, "GBXBXGGBXBXGBXG"[i]);
    if (i % 2 === 1 || i === 14 || i === 12) put(0, 2, "XGB"[i % 3]);
    row(12, 0, s);
    put(s, 12, "HRVK"[i % 4]);
    row(3, 0, s);
    put(s, 3, i % 3 ? "L" : "J");
    if (i % 3 !== 0 && i !== 7) put(0, 13, "T");
    for (let d = 15; d <= 18; d++) row(d, -1, 1);
    put(0, 17, "A");
    put(0, 19, "=");
    // A stretch of exposed bridge below each portcullis. The recesses
    // let a traveler stock up before the harder sentries on the next bank.
    if (i % 2 === 0) {
      row(22, 0, s);
      put(s, 22, i % 4 === 0 ? "R" : "V");
    }
    if (i === 5 || i === 10 || i === 14) {
      row(21, 0, -s);
      put(-s, 21, "L");
    }
  }
  grid[origin][middle] = "S";
  grid[3][middle] = ".";
  grid[2][middle] = "D";
  return grid.map((r) => r.join(""));
}
const clamped = (n: number, max: number) => (Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0);
const road = ravinePlan();
const state = (n: number) => [5, 1, 2, 4][switches.indexOf(n)] ?? 7;
export const toggle = (n: number, i: number) => n ^ [3, 7, 6][i];
export function helpLamp(n: number) {
  for (const k of [1, 0, 2]) if (toggle(n, k) === 7) return k;
  for (const k of [0, 2, 1]) if ([0, 1, 2].some((j) => toggle(toggle(n, k), j) === 7)) return k;
  return 1;
}
export class Ravine extends Vault {
  coins = 0;
  miss = false;
  assisted = false;
  lights = 7;
  scored = false;
  trade?: Mark;
  frost = 0;
  whisper = 0;
  hintTime = 0;
  charged = false;
  ward = false;
  kindled = false;
  haste = 0;
  get power() {
    return powerOf(this.lastWord);
  }
  get speed(): number {
    return this.haste > 0 ? 1.24 : 1;
  }
  invoke(g: Game) {
    if (!this.charged || g.suspended || this.asleep > 0 || this.trade || this.exitTime) return;
    this.charged = false;
    g.audio.say(this.lastWord);
    g.audio.fx("power", 0.88);
    if (this.power === "heart") {
      g.heal();
      this.ward = true;
    }
    if (this.power === "shield") {
      this.ward = true;
      g.blessing = true;
    }
    if (this.power === "walk") {
      this.haste = 18;
      this.frost = 0;
    }
    if (this.power === "flame") this.kindled = true;
    if (this.power === "key") {
      const wall = this.walls.filter((w) => !w.done && this.area(w) >= this.sector).pop();
      if (wall) {
        wall.done = true;
        this.hintTime = 35;
        g.audio.fx("boombig", 0.58);
      } else {
        this.coins += 3;
        this.ward = true;
      }
    }
    if (this.power === "bulb") {
      this.hintTime = 45;
      this.frost = 0;
      this.ward = true;
    }
    const at = this.foe ?? { x: this.x - Math.sin(this.yaw) * 2.8, z: this.z - Math.cos(this.yaw) * 2.8 };
    g.burst = { x: at.x, z: at.z, y: 1.1, color: this.kindled ? 0xff5823 : 0x56faff, wood: false };
    g.changed++;
    g.checkpoint?.();
  }
  absorb() {
    if (!this.ward) return false;
    this.ward = false;
    return true;
  }
  hidden(x: number, z: number) {
    if (this.hintTime > 0) return false;
    const wall = this.walls.find((w) => this.area(w) === this.area({ x, z }));
    return !!wall && !wall.done && (x - wall.x) * (wall.x - this.start.x) > 0;
  }
  lastWord = "";
  pulse = 0;
  lastTap = -1;
  private rim = 0;
  private spoken = -1;
  private threat?: Mark;
  private dangerTime = 0;
  private tone = 0;
  private readonly gates: Mark[];
  private readonly walls: Mark[];
  readonly stages: Lesson["rounds"];
  readonly routeMarks: Mark[][];
  constructor(flip: boolean, lesson: Pick<Lesson, "rounds" | "tasks">, layout=road, areas=sections) {
    super(1, false, flip, layout, areas);
    this.stages = [...lesson.rounds.slice(0, 4), ...lesson.tasks];
    this.gates = this.marks.filter((m) => m.kind === "A").reverse();
    this.walls = this.marks.filter((m) => m.kind === "W");
    this.routeMarks = Array.from({ length: areas }, (_, i) =>
      this.marks.filter((m) => this.area(m) === i),
    );
  }
  area(m: Point) {
    return Math.min(sections - 1, Math.max(0, Math.floor((origin + 0.5 - m.z / tile) / run)));
  }
  row(i:number){return startRow(i)}
  get sector() {
    return this.area(this);
  }
  get gate() {
    return this.gates[this.count] ?? this.exit;
  }
  get atFire() {
    return !this.route?.active && this.count < this.need && reach(this, this.gate) < 10.5 && this.visible(this.gate);
  }
  configuration(n:number){return state(n)}
  get puzzle() {
    return this.atFire && this.scored;
  }
  get board() {
    return this.stages[this.count];
  }
  get pick() {
    return this.puzzle ? helpLamp(this.lights) : (this.board?.choices.indexOf(this.board.word) ?? -1);
  }
  get secrets() {
    return this.marks.filter((m) => m.done && m.kind === "Z").length;
  }
  get feint() {
    return this.foe?.kind === "G" && this.foe.index % 3 !== 1;
  }
  get disguised() {
    return !this.kindled && (this.foe?.kind === "B" || this.feint);
  }
  get armored() {
    return !this.kindled && this.blocked <= 0 && (this.foe?.kind === "X" || this.disguised);
  }
  get jumpWindow() {
    return Math.max(0.82, this.dangerTime + 0.37);
  }
  get ambush() {
    return !!this.threat && !this.threat.done;
  }
  get objective() {
    return this.hasKey ? "D" : "A";
  }
  get goal(): string {
    return this.hasKey ? L.door : this.atFire ? (this.puzzle ? N.lamps : this.board.word.es) : "";
  }
  get request(): string {
    if (this.foe) return this.armored || (this.enemyTime > 1.12 && !this.hit) ? this.defend : L.hit;
    if (this.trade) return visitors[this.trade.kind].call;
    if (this.ambush) return L.jump;
    if (this.clock < 2.4 && this.count === 0 && !this.target.length && !this.close) return N.guide;
    if (this.atFire) return this.goal;
    const m = this.close;
    if (m && host(m)) return visitors[m.kind].call;
    if (m?.kind === "W") return story.wall;
    if (m && tools.includes(m.kind)) return m.kind === "L" ? N.lamps : m.kind === "H" ? L.break : L.hit;
    return this.goal;
  }
  get respawn() {
    return { x: this.start.x, z: startRow(this.count) * tile, yaw: 0 };
  }
  get close() {
    if (this.trade) return this.trade;
    let nearest: Mark | undefined,
      limit = 3.65;
    for (const m of this.routeMarks[this.sector]) {
      if (m.done || m.kind === "S" || m.kind === "T" || danger.includes(m.kind) || m.kind === "A") continue;
      const d = reach(this, m);
      if (d >= limit || (!this.picked && this.target.length) || !this.visible(m)) continue;
      if (this.picked !== m && m.kind !== "D" && d > 1.15 && Math.cos(heading(this, m) - this.yaw) < 0.25)
        continue;
      nearest = m;
      limit = d;
    }
    return nearest;
  }
  floor(x: number, z: number): boolean {
    if (!super.floor(x, z)) return false;
    const j = Math.round(z / tile),
      k = this.map[j][Math.round(x / tile)];
    if (k === "=") return this.area({ x, z }) < this.count;
    if (k === "~") return !!this.walls?.find((m) => Math.abs(m.z - z) < tile * 0.51 && m.done);
    return true;
  }
  get overlook() {
    if (this.sector !== 7 || this.foe || this.steer > 0 || !this.target.length) return 0;
    const pos = (startRow(7) - this.z / tile - 11.56) / 3.03;
    return pos <= 0 || pos >= 1 ? 0 : Math.sin(Math.PI * pos) ** 2;
  }
  get doorReady() {
    return this.hasKey && reach(this, this.exit) < 2.95;
  }
  // A destination is a safe standing point, not the correct object.
  guide(g: Game) {
    if (this.foe || this.trade || this.asleep > 0 || g.suspended) return;
    if (this.atFire) {
      if (reach(this, this.gate) < 5.8 || Math.abs(this.x - this.gate.x) > 1.46) {
        if (this.travel({ x: this.gate.x, z: this.gate.z + tile * 1.48 })) {
          this.target[this.target.length - 1].z = this.gate.z + tile * 1.45;
          this.picked = undefined;
        }
        g.changed++;
        return;
      }
      this.assisted = true;
      this.hintTime = 6;
      this.yaw = 0;
      this.steer = 1;
      g.tilt = 0.08;
      this.target = [];
      this.picked = undefined;
      g.cue(this.goal);
      g.changed++;
      return;
    }
    const p = this.gate;
    if (this.target.length && !this.picked) return;
    if (this.travel({ x: p.x, z: p.z + (this.hasKey ? 0 : tile * 1.48) })) {
      if (!this.hasKey && this.target.length) this.target[this.target.length - 1].z = p.z + tile * 1.45;
      this.picked = undefined;
      // Footprints carry the route. Reserve the narrator for encounters and words.
      this.cooldown = 1;
      g.changed++;
    }
  }
  point(i: number) {
    const offset = 2.04 * (i - 1);
    return { x: this.gate.x + offset, z: this.gate.z + (i === 1 ? -0.83 : 0.52) };
  }
  learn(g: Game, i: number) {
    if (
      i < 0 ||
      i > 2 ||
      this.trade ||
      this.foe ||
      !this.atFire ||
      this.cooldown > 0.04 ||
      this.asleep > 0 ||
      g.suspended
    )
      return;
    const p = this.point(i);
    this.lastTap = i;
    this.pulse = 0.55;
    const fx = (color: number) => {
      g.burst = { x: p.x, y: 1.28, z: p.z, color, wood: false };
      g.changed++;
    };
    this.target = [];
    this.picked = undefined;
    this.cooldown = 0.42;
    this.hintTime = 0;
    if (this.scored) {
      if(g.river)g.river.turnLamp(g,i);else if(g.dream)g.dream.turnLamp(g,i);else this.lights = toggle(this.lights, i);
      if(g.level!==11&&g.level!==12)g.audio.fx("chain");
      fx(0xffc35a);
      if (this.lights !== 7) return;
    } else {
      const yes = i === this.pick;
      grade(this.board.word, yes, this.assisted || this.miss);
      if (!yes) {
        this.miss = true;
        this.cooldown = 1.35;
        g.cue(this.board.choices[i].es);
        g.audio.fx("wrong", 0.65);
        fx(0xff4526);
        return;
      }
      this.lastWord = this.board.word.es;
      this.charged = false;
      this.lights = this.configuration(this.count);
      this.scored = true;
      if (this.lights !== 7) {
        g.audio.fx("bell");
        g.cue(g.river?.goal??g.dream?.cue??N.lamps);
        this.cooldown = 0.8;
        fx(0xffeb98);
        return;
      }
    }
    this.gate.done = true;
    // The following checkpoint belongs to the next mechanism.
    if(g.castle)g.castle.code=0;
    this.count++;
    this.coins++;
    this.scored = this.miss = this.assisted = false;
    this.delivered = this.earned = this.count === this.need;
    this.cooldown = 1.86;
    this.pulse = 1.6;
    this.steer = 0;
    this.charged = true;
    if (this.hasKey) {
      // No more wild encounters. Turn the final power into a reserve
      // against Apolión rather than leaving it on the wrong side of the door.
      this.charged = false;
      g.blessing = true;
      g.heal();
    }
    fx(0xffdd78);
    g.audio.fx("gate", 1, -3);
    g.audio.fx("bell", 0.91, 3, 0.32);
    g.cue(this.hasKey ? (g.level>=10||g.trip?L.door:story.valley) : "");
    g.checkpoint?.();
  }
  bargain(g: Game, yes: boolean) {
    const m = this.trade;
    if (!m || g.suspended) return;
    const v = visitors[m.kind];
    if (yes && this.coins < v.cost) {
      g.audio.fx("lock");
      return;
    }
    this.trade = undefined;
    this.cooldown = 2.58;
    if (yes) {
      m.done = true;
      this.coins -= v.cost;
      g.company.enlist(g,v.face);
      g.cue(v.reply, v.cost > 0, "", visitorVoice(v.face));
      if (m.kind === "e" || m.kind === "w") {
        g.heal();
        this.ward = true;
      } else if (m.kind === "c") {
        g.blessing = true;
        g.audio.fx("power");
      } else {
        g.audio.fx("giantlaugh", 0.56, -4);
        this.frost = 4.2;
        if (m.kind === "h") {
          this.ward = false;
          this.hintTime = 0;
        } else if (m.kind === "p") this.frost = 7;
        else if (m.kind === "n" || m.kind === "m") {
          // The "shortcut" always leads to the previous lamp, never through a lock.
          const back = this.respawn;
          this.x = back.x;
          this.z = back.z;
          this.yaw = 0;
        }
      }
    } else g.cue(N.recall);
    g.changed++;
    g.checkpoint?.();
  }
  act(g: Game) {
    if (this.trade || g.suspended || this.asleep > 0) return;
    const foe = this.foe;
    if (foe) {
      super.act(g);
      if (foe.done) {
        this.kindled = false;
        this.coins += foe.kind === "X" ? 3 : 1;
        if (foe.kind !== "G" || this.coins % 2 === 0) g.heal();
        g.audio.fx("coin", 0.74);
        g.changed++;
      }
      return;
    }
    const m = this.close;
    if (!m && this.atFire) {
      const aimed = [0, 1, 2].find((i) => Math.cos(this.yaw - heading(this, this.point(i))) > 0.981);
      if (aimed !== undefined) this.learn(g, aimed);
      return;
    }
    if (!m || this.cooldown > 0) return;
    if (m.kind === "D") {
      super.act(g);
      return;
    }
    this.target = [];
    this.picked = undefined;
    if (host(m)) {
      this.trade = m;
      this.yaw = heading(this, m);
      g.tilt = 0;
      g.dx = g.dz = 0;
      g.walk = false;
      g.cue(visitors[m.kind].call, false, "", visitorVoice(visitors[m.kind].face));
      g.changed++;
      return;
    }
    if (breakable(m)) {
      super.act(g);
      this.coins++;
      g.changed++;
      return;
    }
    m.done = true;
    this.cooldown = 1.21;
    g.burst = { x: m.x, y: 1, z: m.z, color: m.kind === "Z" ? 0x77ffff : 0xffc96a, wood: m.kind !== "Z" };
    g.audio.fx(m.kind === "L" ? "fire" : m.kind === "W" ? "boombig" : "woodbig");
    if (m.kind === "Z") {
      this.coins += 3;
      g.feathers = Math.min(3, Math.ceil(this.secrets / 4));
      g.heal();
      g.cue(story.reinforce);
      g.audio.fx("power");
    } else if (m.kind === "W") {
      g.cue(story.open);
      g.shake = 0.2;
    } else if (m.kind === "L") {
      this.hintTime = 16;
      this.frost = 0;
      g.cue("");
    } else {
      this.coins += 2;
      if(!g.castle?.isPart(m)) g.heal();
      g.audio.fx("coins");
    }
    g.changed++;
  }

  protected wound(g: Game) {
    this.cooldown = 1.15;
    g.audio.fx("ouch");
    g.shake = 0.2;
    g.hurt = 0.42;
    g.hp--;
    g.signal("loss", 1);
    if (g.hp <= 0) {
      this.asleep = 1.42;
      g.guard = false;
      g.walk = false;
      this.target = [];
      this.picked = undefined;
      g.cue(L.again);
    }
  }
  tick(g: Game, dt: number) {
    if (this.trade) return;
    const gazing = this.overlook;
    if (this.haste > 0) {
      this.haste = Math.max(0, this.haste - dt);
      if (!this.haste) g.changed++;
    }
    if (this.hintTime > 0 && this.hintTime <= dt) g.changed++;
    const moving = !!(this.target.length || g.dx || g.dz);
    this.pulse = Math.max(0, this.pulse - dt);
    this.hintTime = Math.max(0, this.hintTime - dt);
    this.rim -= dt;
    this.frost = Math.max(0, this.frost - dt);
    this.whisper -= dt;
    this.tone -= dt;
    if (!this.foe && !this.asleep && !this.exitTime) {
      const i = this.sector,
        z = startRow(i) - this.z / tile;
      if (g.level===9 && this.tone <= 0) {
        this.tone = 7.5;
        g.audio.fx(i === 7 ? "fire" : i % 3 === 1 ? "drip" : "wind", 0.44, -3);
      }
      if (g.level===9 && z > 2.3 && z < 10 && this.whisper < 0 && this.spoken !== i && !this.ambush && !g.audio.busy) {
        this.spoken = i;
        this.whisper = 8;
        this.frost = i % 3 === 1 ? 4.2 : 1.2;
        const line =
          i === 7 ? N.ash : i % 4 === 2 ? N.fear : i % 4 === 3 ? N.fog : i % 4 === 1 ? N.toll : N.fork;
        g.audio.murmur?.(line, (this.flip ? -1 : 1) * Math.sign(bend(i)));
        g.audio.fx("wind", 0.49, -6);
        g.audio.fx("thunder", 0.3, -5, 1.5);
        if (i % 2 === 0) g.audio.cry?.();
      }
      const trap = this.routeMarks[i].find(
        (m) => !m.done && m.kind === "T" && reach(this, m) < 7.6 && this.visible(m),
      );
      if (!trap) this.threat = undefined;
      if (trap && this.threat !== trap) {
        this.threat = trap;
        this.dangerTime = 1.39;
        g.cue(L.jump);
        g.audio.fx("chain");
        g.changed++;
      }
      if (trap) {
        this.dangerTime -= dt;
        if (this.dangerTime <= 0) {
          trap.done = true;
          this.threat = undefined;
          g.audio.fx("boom");
          g.burst = { x: trap.x, z: trap.z, y: 0.36, color: 0xff8d28, wood: false };
          if (g.move !== "jump" && reach(this, trap) < 4.75 && !g.consumeGuard() && !this.absorb())
            this.wound(g);
          else {
            g.signal("block");
            this.coins++;
          }
        }
      }
      if (this.atFire && !this.target.length && !g.aiming && this.steer <= 0 && !g.dx && !g.dz) {
        const d = heading(this, this.gate) - this.yaw;
        this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 7));
        g.tilt += (0.072 - g.tilt) * (1 - Math.exp(-dt * 7));
      }
    }
    const before = this.sector,
      near = this.atFire;
    super.tick(g, dt);
    if (gazing < 0.32 && this.overlook >= 0.32) {
      g.audio.fx("boombig", 0.85, -6);
      g.audio.cry?.();
      g.shake = 0.17;
    }
    if (before !== this.sector || near !== this.atFire) g.changed++;
    if (this.asleep > 0 || this.foe || this.exitTime || !moving) return;
    if (g.level===9 && this.rim <= 0 && this.cooldown <= 0 && !this.atFire) {
      // Reeds catch a boot or shale gives way only when pushing off the road.
      const d = g.dx * Math.cos(this.yaw) + g.dz * Math.sin(this.yaw);
      if (Math.abs(d) > 0.57 && !super.floor(this.x + Math.sign(d) * 0.55, this.z)) {
        this.rim = 4.5;
        this.frost = 2.7;
        this.x = Math.round(this.x / tile) * tile;
        g.audio.fx(d > 0 ? "squish" : "fall");
        this.wound(g);
      }
    }
  }
  snapshot() {
    return {
      charged: this.charged,
      ward: this.ward,
      kindled: this.kindled,
      haste: this.haste,
      hintTime: this.hintTime,
      coins: this.coins,
      scored: this.scored,
      lights: this.lights,
      miss: this.miss,
      assisted: this.assisted,
      trade: this.trade ? this.marks.indexOf(this.trade) : -1,
      lastWord: this.lastWord,
    };
  }
  restore(q: ReturnType<Ravine["snapshot"]>) {
    if (
      !q ||
      !Number.isInteger(this.count) ||
      this.count < 0 ||
      this.count > this.need ||
      !Number.isInteger(q.coins) ||
      q.coins < 0 ||
      q.coins > 500 ||
      !Number.isInteger(q.lights) ||
      q.lights < 0 ||
      q.lights > 7 ||
      this.gates.some((m, i) => m.done !== i < this.count) ||
      this.hasKey !== (this.count === this.need) ||
      (q.scored && (this.configuration(this.count)===7 || q.lights === 7)) ||
      (q.trade !== -1 && (!host(this.marks[q.trade]) || this.marks[q.trade].done))
    )
      return false;
    if (
      q.lastWord !== (this.stages[this.count - (q.scored ? 0 : 1)]?.word.es ?? "") ||
      (q.charged && (!this.count || q.scored || this.hasKey))
    )
      return false;
    this.charged = !!q.charged;
    this.ward = !!q.ward;
    this.kindled = !!q.kindled;
    this.haste = clamped(q.haste, 18);
    this.hintTime = clamped(q.hintTime, 45);
    this.coins = q.coins;
    this.lights = q.lights;
    this.scored = q.scored;
    this.lastWord = q.lastWord;
    this.miss = q.miss;
    this.assisted = q.assisted;
    this.trade = this.marks[q.trade];
    return true;
  }
}
