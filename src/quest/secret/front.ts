import { districtMap, places } from "./places";
import { direction, station } from "./encounters";
import type { Game } from "./game";
import { City, sites } from "./city";
import { tile, breakable } from "./vault";
import {
  basin,
  marshWord,
  operateBasin,
  marshPortals,
  type MarshAction,
} from "./slough";
import { regions, interior, type Device } from "./chapters";
import { beginRound, saveTrip, type Trip } from "../immersive";
import { BY_ID } from "../words";
import { rec, markSeen } from "../store";
import { learned } from "../srs";

type Point = [number, number];
const width = 25;
export const mechanisms: Record<Device, string[]> = {
  turn: ["↶", "↷"],
  lift: ["−1", "+1", "+3"],
  echo: ["I", "II", "III"],
  flow: ["←", "↑", "→"],
  pair: ["I", "II", "III"],
  shift: ["Jalar", "Empujar"],
  press: ["I", "II", "III"],
  cut: ["I", "II", "III"],
};
// A move leaves the mechanism in a stable state. Its shape is also the hint.
export function operate(type: Device, state: number, i: number, seed: number) {
  const p = seed % 3,
    r = (p + 1) % 3,
    sequence = [r, p, 3 - p - r];
  let value = state,
    goal = 0;
  switch (type) {
    case "turn":
      value = (state + (i ? 1 : 3)) % 4;
      goal = p + 1;
      break;
    case "lift":
      value = Math.max(0, Math.min(7, state + [-1, 1, 3][i]));
      goal = p + 3;
      break;
    case "flow":
      value = state ^ (i === 0 ? 3 : i === 1 ? 7 : 6);
      goal = [5, 4, 1][p];
      break;
    case "pair":
      value = state ^ (1 << i);
      goal = 7 ^ (1 << p);
      break;
    case "shift":
      value = Math.max(0, Math.min(5, state + (i ? 1 : -1)));
      goal = p + 2;
      break;
    case "press":
      value = state ^ (1 << i);
      goal = 7 ^ (1 << r);
      break;
    case "echo":
    case "cut":
      value = sequence[state] === i ? state + 1 : +(sequence[0] === i);
      goal = 3;
      break;
  }
  return { value, goal, sequence, solved: value === goal };
}
export function diagram(type: Device, state: number, seed: number) {
  const { goal, sequence } = operate(type, state, 0, seed);
  const glyph = (n: number) =>
    [1, 2, 4].map((b) => (b & n ? "◆" : "◇")).join(" ");
  if (type === "turn") return "↑→↓←"[state] + "   →   " + "↑→↓←"[goal];
  if (type === "echo" || type === "cut")
    return sequence
      .map((i, j) => (j < state ? "✓" : ["I", "II", "III"][i]))
      .join("   ·   ");
  if (type === "shift" || type === "lift") return state + "  /  " + goal;
  return glyph(state) + "  →  " + glyph(goal);
}
function plan(t: Trip) {
  const n = t.chapter,
    land = regions[n].land,
    peaceful = !!t.flags.promenade;
  let s = 601 + n * 487;
  const random = () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const a = Array.from({ length: width }, () => Array<string>(width).fill("#"));
  const clear = (x: number, y: number, r = 0) => {
    for (let i = x - r; i <= x + r; i++)
      for (let j = y - r; j <= y + r; j++)
        if (i > 0 && j > 0 && i < 24 && j < 24) a[j][i] = ".";
  };
  function line([x, y]: Point, [u, v]: Point, across = true) {
    clear(x, y);
    while (x !== u || y !== v) {
      if (x !== u && (y === v || across)) x += Math.sign(u - x);
      else y += Math.sign(v - y);
      clear(x, y);
    }
  }
  const side = n % 2 === 0 ? 1 : -1;
  const mirror = (x: number) => 12 + (x - 12) * side;
  const cfg: Record<string, Point> = {
    S: [12, 23],
    g: [12, 21],
    d: [mirror(5), 18],
    e: [mirror(19), 16],
    a: [mirror(4), 12],
    b: [mirror(19), 10],
    c: [12, 8],
    f: [12, 4],
    D: [12, 1],
    h: [mirror(15), 20],
    p: [mirror(3), 6],
    q: [mirror(21), 5],
    u: [mirror(8), 9],
    w: [mirror(16), 13],
    v: [mirror(8), 15],
    s: [mirror(16), 6],
    r: [mirror(9), 3],
  };
  // Older towns retain their saved grid and mark indices. New game sites
  // face different streets even before the deeper area opens.
  if (!t.town && !t.snapshot) t.flags.revision = 2;
  if (t.flags.revision === 2 && places[n]) {
    const approaches: Record<number, Point[]> = {
      5: [
        [6, 6],
        [18, 14],
        [11, 10],
      ],
      6: [
        [18, 18],
        [4, 8],
        [12, 11],
      ],
      7: [
        [7, 12],
        [17, 17],
        [14, 7],
      ],
      9: [
        [4, 16],
        [20, 16],
        [12, 6],
      ],
      13: [
        [7, 18],
        [20, 13],
        [6, 5],
      ],
      15: [
        [4, 10],
        [19, 17],
        [13, 6],
      ],
      17: [
        [4, 6],
        [13, 15],
        [20, 10],
      ],
      18: [
        [7, 7],
        [17, 7],
        [12, 17],
      ],
    };
    [cfg.a, cfg.b, cfg.c] = approaches[n];
  }
  if (n === 19) {
    delete cfg.b;
    delete cfg.c;
  }
  if (n === 20) {
    delete cfg.a;
    delete cfg.b;
    delete cfg.c;
  }
  if (peaceful)
    for (const k of Object.keys(cfg)) if (!"SgDhf".includes(k)) delete cfg[k];
  const corridor = land === "wall" || land === "peak" || land === "rift";
  const dense = land === "town" || land === "court" || land === "hall";
  const nodes = Object.entries(cfg);
  for (const [i, [k, [x, y]]] of nodes.entries()) {
    clear(
      x,
      y,
      k === "S" || k === "D" || (k === "g" && !peaceful)
        ? 0
        : peaceful || (dense && !["h", "u", "d", "e"].includes(k))
          ? 2
          : 1,
    );
    if (i) {
      const [, , near] = nodes
        .slice(0, i)
        .map(
          ([name, xy]) => [Math.hypot(x - xy[0], y - xy[1]), name, xy] as const,
        )
        .sort((a, b) => a[0] - b[0])[0];
      line(near, [x, y], random() > 0.5);
    }
  }
  if (peaceful) {
    clear(12, 13, 8);
    line(cfg.S, cfg.D);
  } else {
    const turns: Point[] =
      land === "peak"
        ? [
            [4, 20],
            [4, 16],
            [20, 16],
            [20, 12],
            [4, 12],
            [4, 8],
            [20, 8],
            [20, 3],
          ]
        : dense
          ? [
              [4, 20],
              [4, 4],
              [20, 4],
              [20, 20],
              [4, 20],
              [12, 12],
              [20, 12],
            ]
          : corridor
            ? [
                [7, 20],
                [7, 4],
                [17, 4],
                [17, 20],
                [7, 20],
              ]
            : [
                [12, 20],
                [3, 17],
                [3, 10],
                [8, 5],
                [17, 5],
                [21, 12],
                [19, 19],
                [12, 20],
              ];
    for (let i = 1; i < turns.length; i++)
      line(turns[i - 1], turns[i], i % 2 === 1);
    for (let i = 0; i < 4; i++)
      line(cfg["duwv"[i]], cfg["efsp"[i]], n % (i + 2) === 0);
    if (n === 2) {
      line([12, 18], [12, 21]);
      line([12, 18], cfg.d);
      line(cfg.a, cfg.v);
    }
  }
  // A narrow approach keeps the opening clue in sight. The side paths meet after the first object.
  if (!peaceful) {
    for (let row = 21; row <= 23; row++)
      for (let col = 1; col <= 23; col++) a[row][col] = col === 12 ? "." : "#";
    line([12, 20], [12, 21]);
    for (const [key, [x, y]] of nodes)
      if (y <= 20 && !["f", "D"].includes(key) && y >= 18)
        line([12, 20], [x, y]);
  }
  for (const [k, [x, y]] of nodes) a[y][x] = k;
  const available: Point[] = [];
  for (let y = 2; y < 22; y++)
    for (let x = 2; x < 23; x++)
      if (
        a[y][x] === "." &&
        Math.hypot(x - 12, y - 22) > 2.5 &&
        !(n === 7 && y < 7)
      )
        available.push([x, y]);
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [available[i], available[j]] = [available[j], available[i]];
  }
  const guards = peaceful ? 0 : 26 + Math.floor((n - 2) / 2);
  for (let i = 0; i < guards + 3; i++) {
    if (peaceful) break;
    const [x, y] = available.pop()!;
    a[y][x] = i < guards ? "GBMXMG"[(i + n) % 6] : "F";
  }
  const caches = peaceful ? [] : available.slice(0, 36 + Math.floor(n / 2));
  const cuts: Point[] = [];
  if (!peaceful) {
    const linkage = (x: number, y: number) => a[y]?.[x] && a[y][x] !== "#";
    for (let y = 3; y < 20; y++)
      for (let x = 2; x < 23; x++)
        if (
          a[y][x] === "#" &&
          ((linkage(x - 1, y) && linkage(x + 1, y)) ||
            (linkage(x, y - 1) && linkage(x, y + 1)))
        )
          cuts.push([x, y]);
  }
  const doors = (
    peaceful ? [] : [...t.assigned.map((_, i) => cfg["abc"[i]]), cfg.f, cfg.u]
  ).flatMap(([x, y], i) => {
    if (!cuts.length) return [];
    const distance = ([u, v]: Point) => Math.hypot(x - u, y - v);
    const [u, v] = cuts.sort((p, q) => distance(p) - distance(q)).shift()!;
    return [{ x: u, z: v, i }];
  });
  return { map: a.map((row) => row.join("")), caches, doors };
}
export class Frontier extends City {
  get n() {
    return this.trip.chapter;
  }
  get place() {
    return this.flags.district ? places[this.n] : undefined;
  }
  get memory() {
    return (this.trip.room ??= {});
  }
  override get paceFactor() {
    if (!this.place) return 1;
    const s = this.memory;
    return this.n === 7
      ? s.free
        ? 1.24
        : 0.77
      : s.net
        ? 0.65
        : s.greed && !s.done
          ? 0.8
          : 1;
  }
  get region() {
    return this.place ? { ...regions[this.n], ...this.place } : regions[this.n];
  }
  get marsh() {
    return this.n === 2;
  }
  get quiet() {
    return !!this.flags.promenade;
  }
  get water() {
    return (this.trip.basin ??= basin());
  }
  get done() {
    return !!this.flags.repaired;
  }
  get elect() {
    return this.trip.assigned.findIndex((id) => !this.trip.done.includes(id));
  }
  override get gamesPlayed() {
    return this.elect < 0 && !this.trip.replay;
  }
  override get hasKey() {
    if (this.place)
      return (
        !!this.memory.done && this.gamesPlayed && this.done && !this.remaining
      );
    return this.quiet
      ? !!this.flags.gift
      : this.done && this.gamesPlayed && this.remaining === 0;
  }
  get remaining() {
    return this.trip.deck.length - (this.flags.lit || 0);
  }
  get idx() {
    return this.panel ? "abc".indexOf(this.panel) : -1;
  }
  override get gate() {
    return this.place ? "" : this.trip.assigned[this.idx];
  }
  override get boardEnabled() {
    return false;
  }
  override get stair() {
    return false;
  }
  override get above() {
    return false;
  }
  readonly cuts: ReturnType<typeof plan>["doors"];
  override sync() {
    this.count = this.trip.done.length;
    for (const { x, z, i } of this.cuts) {
      const active =
        i === this.trip.assigned.length
          ? this.done
          : i > this.trip.assigned.length
            ? this.flags.u
            : this.trip.done.includes(this.trip.assigned[i]);
      if (active)
        this.map[z] = this.map[z].slice(0, x) + "." + this.map[z].slice(x + 1);
    }
  }
  override solid(x: number, z: number) {
    if (this.place) {
      const s = this.memory,
        blockAt =
          this.n === 5 && !s.damp
            ? 12
            : this.n === 9 && !s.signal
              ? 9
              : this.n === 18 && !s.sign
                ? 6
                : 0;
      if (
        blockAt &&
        Math.abs(x - 12 * tile) < 2.23 &&
        Math.abs(z - blockAt * tile) < 0.48 &&
        Math.abs(z - blockAt * tile) < Math.abs(this.z - blockAt * tile)
      )
        return true;
    }
    return this.marks.some(
      (m) =>
        !!sites[m.kind] &&
        m.kind !== "D" &&
        Math.hypot(m.x - x, m.z - z) < 0.76 &&
        Math.hypot(m.x - x, m.z - z) < Math.hypot(m.x - this.x, m.z - this.z),
    );
  }
  constructor(t: Trip) {
    if (t.flags.wall === undefined)
      t.flags.wall = Math.floor(Math.random() * 3);
    const data =
      t.flags.district && places[t.chapter] ? districtMap(t.chapter) : plan(t);
    super(t, data.map);
    this.cuts = data.doors;
    const faces = [
      "caridad",
      "vigilante",
      "piedad",
      "mundano",
      "interprete",
      "obstinado",
      "esperanza",
      "pasion",
    ] as const;
    this.campSites = data.caches
      .slice(0, 7)
      .map(([x, z], i) => [x, z, faces[(i + t.chapter) % 8]] as const);
    for (const [i, [x, z]] of data.caches.entries())
      this.marks.push({
        x: x * tile + (i % 2 ? 1 : -1) * 1.22,
        z: z * tile + 0.84,
        done: false,
        index: x + width * z,
        kind: i % 2 ? "V" : "H",
      });
    this.sync();
  }
  label(k: string) {
    if (!k) return "";
    if (this.place) return k === "D" ? "La salida" : this.place.labels[k] || "";
    if (k === "H" || k === "V")
      return k === this.hintSite && this.nextCache?.index === this.close?.index
        ? k === "H"
          ? "Romper la caja"
          : "Romper la vasija"
        : "";
    if (this.quiet)
      return (
        {
          D: "El camino",
          h: "Esperanza",
          g: "La luz",
          f: "La plaza",
        } as Record<string, string>
      )[k];
    const cfg = this.region;
    return (
      cfg.gates["abc".indexOf(k)]?.[1] ||
      (
        {
          D: "La salida",
          d: cfg.part,
          e: cfg.tool,
          g: this.marsh ? "El muelle" : "El primer fuego",
          h: cfg.guide,
          f: cfg.goal,
          r: "La campana",
          p: "El horno",
          q: "La mesa",
          u: "La puerta oculta",
          v: "El retrato",
          s: "El refugio",
          w: "El pozo",
        } as Record<string, string>
      )[k] ||
      ""
    );
  }
  get nextCache() {
    if (!this.remaining) return;
    return this.marks
      .filter((m) => !m.done && breakable(m))
      .sort(
        (a, b) =>
          Math.hypot(a.x - this.x, a.z - this.z) -
          Math.hypot(b.x - this.x, b.z - this.z),
      )[0];
  }
  override get hintSite() {
    if (this.place) return direction(this.n, this.memory)[0];
    if (this.quiet) return this.flags.gift ? "D" : this.flags.torch ? "f" : "g";
    if (this.trip.replay) return "a";
    if (this.marsh) {
      const s = this.water;
      if (s.rope === "traveler") return "h";
      if (!s.reeds) return s.full ? "g" : "a";
      if (!s.mill) return s.channel !== "mill" ? "c" : "b";
      if (!s.orchard) return "c";
      if (!s.handle)
        return s.bank === "lower"
          ? "d"
          : !s.full || s.barrel !== "jetty"
            ? "b"
            : "a";
      if (!s.plate) return "b";
      if (!s.causeway) return "f";
    } else {
      if (!this.flags.d) return "d";
      if (!this.flags.e) return "e";
      if (!this.done) return "f";
    }
    return this.elect >= 0
      ? "abc"[this.elect]
      : this.remaining
        ? (this.nextCache?.kind ?? "g")
        : "D";
  }
  override get clue() {
    if (this.place) return direction(this.n, this.memory)[1];
    const k = this.hintSite;
    if (this.quiet)
      return k === "g"
        ? "Toma una luz junto a la fuente."
        : k === "f"
          ? "Comparte la luz en la plaza."
          : "Ya puedes salir por la puerta.";
    if (this.trip.replay)
      return "Completa otra partida en un portal. Puedes elegir cualquiera.";
    if (this.marsh && !this.done) {
      const s = this.water;
      if (s.rope === "traveler") return "Jala la cuerda para sacar al viajero.";
      if (!s.reeds) return "Pisa la piedra sin cargar el barril lleno.";
      if (!s.mill)
        return "Abre el canal del molino. Vacía el barril, amárralo y suéltalo.";
      if (!s.orchard)
        return "Cambia la corriente hacia el manzano y toma la fruta.";
      if (!s.handle)
        return s.bank === "lower"
          ? "Recoge la manija en el fondo."
          : "Recupera el barril con la cuerda. Llénalo y pisa la piedra con ese peso.";
      if (!s.plate)
        return "En el muelle, recupera el barril. Amárralo, llénalo y suéltalo sobre la placa.";
      return "Levanta el puente con la manija.";
    }
    if (["C", "V", "H"].includes(k))
      return (
        "Rompe la caja o la vasija marcada en el mapa. Quedan " +
        this.remaining +
        " palabras."
      );
    if ("def".includes(k))
      return (
        (k === "f"
          ? "Junta las dos piezas y prueba el mecanismo. "
          : "Recoge la pieza marcada en el mapa. ") + this.label(k)
      );
    if (k === "g") return "Busca más cajas y vasijas para encender las luces.";
    if (k === "D") return "Ya se abrió el paso. Cruza la puerta.";
    return this.trip.discovered.includes(this.trip.assigned["abc".indexOf(k)])
      ? "Entra y completa la partida."
      : this.region.gates["abc".indexOf(k)]?.[2];
  }
  override get observation() {
    return this.clue;
  }
  get machine() {
    return this.panel === "f"
      ? this.region.switch
      : this.region.gates[this.idx]?.[0];
  }
  get seed() {
    return (this.flags.wall ?? 0) + this.n + this.idx + 1;
  }
  get state() {
    return this.flags["step" + this.panel] || 0;
  }
  get diagram() {
    return diagram(this.machine, this.state, this.seed);
  }
  get already() {
    return this.panel === "f"
      ? this.done
      : !!this.gate && this.trip.discovered.includes(this.gate);
  }
  get word() {
    const id = this.trip.deck[(this.flags.lit || 0) - 1]?.[0];
    return id ? BY_ID[id] : undefined;
  }
  empower(g: Game) {
    if (!this.remaining || this.quiet) return;
    this.flags.lit = (this.flags.lit || 0) + 1;
    const w = this.word!;
    if (!learned(rec(w.id))) markSeen(w.id, true);
    g.audio.say(w.es);
    g.company.charge(g, w.es);
    this.foundTool = w.es;
    this.glint = 3.7;
    if (this.flags.lit % 3 === 0) {
      g.heal();
      g.company.coins++;
    }
    g.changed++;
  }
  override inspect(g: Game, k: string) {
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
    this.picked = undefined;
    this.target = [];
    this.panel = k;
    this.note = "";
    this.hint = false;
    if (!this.place && k === "h" && !this.quiet && !this.flags.met) {
      this.flags.met = 1;
      this.empower(g);
    }
    g.audio.fx("bell", 0.38);
    g.changed++;
  }
  override act(g: Game) {
    const m = this.close;
    const offer = !this.foe && breakable(m) && !m?.done;
    super.act(g);
    if (offer && m?.done) {
      this.empower(g);
      g.checkpoint?.();
    }
  }
  pulse(g: Game, changed = true) {
    this.sync();
    if (changed) {
      this.empower(g);
      g.audio.fx("key");
      g.flash = 0.12;
    } else g.audio.fx("metal", 0.55);
    g.changed++;
    g.checkpoint?.();
  }
  waterMove(g: Game, a: MarshAction) {
    const s = this.water,
      next = operateBasin(s, a);
    if (next === s) {
      this.note = this.clue;
      this.pulse(g, false);
      return;
    }
    this.trip.basin = next;
    this.flags.repaired = Number(next.causeway);
    this.flags.vent = Number(next.causeway);
    this.sync();
    for (const id of marshPortals(next))
      if (!this.trip.discovered.includes(id)) this.trip.discovered.push(id);
    if (!s.rescued && next.rescued) {
      g.company.ward = true;
      g.heal();
      this.flags.fired = 1;
    }
    this.note =
      next.rescued && !s.rescued
        ? "¡Ya está a salvo!"
        : next.handle && !s.handle
          ? "Recuperaste la manija."
          : next.bank === "lower"
            ? "El peso reveló una manija."
            : next.plate && !s.plate
              ? "La placa se hundió."
              : next.mill && !s.mill
                ? "¡El molino gira!"
                : next.causeway
                  ? "El paso está abierto."
                  : "";
    if (s.bank !== next.bank) {
      const k =
        next.bank === "lower" ? "d" : next.bank === "island" ? "b" : "g";
      const m = this.marks.find((m) => m.kind === k)!;
      this.x = m.x;
      this.z = m.z + 1.4;
      this.yaw = 0;
      this.cooldown = 0.6;
      g.flash = 0.2;
      this.panel = k;
    }
    g.audio.say(marshWord(a).es);
    this.pulse(g, false);
    g.audio.fx("wave", 0.45);
  }
  get canLight() {
    return (
      !this.quiet && this.remaining > 0 && !this.flags["lamp" + this.panel]
    );
  }
  lightOnce(g: Game) {
    if (!this.canLight || !["g", "D"].includes(this.panel)) return;
    this.flags["lamp" + this.panel] = 1;
    this.note = "Hay más palabras en las cajas y las vasijas.";
    this.pulse(g);
  }
  override use(g: Game, i: number) {
    if (!this.panel || g.suspended) return;
    const f = this.flags,
      k = this.panel;
    if (this.place) {
      const s = this.memory;
      const action = station(this.n, k, s).choices[i];
      if (
        !action ||
        action.disabled ||
        !Object.keys(action.changes).some((x) => s[x] !== action.changes[x])
      )
        return;
      Object.assign(s, action.changes);
      this.note = action.result;
      if (action.gift === 1) {
        if (!g.heal()) g.company.coins += 2;
      }
      if (action.gift === 2) g.company.coins += 4;
      if (action.gift === 3) {
        g.company.ward = true;
        g.company.edge += 3;
      }
      if (!s["heard" + k]) {
        s["heard" + k] = 1;
        const word =
          BY_ID[this.trip.deck[(s.words || 0) % this.trip.deck.length]?.[0]];
        if (word) {
          s.words = (s.words || 0) + 1;
          g.company.charge(g, word.es);
          g.audio.say(word.es);
          this.foundTool = word.es;
          this.glint = 3.7;
        }
      }
      g.audio.fx(action.changes.done ? "warp" : "bell");
      g.flash = 0.13;
      g.changed++;
      g.checkpoint?.();
      return;
    }
    if (this.quiet) {
      if (k === "g") f.torch = 1;
      if (k === "f" && f.torch) f.gift = 1;
      this.note = this.clue;
      this.pulse(g);
      return;
    }
    if (i === -1 && this.gate && this.already) {
      const id = this.gate;
      this.closePanel(g);
      beginRound(this.trip, id);
      return;
    }
    if (k === "g" || k === "D") {
      this.lightOnce(g);
      return;
    }
    if (k === "d" || k === "e") {
      if (!f[k]) {
        f[k] = 1;
        this.note = "✓ " + this.label(k);
        this.pulse(g);
      }
      return;
    }
    if (k === "h" && !f.spoken) {
      f.spoken = i + 1;
      if (i === 1) {
        g.company.ward = true;
        this.note = "Recibiste protección.";
      } else {
        g.company.sight += 24;
        this.note = this.clue;
      }
      this.pulse(g);
      return;
    }
    if (this.machine && !this.already) {
      if (k === "f" && (!f.d || !f.e)) {
        this.note = "Falta una pieza. " + this.label(f.d ? "e" : "d");
        this.pulse(g, false);
        return;
      }
      const m = operate(this.machine, this.state, i, this.seed);
      f["step" + k] = m.value;
      if (m.solved) {
        if (k === "f") {
          f.repaired = f.vent = 1;
          this.note = "Se abrió el paso.";
        } else {
          this.trip.discovered.push(this.gate);
          g.audio.fx("warp");
        }
      }
      if (!f["seen" + k + i]) {
        f["seen" + k + i] = 1;
        this.pulse(g);
      } else this.pulse(g, false);
      return;
    }
    if ("pqrusvw".includes(k)) {
      if (k === "r") f.fireg = 1;
      if (k === "w" || k === "s") {
        if (this.flags.fights < 1) {
          this.note = "Primero vence a una criatura.";
          return;
        }
        f[k === "w" ? "cuerda" : "martillo"] = 1;
      }
      super.use(g, i);
      if (f[k]) {
        this.empower(g);
        g.checkpoint?.();
      }
    }
  }
  get canExploreAgain() {
    return (
      !!places[this.n] &&
      !this.place &&
      this.hasKey &&
      !!(this.trip.cleared || this.memory.done)
    );
  }
  enterDistrict(g: Game) {
    const t = this.trip,
      previous = t.snapshot;
    t.supplies = { ...g.company.save(), spent: 0, cleared: 0 };
    t.flags.district = 1;
    t.snapshot = t.chamber || "";
    if (saveTrip(t)) location.reload();
    else {
      t.snapshot = previous;
      t.flags.district = 0;
      t.warning = "No hay espacio para guardar.";
      this.exitTime = 0;
      g.changed++;
    }
  }
  cross(g: Game) {
    if (
      places[this.n] &&
      !this.place &&
      !this.trip.cleared &&
      !this.memory.done
    ) {
      this.enterDistrict(g);
      return true;
    }
    if (this.quiet) {
      this.flags.promenade = 0;
      this.flags.gift = 1;
      this.trip.departure = true;
      this.trip.snapshot = "";
      saveTrip(this.trip);
      location.reload();
      return true;
    }
    if (!interior[this.n]) return false;
    const t = this.trip;
    t.flags.inner = 1;
    t.snapshot = t.summit;
    if (!saveTrip(t)) {
      t.flags.inner = 0;
      t.snapshot = t.town;
      t.warning = "No hay espacio para guardar.";
      this.exitTime = 0;
      return true;
    }
    location.reload();
    return true;
  }
}
