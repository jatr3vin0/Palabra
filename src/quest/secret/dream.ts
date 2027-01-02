import { visitorVoice } from "./peregrinas";
import { Ravine, reach, host, visitors } from "./ravine";
import { tile, type Point, type Mark, heading } from "./vault";
import { gardenPlan, shore, span, gardens, tolls, voices11 as V } from "./gardenPlan";
import { crossing as L } from "../spoken";
import { story } from "./stories";
import type { Game } from "./game";
import type { Lesson } from "./lesson";

export const wakeTime = 26;
export class Dream extends Ravine {
  readingMap = false;
  calls = 1;
  shelter = 0;
  get speaking() {
    return !this.atFire && !this.ambush && this.shelter > 9.2;
  }
  get canCall() {
    return (
      this.calls > 0 &&
      !this.trade &&
      !this.foe &&
      !this.atFire &&
      !this.exitTime &&
      this.asleep <= 0 &&
      !this.ambush &&
      !this.readingMap &&
      !this.route?.open &&
      this.shelter <= 0
    );
  }
  answer(g: Game) {
    if (!this.canCall || g.suspended) return;
    this.calls--;
    this.shelter = 12;
    this.ward = true;
    this.inMist = false;
    this.frost = 0;
    this.hintTime = Math.max(24, this.hintTime);
    this.wake(g);
    g.cue(V.light);
    g.audio.fx("sparkle", 0.7);
    g.changed++;
    g.checkpoint?.();
  }
  private recharge() {
    this.calls = Math.min(3, this.calls + 1);
  }
  remaining = wakeTime;
  private walked = 0;
  private rustle = 0;
  private alarm = false;
  private lightBeat = -1;
  private announced = -1;
  private inMist = false;
  private refrain = 0;
  flash = 0;
  chant = 0;
  rings = 0;
  get seconds() {
    return Math.max(0, Math.ceil(this.remaining));
  }
  get night() {
    return Math.max(0, Math.min(1, 1 - this.remaining / 18));
  }
  get cueBell() {
    return this.lightBeat;
  }
  get listening() {
    return this.scored && this.refrain > 0;
  }
  get foggy() {
    return this.inMist;
  }
  constructor(flip: boolean, lesson: Pick<Lesson, "rounds" | "tasks">) {
    super(flip, lesson, gardenPlan(), gardens);
  }
  area(p: Point) {
    return Math.max(0, Math.min(gardens - 1, Math.floor((shore(0) + 0.5 - p.z / tile) / span)));
  }
  row(i: number) {
    return shore(i);
  }
  get speed() {
    return this.haste > 0 ? 1.17 : 1;
  }
  get overlook() {
    return 0;
  }
  get respawn() {
    return { x: this.start.x, z: shore(Math.min(this.count, gardens - 1)) * tile, yaw: 0 };
  }
  floor(x: number, z: number) {
    if (!super.floor(x, z)) return false;
    if (this.map[Math.round(z / tile)][Math.round(x / tile)] !== ":") return true;
    return !!this.routeMarks?.[this.area({ x, z })].find((m) => m.kind === "L" && m.done);
  }
  get note() {
    if (this.sector === 0) return "Cristiano y Esperanza caminaban platicando para no quedarse dormidos.";
    if (this.sector === 7)
      return "Dos viajeros se quedaron dormidos en el cenador. Ni los gritos de Gran Corazón los despertaron.";
    if (this.sector === 12) return "La señora Burbuja ofreció dinero a Firme. Él se arrodilló y pidió ayuda.";
    if (this.sector === 16) return "Allá termina el sueño. Solo falta escuchar una última vez.";
    if (this.routeMarks[this.sector].some((m) => m.kind === "L" && !m.done))
      return "En medio del agua hay un atajo. ¿Qué pasará si enciendes la lámpara?";
    if (this.routeMarks[this.sector].some((m) => m.kind === "W" && !m.done))
      return "Las grietas de la pared dejan pasar la luz de una estrella.";
    return "Una estrella o una secuencia de campanas te da otra llamada a Esperanza.";
  }
  get goal() {
    if (this.hasKey) return L.door;
    if (this.atFire) return this.scored ? V.echoes : this.board.word.es;
    return "";
  }
  get request() {
    if (this.foe || this.ambush) return super.request;
    if (this.trade) return this.dialogue(this.trade);
    if (this.clock < 3.35 && !this.target.length && !this.count && !this.route?.packed)
      return story.esperanza;
    if (this.atFire) return this.goal;
    if (this.remaining <= 6) return V.wake;
    const m = this.close;
    if (m && host(m)) return this.call(m);
    if (m?.kind === "L") return V.light;
    if (m?.kind === "W") return story.wall;
    if (this.exitTime || this.hasKey) return L.door;
    return "";
  }
  get price() {
    const k = this.trade?.kind;
    return !k || k === "d" ? 0 : visitors[k].cost;
  }
  get gift() {
    const k = this.trade?.kind;
    if (k === "d") return "diamond";
    if (k === "a") return "walk";
    return k === "c" ? "shield" : "heart";
  }
  get offer() {
    switch (this.trade?.kind) {
      case "d":
        return this.sector === 3
          ? "Te doy siete monedas. Siéntate a mi lado."
          : this.sector === 7
            ? "¿Ves a esos dos? Duermen tan a gusto…"
            : "Quédate conmigo. Nadie va a extrañarte.";
      case "a":
        return this.sector < 8
          ? "Mi mapa marca los pasos que oculta la niebla."
          : "Yo también temblé aquí. Te enseño por dónde salir.";
      case "r":
        return this.sector < 9
          ? "Mis hijos casi se duermen. Toma un poco de agua."
          : "Cuando falla la fuerza, nos ayudamos. ¿Tienes sed?";
      case "y":
        return "Hablemos. Si me oyes, todavía hay tiempo.";
      case "c":
        return "Guardé este escudo para ti.";
      default:
        return this.sector === 0
          ? "No me dejes dormir. Camina conmigo."
          : this.sector === 6
            ? "Te guardé un poco de agua. ¿Seguimos juntos?"
            : "Ya casi amanece. No te vayas sin mí.";
    }
  }
  dialogue(m: Mark) {
    if (m.kind === "d" || m.kind === "y" || (m.kind === "e" && !this.sector) ||
        (m.kind === "r" && this.sector < 9)) return this.offer;
    return this.call(m);
  }
  call(m: Mark) {
    return m.kind === "d"
      ? V.rest
      : m.kind === "a"
        ? V.follow
        : m.kind === "r"
          ? "Mis hijos casi se duermen. Toma un poco de agua."
          : m.kind === "y"
            ? V.light
            : visitors[m.kind].call;
  }
  bargain(g: Game, yes: boolean) {
    const m = this.trade;
    const cost = this.price;
    if (!m || g.suspended || (yes && this.coins < cost)) return;
    this.trade = undefined;
    this.cooldown = 1.3;
    if (yes) {
      m.done = true;
      this.coins -= cost;
      g.company.enlist(g,visitors[m.kind].face);
      if (m.kind === "d") {
        this.remaining = Math.min(this.remaining, 6);
        this.frost = 5;
        this.coins += 7;
        g.cue(V.sleep, false, "", "burbuja");
      } else {
        this.wake(g);
        if (m.kind === "y" || m.kind === "e") this.recharge();
        if (m.kind === "a") {
          this.hintTime = 50;
          this.haste = 19;
          g.cue(story.open);
        } else if (m.kind === "c") {
          this.ward = true;
          g.cue(story.reinforce, false, "", "caridad");
        } else {
          g.heal();
          g.cue(story.heart, false, "", visitorVoice(visitors[m.kind].face, true));
        }
        g.audio.fx("power");
      }
    } else if (m.kind === "d") {
      m.done = true;
      this.wake(g);
      this.ward = true;
      g.cue(V.follow);
    } else g.cue("");
    g.changed++;
    g.checkpoint?.();
  }
  configuration(n: number) {
    return tolls.includes(n) ? 0 : 7;
  }
  // Hear the shape of a phrase, then play it back on the hanging bells.
  // Both light and pitch distinguish the bells. Flip mirrors the melody.
  get sequence() {
    const score =
      [
        [0, 2, 1],
        [1, 0, 2, 0],
        [2, 0, 1, 2],
        [0, 2, 2, 1, 0],
        [1, 2, 0, 1, 0],
      ][tolls.indexOf(this.count)] ?? [];
    return this.flip ? score.map((i) => 2 - i) : score;
  }
  get pick() {
    return this.scored ? this.sequence[this.lights] : super.pick;
  }
  ring(g: Game, i: number) {
    this.lightBeat = i;
    this.flash = 0.37;
    g.audio.fx("bell", 0.83, [-3, 1, 6][i]);
    g.changed++;
  }
  playAgain(g: Game) {
    if (!this.scored || g.suspended || this.listening) return;
    this.refrain = 1.06 + 0.63 * this.sequence.length;
    this.rings = 0;
    this.lightBeat = -1;
    g.changed++;
  }
  turnLamp(g: Game, i: number) {
    this.ring(g, i);
    if (i !== this.pick) {
      this.miss = true;
      g.audio.fx("wrong", 0.62);
      this.lights = 0;
      this.playAgain(g);
      return;
    }
    if (++this.lights === this.sequence.length) this.lights = 7;
    this.wake(g);
  }
  learn(g: Game, i: number) {
    if (this.listening || !Number.isInteger(i) || this.readingMap) return;
    const was = this.count,
      scored = this.scored;
    super.learn(g, i);
    if (this.count !== was || (this.scored && !scored)) {
      this.wake(g);
      if (this.scored) this.playAgain(g);
      else {
        if (scored) this.recharge();
        this.refrain = 0;
        this.flash = 0;
        this.lightBeat = -1;
      }
      g.checkpoint?.();
    }
  }
  get cue() {
    return this.scored ? V.echoes : this.goal;
  }
  invoke(g: Game) {
    const ready = this.charged;
    super.invoke(g);
    if (ready && !this.charged) {
      this.wake(g);
      this.chant = 1.35;
      g.checkpoint?.();
    }
  }
  guide(g: Game) {
    if (this.route?.active) {
      g.field?.guide(g);
      return;
    }
    if (this.listening) return;
    if (this.doorReady) {
      g.strike();
      return;
    }
    super.guide(g);
  }
  act(g: Game) {
    const m = this.close,
      foe = this.foe;
    if (!foe && this.atFire && this.scored) {
      this.playAgain(g);
      return;
    }
    if (!foe && m && host(m) && !this.trade && this.cooldown <= 0 && !g.suspended && this.asleep <= 0) {
      this.trade = m;
      this.target = [];
      this.picked = undefined;
      this.yaw = heading(this, m);
      g.dx = g.dz = g.tilt = 0;
      g.walk = false;
      g.cue(this.dialogue(m), false, "", visitorVoice(visitors[m.kind].face, true));
      g.changed++;
      return;
    }
    super.act(g);
    if (foe?.done || (m?.done && !foe)) {
      this.wake(g);
      if (!foe && m?.kind === "Z") this.recharge();
      if (!foe && m?.kind === "L") {
        g.cue(V.bridge);
        g.audio.fx("gate", 0.7);
      }
      g.checkpoint?.();
    }
  }
  wake(g: Game) {
    if (this.remaining < 10) {
      g.audio.fx("sparkle", 0.48);
      this.chant = 1.05;
    }
    this.remaining = wakeTime;
    this.alarm = false;
    g.changed++;
  }
  tick(g: Game, dt: number) {
    if (this.readingMap && !this.foe) return;
    if (this.trade || this.exitTime || this.asleep > 0) {
      const fallen = this.asleep > 0;
      super.tick(g, dt);
      if (fallen && this.asleep <= 0) this.wake(g);
      return;
    }
    const before = this.seconds,
      here = this.sector;
    const hadTitle = this.clock < 6;
    this.flash = Math.max(0, this.flash - dt);
    this.chant = Math.max(0, this.chant - dt);
    if (this.lightBeat >= 0 && this.flash <= 0) {
      this.lightBeat = -1;
      g.changed++;
    }
    if (this.refrain > 0) {
      this.refrain = Math.max(0, this.refrain - dt);
      const i = this.sequence.length - Math.ceil(this.refrain / 0.63);
      if (i >= this.rings && i < this.sequence.length) {
        this.ring(g, this.sequence[i]);
        this.rings++;
      }
      if (!this.refrain) g.changed++;
    }
    super.tick(g, dt);
    if (this.asleep > 0 || this.exitTime) return;
    if (this.shelter > 0) {
      this.shelter = Math.max(0, this.shelter - dt);
      if (!this.shelter || (this.shelter <= 9.2 && this.shelter + dt > 9.2)) g.changed++;
    }
    this.rustle -= dt;
    if (this.rustle <= 0) {
      this.rustle = 6.5;
      g.audio.fx(here % 3 === 1 ? "drip" : "wind", 0.25, -5);
    }
    const walked = shore(0) - this.z / tile;
    const depth = shore(here) - this.z / tile;
    const arbor = this.routeMarks[here].find((m) => m.kind === "d" && !m.done);
    // On the later banks the fragrance spills out of the bower,
    // over the outer route. The other bank and Hopeful's lamp are safe.
    const mist = this.shelter <= 0 && !!arbor && reach(this, arbor) < (here >= 7 ? 16.5 : 8);
    if (this.inMist !== mist) g.changed++;
    this.inMist = mist;
    if (this.inMist && this.announced !== here && !this.foe && !g.audio.busy) {
      this.announced = here;
      g.audio.fx("bell", .38, -3);
    }
    // New stretches count once. Rocking the joystick in one spot cannot
    // buy more time. Talking or solving an echo is safe at any reading speed.
    if (!this.inMist && walked >= this.walked + 3.25 && Math.abs(this.x - this.start.x) < tile * 4) {
      this.walked = walked;
      this.wake(g);
    } else if (!this.shelter && !this.listening && !this.route?.reveal && this.clock > 2) {
      this.remaining -= dt * (this.inMist ? 1.65 : 1);
      if (this.remaining <= 6 && !this.alarm) {
        this.alarm = true;
        g.audio.fx("gong", 0.6, -5);
        if (!this.foe && !this.atFire && !this.ambush) g.cue(V.wake);
      }
      if (this.remaining <= 0) {
        this.wound(g);
        this.remaining = 5;
        if (this.asleep > 0) {
          this.foe = undefined;
          this.remaining = wakeTime;
        }
        g.checkpoint?.();
      }
    }
    if (this.seconds !== before || here !== this.sector || (hadTitle && this.clock >= 6)) g.changed++;
    if (depth > 8 && this.hasKey && here === gardens - 1 && this.doorReady && this.target.length === 0)
      g.walk = false;
  }
  memory() {
    return { shelter: this.shelter, calls: this.calls, remaining: this.remaining, walked: this.walked };
  }
  recall(m: ReturnType<Dream["memory"]>) {
    if (
      !m ||
      !Number.isInteger(m.calls) ||
      m.calls < 0 ||
      m.calls > 3 ||
      !Number.isFinite(m.shelter) ||
      m.shelter < 0 ||
      m.shelter > 12 ||
      !Number.isFinite(m.walked) ||
      m.walked < 0 ||
      m.walked > shore(0) ||
      !Number.isFinite(m.remaining) ||
      m.remaining <= 0 ||
      m.remaining > wakeTime ||
      (this.scored && this.lights >= this.sequence.length)
    )
      return false;
    this.calls = m.calls;
    this.shelter = m.shelter;
    this.remaining = m.remaining;
    this.walked = m.walked;
    if (this.scored) {
      this.refrain = 0.63 * this.sequence.length + 1.06;
      this.rings = 0;
    }
    return true;
  }
}
