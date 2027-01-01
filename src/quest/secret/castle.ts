import { Ravine, run, middle, visitors } from "./ravine";
import { tile, type Point } from "./vault";
import { K, wards } from "./castleLines";
import { story } from "./stories";
import { crossing as L } from "../spoken";
import type { Game } from "./game";
import type { Lesson } from "./lesson";

// Plan from the cell towards the gate. North is -z in the shared walker.
// Each section has two honest ways around its well. A few bridges lead
// through the rubble to a third path, invisible on an unlit map.
const top = (i: number) => (wards.length - i) * run + 3;
const locks = [0, 5, 9],
  shortcuts = [1, 6, 9, 12, 15];
const plan = () => {
  const grid: string[][] = Array.from({ length: top(0) + 3 }, () => Array(25).fill("#"));
  for (let n = 0; n < wards.length; n++) {
    const sign = n % 3 === 1 ? -1 : 1;
    const put = (x: number, y: number, k = ".") => (grid[top(n) - y][middle + sign * x] = k);
    const room = (a: number, b: number, c: number, d: number) => {
      for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) put(x, y);
    };
    if (n === 0) {
      room(-1, 1, 0, 3);
      room(0, 0, 4, 6);
      room(-1, 1, 7, 10);
      room(0, 0, 11, 16);
      put(0, 0, "S");
      put(-1, 1, "y");
      put(1, 3, "H");
      put(-1, 9, "V");
      put(1, 8, "L");
    } else {
      const side = [4, 6, 3, 5, 7][n % 5];
      room(0, 0, 0, 4);
      room(-side, 3, 4, 4);
      room(-side, -side, 4, 14);
      room(-side, 0, 14, 14);
      room(3, 3, 4, 11);
      room(0, 3, 11, 11);
      room(0, 0, 11, 17);
      if (shortcuts.includes(n)) room(0, 0, 5, 10);
      if (n % 4 === 0) room(-side, 3, 7, 9);
      if (n % 4 === 2) {
        room(-side, -2, 6, 11);
        room(1, 5, 8, 10);
      }
      if (n % 4 === 3) {
        room(-2, 2, 1, 4);
        room(-side, 0, 8, 8);
        room(0, 0, 8, 11);
      }
      if (n % 4 === 1) {
        room(1, 5, 3, 5);
        room(-side, -side + 2, 10, 15);
      }
      room(4, 7, 6, 6);
      room(7, 7, 6, 13);
      room(6, 8, 12, 14);
      if (n % 2) {
        put(5, 6, "W");
        put(6, 6, "~");
      }
      if (n % 5) put(7, 14, "Z");
      put(6, 12, n % 3 ? "H" : "V");
      put(8, 13, n % 3 ? "J" : "R");
      if (n % 3 === 0) {
        room(-side - 2, -side - 1, 10, 10);
        put(-side - 2, 10, "J");
      }
      if (shortcuts.includes(n)) put(0, 5, "+");
      put(3, 8, "GBX"[n % 3]);
      put(-side, 10, "XBG"[n % 3]);
      if (n % 2 === 0) put(0, 15, n % 4 ? "X" : "G");
      if (n > 1) put(2, 4, "T");
      if (n > 3 && n % 3) put(-side, 6, "T");
      put(-1, 4, "L");
      room(-1, -1, 1, 1);
      put(-1, 1, n % 2 ? "H" : "V");
      room(1, 1, 2, 2);
      put(1, 2, n < 10 ? (n % 3 === 0 ? "d" : n % 2 || n < 5 ? "y" : "e") : n % 2 ? "a" : "r");
      room(-side + 1, -side + 1, 12, 12);
      put(-side + 1, 12, "R");
    }
    room(-1, 1, 17, 21);
    room(0, 0, 22, 23);
    put(0, 20, "A");
    put(0, 22, "=");
  }
  for (let j = 2; j <= top(wards.length); j++) grid[j][middle] = ".";
  grid[2][middle] = "D";
  return grid.map((r) => r.join(""));
};
const castleMap = plan();

export class Castle extends Ravine {
  keys = 0;
  private timer = 0;
  private committed = false;
  companion = "" as "" | "r" | "a";
  aid = true;
  private beams = 0;
  get reunion() {
    return this.count === 10 && !this.companion;
  }
  get openPass() {
    return this.beams;
  }
  floor(x: number, z: number) {
    if (!super.floor(x, z)) return false;
    const row = Math.round(z / tile);
    if (this.map[row][Math.round(x / tile)] !== "+") return true;
    return !!(this.beams & (1 << this.area({ x, z })));
  }
  private shine(g: Game, i: number) {
    if (this.beams & (1 << i) || this.map[this.row(i) - 5][middle] !== "+") return;
    this.beams |= 1 << i;
    g.audio.fx("gate", 0.9, -4);
    g.burst = { x: this.start.x, z: (this.row(i) - 5) * tile, y: 1.72, color: 0x67fcff, wood: false };
    this.hintTime = 24;
    this.stunned = 1.65;
    if (this.onWatch) g.consumeGuard();
    this.timer = 0;
    g.changed++;
  }
  invoke(g: Game) {
    if (this.reunion) return;
    const charged = this.charged;
    super.invoke(g);
    if (charged && !this.charged && this.power === "bulb") {
      this.shine(g, Math.max(this.count, this.sector));
      g.checkpoint?.();
    }
  }
  returnWith(g: Game, who: "a" | "r") {
    if (!this.reunion || g.suspended) return;
    this.companion = who;
    this.cooldown = 2.8;
    this.target = [];
    this.picked = undefined;
    g.cue(K.rescue);
    g.audio.fx("bird", 0.83);
    g.changed++;
    g.checkpoint?.();
  }
  assist(g: Game) {
    if (!this.companion || !this.aid || this.trade || g.suspended || this.asleep > 0 || this.exitTime) return;
    this.aid = false;
    if (this.companion === "a") {
      this.kindled = true;
      this.ward = true;
      g.cue(story.reinforce);
    } else {
      g.heal();
      g.heal();
      this.bell = 30;
      g.cue(K.prayer);
    }
    if (this.onWatch) g.consumeGuard();
    this.timer = 0;
    g.audio.fx("power");
    g.changed++;
    g.checkpoint?.();
  }
  private bell = 0;
  private knock = 0;
  private noise = 0;
  private heard = -1;
  private lastStep = -1;
  private stunned = 0;
  hunts = 0;
  dodges = 0;
  constructor(flip: boolean, lesson: Pick<Lesson, "rounds" | "tasks">) {
    super(flip, lesson, castleMap, wards.length);
  }
  row(i: number) {
    return top(i);
  }
  area(m: Point) {
    return Math.max(0, Math.min(wards.length - 1, Math.floor((top(0) + 0.5 - m.z / tile) / run)));
  }
  get respawn() {
    return { x: this.start.x, z: top(this.count) * tile, yaw: 0 };
  }
  get overlook() {
    return 0;
  }
  get depth() {
    return top(this.sector) - this.z / tile;
  }
  get listening() {
    return this.keys < 3 && locks[this.keys] === this.count && this.atFire && !this.foe;
  }
  get onWatch() {
    return this.timer > 0;
  }
  get advance() {
    return this.onWatch ? 1 - this.timer / 4.6 : 0;
  }
  get sheltered() {
    return this.bell > 0 || Math.abs(this.x - this.start.x) > tile * 1.54;
  }
  get quiet() {
    return this.bell > 0;
  }
  get speed() {
    // Let the giant come to the guided walker. A thumb on the stick still
    // cancels the guide and gives the player full movement immediately.
    return this.onWatch && this.target.length && !this.picked ? 0.26 : super.speed;
  }
  get hunter() {
    const X = this.start.x,
      Z = (top(this.sector) - 4) * tile;
    const clearance = 5.2;
    const d = clearance + Math.max(0, 1 - this.advance / 0.68) * 8.5;
    const side = this.x - X,
      gap = this.z - Z;
    if (gap >= d) return { x: X, z: this.z - d };
    // A player steering through the T can cross its center before the
    // slam lands. Step back along the opposite branch, never into a wall.
    const back = Math.sqrt(Math.max(0, clearance ** 2 - gap ** 2));
    return { x: X - (side < 0 ? -1 : 1) * Math.max(0, back - Math.abs(side)), z: Z };
  }
  get goal(): string {
    return this.listening ? (this.keys ? K.key : K.pocket) : super.goal;
  }
  get request(): string {
    if (this.onWatch && !this.committed && !this.foe && !this.ambush)
      return this.sheltered ? K.prayer : L.block;
    if (!this.foe && !this.trade && !this.atFire && !this.ambush) {
      if (this.sector === 0 && this.clock < 3) return K.silence;
      if (this.close?.kind === "L") return K.light;
      if (!this.close && this.sector === 10 && this.depth < 3) return K.rescue;
    }
    return super.request;
  }
  get story() {
    return [
      "Seguimos a Vana Confianza. Tras la crecida, el gigante nos encerró sin agua ni pan.",
      "Esperanza susurra «Cuando suenan las cadenas, él viene».",
      "Aquí los pasos se oyen dos veces. Solo uno de los dos ecos es tuyo.",
      "Una marca en la pared por cada noche sin pan.",
      "Desconfianza le pide al gigante que nos golpee otra vez. Esperanza me sostiene.",
      "Desconfianza le contó al gigante que antes hubo otras fugas.",
      "A través de las rejas se ve el camino que dejamos.",
      "El agua borra nuestras huellas.",
      "Afuera ya cantan los pájaros. Falta una puerta.",
      "El portón rechina. Al correr tras nosotros, el gigante pierde las fuerzas.",
      "Tiempo después, Cristiana y Gran Corazón regresan por los cautivos.",
      "Alguien contesta desde abajo. Dos golpes.",
      "Un padre y su hija siguen presos.",
      "El gigante no sabe que esta vez venimos juntos.",
      "Los muros tiemblan. Todavía se oyen dos voces.",
      "Abatimiento y Mucho Miedo esperan al otro lado.",
    ][this.sector];
  }
  get offer() {
    switch (this.trade?.kind) {
      case "d":
        return "Mi esposo duerme. Por tres monedas te muestro un atajo. Acércate…";
      case "a":
        return "Voy contigo. Con dos monedas reforzamos tu escudo y tu arma.";
      case "r":
        return "Tengo pan. Una moneda para los cautivos y lo compartimos.";
      case "y":
        if (!this.sector) return "Estamos a oscuras. Si encuentro una moneda, puedo distraerlo.";
        return this.routeMarks[this.sector].some((w) => w.kind === "W" && !w.done)
          ? "Hay un hueco en la pared. Dame una moneda y lo abro sin hacer ruido."
          : "Una moneda en el otro pasillo lo distraerá. Yo la lanzo.";
      default:
        return "No te rindas, Cristiano. Encontré agua en el patio.";
    }
  }
  // A sconce flips itself and its immediate neighbors.
  configuration(n: number) {
    return n === 2 ? 5 : n === 7 ? 4 : n === 11 ? 2 : n === 14 ? 1 : 7;
  }
  hidden(x: number, z: number) {
    if (this.hintTime > 0) return false;
    const wall = this.routeMarks[this.area({ x, z })]?.find((m) => m.kind === "W");
    return !!wall && !wall.done && (x - wall.x) * (wall.x - this.start.x) > 0;
  }
  guide(g: Game) {
    if (this.reunion) return;
    if (this.listening) {
      this.remember(g);
      return;
    }
    super.guide(g);
  }
  learn(g: Game, i: number) {
    if (this.reunion) return;
    if (this.listening) {
      this.remember(g);
      return;
    }
    const n = this.count;
    super.learn(g, i);
    if (n !== this.count) {
      this.stunned = 1.65;
      g.shake = 0.12;
      if (n === 9) {
        g.cue(K.rescue);
        this.noise = 1;
        g.audio.fx("thunder", 0.84, -6);
        g.audio.fx("bird", 0.53, 1, 1.2);
      }
      if (n >= 10) g.audio.fx("boombig", 0.58, -4, 0.52);
    } else if (this.miss && !this.scored) this.noise = 1;
  }
  remember(g: Game) {
    if (!this.listening || this.trade || g.suspended || this.asleep > 0) return;
    this.keys++;
    g.audio.fx("lock", 1, -4);
    g.audio.fx("gate", 0.7, -4, 0.33);
    g.cue(K.key);
    this.cooldown = 2.05;
    this.target = [];
    this.picked = undefined;
    g.burst = { x: this.gate.x, y: 1.5, z: this.gate.z, color: 0xffd56a, wood: false };
    if (this.keys === 3) {
      g.audio.fx("chain", 1, -6, 0.42);
      g.audio.fx("giantlaugh", 0.68, -7, 1.15);
      g.shake = 0.17;
    }
    g.changed++;
    g.checkpoint?.();
  }
  bargain(g: Game, yes: boolean) {
    const m = this.trade;
    if (!m || g.suspended) return;
    if (!yes || m.kind === "e") {
      super.bargain(g, yes);
      return;
    }
    const v = visitors[m.kind];
    if (this.coins < v.cost) {
      g.audio.fx("lock");
      return;
    }
    m.done = true;
    this.coins -= v.cost;
    this.trade = undefined;
    this.cooldown = 2.7;
    g.cue(v.reply);
    if (m.kind === "d") {
      this.noise = 1;
      this.bell = 0;
      this.lastStep = -1;
      if (this.onWatch) g.consumeGuard();
      this.timer = 0;
      g.audio.fx("giantlaugh", 0.62, -3);
      g.shake = 0.14;
    } else if (m.kind === "y") {
      this.bell = 30;
      this.hintTime = 30;
      for (const w of this.routeMarks[this.sector]) if (w.kind === "W") w.done = true;
      g.audio.fx("bell");
    } else if (m.kind === "r") {
      g.heal();
      this.ward = true;
    } else {
      this.kindled = true;
      g.blessing = true;
      g.audio.fx("power");
    }
    g.changed++;
    g.checkpoint?.();
  }
  act(g: Game) {
    if (this.reunion) return;
    const m = this.foe ? undefined : this.close;
    super.act(g);
    if (!m?.done) return;
    if (m.kind === "L") {
      this.shine(g, this.sector);
      this.bell = 21;
      g.audio.fx("bell", 0.92, -6);
      g.changed++;
    } else if ("RJHV".includes(m.kind)) this.noise = 1;
    g.checkpoint?.();
  }
  tick(g: Game, dt: number) {
    if (this.trade || this.reunion) return;
    const i = this.sector,
      live = this.onWatch,
      cover = this.sheltered,
      lock = this.listening;
    super.tick(g, dt);
    if (!g.vault || this.foe || this.asleep > 0 || this.exitTime) return;
    this.stunned = Math.max(0, this.stunned - dt);
    this.bell = Math.max(0, this.bell - dt);
    this.knock -= dt;
    if (this.knock < 0) {
      this.knock = 6.1 + (i % 4);
      g.audio.fx(this.onWatch ? "chain" : i % 3 === 0 ? "drip" : "wind", 0.39, -6);
      if (i === this.sector && this.depth > 2 && this.depth < 12 && this.heard !== i && !g.audio.busy) {
        this.heard = i;
        if (i === 9 || i === 4) g.audio.cry?.();
        else g.audio.murmur?.(i < 10 ? (i % 2 ? K.chain : story.roar) : K.rescue, this.flip ? 1 : -1);
      }
    }
    if (
      !this.onWatch &&
      this.lastStep !== i &&
      i > 0 &&
      this.depth >= 1 &&
      this.depth <= 4.5 &&
      (this.noise || i % 3 !== 2)
    ) {
      this.lastStep = i;
      this.timer = 4.6;
      this.committed = false;
      this.hunts++;
      this.noise = 0;
      g.audio.fx("chain", 0.92, -7);
      g.audio.fx("thunder", 0.61, -6);
      if (!this.sheltered) g.cue(L.block);
    }
    if (this.onWatch) {
      const before = this.advance;
      this.timer = Math.max(0, this.timer - dt);
      if (Math.floor(this.advance * 6) > Math.floor(before * 6)) {
        g.audio.fx("stepstone", 0.83, -9);
        g.shake = 0.07;
      }
      if (!this.committed && before < 0.76 && this.advance >= 0.76) {
        this.committed = true;
        if (
          g.consumeGuard() ||
          this.sheltered ||
          this.depth > 6.5 ||
          !this.visible(this.hunter) ||
          this.absorb()
        ) {
          this.dodges++;
          g.audio.fx("metal");
          g.signal("block");
          this.coins++;
        } else {
          this.wound(g);
          g.audio.fx("boombig", 0.78, -5);
        }
        g.changed++;
      }
    }
    if (live !== this.onWatch || cover !== this.sheltered || i !== this.sector || lock !== this.listening)
      g.changed++;
  }
  get lift() {
    return this.stunned / 1.65;
  }
  memory() {
    return {
      aid: this.aid,
      companion: this.companion,
      beams: this.beams,
      warning: this.onWatch && !this.committed,
      keys: this.keys,
      quiet: this.bell,
      patrol: this.lastStep,
      hunts: this.hunts,
      dodges: this.dodges,
      noise: this.noise,
    };
  }
  recall(m: ReturnType<Castle["memory"]>) {
    if (
      !["", "a", "r"].includes(m.companion) ||
      (this.count < 10 && m.companion !== "") ||
      (this.count > 10 && !m.companion) ||
      typeof m.aid !== "boolean" ||
      !Number.isInteger(m.beams) ||
      m.beams < 0 ||
      m.beams > 65535
    )
      return false;
    this.aid = m.aid;
    this.companion = m.companion;
    this.beams = m.beams;
    if (
      typeof m.warning !== "boolean" ||
      !Number.isInteger(m.keys) ||
      m.keys < 0 ||
      m.keys > 3 ||
      locks.some((n, i) => n !== this.count && n < this.count !== i < m.keys) ||
      !Number.isInteger(m.patrol) ||
      m.patrol < -1 ||
      m.patrol >= wards.length ||
      !Number.isFinite(m.quiet) ||
      m.quiet < 0 ||
      m.quiet > 30 ||
      !Number.isInteger(m.hunts) ||
      !Number.isInteger(m.dodges) ||
      m.hunts < m.dodges ||
      m.dodges < 0 ||
      !(m.noise === 0 || m.noise === 1)
    )
      return false;
    this.timer = m.warning ? 4.6 : 0;
    this.keys = m.keys;
    this.bell = m.quiet;
    this.lastStep = m.patrol;
    this.hunts = m.hunts;
    this.dodges = m.dodges;
    this.noise = m.noise;
    return true;
  }
}
