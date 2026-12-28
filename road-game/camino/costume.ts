import {world,avatar,SIZE,TALL} from './art.ts'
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
/** One drawing of the hero. `wave`: seconds since the arm went up (the open hand swings). */
export type Pose={view:'side'|'act'|'rear'|'front',f:number,wave?:number,/** the big painting of him standing still (chapter cards) */stand?:boolean}
/** The app's own painted hero (all six armor pieces, boy or girl): when it is there it draws every road's hero. False = still loading. */
export const dress:{paint:null|((c:CanvasRenderingContext2D,p:Pose,t:number)=>boolean)}={paint:null}
/** Paints it. While the picture is still on its way nothing is drawn: a hero who changes his face is worse than one who appears. The old drawn figure never steps in (it did after 4 s on a slow phone, and stayed for the whole road). */
/** Only what is really there: false when the drawing is not loaded (the caller then paints him as he was). */
const drawn=(c:CanvasRenderingContext2D,p:Pose,t:number)=>{if(!dress.paint)return false;c.save();c.scale(SIZE,SIZE);const ok=dress.paint(c,p,t);c.restore();return ok}
function paint(c:CanvasRenderingContext2D,p:Pose,t:number){
 if(!dress.paint)return false
 c.save();c.scale(SIZE,SIZE);const ok=dress.paint(c,p,t);c.restore()
 return ok||true
}
/**
 * A SPIN IS A REAL TURN. Before, the picture was squeezed flat and back ("like a piece of paper spinning"). Now four drawings follow each
 * other: back, right side, front, left side, arms out, and a whirlwind stands around him: its far half behind him, its near half before him.
 * `spin` = seconds left, `back` = the scene sees his back. All spins of all roads go through here.
 */
const TURN=[{view:'rear',f:12},{view:'act',f:4},{view:'front',f:0},{view:'act',f:4}] as const,TURNS=20
let spun=0,spinEnd=0
function twirl(c:CanvasRenderingContext2D,spin:number,back:boolean,t:number){
 if(gesture.grip)gesture.shown++
 const a=spin*TURNS/(Math.PI/2)+(back?0:1)+.5,side=((Math.floor(a)%4)+4)%4,lean=Math.cos((a-Math.floor(a)-.5)*Math.PI/2)
 if(Math.abs(t-spinEnd)>.12)spun=t // a new spin: the wind grows from the ground
 spinEnd=t
 const power=Math.min(1,(t-spun)*7+.25)*Math.min(1,spin*6+.15)
 whirl(c,t,power,false)
 c.save();c.translate(0,-4*Math.abs(Math.sin(spin*TURNS)));c.scale((side===3?-1:1)*(.74+.26*lean),1);const ok=paint(c,TURN[side],t);c.restore()
 whirl(c,t,power,true)
 return ok
}
/** The whirlwind, in the hero's own units (feet at 0,0). Bands of wind on a funnel, wide at the top, each running round at its own speed, with dust at the foot and leaves flying round. */
export function whirl(c:CanvasRenderingContext2D,t:number,power:number,near:boolean){
 if(power<=0)return
 const from=near?0:Math.PI,reach=(q:number)=>(20+58*Math.pow(q,.8))*(.55+.45*power),sway=(q:number)=>Math.sin(t*15+q*5)*9*q,alpha=c.globalAlpha
 c.save();c.lineCap='round'
 // the body of the wind: a pale veil, so he is seen inside it
 const veil=c.createLinearGradient(-70,0,70,0);veil.addColorStop(0,'#fff6e000');veil.addColorStop(.16,'#fff6e07a');veil.addColorStop(.42,'#fff6e01c');veil.addColorStop(.6,'#fff6e01c');veil.addColorStop(.86,'#e9cfa288');veil.addColorStop(1,'#e9cfa200')
 if(!near){c.globalAlpha=alpha*power;c.fillStyle=veil;c.beginPath();for(let i=0;i<=8;i++){const q=i/8;c.lineTo(sway(q)-reach(q),2-q*132)}for(let i=8;i>=0;i--){const q=i/8;c.lineTo(sway(q)+reach(q),2-q*132)}c.fill()}
 for(let i=0;i<9;i++){
  const q=i/8,r=reach(q),y=2-q*132,x=sway(q),speed=t*(19-q*5)+i*2.1,long=1.15+.5*Math.sin(i*2.7)
  for(const [wide,color,shift] of [[10.5-q*2,'#b98d58',0],[6-q,'#fff8ea',.16]] as const){
   const a=((speed+shift)%6.283+6.283)%6.283
   // two streaks opposite each other on every band; each half of the funnel draws only the part that is on its side
   for(const o of [0,Math.PI])for(const turn of [-6.283,0,6.283]){
    const b=Math.max(from,a+o+turn),e=Math.min(from+Math.PI,a+o+turn+long);if(e<=b)continue
    c.globalAlpha=alpha*power*(near?(i>4&&i<8?.42:.8):.72);c.strokeStyle=color;c.lineWidth=wide;c.beginPath();c.ellipse(x,y,r,r*.24,0,b,e);c.stroke()
   }
  }
 }
 // leaves and pebbles go round with it
 for(let i=0;i<8;i++){
  const a=(t*(13+i%3*2)+i*.785)%6.283;if((a<Math.PI)!==near)continue
  const q=.12+((i*.37)%1)*.86,r=reach(q)*1.13,x=sway(q)+Math.cos(a)*r,y=2-q*132+Math.sin(a)*r*.24
  c.globalAlpha=alpha*power;c.fillStyle=i%3?i%2?'#7fae4f':'#e0933e':'#8d6a48';c.save();c.translate(x,y);c.rotate(a*2+i);c.beginPath();c.ellipse(0,0,i%3?5.4:3.2,i%3?2.4:2.8,0,0,6.283);c.fill();c.restore()
 }
 // dust thrown up at his feet
 for(let i=0;i<7;i++){
  const g=(t*3.1+i*.37)%1,d=i%2?1:-1;if((i%3===0)===near)continue
  c.globalAlpha=alpha*power*(1-g)*.6;c.fillStyle='#e9d3ac';c.beginPath();c.arc(d*(22+g*52+i*3),-2-g*17,5+g*10,0,6.283);c.fill()
 }
 c.restore()
}
/**
 * THE BUTTON AND THE BODY. Whatever picture is on the Action button, he does it, on every road and in every big challenge, also when nothing is near:
 * a button that shows a hand waving and a hero who just runs on feels broken (owner, 25 Dec: "I don't see the avatar waving"; on the roads seen from behind no action had a drawing at all).
 * The host calls gesturing() when Action is pressed (and when a greeting made by jumping comes out right); every painter of the hero goes through gesturePose().
 */
/** `pressed` counts the presses, `shown` the pictures in which one was seen (the inspector compares them). */
export const gesture={grip:'',age:9,side:1,shown:0,pressed:0}
const GESTURES:Record<string,{long?:number,holds?:boolean,pose:(age:number,back:boolean)=>Pose}>={
 '👋':{long:1.25,pose:age=>({view:'side',f:15,wave:age})},
 '🤝':{long:.8,pose:()=>({view:'act',f:5})},'🙇':{long:.8,pose:()=>({view:'act',f:15})},
 '🩹':{holds:true,pose:()=>({view:'act',f:0})},'⛏️':{pose:age=>({view:'act',f:age%.44<.2?0:1})},'🕹️':{holds:true,pose:()=>({view:'act',f:7})},
 '🫸':{holds:true,pose:()=>({view:'act',f:6})},'💥':{pose:()=>({view:'act',f:6})},'💡':{pose:()=>({view:'act',f:12})},'🐴':{pose:()=>({view:'act',f:3})},
 '⏬':{holds:true,pose:(_,back)=>back?{view:'rear',f:9}:{view:'side',f:9}},'🌀':{pose:()=>({view:'act',f:4})}
}
const REACH={pose:():Pose=>({view:'act',f:5})} // everything else is done with the hand: take, give, open, throw, pour, touch
const kindOf=(grip:string):typeof GESTURES[string]=>GESTURES[grip]??REACH
/** `side`: where the other one stands (-1 left, 1 right) when the road is seen from behind. */
export function gesturing(grip:string,side=0){gesture.grip=grip;gesture.age=0;gesture.pressed++;if(side)gesture.side=side}
/** Every step. It stays while the button is held, for what one does by holding. */
export function gestureStep(dt:number,held:boolean){
 if(!gesture.grip)return
 const kind=kindOf(gesture.grip)
 gesture.age=held&&kind.holds?Math.min(gesture.age+dt,.2):gesture.age+dt
 if(gesture.age>(kind.long??.5))gesture.grip=''
}
export const waving=()=>gesture.grip==='👋'
function gesturePose(back:boolean):Pose|undefined{
 if(!gesture.grip)return
 return kindOf(gesture.grip).pose(gesture.age,back)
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
export function wear(p:typeof dress.paint){dress.paint=p;avatar.paint=p?(c,t)=>paint(c,{view:'side',f:RUNS.side[Math.floor(t*9.9)%6]},t):null}
/** Dye carried on the back (red or yellow): part of the task, so it must be seen. */
function dyePack(c:CanvasRenderingContext2D,s:any){
 const dye=s.dye>0||s.carry==='paint'?'#d8232f':s.carry==='yellow'?'#ffcf1f':'';if(!dye)return
 c.fillStyle='#2b1a24';c.beginPath();c.roundRect(-19,-73,38,31,11);c.fill();c.fillStyle=dye;c.beginPath();c.roundRect(-16,-70,32,25,9);c.fill();c.fillStyle='#ffffff55';c.beginPath();c.roundRect(-12,-67,24,6,3);c.fill()
}
/** The two 3D roads: the hero stands in the scene, seen from behind. `k` = canvas pixels for one unit of the scene. */
export function rearHero(c:CanvasRenderingContext2D,s:any,x:number,y:number,k:number,t:number,wet:boolean){
 if(!dress.paint)return false
 c.save();c.translate(x,y);c.scale(k*.014,k*.014)
 const v=c.getTransform();heroSpot.x=v.e;heroSpot.y=v.f;heroSpot.k=Math.abs(v.d);heroSpot.long=Math.hypot(v.c,v.d)
 const up=s.y>.1,f=s.done?15:s.slide>0?9:up?((s.v??0)>4?10:(s.v??0)>-3?11:12):wet?8:RUNS.rear[Math.floor(t*6.6)%4]
 if(s.slide<=0&&s.spin>0&&!s.done){const ok=twirl(c,s.spin,true,t);c.restore();return ok}
 const said=s.done?undefined:gesturePose(true),own=s.slide>0||s.slam||wet&&s.dive>0 // sliding, diving and falling with all his weight have their own drawings
 if(said&&own)gesture.shown++;else if(said){c.save();c.scale(gesture.side,1);const ok=drawn(c,said,t);c.restore();if(ok){gesture.shown++;c.restore();return true}}
 const ok=paint(c,{view:'rear',f},t)
 if(ok&&s.slide<=0)dyePack(c,s)
 c.restore();return ok
}
/**
 * WHICH WAY HE LOOKS, AND WHETHER HE WALKS. Every scene seen from the side asks here (owner, 26 Dec: "I'm clicking to go backwards, the girl still faces the front").
 * He looks where his thumb sends him, or where he is really going when nobody touches the arrows; he walks only while his place changes. `who` = the scene's own state, `x` = his place, `t` = its clock.
 */
const steps=new WeakMap<object,{x:number,t:number,dir:number,vx:number,moved:number}>()
export function stride(who:object,x:number,t:number,axis=0){
 let k=steps.get(who);if(!k||t<k.t)steps.set(who,k={x,t,dir:k?.dir??1,vx:0,moved:-9})
 const dt=t-k.t
 if(dt>.004){
  const v=(x-k.x)/dt,real=Math.abs(v)>.35&&Math.abs(x-k.x)<1.5 // a jump to another place is not a walk
  if(real)k.moved=t
  const to=axis?Math.sign(axis):real?Math.sign(v):0
  if(to)k.dir=to
  k.vx=axis||t-k.moved<.09?k.dir:0;k.x=x;k.t=t
 }
 return k
}
/** Turning round is a movement too: for a blink he is seen from the front, then he looks the other way (no picture that is only flipped over). */
let looked=1,lookedAt=-9,turned=-9
function turning(c:CanvasRenderingContext2D,t:number){
 const m=c.getTransform(),to=m.a*m.d-m.b*m.c<0?-1:1
 if(to!==looked){if(t-lookedAt<.2&&t>=lookedAt)turned=t;looked=to}
 lookedAt=t;heroSpot.dir=to
 return t>=turned&&t-turned<.085
}
/** Where the hero was drawn last, in canvas pixels: scene changes open and close around the player. */
/** Where he was last painted. k: size up and down the screen; long: his own size, also when he swims or leans. */
export const heroSpot={x:0,y:0,k:1,long:1,/** which way he looks: 1 right, -1 left, 0 from behind or in front */dir:0,/** does he run in the picture */run:false}
/** The road waits while no thumb is on the glass (host.ts): then he stands, he does not freeze in the middle of a step. */
export const rest={on:false}
export function robe(c:CanvasRenderingContext2D,s:any,back=false){
 world('flush',c,'bodies') // everything drawn before him stands behind him: the floors used to be painted over his head
 const spot=c.getTransform();heroSpot.x=spot.e;heroSpot.y=spot.f;heroSpot.k=Math.abs(spot.d);heroSpot.long=Math.hypot(spot.c,spot.d)
 if(dress.paint){
  // Steering launches a jump to the lower edge of either sign. Use the
  // normal armored run and jump frames. Restore the world landing spot
  // exactly, including on a moving platform or after a resize.
  if(s.picking&&s.flight){
   const {x,y,start,back:land,approach,clock,k,w,h,pickup,runner}=s.flight
   // Stay on the actual ground until the player chooses. A running
   // pickup is at chest height, a side pickup just above the head.
   if(pickup)back=runner
   const x0=spot.e/k,y0=spot.f/k,scale=heroSpot.long/k
   const progress=start-land
   const mid=back?w/2:x0,base=back?Math.max(y+Math.min(96,h*.26),h*(w>h?.77:.735)):y0
   const advance=back&&!pickup?approach*(1-land):0
   const feet=y0+(base-y0)*advance
   const targetScale=Math.min(92,h*.25)/TALL*Math.min(1,s.body??1)
   const sz=scale+(targetScale-scale)*advance
   const px=x0+(mid-x0)*advance+(x-(pickup?x0:mid))*progress
   const py=pickup
    ? feet+(y+TALL*sz*(runner?.56:1)-feet)*progress-Math.sin(progress*Math.PI)*Math.min(h*.115,56)
    : feet+(y+TALL*sz-base)*progress*(2-progress)
   const heading=pickup?(x-x0)*(land>0?-1:1):(land>0?mid-x:start>0?x-mid:mid-x0)
   const dir=!back&&!progress?s.dir:heading<0?-1:1
   const moving=back&&approach<1||progress>0
   const view=back&&!progress?'rear':'side'
   const f=progress>0?(land>0?12:start<.65?10:11):moving?RUNS[view][Math.floor(clock*13)%RUNS[view].length]:8
   heroSpot.x=px*k;heroSpot.y=py*k;heroSpot.k=heroSpot.long=sz*k;heroSpot.dir=view==='side'?dir:0;heroSpot.run=moving&&!progress
   c.save();c.setTransform(sz*k*(view==='side'?dir:1),0,0,sz*k,px*k,py*k)
   // The hand that finished a task can still be reaching out when
   // the next pair appears. Finish the gesture before take-off.
   // Keep the helmet readable against dark stone and timber.
   c.shadowColor='#ffe9a1';c.shadowBlur=5*k
   const reach=!progress&&clock<.34&&gesturePose(back)
   const drawnReach=reach&&drawn(c,reach,clock)
   if(drawnReach)gesture.shown++
   const ok=drawnReach||paint(c,{view,f},clock)
   c.restore();return ok
  }
  // A light edge, a soft dark ground behind him and a shadow under his feet, on all 40 roads: brown on
  // brown he was lost on the tiles, in the barn and in the sun (workers 2 and 4, roads 1, 5, 11 and 26).
  {
   c.save()
   const tone=c.createRadialGradient(0,-53,13,0,-53,87)
   tone.addColorStop(0,'#170d368f');tone.addColorStop(1,'#170d3600')
   c.fillStyle=tone;c.fillRect(-87,-140,174,174)
   if((back?!s.y:s.ground)&&!s.cart&&!s.water&&!s.travel){
    c.beginPath();c.ellipse(0,0,40,9,0,0,Math.PI*2)
    c.fillStyle='#1d0e30a1';c.fill()
   }
   c.restore()
   c.shadowColor=s.level===21?'#fffbea':'#ffe39d'
   c.shadowOffsetX=0;c.shadowOffsetY=-Math.min(3,heroSpot.long*2)
   c.shadowBlur=Math.max(3,Math.min(12,heroSpot.long*8))
  }
  if(s.spin>0&&!s.done&&twirl(c,s.spin,back,s.clock))return true
  const view=s.front?'front':back?'rear':'side',ground=back?!s.y:s.ground,run=!rest.on&&!s.rafting&&!s.cart&&(back||Math.abs(s.vx)>.12),v=-s.v*40,pose=view==='side'?action(s):view==='rear'&&s.done?15:undefined,frames=RUNS[view]
  const own=!!gesture.grip&&!['✋','⏬'].includes(gesture.grip),low=back&&s.slide>0||!!s.duck&&!own/* with the button he crouches here: seen; opening, lighting and healing keep their own picture */,said=s.done||s.delay>.75||low?undefined:gesturePose(back),free=pose===undefined||pose===31&&waving() // what the game itself shows (pulling, climbing, carrying) comes first
  if(gesture.grip&&(!free||low))gesture.shown++ // seen all the same: the game's own drawing shows it
  if(said&&free){c.save();if(back)c.scale(gesture.side,1);const ok=drawn(c,said,s.clock);c.restore();if(ok){gesture.shown++;return true}}
  heroSpot.dir=0;heroSpot.run=ground&&run&&pose===undefined&&!low
  if(view==='side'&&turning(c,s.clock)&&free&&paint(c,{view:'front',f:0},s.clock))return true
  const f=pose??(low?9:view==='front'&&!rest.on||(ground&&run)?frames[Math.floor(s.clock*frames.length*1.65)%frames.length]:!ground&&view!=='front'?(v<-160?10:v<130?11:12):view==='front'?1:8)
  if(paint(c,f>=16?{view:'act',f:f-16}:{view,f},s.clock)){return true}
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
 costume(s.front?'front':back?'rear':'side',back?!s.y:s.ground,!s.rafting&&!s.cart&&(back||Math.abs(s.vx)>.12),1,pose,c,s.clock,visualTier,-s.v*40);
 return true
}
