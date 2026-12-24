import {world,avatar} from './art.ts'
// The sprite renderer is bundled by build.mjs directly from the supplied fit study.
declare function costume(view:string,grounded:boolean,running:boolean,dir:number,pose:number|undefined,ctx:CanvasRenderingContext2D,time:number,tier:number,velocity:number):void;
declare function loadPilgrim(source:unknown):Promise<void>;
export let dressed=false,visualTier=0;
export function outfitMenu(id:number){
 const menu=document.querySelector<HTMLSelectElement>('#helmet')!;
 menu.hidden=id<13;
 if(menu.hidden){loadPilgrim(JSON.parse(document.getElementById("sheets")!.textContent!)).then(()=>{dressed=true}).catch(()=>{});return}
 for(let j=1;j<=8;j++)menu.add(new Option('Casco '+j,String(j)));
 menu.onchange=()=>{visualTier=+menu.value};
 loadPilgrim(JSON.parse(document.getElementById('sheets')!.textContent!)).then(()=>{dressed=true}).catch(()=>{menu.hidden=true})
}
/** The app's own painted hero (all six armor pieces, boy or girl): when it is there it draws every road's hero. False = still loading. */
export const dress:{paint:null|((c:CanvasRenderingContext2D,p:{view:'side'|'act'|'rear'|'front',f:number},t:number)=>boolean)}={paint:null}
/** Paints it. While the picture is still on its way nothing is drawn: a hero who changes his face is worse than one who appears. After 4 s the drawn hero steps in. */
let waiting=0
function paint(c:CanvasRenderingContext2D,p:{view:'side'|'act'|'rear'|'front',f:number},t:number){
 if(!dress.paint)return false
 c.save();c.scale(.75,.75);const ok=dress.paint(c,p,t);c.restore()
 if(ok){waiting=0;return true}
 const now=Date.now();waiting||=now
 if(now-waiting<4000)return true
 dress.paint=null;return false
}
const RUNS={side:[0,2,3,6,5,7],rear:[0,6,3,1],front:[0,1,3,4,5,6]}
/** The pose that tells what the hero is doing right now (cells 16 and up are the action sheet). */
function action(s:any):number|undefined{
 const last=s.echoes?.at(-1)
 if(s.done)return 26
 if(s.delay>.75)return 29
 if(s.projectile)return 21
 if(s.pushed)return 22
 if(s.hold||s.tugging)return 23
 if(s.ladder&&!s.lift)return 24+Math.floor(s.clock*5)%2
 if(s.bow)return 31
 if(last&&s.clock-last.time<.34&&s.ground){
  if(['take','dig','fill','harvest'].includes(last.action))return s.clock-last.time<.15?16:17
  if(['serve','bird','light','unlock','stamp'].includes(last.action))return 21
  if(last.action==='rescue')return 18
 }
}
/** Called once when a road starts. */
export function wear(p:typeof dress.paint){dress.paint=p;waiting=0;avatar.paint=p?(c,t)=>paint(c,{view:'side',f:RUNS.side[Math.floor(t*9.9)%6]},t):null}
/** The two 3D roads: the hero stands in the scene, seen from behind. `k` = canvas pixels for one unit of the scene. */
export function rearHero(c:CanvasRenderingContext2D,s:any,x:number,y:number,k:number,t:number,wet:boolean){
 if(!dress.paint)return false
 c.save();c.translate(x,y);c.scale(k*.0168,k*.0168)
 const v=c.getTransform();heroSpot.x=v.e;heroSpot.y=v.f;heroSpot.k=Math.abs(v.d)
 if(s.slide<=0&&s.spin>0)c.scale(Math.cos(s.spin*12),1)
 const up=s.y>.1,f=s.done?15:s.slide>0?9:up?((s.v??0)>4?10:(s.v??0)>-3?11:12):wet?8:RUNS.rear[Math.floor(t*6.6)%4]
 const ok=paint(c,{view:'rear',f},t)
 // Dye carried on the back (red or yellow): part of the task, so it must be seen.
 const dye=s.dye>0||s.carry==='paint'?'#d8232f':s.carry==='yellow'?'#ffcf1f':''
 if(ok&&dye&&s.slide<=0){c.fillStyle='#2b1a24';c.beginPath();c.roundRect(-19,-73,38,31,11);c.fill();c.fillStyle=dye;c.beginPath();c.roundRect(-16,-70,32,25,9);c.fill();c.fillStyle='#ffffff55';c.beginPath();c.roundRect(-12,-67,24,6,3);c.fill()}
 c.restore();return ok
}
/** Where the hero was drawn last, in canvas pixels: scene changes open and close around the player. */
export const heroSpot={x:0,y:0,k:1}
export function robe(c:CanvasRenderingContext2D,s:any,back=false){
 const spot=c.getTransform();heroSpot.x=spot.e;heroSpot.y=spot.f;heroSpot.k=Math.abs(spot.d)
 if(dress.paint){
  const view=s.front?'front':back?'rear':'side',ground=back?!s.y:s.ground,run=!s.rafting&&(back||Math.abs(s.vx)>.12),v=-s.v*40,pose=view==='side'?action(s):view==='rear'&&s.done?15:undefined,frames=RUNS[view]
  const f=pose??(view==='front'||(ground&&run)?frames[Math.floor(s.clock*frames.length*1.65)%frames.length]:!ground?(v<-160?10:v<130?11:12):8)
  if(paint(c,f>=16?{view:'act',f:f-16}:{view,f},s.clock))return true
 }
 const sprite=s.hero?.sprite;
 if(sprite?.naturalWidth&&!back){const w=108*sprite.naturalWidth/sprite.naturalHeight;c.save();c.rotate(.038*Math.sin(s.clock*12));c.drawImage(sprite,-w/2,-108+2*Math.cos(s.clock*14),w,108);c.restore();return true}
 if(world('model',c,'pilgrim',s.clock,{...s,tier:visualTier,back}))return true
 if(s.hero?.gender==="girl"){c.save();c.fillStyle="#392434";for(let i=0;i<7;i++){c.beginPath();c.arc(-18-i*2,-81+i*7+3*Math.sin(s.clock*9+i*.4),6,0,Math.PI*2);c.fill()}c.restore();return false}
 if(!dressed||s.level===0)return false;
 const last=s.echoes?.at(-1);
 let pose:number|undefined;
 if(!back){
  if(s.done)pose=26;
  else if(s.delay>.75)pose=29;
  else if(s.projectile)pose=21;
  else if(s.pushed)pose=22;
  else if(s.hold||s.tugging)pose=23;
  else if(s.ladder&&!s.lift)pose=24+Math.floor(s.clock*5)%2;
  else if(s.bow)pose=31;
  else if(last&&s.clock-last.time<.34&&s.ground){
   if(['take','dig','fill','harvest'].includes(last.action))pose=s.clock-last.time<.15?16:17;
   if(['serve','bird','light','unlock','stamp'].includes(last.action))pose=21;
   if(last.action==='rescue')pose=18
  }
 }
 costume(s.front?'front':back?'rear':'side',back?!s.y:s.ground,!s.rafting&&(back||Math.abs(s.vx)>.12),1,pose,c,s.clock,visualTier,-s.v*40);
 return true
}
