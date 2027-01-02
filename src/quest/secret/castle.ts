import { visitorVoice } from "./peregrinas";
import { Ravine, run, middle, visitors } from "./ravine";
import { tile, heading, type Mark, type Point } from "./vault";
import { K, wards } from "./castleLines";
import { adjust, benchFor, fitsBench, nextPart, signalFor } from "./mechanisms";
import { story } from "./stories";
import { crossing as L } from "../spoken";
import type { Game } from "./game";
import type { Lesson } from "./lesson";

// Plan from the cell towards the gate. North is -z in the shared walker.
// Each section has two honest ways around its well. A few bridges lead
// through the rubble to a third path, invisible on an unlit map.
const stride = 16;
// Keep the original floor and mark indices intact for players continuing an old run.
const compactRows = [0, 1, 2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 10, 10, 11, 11, 12, 13, 14, 15, 15];
const bridges = [4, 8, 11, 14];
const locks = [0, 5, 9],
  shortcuts = [1, 6, 9, 12, 15];
const plan = (legacy: boolean) => {
  const top = (i: number) => (wards.length - i) * (legacy ? run : stride) + 3;
  const grid: string[][] = Array.from({ length: top(0) + 3 }, () => Array(25).fill("#"));
  for (let n = 0; n < wards.length; n++) {
    const sign = n % 3 === 1 ? -1 : 1;
    const put = (x: number, y: number, k = ".") => {
      const row = grid[top(n) - (legacy ? y : compactRows[y])],
        col = middle + sign * x;
      if (k !== "." || row[col] === "#") row[col] = k;
    };
    const room = (a: number, b: number, c: number, d: number) => {
      for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) put(x, y);
    };
    if (n === 0) {
      room(-1, 1, 0, 3);
      room(0, 0, 4, 6);
      room(-1, 1, 7, 10);
      room(0, 0, 11, 16);
      put(0, 0, "S");
      put(-1, legacy ? 1 : 3, "y");
      put(1, legacy ? 3 : 2, "H");
      put(-1, legacy ? 9 : 1, "V");
      put(1, 8, "L");
      if (!legacy) put(0, 5, "+");
    } else {
      const side = (legacy ? [4, 6, 3, 5, 7] : [3, 4, 3, 5, 4])[n % 5];
      room(0, 0, 0, 4);
      room(-side, 3, 4, 4);
      room(-side, -side, 4, 14);
      room(-side, 0, 14, 14);
      room(3, 3, 4, 11);
      room(0, 3, 11, 11);
      room(0, 0, 11, 17);
      if (shortcuts.includes(n)) room(0, 0, 5, 10);
      if (n % 4 === 0) room(-side, 3, 7, 9);
      if (!legacy && n % 4 === 1) room(-side, -1, 4, 9);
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
      if (!legacy && bridges.includes(n)) {
        room(0, 0, 5, 11);
        put(0, 5, ":");
        put(0, 6, ":");
      }
      put(3, 8, "GBX"[n % 3]);
      put(-side, legacy ? 10 : 8, "XBG"[n % 3]);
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
      // Working parts in the two wings, reachable in either order.
      if (!legacy && [3, 6, 10, 13, 15].includes(n)) {
        put(1, 10, n === 10 || n === 15 ? "J" : "R");
        put(2, 10);
      }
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
const castleMap = plan(false),
  oldMap = plan(true);

export class Castle extends Ravine {
  private kits=new Map<number,Mark[]>();
  get bench() {
    return this.span === stride ? benchFor(this.count) : undefined;
  }
  private toolsAt(n:number) {
    let parts=this.kits.get(n);
    if(!parts){
      const room=this.routeMarks[n]??[];
      const recipe=this.span===stride?benchFor(n):undefined;
      parts=Array.from(recipe?.needs??"",kind=>
        room.find(m=>m.kind===kind&&("WL".includes(kind)||Math.abs(m.x-this.start.x)<tile*1.5))!);
      this.kits.set(n,parts);
    }
    return parts;
  }
  get parts() {
    return this.toolsAt(this.count);
  }
  // A treasure site needs to be optional throughout the entire castle.
  reserved(m:Mark) {
    return this.toolsAt(this.area(m)).includes(m);
  }
  isPart(m: Mark) {
    return this.parts.includes(m);
  }
  get missing() {
    return this.parts.find((m) => !m.done);
  }
  code = 0;
  tip = false;
  echo = -1;
  private note = -1;
  private echoDelay = 0;
  get sealed() {
    return !!this.bench && !fitsBench(this.bench, this.code);
  }
  get workshop() {
    return (
      this.sealed &&
      !this.missing &&
      !this.foe &&
      !this.trade &&
      !this.ambush &&
      !this.onWatch &&
      !this.reunion &&
      this.asleep <= 0 &&
      this.cooldown <= 0
    );
  }
  get atFire() {
    return !this.sealed && super.atFire;
  }
  get advice() {
    return this.bench && this.tip ? nextPart(this.bench, this.code) : -1;
  }
  private ring(g: Game, i: number) {
    g.audio.fx("bell", 0.8, [-6, 0, 6][i]);
    g.changed++;
  }
  replayKnocks(g: Game) {
    if (!this.workshop || this.bench?.kind !== "echo" || g.suspended) return;
    this.echo = 0;
    this.echoDelay = 0.35;
    this.note = -1;
    g.changed++;
  }
  get litNote() {
    return this.echoDelay > 0 || this.echo < 0 || this.echo % 0.78 > 0.55
      ? -1
      : (this.bench?.values[Math.floor(this.echo / 0.78)] ?? -1);
  }
  turnPart(g: Game, i: number) {
    const b = this.bench;
    if (
      !this.workshop ||
      !b ||
      g.suspended ||
      this.echo >= 0 ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= (b.kind === "echo" ? 3 : b.values.length)
    )
      return;
    // A tap can land in the frame the last pickup settles. Do not
    // restart the prisoners' signal over an answer already in progress.
    this.benchEntered = true;
    this.code = adjust(b, this.code, i);
    this.tip = false;
    if (b.kind === "echo") {
      this.ring(g, i);
      if (!this.code) {
        g.audio.fx("wrong", 0.62, -3);
        this.echo = 0;
        this.echoDelay = 0.55;
        this.note = -1;
      }
    } else g.audio.fx(b.kind === "scale" ? "chain" : "lock", 0.7, i - 2);
    if (!this.sealed) {
      this.returnControl(g);
      this.stunned = 1.65;
      this.cooldown = 1.4;
      this.bell = 15;
      this.ward = true;
      this.salvage = Math.min(6, this.salvage + (this.count === 0 ? 2 : 1));
      if (!this.count) this.beams |= 1;
      g.burst = {
        x: this.x - Math.sin(this.yaw) * 2.5,
        y: 1.18,
        z: this.z - Math.cos(this.yaw) * 2.5,
        color: 0xffdc64,
        wood: false,
      };
      g.audio.fx("gate", 1, -4);
      g.audio.fx("sparkle", 0.78, 1, 0.29);
      g.cue(this.count === 0 ? K.ready : "");
      if (!this.count) {
        this.yaw = 0;
        g.tilt = 0;
      }
    }
    g.changed++;
    g.checkpoint?.();
  }
  private returnControl(g: Game) {
    this.target = [];
    this.picked = undefined;
    g.dx = g.dz = 0;
    g.guard = false;
    g.walk = false;
    this.echo = -1;
    this.echoDelay = 0;
    this.note = -1;
  }
  // Salvage earns a reusable combat decision. Spend three finds to interrupt
  // a wind-up and open armor, or keep them for a later sentry.
  salvage = 0;
  snare(g: Game) {
    if (!this.foe || this.salvage < 3 || this.blocked > 0 || this.trade || g.suspended) return;
    this.salvage -= 3;
    this.blocked = 2.14;
    this.riposte = true;
    this.enemyTime = 0;
    this.hit = false;
    g.burst = { x: this.foe.x, y: 1.24, z: this.foe.z, wood: false, color: 0x71ffff };
    g.signal("block");
    g.audio.fx("chain", 1, 3);
    g.cue(L.hit);
    g.changed++;
    g.checkpoint?.();
  }
  endurance(m: Mark) {
    return (
      (m.kind === "B" ? 5 : m.kind === "X" ? 8 : 6) + (this.sector >= 5 ? 1 : 0) + (this.sector >= 10 ? 2 : 0)
    );
  }
  get tempo() {
    if (this.blocked > 0) return 0.77;
    return (
      (this.foe?.kind === "X" ? 0.92 : this.foe?.kind === "G" ? 1.09 : 1.15) *
      (this.life <= this.max / 2 ? 1.16 : 1)
    );
  }
  get armored() {
    return (
      super.armored ||
      (!this.kindled && this.blocked <= 0 && this.foe?.kind === "G" && this.life <= this.max / 2)
    );
  }
  afterBlow(g: Game, damage: number) {
    if (!this.foe || this.life <= 0 || this.life > this.max / 2 || this.life + damage <= this.max / 2) return;
    // A bat retreats to fire again, spiders sweep low, sentries brace.
    if (this.kindled) return;
    this.blocked = 0;
    this.hit = false;
    this.enemyTime = this.foe.kind === "X" ? 0.7 : 0;
    g.audio.fx(this.foe.kind === "B" ? "flap" : "metal", 0.72, -4);
    if (this.foe.kind === "B") {
      const m = this.foe;
      const to = { x: m.x + (m.x - this.x) * 0.55, z: m.z + (m.z - this.z) * 0.55 };
      if (this.floor(to.x, to.z) && this.visible(to, this, true)) {
        m.x = to.x;
        m.z = to.z;
      }
    }
  }
  keys = 0;
  private timer = 0;
  private committed = false;
  companion = "" as "" | "r" | "a";
  aid = true;
  private beams = 0;
  get reunion() {
    return this.count === 10 && !this.companion;
  }
  get spanOffer() {
    return (
      this.sector === this.count &&
      this.span === stride &&
      bridges.includes(this.sector) &&
      this.depth < 6 &&
      !this.foe &&
      !this.trade &&
      !this.ambush &&
      !this.onWatch &&
      this.salvage >= 3 &&
      !(this.beams & (1 << this.sector))
    );
  }
  bridge(g: Game) {
    if (!this.spanOffer || g.suspended || this.asleep > 0) return;
    this.salvage -= 3;
    this.beams |= 1 << this.sector;
    this.stunned = 1.65;
    this.yaw = 0;
    g.tilt = 0.13;
    this.target = [];
    this.picked = undefined;
    g.audio.fx("chain", 1, -5);
    g.audio.fx("woodbig", 1, -5, 0.44);
    g.audio.fx("gate", 0.86, -4, 0.67);
    this.cooldown = 1.15;
    g.cue(K.bridge);
    g.changed++;
    g.checkpoint?.();
  }
  get openPass() {
    return this.beams;
  }
  floor(x: number, z: number) {
    if (!super.floor(x, z)) return false;
    const row = Math.round(z / tile);
    if (!"+:".includes(this.map[row][Math.round(x / tile)])) return true;
    return !!(this.beams & (1 << this.area({ x, z })));
  }
  private shine(g: Game, i: number) {
    if (i === 0 || i >= this.need) return;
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
    if (this.reunion || this.workshop) return;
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
    g.cue(who === "r" ? "¡Vamos a liberar a los prisioneros!" : K.rescue, false, "", visitorVoice(visitors[who].face));
    g.audio.fx("bird", 0.83);
    g.changed++;
    g.checkpoint?.();
  }
  assist(g: Game) {
    if (
      this.workshop ||
      !this.companion ||
      !this.aid ||
      this.trade ||
      g.suspended ||
      this.asleep > 0 ||
      this.exitTime
    )
      return;
    this.aid = false;
    if (this.companion === "a") {
      this.kindled = true;
      this.ward = true;
      g.cue(story.reinforce);
    } else {
      g.heal();
      g.heal();
      this.bell = 30;
      g.cue(story.heart, false, "", "cristiana");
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
  constructor(flip: boolean, lesson: Pick<Lesson, "rounds" | "tasks">, legacy = false) {
    super(flip, lesson, legacy ? oldMap : castleMap, wards.length);
  }
  get span() {
    return (this.map.length - 6) / wards.length;
  }
  row(i: number) {
    return (wards.length - i) * this.span + 3;
  }
  area(m: Point) {
    return Math.max(0, Math.min(wards.length - 1, Math.floor((this.row(0) + 0.5 - m.z / tile) / this.span)));
  }
  get respawn() {
    return { x: this.start.x, z: this.row(this.count) * tile, yaw: 0 };
  }
  get overlook() {
    return 0;
  }
  get depth() {
    return this.row(this.sector) - this.z / tile;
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
    return this.onWatch && this.target.length && !this.picked
      ? 0.26
      : this.foe
        ? 1
        : super.speed * (this.target.length ? 1.52 : 1.22);
  }
  get hunter() {
    const X = this.start.x,
      Z = (this.row(this.sector) - 4) * tile;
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
      if (
        this.sector === 0 &&
        this.clock < 3 &&
        !this.target.length &&
        !this.close &&
        !this.parts.some((m) => m.done)
      )
        return this.sealed ? K.lost : K.silence;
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
        return visitors.d.call;
      case "a":
        return "Voy contigo. Con dos monedas reforzamos tu escudo y tu arma.";
      case "r":
        return visitors.r.call;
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
    if (this.reunion || this.foe || this.trade || this.asleep > 0 || g.suspended) return;
    if (this.workshop) {
      this.tip = true;
      g.changed++;
      return;
    }
    if (this.sealed) {
      const m = this.missing;
      if (m && !this.target.length) {
        if (m === this.close) {
          this.yaw = heading(this, m);
          g.tilt = 0.16;
        } else this.travel(m);
        this.hintTime = 10;
        g.changed++;
      }
      return;
    }
    if (this.listening) {
      this.remember(g);
      return;
    }
    super.guide(g);
  }
  learn(g: Game, i: number) {
    if (this.reunion || this.sealed) return;
    if (this.listening) {
      this.remember(g);
      return;
    }
    const n = this.count;
    super.learn(g, i);
    if (n !== this.count) {
      this.benchEntered = false;
      this.tip = false;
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
    g.company.enlist(g,v.face);
    this.trade = undefined;
    this.cooldown = 2.7;
    g.cue(v.reply, false, "", visitorVoice(v.face));
    if (m.kind === "d") {
      this.noise = 1;
      this.bell = 0;
      this.lastStep = -1;
      if (this.onWatch) g.consumeGuard();
      this.timer = 0;
      g.audio.fx("lock", 0.62, -3);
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
    if (this.reunion || this.workshop) return;
    const m = this.foe ? undefined : this.close;
    super.act(g);
    if (!m?.done) return;
    if (this.isPart(m)) {
      g.cue("");
      this.foundPart = this.parts.indexOf(m);
      this.showPart = 1.35;
      this.cooldown = Math.max(this.cooldown, 1.35);
      g.audio.fx("sparkle", 1, 0, 0.18);
      g.audio.fx("coin", 0.9, 4, 0.42);
      this.bell = 6;
      g.changed++;
    } else if ("RJHV".includes(m.kind)) {
      this.salvage = Math.min(6, this.salvage + 1);
      this.foundPart = -1;
      this.showPart = 1.64;
      if (this.salvage % 3 === 0) g.audio.fx("anvil", 0.86);
      g.changed++;
    }
    if (m.kind === "L") {
      this.shine(g, this.sector);
      this.bell = 21;
      g.audio.fx("bell", 0.92, -6);
      g.changed++;
    } else if ("RJHV".includes(m.kind)) this.noise = 1;
    g.checkpoint?.();
  }
  private benchEntered = false;
  foundPart = -1;
  showPart = 0;
  tick(g: Game, dt: number) {
    if (this.trade || this.reunion) return;
    if (this.showPart > 0) {
      this.showPart = Math.max(0, this.showPart - dt);
      if (!this.showPart) g.changed++;
    }
    if (this.workshop) {
      if (!this.benchEntered) {
        this.returnControl(g);
        this.benchEntered = true;
        g.cue(signalFor(this.bench!));
        if (this.bench!.kind === "echo") {
          this.replayKnocks(g);
          this.echoDelay = 1.68;
        }
      }
      if (this.echo >= 0) {
        if (this.echoDelay > 0) {
          this.echoDelay = Math.max(0, this.echoDelay - dt);
          return;
        }
        this.echo += dt;
        if (this.litNote !== this.note) {
          this.note = this.litNote;
          if (this.note !== -1) this.ring(g, this.note);
          g.changed++;
        }
        if (this.echo >= this.bench!.values.length * 0.78) {
          this.echo = -1;
          g.changed++;
        }
      }
      return;
    }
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
        else if (i === 1 || i === 6 || i === 12)
          g.audio.murmur?.(i === 1 ? K.chain : i === 6 ? story.roar : K.rescue, this.flip ? 1 : -1);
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
      mechanism: this.code,
      salvage: this.salvage,
      layout: this.span === stride ? 2 : 1,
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
    if (m.layout !== undefined && m.layout !== (this.span === stride ? 2 : 1)) return false;
    const b = this.bench;
    if (this.span === stride) {
      if (
        !Number.isInteger(m.mechanism) ||
        m.mechanism < 0 ||
        m.mechanism >
          (!b
            ? 0
            : b.kind === "echo"
              ? b.values.length
              : (1 << (b.values.length * (b.kind === "wheel" ? 2 : 1))) - 1) ||
        (m.mechanism !== 0 && this.missing) ||
        !Number.isInteger(m.salvage) ||
        m.salvage < 0 ||
        m.salvage > 6
      )
        return false;
      this.code = m.mechanism;
      if (!this.count && !!(m.beams & 1) === this.sealed) return false;
    }
    this.salvage = m.salvage ?? 0;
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
