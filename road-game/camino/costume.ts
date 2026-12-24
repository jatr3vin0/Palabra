import {world} from './art.ts'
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
/** Where the hero was drawn last, in canvas pixels: scene changes open and close around the player. */
export const heroSpot={x:0,y:0,k:1}
export function robe(c:CanvasRenderingContext2D,s:any,back=false){
 const spot=c.getTransform();heroSpot.x=spot.e;heroSpot.y=spot.f;heroSpot.k=Math.abs(spot.d)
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
