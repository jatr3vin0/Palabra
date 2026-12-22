import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { clamp } from "../draw";
import { pictogramReady } from "../pictos";
import { T } from "../spoken";
import { arenaWords } from "./arenaWords";
import { axes } from "./thumbs";
import { yardBackdrop } from "./relayYards";
import { glass, line, oval, ring, slab, type G } from "./field";

export const ironOrders = [
  "Launch the front module into the named shutter and fly through",
  "Catch Guiado for the high relay and Terrestre for the floor vent",
  "Launch from the rear, charge to Tres and fly into the open dock",
] as const;

const left = 37, rear = 843, ceiling = 265, wall = 507, heartX = 593;
const ice = "#a8fff6", gold = "#ffe28f", red = "#ff8b80";
const lanes = [-1, 1] as const;
const counts = [T.chargeOne, T.chargeTwo, T.chargeThree];
const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
type Result = "none" | "wrong" | "hurt" | "block" | "lock" | "rack" | "vent" | "open" | "impact" | "strike";
type Bolt = Pt & { live: boolean; vx: number; vy: number; type: number };

function label(g: G, text: string, x: number, y: number, size = 26, color = ice, maxWidth = 660) {
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "800 " + size + "px system-ui"; g.fillStyle = color;
  g.fillText(text, x, y, maxWidth);
}

export function ironSiege(c: GameCtx) {
  const words = arenaWords(c), options: Word[] = [], tiles = new Map<string, HTMLCanvasElement>();
  const pilot = { x: 136, y: 527 }, target = { ...pilot }, pod = { x: 197, y: 527 }, mark = { ...pilot };
  const nodes = [{ x: wall, y: 391 }, { x: wall, y: 661 }];
  const crates = [{ x: 298, y: 420 }, { x: 298, y: 690 }];
  const relay = { x: 591, y: 363 }, duct = { x: 616, y: 707 }, core = { x: heartX, y: 543 };
  const out = { x: 646, y: 530 };
  const fields = [yardBackdrop(3), yardBackdrop(7), yardBackdrop(10)];
  const fire = Array.from({ length: 27 }, (): Bolt => ({ x: 0, y: 0, live: false, vx: 0, vy: 0, type: 0 }));
  const hazards = Array.from({ length: 33 }, (): Bolt => ({ x: 0, y: 0, live: false, vx: 0, vy: 0, type: 0 }));
  let phase = 0, time = 0, sequence = 0, named = 0, other = 1, side = 1, launchedSide = 1, podMode = 0;
  let pendingCall = false, heard = false, shown = false, calledAt = 0, hintFor = 0;
  let launchCount = 0, blocks = 0, shots = 0, badSide = 0, guided = 0, floor = 0, recovered = 0;
  let open = 0, armor = 0, shell = 0, kit = -1, orderKit = 0, rack = false, recovery = 0, reserved = 0;
  let vent = false, exit = false, charge = 0, count = 0, countCue = 0, holding = false, hasDrag = false;
  let chargeRun = 0, lastRelease = -10;
  let recoil = 0, wave = 0, next = 0, invulnerable = 0, gapY = 510, gapWidth = 89, inner = false;
  const word = () => phase === 1 ? orderKit ? T.earthPod : T.guidedPod : options[named].es;
  const ready = () => heard || time - calledAt >= 1.43;
  const cycle = () => time % 3.7;
  const lit = () => cycle() > .68 && cycle() < 2.95;

  function card(w: Word) {
    const existing = tiles.get(w.id);
    if (existing || typeof document === "undefined" || !pictogramReady(w.emoji)) return existing;
    const tile = document.createElement("canvas");
    tile.width = 150; tile.height = 104;
    const g = tile.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 74, 51, 60);
    tiles.set(w.id, tile);
    return tile;
  }
  function where(p: Pt) { mark.x = p.x; mark.y = p.y; }
  function announce() {
    sequence++;
    pendingCall = true; heard = shown = false;
    calledAt = time;
    c.setPrompt({ say: word(), en: phase === 1 ? "Equip the called kit" : "Line up the module" });
  }
  function dock() {
    pod.x = pilot.x + 58 * side; pod.y = pilot.y; podMode = 0;
  }
  function aim(p: Pt) {
    target.x = clamp(p.x, left, 691);
    target.y = clamp(p.y, ceiling, rear);
  }
  function cancel() {
    holding = hasDrag = false; charge = count = countCue = 0;
    chargeRun++;
    aim(pilot);
  }
  function reset(stage: number, ordinal: number, bonus: boolean) {
    phase = stage;
    const offset = ordinal - stage, n = words.deal(options, offset);
    named = (ordinal + stage) % n; other = (named + 1) % n;
    time = recoil = wave = blocks = launchCount = shots = badSide = guided = floor = recovery = recovered = 0;
    open = orderKit = reserved = 0;
    next = 3.15; invulnerable = 2.25;
    pilot.x = 139; pilot.y = 523;
    cancel();
    armor = phase === 0 ? bonus ? 2 : 1 : Math.max(1, armor);
    shell = phase === 2 ? 3 : 0;
    kit = -1; rack = phase === 1; vent = exit = inner = false;
    side = 1; dock();
    for (const bolt of fire) bolt.live = false;
    for (const bolt of hazards) bolt.live = false;
    card(options[named]); card(options[other]);
    announce();
  }
  function swap() {
    side *= -1;
    if (podMode) podMode = 2;
    else dock();
    c.sfx("tick");
  }
  function launch() {
    if (podMode === 1) { podMode = 2; return; }
    if (podMode || !ready()) return;
    podMode = 1; launchedSide = side; launchCount++;
    c.sfx("flip");
  }
  function spawn(pool: Bolt[], x: number,y: number, vx: number,vy: number,type: number) {
    for (const a of pool) if (!a.live) {
      a.live = true; a.x = x; a.y = y; a.vx = vx; a.vy = vy; a.type = type; return;
    }
  }
  function startCharge() {
    if (!holding) { holding = true; charge = 0; count = 0; chargeRun++; }
  }
  function release() {
    if (!holding) return;
    lastRelease = count === 3 ? time : -10;
    spawn(fire, pilot.x + 32, pilot.y, 875, 0, count === 3 ? 3 : 0);
    shots++; holding = false; charge = count = countCue = 0; recoil = .28;
    c.sfx("jump");
  }
  function hurt(whereAt: Pt, close = false): Result {
    where(whereAt);
    invulnerable = 1.85;
    if (!close && armor) { armor--; return "block"; }
    if (kit >= 0 && phase === 1 && !vent) {
      recovery = .95; kit = -1; reserved = 0;
      for (const shot of fire) if (shot.type === 1 || shot.type === 2) shot.live = false;
    }
    pilot.x = 119; pilot.y = clamp(gapY, 390, 651); cancel(); dock();
    return "hurt";
  }
  function wrong(p: Pt): Result {
    where(p);
    invulnerable = 2.1;
    announce();
    for (let i = -1; i <= 1; i++) spawn(hazards,p.x,p.y + i * 35,-169,34*i,0);
    return "wrong";
  }
  function positions(dt: number) {
    nodes[0].y = 393 + Math.sin(time * 1.17) * 49;
    nodes[1].y = 654 + Math.cos(time * 1.31) * 44;
    gapY = phase === 0 ? nodes[named % 2].y : 516 + 94 * Math.sin(time * 1.48);
    gapWidth = phase === 0 ? 90 : 97 - (lit() ? 10 : 29);
    crates[0].x = crates[1].x = 304 + 29 * Math.sin(time * 1.43);
    relay.y = 354 + 51 * Math.sin(time * 1.2);
    core.y = 522 + 126 * Math.sin(time * 1.48);
    if (phase === 2) {
      for (let i = 0; i < 2; i++) {
        nodes[i].x = heartX;
        nodes[i].y = core.y + lanes[i] * 94;
      }
    } else nodes[0].x = nodes[1].x = wall;
    out.y = phase === 2 ? 525 + 80 * Math.sin(time * 1.02) : gapY;
    if (time > next && !(phase === 2 && exit)) {
      next += phase === 2 ? 1.34 : phase === 1 ? 1.85 : 2.1;
      const dir = wave++ % 3 === 1 ? 1 : -1, x = dir > 0 ? -12 : 697;
      for (let i = -1; i <= 1; i++) spawn(hazards,x,pilot.y + 84*i,dir*(169 + 15*phase),27*i,0);
    }
    if (recovery > 0) {
      recovery = Math.max(0, recovery - dt);
      if (!recovery) { rack = true; recovered++; }
    }
  }
  function podStep(dt: number): Result {
    if (!podMode) { dock(); return "none"; }
    if (podMode === 2) {
      const x = pilot.x + side*58 - pod.x, y = pilot.y - pod.y, d = Math.hypot(x,y);
      if (d <= 855*dt) dock();
      else { pod.x += x/d*855*dt; pod.y += y/d*855*dt; }
      return "none";
    }
    pod.x += dt * 635;
    if (phase === 0 && !inner) {
      for (let i = 0; i < 2; i++) if (distance(pod, nodes[i]) < 42) {
        podMode = 2;
        if (i !== named % 2) return wrong(nodes[i]);
        inner = true; armor = Math.min(3,armor+1); where(nodes[i]); return "lock";
      }
      if (pod.x > wall + 41) podMode = 2;
    }
    if (phase === 2 && !exit && open <= 0) {
      for (let i = 0; i < 2; i++) {
        if (distance(pod,nodes[i]) >= 51) continue;
        podMode = 2;
        if (launchedSide !== -1 || !lit()) { badSide++; where(nodes[i]); return "block"; }
        if (i !== named % 2) return wrong(nodes[i]);
        open = 3.42; invulnerable = Math.max(invulnerable,1.1); where(core);
        return "open";
      }
    }
    if (pod.x > 743) podMode = 2;
    return "none";
  }
  function missile(p: Bolt, dt: number): Result {
    const guidedShot = p.type === 1, dest = guidedShot ? relay : duct;
    if (guidedShot) p.y += clamp(dest.y - p.y, -455*dt, 455*dt);
    else {
      p.y += clamp((p.x < duct.x - 36 ? 809 : duct.y) - p.y, -665*dt, 665*dt);
      if (p.x >= duct.x - 28) p.vx = 0;
    }
    if (distance(p,dest) > (guidedShot ? 40 : 49)) return "none";
    p.live = false; where(dest);
    if (guidedShot) {
      guided++; orderKit = 1; kit = -1; rack = true; announce();
    } else { floor++; vent = true; }
    armor = Math.min(3, armor+1);
    return "vent";
  }
  function step(dt: number): Result {
    time += dt; recoil -= dt; open -= dt; invulnerable -= dt; hintFor -= dt;
    if (!heard && !shown && ready()) {
      shown = true;
      c.setPrompt({ say: word(), es: word(), en: phase === 1 ? "Fly into the called rack" : "Line up the module" });
    }
    if (phase !== 1) { card(options[named]); card(options[other]); }
    const u = axes(c).x || +c.held("right") - +c.held("left"), v = axes(c).y || +c.held("down") - +c.held("up");
    if (u || v) { target.x = clamp(pilot.x + u*559*dt,left,691); target.y = clamp(pilot.y+v*559*dt,ceiling,rear); }
    const d = Math.max(1,distance(pilot,target)), step = Math.min(1,746*dt/d);
    const previous = pilot.x;
    pilot.x += (target.x - pilot.x)*step; pilot.y += (target.y - pilot.y)*step;
    positions(dt);
    if (phase === 0 && !inner && pilot.x > wall-31) pilot.x = wall-31;
    if ((phase === 0 && inner || phase === 1) && Math.abs(pilot.x-wall)<22 &&
      Math.abs(pilot.y-gapY) > gapWidth-17) {
      if (invulnerable <= 0) return hurt(pilot,true);
      pilot.x = wall + (previous < wall ? -22 : 22);
    }
    if (phase === 1 && rack && ready()) for (let i = 0; i < 2; i++) if (distance(pilot,crates[i]) < 41) {
      if (i !== orderKit) { target.x = 161; pilot.x = 161; return wrong(crates[i]); }
      rack = false; kit = i; reserved = 1; armor = Math.min(3,armor+1); where(crates[i]);
      return "rack";
    }
    let outEvent = podStep(dt);
    if (outEvent === "wrong") return outEvent;
    if (holding) {
      charge = Math.min(1.38,charge+dt);
      const tier = charge >= 1.02 ? 3 : charge >= .63 ? 2 : charge >= .27 ? 1 : 0;
      if (tier > count) {
        count = tier;
        if (phase === 2) countCue = tier;
      }
    } else if (recoil <= 0) {
      recoil = .25;
      spawn(fire,pilot.x+28,pilot.y,904,0,kit >= 0 && reserved ? kit+1 : 0);
      if (kit >= 0 && reserved) reserved--;
    }
    for (const p of hazards) if (p.live) {
      p.x += dt*p.vx; p.y += dt*p.vy;
      if (p.x < -30 || p.x > 750 || p.y < ceiling-25 || p.y > rear+20) p.live = false;
      else if (distance(p,pod) < 29) {
        p.live = false; blocks++;
        if (blocks % 3 === 0 && outEvent === "none") { where(pod); outEvent = "block"; }
      } else if (distance(p,pilot) < 27 && invulnerable <= 0) {
        p.live = false; return hurt(pilot);
      }
    }
    for (const p of fire) if (p.live) {
      p.x += dt*p.vx;
      if (phase === 1 && (p.type === 1 || p.type === 2)) {
        const result = missile(p,dt);
        if (result !== "none") outEvent = result;
      }
      if (p.x > 734) {
        p.live = false;
        if (phase === 1 && !vent && (p.type === 1 || p.type === 2) && kit === p.type - 1) {
          kit = -1;
          rack = true;
          announce();
        }
        continue;
      }
      if (p.type === 3) for (const a of hazards) if (a.live && distance(p,a)<29) { a.live=false; blocks++; }
      if (phase === 2 && p.type === 3 && shell && open > 0 && distance(p,core) < 64) {
        p.live = false; shell--; where(core); outEvent = "impact";
        if (!shell) { exit = true; armor = 3; invulnerable = 3.8; }
      }
    }
    if ((phase === 0 && inner || phase === 1 && vent || phase === 2 && exit) && distance(pilot,out) < 53) {
      where(out); return "strike";
    }
    return outEvent;
  }

  function guide() {
    if (!ready()) return;
    if (phase === 0) {
      if (inner) { aim(out); return; }
      const port=nodes[named % 2], lead=(wall-pilot.x)/704;
      const y = named % 2 ? 654+Math.cos((time+lead)*1.31)*44 : 393+Math.sin((time+lead)*1.17)*49;
      aim({x:254,y});
      if (side < 0) swap();
      if (!podMode && Math.abs(pilot.y-y)<23 && Math.abs(pilot.x-254)<38 && Math.abs(port.y-y)<84) launch();
    } else if (phase === 1) {
      if (vent) aim(out);
      else if (rack) aim(crates[orderKit]);
      else aim({x:241,y:gapY+104});
    } else {
      if (exit) { aim(out); return; }
      const lead = open>0 ? .27 : (heartX-pilot.x+58)/665 + .02;
      const y = 522 + 126*Math.sin((time+lead)*1.48) + (open>0 ? 0 : lanes[named%2]*94);
      aim({x:330,y});
      if (side > 0) swap();
      if (!podMode && open<=0 && lit() && Math.abs(pilot.y-y)<37) launch();
      if (open>0 && count===3 && Math.abs(pilot.y-y)<38) release();
      else startCharge();
    }
  }

  function down(p: Pt) {
    hasDrag = p.y < 878;
    if (hasDrag) aim(p);
    else if (p.x < 240) launch();
    else if (p.x < 480) swap();
    else startCharge();
  }
  function move(p: Pt) { if (hasDrag && c.ptr.down) aim(p); }
  function up(p?: Pt) {
    const endedDrag = hasDrag;
    hasDrag = false;
    if (!p || !endedDrag || p.y >= 878) release();
  }
  function dir(d: Dir) {
    aim({x:pilot.x+(d==="left"?-58:d==="right"?58:0),y:pilot.y+(d==="up"?-57:d==="down"?57:0)});
  }

  function paint(g: G, name: string, intro: boolean, done: boolean, reduced: boolean, domControls: boolean) {
    fields[phase](g,reduced ? 0 : time);
    g.save();
    g.beginPath(); g.rect(0,242,720,621); g.clip();
    for (let i=0;i<9;i++) {
      const x=22+i*86,y=274+Math.sin(i*2.1)*24;
      line(g,x,y,x-18,842,"#65aac22d",8);
      line(g,x-12,834,x+61,830,"#8dcbe846",6);
    }
    if (phase < 2) {
      const width=phase===0&&!inner?0:gapWidth;
      slab(g,wall-26,240,52,Math.max(0,gapY-width-240),"#465076",4);
      slab(g,wall-26,gapY+width,52,866-gapY-width,"#58466f",4);
      line(g,wall-24,gapY-width,wall+24,gapY-width,gold,8);
      line(g,wall-24,gapY+width,wall+24,gapY+width,ice,8);
    }
    if (phase===0&&!inner || phase===2&&!exit&&open<=0) for (let i=0;i<2;i++) {
      const p=nodes[i],word=options[i===named%2?named:other],tile=tiles.get(word.id);
      oval(g,p.x,p.y,42,41,i===0?"#3c8a93":"#94638d");
      ring(g,p.x,p.y,43,hintFor>0&&i===named%2?gold:ice);
      if (tile) g.drawImage(tile,p.x-64,p.y-42,128,84);
      else label(g,word.en,p.x,p.y,19,ice,86);
    }
    if (phase===1) {
      line(g,3,809,duct.x,809,"#ffae552e",11);
      line(g,duct.x,809,duct.x,duct.y,gold,6);
      ring(g,duct.x,duct.y,39,floor?ice:gold);
      ring(g,relay.x,relay.y,43,guided?ice:gold);
      if (rack) for (let i=0;i<2;i++) {
        const p=crates[i];
        slab(g,p.x-60,p.y-31,120,62,i?"#744b45":"#25627a",15);
        label(g,i?T.earthPod:T.guidedPod,p.x,p.y,22,i?gold:ice,112);
      }
    }
    if (phase===2) {
      const cy=core.y;
      for (const i of lanes) {
        slab(g,core.x-75,cy+i*76-32,150,64,"#4f426d",21);
        line(g,core.x-60,cy+i*67,core.x+62,cy+i*81,lit()?gold:"#9c8ed6",10);
      }
      oval(g,core.x,cy,61,56,open>0?"#d87255":"#514870");
      oval(g,core.x-4,cy,40,34,open>0?"#ffe39b":"#161e3a");
      ring(g,core.x,cy,60,open>0?gold:lit()?ice:"#a995cc");
      for(let i=0;i<shell;i++) oval(g,core.x-20+i*18,cy+17,5,7,open>0?"#fff4bc":red);
    }
    if (phase===0&&inner||phase===1&&vent||phase===2&&exit) {
      ring(g,out.x,out.y,63,ice); oval(g,out.x,out.y,48,47,"#81ffda3a");
      label(g,"Exit",out.x,out.y,23,ice,98);
    }
    for (const p of hazards) if (p.live) line(g,p.x,p.y,p.x-p.vx*.09,p.y-p.vy*.09,red,11);
    for (const p of fire) if (p.live) {
      line(g,p.x,p.y,p.x-30,p.y,p.type===2?gold:ice,p.type===3?22:8);
      if(p.type===3) oval(g,p.x,p.y,18,15,gold);
    }
    if (!podMode) line(g,pilot.x,pilot.y,pod.x,pod.y,"#a2fcdfad",7);
    oval(g,pod.x,pod.y,25,22,"#5cfbe0"); oval(g,pod.x,pod.y,13,13,"#314973");
    ring(g,pod.x,pod.y,30,podMode?gold:ice);
    g.save(); g.translate(pilot.x,pilot.y);
    const m=g.getTransform(); g.scale(Math.min(1,Math.abs(m.d/m.a)),1);
    line(g,-18,0,-43-Math.sin(time*39)*10,0,gold,11);
    g.beginPath(); g.moveTo(-31,-21); g.lineTo(12,-18); g.lineTo(49,0); g.lineTo(12,19);
    g.lineTo(-31,19); g.lineTo(-18,1); g.closePath();
    g.fillStyle="#cdecf0"; g.fill(); g.strokeStyle="#71d5ff"; g.lineWidth=4; g.stroke();
    oval(g,13,0,14,9,"#374f88");
    if (invulnerable>0 || armor) ring(g,0,0,49,ice,.58);
    if (holding) ring(g,0,0,38+count*8,gold);
    g.restore(); g.restore();
    slab(g,0,174,720,68,"#101c36",0);
    label(g,name,360,191,28,gold);
    label(g,done?"¡Victoria!": exit?"Fly into the dock" : !ready()?"Listen for the order" : phase===2&&open>0?"Hold charge to Tres, then release":ironOrders[phase],360,220,22);
    if (!domControls) {
      for(let i=0;i<3;i++) glass(g,12+i*240,885,216,97,"#26445d",19);
      label(g,podMode?"Recall":"Launch",120,934,26);
      label(g,side>0?"Front (X)":"Rear (X)",360,934,26);
      label(g,holding?"Charge "+count:"Hold Z / Charge",600,934,24,gold,210);
    } else label(g,(side>0?"Front →":"← Rear")+"   ·   "+(holding?"Charge "+count:"◆ "+armor),360,923,29,gold,360);
    if (intro) {
      slab(g,56,421,608,140,"#15233e",17);
      label(g,phase===0?"Shutter docks":phase===1?"Missile circuit":"Iron core",360,466,38,gold);
      label(g,ironOrders[phase],360,517,22,ice,590);
    }
  }

  return {
    reset, step, guide, paint, down, move, up, dir, launch, swap, startCharge, cancel, word,
    hint: () => {hintFor=3.5; announce();}, mark:()=>mark, remember:words.remember, version:()=>sequence,
    chargeVersion:()=>chargeRun,
    countValid:(run:number, line:string)=> run === chargeRun &&
      (holding || line === T.chargeThree && time - lastRelease < .45),
    takeCall:()=>{const r=pendingCall; pendingCall=false; return r;},
    takeCount:()=>{const r=countCue; countCue=0; return r?counts[r-1]:undefined;},
    acknowledge:(order:number)=>{if(order===sequence) heard=true;},
    debug:()=>({ phase,time,pilot:{...pilot},pod:{...pod},core:{...core},out:{...out},nodes:nodes.map(n=>({...n})),
      crates:crates.map(n=>({...n})),side,podMode,named:named%2,word:word(),ready:ready(),shown,heard,
      armor,shell,rack,open,kit,orderKit,vent,exit,inner,launchCount,badSide,shots,blocks,recovered,guided,floor,
      holding,count,lit:lit(),gapY,gapWidth,
      missiles:fire.filter(a=>a.live&&a.type>0).map(a=>({...a})),
      threats:hazards.filter(a=>a.live).map(a=>({...a})),
    }),
  };
}
