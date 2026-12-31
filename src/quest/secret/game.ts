import {perks} from "../armor";
import {mixer} from "../sound";
import {crossing as L} from "../spoken";
import {grade,mix,type Lesson,locks} from "./lesson";
import type { Outfit } from "./load";
import {clamp,width,pi} from "./valley";

export type Phase="portal"|"pull"|"hunt"|"cache"|"scroll"|"arrive"|"fight"|"stagger"|"question"|"retry"|"finish"|"flee"|"gate"|"door"|"opening"|"win"|"lost"|"wake";
type Attack="fire"|"tail"|"bomb"|"bite"|"rest";
type Motion="jump"|"roll"|"duck"|"slash"|"hit"|"none";
type Target={x:number;z:number;box?:number};
const commands={fire:L.block,tail:L.jump,bomb:L.run,bite:L.duck,rest:L.hit};
export const boxZ=[8,-.25],boxX=[-1.69,0,1.69];
const ease=(x:number)=>x*x*(3-2*x);
export class Game {
  phase:Phase="portal";
  paused=false;lostContext=false;time=0;age=0;
  text:string=L.play;
  x=0;z=17;angle=pi;
  dx=0;dz=0;walk=false; stepClock=0;
  move:Motion="none";motion=0;span=0;
  guard=false;held=0; roll=1;combo=0;
  go?:Target; round=0; picked=-1;miss=-1; delay=0;
  scrollX=0;scrollZ=-.25;
  hp=0; tries=0; blocks=0; shieldTime=0;
  dragon=100; bx=0;bz=-8;aimX=0;aimZ=0;
  attack:Attack="fire";beat=0;duration=0;warn=0;cycle=0;pattern:Attack[]=[];
  shake=0;freeze=0;flash=0;hurt=0;
  unlocked=0;wrongs=0;lock=0; wrong=false;
  burst?:{x:number;y:number;z:number;color:number;wood:boolean};
  changed=0;
  readonly skills;
  readonly order=Array.from({length:locks[0]},(_,i)=>i);
  readonly audio;
  constructor(readonly pack:Lesson,readonly outfit:Outfit){
    this.skills=perks(undefined,outfit.gear);this.audio=pack.audio;
    this.hp=this.skills.lives;this.blocks=1+this.skills.shield;this.tries=this.skills.revive;
  }
  get moving(){return ["hunt","cache","fight","finish","gate"].includes(this.phase)}
  get battle(){return ["arrive","fight","stagger","question","retry","finish","flee","wake"].includes(this.phase)}
  get clue(){return this.pack.rounds[this.phase==="door"?this.order[0]+2:this.round]}
  get options(){return this.phase==="question"?this.pack.pictures:this.clue.choices}
  get position(){return 1-this.motion/this.span}
  get portal(){return clamp(this.age/1.54,0,1)}
  get open(){return this.phase==="win"?1:this.phase==="opening"?ease(clamp(this.age/2.6,0,1)):0}
  private cue(s:string,deep=false,next=""){this.text=s;this.audio.say(s,deep,next);this.changed++}
  repeat(){if(!this.paused&&this.text)this.audio.say(this.text,this.phase==="flee",this.phase==="flee"?L.soon:"")}
  private next(p:Phase,text=""){
    this.phase=p;this.age=0;this.text=text;this.go=undefined;this.walk=false;this.changed++;
    this.guard=false;this.held=0;this.motion=0;this.move="none";this.picked=-1;this.delay=0;this.miss=-1;
    if(text)this.cue(text);
  }
  pause(on:boolean){
    if(this.lostContext&&!on)return;
    this.paused=on;this.dx=this.dz=0;this.guard=false;this.held=0;this.go=undefined;
    this.audio.stop();if(!on){void mixer()?.resume();this.repeat()}
    this.changed++;
  }
  start(){
    if(this.paused)return;
    if(this.phase==="portal"){
      void mixer()?.resume();this.audio.fx("warp",1,-3);this.audio.fx("wind",.6);this.next("pull",L.go)
    } else if(this.phase==="scroll"){
      this.next("arrive",L.warning);this.audio.fx("flap",1,-4,.32);this.bx=0;this.bz=-8;
    } else if(this.phase==="win"||this.phase==="lost") location.reload();
    else this.strike();
  }
  private action(what:Motion,duration:number){
    this.move=what;this.span=this.motion=duration;
  }
  evade(dir:"left"|"right"|"up"|"down"){
    if(this.paused||!this.moving||this.motion>.11)return;
    this.go=undefined;this.guard=false;
    // A first-level learner can react as soon as the word is heard.
    if(this.phase==="fight"&&this.beat<this.warn&&this.beat>.12&&
      (dir==="up"&&this.attack==="tail"||dir==="down"&&this.attack==="bite")){
      this.action(dir==="up"?"jump":"duck",this.warn-this.beat+.49);this.audio.fx("jump",.52,-3);return;
    }
    if(dir==="up"){this.action("jump",.89);this.audio.fx("jump",.58,-5)}
    else if(dir==="down"){this.action("duck",1.07);this.audio.fx("swish",.5)}
    else{this.roll=dir==="left"?-1:1;this.action("roll",.53);this.audio.fx("whoosh",.67)}
  }
  route(target:Target){
    if(this.moving&&!this.paused&&this.move!=="slash")this.go=target;
  }
  private slashBox=-1;
  strike(){
    if(!this.moving||this.paused||this.delay>0||this.motion>0||this.guard)return;
    if(this.phase==="hunt"){
      const close=boxX.map((x,i)=>({i,d:Math.hypot(x-this.x,this.z-boxZ[this.round])})).sort((a,b)=>a.d-b.d)[0];
      const i=this.go?.box??close.i;
      if(Math.hypot(boxX[i]-this.x,boxZ[this.round]-this.z)>1.94){
        this.route({x:boxX[i],z:boxZ[this.round]+1.24,box:i});return
      }
      this.slashBox=i;
      this.angle=Math.atan2(boxX[i]-this.x,boxZ[this.round]-this.z);
    }else if(this.phase==="cache"){this.go={x:this.scrollX,z:this.scrollZ+.55};return}
    else if(this.phase==="gate"){this.go={x:0,z:-11.5};return}
    else if(this.phase==="fight"||this.phase==="finish"){
      const d=Math.hypot(this.x-this.bx,this.z-this.bz);
      if(d>3.74){this.go={x:this.bx,z:this.bz+2.75};return}
    }
    this.go=undefined;this.combo++;this.action("slash",.59);
    this.audio.fx(this.outfit.gear("sword")?"sword":"whoosh",.87,this.combo%2?0:-3);
  }
  private impact(x:number,z:number,color:number,wood=false,y=1.14){
    this.burst={x,y,z,color,wood};this.freeze=.069;this.shake=.19;
  }
  private connect(){
    if(this.phase==="hunt"){
      const i=this.slashBox,ok=this.clue.choices[i].id===this.clue.word.id;
      grade(this.clue.word,ok);this.impact(boxX[i],boxZ[this.round],ok?0xffc33a:0xff5a37,true,.69);
      this.audio.fx("woodbig",1,-2);this.audio.fx("plank",.75,3,.12);
      this.picked=i;this.delay=ok?.82:1.48;this.wrong=!ok;
      if(ok){this.audio.fx("sparkle",.66);this.cue(this.round===0?L.nice:L.scroll)}
      else{this.wrongs++;this.audio.fx("wrong",.7);this.miss=this.clue.choices.findIndex(w=>w.id===this.clue.word.id);this.cue(this.clue.word.es)}
    }else if(this.phase==="finish"){
      this.impact(this.bx,this.bz,0xffffa4,false,2.3);this.flash=.48;this.dragon=0;this.audio.fx("boombig");this.next("flee");
    }else if(this.phase==="fight"){
      const open=this.attack==="rest";
      this.impact(this.bx,this.bz+1.22,open?0xffc557:0x6cdfff,false,1.69);
      this.audio.fx(open?"thud":"block",1,-3);
      if(open){
        this.dragon=Math.max(0,this.dragon-(13+this.outfit.gear("sword")*.78));this.bz-=.13;this.changed++;
        if(this.dragon===0){this.next("stagger");this.audio.fx("gong");}
      }
    }
  }
  private enterDoor(){
    this.tries=this.skills.revive;this.next("door",this.pack.rounds[2].word.es);
    this.audio.fx("lock");this.lock=.45;
  }
  choose(i:number){
    if(this.paused||this.delay>0||this.lock>0||i<0||i>=3)return;
    if(this.phase!=="question"&&this.phase!=="door")return;
    const door=this.phase==="door",word=door?this.clue.word:this.pack.solution;
    const correct=this.options.findIndex(w=>w.id===word.id);
    this.wrong=i!==correct;this.picked=i;this.miss=correct;this.changed++;
    this.delay=this.wrong?1.85:.66;
    // Record even the answers that the helmet forgives, before any feedback.
    grade(word,!this.wrong);
    if(this.wrong){
      this.audio.fx("wrong",.8);this.cue(word.es);
      if(door){
        if(this.tries===0){this.tries=-1;this.audio.fx("giantlaugh",.94,-4,1.05);this.delay=2.71}
        else this.tries--;
      }
    }else{
      this.audio.fx("key",.93,this.unlocked);this.audio.fx("bell",.4,this.unlocked);
      if(door)this.unlocked++;
    }
  }
  private resolve(){
    const i=this.picked;this.picked=this.miss=-1;this.changed++;
    if(this.phase==="hunt"){
      if(this.wrong){this.clue.choices=mix(this.clue.choices);this.cue(this.clue.word.es)}
      else if(!this.round){
        this.round++;this.next("hunt",L.follow);this.angle=pi;
      }else{
        this.scrollX=boxX[i];this.next("cache",L.scroll);
      }
    }else if(this.phase==="question"){
      if(this.wrong){
        this.dragon=25;const prev=this.pack.pictures;
        this.pack.pictures=[prev[2],prev[0],prev[1]];this.next("retry",this.pack.scripture.verse!);
      }else{this.next("finish",L.hit);this.audio.fx("power");this.flash=.15}
    }else if(this.phase==="door"){
      if(this.tries<0){this.audio.fx("warp",1,-7);this.next("lost",L.fail);return}
      if(this.wrong)this.clue.choices=mix(this.clue.choices);
      const id=this.order.shift()!;
      if(this.wrong)this.order.push(id);
      if(!this.order.length){this.next("opening",L.victory);this.audio.fx("gate");this.audio.fx("magic",1,2,.7)}
      else {this.cue(this.clue.word.es);this.lock=.27}
    }
  }
  private prepare(){
    this.cycle++;
    // Always finish a phrase with marked falling fire, then a vulnerable breath.
    this.pattern=[...mix<Attack>(["fire",this.cycle%2?"tail":"bite"]),"bomb","rest"];
    this.telegraph();
  }
  private telegraph(){
    this.attack=this.pattern.shift()!;
    this.beat=0;this.warn=this.attack==="bomb"?1.95:1.65;
    this.duration=this.attack==="rest"?3.87:this.warn+.88;
    this.aimX=this.x;this.aimZ=this.z;
    if(this.attack==="rest"){this.blocks=this.skills.shield+1;this.audio.fx("growl",.59,-8)}
    this.cue(commands[this.attack]);
    this.audio.fx(this.attack==="fire"?"fire":this.attack==="bomb"?"thunder":"swoop",.53,-3);
  }
  private damage(){
    const d=Math.hypot(this.x-this.aimX,this.z-this.aimZ);
    const near=Math.hypot(this.x-this.bx,this.z-this.bz);
    const avoid=this.move==="roll"||this.move==="jump"&&this.attack==="tail"||this.move==="duck"&&this.attack==="bite";
    const safe=this.attack==="bomb"?d>1.58:this.attack==="fire"?d>1.18:near>4.74;
    this.audio.fx(this.attack==="bomb"?"boombig":this.attack==="fire"?"boom":"swish",1,-3);
    if(this.attack==="bomb"||this.attack==="fire")this.impact(this.aimX,this.aimZ,0xff641a,false,.4);
    if(safe||avoid)return;
    if(this.guard&&this.blocks>0&&this.attack!=="bomb"){
      this.blocks--;this.audio.fx("block");this.impact(this.x,this.z-.7,0x87ffff);this.changed++;return;
    }
    this.hurt=.48;this.shake=.3;this.hp--;this.changed++;
    this.z=Math.min(this.z+.7,-.96);
    this.audio.fx("ouch");this.go=undefined;this.action("hit",.43);
    if(!this.hp)this.next("wake");
  }
  private walkTo(dt:number){
    let x=this.dx,z=this.dz;
    if(this.motion>0&&this.move!=="jump"){x=z=0}
    else if(x||z)this.go=undefined;
    else if(this.go){
      x=this.go.x-this.x;z=this.go.z-this.z;
      if(this.phase==="hunt"&&this.round&&this.z>4.5&&this.go.z<4){x=-this.x;z=3.4-this.z}
      if(this.phase==="hunt"&&this.round&&this.z<=4.5&&this.z>2.65&&this.go.z<2){x=-this.x;z=1.6-this.z}
      if(Math.hypot(x,z)<.25){
        const act=this.go.box!==undefined||this.battle;
        if(act)this.strike();else this.go=undefined;x=z=0;
      }
    }
    const speed=(this.guard?1.56:4.14)*(2-this.skills.slow);
    const distance=dt*speed/Math.max(1,Math.hypot(x,z));
    this.walk=Math.hypot(x,z)>.12;
    this.x+=x*distance;this.z+=z*distance;
    if(this.move==="roll")this.x+=dt*this.roll*6.9;
    this.z=clamp(this.z,this.battle?this.bz+2.48:this.phase==="gate"?-12.5:this.phase==="cache"?-1.85:boxZ[this.round]+1.05,this.battle?-.94:11.7);
    const limit=this.battle?3.6:width(this.z);this.x=clamp(this.x,-limit,limit);
    if(this.battle)this.angle=Math.atan2(this.bx-this.x,this.bz-this.z);
    else if(this.walk)this.angle=Math.atan2(x,z);
    if(this.walk&&this.stepClock<=0){this.stepClock=.295;this.audio.fx("stepstone",.47)}
    if(this.phase==="cache"&&Math.hypot(this.x-this.scrollX,this.z-this.scrollZ)<1.24){
      this.audio.fx("page");this.next("scroll",this.pack.scripture.verse!)
    }
    if(this.phase==="gate"&&this.z<-10.52&&Math.abs(this.x)<2.6)this.enterDoor();
  }
  tick(dt:number){
    if(this.paused)return;
    if(this.freeze>0){this.freeze-=dt;return}
    this.time+=dt;this.age+=dt;this.lock-=dt;this.stepClock-=dt;
    this.shake=Math.max(0,this.shake-dt);this.flash=Math.max(0,this.flash-dt);this.hurt=Math.max(0,this.hurt-dt);
    if(this.delay>0){this.delay-=dt;if(this.delay<=0)this.resolve()}
    if(this.motion>0){
      const before=this.position;
      this.motion=Math.max(0,this.motion-dt);
      if(this.move==="slash"&&before<.41&&this.position>=.41)this.connect();
      if(!this.motion)this.move="none";
    }
    if(this.moving)this.walkTo(dt);
    switch(this.phase){
      case "pull":
        this.z=17-4.52*this.portal**1.6;
        if(this.age>1.54){this.z=11.62;this.flash=.38;this.next("hunt",L.break)}
        break;
      case "hunt":
        if(this.delay<=0&&this.age>(this.round?1.34:1.19)&&this.text!==this.clue.word.es)this.cue(this.clue.word.es);
        break;
      case "arrive":
        this.z-=Math.min(dt*2.21,Math.max(0,this.z+3.82));this.x*=Math.exp(-dt*1.4);this.angle=pi;
        if(this.age>2.65){this.next("fight");this.prepare()}
        break;
      case "fight":{
        this.bx+=clamp(this.x-this.bx,-dt*1.88,dt*1.88);
        const targetZ=this.attack==="tail"||this.attack==="bite"?Math.min(-5.21,this.z-3.34):-8;
        this.bz+=clamp(targetZ-this.bz,-dt*2,dt*2);
        const before=this.beat;this.beat+=dt;
        if(this.attack!=="rest"&&before<this.warn&&this.beat>=this.warn)this.damage();
        if(this.beat>this.duration){if(this.pattern.length)this.telegraph();else this.prepare()}
        break;
      }
      case "wake":
        if(this.age>2.06){this.hp=this.skills.lives;this.x=0;this.z=-3.6;this.bx=0;this.bz=-8;this.blocks=this.skills.shield+1;this.next("arrive");this.flash=.25}
        break;
      case "stagger":
        if(this.age>1.2){this.next("question",L.question);this.lock=.51}
        break;
      case "retry":
        if(this.age>2&&!this.audio.busy){this.next("fight");this.prepare()}
        break;
      case "flee":
        if(this.age>.47&&!this.text)this.cue(L.back,true,L.soon);
        if(this.age>3.13){this.next("gate",L.door);this.angle=pi}
        break;
      case "opening":
        if(this.age>2.7){this.next("win",L.victory);this.audio.fx("win")}
        break;
    }
  }
}
