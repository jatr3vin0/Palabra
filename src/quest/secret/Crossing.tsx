import {chooseEconomy,economy} from "./quality";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { breakable, lights, type Vault, tile } from "./vault";
import { directions, mirrors, sealLines } from "./seal";
import { helper,patron,beam,vanes,obstructions } from "./pass";
import { lines } from "./directions";
import { story } from "./stories";
import { lanternWords, townLines as T } from "./tower";
import { course,vane } from "./hill";
import { sunLines, wall } from "./canyon";
import { ErrandButton, ErrandPanel } from "./ErrandPanel";
import { CompanyHud } from "./CompanyHud";
import { TravelBook, emblems } from "./TravelBook";
import { chapterVerse } from "./scripture";
import {counters,titles,sceneLevel,foes} from "./chapters";
import {CityHud,Travel} from "./CityHud";
import {type Trip} from "../immersive";
import { chapterOf, cityBookmark, previewBookmark } from "./bookmark";
import { Game, boxX, boxZ } from "./game";
import {Ravine,visitors,host,danger,run} from "./ravine";
import {N} from "./ravineLines";
import {reachNames,riverLines as R} from "./riverPlan";
import {gardenNames,voices11} from "./gardenPlan";
import {Watch,Mirrors,GardenGuide} from "./GardenHud";
import {Workshop,Finds} from "./Workshop";
import {K,wards} from "./castleLines";
import { dialoguePortrait } from "./peregrinas";
import {names9} from "./ravine";
import {Fair,portraits,shops,stops,total,greeting,jobs} from "./fair";
import {fairLines as F} from "./fairLines";
import { Hollow } from "./hollow";
import { Harbor, bellWords, flow, turnInstruction } from "./port";
import { lesson } from "./lesson";
import { load, type Outfit } from "./load";
import { sceneFor } from "./scene";
import { S, markSeen, rec } from "../store";
import { begin } from "../keep";
import { tierOf } from "../armor";
import { picStyle } from "../pictos";
import { mixer } from "../sound";
import { recoverSound } from "./recover";
import { prompts as P, harborLines as H } from "./prompts";
import { crossing as L } from "../spoken";
import { fitGame, pointerSpace } from "./viewport";
import "./Crossing.css";
import { FieldBoard, Part, Pin } from "./FieldBoard";

const icons = {
  book:"M12 6Q8 2 2 4v15q6-2 10 2 4-4 10-2V4Q16 2 12 6v15M5 8l4 1M5 12l4 1M15 9l4-1M15 13l4-1",
  balloon:"M9 18C8 14 4 13 4 8a8 7 0 0 1 16 0c0 5-4 6-5 10ZM12 1Q6 7 12 18Q18 7 12 1M10 21h4",
  bridge:"M2 7v14M22 7v14M2 13Q12 8 22 13M2 8Q12 3 22 8M7 7v4m5-5v4m5-3v4M3 20q9-13 18 0",
  crown:"M2 5l5 5 5-7 5 7 5-5-3 13H5ZM6 21h12M12 11v3",
  mirror:"M5 10a7 8 0 1 0 14 0 7 8 0 1 0-14 0M12 18v4m-3 0h6M8 11l5-5m-2 7 5-5",
  plate:"M3 16h18v4H3zM6 16v-5h12v5M12 2v6m-3-3 3 3 3-3",
  talk:"M3 5Q3 3 6 3H18Q21 3 21 6V14Q21 17 18 17H11L6 21V17Q3 17 3 14ZM7 10h.1M12 10h.1M17 10h.1",
  bell:"M5 12c0-10 14-10 14 0l2 5H3ZM10 20q2 3 4 0M12 2v2",
  play: "M8 4L21 12 8 20Z",
  water: "M12 2Q4 12 4 15a8 7 0 0 0 16 0Q20 12 12 2ZM8 14q0 4 4 4",
  plume:"M3 22L16 7 6 16Q5 5 21 2Q21 9 19 11L15 12 18 13Q13 19 7 18L4 22Z",
  mill: "M12 12L5 2 2 5ZM12 12L19 2 22 5ZM12 12L5 22 2 19ZM12 12L19 22 22 19Z",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 5v7l4 2",
  star: "M12 2l3 7 7 .3-5 5 1 7-6-3-6 3 1-7-5-5L9 9Z",
  mountain: "M1 20L9 5l4 7 3-4 7 12ZM6 11l3 2 3-2",
  pause: "M7 5h3v14H7zM14 5h3v14h-3z",
  voice: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16",
  shield: "M12 2L3 6q0 12 9 16 9-4 9-16zM12 3v18M4 9h16",
  touch: "M5 10a6 6 0 1 1 11-1M9 15V7a1.6 1.6 0 0 1 3.2 0v5l1-1 6 2q2 1 1 4l-2 5H9l-5-6q-1-2 1-3l4 2",
  flame:
    "M13 2c1 6-5 6-3 11-3-1-3-4-3-5C0 16 7 22 12 22s10-4 7-11c0 2-1 3-2 3 2-5-1-9-4-12ZM12 15q-5 6 0 7 5-1 0-7Z",
  blade: "M4 20l6-6M6 10l8 8M8 12L16 4l6-2-2 6-8 8M5 22l-3-3",
  walk: "M4 10l8-6 8 6v3l-8-5-8 5zm0 8 8-6 8 6v3l-8-5-8 5z",
  jump: "M4 12l8-8 8 8M12 4v16",
  duck: "M4 12l8 8 8-8M12 4v16",
  dodge: "M7 6l-6 6 6 6M1 12h22M17 6l6 6-6 6",
  exit: "M7 8V3h13v18H7v-5M14 12H2l4-4M2 12l4 4",
  chest: "M3 11V8q0-4 4-4h10q4 0 4 4v3m-18 0h18v9H3zM8 4v16M16 4v16M12 11v4",
  key: "M8 14a6 6 0 1 1 3 2L5 22H2v-4l5-5M15 7h.01",
  scroll:
    "M6 3h13a2 2 0 0 1 2 2v2h-4M6 3a2 2 0 0 0-2 2v12h11v2a2 2 0 0 0 4 0V5M4 17a2 2 0 0 0 0 4h13M8 8h7M8 12h5",
  bulb: "M9 18h6m-5 3h4M9 15c0-3-4-3-4-8a7 7 0 0114 0c0 5-4 5-4 8ZM12 15V9l-2-2m2 2 2-2",
  again: "M5 7a9 9 0 1 1-1.8 9M5 2v6h6",
  check: "M3 13l6 6L21 5",
  heart: "M12 21 3.7 12.4C-1.4 6.7 6 .4 12 6.1 18 .4 25.4 6.7 20.3 12.4Z",
  deliver: "M2 12H21M14 5l7 7-7 7",
  diamond: "M12 1L22 12 12 23 2 12Z",
  close: "M4 4l16 16M4 20L20 4",
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={["play", "pause", "diamond", "walk"].includes(name) ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
function Listening() {
  return (
    <span className="sw-hearing" aria-label={L.listen}>
      <Icon name="voice" />
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} style={{ animationDelay: i * 0.09 + "s" }} />
      ))}
    </span>
  );
}
function urlPick(p: Record<string, string>) {
  const url = new URL(location.href);
  for (const [k, v] of Object.entries(p)) url.searchParams.set(k, v);
  location.replace(url.href);
}
export function setup(
  g: Game,
  tap: (x: number, y: number) => void,
  update: () => void,
  clearTouches = () => {},
  context = mixer(),
) {
  const down = new Set<string>();
  const updateAxes = () => {
    const held = (...keys: string[]) => Number(keys.some((k) => down.has(k)));
    g.dx = held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA");
    g.dz = held("ArrowDown", "KeyS") - held("ArrowUp", "KeyW");
  };
  const press = (e: KeyboardEvent) => {
    if (g.journalOpen || e.metaKey || e.altKey || e.ctrlKey) return;
    const k = e.code;
    if (k === "Tab") return;
    if(g.city?.panel&&!g.suspended){
      if(e.repeat)return
      if(k==="Escape"){g.city.closePanel(g);update()}
      if(/^Digit[1-3]$/.test(k)){
        const i=Number(k[5])-1
        document.querySelectorAll<HTMLButtonElement>(".ci-options button")[i]?.click()
      }
      return
    }
    if(g.trip&&!e.repeat&&k==="KeyH"&&!g.suspended){document.querySelector<HTMLButtonElement>(".ci-help")?.click();return}
    if(g.canVent&&!e.repeat&&k==="KeyV"){g.vent();update();return}
    if(g.errands.open){
      if(!e.repeat){
        if(k==="Escape")g.errands.close(g);
        if(k==="KeyH")g.errands.hint(g);
        if(k==="KeyR")g.errands.repeat(g);
        if(/^Digit[1-4]$/.test(k))g.errands.pick(g,Number(k.slice(-1))-1);
      }
      return;
    }
    if(g.company.open&&!g.suspended){
      if(!e.repeat){
        if(k==="KeyY")g.company.deal(g);
        if(k==="KeyI")g.company.deal(g,true);
        if(k==="Escape"||k==="KeyN")g.company.close(g);
      }
      return;
    }
    if(g.level<=8&&g.phase==="vault"&&!e.repeat&&!g.suspended){
      if(k==="KeyT"){if(g.company.nearby){clearTouches();g.company.meet(g)}return}
      if(k==="KeyV"){g.company.invoke(g);return}
    }
    if(g.field&&!g.suspended&&!g.vault?.foe&&k!=="Escape"&&k!=="KeyP"){
      const r=g.field;
      if(k==="KeyH"){if(!e.repeat)r.open?r.help(g):r.guide(g);return}
      if(r.open){
        if(!e.repeat&&/^Digit[1-6]$/.test(k))r.turn(g,Number(k[5])-1);
        return;
      }
    }
    if(g.ravine&&!g.suspended&&!e.repeat){
      if(g.castle?.reunion&&["Digit1","Digit2"].includes(k)){g.castle.returnWith(g,k==="Digit1"?"r":"a");return}
      if(g.castle?.workshop&&k!=="Escape"&&k!=="KeyP"){
        if(k==="KeyH")g.castle.guide(g);
        if(/^Digit[12345]$/.test(k))g.castle.turnPart(g,Number(k[5])-1);
        return;
      }
      if(k==="KeyV"){g.ravine.invoke(g);return}
      if(k==="KeyH"){g.ravine.guide(g);return}
      if(g.ravine.trade&&(k==="KeyY"||k==="KeyN")){g.ravine.bargain(g,k==="KeyY");return}
      if(g.ravine.atFire&&/^Digit[123]$/.test(k)){g.ravine.learn(g,Number(k[5])-1);return}
    }
    if(g.fair?.trial&&!g.suspended&&k!=="Escape"&&k!=="KeyP"){
      if((k==="Enter"||k==="Space")&&(e.target as HTMLElement)?.tagName==="BUTTON")return;
      if(e.repeat)return;
      if(k==="ArrowLeft"||k==="ArrowRight"){
        e.preventDefault();g.fair.trial.choose(g,k==="ArrowLeft"?"crown":"book");
      }else if(["Space","KeyW","ArrowUp","Enter","KeyF"].includes(k)){
        e.preventDefault();g.strike();
      }else if(k==="KeyR")g.repeat();
      return;
    }
    if (k === "Enter" && document.activeElement instanceof HTMLButtonElement) return;
    if (k === "Space" || k.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    if (g.harbor?.device && k !== "Escape" && k !== "KeyP") {
      if (g.harbor.device === "stone" || g.harbor.device==="cargo") {
        const d = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(k);
        if (d >= 0) g.harbor.operate(g, d);
      }
      if (k === "KeyH") g.harbor.operate(g, "hint");
      if (k === "KeyR") g.harbor.operate(g, "replay");
      if (/^Digit[1-9]$/.test(k)) g.harbor.operate(g, Number(k[5]) - 1);
      return;
    }
    if (g.seal && k !== "Escape" && k !== "KeyP") {
      if (e.target instanceof HTMLButtonElement && (k === "Space" || k === "Enter")) {
        if (k === "Space") e.target.click();
        return;
      }
      if (k === "KeyH") g.operate("hint");
      if (k === "KeyR") g.repeat();
      if (k === "Backspace") {
        e.preventDefault();
        g.operate("reset");
      }
      const d = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "KeyW", "KeyD", "KeyS", "KeyA"].indexOf(k);
      if (d >= 0 && g.seal.kind === "slide") g.operate(d % 4);
      if (g.seal.kind === "glass" && /^Digit[1-5]$/.test(k)) g.operate(Number(k.slice(-1)) - 1);
      return;
    }
    if(g.vision&&/^Digit[1-3]$/.test(k)){e.preventDefault();g.dispel(Number(k.slice(-1))-1);return}
    down.add(k);
    updateAxes();
    if (!g.puzzle && !g.suspended && g.vault && ["KeyQ", "KeyE"].includes(k)) {
      g.vault.turn(k === "KeyQ" ? -Math.PI / 2 : Math.PI / 2, 0, g);
      return;
    }
    if (k === "Escape" || k === "KeyP") {
      g.pause(!g.paused);
      update();
      return;
    }
    if (g.suspended) return;
    if (k === "Space" || k === "Enter" || k === "KeyF") {
      if (g.phase === "trail" && g.obstacle === "strike") g.strike();
      else if (g.phase === "trail" && g.obstacle === "jump") g.evade("up");
      else if(g.phase==="win"&&g.level<12)document.querySelector<HTMLButtonElement>(".sw-advance")?.click();
      else g.start();
    }
    if (k === "ShiftLeft" || k === "ShiftRight" || k === "KeyG") g.guard = true;
    if (k === "KeyQ" || k === "KeyE") g.evade(k === "KeyQ" ? "left" : "right");
    if (k === "KeyJ" || k === "KeyC") g.evade(k === "KeyJ" ? "up" : "down");
    if (k === "KeyR") g.repeat();
    if (/^Digit[123]$/.test(k)) {
      const i = +k.slice(-1) - 1;
      if (g.phase === "hunt") g.route({ x: boxX[i], z: boxZ[g.round] + 1.24, box: i });
      else g.choose(i);
    }
  };
  const up = (e: KeyboardEvent) => {
    down.delete(e.code);
    updateAxes();
    if (e.code.startsWith("Shift") || e.code === "KeyG") g.releaseGuard();
  };
  const blur = () => {
    const keyGuard = down.has("ShiftLeft") || down.has("ShiftRight") || down.has("KeyG");
    down.clear();
    updateAxes();
    // The toolbar or an in-app browser may take focus while a thumb is down.
    // Keep touch capture. Only a hidden document stops the clock.
    if (keyGuard) g.guard = false;
  };
  const visibility = () => {
    if (document.hidden) {
      down.clear();
      updateAxes();
      clearTouches();
      g.guard = false;
    }
    g.interrupt("hidden", document.hidden);
    update();
  };
  const cleanup = recoverSound(context, (on) => {
    if (on) {
      down.clear();
      clearTouches();
    }
    g.interrupt("interrupted", on);
    update();
  });
  window.addEventListener("keydown", press);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", visibility);
  return {
    tap,
    close() {
      cleanup();
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
    },
  };
}

function Lamp({ mark }: { mark: ReturnType<Vault["lampMark"]> }) {
  const color = { sun: "#ffcf59", ice: "#6bf6ff", rose: "#ff9fdf" }[mark];
  return (
    <g fill="#081933" stroke={color} strokeWidth=".102" strokeLinejoin="round" data-lamp={mark}>
      {mark === "sun" ? (
        <circle r=".77" />
      ) : mark === "ice" ? (
        <path d="M0 -.91 .91 0 0 .91 -.91 0Z" />
      ) : (
        <rect x="-.68" y="-.68" width="1.36" height="1.36" rx=".14" />
      )}
      <path
        stroke="none"
        fill={color}
        d="M0 -.52C.14 -.32 .42 -.15 .39 .17 A.39 .36 0 0 1 -.39 .14 Q-.35 -.1 -.24 -.19 L-.13 -.02 Q.02 -.2 0 -.52Z"
      />
    </g>
  );
}
function CastleStory({g}:{g:Game}){
  const v=g.castle!;
  if(v.reunion)return <section className="sw-return">
    <small>II · El regreso</small>
    <h2>La piedra de advertencia</h2>
    <p>El gigante tropezó. Cristiano y Esperanza escaparon y marcaron el desvío. Tiempo después, Cristiana y Gran Corazón vuelven por los cautivos.</p>
    <div>{(["r","a"] as const).map(who=><button key={who} onClick={()=>v.returnWith(g,who)}>
      <img src={"/hero/cast/"+visitors[who].face+".webp"} alt=""/>
      <strong>{names9[who]}</strong>
      <span>{who==="r"?"«Traje pan para el camino.»":"«Yo detendré al gigante.»"}</span>
      <Icon name={who==="a"?"shield":"heart"}/>
    </button>)}</div>
  </section>;
  if(v.listening)return <button className="sw-promise" onClick={()=>v.remember(g)}>
    <strong><Icon name="key"/>{v.keys?K.key:"El bolsillo de Cristiano"}</strong>
    <span>{["Después de orar, recuerdo algo. ¡La llave estaba junto a mi corazón!","Esperanza y yo salimos del calabozo. ¿La misma llave abrirá el patio?","Si el hierro rechina, el gigante despertará."][v.keys]}</span>
  </button>;
  if(v.onWatch&&v.advance<.76)return <div className="sw-hunt" data-safe={v.sheltered||undefined}><Icon name="shield"/>{v.sheltered?"A salvo":"Te está buscando"}<i/></div>;
  if(v.workshop)return <Workshop g={g}/>;
  if(v.showPart>0||v.sealed)return <Finds g={g}/>;
  if(v.spanOffer&&!v.charged&&!v.close)return <button className="sw-promise sw-bridge" onClick={()=>v.bridge(g)}>
    <strong>⛓ Bajar el puente</strong><span>Usa 3 metales o guárdalos para el combate.</span>
  </button>;
  if(v.atFire||v.charged||v.close||v.depth>6.6)return null;
  return <div className="sw-promise sw-chapter">
    <strong>{wards[v.sector]}</strong><span>{v.story}</span>
  </div>
}
function StarPin({x=0,z=0}:{x?:number,z?:number}){
 return <path transform={"translate("+x+" "+z+")"} d="M0 -.75L.2 -.25 .72 -.2 .34 .14 .45 .67 0 .4 -.45 .67 -.34 .14 -.72 -.2 -.2 -.25Z" fill="#ffdb51" stroke="#642e0d" strokeWidth=".1"/>;
}
function NightMap({g,v,wide,toggle}:{g:Game;v:Ravine;wide:boolean;toggle:()=>void}){
 const z=Math.round(v.z/tile),x=Math.round(v.x/tile),size=wide?27:13;
 const cells=[];
 const y0=wide?v.row(v.sector)-(g.dream||g.river?19:g.castle?Math.ceil((g.castle.span+size)/2):run+2):z-7;
 const marks=v.routeMarks[v.sector].filter(m=>!m.done&&!v.hidden(m.x,m.z));
 const pilgrim=marks.find(host);
 const choose=(m:typeof pilgrim)=>{
   if(!m||g.suspended||v.foe)return;
   toggle();
   if(v.close===m)v.act(g);
   else v.travel(m);
   g.changed++
 };
 const x0=wide?-1:x-6;
 for(let row=y0;row<y0+size;row++)for(let col=x0;col<x0+size;col++){
   const name=v.map[row]?.[col];
   if(!name||name==="#"||v.hidden(col*tile,row*tile))continue;
   const index=row*v.width+col,pass=v.floor(col*tile,row*tile);
   cells.push(<rect key={index} x={col-.53} y={row-.53} width="1.06" height="1.06" rx=".12" fill={!pass?"#b5553f":v.visited.has(index)?"#92e3ee":"#47617d"}/>);
 }
 return <div className={"sw-nightmap"+(wide?" sw-nightwide":"")}>
   <button className="sw-drawing" aria-label={L.follow} onClick={e=>{
     if(!wide||!e.detail){toggle();return}
     const box=e.currentTarget.querySelector("svg")!.getBoundingClientRect(),
       px=x0-.5+size*(e.clientX-box.left)/box.width,py=y0-.5+size*(e.clientY-box.top)/box.height;
     const distance=(m:{x:number;z:number})=>Math.hypot(m.x/tile-px,m.z/tile-py);
     const spring=g.river?.spring;
     if(spring&&Math.hypot(px-spring.x,py-spring.z)<1.6){
       toggle();v.travel({x:spring.x*tile,z:spring.z*tile});g.changed++;return
     }
     if(g.field&&distance(g.field.target)<1.5){toggle();g.field.guide(g);return}
     const near=marks.filter(m=>!"SGBXMT".includes(m.kind)&&distance(m)<1.66).sort((a,b)=>distance(a)-distance(b))[0];
     if(near&&near!==v.gate)choose(near);
     else{toggle();if(near)v.guide(g)}
   }}>
    <svg viewBox={[x0-.5,y0-.5,size,size].join(" ")}>
      {cells}
      {marks.filter(m=>m.kind!=="S"&&m.kind!=="T"&&(!danger.includes(m.kind)||v.hintTime>0))
       .map(m=>g.castle?.isPart(m)?<path key={m.index} transform={"translate("+m.x/tile+" "+m.z/tile+")"} d="M0 -.77L.67 0L0 .77L-.67 0Z" fill="#ffca53" stroke="#71301d" strokeWidth=".12"/>:
       g.stars<3&&lights(g,v).includes(m)?<StarPin key={m.index} x={m.x/tile} z={m.z/tile}/>:
       <circle key={m.index} cx={m.x/tile} cy={m.z/tile} r={m===v.gate?.61:.38} fill={host(m)?"#ffbf77":m.kind==="A"||m.kind==="D"?"#fff5ae":danger.includes(m.kind)?"#ff613b":"#67ecbb"}/>)}
      {g.river?.spring&&<circle cx={g.river.spring.x} cy={g.river.spring.z} r=".78" fill="#fff" stroke="#08baff" strokeWidth=".24"/>}
      <Pin r={g.field} night/>
      <path id="night-pin" d="M0 -1.04L.66 .66 0 .35 -.66 .66Z" fill="#fff" stroke="#075879" strokeWidth=".15"/>
    </svg>
    <small><Icon name="diamond"/>{v.secrets}/12 <i/>{v.coins}</small>
   </button>
   {wide&&g.river&&<p className="sw-note"><strong>{reachNames[v.sector]}</strong> · {g.river.note}</p>}
   {wide&&g.dream&&<p className="sw-note"><strong>{gardenNames[v.sector]}</strong> · {g.dream.note}</p>}
   {wide&&g.castle&&<p className="sw-note"><strong>{wards[v.sector]}</strong> · {g.castle.story}</p>}
   {wide&&<div className="sw-routes">
     <button className="sw-round" aria-label={L.leave} onClick={toggle}><Icon name="close"/></button>
     {g.field&&<button className="sw-round" aria-label={g.field.cue} onClick={()=>{toggle();g.field?.guide(g)}}><Part r={g.field}/></button>}
     {pilgrim&&<button className="sw-round" aria-label={g.dream&&pilgrim.kind==="d"?"Señora Burbuja":names9[pilgrim.kind]} onClick={()=>choose(pilgrim)}>
       <img src={"/hero/cast/"+visitors[pilgrim.kind].face+".webp"} alt=""/></button>}
     {(g.castle||g.dream)&&marks.some(m=>m.kind==="L")&&<button className="sw-round" aria-label={K.light} onClick={()=>choose(marks.find(m=>m.kind==="L"))}><Icon name="bulb"/></button>}
     {marks.some(m=>m.kind==="W")&&<button className="sw-round" aria-label={story.wall} onClick={()=>choose(marks.find(m=>m.kind==="W"))}><Icon name="blade"/></button>}
     {marks.some(m=>m.kind==="Z")&&<button className="sw-round" aria-label={story.open} onClick={()=>choose(marks.find(m=>m.kind==="Z"))}><Icon name="diamond"/></button>}
   </div>}
 </div>
}

function DungeonMap({ g, v, wide, toggle }: { g:Game;v: Vault; wide: boolean; toggle: () => void }) {
  const [byAir,chooseAir]=useState(false);
  const flying=byAir&&v instanceof Fair&&v.canFly;
  const route = v.target.map((p) => p.x / tile + 0.5 + "," + (p.z / tile + 0.5)).join(" ");
  const plan = v.map;
  return (
    <div className={"sw-map" + (wide ? " sw-map-open" : "")} style={{"--plan-ratio":v.width/v.map.length} as CSSProperties}>
      <button
        className="sw-drawing"
        aria-label={L.follow}
        onClick={(e) => {
          if (!wide) {
            toggle();
            return;
          }
          const box = e.currentTarget.querySelector("svg")!.getBoundingClientRect();
          const x = ((e.clientX - box.left) * v.width) / box.width,
            z = ((e.clientY - box.top) * v.map.length) / box.height;
          const cell = { x: Math.floor(x) * tile, z: Math.floor(z) * tile };
          if(g.field&&Math.hypot(cell.x-g.field.target.x,cell.z-g.field.target.z)<tile*1.1){toggle();g.field.guide(g);return}
          if (v.travel(cell)) toggle();
        }}
      >
        <svg
          viewBox={`0 0 ${v.width} ${v.map.length}`}
          style={{ aspectRatio: v.width + "/" + v.map.length }}
          aria-hidden="true"
        >
          {plan.map((row, j) =>
            [...row].map((k, i) =>
              k === "#" || (v instanceof Harbor && !v.floor(i * tile, j * tile)) ? null : (
                <rect
                  x={i}
                  y={j}
                  key={i}
                  opacity={v instanceof Harbor && !v.reachable(i + j * v.width) ? 0.61 : 1}
                  width="1.035"
                  height="1.035"
                  fill={v instanceof Hollow&&k==="+"?"#66ffe1":v.visited.has(i + j * v.width) ? "#f0b65d" : "#89bed8"}
                />
              ),
            ),
          )}
          <polyline points={route} fill="none" stroke="#82edff" strokeWidth={wide ? ".12" : ".32"} />
          {v.marks.map((m) => {
            const x = m.x / tile + 0.5,
              z = m.z / tile + 0.5,
              k = m.kind;
            if(!m.done&&g.company.sight&&"BGXMF".includes(k))
              return <path key={m.index} d="M0 -.52L.48 .38H-.48Z" transform={"translate("+x+" "+z+")"} fill="#ff6f4c" stroke="#500d02" strokeWidth=".13"/>;
            if(g.field&&v.highlight(k))return null;
            if(v instanceof Fair && stops.includes(k)&&!v.isTool(k))return null;
            if (!(v instanceof Fair&&(shops.includes(k)||v.isTool(k))) && v instanceof Harbor && !v.highlight(k) && !"HVCFJY".includes(k) && k!=="Z" && !(v instanceof Hollow&&"ef".includes(k))) return null;
            if(k==="Y"&&v instanceof Harbor&&!v.reachable(m.index))return null;
            if((k==="J"||k==="Z") && v instanceof Harbor && !v.bellKnown(Math.round(m.z/tile)))return null;
            if (m.done || "BGMS".includes(k)) return null;
            if ((k === "C" || breakable(m)) && !v.found.has(m.index)&&!g.company.sight) return null;
            const c =
              k === "U"
                ? "#9bffeb"
                : k === "R"
                  ? "#ff5649"
                  : k === "K"
                    ? "#4ca0ff"
                    : k === "D"
                      ? v.hasKey
                        ? "#66ffad"
                        : "#deba80"
                      : k === "F"
                        ? "#fb6834"
                        : "#ffcf5b";
            return (
              <g
                key={m.index}
                opacity={v instanceof Harbor && !v.reachable(m.index) ? 0.61 : 1}
                data-mark={k}
                transform={`translate(${x} ${z}) scale(${!wide && v instanceof Harbor && (v.highlight(k) || k==="J") ? 1.36 : 1})`}
              >
                {v instanceof Fair&&(v.highlight(k)||v.isTool(k))?<circle r=".87" fill="#20344a" stroke="#ffe68c" strokeWidth=".12"/>:v instanceof Hollow&&v.highlight(k)?<circle r=".91" fill="#13223e" stroke="#fff9b4" strokeWidth=".1"/>:v.highlight(k) &&
                  k !== "T" &&
                  (k === "R" || k === "K" ? (
                    <circle r=".76" fill="#071b34" stroke={c} strokeWidth=".075" />
                  ) : (
                    <circle r=".79" fill="#ffd26842" stroke="#fff4ac" strokeWidth=".104" />
                  ))}
                {v instanceof Fair&&(portraits[k]||v.isTool(k)||k==="Z")?<path transform="translate(-.74 -.74) scale(.062)" d={icons[v.icon(k)]} stroke={shops.includes(k)?"#93265b":v.isTool(k)?"#70fff5":"#ffca43"} strokeWidth="3" fill="none"/>:v instanceof Hollow&&"abcefZO".includes(k)?<path transform="translate(-.74 -.74) scale(.062)" d={icons[v.icon(k)]} stroke={"ef".includes(k)?"#ff97d3":k==="b"?"#62fff9":"#ffdd80"} strokeWidth="3" fill="none"/>:v instanceof Harbor&&v.highlight(k)?<path transform="translate(-.74 -.74) scale(.062)" d={icons[v.mission.icon]} stroke="#ffeb97" strokeWidth="3" fill="none"/>:
                k==="Z"?<path d="M-.5 .65 Q-.75 -.26 .52 -.74 Q.67 .33 -.5 .65L.28 -.42Z" fill="#ffde63" stroke="#452c14" strokeWidth=".1"/>:
                k==="J"&&v instanceof Harbor&&v.hill?<path d="M0 0L-.58 -.39L-.28 -.63ZM0 0L.39 -.58L.63 -.28ZM0 0L.58 .39L.28 .63ZM0 0L-.39 .58L-.63 .28Z" fill="#64fff5" stroke="#163749" strokeWidth=".09"/>:
                k==="Y"?<path d="M-.58 -.48H.58V.29H0L-.39 .61V.29H-.58Z" fill="#ff9abe" stroke="#300f19" strokeWidth=".085"/>:
                k==="J"&&v instanceof Harbor&&v.pass?<path d="M.06 -.71L-.54 .06H-.03L-.42 .74L.63 -.14H.18L.45 -.71Z" fill="#ffb745" stroke="#52311f" strokeWidth=".07"/>:
                k==="J"? <path d="M-.37 0 Q-.34 -.74 0 -.68Q.34 -.74 .37 0L.62 .39H-.62ZM-.12 .54H.12" fill="#6fffee" stroke="#032837" strokeWidth=".08"/> : v instanceof Harbor && v.highlight(k) && v.isDeliveryChest(k) ? (
                  <path d="M-.62 .46V-.24Q-.62 -.55 -.34 -.55H.34Q.62 -.55 .62 -.24V.46ZM-.62 -.06H.62M0 -.06V.24" fill="#703115" stroke="#ffde78" strokeWidth=".16" />
                ) : v instanceof Harbor && v.highlight(k) && k !== "D" ? (
                  <path d="M0 -.7L.65 0L0 .7L-.65 0Z" fill="#ffe071" stroke="#5e3010" strokeWidth=".13" />
                ) : g.stars<3 && lights(g,v).includes(m) ? <StarPin/> : breakable(m) || (v instanceof Harbor && k === "C") ? (
                  <path
                    transform="scale(.72)"
                    d="M0 .48C-1 -.12 -.35 -.73 0 -.32C.35 -.73 1 -.12 0 .48Z"
                    fill="#ff314f"
                    stroke="#ffebbb"
                    strokeWidth=".1"
                  />
                ) : k === "D" ? (
                  <path
                    d="M-.42 .48V0 A.42 .42 0 0 1 .42 0 V.48Z"
                    fill="#0a1829"
                    stroke={c}
                    strokeWidth=".17"
                  />
                ) : k === "R" || k === "K" ? (
                  <path d="M0 .02a.28 .28 0 1 0 -.01 0V.55h.28" stroke={c} fill="#111d33" strokeWidth=".165" />
                ) : k === "U" ? (
                  <path
                    d="M-.48 .39V-.17Q-.48 -.43 -.23 -.43H.23Q.48 -.43 .48 -.17V.39ZM-.48 0H.48M0 -.12V.22"
                    fill="#72351c"
                    stroke="#ffda75"
                    strokeWidth=".14"
                  />
                ) : k === "C" ? (
                  <rect
                    x="-.41"
                    y="-.28"
                    width=".82"
                    height=".56"
                    fill="#6b3612"
                    stroke={c}
                    strokeWidth=".12"
                  />
                ) : k === "T" ? (
                  <Lamp mark={v.lampMark(m)} />
                ) : k === "F" ? (
                  <g strokeLinejoin="round" strokeLinecap="round">
                    <path d="M0 -.57L.62 .47H-.62Z" stroke="#ffb24b" strokeWidth=".09" fill="#ad1911" />
                    <path d="M0 -.21V.08M0 .3v.005" stroke="#fff6db" strokeWidth=".15" />
                  </g>
                ) : (
                  <>
                    <circle r=".49" fill="#10192e" />
                    <text y=".34" textAnchor="middle" fontSize=".95" fill={c}>
                      {k}
                    </text>
                  </>
                )}
              </g>
            );
          })}
          {g.company.stops(g,v).filter(s=>!(g.company.spent&s.id)&&(!(v instanceof Harbor)||v.reachable(s.mark.index))).map(s=>
            <g key={s.id} transform={"translate("+(s.x/tile+.5)+" "+(s.z/tile+.5)+")"}>
              <circle r=".59" fill="#293251" stroke="#ffdc8c" strokeWidth=".12"/>
              <path fill="#fff4b4" d="M-.36 .31a.36 .36 0 0 1 .72 0ZM0 -.4a.19 .19 0 1 1 0 .38A.19 .19 0 1 1 0 -.4"/>
            </g>)}
          <Pin r={g.field}/>
          <path
            id="vault-arrow"
            d="M0 -.65 L.45 .42 L0 .24 L-.45 .42 Z"
            fill="#29efff"
            stroke="white"
            strokeWidth=".12"
          />
        </svg>
      </button>
      {!wide&&v instanceof Fair?<div className="sw-chimes sw-purse" data-race={v.active===0&&v.rush>0||undefined}><i/><b>{v.purse}</b>{v.deposit>=0&&<span>+5</span>}{v.active>=0&&<span>{v.doneJobs[v.active]}/{total[v.active]}</span>}</div>:!wide && v instanceof Hollow?<div className="sw-chimes" aria-hidden="true">{(["bell","water","star"] as const).map((icon,i)=><i key={icon} data-lit={v.lights[i]===4||undefined}><Icon name={v.lights[i]===4?(["blade","shield","heart"] as const)[i]:icon}/></i>)}</div>:!wide && v instanceof Harbor && (v.tower||v.pass) && (v.chimes>0 || v.stage>0) && (
        <div className="sw-chimes" aria-hidden="true">{[1,2,3].map(n=><i key={n} data-lit={n<=(v.hill?v.feathers:v.chimes)||undefined}><Icon name={v.hill?"plume":v.pass?"flame":"bell"}/></i>)}</div>
      )}
      {wide && (
        <div className="sw-places">
          {g.field?<button className="sw-round" aria-label={g.field.cue} onClick={()=>{toggle();g.field?.guide(g)}}><Part r={g.field}/></button>:(flying ? v.marks.filter(m=>jobs.includes(m.kind)&&!m.done&&m.kind!==v.region) : v instanceof Harbor ? v.waypoints : v.destinations).map((item) => {
            const k = v instanceof Harbor && breakable(item) ? "C" : item.kind;
            const name =
              v instanceof Harbor
                ? breakable(item)
                  ? L.break
                  : k===v.objective?v.mission.label:v.locationName(k)
                : k === "K"
                  ? L.keyBlue
                  : k === "R"
                    ? L.keyRed
                    : k === "U"
                      ? L.treasure
                      : k === "D"
                        ? L.door
                        : k === "T"
                          ? "Lámpara " + (v.marks.filter((m) => m.kind === "T").indexOf(item) + 1)
                          : k;
            return (
              <button
                className="sw-round"
                data-primary={v instanceof Harbor&&k===v.objective||undefined}
                data-prize={v instanceof Harbor&&k===v.objective?v.mission.prize:undefined}
                data-goal={k}
                data-secret={k==="Y"||undefined}
                key={item.index}
                aria-label={name}
                onClick={() => {
                  if(flying){if(v.launch(g,item)){chooseAir(false);toggle()}return}
                  if (v.travel(item)) toggle();
                }}
              >
                {v instanceof Harbor ? (
                  v instanceof Fair&&portraits[k]?<img className="sw-facepin" src={"/hero/cast/"+portraits[k]+".webp"} alt=""/>:v instanceof Fair?<Icon name={v.icon(k)}/>:v instanceof Hollow&&"efY".includes(k)?<img className="sw-facepin" src={"/hero/cast/"+(k==="e"?"evangelista":k==="f"?"fiel":helper(item))+".webp"} alt=""/>:v instanceof Hollow&&k!=="C"?<Icon name={v.icon(k)}/>:k==="Z"?<Icon name="plume"/>:k === "J" ? <Icon name={v.hill?"mill":v.pass?"blade":"bell"}/> : k==="Y"?<Icon name="talk"/>:
                  k===v.objective ? <Icon name={v.mission.icon}/> :
                  <Icon name={k === "C" ? "heart" : k === "D" ? "exit" : "diamond"} />
                ) : k === "T" ? (
                  <svg viewBox="-1 -1 2 2" aria-hidden="true">
                    <Lamp mark={v.lampMark(item)} />
                  </svg>
                ) : "123".includes(k) ? (
                  k
                ) : (
                  <Icon name={k === "U" ? "chest" : k === "D" ? "exit" : "key"} />
                )}
              </button>
            );
          })}
          {v instanceof Fair&&v.canFly&&(!v.working||v.waypoints.some(m=>jobs.includes(m.kind)&&m.kind!==v.region))&&(
            <button className="sw-round sw-balloon" aria-pressed={flying} aria-label={F.fly} onClick={()=>{chooseAir(!flying);g.audio.say(F.fly)}}>
             <Icon name="balloon"/>
            </button>
          )}
          {v instanceof Hollow&&v.recruited.length===2&&(
            <button className="sw-round sw-swap" aria-label={v.companion==="e"?story.fiel:story.evangelista} onClick={()=>{v.switchPartner(g);toggle()}}>
              <img alt="" src={"/hero/cast/"+(v.companion==="e"?"fiel":"evangelista")+".webp"}/><Icon name="again"/>
            </button>)}
          <button className="sw-round" aria-label={L.leave} onClick={()=>{chooseAir(false);toggle()}}>
            <Icon name="close" />
          </button>
        </div>
      )}
    </div>
  );
}
function SunPuzzle({ g, pause }: { g: Game; pause: () => void }) {
  const v = g.harbor!,
    rolling = v.device === "stone";
  const b = rolling ? null : v.stepBoard(g);
  return (
    <section className="sw-device sw-sun" data-device={v.device}>
      <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}>
        <Icon name="pause" />
      </button>
      <div className="sw-instruction">
        <button className="sw-chime" onClick={() => v.operate(g, "replay")}>
          <Icon name="voice" />
          {rolling ? sunLines.roll : sunLines.listen}
        </button>
        {b && (
          <>
            <strong className="sw-sun-word">{v.hinted >= 0 ? b.word.es : <Icon name="voice" />}</strong>
            <div className="sw-sun-trail">
              {v.sequence.map((n, i) => (
                <i key={n} data-active={i < v.notes || undefined}>
                  <Icon name={i < v.notes ? "check" : "diamond"} />
                </i>
              ))}
            </div>
          </>
        )}
        <button className="sw-chime sw-lake-help" onClick={() => v.operate(g, "hint")}>
          <Icon name="bulb" />
          {sealLines.hint}
        </button>
      </div>
      {b ? (
        <div className="sw-steps">
          {b.choices.map((w, i) => (
            <button
              key={w.id}
              aria-label={w.es}
              data-hint={v.hinted === i || undefined}
              disabled={g.listening || g.lock > 0}
              onClick={() => v.operate(g, i)}
            >
              <i
                style={{
                  backgroundImage: String(picStyle(w.emoji, 96).backgroundImage),
                }}
              />
            </button>
          ))}
        </div>
      ) : (
        <div className="sw-rock-case">
          <div className="sw-rock-grid">
            {Array.from({ length: 25 }, (_, i) => (
              <i key={i} data-wall={wall(i, v.flip) || undefined} data-sun={i === 12 || undefined} />
            ))}
            <div
              className="sw-rolling"
              style={{
                transform: "translate(" + 100 * (v.stone % 5) + "%," + 100 * Math.floor(v.stone / 5) + "%)",
              }}
            />
          </div>
          <div className="sw-rock-controls">
            {directions.map((dir, i) => (
              <button
                className="sw-round"
                key={dir}
                aria-label={dir}
                data-hint={v.hinted === i || undefined}
                onClick={() => v.operate(g, i)}
              >
                <span style={{ transform: "rotate(" + 90 * i + "deg)" }}>
                  <Icon name="jump" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
function Guide({g}:{g:Game}){
  const [caption,show]=useState(false);
  const line=[story.evangelista,story.ayuda,story.esperanza,story.discrecion,story.valley,story.evangelista,story.evangelista,F.welcome,N.guide,K.castle,story.esperanza,story.esperanza][g.level-1];
  return <button className="sw-guide" aria-label={line} onClick={()=>{
    void mixer()?.resume();show(!caption);if(!caption)g.audio.say(line);else g.audio.stop();
  }}>
    <img className="sw-cast" alt="" src={"/hero/cast/"+patron[g.level-1]+".webp"}/>
    <Icon name="voice"/>{caption&&<span>{line}</span>}
  </button>;
}
function HillDevice({g,pause}:{g:Game;pause:()=>void}){
  const v=g.harbor!, wind=v.device==="wind", board=wind?null:v.stepBoard(g);
  const caption=wind?lines.turn:board&&v.hinted>=0?board.word.es:sunLines.listen;
  const action=(n:number)=>({"data-action":n,"data-hint":v.hinted===n||undefined,
    onClick:()=>v.operate(g,n),disabled:g.lock>0||(!wind&&g.listening)});
  const stop=course.indexOf(v.advice);
  return <section className="sw-device sw-valley sw-sky" data-device={v.device}>
    <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}><Icon name="pause"/></button>
    <div className="sw-instruction">
      <button className="sw-chime" onClick={()=>v.operate(g,"replay")}><Icon name="voice"/>{caption}</button>
      <button className="sw-chime sw-lake-help" onClick={()=>v.operate(g,"hint")}><Icon name="bulb"/>pista</button>
    </div>
    {board?<div className="sw-stair">
      <div>{[2,1,0].map(n=><i key={n} data-lit={v.notes>n||undefined}>
        {v.notes>n&&<span style={{backgroundImage:String(picStyle(g.pack.tasks[2*v.sequence[n]].word.emoji,64).backgroundImage)}}/>}
      </i>)}</div>
      {board.choices.map((w,i)=><button key={w.id} aria-label={w.es} {...action(i)}>
        <span style={{backgroundImage:String(picStyle(w.emoji,128).backgroundImage)}}/>
      </button>)}
    </div>:<div className="sw-mills">
      <svg viewBox="0 0 300 230" fill="none" strokeLinecap="round">
        <path d="M17 174H87V56H213V174H276" stroke="#011b32" strokeWidth="15"/>
        <path d="M17 174H87V56H213V174H276" stroke="#4c848c" strokeWidth="4" strokeDasharray="3 9"/>
        <polyline points={["17,174","87,174","87,56","213,56","213,174","276,174"].slice(0,stop+2).join(" ")} stroke="#78fff3" strokeWidth="7"/>
        <path d="M9 158H29Q45 158 37 147M7 166H20M11 182H29Q43 182 36 192" stroke="#dfffff" strokeWidth="4"/>
        <path d="M276 174V121" stroke="#ffdc96" strokeWidth="5"/>
        <path d="M276 119L259 130 276 142Z" fill="#ff7955" stroke="#fff0ae" strokeWidth="3"/>
      </svg>
      {[0,1,2,3].map(i=><button key={i} aria-label={"Molino "+(i+1)}
        data-lit={course.indexOf(i)<=stop||undefined} {...action(i)}>
        <svg viewBox="0 0 100 100" style={{transform:"rotate("+(vane(v.mask,i)*90)+"deg)"}}>
          <path d="M50 7L86 47H64V85H36V47H14Z" fill="currentColor" stroke="#ffe28e" strokeWidth="3"/>
        </svg>
      </button>)}
    </div>}
  </section>
}
function Channels({v,g}:{v:Harbor;g:Game}){
  const streams=flow(v.pieces);
  return (        <div className="sw-channels">
          {v.pieces.map((bits, i) => {
            const d = ["M30 30V-1", "M30 30H61", "M30 30V61", "M30 30H-1"]
              .filter((_, j) => bits & (1 << j))
              .join("");
            return (
              <button
                aria-label={H.turn + " " + (i + 1)}
                data-wet={streams.wet.has(i) || undefined}
                key={i}
                data-hint={v.hinted === i || undefined}
                onClick={() => v.operate(g, i)}
              >
                <svg viewBox="0 0 60 60" strokeLinecap="round">
                  <path d={d} stroke="#cc8e41" strokeWidth="23" />
                  <path d={d} stroke="#091428" strokeWidth="18" />
                  <path d={d} stroke="currentColor" strokeWidth="13" />
                  <circle cx="30" cy="30" r="3" fill="#fff" opacity=".42" />
                </svg>
              </button>
            );
          })}
        </div>
);
}
function HollowDevice({g,pause}:{g:Game;pause:()=>void}){
  const v=g.hollow!, board=v.board(g.pack), j=v.wing, word=!(v.circuit||v.blossom);
  const action=(i:number)=>({"data-action":i,"data-hint":v.hinted===i||undefined,disabled:g.listening&&v.hinted<0,onClick:()=>v.operate(g,i)});
  const heard=v.hinted>=0||v.wrongNote>=0;
  const instruction=v.circuit?lines.turn:v.blossom?story.interprete:v.echo?heard?board.choices[v.advice].es:lines.bell:heard?board.word.es:lines.choose;
  return <section className="sw-device sw-valley sw-hollow" data-device={v.device} data-mechanism={!word||undefined}>
    <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}><Icon name="pause"/></button>
    <button className="sw-round sw-back" aria-label={L.leave} onClick={()=>v.cancel(g)}><Icon name="exit"/></button>
    <div className="sw-echo">
      <button className="sw-chime" onClick={()=>v.operate(g,"replay")}><Icon name="voice"/>{instruction}</button>
      <button className="sw-chime sw-lake-help" onClick={()=>v.operate(g,"hint")}><Icon name="bulb"/>pista</button>
    </div>
    {v.circuit?<Channels v={v} g={g}/>:v.blossom?
      <div className="sw-petals">
        <div className="sw-flower-core"><Icon name="star"/></div>
        {[0,1,2,3,4].map(i=><button key={i} aria-label={T.star+" "+(i+1)} data-on={!!(v.mask&(1<<i))||undefined}
          style={{left:50+36*Math.sin(i*2*Math.PI/5)+"%",top:50-36*Math.cos(i*2*Math.PI/5)+"%"}} {...action(i)}><Icon name="star"/></button>)}
      </div>:
      <div className="sw-charms" data-listen={v.echo||undefined}>
        {board.choices.map((w,i)=><button key={w.id} {...action(i)} aria-label={w.es} data-rung={v.echo&&v.sequence.slice(0,v.notes).includes(i)||undefined} data-miss={v.wrongNote===i||undefined}>
          <Icon name={v.icon(v.pending!.kind)}/><span style={{backgroundImage:String(picStyle(w.emoji,128).backgroundImage)}}/>
        </button>)}
        {j<3&&<div className="sw-sparks">{(v.echo?[0,1,2]:[0,1,2,3]).map(i=><i key={i} data-lit={(v.echo?v.notes:v.lights[j])>i||undefined}/>)}</div>}
      </div>}
  </section>
}
function ValleyDevice({g,pause}:{g:Game;pause:()=>void}){
  const v=g.harbor!, box=v.device==="cargo", meet=v.device==="visit";
  const action=(i:number)=>({"data-action":i,"data-hint":v.hinted===i||undefined,disabled:g.listening&&v.hinted<0,onClick:()=>v.operate(g,i)});
  const move=(n:number)=>({left:(n%5)*20+"%",top:Math.floor(n/5)*20+"%"});
  return <section className="sw-device sw-valley" data-device={v.device}>
    <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}><Icon name="pause"/></button>
    <div className="sw-instruction">
      <button className="sw-chime" onClick={()=>v.operate(g,"replay")}><Icon name="voice"/>{v.saying}</button>
      {box&&<div className="sw-crate-arrows">{directions.map((dir,i)=><button key={i} className="sw-round" {...action(i)} aria-label={dir}>{["↑","→","↓","←"][i]}</button>)}</div>}
      {meet&&<div className="sw-reply">{["Sí","No"].map((w,i)=><button className="sw-chime" key={w} {...action(i)}>{w}</button>)}</div>}
      <button className="sw-chime sw-lake-help" disabled={g.listening&&v.hinted<0} onClick={()=>v.operate(g,"hint")}><Icon name="bulb"/>pista</button>
    </div>
    {meet?<img className="sw-faces" alt="" src={"/hero/cast/"+helper(v.pending!)+".webp"}/>:box?
    <div className="sw-crate-path">
      {obstructions.map(n=><i key={n} style={move(n)}/>)}
      <em style={move(12)}><Icon name="diamond"/></em>
      <b style={move(v.stone)}/>
    </div>:
    <div className="sw-glass">
      <svg viewBox="-.5 -.5 7 6" aria-hidden="true">
        <polyline points={beam(v.mask).points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#ffaf3d" strokeWidth=".2"/>
        <polyline points={beam(v.mask).points.map(p=>p.join(",")).join(" ")} fill="none" stroke="#fff7be" strokeWidth=".072"/>
        <circle cx="1" cy="5" r=".29" fill="#fff1a3" stroke="#ff8e17" strokeWidth=".12"/>
        <path d="M4.56 3.64L5 3.47 5.44 3.64 Q5.47 4.26 5 4.5 Q4.53 4.26 4.56 3.64 M5 3.52V4.45M4.62 3.91H5.38" stroke="#ffde88" fill="#00829c" strokeWidth=".08"/>
      </svg>
      {vanes.map(([x,y],i)=><button key={i} aria-label={"Espejo "+(i+1)} style={{left:(x+.5)/7*100+"%",top:(y+.5)/6*100+"%"}} {...action(i)}>
        <i style={{transform:"rotate("+(v.mask&(1<<i)?45:-45)+"deg)"}}/>
      </button>)}
    </div>}
  </section>
}
function Device({ g, pause }: { g: Game; pause: () => void }) {
  if(g.fair?.device==="trade"){
    const v=g.fair,k=v.visitor,amount=v.price;
    return <section className="sw-device sw-valley sw-deal" data-device="trade" data-host={k}>
      <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}><Icon name="pause"/></button>
      <div className="sw-instruction">
        <button className="sw-chime" onClick={()=>v.replay(g)}><Icon name="voice"/>{greeting[k]}</button>
        <div className="sw-quote">
          {k==="p"&&<small>2 → 5</small>}
          <strong><i/>{v.purse}</strong>
          <span><Icon name={v.offer.icon}/><i/>{amount}</span>
        </div>
        {v.bargaining&&<div className="sw-bargain">
          {[0,1,2].map(i=><button key={i} data-bid={i} onClick={()=>v.haggle(g,i)}
            aria-label={greeting[k]+" "+(i+1)} data-won={k==="m"&&[2,3,1][i]<=v.notes||undefined}>
           {k==="m"?[2,3,1][i]:v.bid===i?k==="n"?<img src="/hero/cast/obstinado.webp" alt=""/>:<Icon name="walk"/>:<Icon name="chest"/>}
          </button>)}<span>{v.notes}/3</span><strong>−2<i/></strong>
        </div>}
        <div className="sw-reply">{["Sí","No"].map((s,i)=><button className="sw-chime" key={s} data-action={i} disabled={i===0&&amount>v.purse} onClick={()=>v.operate(g,i)}>{s}</button>)}</div>
      </div>
      <img className="sw-faces" alt="" src={"/hero/cast/"+portraits[k]+".webp"}/>
    </section>
  }
  if(g.hollow&&g.hollow.device!=="visit")return <HollowDevice g={g} pause={pause}/>;
  if(g.harbor?.hill&&g.harbor.device!=="visit")return <HillDevice g={g} pause={pause}/>;
  if(g.harbor?.pass)return <ValleyDevice g={g} pause={pause}/>;
  if(g.harbor?.tower){
    const town=g.harbor,clock=town.device==="clock";
    const lit=town.sequence.slice(0,town.notes);
    return <section className="sw-device sw-night" data-device={town.device}>
      <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}><Icon name="pause"/></button>
      <div className="sw-instruction">
        <button className="sw-chime" onClick={()=>town.operate(g,"replay")}><Icon name="voice"/>{clock?town.clockLine:sunLines.listen}</button>
        {clock&&<div className="sw-clock">
          {[T.clock,H.turn].map((label,i)=><button key={label} className="sw-round" disabled={g.listening} data-hint={town.hinted===i||undefined} onClick={()=>town.operate(g,i)} aria-label={label}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#ffe995"/>
          <path d={i===0?"M24 24 L15 24":"M24 24L24 7"} stroke={i===0?"#182641":"#be332e"} strokeWidth="5" strokeLinecap="round"/>
          <path d="M37 20A13 13 0 0 1 19 36 M28 32 L18 36 L21 44" fill="none" stroke="#664416" strokeWidth="2.8"/></svg>
          </button>)}
        </div>}
        <button className="sw-chime sw-lake-help" onClick={()=>town.operate(g,"hint")}><Icon name="bulb"/>pista</button>
      </div>
      {!clock&&<div className="sw-lanterns">
        {lanternWords(g.pack).map((w,i)=><button className="sw-lantern" data-hint={town.hinted===i||undefined}
           key={w.id} aria-label={w.es} disabled={g.listening||lit.includes(i)} data-lit={lit.includes(i)||undefined}
           onClick={()=>town.operate(g,i)}>
          <i aria-hidden="true" />
          <span style={{backgroundImage:picStyle(w.emoji,128).backgroundImage as string}}/>
          {lit.includes(i)&&<Icon name="check"/>}
        </button>)}
      </div>}
    </section>
  }
  if (g.harbor?.canyon) return <SunPuzzle g={g} pause={pause} />;
  const v = g.harbor!,
    bells = v.device === "bells",
    words = bellWords(g.pack);
  return (
    <section className="sw-device" data-device={v.device}>
      <button className="sw-round sw-pause" aria-label={L.pause} onClick={pause}>
        <Icon name="pause" />
      </button>
      <div className="sw-instruction">
        <button className="sw-chime" onClick={() => v.operate(g, "replay")}>
          <Icon name="voice" />
          {bells ? lines.bell : turnInstruction}
        </button>
        {bells && (
          <div className="sw-score">
            {v.sequence.map((n, i) => (
              <span key={i} data-state={i < v.notes ? "yes" : i === v.notes ? "now" : "later"}>
                {i < v.notes && <Icon name="check" />}
                {i === v.notes && v.hinted >= 0 ? words[n].es : i>=v.notes ? i+1 : null}
              </span>
            ))}
          </div>
        )}
        {!bells && (
          <svg viewBox="0 0 108 32" className="sw-spring" fill="none" stroke="#59faff" strokeWidth="3">
            <path d="M15 2Q-3 27 15 29Q33 27 15 2ZM34 17h32l-7-7m7 7-7 7M76 17q10 23 28 0Zm14-3Q80-3 76 9m14 5q10-17 14-5M90 3v11" />
          </svg>
        )}
        <button
          className="sw-chime sw-lake-help"
          data-hint={v.hinted >= 0 || undefined}
          onClick={() => v.operate(g, "hint")}
        >
          <Icon name="bulb" />
          {sealLines.hint}
        </button>
      </div>
      {bells ? (
        <div className="sw-bells">
          {words.map((w, i) => (
            <button
              key={w.id}
              data-hint={v.hinted === i || undefined}
              data-rung={v.sequence.slice(0, v.notes).includes(i) || undefined}
              aria-label={w.es}
              disabled={g.listening || v.sequence.slice(0, v.notes).includes(i)}
              onClick={() => v.operate(g, i)}
            >
              <svg viewBox="0 0 100 136">
                <defs>
                  <linearGradient id={"bronze" + i}>
                    <stop stopColor="#713914" />
                    <stop offset=".25" stopColor="#ffcb60" />
                    <stop offset=".4" stopColor="#fff4bd" />
                    <stop offset=".65" stopColor="#e19a30" />
                    <stop offset=".84" stopColor="#99410c" />
                    <stop offset="1" stopColor="#ffcf74" />
                  </linearGradient>
                </defs>
                <g fill={"url(#bronze" + i + ")"} stroke="#652f15" strokeWidth="2">
                  <circle cx="50" cy="116" r="13" />
                  <circle cx="50" cy="15" r="10" fill="none" stroke="#ffce68" strokeWidth="6" />
                  <path d="M5 106 Q14 98 15 80L17 50 A33 33 0 0 1 83 50L85 80Q86 98 95 106Z" />
                  <rect x="3" y="104" width="94" height="11" rx="4" />
                  <circle cx="50" cy="62" r="34" fill="#fff4c9" strokeWidth="4" />
                </g>
              </svg>
              <i
                style={{
                  backgroundImage: String(picStyle(w.emoji, 96).backgroundImage),
                }}
              />
            </button>
          ))}
        </div>
      ) : (
        <Channels v={v} g={g}/>      )}
    </section>
  );
}

function SealPanel({ g, pause }: { g: Game; pause: () => void }) {
  const seal = g.seal!;
  const touch = useRef<{ id: number; x: number; y: number } | undefined>(undefined);
  const glass = seal.kind === "glass";
  const supplied = seal.hinted >= 0;
  const word = g.task.word;
  return (
    <div className="sw-seal" data-kind={seal.kind} data-solved={seal.solved || undefined}>
      <button type="button" className="sw-round sw-pause" aria-label={L.pause} onClick={pause}>
        <Icon name="pause" />
      </button>
      {seal.solved ? (
        <div className="sw-freed">
          <Icon name="check" />
          {L.victory}
        </div>
      ) : (
        <>
          <div className="sw-instrument">
            {glass ? (
              mirrors.map(([x, y], i) => (
                <button
                  key={i}
                  className="sw-mirror"
                  data-move={i}
                  data-hint={seal.hinted === i || undefined}
                  style={{
                    left: "calc(50% + var(--sw-unit) * " + (x - 2) + ")",
                    top: "calc(50% + var(--sw-unit) * " + (y - 2) + ")",
                  }}
                  aria-label={sealLines.glass + " " + (i + 1)}
                  onClick={() => g.operate(i)}
                />
              ))
            ) : (
              <div
                className="sw-push"
                onPointerDown={(e) => {
                  if (g.suspended || touch.current) return;
                  touch.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onLostPointerCapture={() => {
                  touch.current = undefined;
                }}
                onPointerCancel={() => {
                  touch.current = undefined;
                }}
                onPointerUp={(e) => {
                  const a = touch.current;
                  if (!a || a.id !== e.pointerId) return;
                  touch.current = undefined;
                  const dx = e.clientX - a.x,
                    dy = e.clientY - a.y;
                  if (Math.max(Math.abs(dx), Math.abs(dy)) > 11)
                    g.operate(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
                }}
              />
            )}
          </div>
          <div className="sw-brief">
            <button className="sw-recall" onClick={() => g.repeat()}>
              <span>{sealLines[seal.kind]}</span>
              <strong>
                <Icon name="voice" />
                {word.es}
              </strong>
            </button>
            <button
              className="sw-clue"
              aria-label={sealLines.hint}
              aria-pressed={supplied}
              onClick={() => g.operate("hint")}
            >
              <Icon name="bulb" />
              <span>{sealLines.hint}</span>
            </button>
          </div>
          <div className="sw-engine">
            {!glass && (
              <div className="sw-arrows">
                {directions.map((text, i) => (
                  <button
                    key={i}
                    className="sw-round"
                    aria-label={text}
                    data-move={i}
                    data-hint={seal.hinted === i || undefined}
                    onClick={() => g.operate(i)}
                  >
                    <svg viewBox="0 0 24 24" style={{ transform: "rotate(" + i * 90 + "deg)" }}>
                      <path
                        d="M12 21V3m-8 8 8-8 8 8"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="3"
                      />
                    </svg>
                  </button>
                ))}
              </div>
            )}
            <button className="sw-restart" onClick={() => g.operate("reset")}>
              <Icon name="again" />
              {L.again}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

type Mode={preview?:boolean;trip?:Trip}
export default function Crossing(props:Mode) {
  if(props.trip?.departure)return <Travel trip={props.trip}/>
  return <CrossingWorld {...props}/>
}
function CrossingWorld({preview=false,trip}:Mode) {
  const stage = useRef<HTMLElement>(null);
  useLayoutEffect(() => fitGame(stage.current!), []);
  const canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLSpanElement>(null);
  const ref = useRef<Game | null>(null),
    binding = useRef<ReturnType<typeof setup> | null>(null);
  const resume = useRef<ReturnType<typeof previewBookmark>["saved"]>(undefined);
  const [mapOpen, setMapOpen] = useState(false);
  useLayoutEffect(()=>{
    const garden=ref.current?.dream??ref.current?.river;
    if(!garden)return;
    garden.readingMap=mapOpen;
    return ()=>{garden.readingMap=false};
  },[mapOpen]);
  const stopMap=!!(ref.current?.company.open||ref.current?.vault?.foe||ref.current?.ravine?.trade||ref.current?.ravine?.exitTime);
  useLayoutEffect(()=>{if(stopMap)setMapOpen(false)},[stopMap]);
  const [progress, report] = useState(0),
    [, invalidate] = useState(0);
  const update = () => invalidate((i) => i + 1);
  const pointers = useRef(
    new Map<
      number,
      {
        x: number;
        y: number;
        kind: string;
        phase: Game["tapPhase"];
        space: ReturnType<typeof pointerSpace>;
        holding?: boolean;
        turning?: boolean;
      }
    >(),
  );
  function cancelTouches() {
    pointers.current.clear();
    if (stick.current) stick.current.style.transform = "";
    if (ref.current) ref.current.guard = ref.current.aiming = ref.current.attacking = false;
  }
  const params = new URLSearchParams(location.search);
  useEffect(() => {
    document.body.dataset.screen = "play";
    begin();
    let active = true,
      release: (() => void) | undefined;
    // StrictMode mounts twice in development. Don't request or decode a second set.
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        const level = trip?sceneLevel(trip):chapterOf(params);
        const boy = preview ? params.get("hero") : null,
          tier = preview ? params.get("gear") : null;
        const outfit: Outfit = {
          hero: boy === "girl" || boy === "boy" ? boy : (S().gender ?? "boy"),
          gear: tier !== null && /^[0-8]$/.test(tier) ? () => Number(tier) : tierOf,
        };
        const session = trip?cityBookmark(trip):previewBookmark(params, outfit.hero);
        const [art, pack] = await Promise.all([
          load(
            outfit,
            (p) => {
              if (active) report(p * 0.86);
            },
            level,trip?.chapter,
          ),
          lesson(
            chapterVerse(level, params.get("verse")),
            session.saved?.lesson,
            level,!!trip&&!trip.flags.inner,trip,
          ),
        ]);
        if (!active) return;
        const game = new Game(pack, outfit,trip);
        const scene = sceneFor(canvas.current!, game, art, update, cancelTouches);
        resume.current = session.saved;
        const detach = session.attach(game);
        ref.current = game;
        binding.current = setup(game, scene.tap, update, cancelTouches);
        release = () => {
          detach();
          binding.current?.close();
          scene.dispose();
        };
        report(1);
        update();
      })
      .catch((e) => {
        if (active) {
          console.error(e);
          report(-1);
        }
      });
    return () => {
      active = false;

      release?.();
    };
  }, []);
  const g = ref.current;
  const promptWord =
    g && (g.puzzle || (g.phase === "hunt" && g.text === g.clue.word.es)) ? g.clue.word : undefined;
  // Present the picture with the audio before a refresher. The normal
  // engine owns the review state, including a retry after a miss.

  useLayoutEffect(() => {
    if (!g || !promptWord || g.picked >= 0) return;
    const card = rec(promptWord.id);
    if (!card.refresh && (card.right || card.wrong)) return;
    markSeen(promptWord.id, true);
    g.presenting = true;
    g.lock = Math.max(g.lock, 1.05);
    g.changed++;
    return () => {
      g.presenting = false;
    };
  }, [g, promptWord, g?.picked]);
  const lessonPic =
    promptWord && g?.presenting ? (
      <span
        aria-hidden="true"
        className="sw-show"
        style={{
          backgroundImage: picStyle(promptWord.emoji, 128).backgroundImage as string,
        }}
      />
    ) : null;
  function start(e: PointerEvent, kind = "field") {
    if (kind==="field" && g?.fair?.trial?.step==="choice" && !g.suspended) {
      e.preventDefault();
      void mixer()?.resume();
      const space=pointerSpace(canvas.current!);
      binding.current?.tap(space.x(e.clientX),space.y(e.clientY));
      return;
    }
    if (!g || g.suspended || g.errands.open || g.company.open || g.fair?.trial || g.puzzle || g.seal || g.harbor?.device || g.harbor?.reveal) return;
    e.preventDefault();
    void mixer()?.resume();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const space = pointerSpace(canvas.current!);
    const a = {
      space,
      x: space.x(e.clientX),
      y: space.y(e.clientY),
      kind,
      phase: g.tapPhase,
      holding: false,
    };
    pointers.current.set(e.pointerId, a);
    if (kind === "stick") {
      const b = el.getBoundingClientRect();
      a.x = space.x(b.x + b.width / 2);
      a.y = space.y(b.y + b.height / 2);
      drag(e);
    } else if (kind === "guard" || e.button === 2) {
      a.holding = true;
      a.kind = "guard";
      g.guard = true;
      update();
    } else if (kind === "attack") {
      g.attacking = !!g.vault?.foe || g.phase === "fight";
      g.strike();
      update();
    }
  }
  function drag(e: PointerEvent) {
    const a = pointers.current.get(e.pointerId);
    if (!a || !g || g.suspended || g.errands.open || g.company.open || g.seal || g.harbor?.device) return;
    const px = a.space.x(e.clientX),
      py = a.space.y(e.clientY);
    const x = px - a.x,
      y = py - a.y,
      d = Math.hypot(x, y);
    if (a.kind === "stick") {
      g.dx = x / Math.max(d, 23);
      g.dz = y / Math.max(d, 23);
      if (stick.current) stick.current.style.transform = "translate(" + g.dx * 23 + "px," + g.dz * 23 + "px)";
    } else if ((g.onRoad || g.vault || g.phase === "fight") && !g.puzzle && (a.turning || d > 4)) {
      // A finger can start on either action and keep aiming past its edge.
      // Scale by the short edge so a long phone doesn't need extra swipes.
      a.turning = true;
      const scale = 1 / Math.max(305, a.space.short);
      const speed = Math.min(1, d / 18);
      g.lookBy(x * scale * (1.71 + 0.61 * speed), y * scale * 1.32);
      a.x = px;
      a.y = py;
    }
  }
  function end(e: PointerEvent) {
    const a = pointers.current.get(e.pointerId);
    if (!a || !g) return;
    pointers.current.delete(e.pointerId);
    if (a.turning) g.aiming = [...pointers.current.values()].some((pt) => pt.turning);
    if (a.kind === "attack") g.attacking = [...pointers.current.values()].some((pt) => pt.kind === "attack");
    if (a.kind === "stick") {
      g.dx = g.dz = 0;
      if (stick.current) stick.current.style.transform = "";
    } else {
      if (a.holding && ![...pointers.current.values()].some((point) => point.holding)) {
        if (e.type === "pointerup") g.releaseGuard();
        else g.guard = false;
      }
      if (
        a.kind === "field" &&
        a.phase &&
        a.phase === g.tapPhase &&
        !a.turning &&
        !g.suspended &&
        e.type === "pointerup"
      ) {
        binding.current?.tap(a.x, a.y);
      }
      update();
    }
  }
  const handlers = {
    onPointerMove: drag,
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
  const play = () => {
    if (g?.phase === "portal") resume.current = undefined;
    g?.start();
    update();
  };
  const face = g?.phase === "vault" && !g.vault?.foe
    ? dialoguePortrait(g.text, g.speaker, g.field ? "" :
        host(g.ravine?.close)?.face || g.fair?.speaking || g.hollow?.speaker || "")
    : "";
  const p = g?.phase,
    modal = g?.puzzle || p === "door" || p === "question" || p === "scroll" || p === "retry";
  const actionIcon = g?.actionIcon;
  const warningEnded=g?.phase==="fight"&&g.attack!=="rest"&&g.beat>=g.warn&&g.counter<=0;
  const prompt = g?.vault
    ? g.text === L.block
      ? "shield"
      : g.text === L.jump
        ? "jump"
        : g.vault.foe || (breakable(g.vault.close) && (g.text === L.break || g.text === L.hit))
          ? "blade"
          : g.actionIcon==="talk"
            ? "talk"
          : g.vault.close?.kind === "U" || g.text === P.chest || g.text === L.treasure
            ? "chest"
            : g.vault.hasKey || g.vault.carrying
              ? "key"
              : "play"
    : p === "trail"
      ? g?.obstacle === "jump"
        ? "jump"
        : g?.obstacle === "guard"
          ? "shield"
          : g?.obstacle === "strike"
            ? "blade"
            : g && g.isPraise(g.text)
              ? "check"
              : "walk"
      : p === "fight" && g && g.isPraise(g.text)
        ? "check"
        : g?.counter || g?.attack === "rest"
          ? "blade"
          : g?.attack === "tail"
            ? "jump"
            : g?.attack === "bite" || g?.attack==="arrows"
              ? "duck"
              : g?.attack === "bomb"||g?.attack==="charge"
                ? "dodge"
                : "shield";
  return (
    <main
      data-duel={g&&g.level>=5&&g.battle||undefined}
      ref={stage}
      className="sw"
      data-rescue={g?.river?.rescue||undefined} data-surge={g?.surge||g?.river?.surge?true:undefined} data-level={g?.level} data-night={g?.ravine?.sector} data-wards={g?.ravine?.count}
      data-voices={g?.ravine?.atFire||undefined} data-torches={g?.ravine?.puzzle?g.ravine.lights:undefined} data-journey={g?.ravine?.target.length?true:undefined}
      data-pact={g?.ravine?.trade?.kind} data-cold={g?.ravine&&g.ravine.frost>0||undefined} data-trial={g?.fair?.trial?.step} data-pendant={g?.pendant||undefined} data-job={g?.fair?.active} data-sales={g?.fair?.count} data-aloft={g?.fair?.flight?true:undefined} data-stall={g?.fair?.working||undefined} data-gearbox={g?.fair?.mechanism||undefined}
      data-errands={g?.errands.available(g)&&!mapOpen||undefined}
      data-fieldboard={g?.field?.open||undefined}
      data-chapter={g?.trip?.chapter}
      data-phase={p}
      data-hearing={g?.listening || undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas className="sw-world" ref={canvas} onPointerDown={(e) => start(e)} {...handlers} />
      <div className="sw-shade" />
      {g?.river?.rescue===1&&<div className="sw-submerged"/>}
      {g?.dream&&<div className="sw-sleep" style={{opacity:g.dream.night}}/>}
      {g?.vision&&!g.suspended&&<Mirrors g={g}/>}
      {g?.dream&&!mapOpen&&!g.suspended&&<GardenGuide g={g} v={g.dream}/>}
      {params.has("fps") && <output id="secret-fps" />}
      {!g ? (
        <div className="sw-loading">
          <div className="sw-sigil">
            <Icon name="blade" />
          </div>
          {progress < 0 ? (
            <button className="sw-cta" onClick={() => location.reload()}>
              <Icon name="again" />
              {L.again}
            </button>
          ) : (
            <progress max="1" value={progress} />
          )}
        </div>
      ) : (
        <>
          {g.canVent&&<button className="ci-interact" onClick={()=>{cancelTouches();g.vent();update()}}>↑ {trip?counters[trip.chapter]:"El viento"}</button>}
          {trip&&p==="arrive"&&<div className="ci-title"><small>{titles[trip.chapter]}</small>{foes[trip.chapter]}</div>}
          {g.city&&<CityHud g={g} update={update} clear={cancelTouches}/>}
          {!trip&&(p==="portal"||g.paused||p==="win"||p==="lost")&&<TravelBook g={g} Mark={Icon}/>}
          {p === "portal" && (
            <>{trip?<div className="ci-title"><small>CAMINO INMERSIVO · {trip.chapter}/20</small>{titles[trip.chapter]}</div>:<Guide g={g}/>}<div className="sw-intro">
              {resume.current && (
                <button
                  className="sw-cta sw-continue"
                  onClick={() => {
                    void mixer()?.resume();
                    resume.current?.resume(g);
                    resume.current = undefined;
                    update();
                  }}
                >
                  <Icon name="play" />
                  {L.resume}
                  {resume.current.state.unlocked > 0 && (
                    <>
                      <Icon name="key" />
                      {resume.current.state.unlocked}/{g.lockCount}
                    </>
                  )}
                </button>
              )}
              <div className="sw-select">
                {preview && <button
                  className="sw-round"
                  aria-label="Cambiar personaje"
                  onClick={() => urlPick({ hero: g.outfit.hero === "boy" ? "girl" : "boy" })}
                >
                  <Icon name="again" />
                </button>}
                {(!trip||!resume.current)&&<button className="sw-cta" onClick={play}>
                  <Icon name={resume.current ? "again" : "play"} />
                  {resume.current ? L.again : L.play}
                </button>}
                {preview && <button
                  className="sw-round"
                  aria-label="Cambiar armadura"
                  onClick={() => urlPick({ gear: g.outfit.gear("sword") ? "0" : "8" })}
                >
                  <Icon name="shield" />
                </button>}
              </div>
            </div></>
          )}
          {g.harbor?.device && (
            <Device
              g={g}
              pause={() => {
                cancelTouches();
                g.pause(true);
                update();
              }}
            />
          )}
          {p==="vault"&&!g.city?.above&&!g.city?.below&&!g.city?.panel&&g.level<=8&&!mapOpen&&<CompanyHud g={g} Mark={Icon} clear={cancelTouches}/>}
          {g.errands.open&&!g.suspended&&<ErrandPanel g={g} Mark={Icon}/>}
          {g.field?.open&&!g.suspended&&<FieldBoard g={g} r={g.field}/>}
          {g.seal && (
            <SealPanel
              g={g}
              pause={() => {
                cancelTouches();
                g.pause(true);
                update();
              }}
            />
          )}
          {p !== "seal" && p !== "device" && p !== "portal" && p !== "win" && p !== "lost" && p !== "pull" && (
            <>
              {g.field&&!g.vault?.foe&&!mapOpen&&!g.field.open&&
                <button className={"sw-round sw-field "+(g.ravine?"sw-nightguide":"sw-compass")} aria-label={g.field.cue}
                  data-piece={g.field.kind} data-near={g.field.near||undefined} data-packed={g.field.packed||undefined}
                  onClick={()=>{g.field?.guide(g);update()}}><Part r={g.field}/></button>}
              {g.castle?.foe&&g.castle.salvage>=3&&<button className="sw-snare" disabled={g.castle.blocked>0} onClick={()=>g.castle?.snare(g)}>⛓ Aturdir ×{Math.floor(g.castle.salvage/3)}</button>}
              {g.castle&&(!mapOpen||g.castle.reunion||g.castle.workshop)&&!g.castle.foe&&!g.castle.trade&&<CastleStory g={g}/>}
              {g.castle?.companion&&g.castle.aid&&!mapOpen&&!g.castle.trade&&
                <button className="sw-round sw-ally" onClick={()=>g.castle?.assist(g)} aria-label={names9[g.castle.companion]}>
                  <img src={"/hero/cast/"+visitors[g.castle.companion].face+".webp"} alt=""/>
                  <Icon name={g.castle.companion==="r"?"heart":"shield"}/>
                </button>}
              {g.dream?.canCall&&!mapOpen&&<button className="sw-round sw-ally sw-hope" data-alert={g.dream.seconds<10||undefined}
                aria-label={voices11.light} onClick={()=>g.dream?.answer(g)}>
                 <img src="/hero/cast/esperanza.webp" alt=""/><b>{g.dream.calls}</b>
              </button>}
              {!!g.river?.rescue&&!mapOpen&&<button className="sw-river-hand" disabled={g.river.elapsed<1.1} onClick={()=>g.river?.reachOut(g)}>
                <img alt="" src={"/hero/cast/"+(g.river.rescue===1?"esperanza":"mama")+".webp"}/>
                <span><strong>{g.river.rescue===1?"Esperanza":"Cristiana"}</strong>
                {g.river.rescue===1?"Tomar su mano":"Darle la mano"}</span><Icon name="touch"/>
              </button>}
              {g.ravine&&!g.river?.rescue&&!g.river?.surge&&!g.ravine.trade&&!g.castle?.workshop&&!g.castle?.reunion&&<>
                {g.ravine.atFire&&!g.dream?.scored&&!mapOpen&&(g.ravine.assisted||g.ravine.miss)&&
                 <button className="sw-nighttip" aria-label={g.ravine.goal} onClick={()=>{const v=g.ravine;if(v)v.learn(g,v.pick);update()}}><Icon name="touch"/></button>}
                {!g.field&&!mapOpen&&!g.ravine.atFire&&!(g.castle?.onWatch&&g.castle.advance<.76)&&g.ravine.charged&&<button className="sw-wordpower" aria-label={g.ravine.lastWord}
                  onClick={()=>{g.ravine?.invoke(g);update()}}><Icon name={g.ravine.power}/>{g.ravine.lastWord}</button>}
                <NightMap g={g} v={g.ravine} wide={mapOpen&&!g.ravine.foe} toggle={()=>setMapOpen(!mapOpen)}/>
                {!g.field&&!g.ravine.foe&&!mapOpen&&<button className="sw-round sw-nightguide" aria-label={g.castle?.listening?K.key:sealLines.hint}
                  data-light={g.ravine.atFire||undefined} onClick={()=>{g.ravine?.guide(g);update()}}>
                  <Icon name={g.castle?.listening?"key":g.ravine.atFire?"bulb":"walk"}/>
                </button>}
              </>}
              {g.ravine?.trade&&<div className="sw-terms">
                <strong>{g.dream&&g.ravine.trade.kind==='d'?'Señora Burbuja':names9[g.ravine.trade.kind]}{g.dream&&<span>{g.dream.offer}</span>}
                {g.river&&<span>{g.river.offer}</span>}{g.castle&&<span>{g.castle.offer}</span>}</strong>
                <button className="sw-round" aria-label="no" onClick={()=>{g.ravine?.bargain(g,false);update()}}><Icon name="close"/></button>
                <button className="sw-cta" disabled={g.ravine.coins<(g.dream?.price??visitors[g.ravine.trade.kind].cost)} aria-label="sí" onClick={()=>{g.ravine?.bargain(g,true);update()}}>
                  <Icon name={g.dream?.gift??visitors[g.ravine.trade.kind].icon}/>{g.dream?.trade?.kind==="d"?<><span>+7</span><i/></>:(g.dream?.price??visitors[g.ravine.trade.kind].cost)===0?<span>Gratis</span>:<><span>{g.dream?.price??visitors[g.ravine.trade.kind].cost}</span><i/></>}<Icon name="check"/>
                </button>
              </div>}
              {g.level===9&&g.battle&&<div className="sw-wounds">
              {([N.head,N.hand,N.foot] as const).map((word,i)=>g.wounds&(1<<i)?<button key={word} onClick={()=>g.audio.say(word)}>{word}</button>:null)}
              {g.promise&&<Icon name="shield"/>}
              </div>}
              {g.vault && !g.city && !g.ravine && !modal && !g.fair?.trial && !g.fair?.flight && (
                <DungeonMap g={g} v={g.vault} wide={mapOpen && !g.vault.foe} toggle={() => setMapOpen(!mapOpen)} />
              )}
              {g.onRoad && (
                <svg className="sw-route" viewBox="0 0 72 114" aria-hidden="true">
                  <path
                    d="M36 104 C38 87 4 88 24 69 S65 57 48 42 S12 23 36 9"
                    stroke="#031225"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    id="sw-way"
                    d="M36 104 C38 87 4 88 24 69 S65 57 48 42 S12 23 36 9"
                    stroke="#ffc772"
                    strokeWidth="2.8"
                    fill="none"
                    strokeLinecap="round"
                  />
                  {[
                    [36, 104],
                    [24, 69],
                    [48, 42],
                    [36, 9],
                  ].map(([x, y], i) => (
                    <rect
                      key={i}
                      x={x - 4}
                      y={y - 4}
                      width="8"
                      height="8"
                      transform={`rotate(45 ${x} ${y})`}
                      stroke="#ffda90"
                      strokeWidth="2"
                      fill={g.round > i ? "#4dffe9" : "#18213b"}
                    />
                  ))}
                  <circle
                    id="sw-location"
                    cx="36"
                    cy="104"
                    r="6"
                    fill="#4ffbff"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                </svg>
              )}
              <div className="sw-top">
                {p !== "door" && (
                  <div className="sw-health" aria-label={String(g.hp)}>
                    {g.battle&&g.stars===3&&!g.spentLight&&<span className="sw-safestar" aria-label="Último corazón protegido"><Icon name="star"/></span>}
                    {g.pendant&&!g.fair?.trial&&<i className="sw-pendant"><Icon name="diamond"/></i>}
                    {Array.from({ length: g.skills.lives + Number(g.bonus) }, (_, i) => (
                      <img key={i} className={i < g.hp ? "" : "sw-empty"} src="/hero/art/e-heart.webp" />
                    ))}
                  </div>
                )}
                {g.dream?<Watch v={g.dream}/>:g.vault && (
                  <div className="sw-journey" aria-label={g.vault.count+"/"+g.vault.need}>
                    {g.river?<span className="sw-faith">Fe {g.river.faith}/4{g.river.ward&&<Icon name="shield"/>}</span>:g.company.ward||g.vault.route?.ward||g.ravine?.ward?<span className="sw-pendant" aria-label="Protección"><Icon name="shield"/></span>:<Icon name="walk" />}
                    {Array.from({length:g.vault.need},(_,i)=><b key={i} data-done={i<g.vault!.count||undefined}/>)}
                  </div>
                )}
                {g.vault?.foe && <div className="sw-foe-life sw-life" role="meter" aria-label={L.hit}
                  aria-valuemin={0} aria-valuemax={g.vault.max} aria-valuenow={g.vault.life}>
                  <i style={{width:100*g.vault.life/g.vault.max+"%"}}/><Icon name="blade"/>
                </div>}
                {g.battle && (g.level>=5||trip&&trip.chapter>1?<div className="sw-lord" data-rage={g.dragon<=50||undefined}>
                  <div className="sw-lord-name"><i/>{trip&&g.level!==12?foes[trip.chapter]:g.level===12?"Apolión · "+["","I","II","III"][g.tide]:g.level===11?"Caballero del Sueño":g.level===10?"Gigante Desesperación":g.level===8?"Gusano de arena":g.level===7?"Lobo del valle":g.level===6?"Quimera":"Apolión"}{g.level>=6&&g.feathers>0&&<span><Icon name={g.level>=8?"diamond":g.level===7?"flame":"plume"}/>{g.feathers}</span>}<i/></div>
                  <div className="sw-life"><i style={{width:g.dragon+"%"}}/></div>
                </div>:<div className="sw-life"><i style={{width:g.dragon+"%"}}/></div>)}
                {!mapOpen&&<ErrandButton g={g} Mark={Icon} clear={cancelTouches}/>}
                <button
                  className="sw-round sw-pause"
                  aria-label={L.pause}
                  onClick={() => {
                    cancelTouches();
                    g.pause(true);
                    update();
                  }}
                >
                  <Icon name="pause" />
                </button>
              </div>
              {g.vault?.earned && g.text === P.earned && (
                <div className="sw-key-prize">
                  <Icon name="key" />
                </div>
              )}
              {g.foundScroll && p === "fight" && (
                <button
                  className="sw-round sw-read"
                  aria-label={L.scroll}
                  onClick={() => {
                    cancelTouches();
                    g.pause(true);
                    g.audio.say(g.pack.scripture.verse);
                    update();
                  }}
                >
                  <Icon name="scroll" />
                </button>
              )}
              {g.moving && !g.fair?.flight && !modal && !mapOpen && (g.vault || p === "fight") && (
                <i className="sw-aim" aria-hidden="true" />
              )}
              {(g.feedback?.kind==="loss"||g.trip?.chapter===1&&g.hurt>0)&&!modal && <div aria-hidden="true" className="sw-hurt" />}
              {g.feedback && !modal && (
                <div aria-hidden="true" key={g.feedback.id} className={"sw-pop sw-pop-" + g.feedback.kind}>
                  {g.feedback.kind==="ally"?<><img src={"/hero/cast/"+g.company.ally+".webp"} alt=""/><Icon name="blade"/>−{g.feedback.amount}</>:g.feedback.kind==="coin"?<><span className="sw-wallet"><i/>+{g.feedback.amount}</span></>:g.feedback.kind==="pearl"?<><Icon name="diamond"/>+3<Icon name="shield"/></>:g.feedback.kind==="rescue"?<><Icon name="star"/><Icon name="shield"/><Icon name="heart"/></>:
                   g.feedback.kind==="star"?<>{!!g.feedback.amount&&<img src="/hero/art/e-heart.webp" alt=""/>}<Icon name="star"/>{g.stars}/3{g.stars===3&&<Icon name="shield"/>}</>:
                   g.level===6&&g.feedback.kind==="heart"&&g.text===story.reinforce?<><Icon name="plume"/> + <Icon name="shield"/></>:g.feedback.kind==="loss"?<><img src="/hero/art/e-heart.webp" alt=""/>−1</>:g.feedback.kind === "heart" ? (
                    <>
                      <img src="/hero/art/e-heart.webp" alt="" />
                      {g.feedback.amount ? "+1" : <Icon name="check" />}
                    </>
                  ) : g.feedback.kind === "hit" ? (
                    <>{g.level===6&&g.attack==="gale"&&g.feathers>0&&<Icon name="plume"/>}{"−"+g.feedback.amount}</>
                  ) : (
                    <>
                      <Icon name="shield" />
                      <Icon name={g.feedback.kind === "block" ? "check" : "close"} />
                    </>
                  )}
                </div>
              )}
              {g.fair?.trial&&(
                <div className="sw-tale">
                  <button className="sw-speech" aria-label={g.fair.trial.cue.line} onClick={()=>g.repeat()} key={g.fair.trial.step}>
                    <img src={"/hero/cast/"+g.fair.trial.cue.speaker+".webp"} alt=""/>
                    {!g.fair.trial.ready&&<strong>{g.fair.trial.cue.line}</strong>}
                    <Icon name="voice"/>
                  </button>
                  {g.fair.trial.ready&&<button className="sw-cta sw-run" aria-label={F.flee} onClick={()=>g.strike()}><Icon name="walk"/>{F.flee}</button>}
                </div>
              )}
              {g.pendantFlash>0&&g.phase==="fight"&&<div className="sw-saved"><img alt="" src="/hero/cast/fiel.webp"/><Icon name="shield"/></div>}
              {!g.fair?.trial&&!g.castle?.workshop&&!modal && !g.vision && g.text && (!warningEnded||g.isPraise(g.text)) && (
                <button
                  className={
                    "sw-cue " +
                    (p === "fight"
                      ? g.counter || prompt === "check"
                        ? "sw-rest"
                        : "sw-" + g.attack
                      : g.vault?.foe
                        ? prompt === "shield" || prompt === "jump"
                          ? "sw-fire"
                          : "sw-rest"
                        : "")
                  }
                  onClick={() => g.repeat()}
                  key={g.text}
                >
                  {p === "hunt" && g.miss >= 0 && <Icon name="again" />}
                  {p === "hunt" && g.miss < 0 && !lessonPic && (g.tapPhase || g.text === L.break) && (
                    <Icon name="touch" />
                  )}
                  {face&&<img className="sw-byline" src={"/hero/cast/"+face+".webp"} alt=""/>}
                  {g.field&&!g.vault?.foe&&g.text===g.field.cue?<Part r={g.field}/>:g.delivery ||
                  (!g.harbor && g.vault?.carrying && !g.vault.foe && !breakable(g.vault.close)) ? (
                    <>
                      <span className="sw-carry" style={picStyle(g.task.word.emoji, 32)} />
                      {g.delivery && <Icon name="deliver" />}
                      {g.delivery && g.harbor && <Icon name={g.harbor.mission.icon}/>}
                    </>
                  ) : (
                    (p === "fight" || p === "trail" || p === "vault") && (
                      <Icon
                        name={g.fair&&!g.fair.foe?(g.fair.active>=0?"touch":g.fair.close?g.fair.icon(g.fair.close.kind):"talk"):g.hollow&&!g.hollow.foe?(g.hollow.close?g.hollow.icon(g.hollow.close.kind):g.hollow.guided?g.hollow.mission.icon:"flame"):g.harbor?.hill&&g.harbor.close&&!g.harbor.foe&&"JYZ".includes(g.harbor.close.kind)?g.actionIcon!:
                            g.harbor && !g.harbor.foe && (!g.harbor.close||g.harbor.close.kind===g.harbor.objective)
                            ? g.harbor.mission.icon : prompt === "shield" && g.text === L.block && g.defending ? "check" : prompt}
                      />
                    )
                  )}
                  {g.ravine?.atFire&&!g.ravine.foe&&g.text===g.ravine.board?.word.es&&!g.ravine.assisted&&!g.ravine.miss?<Listening/>:g.fair?.currentWord&&g.text===g.fair.currentWord&&!g.fair.foe&&!g.fair.miss&&!g.fair.assisted?<Listening/>:g.text}
                  {(p === "fight" || g.vault?.foe) && <span id="sw-timing" aria-hidden="true" />}
                  <Icon name={g.speaker==="burbuja"||g.text===voices11.rest?"bell":"voice"} />
                </button>
              )}
              {p === "hunt" && lessonPic && (
                <div className="sw-preview">
                  {lessonPic}
                  <Listening />
                </div>
              )}
              {p === "hunt" && (
                <div className="sw-access" role="group" aria-label={L.break}>
                  {g.clue.choices.map((w, i) => (
                    <button
                      key={w.id}
                      aria-label={w.es}
                      onClick={() =>
                        g.route({
                          x: boxX[i],
                          z: boxZ[g.round] + 1.24,
                          box: i,
                        })
                      }
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
              {g.moving && !g.river?.rescue && !g.fair?.flight && (
                <>
                  <div className="sw-stick" onPointerDown={(e) => start(e, "stick")} {...handlers}>
                    <i />
                    <i />
                    <i />
                    <i />
                    <span ref={stick} />
                  </div>
                  {g.vault && !g.vault.foe && (
                    <div className="sw-turn">
                      {[-1, 1].map((u) => (
                        <button
                          key={u}
                          className="sw-round"
                          aria-label={u < 0 ? "Izquierda" : "Derecha"}
                          onClick={() => g.vault?.turn((u * Math.PI) / 2, 0, g)}
                        >
                          <svg viewBox="0 0 24 24">
                            <path fill="currentColor" d={u < 0 ? "M18 3 6 12 18 21Z" : "M6 3 18 12 6 21Z"} />
                          </svg>
                        </button>
                      ))}
                    </div>
                  )}
                  {!g.field&&g.fair?.mechanism&&!g.fair.flight&&!g.fair.foe&&!mapOpen&&(
                    <div className="sw-gears">
                      {(g.fair.active===1?g.fair.rails:g.fair.wind).map((n,i)=>{
                        const v=g.fair!,rail=v.active===1;
                        return <button key={i} data-aligned={n===(rail?i:0)||undefined} aria-label={lines.turn+" "+(i+1)}
                         onClick={()=>v.select(g,v.tools.find(m=>stops.indexOf(m.kind)%3===i)!)}>
                          <b style={{transform:rail?undefined:"rotate("+n*120+"deg)"}}>{rail?n+1:"↑"}</b><small>{rail?i+1:"↑"}</small>
                        </button>
                      })}
                    </div>
                  )}
                  {!g.field && g.harbor && !g.fair?.flight && !g.harbor.foe && (g.fair?g.fair.compass:!g.harbor.close) && !mapOpen && (
                    <button
                      className="sw-round sw-compass"
                      data-beacon={(g.harbor.tower||g.harbor.pass) && !g.harbor.stage && !g.harbor.target.length || undefined}
                      aria-label={g.fair?sealLines.hint:g.harbor.mission.label}
                      data-target={g.harbor.mission.mark.kind}
                      data-prize={g.harbor.mission.prize}
                      onClick={() => {
                        const v = g.harbor;
                        if(g.fair){g.fair.guide(g);update();return;}
                        if (v && !v.reveal && v.travel(v.mission.mark)) update();
                      }}
                    >
                      <span id={g.fair||g.hollow&&!g.hollow.guided?undefined:"sw-compass"}>
                        <Icon name={g.fair||g.hollow&&!g.hollow.guided?"bulb":"jump"} />
                      </span>
                    </button>
                  )}
                  {p === "trail" && (
                    <button
                      className={"sw-round sw-next" + (prompt === "walk" ? " sw-expect" : "")}
                      aria-label={L.follow}
                      onClick={() => g.advance()}
                    >
                      <Icon name="walk" />
                    </button>
                  )}
                  {actionIcon && (
                    <button
                      className={
                        "sw-round sw-strike " +
                        (p === "finish" ||
                        g.obstacle === "strike" ||
                        (g.field?.near&&!g.vault?.foe) ||
                        (g.vault &&
                          (g.vault.foe ||
                            (g.vault.close && (!breakable(g.vault.close) || prompt === "blade"))) &&
                          prompt !== "shield" &&
                          prompt !== "jump") ||
                        (p === "fight" && prompt === "blade" && !g.crossedWings)
                          ? "sw-hot"
                          : "")
                      }
                      aria-label={actionIcon === "blade" ? L.hit : actionIcon==="deliver"&&g.field?g.field.cue:g.text}
                      onPointerDown={(e) => start(e, "attack")}
                      {...handlers}
                      onClick={(e) => {
                        if (e.detail === 0) g.strike();
                      }}
                    >
                      <Icon name={actionIcon} />
                      {p==="fight"&&g.company.ready&&!g.vision&&<img className="sw-pledge" data-lit={g.counter>0||undefined}
                        alt="Apoyo en el contraataque" src={"/hero/cast/"+g.company.ally+".webp"}/>}
                      {(g.vault?.foe||p==="fight")&&<svg className="sw-window" viewBox="0 0 100 100" aria-hidden="true">
                        <circle id="sw-opening" cx="50" cy="50" r="46" pathLength="100" strokeDasharray="100" strokeDashoffset="100"/>
                      </svg>}
                      {g.crossedWings&&<span className="sw-crossed"><Icon name="close"/></span>}
                    </button>
                  )}
                  {(p === "fight" || p === "trail" || p === "vault") && (
                    <>
                      <button
                        className={
                          "sw-round sw-guard" +
                          (p === "fight" && g.blocks === 0
                            ? " sw-spent"
                            : g.defending
                              ? " sw-held"
                              : !warningEnded && prompt === "shield"
                                ? " sw-expect"
                                : "")
                        }
                        aria-pressed={g.defending}
                        aria-label={L.block}
                        onPointerDown={(e) => start(e, "guard")}
                        {...handlers}
                      >
                        <Icon name="shield" />
                        {p === "fight" && <small>{g.blocks}</small>}
                      </button>
                      <button
                        className={
                          "sw-round sw-skip" + (!warningEnded&&["dodge", "jump", "duck"].includes(prompt) ? " sw-expect" : "")
                        }
                        aria-label={
                          p !== "fight" || prompt === "jump" ? L.jump : prompt === "duck" ? L.duck : L.run
                        }
                        onClick={() =>
                          g.evade(
                            p === "vault" || p === "trail" || prompt === "jump"
                              ? "up"
                              : prompt === "duck"
                                ? "down"
                                : g.x > 0
                                  ? "left"
                                  : "right",
                          )
                        }
                      >
                        <Icon
                          name={
                            p === "vault" || p === "trail"
                              ? "jump"
                              : prompt === "jump" || prompt === "duck"
                                ? prompt
                                : "dodge"
                          }
                        />
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}
          {modal && (
            <section data-talk={g.harbor?.talking||undefined} className={"sw-panel " + (g.puzzle ? "sw-task" : p === "door" ? "sw-locks" : "sw-paper")}>
              {g.puzzle ? (
                <>
                  <div className="sw-task-title">
                    {g.harbor?.talking?<img className="sw-cast" alt="" src={"/hero/cast/"+g.harbor.speaker+".webp"}/>:<Icon name={p === "challenge" ? "blade" : g.harbor ? g.harbor.mission.icon : p === "fetch" ? "chest" : "key"} />}
                    {g.instruction}
                  </div>
                  <button className="sw-word" onClick={() => g.repeat()}>
                    <Icon name="voice" />
                    {g.clue.word.es}
                    {lessonPic&&<span className="sw-study">{lessonPic}</span>}
                  </button>
                </>
              ) : p === "door" ? (
                <>
                  <div className="sw-count">
                    {Array.from({ length: g.lockCount }, (_, i) => (
                      <i key={i} className={i < g.unlocked ? "lit" : ""} />
                    ))}
                    <span>
                      <Icon name="shield" />
                      {Math.max(0, g.tries)}
                    </span>
                  </div>
                  <button className="sw-word" onClick={() => g.repeat()}>
                    <Icon name="voice" />
                    {g.clue.word.es}
                    {lessonPic&&<span className="sw-study">{lessonPic}</span>}
                  </button>
                </>
              ) : (
                <>
                  <button className="sw-caption" onClick={() => g.repeat()}>
                    <Icon name="voice" />
                    {p === "question" ? P.missing : p === "scroll" ? P.found : g.pack.scripture.reference}
                  </button>
                  <p>{p === "question" ? g.pack.scripture.missing : g.pack.scripture.verse}</p>
                  {p !== "retry" && <small>{g.pack.scripture.reference}</small>}
                </>
              )}
              {p === "scroll" && (
                <button className="sw-cta" disabled={g.listening} onClick={play}>
                  {g.listening ? (
                    <Listening />
                  ) : (
                    <>
                      <Icon name="play" />
                      {L.go}
                    </>
                  )}
                </button>
              )}
              {(g.puzzle || p === "question" || p === "door") && (
                <div className="sw-options" data-wait={(g.picked < 0 && !g.choosing) || undefined}>
                  {(lessonPic||g.listening) && g.picked < 0 && <Listening />}
                  {g.options.map((w, i) => (
                    <button
                      key={w.id}
                      aria-label={w.es}
                      disabled={!g.choosing}
                      className={i === g.miss ? "sw-good" : i === g.picked ? "sw-bad" : ""}
                      onClick={() => {
                        g.choose(i);
                        update();
                      }}
                    >
                      <span
                        style={{
                          backgroundImage: picStyle(w.emoji, 128).backgroundImage as string,
                        }}
                      />
                      {g.picked >= 0 && (i === g.miss || i === g.picked) && (
                        <Icon name={i === g.miss ? "check" : "close"} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {g.interrupted && !g.hidden && (
            <button
              className="sw-round sw-audio"
              aria-label={L.listen}
              onClick={() =>
                void mixer()
                  ?.resume()
                  .catch(() => {})
              }
            >
              <Icon name="voice" />
            </button>
          )}
          {(g.paused || p === "win" || p === "lost") && (
            <section className={"sw-result " + (g.paused ? "sw-paused" : p==="win"?"sw-won":"")}>
              {p==="win"&&<div className="sw-celebration" aria-hidden="true">
                {Array.from({length:24},(_,i)=><i key={i} style={{left:(i*37%99)+"%",animationDelay:(i%8)*.11+"s"}}/>)}
                <div className="sw-medal"><Icon name={emblems[g.level-1]}/><b>{trip?.chapter??["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"][g.level-1]}</b></div>
              </div>}
              {g.paused && <button type="button" data-power-mode="" className="sw-detail" aria-pressed={economy}
                onClick={()=>{chooseEconomy(!economy);update()}}>
                <span>Modo ligero</span><small>{economy?"Activo · 30 fps":"Automático"}</small><i/>
              </button>}
              {g.paused && g.foundScroll && p === "fight" ? (
                <button className="sw-reading" onClick={() => g.audio.say(g.pack.scripture.verse)}>
                  <strong>
                    <Icon name="voice" /> {g.pack.scripture.reference}
                  </strong>
                  {g.pack.scripture.verse}
                </button>
              ) : (
                <h1>{g.paused ? L.pause : trip&&p==="lost"?(trip.chapter===20?"Vuelve al río":"Vuelve a jugar una partida"):g.text}{!g.paused&&p==="win"&&g.level===12&&<small>{R.crown} · {trip?"20/20":"12/12"}</small>}</h1>
              )}
              <div className="sw-select">
                <button className="sw-round" aria-label={L.leave} onClick={() => location.assign("/")}>
                  <Icon name="exit" />
                </button>
                <button
                  hidden={!!trip&&p==="win"}
                  style={trip&&p==="win"?{display:"none"}:undefined}
                  className={p==="win"&&g.level<12?"sw-round sw-replay":"sw-cta"}
                  aria-label={g.paused?L.go:L.again}
                  disabled={g.lostContext}
                  onClick={() => {
                    if (g.paused) {
                      g.pause(false);
                      update();
                    } else play();
                  }}
                >
                  <Icon name={g.paused ? "play" : "again"} />
                  {g.paused ? L.go : trip&&p==="lost"?"Regresar":p==="win"&&g.level<12 ? null : L.again}
                </button>
                {trip&&p==="win"&&<button className="sw-cta sw-advance" onClick={()=>{g.checkpoint?.();location.reload()}}>{trip.flags.promenade?"Entrar a la ciudad":"Viajar"} →</button>}
                {!trip&&p === "win" && g.level < 12 && (
                  <button
                    className="sw-cta sw-advance"
                    aria-label={lines.next}
                    onClick={() =>
                      urlPick({
                        level: String(g.level + 1),
                        verse: chapterVerse(g.level + 1, null)!,
                      })
                    }
                  >
                    {lines.next.slice(0,-1)}
                    <Icon name="play" />
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
