import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { dragonArt } from "./dragonArt";
import { canyonScenery } from "./capsuleCanyons";
import { glass, line, oval, ring, slab, type G } from "./field";
import { sprite } from "./squadron";
import { axes } from "./thumbs";
import { wordCards } from "./wordCards";

export const dragonOrders = [
  "Catch the called capsule, equip it and shoot the moving shackles",
  "Run missiles along both walls, then recover the falling shield",
  "Burn the exposed heart, then retreat through two gaps and the arch",
] as const;

export type CapsuleLoadout = { guns: number; escorts: number; shield: boolean };
type Outcome = "none" | "wrong" | "hurt" | "shield" | "cargo" | "break" | "strike";
type Shot = Pt & { on: boolean; dx: number; dy: number; type: number; lane: number };

const rails = [320, 799];
const flightObjectives = ["Rompe los grilletes", "Ataca por las paredes", "Busca el corazón"] as const;
const ice = "#c7fff5", amber = "#ffe2a5", ember = "#ff865f";
const close = (a: Pt, b: Pt, span: number, radius: number) =>
  Math.hypot((a.x - b.x) * span, a.y - b.y) < radius;

function label(g: G, text: string, x: number, y: number, size: number, ink = ice, width = 640) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink;
  g.fillText(text, x, y, width);
}

export function burdenDragon(c: GameCtx) {
  const words = arenaWords(c), options: Word[] = [], cards = wordCards(c);
  const pilot = {x:119,y:570}, destination = {...pilot}, mark = {...pilot};
  const head = {x:596,y:547}, arch = {x:113,y:519}, reward = {x:514,y:542};
  const seams = [{x:348,y:0},{x:225,y:0}];
  const cargo = [{x:345,y:431},{x:345,y:689}];
  const seals = [{x:553,y:428},{x:553,y:667}];
  const scenery = [canyonScenery(4), canyonScenery(8), canyonScenery(10)];
  const art = dragonArt();
  const ship = typeof document === "undefined" ? undefined : sprite(0);
  const pools = () => Array.from({length:44}, (): Shot => ({x:0,y:0,on:false,dx:0,dy:0,type:0,lane:0}));
  const shots = pools(), danger = pools();
  let loadout: CapsuleLoadout | undefined;
  let phase = 0, time = 0, count = 0, called = 0, alternate = 1, serial = 0, lineAt = 0, calledAt = 0, heardAt = 0;
  let announced = false, heard = false, gear = 0, shield = 0, armor = 0, reserves = 0, gun = 2, escorts = 0;
  let shotTime = 0, lastFire = 0, pause = false, shock = 0, nextStorm = 0, volley = 0, miss = 0;
  let hit = 0, openUntil = 0, firstRail = 0, ventMask = 0, escapeAt = -1, slide = 0, drag = false;
  let tether = false, seamPass = 0, previousX = 0, layer = 0;
  let collected = 0, launched = 0, mounts = 0, broken = 0, charges = 0, hintUntil = 0;
  const span = () => axes(c).wide;
  const word = () => options[called].es;
  const ready = () => (heard && time-heardAt>=.55) || time-calledAt >= 1.72;
  const beam = () => escapeAt < 0 && phase === 2 && time < openUntil;
  const shutter = () => (time + (reserves > 4 ? 0 : 1.2)) % 3.15 < 2.0;
  const approach = () => phase === 2 ? 502 : phase === 1 ? 465 : 488;
  function aim(x: number, y: number) {
    const edge = 38 / span();
    destination.x = clamp(x, edge, approach());
    destination.y = clamp(y, 298, 834);
  }
  function where(p: Pt) { mark.x = p.x; mark.y = p.y; }
  function announce() {
    serial++; announced = true; heard = false; calledAt = time;
    c.setPrompt({say:word(), sub:"Recoge la cápsula", emoji:options[called].emoji});
  }
  function reset(stage: number, index: number, earned: boolean) {
    phase = stage;
    count = words.deal(options, index - phase);
    called = phase % count;
    alternate = (called + 1) % count;
    time = hit = gear = shotTime = lastFire = volley = miss = ventMask = hintUntil = 0;
    collected = launched = mounts = broken = charges = 0;
    escapeAt = -1; pause = drag = tether = false; seamPass = slide = layer = 0; shock = 3.0; nextStorm = 3.2; openUntil = 0;
    firstRail = (index + 1) % 2;
    if (!phase) {
      shield = loadout?.shield || earned ? 1 : 0;
      armor = 1;
      gun = Math.max(2, loadout?.guns ?? 2);
      escorts = loadout?.escorts ?? 0;
    }
    reserves = phase === 0 ? 8 : phase === 1 ? 2 : 4;
    lineAt = 280;
    pilot.x = phase === 2 ? 231 : 122; pilot.y = 559;
    aim(pilot.x,pilot.y);
    for (const shot of shots) shot.on = false;
    for (const shot of danger) shot.on = false;
    announce();
  }
  function spawn(pool: Shot[], x: number, y: number, dx: number, dy: number, type = 0, lane = 0) {
    for (const p of pool) if (!p.on) {
      p.on = true; p.x = x; p.y = y; p.dx = dx; p.dy = dy; p.type = type; p.lane = lane;
      return true;
    }
    return false;
  }
  function equip() {
    if (gear !== 1) return;
    gear = 2; mounts++;
    c.setPrompt({say:word(), sub:flightObjectives[phase]});
    if (phase === 0) { gun = Math.min(4,gun+1); escorts = Math.max(1,escorts); }
    c.sfx("good");
    c.fx.burst(pilot.x,pilot.y,ice,52);
    c.fx.burst(pilot.x,pilot.y,amber,36);
    c.fx.popup(pilot.x,pilot.y-59,phase===0 ? "WING ARRAY" : phase===1 ? "WALL CRAWLERS" : "BREACH LASER",amber);
  }
  function hurt(p: Pt, wrong = false): Outcome {
    if (time < shock && !wrong) return "none";
    where(p);
    shock = time + 1.75;
    if (!wrong && shield) { shield--; return "shield"; }
    if (!wrong && armor) { armor--; return "shield"; }
    aim(117,558); pilot.x = destination.x; pilot.y = destination.y;
    if (wrong) {
      miss++;
      gear = 0; lineAt = 330;
      announce();
      for (const shot of shots) shot.on = false;
    }
    return wrong ? "wrong" : "hurt";
  }
  function shellPoints() {
    head.y = phase === 0 ? 553 + Math.sin(time * 1.25) * 119 : 548 + Math.sin(time * 1.65) * 105;
    seals[0].y = phase === 1 ? 356 : head.y - 121;
    seals[1].y = phase === 1 ? 762 : head.y + 121;
    cargo[0].x = lineAt; cargo[1].x = lineAt;
    cargo[0].y = 417 + Math.sin(time * 1.7) * 37;
    cargo[1].y = 694 + Math.cos(time * 1.5) * 33;
    arch.y = 542 + Math.sin(time * 1.85) * 97;
    seams[0].y = 478 + Math.sin(time*1.68)*86;
    seams[1].y = 637 + Math.cos(time*1.9)*93;
  }
  function attacks() {
    if (time < nextStorm) return;
    const horizontal = 233 + phase * 37;
    const burstY = phase === 1 ? rails[volley%2] : head.y;
    if (phase === 0) {
      for (let i = -2; i <= 2; i++) spawn(danger,543,burstY,-horizontal, i * 93,0);
      nextStorm = time + 1.86;
    } else if (phase === 1) {
      for (let i = 0; i < 5; i++)
        spawn(danger,565 + i*38,burstY,-horizontal,(volley%2 ? -1 : 1)*(37+i*27),1);
      nextStorm = time + 1.61;
    } else {
      const dy = clamp((pilot.y-head.y)*2,-301,301);
      for (let i = -1; i <= 1; i++) spawn(danger,565,head.y+i*41,-horizontal,dy+i*133,2);
      nextStorm = time + (escapeAt < 0 ? 1.46 : .69);
    }
    volley++;
  }
  function strike(p: Pt): Outcome {
    where(p);
    broken++;
    hit = time + .32;
    armor = Math.min(1,armor+1);
    return "strike";
  }
  function step(dt: number): Outcome {
    time += dt;
    previousX = pilot.x;
    const { x:ax, y:ay } = axes(c);
    const dx = ax || +c.held("right") - +c.held("left"),
      dy = ay || +c.held("down") - +c.held("up");
    const speed = 551 + (gun-2)*28;
    if (dx || dy) {
      const stride = speed*dt / Math.max(1,Math.hypot(dx,dy));
      aim(pilot.x + dx*stride/Math.sqrt(span()),pilot.y+dy*stride);
    }
    const drift = Math.hypot(destination.x-pilot.x,destination.y-pilot.y);
    if (drift > 0) {
      const move = Math.min(1,speed*dt/drift);
      pilot.x += (destination.x-pilot.x)*move; pilot.y += (destination.y-pilot.y)*move;
    }
    if (gear === 0 && ready()) {
      lineAt -= dt*112;
      if (lineAt < 53) { lineAt = 436; announce(); }
    }
    shellPoints();
    attacks();
    if (gear === 0 && ready()) {
      const correct = cargo[called%2], decoy = cargo[1-called%2];
      if (close(pilot,decoy,span(),52)) return hurt(decoy,true);
      if (close(pilot,correct,span(),52)) {
        gear = 1; collected++; where(correct);
        c.setPrompt({say:word(), sub:"Equipa la cápsula"});
        shield = 1; shock = Math.max(shock,time + 1.35);
        for (const p of danger) p.on = false;
        return "cargo";
      }
    }
    if (!pause && time >= shotTime && escapeAt < 0) {
      lastFire = time; shotTime = time + (phase === 1 ? .63 : .22);
      if (phase === 1 && gear === 2) {
        const lane = pilot.y < 560 ? 0 : 1;
        if (!(ventMask & (1 << lane)) &&
            (lane === firstRail || ventMask) &&
            Math.abs(pilot.y-rails[lane]) < 114 &&
            spawn(shots,pilot.x+22,pilot.y,438,0,1,lane)) launched++;
      } else if (phase !== 1) {
        const laser = phase === 2 && gear === 2 && pilot.x >= 338;
        spawn(shots,pilot.x+24,pilot.y,895,0,laser ? 2 : 0);
        if (phase === 0 && gear === 2)
          for (let i = 0; i < gun-1; i++) spawn(shots,pilot.x+13,pilot.y+25*(i%2 ? -1 : 1),760,(i-1)*49);
      }
    }
    for (const p of shots) if (p.on) {
      p.x += p.dx*dt; p.y += p.dy*dt;
      if (p.x > 723 || p.y < 252 || p.y > 856) { p.on = false; continue; }
      if (gear === 2 && phase === 0) {
        const seal = seals[reserves > 4 ? 0 : 1];
        if (Math.abs(p.x - seal.x) < 33 && Math.abs(p.y-seal.y)<44) {
          p.on = false;
          if (!shutter() || time < hit) continue;
          reserves--; where(seal); hit = time + .31;
          if (!reserves) { escapeAt = time; return strike(seal); }
          if (reserves === 4) return "break";
        }
      } else if (phase === 1 && p.type === 1) {
        const seal = seals[p.lane], rail = rails[p.lane], dest = p.x > 518 ? seal.y : rail;
        p.y += clamp(dest-p.y,-550*dt,550*dt);
        if (p.x >= 534 && Math.abs(p.y-seal.y)<40) {
          p.on = false;
          const flag = 1 << p.lane;
          if (!(ventMask & flag)) {
            ventMask |= flag; reserves--; where(seal); hit = time + .32;
            if (!reserves) {
              tether = true; slide = time;
              reward.x = 536; reward.y = seals[p.lane].y;
            }
            return "break";
          }
        }
      } else if (p.type === 2 && beam() && p.x > head.x-47 && Math.abs(p.y-head.y)<59 && time>=hit) {
        p.on = false; reserves--; where(head); hit=time + .41; charges++;
        if (!reserves) {
          escapeAt = time; nextStorm = time + 1.2;
          c.setPrompt({say:word(), sub:"¡Escapa!"});
          return "break";
        }
        return "break";
      }
    }
    if (phase === 2 && gear === 2 && escapeAt < 0 && time >= openUntil && time % 4.3 > 1.22 && time % 4.3 < 3.8)
      openUntil = time + (3.9 - time % 4.3);
    if (tether) {
      reward.x -= dt*118;
      reward.y += clamp(558+96*Math.sin((time-slide)*1.45)-reward.y,-214*dt,214*dt);
      if (reward.x < 58) { reward.x=511; slide=time; }
      if (close(pilot,reward,span(),55)) {
        tether=false; shield=1;
        return strike(reward);
      }
    }
    if (phase === 2 && escapeAt >= 0) {
      const seam = seams[seamPass];
      if (seam && previousX > seam.x && pilot.x <= seam.x) {
        if (Math.abs(pilot.y-seam.y) < 78) {
          seamPass++;
          where(seam);
          return "break";
        }
        const blocked = hurt(seam);
        pilot.x=seam.x+16;
        aim(pilot.x,pilot.y);
        if (blocked!=="none") return blocked;
      }
      if (seamPass===2 && close(pilot,arch,span(),64)) return strike(arch);
      const collapse = Math.max(155,710-(time-escapeAt)*88);
      if (pilot.x > collapse && time >= shock) {
        layer++;
        return hurt(pilot);
      }
    }
    for (const p of danger) if (p.on) {
      p.x += p.dx*dt; p.y += p.dy*dt;
      if (p.x < -20 || p.y < 251 || p.y > 873) { p.on=false; continue; }
      if (close(pilot,p,span(),33) && time >= shock) {
        p.on=false;
        return hurt(p);
      }
    }
    return "none";
  }
  function guide() {
    if (escapeAt >= 0) {
      const seam = seams[seamPass];
      if (!seam) aim(arch.x,arch.y);
      else if (Math.abs(pilot.y - seam.y) < 40) aim(seam.x-20,seam.y);
      else aim(seam.x+18,seam.y);
      return;
    }
    if (tether) { aim(reward.x,reward.y); return; }
    if (gear === 0) {
      aim(ready() ? cargo[called%2].x - 10 : 134,cargo[called%2].y); return;
    }
    if (gear === 1) equip();
    pause = false;
    if (phase === 0) {
      const lead = .2 + time;
      aim(352,553 + Math.sin(lead*1.25)*119 + (reserves>4 ? -121 : 121));
    } else if (phase === 1) {
      const lane = ventMask ? 1-firstRail : firstRail;
      aim(413,rails[lane]);
    } else {
      aim(442,548 + Math.sin((time+.16)*1.65)*105);
    }
  }
  function paint(g: G, title: string, intro: boolean, done: boolean, reduced: boolean, controls: boolean) {
    scenery[phase](g,reduced?0:time*130);
    const w = span(), glow = time < hit ? "#ffffff" : amber;
    g.save();
    g.beginPath(); g.rect(0,248,720,632); g.clip();
    if (art.wing && escapeAt < 0) {
      g.save(); g.translate(head.x+13/w,head.y-7); g.scale(1/w,1);
      g.rotate(-.22+Math.sin(time*4.4)*.18);
      g.drawImage(art.wing,-113,-236,177,255);
      g.restore();
    }
    for (let i = 0; i < 14; i++) {
      const s = i/13, x = 680 - i*6;
      const y = head.y + 82*Math.sin(i*.49+time*4.6);
      line(g,x+38,y+57,x-38-s*21,y-18,i%2 ? "#733642" : "#4e273c",32-i);
      if (art.scale) {
        const radius=26+i*1.25, rx=radius/w;
        g.drawImage(art.scale,x-rx,y-radius,rx*2,radius*2);
      } else oval(g,x,y,26/w,23+i, i%3===0 ? "#be5a54" : "#753e55");
      if (i%2===0) line(g,x-18/w,y,x-26/w,y-46,glow,6);
    }
    if (escapeAt < 0) {
      if (art.head) {
        g.save(); g.translate(head.x,head.y); g.scale(1/w,1);
        g.rotate(Math.sin(time*3.4)*.09);
        g.drawImage(art.head,-143,-129,263,239);
        g.restore();
      }
      if (time<hit) oval(g,head.x,head.y,49/w,51,"#fff8c66b");
      if (phase===2) {
        ring(g,head.x,head.y,72,beam() ? ice : ember,.58);
        if (beam()) oval(g,head.x,head.y,31/w,32,ice);
        if (gear===2) line(g,338,283,338,844,"#ffe2a566",3);
      }
    } else if (phase === 2) {
      const lineX = Math.max(155,710-(time-escapeAt)*88);
      slab(g,lineX,248,720-lineX,632,"#7f253479",0);
      for(let i=0;i<7;i++)
        line(g,lineX+Math.sin(time*12+i)*17,249+i*94,lineX+43,316+i*94,ember,18);
      for(let i=seamPass;i<2;i++) {
        const p=seams[i];
        line(g,p.x,251,p.x,p.y-81,ember,16);
        line(g,p.x,p.y+81,p.x,866,ember,16);
        line(g,p.x-12,p.y-76,p.x+12,p.y-76,ice,6);
        line(g,p.x-12,p.y+76,p.x+12,p.y+76,ice,6);
      }
      ring(g,arch.x,arch.y,58,seamPass===2 ? ice : "#b9999a");
      slab(g,arch.x-34/w,arch.y-49,68/w,98,"#39caa557",15);
      label(g,"EXIT",arch.x,arch.y,22,ice,83);
    }
    if (phase===1) {
      for (const rail of rails) line(g,0,rail,720,rail,"#f5bf7f55",4);
      if (tether) {
        line(g,reward.x+53/w,reward.y-19,reward.x,reward.y,amber,7);
        oval(g,reward.x,reward.y,32/w,32,"#67fbd5");
        oval(g,reward.x,reward.y,18/w,19,"#efffcb");
      }
    }
    if (phase<2) for (let i=0;i<2;i++) {
      const seal=seals[i], enabled=phase===0 ? (reserves>4 ? i===0 : i===1) : !(ventMask&(1<<i)) && (i===firstRail || ventMask);
      const exposed = enabled && (phase===1 || shutter());
      oval(g,seal.x,seal.y,27/w,44,exposed?"#ff9a74":"#402949");
      line(g,seal.x,seal.y-40,seal.x,seal.y+45,exposed?glow:"#816984",7);
      if (!exposed && enabled) line(g,seal.x-33/w,seal.y-26,seal.x-33/w,seal.y+26,ember,7);
    }
    for (const p of danger) if (p.on) {
      line(g,p.x,p.y,p.x-p.dx*.1,p.y-p.dy*.1,ember,p.type===2?18:12);
      oval(g,p.x,p.y,9/w,13,amber);
    }
    for (const p of shots) if (p.on) {
      line(g,p.x,p.y,p.x-36/w,p.y,p.type===1?amber:ice,p.type===2?24:8);
      if (p.type===1) oval(g,p.x,p.y,15/w,10,amber);
      if (p.type===2) {
        line(g,p.x,p.y,p.x-59/w,p.y,"#5dc2ffc8",37);
        line(g,p.x,p.y,p.x-46/w,p.y,"#faffdb",9);
      }
    }
    if (gear===0 && ready()) for (let i=0;i<2;i++) {
      const p=cargo[i], correct=i===called%2;
      g.save(); g.translate(p.x,p.y); g.scale(1/w,1);
      glass(g,-55,-42,110,84,"#422750",30);
      cards(g,options[correct?called:alternate],"w2p",0,0,62,hintUntil>time && correct?1:0);
      g.restore();
    }
    g.save(); g.translate(pilot.x,pilot.y); g.scale(1/w,1);
    line(g,-18,0,-44-Math.sin(time*52)*12,0,amber,14);
    if (ship) { g.rotate(Math.PI/2); g.drawImage(ship,-49,-51,98,102); g.rotate(-Math.PI/2); }
    if (shield || time<shock) ring(g,0,0,47,ice,.78);
    if (gear===2 && phase===2 && time-lastFire<.08) line(g,16,0,57,0,ice,15);
    for (let i=0;i<escorts;i++) oval(g,-27-i*18,i%2 ? -41 : 38,12,9,amber);
    g.restore(); g.restore();

    slab(g,0,175,720,72,"#201532",0);
    label(g,title,360,195,27,amber);
    label(g,done?"¡Victoria!":escapeAt>=0&&phase===2?"Turn back through the lit gaps":tether?"Catch the falling shield":gear===1?"Equip the capsule":gear===0?(ready()?word():"Listen for the capsule"):dragonOrders[phase],360,224,23);
    if (!done) {
      glass(g,13,258,150/w,58,"#3a2a4a",12);
      label(g,pause?"Ⅱ OFF":"▶ AUTO",13+75/w,287,20,amber,138/w);
      if (!controls) {
        glass(g,462,899,245,86,"#4c304f",15);
        label(g,gear===1?"EQUIP":"Equip [Space]",584,941,27,amber);
      }
      if (!intro && gear>=1) {
        const status = phase===1 ? tether ? "Shield released" : ventMask ? "Second wall" : "First wall"
          : phase===2 ? escapeAt>=0 ? "Escape gates  " + seamPass + " / 2" : "Core plates  " + reserves
            : "Shackle links  " + reserves;
        label(g,status,360,917,26,amber);
      }
    }
    if (intro) {
      glass(g,46,437,628,121,"#251b38",22);
      label(g,title,360,474,37,amber);
      label(g,dragonOrders[phase],360,521,21,ice,592);
    }
  }

  return {
    reset, step, guide, paint, equip, word, mark:()=>mark, remember:words.remember,
    carry:(kit:CapsuleLoadout|undefined)=>{loadout=kit;},
    pendingGear:()=>gear===1 ? phase===0 ? "Wing array" : phase===1 ? "Wall crawlers" : "Breach laser" : "",
    version:()=>serial,
    takeCall:()=>{const next=announced;announced=false;return next;},
    acknowledge:(order:number)=>{if(order===serial) {heard=true;heardAt=time;}},
    hint:()=>{hintUntil=time+4;if(!gear) announce();},
    cancel:()=>{drag=false;aim(pilot.x,pilot.y);},
    down:(p:Pt)=>{
      drag=false;
      if (p.y>=882) { equip(); return; }
      if (p.x<=13+150/span() && p.y>=258 && p.y<=316) { pause=!pause; c.sfx("tick"); return; }
      drag=true;aim(p.x,p.y);
    },
    move:(p:Pt)=>{if(drag && c.ptr.down) aim(p.x,p.y);},
    up:()=>{drag=false;},
    debug:()=>({phase,time,word:word(),ready:ready(),heard,gear,gun,escorts,armor,shield,
      called:called%2, pilot:{...pilot}, seals:seals.map(p=>({...p})), cargo:cargo.map(p=>({...p})),
      arch:{...arch}, head:{...head}, ventMask, firstRail, beam:beam(), reserves, escapeAt, pause,
      tether, reward:{...reward}, seamPass, seams:seams.map(p=>({...p})), layer, shutter:shutter(),
      collected,launched,mounts,broken,charges,miss, shots:shots.filter(p=>p.on).map(p=>({...p})),
    }),
  };
}
