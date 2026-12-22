import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const abyssOrders = [
  "Park at the called vent and cut the three moving segments",
  "Shoot the called fuel, hold Clear and attack the unarmored worm",
  "Break the jaws and steer through the thorn shelves to the named exit",
] as const;

export type WellLoadout = { charges: number; armor: number; spread: boolean };
type Bolt = { live: boolean; lane: number; depth: number; gun: number };
type Result = "none" | "vent" | "fuel" | "pulse" | "flare" | "cut" | "dive" | "shelf" | "strike" | "wrong" | "hurt" | "guard";

const rails = 16, tau = Math.PI * 2;
const hub = 548, ice = "#94fff2", amber = "#ffe5a9", lava = "#ff936f";
const gateRails = [2,10];
const plateDepth = [.83,.56,.29];
const safeOffset = [4,-3,0];
const wrap = (x:number) => ((x % rails) + rails) % rails;
const delta = (x:number,y:number) => wrap(x-y+rails/2)-rails/2;
const lanes = Array.from({length:rails},(_,i)=>i);
const colors = [
  ["#192753","#6976d3","#b3acff","#414780"],
  ["#4d244a","#ce558b","#ffd1d4","#783556"],
  ["#153f4d","#56dbb8","#b6ffde","#2d6867"],
] as const;

function caption(g:G,text:string,x:number,y:number,size:number,ink=ice,width=650) {
  g.font="800 " + size + "px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillStyle=ink;
  g.fillText(text,x,y,width);
}

export function abyssWorm(c:GameCtx) {
  const bank=arenaWords(c),words:Word[]=[], cards=wordCards(c);
  const pool=()=>Array.from({length:48},():Bolt=>({live:false,lane:0,depth:0,gun:0}));
  const rays=pool(), spikes=pool(), mark={x:360,y:545};
  const points=Array.from({length:40},()=>({x:0,y:0}));let cursor=0;
  let phase=0,t=0,lane=0,target=0,port=0,wrongPort=1,name=0,other=1,order=0;
  let call=false,heard=false,calledAt=0,heardAt=0,lit=0,flash=0;
  let shipDepth=1,inv=0,armor=0,held=false,heldFor=0,drag=false,queued=false;
  let helm=-1, lever=-1;
  let added=false,checked=false,armed=false,charge=0,plates=0,energy=0,holdVent=0;
  let fireAt=0,stormAt=0,wave=0,openedAt=0,fuelAt=0,cutAt=0,cutLane=0;
  let shelf=0,diveTime=0,leaving=false,won=false;
  let catches=0,breaks=0,clears=0,misses=0,retries=0,centerHits=0,intercepts=0,pulseFX=0;
  let inherited:WellLoadout|undefined, splash=0;
  const vent=()=>gateRails[port], wrongVent=()=>gateRails[wrongPort];
  const word=()=>words[name].es;
  const ready=()=>heard&&t-heardAt>.48 || t-calledAt>=1.72;
  const weakLane=()=>wrap((phase===0?vent():phase===1?5:7)+cutLane+Math.sin((t-cutAt)*(phase===1?1.65:1.2))*(phase?1.88:1.04));
  const weakDepth=()=>.26+(phase===1?.13:.105)*Math.sin(t*2.04);
  const exposed=()=>armed && plates>0 && (phase===0|| (t-openedAt)%(phase===1?3.48:3.1)<2.05);
  const safeLane=(row:number)=>wrap(vent()+safeOffset[row]);
  const fuelDepth=()=>Math.min(1.18,.27+(t-fuelAt)*.136);
  const blockedLane=(a:number,row:number)=>Math.abs(delta(a,safeLane(row)))>(row===1?1.3:1.55);
  function point(a:number,d:number):Pt {
    const k=a*tau/rails + (phase===2?t*.28:phase===1?.18*Math.sin(t*.58):0) + (1-d)*.19;
    const lip=phase===0?1+.1*Math.cos(k*4):phase===1?1+.15*Math.cos(k*6):1+.11*Math.sin(k*3);
    const r=(38+256*Math.max(0,d)**1.48)*lip;
    const p=points[cursor++%points.length];
    p.x=360+Math.sin(k)*r;
    p.y=hub-Math.cos(k)*r*.77;
    return p;
  }
  function where(a:number,d:number) {const p=point(a,d);mark.x=p.x;mark.y=p.y;}
  function announce() {
    order++;call=true;heard=false;calledAt=t;
    c.setPrompt({say:word(),sub:phase===0?"Busca el conducto":phase===1?"Busca el combustible":"Busca la salida"});
  }
  function reset(stage:number,index:number,bonus:boolean) {
    const count=bank.deal(words,Math.max(0,index-stage));
    phase=stage;name=stage%count;other=(name+1)%count;port=(index+stage)%2;wrongPort=1-port;
    t=wave=fireAt=openedAt=cutAt=cutLane=diveTime=shelf=splash=pulseFX=holdVent=0;
    lane=target=phase===1?14:0;
    stormAt=2.6;fuelAt=1.8;shipDepth=1;inv=2.2;lit=flash=0;
    held=drag=queued=added=checked=leaving=won=false;heldFor=0;
    armed=phase===2;plates=phase===0?3:phase===1?3:2;energy=phase===2?4:3;
    if(!phase) {
      armor=Math.min(2,(inherited?.armor??0)+(bonus?1:0));
      charge=Math.min(1,inherited?.charges??0);
    } else if(phase===1) charge=0;
    for(const m of rays) m.live=false;
    for(const m of spikes) m.live=false;
    announce();
  }
  function choose(a:number) {target=wrap(a);}
  function gun(pool:Bolt[],a:number,d:number,tag=0) {
    for(const m of pool)if(!m.live){m.live=true;m.lane=wrap(a);m.depth=d;m.gun=tag;return;}
  }
  function chargeDown() {if(!held){held=true;heldFor=0;}}
  function chargeUp() {held=false;heldFor=0;}
  function cancel() { helm=lever=-1;drag=false;queued=false;chargeUp();choose(lane); }
  function stepDir(dir:Dir) {
    if(dir==="right"||dir==="left") choose(Math.round(lane)+(dir==="right"?1:-1));
    else if(dir==="down") chargeDown();
  }
  function shootClear():Result {
    if(!charge) return "none";
    charge--;clears++;pulseFX=t+.66;where(lane,shipDepth);
    for(const p of spikes) p.live=false;
    const stripped=phase===1 && added && !armed;
    if(stripped) {
      armed=true;openedAt=t;cutAt=t;cutLane=0;
      c.setPrompt({say:word(),sub:"Dispara a los segmentos"});
    }
    inv=Math.max(inv,.91);
    c.sfx("jump");
    return stripped?"pulse":"flare";
  }
  function retry(wrong:boolean) {
    holdVent=0;
    if(phase===1&&!armed) {
      fuelAt=t+1.65;
      for(const b of rays)b.live=false;
    }
    if(wrong) {misses++;announce();}
  }
  function damage(a:number,d:number,wrong=false):Result {
    if(!wrong&&inv>0)return "none";
    where(a,d);
    inv=1.3;flash=t+.29;
    if(!wrong&&armor){armor--;return "guard";}
    if(wrong) retry(true);
    return wrong?"wrong":"hurt";
  }
  function startDive():Result {
    diveTime=.001;shipDepth=1;shelf=0;
    for(const p of spikes)p.live=false;
    c.setPrompt({say:word(),sub:"Esquiva las espinas"});
    where(lane,1);
    return "dive";
  }
  function descend(dt:number):Result {
    const active=shelf<plateDepth.length;
    const next=active?plateDepth[shelf]:0;
    diveTime+=dt;
    shipDepth=Math.max(.12,1-diveTime*.304);
    if(active&&shipDepth<next) {
      where(lane,next);
      if(blockedLane(lane,shelf)) {
        diveTime=Math.max(.001,diveTime-.182);shipDepth=next+.04;
        return damage(lane,next);
      }
      shelf++;
      if(shelf===3) leaving=true;
      return "shelf";
    }
    if(leaving&&shipDepth<=.12) {
      if(ready()&&Math.abs(delta(lane,wrongVent()))<.7&&t>=splash) {
        splash=t+2.1;
        return damage(lane,shipDepth,true);
      }
      if(ready()&&Math.abs(delta(lane,vent()))<.83) {
        where(lane,shipDepth);won=true;
        return "strike";
      }
    }
    return "none";
  }
  function step(dt:number):Result {
    t+=dt;inv-=dt;
    if(c.held("down")) chargeDown();
    const direction=+c.held("right")-(+c.held("left"));
    if(direction) choose(lane+direction*1.3);
    const speed=diveTime>0?8.6:phase===1?10.3:9.4;
    lane=wrap(lane+clamp(delta(target,lane),-speed*dt,speed*dt));
    if(held) {
      heldFor+=dt;
      if(heldFor>=.85&&!checked) {
        checked=true;
        const use=shootClear();
        if(use!=="none") return use;
      }
    } else checked=false;
    if(diveTime>0) return descend(dt);
    const best=Math.round(lane)%rails;
    if(phase===0&&!armed&&ready()) {
      const onVent=Math.abs(delta(lane,vent()))<.35,onDecoy=Math.abs(delta(lane,wrongVent()))<.35;
      if(Math.abs(delta(target,lane))>.28||!onVent&&!onDecoy)holdVent=0;
      else {
        holdVent+=dt;
        if(holdVent>=.56) {
          holdVent=0;
          if(onDecoy) {
            choose(wrap(wrongVent()+2));
            return damage(lane,1,true);
          }
          armed=true;openedAt=cutAt=t;cutLane=0;armor=Math.min(2,armor+1);
          c.setPrompt({say:word(),sub:"Apunta a los segmentos"});
          where(vent(),.86);
          return "vent";
        }
      }
    }
    if(phase===1&&!added&&fuelDepth()>1.045) {fuelAt=t+1.2; retries++; announce();}
    if(t>=stormAt && (ready()|| t>=2.6)) {
      const anchor=phase===0?wrap(best+3):phase===1?wrap(best+4):wrap(best+2);
      for(let j=0;j<(phase===0?2:3);j++) gun(spikes,anchor+j*2,.07-j*.037);
      stormAt=t+(phase===0?1.96:phase===1?1.69:1.51);wave++;
    }
    if((t>=fireAt||queued) && (ready()||armed)) {
      queued=false;
      fireAt=t+(armed?.12:.16);
      gun(rays,best,1,1);
      if((phase===0&&armed||inherited?.spread)&&armed) {
        gun(rays,best-1,1,2);gun(rays,best+1,1,2);
      }
    }
    for(const p of spikes)if(p.live) {
      p.depth+=dt*(.41+phase*.07);
      if(p.depth>1) {
        p.live=false;
        if(Math.abs(delta(lane,p.lane))<.53)return damage(p.lane,1);
      }
    }
    for(const p of rays)if(p.live) {
      p.depth-=dt*1.9;
      if(p.depth<-.08){p.live=false;continue;}
      if(phase===1&&!added&&ready()&&t>=fuelAt&&Math.abs(p.depth-fuelDepth())<.069&&p.gun===1) {
        const actual=Math.abs(delta(p.lane,vent()))<.43;
        const decoy=Math.abs(delta(p.lane,wrongVent()))<.43;
        if(actual||decoy) {
          p.live=false;
          if(decoy)return damage(p.lane,fuelDepth(),true);
          charge=1;added=true;catches++;armor=Math.min(2,armor+1);
          where(p.lane,fuelDepth());
          c.setPrompt({say:word(),sub:"Mantén pulsado para liberar la carga"});
          return "fuel";
        }
      }
      if(p.gun===2) for(const threat of spikes) {
        if(!threat.live || Math.abs(delta(threat.lane,p.lane))>.45 || Math.abs(threat.depth-p.depth)>.076) continue;
        threat.live=false;p.live=false;intercepts++;
        where(threat.lane,threat.depth);
        c.fx.burst(mark.x,mark.y,amber,21);
        c.sfx("pop");
        break;
      }
      if(p.live&&exposed()&&p.gun===1&&t>=flash&&Math.abs(p.depth-weakDepth())<.071 && Math.abs(delta(p.lane,weakLane()))<.91) {
        p.live=false;energy--;centerHits++;
        flash=t+.21;
        if(!energy) {
          where(weakLane(),weakDepth());plates--;breaks++;cutLane+=phase===2?3:2;cutAt=t+.42;
          energy=phase===2?4:3;
          if(!plates)return phase===2?startDive():"strike";
          return "cut";
        }
      }
    }
    return "none";
  }
  function guide() {
    if(diveTime>0) {choose(shelf<3?safeLane(shelf):vent());return;}
    if(phase===0&&!armed)choose(vent());
    else if(phase===1&&!added) choose(vent());
    else if(phase===1&&!armed) {chargeDown();choose(vent());}
    else {
      chargeUp();
      const lead=(1-weakDepth())/1.9;
      let aim=wrap((phase===0?vent():phase===1?5:7)+cutLane+Math.sin((t+lead-cutAt)*(phase===1?1.65:1.2))*(phase?1.88:1.04));
      if(inv<.15) for(const spike of spikes)if(spike.live&&spike.depth>.88&&Math.abs(delta(lane,spike.lane))<.59) {
        aim=wrap(spike.lane+(delta(aim,spike.lane)<0?-1:1));
        break;
      }
      choose(aim);
    }
  }
  function turn(p:Pt) {
    let dist=Infinity,best=0;
    for(const a of lanes) {
      const q=point(a,shipDepth);
      const v=Math.hypot((p.x-q.x),p.y-q.y);
      if(v<dist) {dist=v;best=a;}
    }
    if(phase===1&&!added&&ready()&&t>=fuelAt) {
      for(const a of gateRails) {
        const q=point(a,fuelDepth());
        if(Math.hypot(p.x-q.x,p.y-q.y)<48) {choose(a);return;}
      }
    }
    choose(best);
  }
  function pointFor(p:Pt) {
    if(p.y>=864) chargeDown();
    else {drag=true;turn(p);}
  }

  function listen(canvas:HTMLCanvasElement|undefined, active:()=>boolean) {
    if (!canvas) return;
    const touch={x:0,y:0};
    function coordinates(event:PointerEvent) {
      const box=canvas!.getBoundingClientRect();
      touch.x=(event.clientX-box.left)*720/box.width;
      touch.y=(event.clientY-box.top)*1000/box.height;
    }
    function down(event:PointerEvent) {
      if(event.pointerType!=="touch"||!active())return;
      coordinates(event);
      if(touch.y>=864&&touch.x>151&&touch.x<569&&lever<0) {
        lever=event.pointerId;
        chargeDown();
      } else if(touch.y<847&&helm<0) {
        helm=event.pointerId;
        turn(touch);
      } else return;
      try {canvas!.setPointerCapture(event.pointerId);} catch {}
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    function move(event:PointerEvent) {
      if(event.pointerId===helm&&active()){
        coordinates(event);
        turn(touch);
        event.stopImmediatePropagation();
      }
    }
    function release(event:PointerEvent) {
      if(event.pointerId===helm) helm=-1;
      else if(event.pointerId===lever) {
        lever=-1;
        chargeUp();
      } else return;
      event.stopImmediatePropagation();
    }
    canvas.addEventListener("pointerdown",down,true);
    canvas.addEventListener("pointermove",move,true);
    canvas.addEventListener("pointerup",release,true);
    canvas.addEventListener("pointercancel",release,true);
    canvas.addEventListener("lostpointercapture",release,true);
    return ()=>{
      cancel();
      canvas.removeEventListener("pointerdown",down,true);
      canvas.removeEventListener("pointermove",move,true);
      canvas.removeEventListener("pointerup",release,true);
      canvas.removeEventListener("pointercancel",release,true);
      canvas.removeEventListener("lostpointercapture",release,true);
    };
  }
  function paint(g:G,title:string,intro:boolean,done:boolean,reduced:boolean) {
    const [bg,wire,accent,shadow]=colors[phase];
    const aspect=Math.max(1,g.canvas.width/(.72*g.canvas.height) || 1);
    const flat=1/aspect;
    g.fillStyle=bg;g.fillRect(0,0,720,1000);
    for(let i=0;i<46;i++) {
      const x=(i*163)%728, y=254+(i*127)%589;
      oval(g,x,y,1.8*flat,1.5,"#fff3d88c");
    }
    for(let row=8;row>=0;row--) {
      const d=.12+row*.109;
      g.beginPath();
      for(const a of lanes) {
        const p=point(a,d);
        if(!a)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
      }
      g.closePath();
      g.fillStyle=row%2===0?bg:shadow;
      if(row<3) g.fill();
      g.strokeStyle=row===8?accent:wire;
      g.lineWidth=row===8?6:3;g.stroke();
    }
    for(const a of lanes) {
      const base=point(a,.13),tip=point(a,1);
      line(g,base.x,base.y,tip.x,tip.y,wire,a%4===0?4:2);
    }

    if(plates>0) {
      const lead=weakLane(), d=weakDepth();
      for(let i=plates*3+3;i>=0;i--) {
        const a=wrap(lead-i*.62), depth=Math.max(.085,d+i*.048);
        const p=point(a,depth), offset=point(a-.37,depth);
        const size=i===0?45:29+depth*20;
        const eye=i===0;
        g.save();g.translate(p.x,p.y);g.scale(flat,1);
        const twist=Math.atan2(p.y-offset.y,(p.x-offset.x)*aspect);
        g.rotate(twist);
        oval(g,0,11,size+8,size*.68,"#11152b");
        g.beginPath();g.moveTo(size+4,0);g.lineTo(size*.47,-size*.63);g.lineTo(-size*.51,-size*.55);
        g.lineTo(-size,0);g.lineTo(-size*.43,size*.59);g.lineTo(size*.55,size*.53);g.closePath();
        g.fillStyle=eye&&exposed()?accent:shadow;g.fill();
        g.strokeStyle=eye?amber:wire;g.lineWidth=3;g.stroke();
        line(g,-size*.53,2,-size*.19,-size*.44,"#ffffff72",5);
        line(g,-size*.19,-size*.44,size*.39,-size*.45,wire,7);
        if(eye){
          oval(g,12,1,19,12,exposed()?lava:"#291c45");
          oval(g,14,1,7,8,exposed()?amber:"#947b9a");
        }
        g.restore();
      }
    }
    if(phase===0&&!armed&&ready() || phase===1&&!added&&ready()&&t>=fuelAt || leaving) {
      const depth=phase===0?.85:phase===1?fuelDepth():.13;
      for(const a of gateRails) {
        const p=point(a,depth), tag=words[a===vent()?name:other];
        g.save();g.translate(p.x,p.y);g.scale(flat,1);
        glass(g,-67,-44,134,87,a===vent()&&t<lit?"#356e6b":shadow,17);
        if(leaving) caption(g,tag.es,0,0,22,ice,123);
        else cards(g,tag,"w2p",0,0,62,a===vent()&&t<lit?1:0);
        g.restore();
      }
    }
    if(diveTime>0&&shelf<3) {
      for(let row=shelf;row<3;row++) {
        const d=plateDepth[row];
        for(const a of lanes) {
          const p=point(a,d),b=point(a+1,d);
          if(blockedLane(a,row)) {
            const thorn=point(a+.5,d+.096);
            g.beginPath();g.moveTo(p.x,p.y);g.lineTo(thorn.x,thorn.y);g.lineTo(b.x,b.y);g.closePath();
            g.fillStyle=row===shelf?"#ff8867b8":"#ff825955";g.fill();
            line(g,p.x,p.y,b.x,b.y,lava,3);
          } else line(g,p.x,p.y,b.x,b.y,ice,row===shelf?10:5);
        }
      }
    }
    for(const p of spikes)if(p.live) {
      const head=point(p.lane,p.depth),tail=point(p.lane,p.depth-.19);
      line(g,head.x,head.y,tail.x,tail.y,lava,12);
      oval(g,head.x,head.y,9*flat,9,amber);
    }
    for(const p of rays)if(p.live) {
      const head=point(p.lane,p.depth),tail=point(p.lane,p.depth+.13);
      line(g,head.x,head.y,tail.x,tail.y,p.gun===1?ice:accent,p.gun===1?7:4);
    }
    if(pulseFX>t) {
      const d=clamp((pulseFX-t)/.66,.09,1);
      for(const a of lanes) {
        const x=point(a,d),y=point(a+1,d);
        line(g,x.x,x.y,y.x,y.y,ice,18*d);
        line(g,x.x,x.y,y.x,y.y,"#ffffff",5);
      }
    }
    const p=point(lane,shipDepth), ahead=point(lane,Math.max(0,shipDepth-.14));
    g.save();g.translate(p.x,p.y);g.scale(flat,1);
    g.rotate(Math.atan2(ahead.y-p.y,(ahead.x-p.x)*aspect)+Math.PI/2);
    line(g,-18,7,-28,32,amber,10);line(g,18,7,28,32,amber,10);
    g.beginPath();g.moveTo(0,-39);g.lineTo(37,13);g.lineTo(14,6);g.lineTo(0,19);g.lineTo(-14,6);g.lineTo(-37,13);g.closePath();
    g.fillStyle=ice;g.fill();g.lineWidth=4;g.strokeStyle="#357ccc";g.stroke();
    oval(g,0,-15,8,12,"#4264ba");
    if(inv>0||armor>0)ring(g,0,0,47,amber,.62);
    g.restore();

    slab(g,0,173,720,71,bg,0);
    caption(g,title,360,193,26,accent);
    const cue=done?"¡Victoria!":diveTime>0?(leaving?"Exit · "+word():"Thorn shelf "+(shelf+1)+" · Follow the mint gap")
      :!ready()?"Listen for the order":phase===0&&!armed?"Vent · "+word():phase===1&&!added?"Fuel · "+word()
      :phase===1&&!armed?"Hold Clear to strip the armor":exposed()?"Aim at the exposed eye":"Rotate clear of the next wave";
    caption(g,cue,360,222,23);
    glass(g,158,862,404,115,held?"#625071":shadow,24);
    caption(g,charge?"Hold Clear · "+charge:"Clear spent",360,921,31,charge?amber:ice);
    if(heldFor>0&&charge)slab(g,186,951,348*clamp(heldFor/.85,0,1),9,ice,4);
    caption(g,"◆ "+armor,655,926,25,amber);
    if(intro) {
      glass(g,45,421,630,126,bg,22);
      caption(g,title,360,468,36,accent);
      caption(g,abyssOrders[phase],360,514,21,ice,598);
    }
    if(!reduced&&t<flash) {
      g.globalAlpha=(flash-t)*.64;slab(g,0,173,720,675,accent,0);g.globalAlpha=1;
    }
  }

  return {
    reset, step, guide, paint, cancel, listen, dir:stepDir, chargeDown, chargeUp, word,
    remember:bank.remember,mark:()=>mark,carry:(kit:WellLoadout|undefined)=>{inherited=kit;},
    version:()=>order,
    takeCall:()=>{const waiting=call;call=false;return waiting;},
    acknowledge:(token:number)=>{if(token===order){heard=true;heardAt=t;}},
    hint:()=>{lit=t+4;announce();},
    down:pointFor,move:(p:Pt)=>{if(drag&&c.ptr.down)turn(p);},
    up:()=>{drag=false;chargeUp();},
    act:()=>{queued=true;},
    debug:()=>({phase,t,word:word(),ready:ready(),heard,lane,target,shipDepth,charge,armed,added,clears,armor,
      plates,energy,weak:{a:weakLane(),d:weakDepth()},exposed:exposed(),fuelDepth:fuelDepth(),catches,breaks,misses,
      retries,centerHits,intercepts,holdVent,shelf,diveTime,leaving,won,held,heldFor,port:vent(),decoy:wrongVent(),
      gap:shelf<3?safeLane(shelf):vent(),inv,points:lanes.map(a=>({...point(a,shipDepth)})),
      fuel:gateRails.map(a=>({...point(a,fuelDepth())})),bolts:rays.filter(b=>b.live).map(b=>({...b})),
    }),
  };
}
