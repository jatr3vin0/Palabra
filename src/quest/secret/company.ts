import type { Game } from "./game";
import { heading, tile, type Mark, type Vault } from "./vault";
import {cityCamps} from "./city"
import { powerOf } from "./ravine";
import { story } from "./stories";
import { fairLines as F } from "./fairLines";
import { N } from "./ravineLines";

// The Fair and the final four chapters have their own shopkeepers.
// The earlier roads put a visitor beside a real cache, even after it breaks.
export const travelers = {
  caridad: ["Caridad", story.gift, story.reinforce, "shield", 0],
  esperanza: ["Esperanza", story.friend, story.stand, "water", 0],
  piedad: ["Piedad", F.share, F.thanks, "heart", 1],
  interprete: ["Intérprete", story.interprete, story.stand, "bulb", 1],
  vigilante: ["Vigilante", story.watch, story.stand, "blade", 2],
  mundano: ["Sr. Mundano", N.toll, N.thief, "bridge", 3],
  obstinado: ["Obstinado", story.stubborn, story.joker, "walk", 0],
  pasion: ["Pasión", N.greed, N.mean, "diamond", 1],
} as const;
type Face = keyof typeof travelers;
type Camp = readonly [number, number, Face];
const camps: Record<number, Camp[]> = {
  11: [
    [7, 9, "caridad"],
    [3, 3, "interprete"],
  ],
  12: [
    [1, 11, "piedad"],
    [11, 5, "obstinado"],
  ],
  13: [
    [10, 12, "vigilante"],
    [1, 6, "esperanza"],
  ],
  2: [
    [11, 17, "esperanza"],
    [2, 17, "vigilante"],
    [17, 6, "mundano"],
    [1, 12, "piedad"],
  ],
  3: [
    [11, 17, "caridad"],
    [1, 15, "interprete"],
    [17, 14, "pasion"],
    [19, 3, "vigilante"],
  ],
  4: [
    [12, 19, "piedad"],
    [2, 17, "vigilante"],
    [1, 9, "mundano"],
    [17, 2, "esperanza"],
  ],
  5: [
    [8, 24, "interprete"],
    [17, 22, "pasion"],
    [13, 12, "vigilante"],
    [7, 3, "piedad"],
  ],
  6: [
    [11, 24, "caridad"],
    [2, 22, "piedad"],
    [4, 13, "mundano"],
    [4, 10, "vigilante"],
  ],
  7: [
    [11, 21, "piedad"],
    [1, 19, "pasion"],
    [19, 15, "vigilante"],
    [2, 5, "interprete"],
  ],
};
export const counterOffer = (face: Face) => face === "mundano" || face === "pasion" || face === "obstinado";
type Stop = { id: number; face: Face; cost: number; mark: Mark; x: number; z: number };
const sites = new WeakMap<Vault, Stop[]>();

const friends = ["caridad", "esperanza", "vigilante", "piedad", "interprete", "guardia", "mama", "paciencia"];
export class Company {
  coins = 0;
  ally = "";
  victories = 0;
  joined = false;
  enlist(g: Game, face: string) {
    // Only a willing friend can answer a counter. A second meeting
    // cannot refill it or take the first friend's place.
    if (this.ally || !friends.includes(face)) return;
    this.ally = face;
    g.changed++;
  }
  get ready() {
    return !!this.ally && this.victories >= 3 && !this.joined;
  }
  answer() {
    if (!this.ready) return false;
    this.joined = true;
    return true;
  }
  spent = 0;
  cleared = 0;
  ward = false;
  edge = 0;
  trap = false;
  haste = 0;
  sight = 0;
  word = "";
  open?: Stop;
  reply = "";
  nearby?: Stop;
  stops(g: Game, v: Vault) {
    const old = sites.get(v);
    if (old) return old;
    const plan = g.level === 1 ? 10 + v.level : g.level;
    if (g.level >= 8 || !camps[plan]) return [];
    const stops = (g.city?(g.city.campSites??cityCamps):camps[plan]).map(([col, row, face], i) => {
      const x = (v.flip ? v.width - 1 - col : col) * tile,
        z = row * tile;
      const mark = v.marks.find((m) => m.index === v.index(x, z) && "HVC".includes(m.kind))!;
      // Leave the center line clear for a guided walk and keep well inside
      // the real floor tile. The same side of the cache mirrors with the road.
      const dx = (v.flip ? -1 : 1) * (i % 2 ? -1 : 1);
      return {
        face,
        id: 1 << (i + (g.level === 1 ? (v.level - 1) * 2 : 0)),
        mark,
        cost: travelers[face][4],
        x: x + dx * 1.26,
        z: z + (mark.z > z ? -1 : 1) * 0.94,
      };
    });
    sites.set(v, stops);
    return stops;
  }
  nearest(g: Game, v: Vault, radius: number) {
    let near: Stop | undefined;
    if (g.city?.above || g.city?.below || v.foe || v.asleep > 0 || v.exitTime || g.harbor?.reveal || g.phase !== "vault") return;
    for (const s of this.stops(g, v)) {
      const d = Math.hypot(s.x - v.x, s.z - v.z);
      if (d < radius && v.visible(s)) {
        near = s;
        radius = d;
      }
    }
    return near;
  }
  tick(g: Game, v: Vault, dt: number) {
    const near = g.level < 8 ? this.nearest(g, v, 5.4) : undefined;
    if (near !== this.nearby) {
      this.nearby = near;
      g.changed++;
    }
    for (const key of ["haste", "sight"] as const)
      if (this[key] > 0) {
        this[key] = Math.max(0, this[key] - dt);
        if (!this[key]) g.changed++;
      }
  }
  meet(g: Game) {
    const v = g.vault;
    if (!v || g.suspended || !g.moving || g.motion > 0 || this.open) return;
    const s = this.nearest(g, v, 5.4);
    if (!s) return;
    this.open = s;
    this.reply = this.cleared & s.id ? story.joker : this.spent & s.id ? travelers[s.face][2] : "";
    g.attacking = g.guard = g.aiming = g.walk = false;
    g.dx = g.dz = g.tilt = 0;
    v.picked = undefined;
    v.target = [];
    v.yaw = heading(v, s);
    this.speak(g);
    g.changed++;
  }
  speak(g: Game) {
    if (!this.open || g.suspended) return;
    const face = this.open.face;
    const line = this.reply || travelers[face][1];
    if (g.audio.sayAs) g.audio.sayAs(face, line, false);
    else g.audio.say(line);
  }
  close(g: Game) {
    if (!this.open || g.suspended) return;
    this.open = undefined;
    this.reply = "";
    g.audio.stop();
    g.changed++;
  }
  deal(g: Game, inspect = false) {
    const s = this.open;
    if (!s || g.suspended || this.reply || this.spent & s.id) return;
    if (inspect ? !this.word : this.coins < s.cost) return;
    this.spent |= s.id;
    if (!inspect) this.coins -= s.cost;
    this.reply = travelers[s.face][2];
    if (inspect) this.word = "";
    if (!counterOffer(s.face)) {
      this.enlist(g, s.face);
      if (inspect) this.sight = Math.max(60, this.sight);
    }
    if (inspect && counterOffer(s.face)) {
      this.cleared |= s.id;
      this.reply = story.joker;
      this.coins += 2;
      this.sight = 60;
    } else
      switch (s.face) {
        case "caridad":
          this.ward = true;
          g.blessing = true;
          break;
        case "vigilante":
          this.edge += 4;
          break;
        case "esperanza":
          this.haste += 25;
          g.heal();
          break;
        case "piedad":
          g.heal();
          g.heal();
          this.ward = true;
          break;
        case "interprete":
          this.sight = 90;
          this.ward = true;
          break;
        default:
          this.trap = true;
      }
    g.audio.fx(!inspect && counterOffer(s.face) ? "wrong" : "sparkle");
    this.speak(g);
    g.changed++;
    g.checkpoint?.();
  }
  defeat(g: Game) {
    this.victories++;
    if (g.level >= 8) return;
    const n = this.trap ? 4 : 1;
    this.trap = false;
    this.coins += n;
    g.signal("coin", n);
    g.audio.fx("key", 0.43, 1);
  }
  charge(g: Game, word: string) {
    if (g.level >= 9) return;
    this.word = word;
    g.changed++;
  }
  get power() {
    return powerOf(this.word);
  }
  invoke(g: Game) {
    const v = g.vault;
    if (
      !this.word ||
      g.suspended ||
      !g.moving ||
      g.phase !== "vault" ||
      !v ||
      v.asleep > 0 ||
      v.exitTime ||
      g.harbor?.reveal ||
      g.fair?.flight ||
      g.fair?.mechanism
    )
      return;
    const power = this.power;
    g.audio.say(this.word);
    this.word = "";
    switch (power) {
      case "heart":
        g.heal();
        this.ward = true;
        break;
      case "shield":
        this.ward = true;
        g.blessing = true;
        break;
      case "flame":
        this.edge += 3;
        break;
      case "walk":
        this.haste += 18;
        break;
      case "key":
        if (g.fair) g.fair.purse += 2;
        else this.coins += 2;
        this.sight = 45;
        break;
      case "bulb":
        this.sight = 45;
        this.ward = true;
        break;
    }
    const at = v.foe ?? { x: v.x - Math.sin(v.yaw) * 2.6, z: v.z - Math.cos(v.yaw) * 2.6 };
    g.burst = { ...at, y: 1.32, color: power === "flame" ? 0xff8244 : 0x64ffff, wood: false };
    g.audio.fx("power", 0.78);
    g.changed++;
    g.checkpoint?.();
  }
  absorb() {
    if (!this.ward) return false;
    this.ward = false;
    return true;
  }
  save() {
    const { ally, victories, joined, coins, spent, cleared, ward, edge, trap, haste, sight, word } = this;
    return { ally, victories, joined, coins, spent, cleared, ward, edge, trap, haste, sight, word };
  }
  restore(g: Game, q?: ReturnType<Company["save"]>) {
    if (!q) return;
    const safe = (n: number, max: number) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
    this.ally = friends.includes(q.ally) ? q.ally : "";
    this.victories = safe(q.victories, 100);
    this.joined = q.joined === true;
    this.ward = q.ward === true;
    this.edge = safe(q.edge, 200);
    if (g.level >= 9) return;
    this.coins = safe(q.coins, 200);
    this.spent = safe(q.spent, g.trip?.chapter===1?255:g.trip?127:63);
    this.cleared = safe(q.cleared, g.trip?.chapter===1?255:g.trip?127:63) & this.spent;
    this.trap = q.trap === true;
    this.sight = q.sight >= 0 && q.sight <= 90 ? Number(q.sight) : 0;
    this.haste = q.haste >= 0 && q.haste <= 900 ? Number(q.haste) : 0;
    const cards = [...g.pack.tasks, ...g.trip?g.pack.rounds:g.pack.rounds.slice(0, 4)];
    const found=g.trip&&(q.word==="la campana"&&g.city?.shards||(q.word==="cuerda"||q.word==="martillo"||q.word==="agua")&&g.trip.flags[q.word==="agua"?"w":q.word]);
    this.word = found || cards.some((b) => b.choices.some((w) => w.es === q.word)) ? q.word : "";
  }
}
