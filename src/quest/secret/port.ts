import { hillPlan, ascent, hillFriends, spin, windHint } from "./hill";
import { chooseHour,clockCalls,deliveryLine,lines } from "./directions";
import { passPlan, helper, region, friends, sisters, beam, pushCrate, pushHint } from "./pass";
import { story } from "./stories";
import { towerPlan, clockHint, clockStart, districtFor, neighbor, lanternWords, townLines as T } from "./tower";
import { canyonPlan, reflect, rollStone, steppingWord, stoneHint, sunLines as S } from "./canyon";
import { Vault, tile, heading, type Point } from "./vault";
import type { Game } from "./game";
import { crossing as L } from "../spoken";
import { prompts as P, harborLines as H } from "./prompts";
import { grade, mix, type Lesson } from "./lesson";
import { clash } from "../clash";

// Map coordinates are shared by walking, the map, art and route finding.
// A single lake joins the quays. Missing spans become solid in sequence.
export const turnInstruction = lines.turn;
export const valleyRoutes=["UWARNQLPIOD","UWANRQPLIOD"] as const;
let previousHour=0;
export const itinerary = "UWANRQLPIOD";
export const spans: Record<string, number> = { "=": 3, "+": 6, "~": 9 };
export const isChest = (k: string) => "UNLWRPO".includes(k);
export const landmark = (k: string) =>
  k === "A"
    ? H.mill
    : k === "Q"
      ? H.bells
      : k === "I"
        ? H.fountain
        : k === "D"
          ? L.door
          : k === "O"
            ? lines.key
            : k === "C"
              ? H.treasure
              : L.treasure;
export function portPlan() {
  const grid = Array.from({ length: 21 }, () => Array<string>(21).fill("#"));
  const line = (a: number, b: number, c: number, d: number) => {
    const n = Math.max(Math.abs(a - c), Math.abs(b - d));
    for (let i = 0; i <= n; i++) grid[b + Math.sign(d - b) * i][a + Math.sign(c - a) * i] = ".";
  };
  const box = (a: number, b: number, c: number, d: number) => {
    for (let y = b; y <= d; y++) line(a, y, c, y);
  };
  // A projecting pier, the market loop and a quiet cove off the bakery.
  line(10, 19, 10, 17);
  box(9, 16, 11, 17);
  line(10, 16, 5, 16);
  line(5, 16, 5, 14);
  line(5, 14, 14, 14);
  line(7, 16, 7, 14);
  line(5, 15, 2, 15);
  line(2, 15, 2, 17);
  line(11, 16, 15, 16);
  line(13, 16, 13, 14);
  box(14, 14, 15, 16);
  line(15, 15, 18, 15);
  line(18, 15, 18, 17);
  // A canal and a loop around the bell tower.
  line(14, 13, 14, 10);
  box(13, 9, 15, 10);
  line(14, 9, 14, 7);
  line(14, 7, 10, 7);
  line(10, 7, 10, 10);
  line(10, 10, 13, 10);
  line(12, 7, 12, 5);
  line(12, 5, 15, 5);
  line(15, 5, 15, 7);
  line(15, 9, 18, 9);
  line(18, 9, 18, 6);
  line(18, 6, 17, 6);
  // Aqueduct, fountain garden, stair to the lake.
  line(9, 9, 6, 9);
  box(3, 8, 6, 10);
  line(4, 10, 4, 12);
  line(4, 12, 1, 12);
  line(3, 8, 3, 5);
  line(3, 5, 7, 5);
  line(7, 5, 7, 7);
  line(7, 7, 5, 7);
  line(5, 7, 5, 8);
  line(3, 6, 1, 6);
  line(1, 6, 1, 4);
  line(4, 4, 4, 2);
  line(4, 2, 10, 2);
  box(9, 1, 11, 2);
  const marks: Record<string, number[][]> = {
    S: [[10, 19]],
    U: [[10, 16]],
    W: [[5, 14]],
    A: [[14, 14]],
    N: [[14, 9]],
    R: [[12, 5]],
    Q: [[10, 9]],
    L: [[4, 9]],
    P: [[7, 5]],
    I: [[4, 5]],
    O: [[6, 2]],
    D: [[10, 1]],
    "=": [
      [14, 13],
      [14, 12],
      [14, 11],
    ],
    "+": [
      [7, 9],
      [8, 9],
      [9, 9],
    ],
    "~": [
      [4, 4],
      [4, 3],
    ],
    G: [
      [7, 16],
      [12, 14],
      [15, 6],
      [3, 7],
      [9, 2],
    ],
    B: [
      [5, 15],
      [11, 7],
      [18, 8],
      [2, 12],
      [5, 6],
    ],
    M: [
      [14, 10],
      [3, 10],
      [14, 7],
      [7, 6],
    ],
    F: [
      [10, 14],
      [10, 8],
      [3, 5],
    ],
    C: [
      [2, 17],
      [18, 17],
      [17, 6],
      [1, 12],
      [1, 4],
    ],
    H: [
      [11, 17],
      [15, 10],
      [15, 5],
      [6, 10],
    ],
    V: [
      [9, 17],
      [15, 16],
      [13, 9],
      [3, 8],
      [11, 2],
    ],
  };
  for (const [k, coords] of Object.entries(marks)) for (const [x, z] of coords) grid[z][x] = k;
  return grid.map((row) => row.join(""));
}

// Ports are N E S W bits. Follow only pieces connected at BOTH ends.
const bits = [1, 2, 4, 8],
  dx = [0, 1, 0, -1],
  dy = [-1, 0, 1, 0];
export const turnPipe = (p: number) => ((p << 1) & 15) | (p >> 3);
// The inlet is on the left of the first piece. The outlet drains out of
// the last piece on the right. Decorative dead ends need no adjustment.
export const layouts = [
  [10, 12, 6, 6, 9, 5, 3, 10, 10],
  [12, 6, 12, 3, 9, 5, 6, 12, 3],
];
export function flow(tiles: number[]) {
  const wet = new Set<number>();
  if (tiles[0] & 8) wet.add(0);
  for (const i of wet)
    for (let d = 0; d < 4; d++) {
      const x = (i % 3) + dx[d],
        y = Math.floor(i / 3) + dy[d],
        j = x + 3 * y;
      if (x >= 0 && x < 3 && y >= 0 && y < 3 && tiles[i] & bits[d] && tiles[j] & bits[(d + 2) % 4]) wet.add(j);
    }
  return { wet, full: wet.has(8) && !!(tiles[8] & 2) };
}
export function bellWords(p: Lesson) {
  const first = p.rounds[0];
  const picks = [first.word];
  for (const w of [p.tasks[0].word, p.rounds[1].word, p.tasks[1].word, p.tasks[2].word, p.tasks[3].word]) {
    if (picks.every((a) => a.id !== w.id && !clash(a, w))) picks.push(w);
    if (picks.length === 3) return picks;
  }
  return first.choices;
}

export class Harbor extends Vault {
  tour:string=itinerary;
  carriedWord="";
  targetHour=8;
  // Only a new game advances the draw. Creating scenery or restoring a
  // saved clock must not consume the next hour.
  startClock(){
    try {
      const last = Number(sessionStorage.getItem("sw:lastHour"));
      if(last===this.targetHour)this.targetHour=previousHour=chooseHour(last);
      [this.hour,this.quarter]=clockStart(this.flip,this.targetHour);
      sessionStorage.setItem("sw:lastHour",String(this.targetHour));
    } catch { /* Private browsing can deny session storage. */ }
  }
  get clockLine(){return clockCalls[this.targetHour];}
  mask=0;
  extra=false;
  stone: number;
  device: "bells" | "water" | "stone" | "steps" | "clock" | "lights" | "cargo" | "ray" | "wind" | "cloud" | "visit" | "echo" | "wheel" | "garden" | "coffer" | "trade" | null = null;
  sequence = mix([0, 1, 2]);
  notes = 0;
  hinted = -1;
  pieces: number[];
  reveal = 0;
  change = 0;
  hour = 0;
  quarter = 0;
  constructor(
    flip = false,
    readonly canyon = false,
    readonly tower = false,
    readonly pass=false,
    readonly hill=false,
    lake?:string[],
    required=13,
  ) {
    super(1, false, flip, lake??(hill?hillPlan():pass?passPlan():tower ? towerPlan() : canyon ? canyonPlan() : portPlan()),lake?required:hill?11:10);
    if(!lake){
      if(hill)this.patrol([[2,23,"B"],[2,13,"X"]]);
      else if(canyon)this.patrol([[1,16,"B"],[12,13,"M"],[3,3,"G"]]);
      else if(!tower&&!pass)this.patrol([[3,15,"G"],[18,16,"M"],[1,5,"B"],[15,15,"B"],[12,6,"G"],[6,8,"M"]]);
    }
    if(pass)this.tour=valleyRoutes[Number(flip)];
    if(tower)this.targetHour=previousHour=chooseHour(previousHour);
    [this.hour,this.quarter]=clockStart(flip,this.targetHour);
    this.mask=flip?7:3;
    if(hill){this.tour=ascent;this.mask=flip?198:107;}
    this.stone = pass?(flip?24:0): flip ? reflect(0) : 0;
    this.pieces = layouts[+flip].map((m, i) => {
      for (let t = 0; t < 1 + (i % 3); t++) m = turnPipe(m);
      return m;
    });
  }
  // The outdoor maps use hall 1 for geometry in every chapter. Their
  // wounded guards still raise a shield until the traveler counters.
  get armored(){
    return super.armored || (this.foe?.kind==="G" && this.life<=2 && this.blocked<=0);
  }
  get shortcut() {
    return this.canyon && this.marks.some((m) => m.kind === "C" && m.z === 16 * tile && m.done);
  }
  get feathers(){return this.marks.filter(m=>m.kind==="Z"&&m.done).length;}
  get chimes() {
    return this.marks.filter(m=>m.kind==="J"&&m.done).length;
  }
  opened(row:number){
    return this.marks.some(m=>m.kind==="J" && m.done && (this.pass?region(m.z)===region(row*tile):districtFor(Math.round(m.z/tile))===districtFor(row)));
  }
  get talking(){return this.hill&&this.objective==="K" || (this.tower||this.pass) && neighbor(this.objective);}
  get speaker(){return (this.hill?hillFriends:this.pass?friends:sisters)[Math.floor(this.stage/3)];}
  get intro(){
    if(this.hill)return [story.evangelista,story.interprete,story.discrecion,this.extra?story.dear:story.watch][Math.floor(this.stage/3)];
    return (this.pass?[story.fiel,story.interprete,story.watch]:[story.discrecion,story.prudencia,story.caridad])[Math.floor(this.stage/3)];
  }
  get saying(){
    if(this.device==="visit")return [story.friend,story.stubborn,story.gift][this.host];
    return this.device==="cargo"?story.push:story.light;
  }
  private get host(){return region(this.pending?.z??this.z)}
  locationName(k: string):string {
    if(this.hill){
      if(k==="K")return T.help;
      if(k==="Z")return T.secret;
      if(k==="J"||k==="Q")return H.mill;
      if(k==="A")return T.water;
      if(k==="I")return S.bridge;
    }
    if(this.pass){
      if(neighbor(k)||k==="Y")return T.help;
      if(k==="J")return story.wall;
      if(k==="A")return "puente";
      if(k==="Q")return "botón";
      if(k==="I")return "espejo";
    }
    if(this.tower){
      if(neighbor(k))return T.help;
      if(k==="J")return T.bell;
      if(k==="A")return T.water;
      if(k==="Q")return T.clock;
      if(k==="I")return T.star;
    }
    if (this.canyon) {
      if (k === "A") return S.tower;
      if (k === "Q") return S.crystal;
      if (k === "I") return S.bridge;
    }
    return landmark(k);
  }
  // One physical destination and one prize, used by the voice, compass,
  // interaction, map pins and quiz. A puzzle opens before a span can rise.
  get mission(){
    const k=this.objective;
    const mark=this.marks.find(m=>m.kind===k)!;
    const passage="AQI".includes(k);
    const icon= k==="O"?"key":k==="D"?"exit":this.talking?"talk":
      !passage?"chest":this.hill?(k==="A"?"water":k==="Q"?"mill":"bridge"):this.pass?(k==="A"?"bridge":k==="Q"?"plate":"mirror"):
      this.tower?(k==="A"?"water":k==="Q"?"clock":"star"):
      this.canyon?(k==="A"?"mountain":k==="Q"?"diamond":"bridge"):
      k==="A"?"mill":k==="Q"?"bell":"water";
    const prize=k==="O"?"key":k==="D"?"scroll":passage?(this.stage===2?"passage":"puzzle"):
      this.needsCargo?"token":"word";
    const label=passage ? deliveryLine(this.hill?6:this.pass?5:this.tower?4:this.canyon?3:2,k,this.carriedWord)
      : k==="O"?lines.key:k==="D"?lines.gate:this.locationName(k);
    return {mark,icon,prize,label} as const;
  }
  get needsCargo(){return "WRP".includes(this.objective);}
  get stage() {
    return this.count;
  }
  // A correct word at a district entrance reveals the nearest hidden cove.
  get secrets() {
    return this.marks.filter((m) => m.kind === "C" && !m.done && this.found.has(m.index));
  }
  bellKnown(row:number){
    return this.stage>(this.pass?region(row*tile):districtFor(row))*3;
  }
  get waypoints() {
    const options = this.secrets
      .filter((m) => this.path(m).length)
      .sort((a, b) => this.path(a).length - this.path(b).length);
    const nearby =
      options[0] ??
      this.marks
        .filter((m) => "HV".includes(m.kind) && !m.done && this.found.has(m.index) && this.reachable(m.index))
        .sort((a, b) => this.path(a).length - this.path(b).length)[0];
    const items=nearby ? [...this.destinations, nearby] : this.destinations;
    if(this.tower||this.pass){
      const bell=this.marks.filter(m=>m.kind==="J"&&!m.done&&this.bellKnown(Math.round(m.z/tile))&&this.reachable(m.index)).sort((a,b)=>this.path(a).length-this.path(b).length)[0];
      if(bell)items.push(bell);
      if(this.pass){
        const visitor=this.marks.filter(m=>m.kind==="Y"&&!m.done&&this.reachable(m.index))
          .sort((a,b)=>this.path(a).length-this.path(b).length)[0];
        if(visitor)items.push(visitor);
        if(this.hill){
          const plume=this.marks.filter(m=>m.kind==="Z"&&!m.done&&this.bellKnown(m.z/tile)&&this.reachable(m.index))
            .sort((a,b)=>this.path(a).length-this.path(b).length)[0];
          if(plume)items.push(plume);
        }
      }
    }
    return items;
  }
  private district = -1;
  private connected = new Set<number>();
  reachable(index: number) {
    if (this.district !== this.stage) {
      this.district = this.stage;
      const n = this.width;
      this.connected = new Set([this.start.index]);
      for (const i of this.connected)
        for (const j of [i + 1, i - 1, i + n, i - n])
          if (this.floor((j % n) * tile, Math.floor(j / n) * tile)) this.connected.add(j);
    }
    return this.connected.has(index);
  }
  private bend?: { from: number; end: number; path: { x: number; z: number }[] };
  // Look one turn ahead when it is safe to walk the diagonal. Otherwise
  // a chest stop just before a T can look like an instruction to walk off it.
  bearing(goal: { x: number; z: number }) {
    const from = this.index(this.x, this.z),
      end = this.index(goal.x, goal.z);
    if (this.bend?.from !== from || this.bend.end !== end)
      this.bend = { from, end, path: this.path(goal).slice(1, 3) };
    const [first, next] = this.target.length ? this.target : this.bend.path;
    if (next && this.visible(next, this, true)) return next;
    return first ?? goal;
  }
  get hasKey() {
    return this.stage >= this.need;
  }
  get doorReady() {
    return this.hasKey && Math.hypot(this.exit.x - this.x, this.exit.z - this.z) < 2.87;
  }
  get returnPortalScale() {
    return 0;
  }
  get objective() {
    return this.tour[this.stage] ?? "D";
  }
  isDeliveryChest(k: string) {
    return isChest(k) && k !== "O" && !((this.tower||this.pass) && neighbor(k));
  }
  get goal():string {
    if (this.close) return this.requestHere;
    if (this.talking) return T.help;
    if (this.isDeliveryChest(this.objective)) {
      const chest = this.destinations[0];
      if (this.target.length || (chest && Math.hypot(this.x-chest.x,this.z-chest.z) < 2.5*tile && this.visible(chest,this,true))) return L.follow;
      return P.chest;
    }
    return this.mission.label;
  }
  private get requestHere() {
    const k = this.close?.kind;
    if(this.hill&&(k==="K"||k==="Z"))return this.locationName(k);
    if(this.pass&&k&&(k==="J"||k==="Y"||neighbor(k)))return this.locationName(k);
    if(this.tower&&k==="J")return T.bell;
    if(this.tower && this.talking && k===this.objective)return this.intro;
    return k === "V" ? L.hit : k === "H" ? L.break : k === "C" ? H.treasure : k==="O"?lines.open:this.mission.label;
  }
  get request() {
    if (this.foe) return super.request;
    if(this.tower && this.clock<2.65 && !this.target.length && !this.close && this.stage===0)return this.intro;
    if (!this.tower && !this.pass && this.stage === 0 && this.clock < 2.64 && !this.target.length && !this.close) return P.chest;
    if (this.close) return this.requestHere;
    if (this.target.length && !this.carrying && this.stage<9) return !this.tower && this.stage === 3 ? H.cross : L.follow;
    return this.goal;
  }
  highlight(k: string) {
    return k === this.objective;
  }
  floor(x: number, z: number) {
    if (!super.floor(x, z)) return false;
    const k = this.map[Math.round(z / tile)][Math.round(x / tile)];
    if (k === ":") return this.tower||this.pass ? this.opened(Math.round(z/tile)) : this.shortcut;
    return this.stage >= (spans[k] ?? 0);
  }
  travel(to: Point) {
    // Returning from a side street, walk the last few steps directly. A trip
    // back to the tile center can point the player straight at a wall.
    if (this.talking && !this.foe && !this.asleep && Math.hypot(to.x - this.x, to.z - this.z) < 6) {
      const person = this.marks.find(m => m.kind === this.objective && !m.done && m.x === to.x && m.z === to.z);
      if (person && this.visible(person, this, true)) {
        this.target = [person];
        this.picked = person;
        this.steer = 0;
        this.yaw = heading(this, person);
        return true;
      }
    }
    return super.travel(to);
  }
  get close() {
    const goal = this.marks.find((m) => m.kind === this.objective);
    const reach = this.talking && !this.target.length ? 4.1 : 3.18;
    const selected = this.picked;
    if(selected && "HVCJYZ".includes(selected.kind) && !selected.done &&
       Math.hypot(this.x-selected.x,this.z-selected.z)<3.18 && this.visible(selected))return selected;
    if (goal && !goal.done && Math.hypot(goal.x - this.x, goal.z - this.z) < reach && this.visible(goal))
      return goal;
    const item = super.close;
    return item && "HVCJYZ".includes(item.kind) ? item : undefined;
  }
  get indexInPack() {
    return [0, 4, 5, 1, 6, 7, 2, 8, 9, 3][itinerary.indexOf(this.objective)] ?? 3;
  }
  board(p: Lesson) {
    if(this.hill&&this.stage===9)return p.tasks[this.extra?7:6];
    if(this.pass&&this.stage===9&&this.extra)return p.tasks[6];
    return this.indexInPack < 4 ? p.rounds[this.indexInPack] : p.tasks[this.indexInPack - 4];
  }
  cargo(p: Pick<Lesson,"tasks">) {
    return p.tasks[Math.min(2, Math.floor(this.stage / 3)) * 2];
  }
  act(g: Game) {
    const m = this.close;
    if((this.hill||g.level>=7)&&!this.foe&&m?.kind==="Z"){
      if(this.cooldown>0||this.reveal)return;
      m.done=true;this.target=[];this.picked=undefined;this.cooldown=1.12;
      g.feathers=this.feathers;g.heal();g.cue(story.reinforce);
      g.burst={x:m.x,y:1.38,z:m.z,color:0xffdf58,wood:false};
      g.audio.fx("sparkle",1,2*g.feathers);g.changed++;return;
    }
    if(this.pass&&!this.foe&&m?.kind==="Y"){
      if(this.cooldown>0||this.reveal)return;
      this.pending=m;this.target=[];this.picked=undefined;this.device="visit";this.hinted=-1;
      g.beginDevice();this.replay(g);return;
    }
    if((this.tower||this.pass) && !this.foe && m?.kind==="J"){
      if(this.cooldown>0||this.reveal)return;
      m.done=true;
      this.target=[];this.picked=undefined;
      this.bend=undefined;this.district=-1;
      this.cooldown=1.55;
      g.burst={x:m.x,y:1.5,z:m.z,color:0x42ffe4,wood:false};
      g.chimes=this.chimes;
      g.cue(this.pass?story.open:T.secret);
      g.audio.fx("bell",1,this.chimes*2);
      g.audio.fx("chain",.9,-3,.35);
      g.changed++;
      return;
    }
    if (this.foe || !m || m.kind !== this.objective || m.kind === "D") {
      const closed = this.canyon && m?.kind === "C" && !this.shortcut;
      super.act(g);
      if (closed && this.shortcut) {
        this.bend = undefined;
        this.district = -1;
        this.cooldown = 2.2;
        g.cue(S.pass);
        g.audio.fx("gate");
      }
      return;
    }
    if (this.cooldown > 0 || this.reveal) return;
    this.target = [];
    this.picked = undefined;
    this.pending = m;
    g.ask(isChest(m.kind)||m.kind==="K" ? "fetch" : "riddle");
  }
  accept(g: Game) {
    if(this.pass&&this.stage===9&&!this.extra){this.extra=true;g.ask("fetch");return;}
    if (this.stage === 5 || this.stage === 8) {
      this.device = this.hill?(this.stage===5?"wind":"cloud"):this.pass?(this.stage===5?"cargo":"ray"):this.tower ? (this.stage===5?"clock":"lights") : this.canyon ? (this.stage === 5 ? "stone" : "steps") : this.stage === 5 ? "bells" : "water";
      this.hinted = -1;
      g.beginDevice();
      this.replay(g);
    } else this.completeStep(g);
  }
  private completeStep(g: Game) {
    const m = this.pending!;
    const speaker = this.speaker;
    m.done = true;
    this.pending = undefined;
    if(this.needsCargo)this.carriedWord=this.cargo(g.pack).word.es;
    this.count++;
    if ([1, 4, 7].includes(this.stage)) {
      const cove = this.marks
        .filter((m) => m.kind === "C" && !m.done && !this.found.has(m.index) && this.path(m).length)
        .sort((a, b) => this.path(a).length - this.path(b).length)[0];
      if (cove) this.found.add(cove.index);
    }
    this.change = this.clock;
    this.carrying = "AQI".includes(this.objective);
    this.delivered = this.earned = this.hasKey;
    this.cooldown = 0.56;
    g.burst = {
      x: m.x,
      y: 1.4,
      z: m.z,
      color: 0xffc956,
      wood: isChest(m.kind) && !((this.tower||this.pass) && neighbor(m.kind)),
    };
    if(this.hill&&m.kind==="K"||(this.tower||this.pass) && neighbor(m.kind)){
      this.cooldown=1.42;
      g.cue(T.thanks, false, "", speaker);
      g.audio.fx("bell",.7,this.stage);
      return;
    }
    const reveal = [3, 6, 9].includes(this.stage);
    if (reveal) {
      this.reveal = 2.48;
      this.cooldown = this.reveal;
      g.audio.fx("gate", 0.78, -3);
      g.audio.fx(this.canyon ? "anvil" : this.stage === 9 ? "wave" : "bell", 0.72, 2, 0.48);
    } else g.audio.fx("sparkle");
    g.cue(
      reveal ? (this.canyon || this.tower || this.pass ? S.open : this.stage === 9 ? H.rise : L.victory) : this.hasKey ? P.earned : L.nice,
    );
    g.changed++;
  }
  replay(g: Game) {
    if(this.device==="wind")g.audio.say(lines.turn);
    else if(this.device==="cloud")g.audio.say(S.listen,false,this.stepBoard(g).word.es);
    else if(this.pass)g.audio.say(this.saying);
    else if(this.device==="clock") g.audio.say(this.clockLine);
    else if(this.device==="lights")g.audio.say(S.listen,false,...this.sequence.slice(this.notes).map(i=>lanternWords(g.pack)[i].es));
    else if (this.device === "stone") g.audio.say(S.roll);
    else if (this.device === "steps") g.audio.say(S.listen, false, this.stepBoard(g).word.es);
    else if (this.device === "bells") {
      const notes = bellWords(g.pack);
      g.audio.say(lines.bell, false, ...this.sequence.slice(this.notes).map((i) => notes[i].es));
    } else g.audio.say(turnInstruction);
    g.listening = !!g.audio.busy;
    g.changed++;
  }
  stepBoard(g: Game) {
    return steppingWord(g.pack, this.sequence[this.notes]);
  }
  get advice() {
    if(this.device==="wind")return windHint(this.mask);
    if(this.device==="visit")return this.host===1?1:0;
    if(this.device==="cargo")return pushHint(this.stone);
    if(this.device==="ray")return beam(this.mask).hint;
    if(this.device==="clock")return clockHint(this.hour,this.quarter,this.targetHour);
    if(this.device==="lights")return this.sequence[this.notes];
    if (this.device === "stone") return stoneHint(this.stone, this.flip);
    if (this.device === "bells") return this.sequence[this.notes];
    return this.nextTurn;
  }
  private sunMove(g: Game, n: number | "hint") {
    const rolling = this.device === "stone";
    if (n === "hint") {
      const b = rolling ? null : this.stepBoard(g);
      this.hinted = b ? b.choices.indexOf(b.word) : this.advice;
      g.audio.say(b ? b.word.es : [lines.up,lines.right,lines.down,lines.left][this.hinted]);
      g.listening = !!g.audio.busy;
      g.changed++;
      return;
    }
    if (!Number.isInteger(n) || n < 0 || n >= (rolling ? 4 : 3) || (!rolling && g.listening)) return;
    g.changed++;
    if (rolling) {
      const next = rollStone(this.stone, n, this.flip);
      if (next === this.stone) {
        g.audio.fx("lock");
        return;
      }
      this.stone = next;
      this.hinted = -1;
      g.audio.fx("thud", 0.86, -6);
      g.lock = 0.34;
      if (next !== 12) return;
    } else {
      const b = this.stepBoard(g),
        ok = b.choices[n] === b.word;
      grade(b.word, ok, ok && this.hinted >= 0);
      if(ok)g.company.charge(g,b.word.es);
      this.hinted = -1;
      g.audio.fx(ok ? "sparkle" : "wrong");
      g.lock = ok ? 0.56 : 1.1;
      if (!ok) {
        this.hinted = b.choices.indexOf(b.word);
        g.audio.say(b.word.es);
        g.listening = !!g.audio.busy;
        return;
      }
      if (++this.notes < 3) {
        this.replay(g);
        return;
      }
    }
    this.device = null;
    g.endDevice();
    this.completeStep(g);
  }
  get nextTurn() {
    const goal = layouts[+this.flip];
    const path = this.flip ? [0, 3, 4, 1, 2, 5, 8] : [0, 1, 4, 3, 6, 7, 8];
    return path.find((i) => this.pieces[i] !== goal[i]) ?? -1;
  }
  operate(g: Game, n: number | "hint" | "replay") {
    if (!this.device || g.suspended || g.age < 0.3 || g.lock > 0) return;
    const bell = this.device === "bells";
    if (n === "replay") {
      this.replay(g);
      return;
    }
    if(this.device==="cloud")return this.sunMove(g,n);
    if(this.device==="wind"){
      if(n==="hint"){this.hinted=this.advice;g.changed++;this.replay(g);return;}
      if(!Number.isInteger(n)||n<0||n>3)return;
      this.hinted=-1;g.lock=.21;g.changed++;
      const before=this.advice;
      this.mask=spin(this.mask,n);
      g.audio.fx(before!==this.advice?"bell":"chain",.75,n*2);
      if(this.advice<0){this.device=null;g.endDevice();this.completeStep(g);}
      return;
    }
    if(this.pass){
      if(g.listening&&this.hinted<0)return;
      const contact=this.device==="visit", box=this.device==="cargo";
      if(n==="hint"){
        this.hinted=this.advice;
        g.audio.say(contact?(this.advice?"no":"sí"):box?story.pushHint:story.sunHint);
        g.listening=false;g.changed++;return;
      }
      if(!Number.isInteger(n)||n<0||n>=(contact?2:4))return;
      this.hinted=-1; g.changed++;g.lock=.32;
      if(contact){
        const m=this.pending!,host=this.host,yes=n===0;
        const reply = (line: string) => g.cue(line, false, "", helper(m));
        this.pending=undefined;this.device=null;g.endDevice();
        this.cooldown=1.9;
        if(host===1&&yes){
          Object.assign(this,this.respawn);
          this.bend=undefined;
          g.flash=.22;g.audio.fx("wrong");g.cue(story.joker);
        }else if(host===1||yes){
          m.done=true;
          g.burst={x:m.x,y:1.65,z:m.z,color:0xffc956,wood:false};
          if(host===2){g.blessing=true;g.blocks++;g.audio.fx("anvil");reply(story.reinforce);}
          else if(host===0&&g.heal())reply(story.heart);
          else {g.audio.fx("bell");reply(story.stand);}
        }else reply(story.stand);
        return;
      }
      if(box){
        const next=pushCrate(this.stone,n);
        g.audio.fx(next===this.stone?"lock":"thud");
        this.stone=next;if(next!==12)return;
      }else{
        this.mask^=1<<n;
        g.audio.fx("bell",.74,n*3);
        if(!beam(this.mask).solved)return;
      }
      this.device=null;g.endDevice();this.completeStep(g);return;
    }
    if(this.tower){
      const clock=this.device==="clock";
      if(n==="hint"){
        this.hinted=this.advice;
        g.audio.say(clock?this.clockLine:lanternWords(g.pack)[this.hinted].es);
        g.listening=!!g.audio.busy;g.changed++;return;
      }
      if(!Number.isInteger(n)||n<0||n>=(clock?2:3)||g.listening)return;
      if(!clock&&this.sequence.slice(0,this.notes).includes(n))return;
      const assisted=this.hinted>=0;
      this.hinted=-1;
      g.changed++;
      if(clock){
        if(n===0)this.hour=(this.hour+1)%12;
        else this.quarter=(this.quarter+1)%4;
        g.audio.fx("creak",.83,n*4);g.lock=.28;
        if(this.advice!==-1){
          if(assisted)this.hinted=this.advice;
          return;
        }
      } else {
        const word=lanternWords(g.pack)[this.advice],ok=n===this.advice;
        grade(word,ok,ok&&assisted);
      if(ok)g.company.charge(g,word.es);
        g.audio.fx(ok?"bell":"wrong",1,this.notes*3);
        g.lock=ok?.42:1.02;
        if(!ok){
          this.hinted=this.advice;
          g.audio.say(word.es);g.listening=!!g.audio.busy;return;
        }
        if(++this.notes<3)return;
      }
      this.device=null;g.endDevice();this.completeStep(g);return;
    }
    if (this.canyon) return this.sunMove(g, n);
    if (n === "hint") {
      this.hinted = bell ? this.sequence[this.notes] : this.nextTurn;
      g.audio.say(bell ? bellWords(g.pack)[this.hinted].es : lines.turn);
      g.listening = !!g.audio.busy;
      g.changed++;
      return;
    }
    if (!Number.isInteger(n) || n < 0 || n >= (bell ? 3 : 9) || (bell && g.audio.busy)) return;
    if (bell && this.sequence.slice(0, this.notes).includes(n)) return;
    const assisted = this.hinted >= 0;
    this.hinted = -1;
    g.changed++;
    if (bell) {
      const word = bellWords(g.pack)[this.sequence[this.notes]],
        ok = n === this.sequence[this.notes];
      grade(word, ok, ok && assisted);
      if(ok)g.company.charge(g,word.es);
      if (ok) this.notes++;
      g.lock = ok ? 0.4 : 1.2;
      g.audio.fx(ok ? "bell" : "wrong", 0.9, n * 3 - 2);
      if (!ok) {
        this.hinted = this.sequence[this.notes];
        g.audio.say(word.es);
        g.listening = !!g.audio.busy;
      }
      if (this.notes < 3) return;
    } else {
      this.pieces[n] = turnPipe(this.pieces[n]);
      g.audio.fx("creak", 0.68, 3);
      if (!flow(this.pieces).full) return;
    }
    this.device = null;
    g.endDevice();
    this.completeStep(g);
  }
  tick(g: Game, dt: number) {
    if (this.reveal > 0) {
      this.reveal = Math.max(0, this.reveal - dt);
      if (!this.reveal) {
        this.cooldown = 0;
        g.cue(this.goal);
        g.changed++;
      }
      return;
    }
    super.tick(g, dt);
  }
  get respawn() {
    if (this.stage < 3) return super.respawn;
    const landing = this.marks.find((m) => m.kind === (this.stage >= 9 ? "I" : this.stage >= 6 ? "Q" : "A"))!;
    if(this.tower||this.pass)return {x:landing.x,z:landing.z+1.7,yaw:0};
    const west = landing.kind === "Q",
      sign = (this.flip ? -1 : 1) * (this.canyon ? -1 : 1);
    return {
      x: landing.x - (west ? sign * 1.84 : 0),
      z: landing.z - (west ? 0 : 1.84),
      yaw: west ? (sign * Math.PI) / 2 : 0,
    };
  }
}
