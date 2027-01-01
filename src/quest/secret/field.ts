import type { Game } from "./game";
import { heading, tile, type Vault, type Mark } from "./vault";
import { startRow } from "./ravine";
import {
  validPosition,
  routePlan,
  initial,
  options,
  nextMove,
  goal,
  switchTool,
  fieldLines as lines,
} from "./fieldPuzzles";

export class FieldRoute {
  readonly sites;
  done = 0;
  packed = false;
  open = false;
  code = 0;
  hint = -1;
  ward = false;
  reveal = 0;
  pickup = 0;
  announced = "";
  constructor(
    readonly chapter: number,
    readonly v: Vault,
  ) {
    this.sites = routePlan(chapter, v.level, startRow);
  }
  get site() {
    return this.sites[this.done];
  }
  get active() {
    return (
      !!this.site &&
      this.site[0] === this.v.count &&
      (this.chapter !== 1 || this.v.level !== 1 || this.v.carrying)
    );
  }
  get kind() {
    return this.site[1];
  }
  get pattern() {
    return (this.v.level + this.chapter + this.done + Number(this.v.flip)) % 3;
  }
  get box() {
    return this.kind === "stone" || this.kind === "wheel";
  }
  get cue() {
    if (this.open)
      return this.kind === "stone" ? lines.slide : this.kind === "wheel" ? lines.wheel : lines.turn;
    if (!this.packed) return this.box ? lines.box : lines.jar;
    return lines[this.kind];
  }
  point(end: boolean, index = this.done): Mark {
    const site = this.sites[index],
      col = site[end ? 4 : 2],
      x = (this.v.flip ? this.v.width - 1 - col : col) * tile,
      z = site[end ? 5 : 3] * tile;
    return { x, z, kind: "H", done: false, index: this.v.index(x, z) };
  }
  get source() {
    return this.point(false);
  }
  get goal() {
    return this.point(true);
  }
  get target() {
    return this.point(this.packed);
  }
  get near() {
    const p = this.target;
    return Math.hypot(this.v.x - p.x, this.v.z - p.z) < 3.48 && this.v.visible(p);
  }
  guide(g: Game) {
    const v = this.v;
    if (!this.active || v.foe || this.open || g.suspended || v.asleep > 0) return;
    if (this.near) {
      g.strike();
      return;
    }
    const to = this.target;
    if (v.travel(to)) v.picked = to;
    g.changed++;
  }
  use(g: Game) {
    const v = this.v;
    if (v.cooldown > 0 || !this.active || this.open || !this.near || v.foe || g.suspended) return;
    v.target = [];
    v.picked = undefined;
    v.yaw = heading(v, this.target);
    g.dx = g.dz = g.tilt = 0;
    if (!this.packed) {
      this.packed = true;
      g.dream?.wake(g);
      g.shake = 0.1;
      const { x, z } = this.source;
      g.burst = { x, z, y: 0.76, color: 0xffd570, wood: true, pottery: !this.box };
      g.audio.fx(this.box ? "woodbig" : "shatter", 0.84);
      g.audio.fx("key", 0.74, 3, 0.19);
      this.code = initial(this.kind, this.pattern);
      this.pickup = 0.85;
      v.cooldown = 0.57;
    } else if (options(this.kind, this.pattern)) {
      this.open = true;
      g.audio.fx("lock");
    } else return this.finish(g);
    if (this.announced !== this.cue) {
      this.announced = this.cue;
      g.cue(this.cue);
    }
    g.changed++;
    g.checkpoint?.();
  }
  help(g: Game) {
    if (!this.open || g.suspended) return;
    this.hint = nextMove(this.kind, this.pattern, this.code);
    g.audio.fx("key", 0.5);
    g.changed++;
  }
  turn(g: Game, i: number) {
    if (!this.open || g.suspended || !Number.isInteger(i) || i < 0 || i >= options(this.kind, this.pattern))
      return;
    const after = switchTool(this.kind, this.pattern, this.code, i);
    this.hint = -1;
    g.audio.fx(after === this.code ? "thud" : this.kind === "glass" ? "key" : "metal", 0.55, i);
    this.code = after;
    if (goal(this.kind, this.pattern, this.code)) return this.finish(g);
    g.changed++;
    g.checkpoint?.();
  }
  private finish(g: Game) {
    const { x, z } = this.goal;
    g.burst = { x, z, y: 1.15, color: this.kind === "ice" ? 0xb7faff : 0xffe471, wood: false };
    g.audio.fx(this.kind === "ice" ? "shatter" : "gate", 0.85);
    g.audio.fx("power", 0.72, 1, 0.24);
    this.done++;
    this.open = this.packed = false;
    this.announced = "";
    this.code = 0;
    this.reveal = 1.18;
    this.ward = true;
    g.dream?.wake(g);
    this.v.cooldown = 1.18;
    g.signal("block");
    if (this.done === 1) g.cue(lines.ready);
    else g.cue("");
    g.checkpoint?.();
  }
  absorb() {
    if (!this.ward) return false;
    this.ward = false;
    return true;
  }
  save() {
    const { done, packed, open, code, ward } = this;
    return { done, packed, open, code, ward };
  }
  restore(data: ReturnType<FieldRoute["save"]>) {
    const { done, packed, open, code, ward } = data;
    if (
      ![packed, open, ward].every((b) => typeof b === "boolean") ||
      !Number.isInteger(done) ||
      done < 0 ||
      done > this.sites.length ||
      !Number.isInteger(code) ||
      code < 0 ||
      code > 63 ||
      (open && !packed)
    )
      return false;
    this.done = done;
    if (this.site?.[0] < this.v.count || (done > 0 && this.sites[done - 1][0] > this.v.count)) return false;
    if (packed && !this.active) return false;
    if (!open && code !== (packed ? initial(this.kind, this.pattern) : 0)) return false;
    if (open && !validPosition(this.kind, this.pattern, code)) return false;
    this.open = open;
    this.packed = packed;
    this.code = code;
    this.ward = ward;
    return true;
  }
}
