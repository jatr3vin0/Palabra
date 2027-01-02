import {Frontier} from "./front"
import {City,sites as citySites} from "./city"
import type {Trip} from "../immersive"
import { Errands } from "./errands";
import { Company } from "./company";
import { lines } from "./directions";
import { perks } from "../armor";
import { mixer } from "../sound";
import { prompts as P } from "./prompts";
import { crossing as L } from "../spoken";
import { grade, mix, type Lesson, locks } from "./lesson";
import type { Outfit } from "./load";
import { clamp, pi } from "./valley";

import { directions, sealLines } from "./seal";
import { story } from "./stories";
import { townLines as T } from "./tower";
import { Castle } from "./castle";
import { K } from "./castleLines";
import { Ravine } from "./ravine";
import { N } from "./ravineLines";
import { Fair } from "./fair";
import { fairLines } from "./fairLines";
import { Hollow } from "./hollow";
import { Harbor } from "./port";
import {riverLines as R} from "./riverPlan";
import {River} from "./river";
import {Dream} from "./dream";
import {voices11 as V} from "./gardenPlan";
import {fieldLines} from "./fieldPuzzles";
import {FieldRoute} from "./field";
import { Vault, entrances,breakable } from "./vault";
import { at, camps, startZ, trials, springs, breadth, bridge } from "./path";

export type Phase =
  | "portal"
  | "pull"
  | "vault"
  | "device"
  | "seal"
  | "fetch"
  | "riddle"
  | "trail"
  | "hunt"
  | "cache"
  | "scroll"
  | "arrive"
  | "fight"
  | "stagger"
  | "challenge"
  | "question"
  | "retry"
  | "finish"
  | "flee"
  | "gate"
  | "door"
  | "opening"
  | "win"
  | "lost"
  | "wake";
type Attack = "sand" | "howl" | "gale" | "arrows" | "charge" | "fire" | "tail" | "bomb" | "bite" | "rest";
type Motion = "jump" | "roll" | "duck" | "slash" | "hit" | "none";
type Target = { x: number; z: number; box?: number };
const commands = {
  fire: L.block,
  sand:L.block,
  howl: L.block,
  gale: L.block,
  tail: L.jump,
  bomb: L.run,
  charge:L.run,
  arrows:L.duck,
  bite: L.duck,
  rest: L.hit,
};
export const boxZ = camps,
  boxX = [-1.69, 0, 1.69];
const ease = (x: number) => x * x * (3 - 2 * x);
export class Game {
  readonly errands: Errands;
  readonly company=new Company();
  journalOpen = false;
  reviewWords: string[] = [];
  stars = 0;
  spentLight = false;
  phase: Phase = "portal";
  paused = false;
  lostContext = false;
  hidden = false;
  interrupted = false;
  attacking = false;
  aiming = false;
  aimHold = 0;
  foundScroll = false;
  reviewed = false;
  get puzzle() {
    return this.phase === "fetch" || this.phase === "riddle" || this.phase === "challenge";
  }
  get city(){return this.vault instanceof City?this.vault:undefined}
  get river(){return this.vault instanceof River?this.vault:undefined}
  finalState(){return {hits:this.openingHits,earned:this.earnedOpening}}
  resumeFinal(s:ReturnType<Game["finalState"]>){
    this.openingHits=[0,1,2].includes(s.hits)?s.hits:0;this.earnedOpening=s.earned===true;
  }
  get tide(){return this.dragon>68?1:this.dragon>34?2:3}
  get surge(){return this.level===12&&this.phase==="fight"&&this.attack==="howl"}
  get dream(){return this.vault instanceof Dream?this.vault:undefined}
  startRoute(){
    const v=this.vault;
    if(v&&this.level!==10)v.route=new FieldRoute(this.level,v);
  }
  get field(){
    const r=this.vault?.route;
    return this.phase==="vault" && r?.active && !this.harbor?.device && !this.harbor?.reveal && !this.fair?.trial && !this.fair?.flight && !this.ravine?.trade?r:undefined;
  }
  get castle(){return this.vault instanceof Castle?this.vault:undefined}
  get ravine(){return this.vault instanceof Ravine?this.vault:undefined}
  // The knight steals the next opening. Break the reflection named by
  // the voice. A false reflection shatters once and costs a shield charge.
  veils=0;
  mirrors:number[]=[];
  get vision(){return this.mirrors.length>0}
  get sigil(){return this.veils===1?0:1}
  dispel(i:number){
    if(!this.vision||this.suspended||this.phase!=="fight"||!(this.mirrors[i]>=0))return;
    if(this.mirrors[i]!==this.sigil){
      this.mirrors[i]=-1;
      this.blocks=Math.max(0,this.blocks-1);
      this.audio.fx("wrong");
    }else{
      const misses=this.mirrors.filter(m=>m<0).length;
      this.mirrors=[];
      this.audio.fx("bell");
      this.impact(this.bx,this.bz,0x78fffa,false,2);
      this.flash=.25;
      this.recoil=.32;
      this.pattern=["rest"];
      this.telegraph();
      this.blocks=Math.max(1,this.blocks-misses);
      this.counter=1.7+this.feathers*.2;
    }
    this.changed++;this.checkpoint?.();
  }
  wounds=0;
  promise=false;
  graceFlash=0;
  get fair(){return this.vault instanceof Fair?this.vault:undefined}
  get hollow(){return this.vault instanceof Hollow?this.vault:undefined}
  get harbor() {
    return this.vault instanceof Harbor ? this.vault : undefined;
  }
  get level() {
    return this.pack.level ?? 1;
  }
  get lockCount() {
    return locks[(this.trip?.chapter??this.level) - 1];
  }
  get instruction() {
    if (this.harbor?.talking && this.phase==="fetch")return this.text===lines.choose?lines.choose:this.harbor.intro;
    if (this.harbor && this.phase === "riddle")return this.harbor.mission.prize==="puzzle"?lines.puzzle:lines.passage;
    if (this.harbor && this.phase === "fetch" && !this.harbor.needsCargo) return lines.watch;
    return this.phase === "challenge" ? L.listen : this.phase === "fetch" ? P.bring : P.quiz;
  }
  get task() {
    if (this.harbor) return this.harbor.cargo(this.pack);
    return this.pack.tasks[2 * ((this.vault?.level ?? 1) - 1)];
  }
  lookBy(x: number, y: number) {
    this.aiming = true;
    if (this.vault) {
      this.vault.turn(x, y, this);
      return;
    }
    this.aimHold = 0.38;
    const limit = this.battle ? 0.85 : this.phase === "hunt" ? 0.68 : 2.72;
    this.look = clamp(this.look - x, -limit, limit);
    this.tilt = clamp(this.tilt + y, this.battle ? -0.38 : -0.55, this.battle ? 0.38 : 0.61);
  }
  get suspended() {
    return this.paused || this.hidden || this.lostContext || this.interrupted;
  }
  get onRoad() {
    return this.phase === "trail" || this.phase === "hunt";
  }
  get trial() {
    return trials[this.round - 1];
  }
  get obstacle() {
    return this.phase === "trail" && this.trial && !this.cleared && this.z - this.trial.z < 6.8
      ? this.trial.act
      : null;
  }
  get spring() {
    return springs[this.round - 1];
  }
  vault?: Vault;
  get seal() {
    return this.phase === "seal" ? this.vault?.seal : undefined;
  }
  inspectSeal() {
    const s = this.vault?.seal;
    if (!s || this.phase !== "vault" || !this.vault?.hasKey || s.solved) return;
    this.dx = this.dz = 0;
    this.next("seal");
    this.audio.fx("creak", 0.65);
    this.cue(sealLines[s.kind], false, this.task.word.es);
  }
  operate(move: number | "hint" | "reset") {
    const s = this.seal;
    if (!s || this.suspended || s.busy || this.age < 0.32) return;
    if (move === "hint") {
      s.hinted = s.advice();
      this.audio.fx("bell", 0.68);
      this.audio.say(s.kind === "slide" ? directions[s.hinted] : sealLines.glass);
    } else if (move === "reset") {
      s.reset();
      this.audio.fx("creak");
      this.audio.say(L.again);
    } else if (s.move(move)) {
      this.audio.fx(s.kind === "slide" ? "plank" : "key", 0.93, s.kind === "slide" ? -2 : 2);
    } else {
      this.audio.fx("lock", 0.53);
    }
    this.changed++;
  }
  private advanceSeal(dt: number) {
    const s = this.seal!;
    if (s.tick(dt)) {
      this.changed++;
      if (s.solved) {
        this.audio.fx("power");
        this.audio.fx("gate", 0.95, -1, 0.65);
        this.cue(L.victory);
      } else if (s.wrongWindow) {
        this.audio.fx("lock", 0.5);
        this.audio.say(this.task.word.es);
      } else {
        this.audio.fx(s.kind === "slide" ? "woodbig" : "sparkle", 0.58);
      }
    }
    if (s.opening > 2.42) this.leaveVault();
  }
  chimes = 0;
  feathers=0;
  blessing=false;
  pendant=false;
  pendantFlash=0;
  visited = 0;
  cleared = false;
  beginDevice() {
    this.next("device");
    this.dx = this.dz = 0;
    this.walk = false;
    this.guard = false;
    this.lock = 0.38;
  }
  endDevice() {
    this.next("vault");
  }
  leaveVault() {
    if(this.city instanceof Frontier&&this.city.cross(this))return;
    if (this.harbor||this.ravine||this.city) {
      this.vault = undefined;
      this.round = 3;
      this.x = this.tilt = this.look = this.scrollX = 0;
      this.z = 2.6;
      this.scrollZ = -0.25;
      this.flash = 0.17;
      this.next("cache", lines.read);
      return;
    }
    this.vault = undefined;
    this.visited = this.round;
    this.x = this.look = this.tilt = 0;
    this.z = entrances[this.round - 1] - 1.72;
    this.next("trail", this.round === 3 ? P.seek : L.follow);
    this.flash = 0.21;
  }
  bonus = 0;
  gems = new Set<number>();
  side = Math.random() < 0.5 ? 1 : -1;
  get findX() {
    return this.side * (this.round % 2 ? 1 : -1) * 3.42;
  }
  queued = false;
  recoil = 0;
  parry = 0;
  counter = 0;
  earnedOpening = false;
  private steered = false;
  private openingHits = 0;
  // Latch a counter at the start of this swing. Collision, range and aim
  // are still checked at contact. A later swing cannot inherit the window.
  private counterSwing = false;
  returningTo?: Vault["foe"];
  get crossedWings() {
    return this.level === 12 && this.phase === "fight" && this.attack === "rest" && this.openingHits >= 2;
  }
  get strikeWindow() {
    const v = this.vault;
    if (v?.foe && v.blocked > 0 && v.riposte) return v.blocked/2.14;
    if (this.phase !== "fight" || this.vision || this.crossedWings) return 0;
    if (this.counter > 0) return this.counter / 1.6;
    return this.attack === "rest" && this.duration ? Math.max(0,1 - this.beat / this.duration) : 0;
  }
  private strikeCanHit = false;
  private strikeTarget = false;
  feedback?: {
    kind: "ally" | "coin" | "block" | "hit" | "armor" | "heart" | "loss" | "star" | "pearl" | "rescue";
    amount: number;
    at: number;
    id: number;
  };
  signal(kind: NonNullable<Game["feedback"]>["kind"], amount = 0) {
    this.feedback = { kind, amount, at: this.time, id: ++this.changed };
  }
  heal() {
    // A full heart bar can bank two extra hearts. Healing below full
    // restores a missing heart instead of adding an empty slot.
    if (this.hp >= this.skills.lives + this.bonus) {
      if (this.bonus >= 2) {
        this.signal("heart");
        return false;
      }
      this.bonus++;
    }
    this.hp++;
    this.signal("heart", 1);
    this.audio.fx("power", 0.93);
    return true;
  }
  private blockStart = 0;
  private guarding = false;
  private braced = false;
  // A child who taps the lit shield gets one block. A held finger still
  // protects until released. Cancelled gestures never arm a future strike.
  releaseGuard() {
    if (!this.guard) return;
    this.guard = false;
    if (this.suspended) return;
    if (this.obstacle === "guard") {
      this.parry = 0.3;
      this.clearTrial();
      return;
    }
    this.braced =
      !!this.river?.surge ||
      !!(this.castle?.onWatch&&this.castle.advance<.76) ||
      !!(this.vault?.foe && (this.text === this.vault.defend || this.vault.armored)) ||
      (this.phase === "fight" && (this.attack === "fire"||this.attack==="gale"||this.attack==="howl"||this.attack==="sand") && this.beat < this.warn && this.blocks > 0);
    if (this.braced && this.feedback?.kind === "armor") this.feedback = undefined;
  }
  consumeGuard() {
    const up = this.defending;
    this.braced = false;
    return up;
  }
  get guard() {
    return this.guarding;
  }
  get defending() {
    return (this.guard || this.braced) && (this.phase !== "fight" || this.blocks > 0);
  }
  set guard(value: boolean) {
    if (!value && this.braced) {
      this.braced = false;
      this.changed++;
    }
    if (value === this.guarding) return;
    if (value) {
      if (this.suspended || !this.moving) return;
      this.queued = false;
      if (this.move === "slash") {
        this.motion = 0;
        this.move = "none";
      }
      this.blockStart = this.time;
      this.audio.fx("guard", 0.68);
    }
    this.guarding = value;
    this.changed++;
  }
  time = 0;
  age = 0;
  text: string = L.play;
  speaker = "";
  x = 0;
  z = 17;
  angle = pi;
  look = 0;
  tilt = 0;
  dx = 0;
  dz = 0;
  walk = false;
  stepClock = 0;
  move: Motion = "none";
  motion = 0;
  span = 0;
  roll = 1;
  combo = 0;
  go?: Target;
  round = 0;
  picked = -1;
  miss = -1;
  delay = 0;
  scrollX = 0;
  scrollZ = -0.25;
  hp = 0;
  tries = 0;
  blocks = 0;
  dragon = 100;
  bx = 0;
  bz = -8;
  aimX = 0;
  aimZ = 0;
  attack: Attack = "fire";
  beat = 0;
  duration = 0;
  warn = 0;
  cycle = 0;
  pattern: Attack[] = [];
  shake = 0;
  freeze = 0;
  flash = 0;
  hurt = 0;
  unlocked = 0;
  // First let the child hear the cue. A replay after the first hearing
  // never takes a ready control away, even if tapped in the middle.
  listening = false;
  private listen() {
    this.listening = !!this.audio.busy;
  }
  get choosing() {
    return !this.listening && !this.presenting && this.lock <= 0 && this.delay <= 0;
  }
  // A press belongs to the screen where it began. A lesson isn't a choice yet.
  get tapPhase() {
    if (this.phase === "hunt" && (!this.choosing || this.text !== this.clue.word.es)) return undefined;
    return this.phase;
  }
  presenting = false;
  lock = 0;
  wrong = false;
  burst?: {
    x: number;
    y: number;
    z: number;
    color: number;
    wood: boolean;
    pottery?: boolean;
  };
  changed = 0;
  checkpoint?: () => void;
  readonly skills;
  readonly order: number[];
  readonly audio;
  constructor(
    readonly pack: Lesson,
    readonly outfit: Outfit,
    readonly trip?:Trip,
  ) {
    this.order = Array.from({ length: this.lockCount }, (_, i) => i);
    this.errands = new Errands(pack.requests ?? []);
    this.skills = perks(undefined, outfit.gear);
    this.audio = pack.audio;
    this.hp = this.skills.lives;
    this.blocks = 1 + this.skills.shield;
    this.tries = this.skills.revive;
  }
  get moving() {
    if(this.city?.below||this.city?.panel||this.errands.open||this.company.open||this.vision||this.field?.open||this.fair?.trial||this.ravine?.trade)return false;
    return ["vault", "trail", "hunt", "cache", "fight", "finish", "gate"].includes(this.phase);
  }
  get battle() {
    return ["arrive", "fight", "stagger", "challenge", "question", "retry", "finish", "flee", "wake"].includes(
      this.phase,
    );
  }
  get clue() {
    if (this.phase === "challenge") return this.pack.challenge!;
    if (this.puzzle && this.harbor) return this.harbor.board(this.pack);
    if (this.puzzle) return this.pack.tasks[2 * (this.vault!.level - 1) + Number(this.phase === "riddle")];
    return this.pack.rounds[this.phase === "door" ? this.order[0] + boxZ.length : this.round];
  }
  get options() {
    return this.phase === "question" ? this.pack.pictures : this.clue.choices;
  }
  get position() {
    return this.span ? 1 - this.motion / this.span : 0;
  }
  get portal() {
    return clamp(this.age / 1.54, 0, 1);
  }
  get open() {
    return this.phase === "win" ? 1 : this.phase === "opening" ? ease(clamp(this.age / 2.6, 0, 1)) : 0;
  }
  get delivery() {
    const v = this.harbor;
    return (
      v?.carrying &&
      this.phase === "vault" &&
      !v.foe &&
      this.text === v.goal &&
      "AQI".includes(v.objective) &&
      (!v.close || v.close.kind === v.objective)
    );
  }
  private praises=0;
  private warningCount=0;
  private nextSpokenAttack=0;
  private readonly travelCalls=new Set<string>();
  isPraise(s:string){return s===L.nice||s===lines.good||s===lines.bravo;}
  private praise(){return [lines.good,lines.bravo,L.nice][Math.floor(this.praises++/3)%3];}
  private speak(s: string, deep = false, ...next: string[]) {
    if (this.speaker && this.audio.sayAs) this.audio.sayAs(this.speaker, s, deep, ...next);
    else this.audio.say(s, deep, ...next);
  }
  cue(s: string, deep = false, next = "", speaker = "") {
    let silent=!s;
    // Footprints and the carried piece stay visible after a fight. Avoid
    // narrating every return to the same guidance. Repeat is always manual.
    if(this.phase==="vault"&&!next&&(s===L.follow||s===fieldLines.jar||s===fieldLines.box)){
      silent=this.travelCalls.has(s);
      this.travelCalls.add(s);
    }
    // A shield, jump or dodge can be urgent. Attack windows already have
    // light, motion and an on-screen cue. Replay remains unconditional.
    if(this.ravine && s===L.hit){
      silent=this.time<this.nextSpokenAttack;
      if(!silent)this.nextSpokenAttack=this.time+45;
    }
    if(s===L.nice){s=this.praise();silent=this.praises%3!==1;}
    if(s===L.warning && this.vault?.foe){this.warningCount++;if(this.warningCount%3!==1){silent=true;s=lines.danger;}}
    if(this.level===11&&s===V.sleep&&!speaker)deep=true;
    this.speaker = speaker || (this.phase === "fetch" && this.harbor?.talking &&
      (s === lines.choose || s === this.harbor.intro) ? this.harbor.speaker : "");
    this.text = s;
    if(silent){this.changed++;return;}
    if (this.phase === "question" && s === P.missing) this.audio.say(s, false, this.pack.scripture.verse);
    else if (this.phase === "scroll" && s === P.found)
      this.audio.say(this.level >= 2 ? L.listen : P.remember, false, this.pack.scripture.verse);
    else if(next)this.speak(s,deep,next);
    else this.speak(s,deep);
    if (
      !this.delay &&
      (this.phase === "scroll" ||
        this.phase === "door" ||
        this.phase === "question" ||
        this.puzzle ||
        (this.phase === "hunt" && s === this.clue.word.es))
    )
      this.listen();
    this.changed++;
  }
  repeat() {
    if(this.errands.open){this.errands.repeat(this);return}
    if(this.company.open){this.company.speak(this);return}
    if(this.dream?.scored&&!this.dream.trade&&!this.vault?.foe){this.dream.playAgain(this);return}
    if (!this.suspended && this.harbor?.device) {
      this.harbor.replay(this);
      return;
    }
    if (this.suspended || !this.text || (this.listening && this.audio.busy)) return;
    if (this.seal && !this.seal.solved) {
      this.audio.say(this.text, false, this.task.word.es);
    } else if (this.phase === "question" || this.phase === "scroll") {
      this.audio.say(this.pack.scripture.verse);
    } else if (this.puzzle && !this.delay) {
      this.speak(this.instruction, false, this.clue.word.es);
    } else
      this.speak(
        this.text,
        !!this.fair?.trial?.deep || (this.phase === "flee" && this.level<10)||(this.text===V.sleep&&!this.speaker) || this.text===story.roar || this.text===story.voice || (this.text === L.warning && !!(this.vault?.foe || this.battle)),
      );
  }
  private next(p: Phase, text = "") {
    this.listening = this.presenting = false;
    this.phase = p;
    this.feedback = undefined;
    this.attacking = this.aiming = false;
    this.aimHold = this.look = this.tilt = 0;
    this.queued = false;
    this.age = 0;
    this.text = text;
    this.speaker = "";
    this.go = undefined;
    this.walk = false;
    this.changed++;
    this.guard = false;
    this.motion = 0;
    this.move = "none";
    this.picked = -1;
    this.delay = 0;
    this.miss = -1;
    if(this.trip && (p==="opening"||p==="win"||p==="door"||p==="fight"||p==="cache"))this.checkpoint?.();
    if (text) this.cue(text, p === "arrive" && (text===V.sleep||text === L.warning||text===story.roar||text===story.voice));
  }
  // Loss of focus (including the browser toolbar) isn't a request to pause.
  // Visibility and the graphics driver suspend simulation independently.
  private grace() {
    if (this.phase === "fight" && this.beat < this.warn && this.attack !== "rest")
      this.beat = Math.min(this.beat, 0.12);
    if (this.vault?.foe && !this.vault.hit) this.vault.enemyTime = Math.min(0.68, this.vault.enemyTime);
  }
  interrupt(source: "hidden" | "lostContext" | "interrupted", on: boolean) {
    if (this[source] === on) return;
    this[source] = on;
    if (on) {
      this.attacking = this.aiming = this.guard = this.queued = false;
      this.dx = this.dz = 0;
      this.audio.stop();
    } else if (!this.suspended) {
      void mixer()
        ?.resume()
        .catch(() => {});
      this.grace();
      if (this.phase !== "portal") this.repeat();
    }
    this.changed++;
  }
  pause(on: boolean) {
    if (this.lostContext && !on) return;
    this.queued = false;
    this.paused = on;
    this.attacking = this.aiming = false;
    this.dx = this.dz = 0;
    this.guard = false;
    this.go = undefined;
    this.audio.stop();
    if (!on && !this.suspended) {
      this.grace();
      void mixer()?.resume();
      this.repeat();
    }
    this.changed++;
  }
  start() {
    if (this.suspended) return;
    if (this.phase === "portal") {
      void mixer()?.resume();
      this.audio.fx("warp", 1, -3);
      this.audio.fx("wind", 0.6);
      this.next("pull", L.go);
    } else if (this.phase === "scroll") {
      if (this.listening) return;
      this.next("arrive", this.trip&&(this.level===5||this.level===9)?story.roar:this.level===12?story.voice:this.level===11?V.sleep:this.level===9?story.voice:this.level>=6?story.roar:this.level===5?story.voice:L.warning);
      this.audio.fx(this.level===10?"boombig":this.level === 3 ? "anvil" : this.level === 2 ? "wave" : "flap", 1, -4, 0.32);
      this.bx = 0;
      this.bz = -8;
    } else if (!this.trip && this.phase === "lost" && this.level >= 2) {
      const url = new URL(location.href);
      url.searchParams.set("level", "1");
      url.searchParams.set("verse", "salmo");
      location.replace(url.href);
    } else if (this.phase === "win" || this.phase === "lost") location.reload();
    else if (this.phase === "trail") this.advance();
    else this.strike();
  }
  private action(what: Motion, duration: number) {
    this.move = what;
    this.span = this.motion = duration;
  }
  evade(dir: "left" | "right" | "up" | "down") {
    if (this.suspended || !this.moving || (this.move !== "slash" && this.motion > 0.11)) return;
    this.queued = false;
    if (this.phase === "vault") {
      const v = this.vault;
      const leap = v && (v.foe?.kind === "M"||v?.foe?.kind==="X"||this.ravine?.ambush) && !v.hit && v.enemyTime >= 1.08;
      this.action("jump", this.ravine?.ambush?this.ravine.jumpWindow:leap ? 2.56 - v.enemyTime : 0.82);
      this.audio.fx("jump");
      return;
    }
    if (this.obstacle === "jump" && dir === "up") {
      this.action("jump", 0.91);
      this.clearTrial();
      this.audio.fx("jump", 0.86);
      this.go = { x: this.x, z: boxZ[this.round] + 4.09 };
      return;
    }
    this.go = undefined;
    // A first-level learner can react as soon as the word is heard.
    if (
      this.phase === "fight" &&
      this.beat < this.warn &&
      this.beat > 0.12 &&
      ((dir === "up" && this.attack === "tail") || (dir === "down" && (this.attack === "bite"||this.attack==="arrows")))
    ) {
      this.action(dir === "up" ? "jump" : "duck", this.warn - this.beat + 0.49);
      this.audio.fx("jump", 0.52, -3);
      return;
    }
    if (dir === "up") {
      this.action("jump", 0.89);
      this.audio.fx("jump", 0.58, -5);
    } else if (dir === "down") {
      this.action("duck", 1.07);
      this.audio.fx("swish", 0.5);
    } else {
      this.roll = dir === "left" ? -1 : 1;
      this.action("roll", 0.53);
      this.audio.fx("whoosh", 0.67);
    }
  }
  route(target: Target) {
    if (!this.tapPhase) return;
    if (this.moving && !this.suspended && this.move !== "slash") this.go = target;
  }
  advance(lane = 0) {
    if (this.phase !== "trail" || this.suspended) return;
    this.look = this.tilt = 0;
    this.go = { x: lane, z: boxZ[this.round] + 4.05 };
  }
  private clearTrial() {
    this.cleared = true;
    this.impact(
      this.x,
      this.trial.z,
      this.trial.act === "guard" ? 0x46ffff : 0xfad076,
      this.trial.act === "strike",
      1,
    );
    this.audio.fx(this.trial.act === "strike" ? "woodbig" : this.trial.act === "guard" ? "block" : "whoosh");
    this.cue(L.nice);
    this.age = 0;
    this.changed++;
  }
  get actionIcon() {
    if (this.phase === "hunt") return null;
    if (this.phase === "cache") return "scroll";
    if (this.phase === "gate") return "play";
    const v = this.vault;
    if (v && !v.foe) {
      if(this.field)return this.field.packed&&this.field.near?"deliver":"blade";
      const k = v.close?.kind;
      if(this.city&&k&&citySites[k]&&!v.foe)return k==="D"?"key":"touch";
      if(this.ravine&&!v.foe&&k&&"mpechnwdayr".includes(k))return "talk";
      if(k&&this.fair)return this.fair.icon(k);
      if(k&&this.hollow)return this.hollow.icon(k);
      if(this.harbor?.hill&&k==="Z")return "plume";
      if(this.harbor?.hill&&k==="J")return "mill";
      if(this.harbor?.pass&&k==="Y")return "talk";
      if(this.harbor?.tower && k==="J")return "bell";
      if(this.harbor?.talking&&k===this.harbor.objective)return "talk";
      if (this.harbor && k === this.harbor.objective)
        return this.harbor.mission.icon;
      if (k === "U" || k === "C") return "chest";
      if (k === "D" && v.hasKey) return "key";
      if (k && (v.carrying || v.delivered)) {
        if (k === "T") return "flame";
        if ("KR123".includes(k)) return "check";
      }
    }
    return "blade";
  }
  get crateYaw() {
    // Face the row while choosing, then follow the chosen picture through
    // the swing. Both points use world coordinates, including on a bend.
    const focus = this.go?.box ?? (this.move === "slash" ? this.slashBox : -1);
    const eye = at(this.x, this.z + 0.24);
    const target = at(boxX[focus] ?? 0, boxZ[this.round]);
    return Math.atan2(eye.x - target.x, eye.z - target.z);
  }
  private slashBox = -1;
  strike() {
    if(this.river?.rescue){this.river.reachOut(this);return}
    if(this.field?.open)return;
    if(this.fair?.trial){this.fair.trial.flee(this);return}
    if (!this.moving || this.suspended || this.delay > 0 || !this.tapPhase) return;
    if (this.vault?.asleep && this.vault.asleep > 0) return;
    if(this.phase==="vault" && (this.harbor||this.ravine) && !this.vault!.foe && this.actionIcon==="talk"){
      this.vault!.act(this);
      return;
    }
    if (this.motion > 0) {
      if (this.move === "slash" && (this.battle || this.vault) && this.position > 0.21) this.queued = true;
      if(this.phase==="fight"&&(this.counter>0||this.attack==="rest")&&["duck","roll","jump"].includes(this.move))this.queued=true;
      return;
    }
    this.strikeCanHit = false;
    this.counterSwing = this.phase === "fight" && this.counter > 0;
    const v=this.vault;
    this.returningTo = v && v.blocked>0 && v.riposte ? v.foe : undefined;
    this.strikeTarget = false;
    if (this.phase === "hunt") {
      const close = boxX
        .map((x, i) => ({
          i,
          d: Math.hypot(x - this.x, this.z - boxZ[this.round]),
        }))
        .sort((a, b) => a.d - b.d)[0];
      // Only a picture tap or a number key can select a distant crate.
      // Space and held attacks must never turn into an answer by proximity.
      if (this.go?.box === undefined && close.d > 1.94) return;
      const i = this.go?.box ?? close.i;
      if (Math.hypot(boxX[i] - this.x, boxZ[this.round] - this.z) > 1.94) {
        this.route({ x: boxX[i], z: boxZ[this.round] + 1.24, box: i });
        return;
      }
      this.slashBox = i;
      this.angle = Math.atan2(boxX[i] - this.x, boxZ[this.round] - this.z);
    } else if (this.phase === "trail") {
      this.strikeTarget = this.obstacle === "strike";
      if (this.strikeTarget) this.z = Math.min(this.z, this.trial.z + 2.68);
    } else if (this.phase === "cache") {
      this.go = { x: this.scrollX, z: this.scrollZ + 0.55 };
      return;
    } else if (this.phase === "gate") {
      this.go = { x: 0, z: -11.5 };
      return;
    } else if (this.phase === "fight" || this.phase === "finish") {
      const d = Math.hypot(this.x - this.bx, this.z - this.bz);
      // Input moves the blade now. A short step closes the last gap during
      // the wind-up. A distant strike still swings but cannot hit through air.
      this.strikeCanHit = (this.attack === "rest" && !this.crossedWings) || this.counterSwing || this.phase === "finish";
      if (this.phase === "finish" && d > 4.6) {
        this.x = this.bx;
        this.z = this.bz + 4.4;
      }
    }
    if (this.phase !== "trail") this.go = undefined;
    this.combo++;
    this.action("slash", this.phase === "finish" ? 0.73 : this.battle || this.vault ? 0.435 : 0.49);
    this.audio.fx(this.outfit.gear("sword") ? "sword" : "whoosh", 0.87, this.combo % 2 ? 0 : -3);
    this.changed++;
  }
  private impact(x: number, z: number, color: number, wood = false, y = 1.14) {
    this.burst = { x, y, z, color, wood };
    this.freeze = 0.069;
    this.shake = 0.19;
  }
  private connect() {
    if (this.vault) {
      const r=this.field;
      if(!r||this.vault.foe)this.vault.act(this);
      else if(r.near)r.use(this);
      else {
        // A swing in empty space never walks for you. Side loot remains
        // available while carrying a piece, even beside another objective.
        const m=this.vault.close;
        if((this.dream||this.river)&&m||breakable(m)||m?.kind==="C"||m?.kind==="Z"||m?.kind==="J")this.vault.act(this);
      }
      return;
    }
    if (this.phase === "hunt") {
      const i = this.slashBox,
        ok = this.clue.choices[i].id === this.clue.word.id;
      grade(this.clue.word, ok);
      if(ok)this.company.charge(this,this.clue.word.es);
      this.impact(boxX[i], boxZ[this.round], ok ? 0xffc33a : 0xff5a37, true, 0.69);
      this.audio.fx("woodbig", 1, -2);
      this.audio.fx("plank", 0.75, 3, 0.12);
      this.picked = i;
      this.delay = ok ? 0.82 : 1.48;
      this.wrong = !ok;
      if (ok) {
        this.audio.fx("sparkle", 0.66);
        if(this.round < boxZ.length-1)this.cue(L.nice);
      } else {
        this.audio.fx("wrong", 0.7);
        this.miss = this.clue.choices.findIndex((w) => w.id === this.clue.word.id);
        this.cue(this.clue.word.es);
      }
    } else if (this.phase === "trail" && this.strikeTarget && this.obstacle === "strike") {
      this.clearTrial();
    } else if (this.phase === "finish") {
      this.impact(this.bx, this.bz, 0xffffa4, false, 2.3);
      this.flash = 0.48;
      this.dragon = 0;
      this.audio.fx("boombig");
      this.next("flee");
    } else if (this.phase === "fight") {
      if (Math.hypot(this.x - this.bx, this.z - this.bz) > 4.54) return;
      // Two clean swings are safe. A third against crossed wings starts a
      // fully telegraphed counter instead of taking an unannounced heart.
      if(this.crossedWings){
        this.signal("armor");this.audio.fx("block");
        this.prepare(true);return;
      }
      const open = this.strikeCanHit || this.counter > 0;
      this.impact(this.bx, this.bz + 1.22, open ? 0xffc557 : 0x6cdfff, false, 1.69);
      this.audio.fx(open ? "thud" : "block", 1, -3);
      if (!open) this.signal("armor");
      if (open) {
        this.recoil = 0.31;
        const riposte = this.counterSwing || this.counter > 0;
        this.counter = 0;
        const aided=riposte&&this.company.answer();
        const damage = Math.min(
          this.dragon,
          (aided?1.5:1)*((riposte ? 13 : 8.6) + this.outfit.gear("sword") * 0.46) *
            (this.trip&&this.level===1?(riposte?.86:.63)*Math.max(.54,1-(this.trip.chapter-1)*.028):this.level===12?(riposte?.24:.19):this.level===11?(riposte?.48:.36):this.level===10?(riposte?.51:.39):this.level===9?((this.wounds&2)?.43:.54):this.level===8?.51:this.level===7?.53:this.level===6?.54:this.level===5?.56:this.level === 4 ? 0.61 : this.level === 3 ? 0.69 : this.level === 2 ? 0.86 : 1),
        );
        this.dragon -= damage;
        this.signal(aided?"ally":"hit", Math.ceil(damage));
        if(aided){
          this.audio.fx("bell",.88,4);
          this.impact(this.bx,this.bz+1.22,0x72fff3,false,1.7);
        }
        this.audio.fx("punch", 0.96, -4);
        if (riposte) {
          this.audio.fx("sparkle");
          if (this.dragon > 0) this.cue(L.nice);
        }
        this.bz -= 0.13;
        this.changed++;
        // The wyvern beats its wings and retreats after a three-hit combo.
        if (!riposte && this.attack === "rest" && ++this.openingHits === 3 && this.dragon > 0) {
          this.beat = this.duration - 0.32;
          this.bz -= 0.74;
          this.audio.fx("flap", 0.86, -3);
        }
        if (this.crossedWings && this.dragon > 0) {
          this.audio.fx("metal",.55,-2);
          this.cue("");
        }
        if (this.dragon === 0) {
          this.next("stagger");
          this.audio.fx("gong");
        }
        if(aided)this.checkpoint?.();
      }
    }
  }
  private enterDoor() {
    if(this.trip?.cleared){this.next("opening",L.victory);this.audio.fx("gate");return}
    this.tries = this.trip?0:this.skills.revive;
    this.next("door", this.pack.rounds[boxZ.length].word.es);
    this.audio.fx("lock");
    this.lock = 0.45;
  }
  private lastTest() {
    if (this.pack.challenge && !this.reviewed) this.ask("challenge");
    else {
      this.next("question", P.missing);
      this.lock = 0.51;
    }
  }
  ask(phase: "fetch" | "riddle" | "challenge") {
    this.dx = this.dz = 0;
    const greeted = phase === "fetch" && this.harbor?.tower && this.harbor.talking &&
      this.text === this.harbor.intro;
    this.next(phase);
    this.cue(greeted ? lines.choose : this.instruction, false, this.clue.word.es);
    this.audio.fx(this.harbor?.talking?"bell":phase === "fetch" ? "creak" : phase === "challenge" ? "gong" : "lock");
    this.lock = 0.38;
  }
  choose(i: number) {
    if (this.suspended || !this.choosing || !Number.isInteger(i) || i < 0 || i >= 3) return;
    if (!this.puzzle && this.phase !== "question" && this.phase !== "door") return;
    const door = this.phase === "door",
      word = door || this.puzzle ? this.clue.word : this.pack.solution;
    const correct = this.options.findIndex((w) => w.id === word.id);
    this.wrong = i !== correct;
    this.picked = i;
    this.miss = correct;
    this.changed++;
    this.delay = this.wrong ? 1.85 : 0.66;
    // Record even the answers that the helmet forgives, before any feedback.
    grade(word, !this.wrong);
    if (this.wrong) {
      if (door) {
        this.tries--;
        this.reviewWords = [word.id, ...this.reviewWords.filter(id => id !== word.id)].slice(0,3);
      }
      this.checkpoint?.();
      this.audio.fx("wrong", 0.8);
      this.cue(word.es);
      if (door && this.tries < 0) {
        this.audio.fx("giantlaugh", 0.94, -4, 1.05);
        this.delay = 2.71;
      }
    } else {
      if (door) this.unlocked++;
      else if(this.vault)this.company.charge(this,word.es);
      this.checkpoint?.();
      this.audio.fx("key", 0.93, this.unlocked);
      this.audio.fx("bell", 0.4, this.unlocked);
    }
  }
  private resolve() {
    const i = this.picked;
    this.picked = this.miss = -1;
    this.changed++;
    if (this.phase === "challenge") {
      if (this.wrong) this.clue.choices = mix(this.clue.choices);
      else this.reviewed = true;
      this.lastTest();
    } else if (this.puzzle) {
      if (this.wrong) {
        const phase = this.phase === "fetch" ? "fetch" : "riddle";
        this.clue.choices = mix(this.clue.choices);
        this.ask(phase);
      } else {
        this.next("vault");
        this.vault!.accept(this);
      }
    } else if (this.phase === "hunt") {
      if (this.wrong) {
        this.go = undefined;
        this.look = this.tilt = 0;
        this.x = 0;
        this.z = boxZ[this.round] + 4.15;
        this.cue(this.clue.word.es);
      } else if (this.round < boxZ.length - 1) {
        this.round++;
        this.cleared = false;
        this.next("trail", L.follow);
        this.angle = pi;
      } else {
        this.scrollX = boxX[i];
        this.next("cache", lines.read);
      }
    } else if (this.phase === "question") {
      if (this.wrong) {
        this.dragon = this.level===9?Math.min(100,this.dragon+25):25;
        const prev = this.pack.pictures;
        this.pack.pictures = [prev[2], prev[0], prev[1]];
        this.next("retry", this.pack.scripture.verse);
      } else if(this.level===9&&!this.promise){
        this.promise=true;this.wounds=0;this.graceFlash=2.2;this.hp=Math.min(this.hp+2,this.skills.lives+this.bonus);
        this.blocks=this.skills.shield+1+Number(this.blessing);
        this.next("fight");this.prepare();this.audio.fx("power");
      } else {
        this.next("finish", L.hit);
        this.audio.fx("power");
        this.flash = 0.15;
      }
    } else if (this.phase === "door") {
      if (this.tries < 0) {
        this.audio.fx("warp", 1, -7);
        this.next("lost", L.fail);
        return;
      }
      if (this.wrong) this.clue.choices = mix(this.clue.choices);
      const id = this.order.shift()!;
      if (this.wrong) this.order.push(id);
      if (!this.order.length) {
        this.next("opening", this.level===12?R.crown:L.victory);
        this.audio.fx("gate");
        this.audio.fx("magic", 1, 2, 0.7);
      } else {
        this.cue(this.clue.word.es);
        this.lock = 0.27;
      }
    }
  }
  private prepare(counter=false) {
    this.cycle++;
    this.earnedOpening = false;
    if(this.trip&&this.level===1&&this.trip.chapter>1){
      const turns:Record<number,Attack[]>={2:["fire","tail","bite","bomb"],5:["sand","bite","tail","charge","bomb"],6:["bite","tail","fire","bomb","charge"],7:["howl","charge","tail","bite","bomb"],9:["charge","tail","bite","fire","bomb"],13:["bite","tail","arrows","charge","bomb"],15:["fire","charge","bite","arrows","bomb"],17:["gale","tail","fire","bite","bomb"],18:["arrows","bite","tail","bomb","charge"]}
      const moves=turns[this.trip.chapter]
      if(moves){
        this.pattern=[moves[0],...mix(moves.slice(1,-1)),moves[moves.length-1],"rest"]
        if(this.dragon<45&&this.trip.chapter>=9)this.pattern.splice(2,0,this.cycle%2?"tail":"bite")
        this.telegraph();return
      }
    }
    if(this.level===12){
      const [a,b]=mix<Attack>(["bite","tail"]);
      this.pattern=this.tide===1?[a,"charge",b,"fire","rest"]:this.tide===2?
        ["arrows","gale",a,"bomb",b,"rest"]:
        ["howl",a,"arrows","fire",b,"charge","howl","rest"];
      if(counter)this.pattern.unshift("charge");
      this.telegraph();return;
    }
    if(this.level===11){
      const [cut,sweep]=mix<Attack>(["tail","bite"]);
      this.pattern=!this.veils?[cut,sweep,"charge","rest"]:this.veils===1?
        ["howl",cut,"charge",sweep,"rest"]:["charge",sweep,"howl",cut,"charge","rest"];
      this.telegraph();return;
    }
    // Always finish a phrase with marked falling fire, then a vulnerable breath.
    if(this.level===10){
      // He shifts from pursuit to close swings, then tries to pin you with two roars.
      const [high,low]=mix<Attack>(["bite","tail"]);
      this.pattern=this.dragon>66?[high,"charge",low,"howl","rest"]:
        this.dragon>33?["charge",high,"howl",low,high,"rest"]:
        ["howl",low,"charge",high,"howl","rest"];
      this.telegraph();return;
    }
    if(this.level===9){
      const pair=mix<Attack>(["tail","bite"]);
      this.pattern=this.dragon>55?[pair[0],"charge","fire",pair[1],"rest"]:
         ["fire",pair[0],"bomb","arrows",pair[1],"fire","rest"];
      if(this.cycle%2===0)this.pattern.splice(this.dragon>55?3:1,0,"charge");
      this.telegraph();return;
    }
    if(this.level===8){
      const wave=mix<Attack>(["charge","bite","tail"]);
      this.pattern=this.dragon>50?["sand",...wave,"rest"]:[wave[0],"sand",wave[1],"bomb",wave[2],"sand","rest"];
      this.telegraph();return;
    }
    if(this.level===7){
      const [first,last]=mix<Attack>(["tail","bite"]);
      const leap=this.cycle%2?"charge":"bomb";
      this.pattern=this.dragon>50?["howl",first,leap,last,"rest"]:[first,"howl",leap,last,"howl","rest"];
      this.telegraph();return;
    }
    if(this.level===6){
      const wave=mix<Attack>(["bite","tail"]);
      this.pattern=["gale",wave[0],"fire",wave[1],"bomb","rest"];
      if(this.dragon<=50)this.pattern.splice(4,0,"gale");
      this.telegraph();return;
    }
    if(this.level===5){
      // Do not call Corre twice in a row. The second dart gets its own
      // windup and a block even without armor or Caridad’s blessing.
      const wave=mix<Attack>(["fire","bite","tail","charge"]);
      if(wave[3]==="charge"||wave[3]==="fire"){
        const swap=wave.findIndex(k=>k==="tail"||k==="bite");
        [wave[3],wave[swap]]=[wave[swap],wave[3]];
      }
      // Split the volley from the other duck cue. A wing always
      // rises before the close swipe or the incoming broadside.
      const gaps=[0,1,2,3].filter(i=>wave[i]!=="bite"&&wave[i-1]!=="bite");
      wave.splice(mix(gaps)[0],0,"arrows");
      if(this.dragon<=50)wave.push("fire");
      this.pattern=[...wave,"bomb","rest"];
      this.telegraph();return;
    }
    this.pattern =
      this.level >= 3
        ? [...mix<Attack>(["fire", "bite", "tail"]), "bomb", "rest"]
        : this.level === 2
          ? [
              ...mix<Attack>(["fire", this.cycle % 2 ? "tail" : "bite"]),
              ...(this.cycle > 1 ? [this.cycle % 2 ? ("bite" as const) : ("tail" as const)] : []),
              "bomb",
              "rest",
            ]
          : [...mix<Attack>(["fire", this.cycle % 2 ? "tail" : "bite"]), "bomb", "rest"];
    this.telegraph();
  }
  private telegraph() {
    this.risingAir=false;
    this.feedback=undefined;
    this.attack = this.pattern.shift()!;
    if(this.attack==="sand"||this.attack==="howl"||this.attack==="gale"||(this.level===12||this.level===9)&&this.attack==="fire"||this.level===6&&this.attack==="fire"||this.level===5&&this.attack==="fire"&&this.pattern[0]==="bomb"&&this.dragon<=50){
      this.blocks=Math.max(this.blocks,1);
    }
    this.steered = false;
    this.openingHits = 0;
    this.beat = 0;
    this.warn =
      this.level===12?(this.surge?1.96:this.attack==="charge"||this.attack==="bomb"?1.63:1.57-.055*this.tide):this.level===11?(this.attack==="howl"?1.95:this.attack==="charge"?1.72:1.62-this.veils*.07):this.level===10?(this.attack==="howl"?1.92:this.attack==="charge"?1.76:1.51):this.level===9?(this.attack==="fire"?1.8:this.attack==="charge"||this.attack==="bomb"?1.68:1.47):this.level===8?(this.attack==="sand"?1.92:this.attack==="charge"||this.attack==="bomb"?1.74:1.48):this.level===7?(this.attack==="howl"?1.85:this.attack==="charge"?1.68:1.5):this.level===6?(this.attack==="gale"?1.82:this.attack==="bomb"?1.75:1.5):this.level===5?(this.attack==="arrows"?1.61:this.attack==="charge"?1.58:this.attack==="bomb"?1.64:this.attack==="fire"?1.5:1.36):this.level===4 ? (this.attack==="bomb"?1.64:this.attack==="fire"?1.53:1.34) : this.level === 3
        ? this.attack === "bomb"
          ? 1.79
          : this.attack === "fire"
            ? 1.65
            : 1.41
        : this.level === 2
          ? this.attack === "bomb"
            ? 1.83
            : 1.48
          : this.attack === "bomb"
            ? 1.95
            : 1.65;
    if(this.level===9&&(this.wounds&1))this.warn=Math.max(1.25,this.warn-.15);
    this.duration =
      this.attack === "rest" ? (this.level===12?2.28:this.level===11?2.57:this.level===10?2.64:this.level===9?2.54:this.level===8?2.7:this.level===7?2.78:this.level===6?2.85:this.level===5?2.72:this.level===4 ? (this.cycle===1?3.27:2.82) : this.level === 3 ? (this.cycle === 1 ? 3.54 : 3.05) : 3.87) : this.warn + 0.88;
    if(this.trip?.chapter===1&&this.trip.flags.alarm&&this.attack==="bomb"){this.warn+=.65;this.duration+=.65;this.audio.fx("bell")}
    if(this.trip&&this.level===1&&this.trip.chapter>1){
      if(this.trip.chapter===2&&this.trip.flags.fireg&&this.attack==="bomb"){this.warn+=.53;this.duration+=.53;this.audio.fx("bell")}
      if(this.attack==="rest")this.duration=Math.max(2.61,3.62-.061*this.trip.chapter)
      const n=this.trip.chapter,s=this.trip.room;
      if(this.attack==="fire")this.blocks=Math.max(this.blocks,1)
      if(n===13&&s?.ally&&this.attack==="rest")this.duration+=1.1
      if(n===7&&s?.rescue&&this.attack==="charge"||n===17&&s?.garden&&this.attack==="gale"){
        this.warn+=.68;this.duration+=.68;this.audio.fx("bell")
      }
    }
    this.aimX = this.x;
    this.aimZ = this.z;
    if (this.attack === "rest") {
      this.blocks = this.skills.shield + 1 + Number(this.blessing);
      this.audio.fx("growl", 0.59, -8);
    }
    this.counter = 0;
    this.cue(commands[this.attack]);
    if(this.surge)this.audio.fx("wave",.86,-6);
    this.audio.fx(
      this.level === 3
        ? this.attack === "fire"
          ? "creak"
          : "thud"
        : this.level === 2 && this.attack === "fire"
          ? "wave"
          : this.attack==="sand"?"wind":this.attack === "fire"
            ? "fire"
            : this.attack === "bomb"
              ? "thunder"
              : "swoop",
      0.53,
      -3,
    );
  }
  // The glassworks and the tower vents share one set of bellows.
  risingAir=false;
  get weakness(){
    const n=this.trip?.chapter||0
    return n===16?"howl":n===5?"sand":n===7||n===11||n===13||n===15?"charge":n===6||n===9?"tail":n===8||n===17?"gale":n===10||n===18?"arrows":n===12?"howl":n===14?"sand":"bomb"
  }
  get canVent(){
    return !!this.trip?.flags.vent && this.trip.chapter<19 && this.phase==="fight" && this.attack===this.weakness &&
      !this.risingAir && this.beat<this.warn && !this.suspended;
  }
  vent(){
    if(!this.canVent)return;
    this.risingAir=true;
    if(this.trip?.chapter===1)this.audio.say("el viento");
    this.audio.fx(this.trip?.chapter===2?"wave":"wind");
    this.changed++;
    this.checkpoint?.();
  }
  private damage() {
    if(this.trip && this.risingAir && this.attack===this.weakness){
      const f=this.trip.flags;
      const n=this.trip.chapter,s=this.trip.room;
      if(n===6&&s?.garden&&!s.bloomUsed){s.bloomUsed=1;this.heal()}
      const force=(n===15&&s?.cart?5:0)+(s?.done?2:0)+(this.trip.chapter===1?6:!f.countered?9:4)+2*(Number(!!f.fireg)+Number(!!f.fired)+Number(!!f.firee));
      const damage=Math.min(force,Math.max(0,this.dragon-1));
      this.dragon-=damage;
      f.countered=1
      this.earnedOpening=true;this.recoil=.7;this.counter=1.55+(n===9?.55*((s?.a||0)+(s?.b||0)):0);
      this.signal("hit",damage);this.shake=.15;
      this.audio.fx("boom");this.impact(this.bx,this.bz,0xffac39,false,1.8);
      this.changed++;return;
    }
    const d = Math.hypot(this.x - this.aimX, this.z - this.aimZ);
    const near = Math.hypot(this.x - this.bx, this.z - this.bz);
    const avoid =
      this.move === "roll" ||
      (this.move === "jump" && this.attack === "tail") ||
      (this.move === "duck" && (this.attack === "bite"||this.attack==="arrows"));
    const safe = this.attack==="sand"||this.attack==="howl"?false:this.attack==="gale"?d>1.62:this.attack==="arrows"?d>1.49:this.attack==="charge"?d>1.42:this.attack === "bomb" ? d > 1.58 : this.attack === "fire" ? d > 1.18 : near > 4.74;
    this.audio.fx(
      this.level === 3
        ? this.attack === "bomb"
          ? "boombig"
          : "punch"
        : this.level === 2 && (this.attack === "bomb" || this.attack === "fire")
          ? "wave"
          : this.attack === "bomb"
            ? "boombig"
            : this.attack === "fire"
              ? "boom"
              : "swish",
      1,
      -3,
    );
    if (this.attack === "bomb" || this.attack === "fire"||this.attack==="charge")
      this.impact(this.aimX, this.aimZ, this.level === 2 ? 0x63ffff : 0xff641a, false, 0.4);
    const protectedNow = this.consumeGuard();
    if (safe || avoid) {
      this.changed++;
      // The sword's automatic lunge is not a deliberately timed dodge.
      if (avoid || this.steered) this.earnedOpening = true;
      return;
    }
    if (protectedNow) {
      this.earnedOpening = true;
      this.blocks--;
      this.parry = 0.28;
      this.signal("block");
      if(this.trip&&this.level===1&&this.attack==="fire"){
        this.dragon=Math.max(1,this.dragon-9)
        this.signal("hit",9);this.audio.fx("wind");this.recoil=.6
        this.impact(this.bx,this.bz,0x58efff,false,2)
      }
      const reflect = (this.level >= 3||this.trip) && (this.attack === "fire"||this.attack==="gale"||this.attack==="howl"||this.attack==="sand");
      this.counter = reflect ? 1.6 : 1.22;
      if (reflect) {
        this.audio.fx("anvil", 0.85, -3);
        this.audio.fx("thud", 1, -5, 0.36);
      }
      this.duration = Math.max(this.duration, this.beat + this.counter);
      this.cue(L.hit);
      if (this.time - this.blockStart < 1.55) this.audio.fx("metal", 0.69, 4);
      this.audio.fx("block");
      this.impact(this.x, this.z - 0.7, 0x87ffff);
      this.changed++;
      return;
    }
    const aid=this.trip?.room
    if(aid&&!aid.saveUsed&&(this.trip?.chapter===5&&aid.patient&&this.attack==="sand"||
      this.trip?.chapter===18&&aid.rescue&&this.attack==="arrows")){
      aid.saveUsed=1
      if(this.attack==="arrows")this.dragon=Math.max(1,this.dragon-7)
      this.audio.fx("sparkle");this.signal("block");this.parry=.32
      this.impact(this.x,this.z-.7,0x70fff9)
      return
    }
    // Fiel saves the first otherwise damaging blow, never a successful
    // dodge or block. This grants no counter, experience or answer credit.
    if(this.level===8 && this.pendant){
      this.pendant=false;
      this.pendantFlash=1.6;
      this.parry=.32;
      this.audio.fx("sparkle",1,3);
      this.impact(this.x,this.z-.7,0x70fff9);
      this.signal("block");
      return;
    }
    // The three lights protect only the last heart. This is neither a
    // parry nor an attack opportunity. Fiel, dodges and blocks go first.
    if (this.hp === 1 && this.stars === 3 && !this.spentLight) {
      this.spentLight = true;
      this.parry = .35;
      this.audio.fx("sparkle",1,4);
      this.impact(this.x, this.z-.7, 0xffdb66);
      this.signal("rescue");
      this.checkpoint?.();
      return;
    }
    if(this.level===9){
      this.wounds|=this.attack==="tail"||this.attack==="bomb"?4:this.attack==="arrows"||this.attack==="bite"?1:2;
      this.cue(this.wounds&4&&(this.attack==="tail"||this.attack==="bomb")?N.foot:this.attack==="arrows"||this.attack==="bite"?N.head:N.hand);
    }
    if(this.attack==="gale")this.z=Math.min(this.z+1.7,1.8);
    this.hurt = 0.48;
    this.shake = 0.3;
    this.hp--;
    this.signal("loss",1);
    this.changed++;
    this.z = Math.min(this.z + 0.7, -0.96);
    this.audio.fx("ouch");
    this.go = undefined;
    this.action("hit", 0.43);
    if (!this.hp) {
      this.dragon=Math.min(100,this.dragon+20);
      this.next("wake",story.stand);
      this.checkpoint?.();
    }
  }
  private get atScroll() {
    return this.phase === "cache" && Math.hypot(this.x - this.scrollX, this.z - this.scrollZ) < 1.24;
  }
  private walkTo(dt: number) {
    if (this.phase === "fight" && (this.dx || this.dz)) this.steered = true;
    let x = this.dx,
      z = this.dz;
    if (this.phase === "hunt" && this.wrong && this.delay > 0) {
      // Retreat while the correction is spoken. Don't leave the player
      // pressed up against the broken box with the other choices offscreen.
      const k = 1 - Math.exp(-dt * 4);
      this.x *= 1 - k;
      this.z += (boxZ[this.round] + 4.15 - this.z) * k;
      return;
    }
    const hunt = this.phase === "hunt";
    // A second thumb may pick a crate while the first still pushes forward.
    // That deliberate choice is the only time to walk right up to the row.
    if (hunt && (this.go?.box !== undefined || this.delay > 0)) x = z = 0;
    if (this.motion > 0 && this.move !== "jump" && !(this.battle && this.move === "slash")) {
      x = z = 0;
    } else if (x || z) this.go = undefined;
    else if (this.go) {
      x = this.go.x - this.x;
      z = this.go.z - this.z;
      // Correct the lane before the bend, not gradually over the whole road.
      if (this.phase === "trail") {
        const lane = this.obstacle ? 0 : this.go.x;
        x = clamp((lane - this.x) * 3, -1, 1);
        z = clamp(z, -1, 1);
      }
      if (Math.hypot(x, z) < 0.25) {
        const act = this.go.box !== undefined || this.battle;
        if (act) this.strike();
        else this.go = undefined;
        x = z = 0;
      }
    }
    // A held thumb must not carry us through the pickup while the guide
    // finishes speaking. Both manual movement and tap-to-walk reach here.
    if (this.atScroll) x = z = 0;
    if (this.battle && this.move === "slash" && this.position < 0.4) {
      const d = Math.hypot(this.bx - this.x, this.bz - this.z);
      // Keep a promised opening reachable after a lateral roll, including
      // at 16 fps. Move only during windup and never assist a blind swing.
      const speed = this.strikeCanHit ?
        Math.max(10,(d-3.6)/Math.max(.025,this.motion-this.span*.61)):10;
      const step = Math.min(dt * speed, Math.max(0, d - 3.55)) / Math.max(1, d);
      this.x += (this.bx - this.x) * step;
      this.z += (this.bz - this.z) * step;
    }
    if (
      !this.aiming &&
      this.aimHold <= 0 &&
      ((this.phase === "trail" && this.dz < 0) || this.battle || this.phase === "hunt")
    ) {
      this.look *= Math.exp(-dt * 3.9);
      this.tilt *= Math.exp(-dt * 3.9);
    }
    const speed = (this.level===9 && (this.wounds&4)?.78:1)*(this.guard ? 2.35 : this.phase === "trail" ? 4.62 : 4.14) * (2 - this.skills.slow);
    const distance = (dt * speed) / Math.max(1, Math.hypot(x, z));
    this.walk = Math.hypot(x, z) > 0.12;
    const fromX = this.x;
    const fromZ = this.z;
    this.x += x * distance;
    this.z += z * distance;
    if (this.move === "roll") this.x += dt * this.roll * 6.9;
    this.z = clamp(
      this.z,
      this.battle
        ? this.bz + 2.48
        : this.phase === "gate"
          ? -12.5
          : this.phase === "cache"
            ? -1.85
            : this.phase === "trail" && !this.cleared
              ? this.trial.z + (this.obstacle === "strike" ? 2.65 : 1.46)
              : boxZ[this.round] + 1.05,
      this.battle
        ? -0.94
        : this.phase === "hunt"
          ? boxZ[this.round] + 4.3
          : this.phase === "trail"
            ? boxZ[this.round - 1] + 1.7
            : 2.8,
    );
    const reading = hunt && !this.go && this.move !== "slash" && this.delay <= 0;
    if (reading) this.z = Math.max(this.z, boxZ[this.round] + 4.05);
    const limit = reading ? boxX[2] : this.battle ? 3.6 : breadth(this.z);
    this.x = clamp(this.x, -limit, limit);
    if (reading && this.x === fromX && this.z === fromZ) this.walk = false;
    if (this.battle) this.angle = Math.atan2(this.bx - this.x, this.bz - this.z);
    else if (this.walk) this.angle = Math.atan2(x, z);
    if (this.walk && this.stepClock <= 0) {
      this.stepClock = 0.295;
      this.audio.fx(bridge(this.z) ? "stepwood" : "stepstone", 0.45);
    }
    if (this.phase === "trail") {
      if (this.visited < this.round && this.z <= entrances[this.round - 1] + 0.12) {
        this.vault = new Vault(this.round, Math.random() < 0.5, Math.random() < 0.5);
        this.startRoute();
        this.tilt = this.look = 0;
        this.dx = this.dz = 0;
        this.next("vault", this.vault.goal);
        this.audio.fx("creak", 0.82);
        this.flash = 0.26;
        return;
      }
      if (!this.gems.has(this.round) && Math.hypot(this.x - this.findX, this.z - this.spring) < 1.15) {
        this.gems.add(this.round);
        this.bonus++;
        this.hp++;
        this.signal("heart", 1);
        this.audio.fx("power", 0.91);
        this.impact(this.x, this.z, 0x79faff);
        this.changed++;
      }
      if (this.obstacle) {
        const cmd = this.obstacle === "jump" ? L.jump : this.obstacle === "guard" ? L.block : L.hit;
        if (this.text !== cmd) {
          this.cue(cmd);
          this.audio.fx(this.obstacle === "guard" ? "fire" : "chain");
        }
        if (this.guard && this.obstacle === "guard") {
          this.parry = 0.3;
          this.clearTrial();
        }
      } else if (this.cleared && this.age > 1.35 && this.isPraise(this.text)) this.cue(L.follow);
      if (this.z <= boxZ[this.round] + 4.38) {
        this.angle = pi;
        this.next("hunt", L.break);
      }
    }
    if (this.atScroll && !this.audio.busy) {
      this.audio.fx("page");
      this.foundScroll = true;
      this.next("scroll", P.found);
    }
    if (this.phase === "gate" && this.z < -10.52 && Math.abs(this.x) < 2.6) this.enterDoor();
  }
  tick(dt: number) {
    if (this.errands.open) {
      if(this.errands.listening&&!this.audio.busy){this.errands.listening=false;this.changed++}
      return;
    }
    if (this.city?.panel||this.company.open||this.vision||this.suspended||this.field?.open) return;
    const route=this.vault?.route;
    if(route?.pickup)route.pickup=Math.max(0,route.pickup-dt);
    if(route?.reveal)route.reveal=Math.max(0,route.reveal-dt);
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.recoil = Math.max(0, this.recoil - dt);
    this.parry = Math.max(0, this.parry - dt);
    if(this.counter>0&&this.counter<=dt)this.changed++;
    this.counter = Math.max(0, this.counter - dt);
    this.aimHold -= dt;
    if (this.attacking && !this.defending && !this.motion && (this.vault?.foe || this.phase === "fight"))
      this.strike();
    if (this.feedback && this.time - this.feedback.at > 1.26) {
      this.feedback = undefined;
      this.changed++;
    }
    this.time += dt;
    this.age += dt;
    const locked = this.lock > 0;
    this.lock -= dt;
    if (locked && this.lock <= 0) this.changed++;
    if (this.listening && !this.audio.busy) {
      this.listening = false;
      this.changed++;
    }
    if (this.presenting && !this.listening && this.lock <= 0) {
      this.presenting = false;
      this.changed++;
    }
    if(this.phase==="fetch"&&this.harbor?.talking&&this.text===this.harbor.intro&&this.choosing&&this.picked<0){
      this.cue(lines.choose,false,this.clue.word.es);
      this.lock=.4;
    }
    if(this.graceFlash>0){this.graceFlash=Math.max(0,this.graceFlash-dt);if(!this.graceFlash)this.changed++;}
    if(this.pendantFlash>0){this.pendantFlash=Math.max(0,this.pendantFlash-dt);if(!this.pendantFlash)this.changed++;}
    this.stepClock -= dt;
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.hurt = Math.max(0, this.hurt - dt);
    if (this.delay > 0) {
      this.delay = Math.max(0, this.delay - dt);
      if (this.delay <= 0) this.resolve();
    }
    if (this.motion > 0) {
      const before = this.position;
      this.motion = Math.max(0, this.motion - dt);
      if (this.move === "slash" && before < 0.39 && this.position >= 0.39) this.connect();
      if (!this.motion) {
        this.move = "none";
        if (this.queued) {
          this.queued = false;
          if (this.phase === "fight" || this.vault?.foe) this.strike();
        }
      }
    }
    if (this.vault) {
      if (this.phase === "device") return;
      if (this.seal) this.advanceSeal(dt);
      else if (!this.puzzle) {
        if(this.level<=8)this.company.tick(this,this.vault,dt);
        this.vault.tick(this, dt);
      }
      return;
    }
    if (this.moving) this.walkTo(dt);
    switch (this.phase) {
      case "pull":
        this.z = 17 - 4.52 * this.portal ** 1.6;
        if (this.age > 1.54) {
          if(this.trip&&!this.trip.flags.inner){
            this.round=1
            this.vault=this.trip.chapter===1?new City(this.trip):new Frontier(this.trip)
            if(this.trip.flags.district)this.company.restore(this,this.trip.supplies)
            this.next("vault")
            this.audio.fx("bell",.65)
            this.checkpoint?.()
            break
          }
          if (this.level >= 2) {
            this.round = 1;
            const world = this.level===12?new River(Math.random()<.5,this.pack):this.level===11?new Dream(Math.random()<.5,this.pack):this.level===10?new Castle(Math.random()<.5,this.pack):this.level===9?new Ravine(Math.random()<.5,this.pack):this.level===8?new Fair(Math.random()<.5,this.pack):this.level===7?new Hollow(Math.random()<.5):new Harbor(Math.random() < 0.5, this.level === 3, this.level===4,this.level>=5,this.level===6);
            if(world instanceof Harbor && world.tower)world.startClock();
            this.vault = world;
            this.startRoute();
            this.next("vault", this.level===12?R.title:this.level===11?story.esperanza:this.level===10?K.lost:this.level===9?N.guide:this.level===8?fairLines.start:this.level===7?story.evangelista:this.level===5?T.help:this.level===4?T.greet:P.chest);
            this.audio.fx(this.level>=9?"thunder":"bird", 0.8);
            this.audio.fx(this.level >= 3 ? "wind" : "wave", 0.57);
            this.flash = 0.2;
            break;
          }
          this.z = startZ;
          this.flash = 0.38;
          this.next("hunt", L.break);
        }
        break;
      case "hunt":
        if (this.delay <= 0 && this.age > 1.52 && this.text !== this.clue.word.es) this.cue(this.clue.word.es);
        break;
      case "arrive":
        this.z -= Math.min(dt * 2.21, Math.max(0, this.z + 3.82));
        this.x *= Math.exp(-dt * 1.4);
        this.angle = pi;
        if (this.age > (this.level===10?4.12:this.level===9?4.93:this.level===5?4.54:2.65)) {
          this.next("fight");
          this.prepare();
        }
        break;
      case "fight": {
        if(this.level===11 && this.veils<2 && this.dragon<=(this.veils?34:67)){
          this.dragon=this.veils?34:67;this.veils++;
          this.mirrors=mix([0,1,2]);this.guard=false;this.queued=false;
          this.dx=this.dz=0;this.go=undefined;this.walk=false;
          this.audio.fx("gong");this.cue(this.sigil===0?V.crown:V.bell);
          this.changed++;this.checkpoint?.();break;
        }
        if(this.level===9&&!this.promise&&this.dragon<=50){
          this.dragon=50;this.next("stagger");this.audio.fx("gong");break;
        }
        this.bx += clamp(this.x - this.bx, -dt * 1.88, dt * 1.88);
        const targetZ = this.attack === "tail" || this.attack === "bite" ? Math.min(-5.21, this.z - 3.34) : -8;
        this.bz += clamp(targetZ - this.bz, -dt * 2, dt * 2);
        const before = this.beat;
        this.beat += dt;
        // A returned stone can crack the shell. The sword or staff must
        // still stun the guardian before the scripture can finish the fight.
        if (
          this.level >= 3 &&
          (this.attack === "fire"||this.attack==="gale"||this.attack==="howl"||this.attack==="sand") &&
          this.duration > this.warn + 1.4 &&
          before < this.warn + 0.36 &&
          this.beat >= this.warn + 0.36
        ) {
          this.impact(this.bx, this.bz, 0xffdc65, false, 1.96);
          this.recoil = 0.27;
          if (this.dragon > 1) {
            const chips = Math.min(this.dragon - 1, this.level===12?(this.surge?3:1)+this.feathers:this.attack==="sand"?4+4*this.feathers:this.attack==="howl"&&this.level>=10?3+2*this.feathers:this.attack==="howl"?5+5*this.feathers:this.attack==="gale"?4+4*this.feathers:this.level===9?4+this.feathers*2:this.level===5?6+this.chimes*2:this.level===4&&this.chimes===3 ? 12 : 6);
            this.dragon -= chips;
            this.signal("hit", Math.ceil(chips));
          }
          this.changed++;
        }
        if (this.attack !== "rest" && before < this.warn && this.beat >= this.warn) this.damage();
        if (this.beat > this.duration) {
          // A block, leap, duck or dodge in this sequence exposes the chest.
          // Ignoring all three calls gives the wyvern the initiative again.
          if ((this.level>=7 ? this.pattern[0]==="rest" : this.attack === "bomb") && !this.earnedOpening) {
            this.blocks = this.skills.shield + 1 + Number(this.blessing);
            this.pattern = [];
          }
          if (this.pattern.length) this.telegraph();
          else this.prepare();
        }
        break;
      }
      case "wake":
        if (this.age > 2.06) {
          this.hp = this.skills.lives + Number(this.bonus);
          this.x = 0;
          this.z = -3.6;
          this.bx = 0;
          this.bz = -8;
          this.blocks = this.skills.shield + 1 + Number(this.blessing);
          this.next("arrive");
          this.flash = 0.25;
        }
        break;
      case "stagger":
        if (this.age > 1.2){
          if(this.level===9&&this.promise)this.next("finish", L.hit);
          else this.lastTest();
        }
        break;
      case "retry":
        if (this.age > 2 && !this.audio.busy) {
          this.next("fight");
          this.prepare();
        }
        break;
      case "flee":
        if (this.age > 0.47 && !this.text) {if(this.level===12){this.cue(R.enter);this.audio.fx("wave");this.flash=.52}else if(this.level===11){this.cue(V.wake);this.audio.fx("bell");this.flash=.3}else if(this.level===10){this.cue(K.prisoners);this.audio.fx("boombig",1,-5);this.shake=.29}else this.cue(lines.return, true);}
        if (this.age > 3.13) {
          this.next("gate", L.door);
          this.angle = pi;
        }
        break;
      case "opening":
        if (this.age > (this.level===12?5.2:2.7)) {
          this.next("win", this.level===12?R.city:lines.win);
          this.audio.fx("win");
        }
        break;
    }
  }
}
