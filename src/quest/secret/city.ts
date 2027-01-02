import {orchards} from "./cityTrees"
import { features,walk,retired } from "./trailEvents"
import { story } from "./stories";
import type { Game } from "./game";
import { Vault, tile, breakable, type Mark } from "./vault";
import { schemes, type Trip, beginRound } from "../immersive";
import { rec, markSeen } from "../store";
import { grade } from "./lesson";

export const cityCamps = [
  [10, 20, "caridad"],
  [3, 17, "obstinado"],
  [19, 18, "piedad"],
  [2, 8, "interprete"],
  [18, 7, "vigilante"],
  [9, 2, "esperanza"],
  [5, 21, "mundano"],
  [17, 21, "pasion"],
] as const;
// One collision grid for streets, the cross town alleys and the walled orchards.
const rows = Array.from(
  { length: 23 },
  (_, j) =>
    Array.from({ length: 23 }, (_, i) => {
      if (i === 0 || i === 22 || j === 0 || j === 22) return "#";
      if (j > 1 && j < 5 && i >= 7 && i <= 15) return ".";
      if (
        i === 2 ||
        i === 6 ||
        i === 11 ||
        i === 16 ||
        i === 20 ||
        [2, 6, 10, 15, 19].includes(j)
      )
        return ".";
      return "#";
    }) as string[],
);
function court(x: number, z: number, w: number, h: number) {
  for (let j = z; j < z + h; j++)
    for (let i = x; i < x + w; i++) rows[j][i] = ".";
}
// Two back streets behind the bakery and a pair of walled gardens.
court(3, 20, 3, 2);
court(17, 20, 3, 2);
court(3, 2, 2, 2);
court(18, 2, 2, 2);
court(9, 17, 5, 5);
court(1, 13, 4, 5);
court(17, 14, 5, 5);
court(9, 8, 5, 5);
court(1, 5, 4, 4);
court(18, 5, 4, 4);
court(7, 14, 2, 3);
court(14, 9, 4, 3);
court(5, 9, 3, 4);
court(9, 5, 5, 3);
rows[16][12] = rows[16][13] = rows[16][15] = ".";
rows[4][4] = ".";
rows[4][18] = ".";
rows[13][15] = ".";
rows[18][6] = ".";
rows[3][4] = ".";
rows[3][18] = ".";
rows[13][16] = ".";
for (const [x, z] of cityCamps) rows[z][x] = ".";
// Outlying prizes are deliberately on the other side of the street from their use.
const props: [string, number, number][] = [
  ["S", 11, 21],
  ["D", 11, 1],
  ["a", 2, 15],
  ["b", 20, 16],
  ["c", 11, 10],
  ["d", 6, 15],
  ["e", 16, 11],
  ["f", 11, 6],
  ["g", 11, 18],
  ["p", 20, 19],
  ["q", 18, 17],
  ["r", 4, 4],
  ["s", 18, 4],
  ["u", 6, 11],
  ["v", 3, 14],
  ["w", 20, 7],
  ["h", 12, 2],
  ["B", 8, 19],
  ["M", 15, 19],
  ["G", 6, 17],
  ["B", 16, 15],
  ["M", 6, 9],
  ["F", 6, 5],
  ["B", 2, 11],
  ["G", 10, 13],
  ["B", 16, 8],
  ["G", 13, 8],
  ["M", 3, 6],
  ["F", 17, 6],
  ["G", 12, 4],
  ["M", 20, 11],
  ["B", 6, 3],
  ["M", 20, 2],
  ["G", 2, 3],
  ["G", 19, 14],
  ["M", 14, 15],
  ["B", 16, 3],
  ["B", 10, 7],
  ["G", 7, 10],
  ["B", 11, 16],
  ["G", 20, 5],
];
for (const [k, x, z] of props) rows[z][x] = k;
export const cityPlan = rows.map((row) => row.join(""));
export const sites: Record<string, [string, string]> = {
  a: ["Las ventanas", "abre"],
  b: ["La despensa", "empuja"],
  c: ["El muro", "hueco"],
  d: ["La manivela", "gira"],
  e: ["Los fuelles", "el viento"],
  f: ["La galería", "el viento"],
  g: ["La vela", "la vela"],
  p: ["El horno", "pan"],
  q: ["El comedor", "pan"],
  r: ["La campana", "la campana"],
  s: ["El refugio", "ayuda"],
  u: ["El librero", "empuja"],
  v: ["El retrato", "abre"],
  w: ["La cisterna", "abre"],
  h: ["Evangelista", "la lámpara"],
  D: ["La salida", "la puerta"],
};
export class City extends Vault {
  campSites?: readonly (readonly [
    number,
    number,
    keyof typeof import("./company").travelers,
  ])[];
  panel = "";
  note = "";
  hint = false;
  focus = "";
  help = false;
  get flags() {
    return this.trip.flags;
  }
  private pathEvents?: ReturnType<typeof features>
  get trail(){return this.pathEvents??=features(this)}
  get warningTrap(){return this.trail.some(p=>p.time>0&&!retired(this,p))}
  get paceFactor(){return 1}
  solid(x: number, z: number) {
    if(this.trip.chapter===1&&!this.above&&!this.below)
      for (const [u,w] of orchards) {
        if (Math.abs(x-u)>.73 || Math.abs(z-w)>.73) continue;
        const radius=Math.hypot(x-u,z-w)
        if (radius<.73 && radius<Math.hypot(this.x-u,this.z-w))return true
      }
    for (const m of this.marks) {
      if (
        !sites[m.kind] ||
        m.kind === "D" ||
        m.done ||
        Math.abs(x - m.x) > 1.6 ||
        Math.abs(z - m.z) > 1.6
      )
        continue;
      if (
        (this.flags[m.kind] && "deg".includes(m.kind)) ||
        this.trip.discovered.includes(schemes[0]["abc".indexOf(m.kind)])
      )
        continue;
      const d = Math.hypot(x - m.x, z - m.z);
      if (
        d < ("acbuvsr".includes(m.kind) ? 1.54 : 1.28) &&
        d < Math.hypot(this.x - m.x, this.z - m.z)
      )
        return true;
    }
    return false;
  }
  get gamesPlayed() {
    return this.trip.done.length === 3 && !this.trip.replay;
  }
  override get hasKey() {
    return this.gamesPlayed && !!this.flags.vent;
  }
  override get doorReady() {
    return false;
  }
  override get goal() {
    return "";
  }
  override get request() {
    return this.foe ? super.request : "";
  }
  override get armored() {
    return (
      super.armored ||
      // The bat protects its last two points during the dive. As soon as
      // it passes, the wings open again, even if the dodge was missed.
      (this.trip.chapter===1 && this.winding && this.blocked<=0 &&
        (this.foe?.kind==="G" || this.foe?.kind==="B" && this.life<=2)) ||
      (this.foe?.kind === "G" && this.life <= 2 && this.blocked <= 0)
    );
  }
  extraSites = 0;
  readonly bronze = [3 + 21 * 23, 19 + 21 * 23, 3 + 3 * 23, 19 + 3 * 23];
  get shards() {
    return this.bronze.filter((index) => this.flags["bell" + index]).length;
  }
  constructor(
    readonly trip: Trip,
    layout?: string[],
  ) {
    super(1, false, false, layout ?? cityPlan, trip.assigned.length);
    if (layout) return;
    const caches = [
      ...cityCamps.slice(0, 6).map(([x, z]) => [x, z]),
      [12, 20],
      [8, 15],
      [4, 17],
      [16, 19],
      [2, 12],
      [6, 7],
      [8, 10],
      [11, 12],
      [5, 6],
      [14, 10],
      [10, 9],
      [14, 6],
      [20, 13],
      [19, 6],
      [6, 2],
      [16, 2],
      [13, 3],
      [2, 7],
      [11, 15],
      [16, 13],
      [2, 20],
      [7, 19],
      [20, 9],
      [12, 17],
      [10, 5],
      [20, 3],
    ];
    for (const [i, [x, z]] of caches.entries()) {
      if (!this.floor(x * tile, z * tile)) continue;
      this.marks.push({
        kind: i % 2 ? "V" : "H",
        index: x + this.width * z,
        x: x * tile + (i % 2 ? 1 : -1) * 1.26,
        z: z * tile + 0.82,
        done: false,
      });
    }
    // Preserve every original mark index, including an interrupted fight.
    const old = this.marks.length;
    this.patrol([
      [4, 20, "X"],
      [1, 15, "M"],
      [3, 16, "B"],
      [6, 20, "G"],
      [18, 20, "G"],
      [21, 18, "M"],
      [21, 14, "B"],
      [16, 20, "X"],
      [4, 2, "X"],
      [1, 7, "G"],
      [4, 8, "B"],
      [18, 2, "M"],
      [21, 8, "X"],
      [18, 6, "G"],
      [19, 10, "B"],
      [7, 6, "X"],
    ]);
    const newSupplies = [
      [5, 21],
      [17, 21],
      [3, 21],
      [19, 21],
      [3, 3],
      [19, 3],
      [1, 13],
      [21, 15],
      [4, 6],
      [18, 8],
    ];
    for (const [i, [x, z]] of newSupplies.entries()) {
      this.marks.push({
        kind: i % 2 ? "H" : "V",
        index: x + z * this.width,
        x: x * tile + (i % 2 ? 1 : -1) * 1.18,
        z: z * tile + 0.76,
        done: false,
      });
    }
    this.extraSites = this.marks.length - old;
    if (trip.flags.wall === undefined)
      trip.flags.wall = Math.floor(Math.random() * 3);
    this.sync();
  }
  sync() {
    this.count = this.trip.done.length;
    if (this.trip.discovered.includes("empuja"))
      this.map[16] = this.map[16].slice(0, 14) + "." + this.map[16].slice(15);
    if (this.flags.u)
      this.map[11] = this.map[11].slice(0, 8) + "." + this.map[11].slice(9);
  }
  get indexOfSite() {
    return this.panel ? "abcdefg".indexOf(this.panel) : -1;
  }
  get gate() {
    return schemes[0][this.indexOfSite];
  }
  get boardEnabled() {
    return this.indexOfSite >= 0 && !this.flags["word" + this.panel];
  }
  board(g: Game) {
    return this.indexOfSite === 6
      ? g.pack.rounds[0]
      : g.pack.tasks[this.indexOfSite];
  }
  get hintSite() {
    if (this.trip.replay)
      return (
        this.trip.discovered
          .map((id) => "abc"[schemes[0].indexOf(id)])
          .sort((a, b) => {
            const d = (k: string) => {
              const m = this.marks.find((m) => m.kind === k)!;
              return Math.hypot(m.x - this.x, m.z - this.z);
            };
            return d(a) - d(b);
          })[0] || "a"
      );
    for (const k of "gde") if (!this.flags[k]) return k;
    if (!this.flags.vent) return "f";
    return (
      "abc"[schemes[0].findIndex((id) => !this.trip.done.includes(id))] || "D"
    );
  }
  get observation() {
    if (this.trip.replay)
      return "Con una partida más se abrirá la puerta otra vez.";
    return (
      {
        g: "Algo brilla entre las huellas de la plaza.",
        e: "En el taller se oye el aire que sale de los fuelles.",
        d: "Una rueda de cobre asoma entre las ventanas.",
        f: "El humo no deja pasar la luz. Si el aire subiera…",
        a: "En la casa azul, la luz se parte en dos.",
        b: "Hay huellas de ruedas junto a la caja de harina.",
        c: "¿Por qué tiembla la llama frente al muro?",
        D: "Tres ventanas encendidas. Evangelista espera al otro lado.",
      } as Record<string, string>
    )[this.hintSite];
  }
  get clue(): string {
    if (this.trip.replay)
      return "Vuelve a jugar en cualquiera de los tres portales.";
    if (!this.flags.g) return "La vela está en la plaza de entrada.";
    if (!this.flags.d)
      return "Busca la manivela junto a la calle de las ventanas, al poniente.";
    if (!this.flags.e)
      return "Busca los fuelles en el taller al oriente del muro.";
    if (!this.flags.vent)
      return "Lleva las dos piezas a la galería de vidrio, rumbo al campo.";
    if (!this.trip.done.includes("parejas"))
      return "Al poniente, abre las dos ventanas de la casa azul.";
    if (!this.trip.done.includes("empuja"))
      return "Al oriente, empuja la caja de harina por los rieles.";
    if (!this.trip.done.includes("ladrillos"))
      return "Busca el muro que suena hueco en la plaza central.";
    return "Sigue el camino central hasta la puerta en el campo.";
  }
  override act(g: Game) {
    const m = this.close;
    if (this.above) {
      this.light(g);
      return;
    }
    if (this.foe || !m || breakable(m)) {
      const was = this.foe;
      super.act(g);
      if (!was && m?.done && breakable(m)) {
        // Keys are hidden in real containers. Preserve their normal heart and treasure drops.
        const id = m.index;
        const tool =
          this.trip.chapter !== 1
            ? ""
            : [8 + 15 * 23, 2 + 12 * 23].includes(id)
              ? "cuerda"
              : [16 + 19 * 23, 20 + 13 * 23].includes(id)
                ? "martillo"
                : "";
        if (this.trip.chapter === 1 && this.bronze.includes(id)) {
          this.flags["bell" + id] = 1;
          this.foundTool = "la campana";
          this.glint = 4;
          g.audio.say("la campana");
          g.audio.fx("bell", 0.9, this.shards * 2);
          g.company.charge(g, this.foundTool);
          g.changed++;
        }
        if (tool && !this.flags[tool]) {
          this.flags[tool] = 1;
          g.company.charge(g, tool);
          g.audio.say(tool);
          g.audio.fx("key");
          this.foundTool = tool;
          this.glint = 3.6;
        }
      }
      if (was && !this.foe && g.company.victories % 4 === 0) g.heal();
      this.trip.flags.fights = g.company.victories;
      g.checkpoint?.();
      return;
    }
    // A visible station accepts the first deliberate tap after a resume.
    // Combat, drops, the knock-out and automatic triggers retain their timers.
    if (this.panel || this.exitTime || this.asleep>0 || g.suspended || g.company.open || g.errands.open) return;
    if (m.kind === "D" && this.hasKey) {
      this.cooldown=0;
      this.trip.flags.atGate = 1;
      g.checkpoint?.();
      super.act(g);
      return;
    }
    this.inspect(g, m.kind);
  }
  inspect(g: Game, k: string) {
    if (
      !sites[k] ||
      this.foe ||
      g.suspended ||
      g.company.open ||
      g.errands.open
    )
      return;
    g.dx = g.dz = 0;
    g.guard = g.attacking = g.aiming = g.walk = false;
    this.target = [];
    this.picked = undefined;
    this.panel = k;
    this.note = "";
    this.help = false;
    if (k === "c" && this.flags.g) g.audio.fx("wind", 0.45);
    if (this.boardEnabled) {
      const b = this.board(g),
        r = rec(b.word.id);
      if ((!r.right && !r.wrong) || r.refresh) {
        markSeen(b.word.id, true);
        this.help = true;
      }
      g.audio.say(b.word.es);
    } else if (k === "h") g.audio.say(story.evangelista);
    else g.audio.say(sites[k][1]);
    g.changed++;
  }
  answer(g: Game, i: number) {
    if (!this.boardEnabled || g.suspended) return;
    const b = this.board(g),
      ok = b.word === b.choices[i];
    const key = "help" + this.panel;
    grade(b.word, ok, this.help || !!this.flags[key]);
    if (ok) {
      this.flags["word" + this.panel] = 1;
      g.company.charge(g, b.word.es);
      g.audio.fx("sparkle");
      g.audio.say(sites[this.panel][1]);
    } else {
      this.help = true;
      this.flags[key] = 1;
      g.audio.fx("wrong");
      g.audio.say(b.word.es);
    }
    g.changed++;
    g.checkpoint?.();
  }
  closePanel(g: Game) {
    this.panel = "";
    this.hint = false;
    this.note = "";
    this.cooldown = 0.32;
    g.dx = g.dz = 0;
    g.changed++;
    g.checkpoint?.();
  }
  use(g: Game, i: number) {
    const k = this.panel,
      f = this.flags;
    if (!k || this.boardEnabled || g.suspended) return;
    const id = this.gate;
    if (id && this.trip.discovered.includes(id)) {
      this.closePanel(g);
      beginRound(this.trip, id);
      return;
    }
    let opened = false;
    if (k === "a") {
      f.shutters = (f.shutters || 0) ^ (1 << i);
      opened = f.shutters === 3;
    }
    if (k === "b") {
      f.crate = Math.min(2, Math.max(0, (f.crate || 0) + (i === 0 ? 1 : -1)));
      opened = f.crate === 2;
    }
    if (k === "c") {
      if (!f.g) {
        this.note = "Falta una luz para ver por dónde entra el aire.";
        g.audio.say("la vela");
      } else {
        opened = i === this.weak;
        this.note = opened ? "" : "Piedra maciza";
        g.audio.fx(opened ? "woodbig" : "metal");
        g.shake = 0.07;
        if (!opened) {
          f.knock = 1;
          g.audio.say("hueco");
        }
      }
    }
    if (opened) {
      this.trip.discovered.push(id);
      this.sync();
      g.audio.fx("warp");
      g.flash = 0.12;
    }
    if (k === "d" || k === "e" || k === "g") {
      f[k] = 1;
      this.note = "✓ " + sites[k][0];
    }
    if (k === "f") {
      if (!f.d || !f.e)
        this.note =
          "Falta " + (!f.d ? "la manivela" : "el par de fuelles") + ".";
      else {
        f.wind = ((f.wind || 0) + (i ? 3 : 1)) % 4;
        if (f.wind === 2) {
          f.vent = 1;
          this.note = "¡Ya salió el humo!";
          g.audio.fx("wind");
          g.flash = 0.17;
        }
      }
    }
    if (k === "p" && !f.p) {
      f.p = 1;
      this.note = "Pan caliente";
    }
    if (k === "q" && !f.q) {
      if (!f.p) this.note = "Busca pan junto al horno.";
      else {
        f.q = i + 1;
        if (!i) {
          g.heal();
          this.note = "Recuperaste un corazón.";
        } else {
          g.company.ward = true;
          this.note = "Piedad te guardará comida en el campo.";
        }
      }
    }
    if ((k === "w" && !f.cuerda) || (k === "s" && !f.martillo)) {
      this.note =
        k === "w"
          ? "La cubeta no alcanza el agua. Busca una cuerda entre las cajas y los jarrones del poniente."
          : "La puerta está atascada. Busca un martillo en los recipientes del oriente.";
      g.audio.say(k === "w" ? "cuerda" : "martillo");
      g.changed++;
      return;
    }
    if (k === "h" && f.q === 2 && !f.meal) {
      if (g.hp < g.skills.lives + g.bonus) {
        f.meal = 1;
        g.heal();
        g.heal();
        this.note = "Piedad te dejó comida en el campo.";
      } else this.note = "Piedad te guardó pan para cuando lo necesites.";
    }
    if (k === "r" && this.trip.chapter === 1 && this.shards === 4 && !f.alarm) {
      f.alarm = 1;
      for (const m of this.marks) if (m.kind === "F") m.done = true;
      g.audio.fx("bell");
      g.company.edge += 6;
      this.note = "¡Sonó la campana! Se apagaron las torres de fuego.";
    }
    if ("rsuvwh".includes(k) && !f[k]) {
      f[k] = 1;
      if (k === "r") {
        g.audio.fx("bell");
        g.company.coins += 3;
        g.company.haste += 12;
      }
      if (k === "u") {
        this.sync();
        g.company.haste += 18;
      }
      if (k === "s") {
        g.company.ward = true;
        g.blessing = true;
      }
      if (k === "v") g.company.edge += 5;
      if (k === "w") {
        g.heal();
        g.company.ward = true;
        g.audio.fx("wave");
        g.audio.say("agua");
        g.company.charge(g, "agua");
      }
      if (k === "h") g.company.ward = true;
    }
    if (k === "D") this.note = this.clue;
    g.audio.fx(opened ? "key" : "gate", 0.58);
    g.changed++;
    g.checkpoint?.();
  }
  // Leave the pilgrim's street position intact while riding underneath.
  // The only moving save data is the selected sluice and its travel time.
  get hatch() {
    return (
      this.trip.chapter === 1 &&
      ((this.panel === "b" && this.trip.discovered.includes("empuja")) ||
        (this.panel === "w" && !!this.flags.w) ||
        (this.panel === "a" && this.trip.discovered.includes("parejas")))
    );
  }
  get below() {
    return this.trip.chapter === 1 && !!this.flags.canal;
  }
  get sailing() {
    return this.below && this.flags.sail > 0;
  }
  get callSide() {
    return (
      (this.weak + this.flags.canal + (this.flags.canal === 3 ? 1 : 0)) % 2
    );
  }
  callWord(g: Game) {
    return g.pack.tasks[Math.min(2, Math.max(0, this.flags.canal - 1))].word;
  }
  get crossed() {
    return this.flags.canal === 2;
  }
  get drift() {
    return this.sailing ? 1 - this.flags.sail / 3.2 : 0;
  }
  get boatZ() {
    return 74 - 17 * (this.flags.canal - 1 + this.drift);
  }
  get boatX() {
    const u = this.drift;
    return (
      50 +
      (u < 0.28
        ? Math.sin(((u / 0.28) * Math.PI) / 2)
        : u < 0.55
          ? 1
          : Math.cos((((u - 0.55) / 0.45) * Math.PI) / 2)) *
        1.77 *
        (this.callSide ? 1 : -1)
    );
  }
  embark(g: Game) {
    if (!this.hatch || this.below || this.foe || g.suspended) return;
    this.flags.canal = this.flags.ferried ? 4 : 1;
    this.flags.sail = this.flags.misdirect = 0;
    this.target = [];
    g.walk = g.guard = g.aiming = false;
    g.tilt = 0;
    this.closePanel(g);
    g.audio.fx("wave");
    this.listen(g);
  }
  listen(g: Game) {
    if (this.below && !this.sailing && !g.suspended)
      g.audio.say(
        this.flags.canal === 4
          ? this.flags.neighbor
            ? "la puerta"
            : "ayuda"
          : this.callWord(g).es,
      );
  }
  steerBoat(g: Game, lever: number) {
    if (
      !this.below ||
      this.sailing ||
      this.flags.canal === 4 ||
      g.suspended ||
      ![0, 1].includes(lever)
    )
      return;
    const side = this.crossed ? 1 - lever : lever;
    if (side !== this.callSide) {
      this.flags.misdirect = 1;
      g.audio.fx("metal");
      g.shake = 0.06;
      this.listen(g);
    } else {
      this.flags.misdirect = 0;
      this.flags.sail = 3.2;
      g.audio.fx("gate");
      g.audio.fx("wave", 0.61);
      // The controls can be tried freely. No SRS credit for pulling levers.
      g.company.charge(g, this.callWord(g).es);
    }
    g.changed++;
    g.checkpoint?.();
  }
  saveNeighbor(g: Game) {
    const f = this.flags;
    if (
      !this.below ||
      f.canal !== 4 ||
      f.neighbor ||
      g.suspended ||
      (!f.cuerda && !f.martillo)
    )
      return false;
    f.neighbor = 1;
    g.audio.say(f.cuerda ? "cuerda" : "martillo");
    g.company.coins += 4;
    g.company.ward = true;
    g.heal();
    g.audio.fx("bell");
    g.changed++;
    g.checkpoint?.();
    return true;
  }
  land(g: Game, shortcut: boolean) {
    if (
      !this.below ||
      g.suspended ||
      (shortcut && (!this.flags.neighbor || this.flags.canal !== 4))
    )
      return;
    if (shortcut) {
      this.x = 10 * tile;
      this.z = 2.75 * tile;
      this.yaw = 0;
    }
    this.flags.sail = this.flags.canal = 0;
    g.tilt = 0;
    g.flash = 0.17;
    this.closePanel(g);
    g.audio.fx("creak");
  }
  // The city wall has its own movement plane directly above the market.
  // The ground coordinate remains valid for restoring a suspended walk.
  get above() {
    return this.flags.roof === 1;
  }
  get landing() {
    return [2, 6, 11, 16, 20].find((x) => Math.abs(this.x / tile - x) < 0.77);
  }
  get beacon() {
    const x = this.landing;
    return x === 6 ? "d" : x === 11 ? "g" : x === 16 ? "e" : "";
  }
  get fireCount() {
    return ["d", "e", "g"].filter((k) => this.flags["fire" + k]).length;
  }
  get stair() {
    const id = this.gate;
    return (
      (this.panel === "u" && this.flags.u) ||
      (this.panel === "e" && this.flags.e) ||
      (this.panel === "c" && id && this.trip.discovered.includes(id))
    );
  }
  climb(g: Game) {
    if (!this.stair || this.above || g.suspended) return;
    const col = this.panel === "u" ? 6 : this.panel === "e" ? 16 : 11;
    this.flags.roof = 1;
    this.z = 10 * tile;
    this.x = col * tile;
    this.yaw = col >= 11 ? Math.PI / 2 : -Math.PI / 2;
    this.closePanel(g);
    g.flash = 0.18;
    g.audio.fx("wind");
  }
  descend(g: Game) {
    if (!this.above || g.suspended) return;
    const col = this.landing;
    if (!col) {
      const nearest = [2, 6, 11, 16, 20].reduce((a, b) =>
        Math.abs(a * tile - this.x) < Math.abs(b * tile - this.x) ? a : b,
      );
      this.x = nearest * tile;
    } else this.x = col * tile;
    this.z = 10 * tile + 1.92;
    this.yaw = 0;
    this.flags.roof = 0;
    g.tilt = 0;
    g.flash = 0.16;
    g.audio.fx("creak");
    this.closePanel(g);
  }
  light(g: Game) {
    const k = this.beacon;
    if (!this.above || !k || this.flags["fire" + k] || g.suspended) return;
    if (!this.flags[k]) {
      g.audio.say(sites[k][1]);
      return;
    }
    const b = k === "g" ? g.pack.rounds[0] : g.pack.tasks[k === "d" ? 3 : 4];
    this.flags["fire" + k] = 1;
    g.company.charge(g, b.word.es);
    g.audio.say(b.word.es);
    g.audio.fx("bell", 1, this.fireCount * 3);
    g.flash = 0.12;
    g.heal();
    if (this.fireCount === 3) {
      g.blessing = true;
      g.company.ward = true;
      g.company.coins += 5;
    }
    g.changed++;
    g.checkpoint?.();
  }
  override canInteract(m:Mark){
    // The bellows also lead upstairs. Only the candle and the crank
    // leave an empty site, including when the tool came from a container.
    if(this.trip.chapter===1 && (m.kind==="g"||m.kind==="d") && this.flags[m.kind])return false
    return super.canInteract(m)
  }
  override get close() {
    return this.above || this.below ? undefined : super.close;
  }
  foundTool = "";
  glint = 0;
  get weak() {
    return this.flags.wall ?? 1;
  }
  override tick(g: Game, dt: number) {
    if (this.panel) return;
    if (this.below) {
      if (this.sailing) {
        this.flags.sail = Math.max(0, this.flags.sail - dt);
        if (!this.sailing) {
          if (++this.flags.canal === 4) this.flags.ferried = 1;
          g.audio.fx("bell", 0.7);
          this.listen(g);
          g.changed++;
          g.checkpoint?.();
        }
      }
      return;
    }
    if (this.glint > 0) {
      this.glint -= dt;
      if (this.glint <= 0) {
        this.foundTool = "";
        g.changed++;
      }
    }
    if (this.above) {
      const prev = this.landing;
      const dx =
        (g.dx * Math.cos(this.yaw) + g.dz * Math.sin(this.yaw)) * dt * 5.7;
      const dz =
        (g.dz * Math.cos(this.yaw) - g.dx * Math.sin(this.yaw)) * dt * 5.7;
      this.x = Math.max(2 * tile, Math.min(20 * tile, this.x + dx));
      this.z = Math.max(10 * tile - 1, Math.min(10 * tile + 1, this.z + dz));
      if (prev !== this.landing) {
        g.changed++;
        if (this.beacon) g.audio.fx("bell", 0.4);
      }
      g.walk = !!(dx || dz);
      return;
    }
    super.tick(g, dt);
    if(g.city===this)walk(this,g,dt);
    const k = this.close?.kind || "";
    if (this.focus !== k) {
      this.focus = k;
      g.changed++;
    }
    if (
      !this.foe &&
      this.cooldown <= 0 &&
      this.flags.g &&
      this.trip.chapter === 1 &&
      k === "c" &&
      !this.flags.tapped
    ) {
      this.flags.tapped = 1;
      g.audio.say("hueco");
      g.audio.fx("thud");
    }
  }
}
