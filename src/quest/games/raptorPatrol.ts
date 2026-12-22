import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { sprite } from "./squadron";
import { axes } from "./thumbs";
import { valleyRoutes } from "./valleyRoutes";
import { valleyScenery } from "./valleyScenery";
import { wordCards } from "./wordCards";

export const patrolOrders = [
  "Intercept the lifter and carry the traveler through the high ring to the named shelter",
  "Collect and spend Pulso near the nets, then rescue the traveler",
  "Dodge the dive, shoot during recovery and fly the last traveler to safety",
] as const;
export type ValleyLoadout = { shields: number; pulse: number };
type Result = "none" | "shield" | "wrong" | "hurt" | "recapture" | "fall" | "catch" | "ring" | "pulse" | "clear" | "strike";
type Bolt = Pt & { on: boolean; vx: number; vy: number };
type Net = Pt & { on: boolean; delay: number };

const world = 2320;
const sky = "#172140", gold = "#ffe09b", green = "#92ffe2", red = "#ff805f";
const shelterX = [467,1604];
const pitch = [1,-1];
const wrap = (x: number) => ((x % world) + world) % world;
const delta = (to: number, from: number) => wrap(to-from+world/2)-world/2;
const terrain = (x: number) => 807 + 52*Math.cos(x*Math.PI*6/world)-41*Math.cos(x*Math.PI*4/world);
function label(g: G, content: string, x: number, y: number, size: number, color = gold, max = 650) {
  g.fillStyle=color;g.font="800 " + size + "px system-ui";
  g.textAlign="center";g.textBaseline="middle";g.fillText(content,x,y,max);
}

export function raptorPatrol(c: GameCtx) {
  const bank = arenaWords(c), options: Word[] = [], card = wordCards(c);
  const player = {x:1075,y:584}, rider = {...player}, carrier = {...player}, mark = {x:360,y:580};
  const aid = {...player}, exit = {x:2063,y:342};
  const transit = [{x:233,y:408},{x:1932,y:401}];
  const settings = [valleyRoutes[4],valleyRoutes[8],valleyRoutes[9]];
  const scenery = [valleyScenery(5,world),valleyScenery(9,world),valleyScenery(10,world)];
  const ship = typeof document === "undefined" ? undefined : sprite(0);
  const makeBolts=()=>Array.from({length:41},():Bolt=>({x:0,y:0,on:false,vx:0,vy:0}));
  const guns = makeBolts(), rain = makeBolts();
  const snares = Array.from({length:6}, ():Net => ({on:false,x:0,y:0,delay:0}));
  const hullPoints = [3,3,6] as const;
  let carried: ValleyLoadout | undefined;
  let phase=0,time=0,called=0,other=1,order=0,calledAt=0,heardAt=0,wanted=false,heard=false,reading=0;
  let vx=0,vy=0,dx=0,dy=0,fac=1,drag=false,rear=0,freeze=0;
  let life=3,shield=0,inv=0,stage=0,fallen=0,inside=false,won=false,gunAt=0,storm=0,volley=0;
  let jumps=0,jumpAt=0,warpDue=0,jumpDir=0,notes=0;
  let pulse=0,pulseReady=false,pulseAt=0,pulseRang=false,pulsePending=false,pulseRev=0,screenPulse=0,net=false;
  let wraps=0,catches=0,drops=0,clears=0,misses=0,shots=0,hits=0,landings=0,armedBursts=0;
  let grounded=0, recaptures=0;
  let huntAt=0,swoopX=0,swoopY=0,huntFace=1,origin=0;
  const span = () => axes(c).wide;
  const viewX = (x: number) => 360+delta(x,player.x)/span();
  const roomX = (x:number) => 42+wrap(x)*636/world;
  const word=()=>options[called].es;
  const ready=()=>heard && time-heardAt>.5 || time-calledAt>=1.8;
  const side=()=>called%2;
  const distance=(a:Pt,b:Pt)=>Math.hypot(delta(a.x,b.x),a.y-b.y);
  const ringGate=()=>transit[side()];
  const warning=()=>phase===2 && time-huntAt>2.3 && time-huntAt<3.37;
  const diving=()=>phase===2 && time-huntAt>=3.37 && time-huntAt<4.36;
  const exposed=()=>phase<2 || time-huntAt>=4.36;
  const carrierLive=()=>stage===0 && life>0;
  const range=(side:number)=>terrain(shelterX[side])-44;
  function at(p:Pt) { mark.x=viewX(p.x);mark.y=p.y; }
  function request() {
    order++; calledAt=time; heard=false; wanted=true;
    c.setPrompt({say:word(),sub:"Refugio indicado"});
  }
  function reset(chapter:number,index:number,earned:boolean) {
    phase=chapter;
    const n=bank.deal(options,Math.max(0,index-chapter));
    called=chapter%n;other=(called+1)%n;
    time=fallen=gunAt=volley=screenPulse=reading=grounded=0;
    freeze=0;life=hullPoints[phase];stage=0;inside=won=false;
    pulseAt=0;pulseReady=pulsePending=pulseRang=false;
    pulseRev++;
    net=phase===1;storm=3.5;huntAt=0;notes=0;warpDue=0;rear=0;jumpAt=0;
    if (!phase) {
      player.x=1075;player.y=584;fac=1;
      shield=earned?2:Math.min(2,carried?.shields??1);
      pulse=Math.min(1,carried?.pulse??0);
    }
    // The second traveler brings a marked charge. A stored pulse is still usable.
    vx=vy=dx=dy=0;drag=false;inv=2.2;
    origin=wrap(player.x+pitch[phase%2]*(phase===2?495:412));
    carrier.x=origin;carrier.y=phase===2?521:479;
    swoopX=carrier.x;swoopY=carrier.y;huntFace=1;
    aid.x=wrap(player.x-265);aid.y=536;
    for(const p of guns) p.on=false;
    for(const p of rain) p.on=false;
    for(const n of snares) n.on=false;
    request();
  }
  function motion(horizontal:number,vertical:number) {
    dx=clamp(horizontal,-1,1);dy=clamp(vertical,-1,1);
    if(Math.abs(dx)>.16) fac=Math.sign(dx);
  }
  function push(pool:Bolt[], x:number,y:number,horizontal:number,vertical:number) {
    for (const p of pool) if (!p.on) {
      p.on=true;p.x=wrap(x);p.y=y;p.vx=horizontal;p.vy=vertical;
      return;
    }
  }
  function position(p:Pt, velocity:number, dt:number) { p.x=wrap(p.x+velocity*dt); }
  function cancel() {drag=false;rear=0;dx=dy=0;}
  function pulseNow() {
    if(!pulse||won||c.over) return;
    pulse--;armedBursts++;screenPulse=.68;
    const within = Math.abs(delta(carrier.x,player.x))<542;
    for(const p of rain) if(p.on && Math.abs(delta(p.x,player.x))<610) p.on=false;
    for(const n of snares) if(n.on && Math.abs(delta(n.x,player.x))<610) n.on=false;
    if(net&&within) {
      net=false;clears++;
      c.fx.burst(viewX(carrier.x),carrier.y,green,66);
      c.fx.burst(viewX(carrier.x),carrier.y,gold,40);
      c.fx.popup(viewX(carrier.x),carrier.y-49,"NETS CLEARED",green);
    }
    c.sfx("jump");
  }
  function jump() {
    if(warpDue||time<jumpAt||won||c.over) return;
    if(!ready()) return;
    warpDue=time+1.34;jumpDir=0;notes=1;request();
    c.sfx("flip");
  }
  function hit(p:Pt,wrong=false):Result {
    if(!wrong&&inv>0) return "none";
    at(p);inv=1.55;
    if(!wrong&&shield) {shield--;return "shield";}
    if(wrong) {
      misses++;request();
      freeze=.43;
      player.y=range(1-side())-145;
      player.x=wrap(shelterX[1-side()]+(side()?-92:92));
      vy=vx=0;
    } else {
      freeze=.36;
      if(stage===2) {
        stage=1;rider.x=player.x;rider.y=player.y+33;fallen=90;grounded=0;drops++;
      }
    }
    return wrong?"wrong":"hurt";
  }
  function flight(dt:number):Result {
    const pad=axes(c), xInput=pad.x||+c.held("right")-+c.held("left"), yInput=pad.y||+c.held("down")-+c.held("up");
    if(xInput||yInput) motion(xInput,yInput);
    if(rear&&time>rear&&!drag&&!xInput&&!yInput) cancel();
    if(!xInput&&!yInput&&!drag&&rear===0) motion(0,0);
    if(freeze>0) { freeze=Math.max(0,freeze-dt); return "none"; }
    vx+=(dx*(stage===2?566:622)-vx)*Math.min(1,dt*9);
    vy+=(dy*451-vy)*Math.min(1,dt*10);
    const old=player.x,next=wrap(old+vx*dt), ceiling=terrain(next)-39;
    if(player.y>ceiling&&player.y>terrain(old)-61&&Math.abs(vx)>100) {
      vx*=.4;
    } else {
      player.x=next;
      if(Math.abs(old-next)>world/2) wraps++;
    }
    player.y=clamp(player.y+vy*dt,294,terrain(player.x)-31);
    if(warpDue) {
      if(Math.abs(dx)>.28) jumpDir=Math.sign(dx);
      if(time>=warpDue) {
        warpDue=0;jumpAt=time+7;notes=0;jumps++;
        if(jumpDir===(side()?1:-1)) {
          player.x=wrap(shelterX[side()]-jumpDir*94); player.y=409; inv=Math.max(inv,1.45);
          shield=Math.min(2,shield+1);c.sfx("good");
        } else if(jumpDir) return hit(player,true);
      }
    }
    return "none";
  }
  function hunt() {
    if(phase===2) {
      if(time-huntAt>=6.7) {
        huntAt=time;
        origin=wrap(carrier.x);
        swoopX=carrier.x;swoopY=carrier.y;
      }
      const age=time-huntAt;
      if(age<2.3) {
        carrier.x=wrap(origin+142*Math.sin(age*1.4));
        carrier.y=483+49*Math.sin(age*2.4);
        swoopX=carrier.x;swoopY=clamp(player.y,419,697);
        huntFace=delta(player.x,carrier.x)>0?1:-1;
      } else if(age<3.37) {
        carrier.y=clamp(carrier.y+(swoopY-carrier.y)*.11,340,700);
      } else if(age<4.36) {
        carrier.x=wrap(swoopX+huntFace*(age-3.37)*674);
        carrier.y=swoopY;
      } else {
        carrier.x=wrap(swoopX+huntFace*665+54*Math.sin((age-4.36)*2.7));
        carrier.y=clamp(swoopY+54*Math.sin((age-4.36)*2.9),391,696);
      }
    } else {
      carrier.x=wrap(origin+(phase===1?176:142)*Math.sin(time*(phase===1?.74:.94)));
      carrier.y=(phase===1?448:476)+(phase===1?53:79)*Math.sin(time*(phase===1?1.8:1.33));
    }
  }

  function step(dt:number):Result {
    time+=dt;inv-=dt;screenPulse=Math.max(0,screenPulse-dt);
    const movement=flight(dt);
    if(movement!=="none") return movement;
    if(carrierLive()) hunt();
    if(time>=storm) {
      const src=carrierLive()?carrier:player;
      const from=carrierLive()?src.x:wrap(player.x+(volley%2?1:-1)*530);
      const y=carrierLive()?src.y:407+(volley%4)*93;
      const direction=delta(player.x,from)<0?-1:1;
      const spread=phase===1?2:1;
      for(let i=-spread;i<=spread;i++)
        push(rain,from,y,direction*(241+phase*58),i*88+clamp((player.y-y)*.9,-115,115));
      if (phase===1 && net) {
        let count=0;
        for(const snare of snares) if(!snare.on) {
          snare.on=true;snare.x=wrap(from+direction*(155+190*count));snare.y=298;
          snare.delay=1.18+count*.14;
          if(++count===3) break;
        }
      }
      volley++;storm=time+(stage===3?1.28:phase===2?2.29:2.32);
    }
    if(time>=gunAt&&!warpDue) {
      gunAt=time+.155; shots++;
      push(guns,player.x+32*fac,player.y,fac*1030,0);
    }
    if(net&& !pulse && !pulseAt && ready()) {
      pulseAt=time+1.65; pulsePending=true; pulseRang=false;pulseRev++;
      aid.x=wrap(player.x-257);aid.y=clamp(player.y-82,369,590);
    }
    if(net&&pulseAt&&(pulseRang&&time>=pulseAt||time>=pulseAt+2.8)) pulseReady=true;
    if(pulseReady&&distance(player,aid)<62) {
      pulse++;pulseAt=0;pulseReady=false;at(aid);
      return "pulse";
    }
    for(const p of guns) if(p.on) {
      position(p,p.vx,dt);
      if(Math.abs(delta(p.x,player.x))>745) {p.on=false;continue;}
      if(carrierLive()&&Math.abs(delta(p.x,carrier.x))<49&&Math.abs(p.y-carrier.y)<34) {
        p.on=false;
        if(!net&&exposed()&&ready()) {
          hits++;life--;notes=time+.24;at(carrier);
          if(life<=0) {
            rider.x=carrier.x;rider.y=carrier.y+34;fallen=32;grounded=0;stage=1;drops++;
            return "fall";
          }
        }
      }
    }
    if(carrierLive()&&diving()&&distance(player,carrier)<67&&inv<=0) return hit(carrier);
    for(const p of rain) if(p.on) {
      position(p,p.vx,dt);p.y+=p.vy*dt;
      if(p.y>terrain(p.x)||p.y<238||Math.abs(delta(p.x,player.x))>940) {p.on=false;continue;}
      if(distance(player,p)<38&&inv<=0) {p.on=false;return hit(p);}
    }
    for(const n of snares) if(n.on) {
      n.delay-=dt;
      if(n.delay>0) continue;
      n.y+=dt*287;
      if(n.y>terrain(n.x)) {n.on=false;continue;}
      if(inv<=0 && Math.abs(delta(player.x,n.x))<65 && Math.abs(player.y-n.y)<41) {
        n.on=false;return hit(n);
      }
    }
    if(stage===1) {
      const ground = terrain(rider.x)-24;
      fallen+=247*dt;rider.y=Math.min(ground,rider.y+fallen*dt);
      if(rider.y>=ground) grounded+=dt;
      if(grounded>=6.2) {
        stage=0;grounded=0;recaptures++;
        origin=wrap(rider.x+168);carrier.x=origin;carrier.y=480;swoopX=origin;swoopY=480;
        huntAt=time;life=Math.max(2,hullPoints[phase]-1);
        request();
        at(rider);return "recapture";
      }
      if(ready()&&distance(player,rider)<57) {
        stage=2;catches++;shield=Math.min(2,shield+1);inv=Math.max(inv,1.1);at(rider);
        c.setPrompt({say:word(), sub:"Lleva al viajero al refugio"});
        return "catch";
      }
    } else if(stage===2) {
      if(phase===0&&!inside&&distance(player,ringGate())<69) {
        inside=true;at(ringGate());return "ring";
      }
      for(let i=0;i<2;i++) {
        if(Math.abs(delta(player.x,shelterX[i]))>73 || Math.abs(player.y-range(i))>53) continue;
        if(i!==side()) return hit(player,true);
        if(phase===0&&!inside) return "none";
        landings++;at(player);shield=Math.min(2,shield+1);
        if(phase!==2) return "strike";
        stage=3;
        c.setPrompt({say:word(),sub:"Cruza el paso abierto"});
        return "clear";
      }
    } else if(stage===3 && distance(player,exit)<71) {
      won=true;at(exit);return "strike";
    }
    return "none";
  }

  function aim(x:number, y:number) {
    const gap=delta(x,player.x);
    let Y=y;
    for(let i=45;i<Math.min(Math.abs(gap),245);i+=45)
      Y=Math.min(Y,terrain(player.x+Math.sign(gap)*i)-62);
    motion(gap/112,(Y-player.y)/92);rear=time+.27;
  }
  function evade() {
    if (inv > .2) return;
    for(const shot of rain) if(shot.on) {
      const gap=delta(shot.x,player.x), rate=shot.vx-vx;
      const cross=-gap/rate;
      if(cross>.06 && cross<.41 && Math.abs(player.y+dy*330*cross-shot.y-shot.vy*cross)<53) {
        const up=player.y>422&&(player.y>terrain(player.x)-149||shot.vy>=0);
        dy=up?-1:1;
        return;
      }
    }
  }
  function guide() {
    if(stage===3) {aim(exit.x,exit.y);evade();return;}
    if(stage===2) {
      if(!phase&&!inside){const gate=ringGate();aim(gate.x,gate.y);return;}
      aim(shelterX[side()],range(side()));return;
    }
    if(stage===1) {
      aim(rider.x,Math.min(terrain(rider.x)-29,rider.y+fallen*.12));return;
    }
    if(net&&!pulse&&(pulseAt||pulseReady)) { aim(aid.x,aid.y);return; }
    const forward=delta(carrier.x,player.x)>0?1:-1;
    if(net&&pulse&&Math.abs(delta(carrier.x,player.x))<468) pulseNow();
    if(diving()||warning()) {
      aim(wrap(carrier.x-forward*295),clamp(swoopY-139,314,602));
      return;
    }
    const distance=delta(carrier.x,player.x);
    if(Math.abs(distance)>245) aim(wrap(carrier.x-forward*204),carrier.y);
    else if(Math.abs(distance)<100) aim(wrap(carrier.x-forward*174),carrier.y);
    else {
      aim(player.x,carrier.y);
      fac=forward;
    }
  }
  function steer(p:Pt) {
    motion((p.x-360)*span()/143,(p.y-player.y-35)/110);
  }

  function paint(g:G,title:string,intro:boolean,done:boolean,reduced:boolean,dom:boolean) {
    const field=settings[phase], w=span();
    slab(g,0,0,720,1000,field.sky[0],0);
    oval(g,528,497,102,103,field.sky[1]);
    scenery[phase](g,player.x,0);
    for(let i=0;i<73;i++) {
      const s=i*10,Y=terrain(player.x+(s-360)*w);
      slab(g,s,Y,11,1000-Y,field.hills[2],0);
      line(g,s,Y,s+10,terrain(player.x+(s+10-360)*w),field.sky[2],4);
    }
    for(let i=0;i<2;i++) {
      const x=viewX(shelterX[i]), y=range(i);
      const glyph=options[i===side()?called:other];
      glass(g,x-70/w,y-28,140/w,75,"#245e69",12);
      line(g,x-78/w,y-29,x+78/w,y-29,green,7);
      g.save();g.translate(x,y-65);g.scale(1/w,1);
      if(ready()) {
        if(phase) label(g,glyph.es,0,-8,28,green,141);
        else card(g,glyph,"w2p",0,-13,65,reading>time&&i===side()?1:0);
      }
      g.restore();
    }
    if(!phase&&stage===2&&!inside) {
      const gate=ringGate(), x=viewX(gate.x);
      oval(g,x,gate.y,55/w,55,"#41798790");ring(g,x,gate.y,53,green);
      label(g,"HIGH RING",x,gate.y,22,green,134/w);
    }
    if(net&&pulseAt) {
      const x=viewX(aid.x);
      oval(g,x,aid.y,38/w,38,pulseReady?"#56d9bb":"#6967a1");
      ring(g,x,aid.y,44,pulseReady?green:gold);
      label(g,T.valleyPulse,x,aid.y,22,sky,112/w);
    }
    if(stage===3) {
      const x=viewX(exit.x);
      glass(g,x-67/w,exit.y-60,134/w,120,"#376e77",19);
      ring(g,x,exit.y,63,green);
      label(g,"EXIT",x,exit.y,28,green,132/w);
    }
    if(carrierLive()) {
      const x=viewX(carrier.x), y=carrier.y;
      g.save();g.translate(x,y);g.scale(1/w,1);
      const flap=reduced?0:Math.sin(time*14)*24;
      const breadth=phase===2?115:75;
      for(const side of pitch) {
        g.beginPath();g.moveTo(0,-18);
        g.lineTo(side*breadth,-46+flap);
        g.lineTo(side*(breadth-12),25+flap);
        g.lineTo(side*32,28);g.closePath();
        g.fillStyle=phase===2?"#945373":"#6f6a99";g.fill();
        line(g,side*15,-9,side*(breadth-8),-29+flap,gold,7);
        for(let i=1;i<=3;i++) line(g,side*(18+i*15),14,side*(31+i*15),-15+flap,red,4);
      }
      oval(g,0,5,35,28,net?"#6a91b0":"#6c315a");
      oval(g,10*huntFace,-5,13,10,exposed()?gold:red);
      if(time<notes) oval(g,0,0,35,29,"#fff5ccaa");
      g.save();g.translate(0,69);g.scale(.53,.53);runner(g,0,0,0,green);g.restore();
      if(net) ring(g,0,0,71,"#88dbf2");
      for(let n=0;n<life;n++) slab(g,-life*9+n*18,-71,16,7,exposed()?gold:red,2);
      g.restore();
    }
    if(carrierLive()&&warning()) {
      const start=viewX(swoopX), end=start+huntFace*674/w;
      line(g,start,swoopY,end,swoopY,"#fe8d5d95",17);
      for(let i=0;i<6;i++) oval(g,start+(end-start)*i/5,swoopY,6,9,gold);
    }
    for(const n of snares) if(n.on) {
      const x=viewX(n.x);
      if(n.delay>0) line(g,x,293,x,terrain(n.x),"#ff865875",7);
      else {
        line(g,x-55/w,n.y,x+55/w,n.y,red,7);
        for(let i=-2;i<=2;i++)
          line(g,x+i*21/w,n.y-42,x+(i*24+9)/w,n.y,"#ffcf8b",4);
      }
    }
    for(const p of rain) if(p.on)
      line(g,viewX(p.x),p.y,viewX(wrap(p.x-p.vx*.09)),p.y-p.vy*.09,red,13);
    for(const p of guns) if(p.on)
      line(g,viewX(p.x),p.y,viewX(wrap(p.x-p.vx*.045)),p.y,green,7);
    const riderX=stage===1?viewX(rider.x):360;
    const riderY=stage===1?rider.y:player.y+52;
    if(stage===1||stage===2) {
      g.save();g.translate(riderX,riderY);g.scale(1/w,1);
      if(stage===1&&rider.y<terrain(rider.x)-32) {
        oval(g,0,-57,32,16,gold);
        line(g,-26,-52,-7,-25,gold,3);line(g,26,-52,7,-25,gold,3);
      }
      g.scale(.56,.56);runner(g,0,0,0,green);g.restore();
    }
    g.save();g.translate(360,player.y);g.scale(fac/w,1);
    line(g,-19,0,-54-Math.abs(vx)*.045,0,gold,10);
    if(ship) {g.rotate(Math.PI/2);g.drawImage(ship,-49,-48,96,96);g.rotate(-Math.PI/2);}
    if(shield||inv>0) ring(g,0,0,48,green,.75);
    g.restore();
    if(screenPulse) {
      const r=(1-screenPulse/.68)*540+44;
      g.save();g.translate(360,player.y);g.scale(1/w,1);
      ring(g,0,0,r,green,screenPulse/.68);ring(g,0,0,r*.76,"#fff8bb",screenPulse/.68);
      g.restore();
    }
    slab(g,0,170,720,98,sky,0);
    label(g,title,360,186,27);
    slab(g,33,210,654,27,"#2f4465",6);
    for(let n=0;n<12;n++) {
      const x=43+n*57;
      line(g,x,213,x,233,"#6785a45a",2);
    }
    for(const home of shelterX) slab(g,roomX(home)-3,214,6,19,green,2);
    if(carrierLive()) oval(g,roomX(carrier.x),222,7,6,red);
    else if(stage===1) oval(g,roomX(rider.x),222,6,6,gold);
    else if(stage===2&&!phase&&!inside) oval(g,roomX(ringGate().x),222,8,7,gold);
    else if(stage===3) oval(g,roomX(exit.x),222,7,7,green);
    if(net&&pulseAt) oval(g,roomX(aid.x),222,7,6,"#adbeff");
    oval(g,roomX(player.x),222,5,8,"#ffffff");
    const lineText=done?"¡Victoria!":warpDue?"SALTO · Choose the shelter direction"
      :stage===3?"Exit marked on radar":stage===2?(!phase&&!inside?"Fly to the gold ring on radar":"Land at "+word())
      :stage===1?"Catch the traveler":net?pulse?"Use Pulso near the carrier":"Collect the charge on radar"
      :phase===2&&!exposed()?"Watch the dive lane":ready()?"Intercept the carrier · "+word():"Listen for the shelter";
    label(g,lineText,360,252,22,green,670);
    if(!dom && !done) {
      glass(g,12,881,244,97,"#213e61",16);glass(g,459,881,249,97,"#254765",16);
      label(g,"Salto [X]",135,927,26);
      label(g,T.valleyPulse+"  "+pulse,584,927,26,pulse?green:gold);
    } else label(g,T.valleyPulse+"  "+pulse+"    ·    Shield  "+shield,360,932,26);
    if(intro) {
      glass(g,36,442,648,138,"#26335a",18);
      label(g,title,360,486,36);
      label(g,patrolOrders[phase],360,532,22,green,625);
    }
  }

  return {
    reset, step, guide, paint, word, pulseNow, jump, cancel, mark:()=>mark, remember:bank.remember,
    carry:(kit:ValleyLoadout|undefined)=>{carried=kit;},
    version:()=>order,
    takeCall:()=>{const next=wanted;wanted=false;return next;},
    acknowledge:(token:number)=>{if(token===order){heard=true;heardAt=time;}},
    takePulse:()=>{const next=pulsePending;pulsePending=false;return next;},
    pulseVersion:()=>pulseRev,
    pulseWord:()=>T.valleyPulse,
    pulseValid:(token:number)=>token===pulseRev&&net&&pulseAt>0&&!pulseReady,
    pulsePlayed:(token:number)=>{if(token===pulseRev)pulseRang=true;},
    hint:()=>{reading=time+4;request();},
    down:(p:Pt)=>{
      if(p.y>=875 && p.x<228) {jump();return;}
      if(p.y>=875 && p.x>485) {pulseNow();return;}
      drag=true;rear=0;steer(p);
    },
    move:(p:Pt)=>{if(drag&&c.ptr.down)steer(p);},
    up:()=>{if(drag){drag=false;rear=time+.14;}},
    debug:()=>({phase,time,word:word(),ready:ready(),x:player.x,y:player.y,vx,vy,fac,life,shield,stage,inv,
      rider:{...rider},carrier:{...carrier},aid:{...aid},exit:{...exit},ring:{...ringGate()},side:side(),
      shelters:shelterX.map((x,i)=>({x,y:range(i)})),pulse,pulseReady,pulseAt,net,clears,inside,won,
      drops,catches,misses,shots,hits,landings,wraps,warpDue,jumps,armedBursts,grounded,recaptures,
      snares:snares.filter(n=>n.on).map(n=>({...n})),
      exposed:exposed(),diving:diving(),warning:warning(),world,
    }),
  };
}
