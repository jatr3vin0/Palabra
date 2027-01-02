import { Ravine, host, visitors } from "./ravine";
import { tile, type Point } from "./vault";
import {
  bank, inletPlan, inlets,
  riverPlan,
  reaches,
  stride,
  pools,
  riverLines as R,
} from "./riverPlan";
import { crossing as L } from "../spoken";
import { story } from "./stories";
import type { Game } from "./game";
import type { Lesson } from "./lesson";

export class River extends Ravine {
  channels = 0;
  pearls = 0;
  private readonly springs = inlets.map(n => inletPlan(n, this.flip));
  private openChannel(i:number) {
    for(const [x,z] of this.springs[i].cells){
      const row=this.map[z];
      if(row[x]==="#") this.map[z]=row.slice(0,x)+"."+row.slice(x+1);
    }
    this.channels |= 1 << i;
  }
  get spring() {
    const i=inlets.indexOf(this.sector);
    if (i<0 || !(this.channels & (1<<i)) || this.pearls & (1<<i)) return;
    return this.springs[i];
  }
  faith = 3;
  rescued = 0;
  rescue = 0;
  elapsed = 0;
  grace = 0;
  private stepTime = 0;
  readingMap = false;
  surge = 0;
  past = 0;
  get highWater() {
    return [2, 7, 11, 16].includes(this.sector) && this.past <= this.sector;
  }

  constructor(flip: boolean, lesson: Pick<Lesson, "rounds" | "tasks">) {
    super(flip, lesson, riverPlan(), reaches);
  }
  area(p: Point) {
    return Math.max(
      0,
      Math.min(reaches - 1, Math.floor((bank(0) + 0.5 - p.z / tile) / stride)),
    );
  }
  row(n: number) {
    return bank(n);
  }
  get overlook() {
    return 0;
  }
  get respawn() {
    return {
      x: this.start.x,
      z: bank(Math.min(this.count, reaches - 1)) * tile,
      yaw: 0,
    };
  }
  get depth() {
    if (this.rescue === 1)
      return 0.75 + 0.98 * Math.sin(Math.min(1, this.elapsed / 1.24) * Math.PI);
    if (this.surge > 0) return 0.24 + (0.31 * this.surge) / 2.2;
    if (this.rescue === 2) return 0.28;
    if (
      this.atFire ||
      this.foe ||
      this.trade ||
      this.grace > 0 ||
      this.exitTime
    )
      return 0.09;
    const storm = this.sector >= 6 && this.sector < 14 ? 0.18 : 0;
    return (
      0.12 +
      storm +
      (4 - this.faith) * 0.14 +
      Math.sin(this.clock * 2.2) * 0.044
    );
  }
  get speed() {
    return (this.haste > 0 ? 1.24 : 1) * (1 - this.depth * 0.17);
  }
  get note() {
    if (this.rescue)
      return this.rescue === 1
        ? "Esperanza te tiende la mano."
        : "Cristiana necesita tu mano.";
    if (this.scored)
      return "La luz dorada en el agua señala la lámpara que falta.";
    if (this.spring) return "Se abrieron los juncos. Hay una perla entre las dos corrientes.";
    if (this.charged && inlets.includes(this.count)) return "Tu palabra puede abrir un paso entre los juncos.";
    if (!this.sector)
      return "No hay puente. La fe hace que el río sea menos profundo.";
    if (this.sector === 7)
      return "Cuando Cristiano se hundía, Esperanza le recordó que todavía había fondo.";
    if (this.sector === 12)
      return "Mucho después, Cristiana llegó al mismo río.";
    if (this.sector === 14)
      return "Cristiana alcanzó la otra orilla. La ciudad está cerca.";
    return this.sector % 3 === 2
      ? "Al usar una palabra, el agua baja y recuperas la fe."
      : "Las luces de las caletas te ayudan a devolver el fuego de Apolión.";
  }
  get offer() {
    switch (this.trade?.kind) {
      case "e":
        return this.sector < 6
          ? "Yo también tengo miedo. Si te hundes, dame la mano."
          : "Ya siento el fondo. Aquí puedes descansar.";
      case "c":
        return this.sector < 12
          ? "Este escudo te protege de la corriente. También te servirá contra Apolión."
          : "Ya casi llegas. Guarda un bloqueo más para Apolión.";
      default:
        return "Por tres monedas te cuido y marco los peligros y las caletas en tu mapa.";
    }
  }
  get goal() {
    return this.puzzle ? R.light : super.goal;
  }
  get request() {
    if (this.surge > 0) return L.block;
    if (this.rescue) return this.rescue === 1 ? R.hand : R.help;
    if (this.clock < 2.7 && !this.count && !this.target.length && !this.foe)
      return R.title;
    if (this.trade || this.foe || this.ambush || this.atFire || this.hasKey)
      return super.request;
    const m = this.close;
    if (m && host(m)) return visitors[m.kind].call;
    if (m?.kind === "W") return story.wall;
    return "";
  }
  configuration(n: number) {
    return pools.includes(n) ? 0 : 7;
  }
  // A light on the water moves from one missing reflection to the next.
  // Earlier lamps stay lit even after a miss.
  get reflection() {
    const first = (this.count + Number(this.flip)) % 3;
    return (
      [
        first,
        (first + (this.flip ? 2 : 1)) % 3,
        3 - first - ((first + (this.flip ? 2 : 1)) % 3),
      ].find((i) => !(this.lights & (1 << i))) ?? -1
    );
  }
  get pick() {
    return this.puzzle ? this.reflection : super.pick;
  }
  turnLamp(g: Game, i: number) {
    if (i !== this.reflection) {
      this.miss = true;
      g.audio.fx("wrong", 0.48);
      return;
    }
    this.lights |= 1 << i;
    g.audio.fx("bell", 0.92, [0, 4, 7][i]);
  }
  private restoreFaith(g: Game) {
    this.faith = Math.min(4, this.faith + 1);
    this.grace = 2.4;
    g.changed++;
    g.checkpoint?.();
  }
  learn(g: Game, i: number) {
    if (this.rescue || this.readingMap || !Number.isInteger(i)) return;
    const prior = this.count,
      score = this.scored,
      wait = this.cooldown;
    super.learn(g, i);
    if (prior !== this.count || (!score && this.scored)) this.restoreFaith(g);
    else if (this.cooldown > wait) {
      if (!score && this.miss) this.faith = Math.max(0, this.faith - 1);
      g.checkpoint?.();
    }
  }
  invoke(g: Game) {
    if (this.rescue) return;
    const filled = this.charged;
    super.invoke(g);
    if (filled && !this.charged) {
      const i=inlets.indexOf(this.count);
      if(i>=0) {
        this.openChannel(i);
        g.audio.fx("wave",.65,2);
        g.audio.fx("bell",.67,3,.32);
      }
      this.restoreFaith(g);
    }
  }
  bargain(g: Game, yes: boolean) {
    const m = this.trade;
    super.bargain(g, yes);
    if (!m?.done) return;
    if (m.kind === "c") this.ward = true;
    if (m.kind === "w") this.hintTime = 45;
    if (m.kind === "e") this.faith = 4;
    this.restoreFaith(g);
  }
  act(g: Game) {
    if (this.rescue) {
      this.reachOut(g);
      return;
    }
    const m = this.close,
      foe = this.foe;
    super.act(g);
    if (!foe && m?.done && m.kind === "Z") this.restoreFaith(g);
  }
  guide(g: Game) {
    if (this.rescue) {
      this.reachOut(g);
      return;
    }
    if (this.route?.active) {
      this.route.guide(g);
      return;
    }
    if (this.doorReady) {
      g.strike();
      return;
    }
    super.guide(g);
  }
  reachOut(g: Game) {
    if (!this.rescue || g.suspended || this.elapsed < 1.1) return;
    this.rescued = this.rescue;
    this.rescue = 0;
    this.faith = 4;
    this.ward = true;
    this.cooldown = 2.35;
    this.yaw = this.rescued === 2 ? Math.PI : 0;
    g.tilt = 0;
    g.flash = 0.26;
    g.heal();
    g.cue(
      this.rescued === 1 ? story.stand : story.heart,
      false,
      "",
      this.rescued === 1 ? "esperanza" : "cristiana",
    );
    g.audio.fx("wave", 0.72);
    g.audio.fx("sparkle", 0.8, 4, 0.32);
    this.restoreFaith(g);
  }
  tick(g: Game, dt: number) {
    if (this.readingMap && !this.foe) return;
    if (this.surge > 0) {
      this.surge = Math.max(0, this.surge - dt);
      g.walk = false;
      if (!this.surge) {
        this.past = this.sector + 1;
        const defended = g.consumeGuard();
        if (defended || this.absorb()) {
          g.audio.fx("block");
          g.signal("block");
          g.parry = 0.32;
          this.ward = defended;
          g.cue(R.shield);
          this.cooldown = 1.78;
          this.restoreFaith(g);
        } else {
          this.faith = Math.max(0, this.faith - 2);
          this.frost = 1.3;
          this.wound(g);
          if (g.hp > 0) g.cue("");
          g.changed++;
          g.checkpoint?.();
        }
      }
      return;
    }
    if (this.rescue) {
      this.elapsed += dt;
      if (this.elapsed - dt < 1.1 && this.elapsed >= 1.1) g.changed++;
      this.yaw = this.rescue === 2 ? Math.PI : 0;
      g.tilt = 0.085;
      g.walk = false;
      g.dx = g.dz = 0;
      return;
    }
    const before = g.hp;
    this.grace = Math.max(0, this.grace - dt);
    if (
      this.rescued === 2 &&
      this.sector === 13 &&
      this.grace > 0 &&
      !g.aiming &&
      !this.target.length &&
      !g.dx &&
      !g.dz
    ) {
      this.yaw = Math.PI * Math.min(1, Math.max(0, (this.grace - 0.36) / 1.36));
    }
    super.tick(g, dt);
    if (g.hp < before) {
      this.faith = Math.max(0, this.faith - 1);
      g.changed++;
    }
    if (
      this.trade ||
      this.foe ||
      this.exitTime ||
      this.asleep > 0 ||
      this.ambush
    )
      return;
    const spring=this.spring;
    if(spring && Math.hypot(spring.x*tile-this.x,spring.z*tile-this.z)<2.8){
      this.pearls|=1<<inlets.indexOf(this.sector);
      this.coins+=3;
      this.ward=true;
      this.faith=4;
      this.haste=18;
      g.signal("pearl");
      g.burst={x:this.x,y:.65,z:this.z,color:0x98ffff,wood:false};
      g.audio.fx("coin");
      g.audio.fx("sparkle",.85,4);
      this.restoreFaith(g);
    }
    const step = bank(this.sector) - this.z / tile;
    if (this.highWater && step > 0.35 && this.sector === this.count) {
      this.surge = 2.2;
      this.yaw = 0;
      g.tilt = 0;
      g.audio.fx("wave", 0.84, -4);
      g.cue(this.request);
      g.changed++;
      g.checkpoint?.();
      return;
    }
    if (
      this.sector === (this.rescued === 0 ? 6 : this.rescued === 1 ? 13 : -1) &&
      step > 0.4
    ) {
      this.rescue = this.rescued + 1;
      if (this.rescue === 1) this.faith = 0;
      this.elapsed = 0;
      this.target = [];
      this.picked = undefined;
      this.steer = 0;
      this.yaw = this.rescue === 2 ? Math.PI : 0;
      g.audio.fx("wave", 1, -5);
      if (this.rescue === 1) g.audio.cry?.();
      g.cue(this.request);
      g.changed++;
      g.checkpoint?.();
    }
    if (g.walk && (this.stepTime -= dt) <= 0) {
      this.stepTime = 0.85;
      g.audio.fx("wave", 0.16, -3);
    }
  }
  memory() {
    return {
      channels:this.channels, pearls:this.pearls,
      faith: this.faith,
      rescued: this.rescued,
      rescue: this.rescue,
      past: this.past,
      surge: this.surge > 0,
    };
  }
  recall(a: ReturnType<River["memory"]>) {
    if (
      !a ||
      ![0, 3, 8, 12, 17].includes(a.past) ||
      a.past > this.count + 1 ||
      ![0, 1, 2, 3, 4].includes(a.faith) ||
      ![0, 1, 2].includes(a.rescued) ||
      ![0, 1, 2].includes(a.rescue) ||
      (a.rescue !== 0 && a.rescue !== a.rescued + 1) ||
      (this.count > 6 && !a.rescued) ||
      (this.count > 13 && a.rescued !== 2)
    )
      return false;
    const channels = a.channels ?? 0, pearls=a.pearls ?? 0;
    if (![channels,pearls].every(mask=>Number.isInteger(mask)&&mask>=0&&mask<=7) || (pearls & ~channels)) return false;
    for(const [i,n] of inlets.entries()){
      if(!(channels & (1<<i)))continue;
      if(n>this.count)return false;
      this.openChannel(i);
    }
    this.pearls=pearls;
    this.past = a.past;
    this.surge = a.surge ? 2.2 : 0;
    this.faith = a.faith;
    this.rescued = a.rescued;
    this.rescue = a.rescue;
    return true;
  }
}
