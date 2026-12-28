declare const CaminoWorld:{draw:(kind:string,...args:any[])=>boolean}
export function world(kind:string,...args:any[]){
 return !painter&&typeof CaminoWorld!=='undefined'&&CaminoWorld.draw(kind,...args)
}
/** The app's painter (src/quest/roadart.ts there): the land, the ground, the ledges and every thing as one painted world, side view and road view alike. With it the 3D layer rests. */
export interface Painter{
 treasure?(road:number,wave?:number):string
 /** a thing or somebody, its foot at (0,0), as big as fits into w x h */
 prop(c:CanvasRenderingContext2D,k:string,w:number,h:number,t:number):boolean
 thing(c:CanvasRenderingContext2D,k:string,t:number):boolean
 back(c:CanvasRenderingContext2D,w:number,h:number,road:number,room:number,scroll:number,rise:number):boolean
 far(c:CanvasRenderingContext2D,w:number,y:number,road:number,room:number,scroll:number):boolean
 slab(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,u:number,road:number,ox:number,room?:number):boolean
 pool(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,u:number,ox:number,t:number,kind:'water'|'mud'|'lava',road?:number):boolean
 band(c:CanvasRenderingContext2D,road:number,col:string,a:number,b:number,d:number,h:number,z:number,p:(x:number,d:number)=>{x:number,y:number,l:number},bottom:number,whole?:number):boolean
 mist(c:CanvasRenderingContext2D,road:number,w:number,h:number,y:number):void
 walled(road:number):boolean
 wall(c:CanvasRenderingContext2D,road:number,side:number,v:number,z:number,p:(x:number,y:number,d:number)=>{x:number,y:number,l:number}):void
 solid(c:CanvasRenderingContext2D,road:number,col:string,u:number,x:number,y:number):boolean
 /** A hole in a road that runs away from us: far wall, side walls, darkness, broken rim. Drawn after the ground, before the things. */
 pit(c:CanvasRenderingContext2D,look:'roof'|'earth'|'stone',a:number,b:number,near:number,far:number,z:number,p:(x:number,y:number,d:number)=>{x:number,y:number,l:number},bottom:number):boolean
 /** A cut through the ground seen from the front; a crack or pit across the way; the ground of a chapter in which he runs towards us; a flood that rolls towards us. */
 face(c:CanvasRenderingContext2D,look:'roof'|'earth'|'stone'|'lava',x:number,y:number,w:number,h:number,ox?:number,part?:number):boolean
 rift(c:CanvasRenderingContext2D,look:'roof'|'earth'|'stone'|'lava',x:number,y:number,w:number,h:number,ox?:number):boolean
 /** a hole in the ground of a chapter, seen from the side */
 shaft(c:CanvasRenderingContext2D,road:number,x:number,y:number,w:number,h:number,u:number,ox:number):boolean
 /** a pointed rock, standing or hanging; (x,y) = the middle of its foot */
 spike(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,down:boolean,icy:boolean):boolean
 lane(c:CanvasRenderingContext2D,road:number,w:number,h:number,top:{l:number,r:number,y:number},low:{l:number,r:number,y:number},z:number,foot:number,per:number,wide:number):boolean
 wave(c:CanvasRenderingContext2D,w:number,y:number,high:number,t:number):boolean
 /** Has a sign that says this a painting of its word, ready to be drawn? And the painting itself, centred. */
 knows(said:string):boolean
 word(c:CanvasRenderingContext2D,said:string,x:number,y:number,size:number):void
 ladder(c:CanvasRenderingContext2D,x:number,y0:number,y1:number,w:number):boolean
 jet(c:CanvasRenderingContext2D,x:number,y0:number,y1:number,w:number,t:number):boolean
 edge(road:number,i:number,side:number):null|[thing:string,x:number,size:number]|false
}
export let painter:null|Painter=null
export function setPainter(p:null|Painter){painter=p}
/** The app's painted hero, set by costume.ts: also used where a scene draws the player as a small figure (mirrors, maps, the maze). */
export const avatar:{paint:null|((c:CanvasRenderingContext2D,t:number)=>boolean)}={paint:null}
// Signs inside the scenes. In the app every sign is either a picture with numbers or a word that can be heard (coach.ts, sign).
export let signFilter:null|((s:string)=>string)=null
export function setSigns(f:null|((s:string)=>string)){signFilter=f}
/** Where a score badge may start on a full screen: just under the mission bar, so it never lies on the hearts or the words. */
export const signTop=(w:number,h:number)=>signFilter&&h>w?Math.max(h*.2,174):h*.24
/** The hero's size against the scene: the painter draws him 150 units tall. Owner, 24 Dec: "very small avatar" (it was .75). Every scene uses this one number. */
export const SIZE=.92
/** How tall he stands, in drawing units (host.ts reports it, the inspector measures it). */
export const TALL=150*SIZE
/** Where the picture is free: below the hearts, and upright also below the words. The hero's head and what he carries never go above it (owner, 24 Dec: "covered by words a couple of times"). */
// The word bar grows on a tablet and a computer (the same rule as `grown` in the app's PathGame.tsx); 1 on every phone.
const grown=(w:number,h:number)=>Math.max(1,Math.min(1.7,w>h?h/480:w/500))
export const safeTop=(w:number,h:number)=>signFilter?(h>w?170:82)*grown(w,h):h*.08
/** The highest his feet may be drawn so that all of him stays in the free part. A scene pans down by the difference: `floor=Math.max(floor,s.y*u+headroom(w,h,u))`. */
export const headroom=(w:number,h:number,u:number,scale=.014)=>safeTop(w,h)+TALL*scale*u
/** Sun or moon of a side view: a soft light that keeps its size while the camera zooms (it used to be a grey ball that grew). */
export function skyLight(c:CanvasRenderingContext2D,x:number,y:number,W:number,H:number,color:string){
 const r=Math.min(W,H)*.085,g=c.createRadialGradient(x,y,r*.2,x,y,r*4.2)
 c.save();g.addColorStop(0,'#ffffff');g.addColorStop(.17,color);g.addColorStop(.24,color+'88');g.addColorStop(.5,color+'2e');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(x-r*4.2,y-r*4.2,r*8.4,r*8.4);c.restore()
}
/** For the inspector: signs whose text was refused after their board had been painted (an empty bar on the screen). Ask `caption(text)` before painting the board. */
export const emptySigns=new Set<string>(),signBoard=[0,0,0,0]
const veils=new Map<string,{a:number,t:number}>()
/** A cover over the whole picture (dust, darkness, confetti). It drifts in and out, it never flips on: call it every frame with `on` true or false. */
export function veil(c:CanvasRenderingContext2D,w:number,h:number,color:string,on:boolean,strength:number,name=color){
 const now=performance.now(),v=veils.get(name)??{a:0,t:now},d=Math.min(.1,(now-v.t)/1000)/.6
 v.a=on?Math.min(1,v.a+d):Math.max(0,v.a-d);v.t=now;veils.set(name,v)
 if(!v.a)return 0
 c.save();c.globalAlpha=v.a*v.a*(3-2*v.a)*strength;c.fillStyle=color;c.fillRect(0,0,w,h);c.restore()
 return v.a
}
/** Only while the inspector watches: how often each sign was on the screen, and how often its top edge was behind the hearts or the words (`bar`: the word panel now, or nothing). */
export const signLog={watch:false,seen:new Map<string,number[]>(),bar:null as null|{left:number,right:number,bottom:number}}
function seenSign(c:CanvasRenderingContext2D,s:string,x:number,y:number,size:number){
 const m=c.getTransform(),k=c.canvas.width/Math.max(1,c.canvas.clientWidth),px=(m.a*x+m.c*y+m.e)/k,py=(m.b*x+m.d*y+m.f)/k,top=py-size*.78*Math.abs(m.d)/k,name=s.replace(/\d+/g,'#'),b=signLog.bar
 if(px<0||px>c.canvas.clientWidth||py<0||top>c.canvas.clientHeight||c.globalAlpha<.3)return
 const n=signLog.seen.get(name)??[0,0],hidden=top<(b&&px>b.left&&px<b.right?b.bottom:c.canvas.clientHeight>c.canvas.clientWidth?74:70)
 n[0]++;if(hidden){n[1]++;n[2]=Math.round(top);n[3]=Math.round(px)}signLog.seen.set(name,n)
}
export const caption=(s:string)=>signFilter?signFilter(s):s
/** The painting of a sign's own word (0 = none): how much wider the board gets, for letters of this size. */
export const signRoom=(said:string,size:number)=>signFilter&&painter?.knows(said)?Math.round(size*2.1):0
/** Where the hero was last seen, in screen units (host.ts keeps it): signs of the screen step back when he comes near. */
export const heroBox={x:0,y:0,h:0}
let statusSeen=1
/** The app's one place for the state of a scene (time left, keys, seals): a small box just under the hearts, the same on every road. It fades while the hero is behind it. */
export function status(c:CanvasRenderingContext2D,w:number,h:number,said:string){
 const shown=caption(said);if(!shown)return
 c.save();c.font='900 18px "Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif'
 const wide=Math.min(w-16,Math.max(46,c.measureText(shown).width+22)),x=8,y=safeTop(w,h)+6,near=heroBox.x+heroBox.h*.3>x&&heroBox.x-heroBox.h*.3<x+wide&&heroBox.y>y&&heroBox.y-heroBox.h<y+30
 statusSeen+=((near?.25:1)-statusSeen)*.12
 c.globalAlpha=statusSeen;c.fillStyle='#15323ddd';c.beginPath();c.roundRect(x,y,wide,30,12);c.fill()
 c.fillStyle='#ffe491';c.textAlign='center';c.textBaseline='middle';c.fillText(shown,x+wide/2,y+16.5,wide-14);c.restore()
}
// Keep small interactables readable in a shallow landscape viewport.
export function objectiveScale(k:string,n:number){
 if(['coin','chain','arrowKey','squareKey','key','seed','star','bread','leaves','dust','apple','child','girl','hurtGirl','berry','ring','note','lever','plant','bat','stool','violin','stamp','butterfly','pad','carrot'].includes(k))return Math.max(.56,n*1.34)
 if(['gate','castle','tower','lock','house','arch','door','linen','redLine','tree','pine'].includes(k))return n
 return Math.max(.35,n)
}
// Shapes are drawn in local coordinates with the contact point at (0,0).
const lightCache=new WeakMap<CanvasRenderingContext2D,Map<string,CanvasGradient>>()
export function ink(c:CanvasRenderingContext2D){
 const dark='#372d3a',cream='#fff2ca',gold='#ffc255',red='#d85038',teal='#287d76',wood='#984f32',pale='#f1b977',leaf='#78ab50',blue='#3581b1';
 const fill=(f:string|CanvasGradient)=>{c.fillStyle=f;c.fill()};
 let palette=lightCache.get(c)
 if(!palette){palette=new Map();lightCache.set(c,palette)}
 function tone(f:string,x:number,y:number,w:number,h:number,round=false){
  if(!/^#[a-f0-9]{6}$/i.test(f)||w*h<165||w<10||h<9||w>270||h>300)return f
  const key=[f,x,y,w,h,round].join(',')
  if(palette!.has(key))return palette!.get(key)!
  const rgb=parseInt(f.slice(1),16)
  const tint=(factor:number,light:number)=>'rgb('+[16,8,0].map((shift,i)=>Math.min(255,Math.round(((rgb>>shift)&255)*factor+light*[1,.82,.54][i]+i*4))).join(',')+')'
  const flat=!round&&w>h*4 // a beam or a board is lit from above; the slanted light made its far end a black bar floating beside the road
  if(flat){const b=c.createLinearGradient(0,y,0,y+h);b.addColorStop(0,tint(1.02,46));b.addColorStop(.3,f);b.addColorStop(1,tint(.66,0));if(palette!.size<1800&&Number.isInteger(x)&&Number.isInteger(y))palette!.set(key,b);return b}
  const g=round?c.createRadialGradient(x+w*.67,y+h*.28,0,x+w*.6,y+h*.37,Math.max(w,h)*.63):c.createLinearGradient(x+w*.9,y,x+w*.25,y+h)
  g.addColorStop(0,tint(1.02,50));g.addColorStop(.32,f);g.addColorStop(.81,tint(.54,0));g.addColorStop(1,tint(.38,5))
  if(palette!.size<1800&&Number.isInteger(x)&&Number.isInteger(y))palette!.set(key,g)
  return g
 }
 function box(x:number,y:number,w:number,h:number,f:string,r=0){signBoard[0]=x;signBoard[1]=y;signBoard[2]=w;signBoard[3]=h;if(depth&&world('shape',c,'box',f,[x,y,w,h]))return;c.beginPath();c.roundRect(x,y,w,h,r);fill(tone(f,x,y,w,h))}
 function oval(x:number,y:number,w:number,h:number,f:string){signBoard[3]=99;if(depth&&world('shape',c,'oval',f,[x,y,w,h]))return;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(tone(f,x-w,y-h,w*2,h*2,true))}
 function poly(f:string,...v:number[]){signBoard[3]=99;if(depth&&world('shape',c,'poly',f,v))return;c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);fill(f)}
 function line(f:string,w:number,...v:number[]){signBoard[3]=99;if(depth&&world('shape',c,'line',f,[w,...v]))return;c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.strokeStyle=f;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
 function text(s:string,x:number,y:number,size:number,f=cream){if(signFilter){const written=s,said=signFilter(s);if(!said){if(signBoard[3]<48&&x>=signBoard[0]&&x<=signBoard[0]+signBoard[2]&&y>=signBoard[1]&&y<=signBoard[1]+signBoard[3]+4)emptySigns.add(s.replace(/\d+/g,'#'));return}s=said;if(signLog.watch&&!thing)seenSign(c,written,x,y,size)}c.font='800 '+size+'px system-ui';if(depth&&world('shape',c,'text',f,[x,y,s]))return;c.textAlign='center';c.fillStyle=f;c.fillText(s,x,y)}
 function at(x:number,y:number,k:number,fn:()=>void){c.save();c.translate(x,y);c.scale(k,k);fn();c.restore()}
 function star(x:number,y:number,r:number,f:string){const v=[];for(let i=0;i<10;i++){let a=i*Math.PI/5,b=i%2?r*.5:r;v.push(x+Math.sin(a)*b,y-Math.cos(a)*b)}poly(f,...v)}
 function crate(x:number,y:number){
 poly('#793824',x-33,y,x-47,y-12,x-47,y-71,x-33,y-63)
 poly('#ffd087',x-33,y-63,x-47,y-71,x+21,y-71,x+33,y-63)
 box(x-33,y-63,66,64,'#67362d',5);box(x-30,y-60,60,54,'#e88e3b',3);box(x-24,y-54,48,43,'#ad5026');
 for(let i=-1;i<=1;i++)line(wood,2,x+i*13,y-51,x+i*13,y-14);
 line('#ffc667',8,x-24,y-12,x+24,y-53);line('#ffdb83',6,x-24,y-55,x+24,y-11);
 for(let i of [-25,25])for(let j of [-55,-10])oval(x+i,y+j,2.4,2.4,dark)
 }
 function arch(x:number,y:number,w:number,h:number,f:string){box(x-w/2,y-h,w,h,f,[w/2,w/2,0,0] as any)}
 function person(kind:string,t:number){
 const walk=kind==='boy',a=walk?Math.sin(t*16)*9:0;
 if(walk){const n=(globalThis as any).__people;if(n)n.flat=(n.flat||0)+1} // the old figure: scripts/inspect/avatars.cjs lists every road that still shows him
 for(const d of [-1,1]){
 line('#633e37',11,d*9,-33,d*9,-8+d*a*.48);oval(d*9,-6+d*a*.48,7,5,pale);
 line('#b8704a',8,d*16,-56,d*24,-40+d*a);oval(d*24,-40+d*a,5,6,'#e19e68')
 }
 if(kind==='wave'||kind==='neighbor'){line(pale,8,18,-50,33,-70,30+Math.sin(t*10)*6,-90);oval(30+Math.sin(t*10)*6,-90,7,8,pale)}
 poly(walk?'#c09260':kind==='guard'?blue:kind==='king'?red:teal,-16,-68,16,-68,24,-27,7,-30,3,-25,-23,-28);
 box(-19,-44,38,5,wood);oval(0,-79,21,22,pale);oval(0,-90,23,15,'#502d27');
 if(walk){
  oval(0,-82,24,22,'#512f28');poly('#704031',-25,-88,-18,-103,-6,-100,2,-110,14,-102,22,-104,25,-90,7,-94,-8,-85);
  for(let i=0;i<10;i++){
   const x=-20+4*i,y=-93+Math.sin(i*16)*4
   poly(i%2?'#432225':'#62382c',x,y,x+7,y-10,x+9,y+8,x+3,y+13)
   line('#ac734673',1.5,x+6,y-6,x+3,y+3)
  }
  poly('#946544',-19,-53,19,-53,22,-26,11,-30,3,-23,-1,-29,-10,-24,-18,-31,-25,-26)
  line('#4b241d',3,-16,-48,-23,-27);line('#ffcf8299',2,16,-48,21,-29)
  box(-14,-63,29,26,'#78432e',8);line('#dfac71',3,-12,-54,12,-54);box(-12,-36,9,7,'#8c5637')
 }else{
  for(let d of [-1,1])oval(d*8,-79,2.6,3.8,dark);
  line(wood,2,-4,-71,0,-69,5,-71);
  if(kind==='guard'){arch(0,-87,49,27,'#608298');box(-25,-90,50,5,gold);star(0,-100,7,gold);line(wood,4,-31,-2,-31,-126);poly(blue,-30,-125,-63,-111,-30,-97)}
  if(kind==='king')at(0,-93,.7,()=>draw('crown',t))
 }
 }
 /** Women and girls: the word and the figure must say the same (niña, hija, amiga, maestra, abuela...). Same body and size as person(). */
 function lady(kind:string,t:number){
 const old=kind==='grandma',girl=kind==='girl'||kind==='hurtGirl',hurt=kind==='hurtGirl',hair=old?'#cfc8cb':girl?'#6b3a2a':'#4a2530',shade=old?'#a9a1a8':girl?'#4d271f':'#331822',robe=old?'#5f6f9c':girl?'#d94f6b':'#883958',sway=Math.sin(t*3)*2;
 if(girl)for(const d of [-1,1])for(let i=0;i<4;i++)oval(d*(23+i*2)+sway*i*.3,-76+i*11,8-i*.8,8,i===3?gold:i%2?shade:hair);
 else if(!old){oval(0,-70,26,30,shade);oval(-17,-52,9,19,hair);oval(17,-52,9,19,hair)}
 for(const d of [-1,1]){line(pale,9,d*8,-20,d*8,-7);oval(d*9,-5,8,5,wood)}
 line(old?robe:pale,8,-15,-57,-25,-38);oval(-25,-37,5,6,pale);
 if(!hurt){line(old?robe:pale,8,16,-57,31,-70,30+Math.sin(t*10)*6,-88);oval(30+Math.sin(t*10)*6,-90,6,7,pale)}
 else line(pale,8,15,-57,24,-38);
 poly(robe,-14,-65,14,-65,18,-44,31,-13,-31,-13,-18,-44);line(girl?'#ffd0d8':gold,5,-17,-44,17,-44);line(girl?'#ffd0d8':gold,3,-29,-15,29,-15);
 oval(0,-79,21,22,pale);
 oval(-9,-92,16,12,hair);oval(10,-93,15,11,hair);oval(0,-97,21,11,hair);oval(-20,-83,5,11,hair);oval(20,-83,5,11,hair);
 if(old)oval(0,-111,11,10,hair);if(girl)for(const d of [-1,1])oval(d*21,-83,5,5,gold);
 for(const d of [-1,1]){oval(d*8,-78,2.8,4,dark);line(dark,1.6,d*10,-81,d*13,-83);oval(d*13,-71,3.6,2.4,'#ee9080')}
 if(old)for(const d of [-1,1]){c.beginPath();c.arc(d*8,-78,6.4,0,7);c.strokeStyle='#8a6a3c';c.lineWidth=1.7;c.stroke()}
 line('#b0473f',2.2,-5,-68,0,hurt?-69:-66,5,-68);
 if(hurt){line(cream,9,-20,-60,16,-32);box(-21,-97,42,9,cream);oval(0,-93,4,3,red)}
 }
 let depth=0
 /** A thing of the world (a signpost, a star with +1): what is written on it may scroll past the bar, unlike a message. */
 let thing=0
 function draw(k:string,t=0){const n=(globalThis as any).__people;if(n&&!thing){const l=n.things||={};l[k]=(l[k]||0)+1} /* scripts/inspect/paths.cjs: the list of everything a road shows, for repainting it */thing++;try{shape_(k,t)}finally{thing--}}
 function shape_(k:string,t=0){
  if((k==='runner'||k==='boy')&&avatar.paint?.(c,t))return
  if(painter?.thing(c,k,t))return
  if(!depth&&world('model',c,k,t))return
  depth++
  try{illustrate(k,t)}finally{depth--}
 }
 function illustrate(k:string,t=0){
 if(k.startsWith("@")||k.startsWith("#")){
  const face=k.slice(1)
  const day=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'].indexOf(face)
  const month=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'].indexOf(face)
  box(-52,-85,104,85,wood,7);box(-48,-80,96,74,cream,5)
  if(day>=0||month>=0){
   const index=day>=0?day:month,n=day>=0?7:12
   box(-48,-80,96,13,red)
   for(let i=0;i<n;i++)oval(-37+74*i/(n-1),-54,i===index?5:2,4,i===index?red:wood)
   text(String(index+1),0,-15,33,dark)
  }else if(face==='hola'||face==='hello'){
   if(face==='hola'){box(-41,-68,82,50,red);box(-41,-55,82,24,gold)}
   else{box(-41,-68,82,50,blue);line(cream,6,-41,-68,41,-18);line(cream,6,-41,-18,41,-68);box(-41,-48,82,10,red);box(-5,-68,10,50,red)}
  }else text(({'14 MAY':'14/5','14 JUN':'14/6',hoy:'↓',ayer:'←'} as Record<string,string>)[face]||face,0,-28,30,dark)
  return
 }
 const b=Math.sin(t*5)*4;
 switch(k){
 case 'monkey':line(wood,9,0,-15,46,-22,59,-55,40,-59);oval(0,-30,24,29,wood);for(let d of [-1,1])oval(30*d,-72,16,16,pale);oval(0,-69,33,34,wood);oval(0,-66,26,25,pale);for(let d of [-1,1])oval(11*d,-70,4,6,dark);line(dark,3,-9,-59,0,-55,9,-59);break;
 case 'grave':box(-36,-104,72,97,'#4b4b60',31);box(-30,-99,57,89,'#83818b',24);box(-44,-13,88,14,dark,5);line(dark,6,0,-79,0,-35);line(dark,6,-16,-63,16,-63);break;
 case 'cloak':poly(red,-42,0,-21,-88,20,-88,50,0);line(gold,5,-19,-86,0,-72,18,-86);break;
 case 'bottle':box(-12,-96,24,45,teal);box(-23,-65,46,65,teal,13);box(-23,-49,46,26,cream);oval(0,-37,10,11,'#934374');break;
 case 'soap':box(-40,-46,80,46,'#9adced',13);oval(24,-58,12,12,cream);oval(-11,-80,8,8,cream);break;
 case 'crystal':poly('#62c4d7',-39,-30,-6,-89,41,-37,8,0);poly(cream,-6,-89,41,-37,0,-21);poly('#3478b3',0,-21,41,-37,8,0);break;
 case 'lemon':oval(0,-39,46,29,gold);oval(14,-68,15,6,leaf);break;
 case 'meat':line(cream,15,0,-47,40,-6);oval(-7,-53,34,29,wood);oval(-13,-60,21,15,red);break;
 case 'vase':oval(0,-33,28,33,blue);box(-11,-86,22,48,blue);box(-20,-89,40,9,gold);star(0,-35,14,gold);break;
 case 'robe':poly(cream,-24,-93,-51,-52,-33,-40,-22,-56,-36,0,36,0,22,-56,36,-40,54,-52,24,-93,0,-78);line(gold,6,-23,-50,23,-50);break;
 case 'shears':
  for(const d of [-1,1]){
   line(dark,12,21*d,-23,0,-48,-29*d,-99)
   line('#e5edf1',7,0,-48,-29*d,-99)
   oval(22*d,-17,16,17,red);oval(22*d,-17,8,10,dark)
  }
  oval(0,-48,6,6,gold);break;
 case 'portalV':draw('portal');break;
 case 'heartShop':draw('heart');text('10',0,-24,31,cream);break;
 case 'shelf':box(-64,-15,128,13,wood);for(let i=-1;i<=1;i++)at(i*39,-16,.45,()=>draw(i?'pot':'bread'));break;
 case 'net':for(let j=-3;j<=3;j++){line(cream,3,j*12,-80,j*11,0);line(gold,3,-37,-40+j*12,37,-40+j*12)}break;
 case 'ball':oval(0,-43,43,43,cream);for(let i=0;i<5;i++){let a=i*1.257;line(blue,10,0,-43,35*Math.sin(a),-43+35*Math.cos(a))}oval(0,-43,17,17,dark);break;
 case 'medicine':box(-27,-74,54,74,teal,10);box(-20,-86,40,16,pale,4);box(-23,-57,46,39,cream);line(red,9,0,-50,0,-25);line(red,9,-12,-38,12,-38);break;
 case 'skirt':poly('#aa3055',-24,-70,24,-70,48,-6,0,0,-48,-6);box(-25,-79,50,14,gold);for(let x=-1;x<=1;x++)line('#f4a07d',4,11*x,-54,23*x,-13);break;
 case 'comb':box(-50,-64,100,17,gold,7);for(let x=-45;x<=45;x+=10)line(pale,5,x,-48,x,-10);break;
 case 'apollyon':{
  const beat=Math.cos(t*4)*16;
  for(let d of [-1,1]){
   poly(dark,d*12,-50,d*59,-110+beat,d*119,-136+beat,d*103,-85+beat,d*116,-41+beat,d*78,-63+beat,d*53,-36+beat);
   for(let i=0;i<3;i++)poly(i%2?red:'#972f46',d*27,-54,d*108,-123+beat,d*(53+i*23),-59-i*5+beat);
   line(gold,2,d*23,-51,d*58,-108+beat,d*116,-135+beat)
  }
  oval(0,-48,28,48,'#322237');poly('#833146',0,-11,-26,-51,0,-64,26,-51);
  poly(dark,0,-58,-36,-94,-39,-133,-16,-106,0,-117,16,-106,39,-133,36,-94);
  for(let d of [-1,1]){line(gold,5,d*6,-83,d*22,-91);line(wood,8,d*21,-44,d*44,-21)}
  star(0,-44,13,gold);break
 }
 case 'pants':poly(blue,-31,-91,31,-91,41,0,7,0,0,-57,-8,0,-40,0);box(-31,-91,62,13,wood);box(-8,-91,16,13,gold);break;
 case 'stopper':poly(wood,-39,0,36,-41,36,0);line(gold,7,-32,-3,32,-38);break;
 case 'heart':oval(-19,-58,24,24,red);oval(19,-58,24,24,red);poly(red,-42,-51,0,0,42,-51);oval(-22,-65,9,5,cream);break;
 case 'shirt':case 'coat':{
  const h=k==='coat',col=h?red:blue;
  poly(dark,-55,-67,-23,-95,20,-95,55,-67,41,-43,28,-48,34,0,-34,0,-28,-48,-41,-43);
  poly(col,-49,-67,-22,-91,20,-91,49,-67,39,-49,23,-55,29,-5,-29,-5,-23,-55,-39,-49);
  poly(cream,-19,-91,0,-65,19,-91);if(h)line(gold,5,0,-67,0,-7);break
 }
 case 'ticket':box(-47,-55,94,55,gold,8);text('2',0,-9,48,dark);break;
 case 'shield':poly(gold,-40,-79,0,-99,40,-79,35,-29,0,0,-35,-29);poly(teal,-33,-74,0,-90,33,-74,29,-32,0,-10,-29,-32);star(0,-55,20,cream);break;
 case 'mystery':box(-43,-86,86,86,wood,7);box(-39,-83,78,75,gold,6);text('?',0,-22,62,dark);break;
 case 'bigKey':line(wood,21,-36,-12,25,-69);line(gold,14,-36,-12,25,-69);oval(27,-70,29,29,wood);oval(27,-70,24,24,gold);oval(27,-70,14,14,dark);line(gold,12,-30,-17,-16,-3);line(gold,11,-16,-31,-5,-21);break;
 case 'maul':{
  const q=4*Math.sin(t*2);
  oval(0,-38,55,43,'#3a3347');box(-47,-56,94,54,'#703d3c',17);
  for(let i=-1;i<2;i++)box(-42+31*(i+1),-43,22,34,'#954d3d',6);
  oval(0,-82+q,36,39,'#56313c');box(-27,-101+q,54,41,'#bd7251',14);
  for(let d of [-1,1]){
   oval(d*13,-85+q,7,5,gold);line(dark,5,d*6,-88+q,d*24,-95+q);
   oval(d*50,-42,21,23,'#80727a');oval(d*52,-44,16,15,'#b2a3a0');
   for(let j=-1;j<2;j++)oval(d*52+8*j,-23+q,6,13,'#bb7151')
  }
  poly('#343044',-35,-91+q,0,-103+q,35,-91+q,30,-115+q,0,-130+q,-30,-115+q);
  line('#cec7bc',4,-31,-98+q,0,-109+q,31,-98+q);
  line(dark,4,-10,-67+q,0,-70+q,10,-67+q);break
 }
 case 'burrow':oval(0,-30,56,35,wood);oval(0,-21,44,25,dark);for(let x of [-35,0,35])oval(x,-51,19,10,leaf);break;
 case 'acorn':oval(0,-30,22,29,pale);oval(0,-49,27,14,wood);line(wood,7,0,-50,7,-71);break;
 case 'queen':draw('mother',t);at(0,-93,.71,()=>draw('crown'));break;
 case 'camel':draw('horse');oval(-18,-53,25,23,pale);oval(20,-53,25,23,pale);break;
 case 'boulder':oval(0,-35,44,42,'#734936');at(0,-34,1,()=>{c.rotate(5*t);poly('#bf8355',-37,-2,-17,-32,24,-25,37,3,9,25,-25,14);line(wood,6,0,-11,10,6,28,11)});break;
 case 'cross':line(gold,26,0,0,0,-210);line(gold,24,-72,-151,72,-151);line(wood,16,0,0,0,-210);line(wood,14,-72,-151,72,-151);break;
 case 'dirty':draw('linen');for(let i=0;i<6;i++)oval(Math.sin(i*9)*22,-27-i*7,7,6,wood);break;
 case 'aerial':line(dark,6,0,0,0,-104);for(let j=0;j<4;j++)line(cream,6,-40+j*7,-40-18*j,40-j*7,-40-18*j);break;
 case 'radio':box(-44,-56,88,56,wood,8);oval(-17,-28,19,19,dark);for(let j=0;j<3;j++)line(pale,3,-30,-37+9*j,-4,-37+9*j);oval(22,-25,11,11,t%2<1?gold:dark);line(dark,4,32,-56,12,-107);break;
 case 'tv':box(-52,-80,104,77,dark,9);box(-46,-74,77,62,teal,6);at(-9,-16,.48,()=>draw('neighbor'));oval(41,-55,6,6,gold);break;
 case 'hook':line(dark,7,0,-95,0,-34,14,-17,0,-4,-20,-8,-24,-26);break;
 case 'slope':poly(wood,-48,-62,53,0,-48,0);line(gold,6,-47,-62,53,0);break;
 case 'chalk':line(cream,12,-22,-9,20,-48);break;
 case 'board':box(-55,-73,110,73,wood);box(-48,-67,96,60,'#215349');text('A B C',0,-27,27,cream);break;
 case 'teacher':draw('neighbor');line(dark,5,-16,-80,16,-80);line(pale,5,23,-41,61,-99);break;
 case 'vine':line(leaf,7,-7,-111,5,-72,-9,-23);for(let j=0;j<4;j++)oval((j%2?1:-1)*11,-25-j*21,14,6,leaf);draw('basket');break;
 case 'pile':for(let j=0;j<12;j++)oval(Math.sin(j*8)*36,-9-j*3,25-j,12,j%2?'#cf9252':wood);break;
 case 'gear':for(let j=0;j<10;j++){const a=j*.628+t;line(pale,15,0,-46,42*Math.cos(a),-46+42*Math.sin(a))}oval(0,-46,33,33,pale);oval(0,-46,16,16,dark);break;
 case 'statue':box(-29,-22,58,22,'#748192');poly('#b7c0c0',-20,-22,-13,-79,14,-79,24,-22);oval(0,-91,17,21,'#9aa6b3');break;
 case 'cake':box(-33,-40,66,40,cream,8);box(-33,-23,66,10,red);for(let x of [-19,0,19])at(x,-39,.4,()=>draw('candle',t));break;
 case 'school':draw('house');at(0,-55,.43,()=>draw('book'));at(0,-124,.38,()=>draw('bell'));break;
 case 'brick':for(let j=0;j<3;j++)for(let i=-1;i<=1;i++)box(24*i-11,-22*j-20,22,20,j%2?wood:red);break;
 case 'phone':box(-21,-85,42,85,dark,9);box(-16,-74,32,57,'#7acfc8');oval(0,-9,4,4,cream);line(cream,4,28,-65,37,-54,29,-43);break;
 case 'camera':box(-43,-59,86,59,dark,9);box(-34,-69,21,13,red);oval(6,-30,25,25,cream);oval(6,-30,18,18,blue);oval(0,-36,6,6,cream);break;
 case 'hospital':draw('house');box(-26,-94,52,35,cream);box(-16,-82,32,11,red);box(-5,-92,10,30,red);break;
 case 'baby':oval(0,-25,21,28,blue);oval(0,-54,18,18,pale);for(let d of [-1,1])oval(d*7,-55,2,3,dark);line(cream,7,-13,-36,11,-17);break;
 case 'valve':oval(0,-36,35,35,red);oval(0,-36,26,26,dark);for(let d of [-1,1])line(red,7,-21,-36+21*d,21,-36-21*d);oval(0,-36,9,9,gold);break;
 case 'belt':box(-53,-28,106,28,dark,12);for(let i=-1;i<=1;i++)oval(i*34,-15,9,9,pale);break;
 case 'portal':box(-54,-134,108,135,wood,40);box(-45,-125,90,126,dark,36);for(let d of [-1,1])poly(d<0?blue:red,0,-66,0,-87,37*d,-65,0,-42);line(gold,6,-35,-4,35,-4);break;
 case 'car':box(-72,-42,144,36,red,10);box(-42,-76,91,44,red,17);box(-34,-68,72,27,'#84d7e6',9);for(let x of [-42,42]){oval(x,-11,18,18,dark);oval(x,-11,9,9,gold)}break;
 case 'candy':poly(red,-47,-52,48,-10,48,-52,-47,-10);oval(0,-31,28,28,'#ea6483');line(cream,9,-11,-51,9,-11);break;
 case 'coffee':box(-30,-53,60,49,cream,13);oval(0,-49,29,8,wood);line(cream,7,29,-39,44,-39,43,-23,29,-19);for(let d of [-1,1])line('#fff1dd9d',5,d*8,-63,d*11+b,-75,d*8,-82);break;
 case 'gift':box(-33,-60,66,61,red,5);box(-7,-64,14,65,gold);box(-35,-50,70,8,gold);for(let d of [-1,1])oval(d*14,-67,14,10,gold);break;
 case 'signal':box(-22,-96,44,96,dark,12);oval(0,-72,15,15,t%4>=2.45?red:wood);oval(0,-25,15,15,t%4<2.45?'#91fd6b':teal);break;
 case 'candle':box(-13,-51,26,51,cream,6);line(dark,4,0,-51,0,-58);oval(0,-69,10,15+b,gold);break;
 case 'dragon':oval(0,-30,42,29,teal);poly(leaf,-45,-20,-68,-64,-13,-45,2,-72,18,-26);oval(12,-76,30,26,teal);oval(34,-68,25,14,leaf);oval(14,-84,9,9,gold);oval(18,-83,4,6,dark);poly(red,54,-65,92+b,-52,86,-71,105,-90);break;
 case 'mirror':oval(0,-55,39,55,gold);oval(0,-55,34,49,'#9edadf');line(cream,6,-16,-57,9,-87);break;
 case 'piano':box(-51,-69,102,69,dark,6);for(let i=0;i<7;i++){box(i*14-48,-42,12,38,cream);if(i!==2&&i<6)box(i*14-39,-42,7,23,dark)}break;
 case 'scope':line(wood,7,-28,0,0,-46,29,0);line(gold,21,-28,-32,40,-77);line(dark,24,32,-71,45,-80);break;
 case 'fan':oval(0,-45,46,46,teal);at(0,-45,1,()=>{c.rotate(t*4);for(let j=0;j<4;j++){c.rotate(1.57);oval(0,-22,11,18,cream)}});oval(0,-45,8,8,wood);break;
 case 'trough':poly(wood,-67,-35,67,-35,53,0,-53,0);oval(0,-35,66,9,blue);break;
 case 'stick':line(wood,9,0,0,0,-88,11,-101,22,-94,24,-85);line(gold,6,-3,-68,4,-68);break;
 case 'clock':oval(0,-48,47,47,t%2<1?gold:wood);oval(0,-48,39,39,cream);line(dark,5,18,-48,0,-48,Math.sin(t*3.14)*28,-48-Math.cos(t*3.14)*28);break;
 case 'rainbow':for(let [j,f] of [red,'#fc964a',gold,leaf,blue,'#7a52a7'].entries()){c.beginPath();c.arc(0,-4,62-j*7,Math.PI,2*Math.PI);c.strokeStyle=f;c.lineWidth=8;c.stroke()}break;
 case 'vent':box(-60,-8,120,12,dark);for(let i=-5;i<=5;i++)box(i*11-3,-7,6,9,cream);break;
 case 'washTile':draw('greenTile');draw('dust',t);break;
 case 'jarDust':draw('jar');break;
 case 'plane':oval(0,-19,77,15,red);poly(gold,-48,-14,-86,-50,-60,-50,-29,-22);poly(cream,-7,-24,-39,-58,-15,-58,23,-21);line(wood,6,72,-39,72,1);break;
 case 'hotel':draw('house');at(0,-60,.6,()=>draw('bed'));break;
 case 'cell':draw('arch');at(0,0,.75,()=>draw('wave',t));for(let x=-45;x<=45;x+=15)line(dark,5,x,-102,x,0);break;
 case 'helm':oval(0,-35,36,36,'#617988');box(-41,-43,82,9,gold);box(-32,-30,64,11,dark);line(cream,4,-11,-61,8,-61);break;
 case 'library':box(-49,-91,98,91,wood);for(let j=0;j<3;j++)for(let i=0;i<7;i++)box(-42+i*12,-84+j*28,10,23,([red,cream,teal,blue,gold])[(i+j)%5]);break;
 case 'bath':box(-53,-43,106,42,cream,16);oval(0,-42,55,12,'#70c8d8');for(let i=-2;i<=2;i++)oval(i*17,-52+Math.sin(i+t)*6,9,9,'#e6ffff');break;
 case 'bat':for(let i of [-1,1])poly(dark,0,-32,48*i,-60+b,42*i,-29,18*i,-17);oval(0,-29,18,23,dark);for(let i of [-1,1])oval(7*i,-34,4,4,gold);break;
 case 'stool':for(let d of [-1,1])line(wood,9,19*d,-39,24*d,0);box(-32,-49,64,16,pale,5);break;
 case 'ring':oval(0,-24,24,24,gold);oval(0,-24,16,16,wood);poly('#8adcf4',0,-40,-14,-55,0,-69,14,-55);break;
 case 'mail':case 'card':case 'sealed':box(-38,-52,76,52,cream,4);if(k==='mail')line(wood,3,-38,-52,0,-22,38,-52);else{box(-29,-42,18,23,blue);for(let y=-40;y<-17;y+=8)line(wood,3,1,y,29,y)}if(k==='sealed')oval(22,-11,10,10,red);break;
 case 'slot':box(-27,-68,54,68,teal,8);box(-22,-48,44,9,dark);break;
 case 'stamp':box(-26,-18,52,18,red);box(-9,-47,18,36,wood);oval(0,-48,19,17,wood);break;
 case 'carrot':poly('#ed7d28',-9,0,-24,-57,21,-57);oval(0,-57,21,8,'#ff9c42');for(let i=-1;i<=1;i++)line(leaf,9,0,-58,15*i,-80);break;
 case 'rabbit':oval(0,-20,34,21,cream);oval(18,-44,20,18,cream);for(let x of [6,19])oval(x,-67,6,19,cream);oval(27,-46,4,5,dark);break;
 case 'picture':case 'frame':box(-42,-70,84,70,wood);box(-37,-65,74,60,gold);box(-32,-60,64,50,blue);if(k==='picture')at(0,-12,.26,()=>draw('house'));break;
 case 'hidden':draw('door');for(let d of [-1,1])for(let j=0;j<5;j++)oval(d*(38+Math.sin(j)*7),-23*j,21,19,leaf);break;
 case 'stairGem':draw('stairs');at(0,-93,.6,()=>draw('shard'));break;
 case 'map':poly(cream,-43,-62,-12,-74,14,-62,42,-74,42,-10,13,0,-12,-10,-43,0);line(teal,4,-33,-15,-9,-37,12,-29,27,-54);star(27,-54,10,red);break;
 case 'gust':for(let i=0;i<4;i++){line(teal,4,-38,-24*i,16,-24*i+b,42,-24*i-10,24,-24*i-17);oval(-30+i*17,-24*i-8,7,4,leaf)}break;
 case 'balcony':box(-74,-24,148,24,wood);for(let j=-3;j<=3;j++)line(gold,6,j*21,-68,j*21,-15);line(wood,7,-70,-68,70,-68);break;
 case 'shepherd':draw('neighbor',t);line(wood,6,33,0,33,-112,44,-119,53,-113,53,-101);box(-29,-98,58,13,cream,5);break;
 case 'violin':oval(-9,-27,27,26,wood);oval(-5,-54,19,18,wood);oval(-8,-33,7,9,dark);line(dark,7,-8,-14,4,-93);line(gold,3,-8,-14,4,-93);line(wood,4,25,-4,39,-100);break;
 case 'note':oval(-14,-12,15,11,dark);line(dark,7,0,-12,0,-67,22,-49);break;
 case 'storm':case 'cloud':for(let d=-1;d<=1;d++)oval(d*33,-22-20*(1-Math.abs(d)),36,28,k==='storm'?'#52537a':cream);if(k==='storm')for(let j=-1;j<=1;j++)line(blue,6,j*24,-2,j*24-4,15+b);break;
 case 'dress':poly('#a53b65',-32,-88,-8,-94,0,-81,9,-94,33,-88,42,-65,21,-61,16,-46,42,-4,-42,-4,-16,-46,-22,-61,-42,-65);box(-19,-51,38,9,gold);star(0,-72,7,cream);break;
 case 'spider':case 'bee':if(k==='spider')for(let i=0;i<4;i++)for(let d of [-1,1])line(dark,4,d*12,-24,d*35,-44+9*i,d*51,-39+i*13+b);else for(let d of [-1,1])oval(d*22,-52+b,20,26,cream);oval(0,-29,29,27,dark);if(k==='bee')box(-27,-29,54,9,gold);for(let d of [-1,1])oval(d*11,-39,5,6,cream);break;
 case 'web':for(let j=0;j<8;j++){let a=j*Math.PI/4;line(cream,3,0,-34,56*Math.sin(a),-34+43*Math.cos(a))}for(let i=1;i<4;i++){c.beginPath();c.ellipse(0,-34,13*i,10*i,0,0,7);c.stroke()}break;
 case 'tunnel':box(-78,-136,156,75,teal,16);for(let i=-2;i<=2;i++)oval(i*29,-126,26,25,leaf);break;
 case 'child':at(0,0,.68,()=>draw('wave',t));break;
 case 'girl':case 'hurtGirl':at(0,0,.74,()=>lady(k,t));break;
 case 'mother':case 'woman':case 'grandma':lady(k,t);break;
 case 'broom':line(wood,8,0,-21,26,-105);poly(gold,-12,-42,18,-38,21,0,-39,-7);line(red,6,-18,-33,17,-28);break;
 case 'dust':for(let i=0;i<16;i++)oval(Math.cos(i*7+t)*39,-40+33*Math.sin(3*i+t),18,14,'#ae8463b5');break;
 case 'bandage':box(-35,-50,60,48,cream,12);oval(24,-26,19,25,'#efbc86');oval(24,-26,9,13,wood);box(-16,-48,11,44,red);break;
 case 'injured':draw('neighbor');line(cream,10,-24,-58,18,-29,27,-59);box(-21,-94,42,10,cream);break;
 case 'mask':poly(teal,-48,-52,0,-44,48,-52,32,-10,0,0,-32,-10);for(let d of [-1,1])oval(21*d,-29,12,7,cream);break;
 case 'sunflower':line(leaf,8,0,0,0,-50);for(let i=0;i<12;i++)oval(Math.cos(i*.524)*28,-64+Math.sin(i*.524)*28,12,12,gold);oval(0,-64,23,23,wood);break;
 case 'meal':draw('plate');at(0,-19,.74,()=>draw('bread'));break;
 case 'kite':line(wood,3,0,-46,13,-26,-7,-11,18+b,0);poly(red,0,-119,38,-90,0,-44,-38,-90);poly(gold,0,-119,0,-44,-38,-90);break;
 case 'film':oval(0,-39,39,39,dark);for(let j=0;j<5;j++)oval(21*Math.cos(j*1.257),-39+21*Math.sin(j*1.257),9,9,cream);box(1,-7,57,7,dark);break;
 case 'projector':box(-37,-50,71,45,teal,6);poly(dark,28,-37,58,-49,58,-9,28,-21);for(let x of [-19,19])at(x,-47,.5,()=>draw('film'));break;
 case 'firefly':oval(0,-33,35+b,37+b,'#fff19d75');oval(0,-30,15,20,gold);for(let d of [-1,1])oval(d*16,-52+b,14,16,cream);break;
 case 'scarletRope':case 'azureRope':
  draw('chain');box(-24,-86,48,28,k==='azureRope'?'#1964dc':'#e12d32',4);break;
 case 'chain':for(let i=0;i<5;i++){oval(0,-9-16*i,i%2?4:9,12,gold);oval(0,-9-16*i,i%2?2:5,8,wood)}break;
 case 'lift':box(-75,-10,150,15,wood);line(gold,6,-65,-9,-65,-44,65,-44,65,-9);oval(0,-44,18,18,dark);line(pale,5,0,-44,16,-62,24,-62);break;
 case 'boat':poly(wood,-115,-31,117,-31,80,4,-89,4);line(gold,5,-115,-31,117,-31);line(wood,7,-45,-32,-45,-110);poly(cream,-42,-110,43,-44,-42,-44);break;
 case 'magnet':line(red,22,-22,-70,-22,-25,-12,-15,12,-15,22,-25,22,-70);for(let x of [-33,11])box(x,-74,22,19,cream);break;
 case 'sparkBomb':oval(0,-30,31,30,'#7943ba');star(0,-30,20,cream);star(5,-66,15+b,gold);break;
 case 'cracked':for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)box(i*39-18,-24*j-23,37,22,j%2?'#a77756':'#bb9476',4);line(dark,6,13,-96,-14,-68,6,-43,-8,-8);break;
 case 'honey':box(-29,-55,58,55,'#dc7327',17);box(-19,-64,38,16,wood);box(-26,-51,52,20,gold,7);for(let i of [-15,4,16])oval(i,-39,5,10+i*.45,gold);star(0,-18,12,cream);break;
 case 'plate':oval(0,-13,46,13,'#9ac2e4');oval(0,-18,43,13,cream);oval(0,-18,32,8,'#c7e5ef');break;
 case 'wagon':poly(red,-54,-50,54,-50,39,-13,-39,-13);line(gold,6,-54,-50,54,-50);for(let x of [-28,28]){oval(x,-12,15,15,dark);oval(x,-12,8,8,pale)}break;
 case 'corn':case 'sprout':line(leaf,7,0,0,0,-48);oval(0,-44,17,33,gold);for(let j=-1;j<=1;j++)for(let i=0;i<5;i++)oval(j*9,-23-i*10,3.7,4,'#ffe582');for(let d of [-1,1])poly(leaf,0,0,0,-15,35*d,-49,24*d,-9);break;
 case 'palm':line(wood,13,-12,0,3,-75);for(let i of [-1,1]){poly(teal,0,-69,28*i,-90,53*i,-55,30*i,-67);poly(leaf,0,-71,11*i,-109,46*i,-106,18*i,-94);oval(i*9,-62,9,9,wood)}break;
 case 'chapel':draw('house',t);box(-16,-128,32,48,cream);poly(red,-26,-124,0,-163,26,-124);at(0,-92,.48,()=>draw('bell',t));break;
 case 'wolf':oval(-8,-31,42,23,'#46516b');for(const x of [-37,3])box(x,-28,13,28,'#293248',4);poly('#26334b',-4,-56,2,-94,18,-73,40,-93,42,-50);oval(21,-56,27,24,'#62758a');oval(31,-45,21,12,'#dddcd3');oval(49,-48,6,6,'#202c40');oval(21,-62,5,5,'#ffdd77');break;
 case 'lion':oval(-14,-31,42,24,pale);for(let x of [-38,2])box(x,-28,13,28,gold,4);oval(14,-58,40,42,wood);oval(21,-58,28,26,gold);for(let i of [13,35])oval(i,-60,4,6,dark);oval(24,-45,13,8,cream);oval(24,-51,6,4,dark);break;
 case 'book':box(-32,-69,64,69,red,4);box(-26,-65,56,59,cream);box(-31,-61,59,58,'#a2343e');line(gold,4,-21,-58,-21,-6);star(4,-33,15,gold);break;
 case 'balloon':line(gold,3,-21,-80,-12,-20,12,-20,21,-80);oval(0,-91,34,40,red);oval(0,-91,16,40,gold);at(0,-5,.46,()=>draw('wave',t));box(-21,-15,42,16,wood);break;
 case 'runner':{
 const a=13*Math.sin(t*16);
 for(let d of [-1,1]){line('#67443b',12,0,-33,d*a,-8);oval(d*a+2,-5,9,5,pale)}
 poly('#b6814b',-16,-67,16,-67,23,-26,8,-31,-18,-25);box(-16,-45,34,5,wood);
 oval(0,-84,22,22,'#663925');oval(7,-82,17,18,pale);
 poly('#633724',-23,-92,-7,-110,4,-104,20,-105,25,-92,8,-97,3,-86,-8,-73,-18,-72);
 oval(15,-84,2.7,4,dark);line(wood,2,14,-73,19,-75);
 line('#eaa977',8,-8,-59,-10-a,-46,1-a,-42);break}
 case 'fountain':box(-46,-30,92,28,'#667d89');oval(0,-28,49,15,blue);box(-8,-82,16,57,'#88b7ba');oval(0,-80,24,7,teal);for(let i of [-1,1])line('#7ee4f7',6,0,-83,i*11,-101+b,i*20,-83,i*27,-32);break;
 case 'oil':box(-27,-78,54,78,dark,8);box(-26,-53,52,30,wood);oval(0,-39,8,11,gold);break;
 case 'water':box(-24,-41,48,41,blue,6);oval(0,-40,24,6,'#71eeff');line(cream,3,-22,-42,-9,-59,12,-59,23,-42);break;
 case 'droplet':poly('#2bb6de',0,-82,-18,-52,-28,-33,28,-33,17,-57);oval(0,-29,28,29,'#2bb6de');oval(-10,-31,10,15,'#8cf4f8');oval(-13,-34,4,6,'#e3ffff');break;
 case 'dog':case 'cat':case 'mousePet':oval(0,-28,35,22,k==='cat'?gold:wood);oval(19,-51,22,19,k==='cat'?gold:pale);for(let i of [-1,1]){let x=19+i*12;poly(k==='cat'?gold:wood,x-9,-60,x,-86,x+10,-58);oval(x,-48,3,5,dark);oval(i*17,-7,10,7,pale)}line(k==='cat'?gold:wood,8,-24,-23,-44,-31,-48,-55);break;
 case 'sugar':case 'salt':box(-17,-52,34,52,k==='salt'?cream:'#fca9ac',7);box(-19,-58,38,14,k==='salt'?blue:red);for(let i=-1;i<=1;i++)oval(i*9,-39,2,2,dark);break;
 case 'feather':oval(0,-45,15,38,cream);line(wood,3,0,-62,-9,-9);break;
 case 'rock':poly('#4e4655',-39,-3,-36,-41,-13,-63,17,-60,35,-34,37,-2);poly('#877e89',-36,-41,-13,-63,17,-60,35,-34,-6,-24);break;
 case 'switch':case 'speaker':box(-28,-62,56,61,dark,7);if(k==='switch'){box(-14,-49,28,32,cream);box(-12,-44,24,11,red)}else{oval(0,-31,21,21,wood);oval(0,-31,12,12,dark)}break;
 case 'lakePool':case 'reedPool':{
  const reeds=k==='reedPool'
  oval(0,-8,65,22,reeds?'#785633':'#d7b375')
  oval(0,-13,62,19,reeds?'#61954b':'#249ce9')
  if(reeds){
   for(const x of [-40,-26,32,45]){
    line('#325732',5,x,-15,x-6,-61)
    box(x-11,-76,10,24,'#844421',5)
   }
   at(0,-12,.36,()=>draw('lily'))
  }else{
   for(const x of [-32,8])line(cream,4,x,-16,x+23,-16)
   poly(cream,-4,-30,-4,-76,29,-30)
   poly(wood,-26,-28,35,-28,21,-17,-15,-17)
  }
  break
 }
 case 'lily':oval(0,0,69,16,leaf);at(0,-2,.43,()=>draw('flower'));break;
 case 'sunset':oval(0,-58,50,50,'#bf536f');oval(0,-39,32,32,gold);box(-47,-42,94,27,wood);line(red,5,-37,-35,37,-35);break;
 case 'hatch':case 'pad':box(-55,-12,110,15,dark);box(-45,-18,90,12,red);break;
 case 'shop':box(-72,-88,144,88,wood);box(-63,-75,126,51,dark);for(let i=-3;i<=3;i++){box(i*22-11,-110,22,45,i%2?red:cream,5);oval(i*18,-27,9,9,i%2?leaf:gold)}break;
 case 'sack':case 'sackMob':case 'bag':oval(0,-32,35,33,k==='bag'?blue:'#c78943');poly(pale,-14,-54,-26,-74,23,-74,13,-54);box(-16,-59,32,6,wood);for(let i of [-1,1]){oval(i*10,-34,5,7,dark);oval(i*16,-6+b*i,9,6,wood)}break;
 case 'target':box(-4,-65,8,65,wood);for(let i=4;i>0;i--)oval(0,-53,10*i,10*i,i%2?cream:red);break;
 case 'egg':oval(0,-29,22,30,cream);oval(-5,-36,9,13,'white');break;
 case 'pan':oval(0,-17,45,15,dark);line(dark,8,25,-15,66,-40);break;
 case 'mill':poly(pale,-43,0,43,0,23,-108,-23,-108);poly(red,-42,-99,0,-143,42,-99);at(0,-94,1,()=>{c.rotate(t);for(let j=0;j<4;j++){c.rotate(Math.PI/2);box(0,-11,73,13,wood)}});break;
 case 'snake':line('#23523b',22,-32,-9,22,-9,5,-29,19,-46);oval(21,-49,22,16,leaf);oval(29,-54,4,6,dark);line(red,3,36,-44,50,-41);break;
 case 'pipe':poly(wood,-29,0,29,0,42,-77,-42,-77);for(let i=0;i<3;i++)box(-35,-17-21*i,70,9,gold);oval(0,-74,46,13,red);oval(0,-75,39,9,dark);break;
 case 'east':case 'west':box(-5,-80,10,80,wood);box(-34,-86,68,49,teal,6);text(k==='east'?'→':'←',0,-52,32);break;
 case 'orange':oval(0,-32,32,32,'#ff831b');oval(-9,-43,8,10,gold);oval(11,-66,16,7,leaf);break;
 case 'moonGate':case 'sunGate':arch(0,0,117,177,wood);arch(0,0,96,165,k==='moonGate'?dark:'#e58e24');at(0,-43,.76,()=>draw(k==='moonGate'?'moon':'sunrise'));break;
 case 'scarf':line(red,16,-24,-27,0,-74,26,-8);break;
 case 'relic':poly('#d69c52',-8,-19,-8,-96,0,-115,9,-97,9,-19);box(-25,-34,50,9,wood);box(-6,-28,12,27,wood);break;
 case 'crest':poly(blue,-40,-84,40,-84,29,-26,0,0,-29,-26);star(0,-52,24,gold);break;
 case 'squareKey':case 'arrowKey':box(-5,-46,10,46,gold);box(0,-13,18,9,gold);if(k==='squareKey')box(-24,-82,48,48,gold);else poly(gold,-32,-47,0,-92,32,-47);break;
 case 'jar':draw('pot');star(0,-24,14,gold);break;
 case 'bread':oval(0,-23,39,23,wood);oval(0,-29,39,22,'#e5a04a');for(let i=-1;i<=1;i++)line(cream,5,i*17-3,-47,i*17+4,-32);break;
 case 'duck':oval(0,1,45,7,'#fff9ce65');oval(0,-19,34,18,gold);oval(17,-40,18,18,gold);oval(22,-42,4,4,dark);poly(red,30,-40,50,-36,30,-31);oval(-11,-21,19,10,pale);line('#f6df93',2,-22,-24,-11,-20,-5,-21);oval(23,-43,1.5,1.5,cream);break;
 case 'pine':case 'sapling':case 'branch':box(-9,-116,18,116,wood);if(k==='pine'){for(let j=0;j<3;j++)poly(j===1?teal:leaf,-61+j*9,-45-j*39,0,-144-j*39,61-j*9,-45-j*39)}
 else{oval(0,-106,48,44,teal);oval(-23,-127,37,34,leaf);if(k==='branch')line(wood,14,-49,-70,51,-70)}break;
 case 'cactus':line(teal,19,0,-3,0,-110);line(teal,14,-32,-63,-32,-42,27,-42,27,-83);oval(0,-113,9,8,red);break;
 case 'donkey':case 'sheep':case 'cow':case 'horse':{
 const wool=k==='sheep',horse=k==='horse'||k==='donkey',coat=k==='donkey'?'#93847e':horse?'#a95729':cream;
 if(k==='donkey')for(let d of [-1,1])line('#75645e',9,28,-71,31+d*13,-116);
 for(let d of [-1,1])line(dark,10,d*20,-6,d*20,-49);
 oval(0,-48,40,26,coat);
 if(wool)for(let j=0;j<9;j++)oval(32*Math.cos(j*.7),-55+18*Math.sin(j*.7),15,15,cream);
 if(!horse&&!wool){oval(-18,-52,16,14,dark);poly(gold,0,-83,-8,-108,38,-80,60,-107,52,-75)}
 if(horse){line(wood,16,-33,-53,-52,-48,-62,-18);line(dark,22,9,-62,20,-108);poly(wood,13,-99,10,-128,29,-105,46,-127,44,-94);oval(24,-81,22,37,coat)}
 oval(29,-75,22,23,wool?dark:coat);oval(36,-63,17,10,wool?'#a37e70':pale);for(let d of [-1,1]){oval(30+d*10,-80,4,5,wool?cream:dark);oval(35+d*6,-64,2,2,dark)}break}
 case 'rail':case 'pen':for(let d of [-1,1])box(d*62-5,-81,10,81,wood);for(let j=0;j<2;j++)box(-72,-62+j*30,144,12,pale);break;
 case 'whiteSail':case 'purpleSail':box(-4,-136,8,132,wood);poly(k==='whiteSail'?'#fffdf5':'#9a50ca',-49,-20,-4,-145,65,-20);poly(wood,-70,-23,70,-23,45,0,-45,0);break;
 case 'plant':case 'seed':case 'leaves':case 'flower':line(teal,7,0,0,0,-71);for(let d of [-1,1])oval(d*17,-42,20,12,leaf);if(k==='flower'){for(let j=0;j<7;j++)oval(Math.cos(j*.9)*22,-77+Math.sin(j*.9)*22,15,15,'#ff78aa');oval(0,-77,17,17,gold)}break;
 case 'soil':case 'sand':case 'paper':oval(0,-8,78,24,k==='sand'?gold:k==='paper'?cream:wood);if(k==='sand')at(0,-9,.6,()=>draw('shell'));break;
 case 'cheese':poly(gold,-43,-4,40,-4,40,-47,-43,-32);poly(cream,-43,-32,4,-60,40,-47);for(let j=-1;j<2;j++)oval(22*j,-20+6*j,6,6,'#d78518');break;
 case 'mouse':oval(0,-22,32,19,'#80778d');for(let i of [-1,1])oval(i*14,-46,14,14,'#cf8490');oval(0,-31,19,19,'#96869c');oval(0,-19,5,5,dark);for(let i of [-1,1])oval(i*7,-34,3,4,dark);break;
 case 'moon':case 'sunrise':oval(0,-78,51,51,k==='moon'?'#404678':'#ec7543');oval(0,-78,34,34,k==='moon'?cream:gold);if(k==='moon')oval(14,-87,29,29,'#404678');else for(let j=0;j<3;j++)box(-54,-71+j*13,108,9,teal);break;
 case 'buoy':case 'buoyShard':oval(0,-10,38,12,dark);box(-19,-73+b,38,66,red,12);box(-19,-46+b,38,21,cream);if(k==='buoyShard')at(0,-107+b,1,()=>draw('shard'));break;
 case 'table':case 'chair':for(let d of [-1,1])box(d*(k==='table'?51:22)-5,-55,10,55,wood);if(k==='chair')box(-30,-103,60,43,pale);box(k==='table'?-71:-34,-64,k==='table'?142:68,14,wood);if(k==='table')oval(0,-64,28,9,cream);break;
 case 'sluice':box(-66,-123,132,123,wood);for(let k=0;k<6;k++)box(-61,-120+k*20,122,16,'#bf7843');oval(0,-54,19,19,dark);oval(0,-54,13,13,gold);break;
 case 'raft':case 'dock':case 'log':case 'debris':case 'hollow':for(let i=0;i<(k==='raft'||k==='dock'?5:1);i++){box(-95,-27-i*12,190,27,wood,12);box(-93,-25-i*12,183,15,pale,7);for(let d of [-1,1])box(d*66,-25-i*12,7,24,wood)}if(k==='hollow'){oval(0,-27,33,23,dark);at(0,-29,.62,()=>draw('shard'))}break;
 case 'stone':case 'island':case 'snow':case 'grotto':oval(0,-9,83,k==='grotto'?81:31,'#50617a');oval(0,-22,77,24,k==='island'?leaf:k==='snow'?cream:'#94a0aa');if(k==='grotto')arch(0,-4,100,72,dark);if(k==='island')at(0,-68,.87,()=>draw('shard'));break;
 case 'L':case 'Z':case 'S':case 'U':case 'R':case 'N':text(k,0,-10,76,wood);text(k,0,-15,76,gold);break;
 case 'ice':box(-36,-69,72,69,'#93e4fb',12);line(cream,6,-26,-22,4,-59);line('#dff',5,-6,-17,24,-47);break;
 case 'ink':case 'purple':box(-31,-47,62,47,k==='ink'?'#191424':'#9d44c8',14);box(-18,-61,36,22,k==='ink'?'#191424':'#9d44c8');box(-13,-68,26,10,pale);break;
 case 'shell':for(let i=-3;i<=3;i++)line('#f69071',12,0,-4,i*10,-54+i*i*3);for(let i=-3;i<=3;i++)line(cream,2,0,-4,i*10,-54+i*i*3);break;
 case 'mount':poly('#626787',-91,0,0,-145,91,0);poly(cream,-43,-76,0,-145,43,-76,17,-84,0,-66,-17,-85);break;
 case 'mosquito':for(let i of [-1,1]){oval(i*24,-44+b,25,10,'#cdf4f9');line(dark,4,0,-31,i*31,-27,i*39,-12)}oval(0,-38,13,28,dark);oval(0,-54,18,15,red);line(dark,4,6,-48,29,-26);break;
 case 'whistle':box(-30,-53,76,21,gold);oval(-18,-34,24,24,gold);oval(-18,-34,13,13,wood);break;
 case 'engine':box(-76,-78,146,58,red,10);box(-66,-123,61,67,teal);box(-56,-114,39,34,cream);box(29,-115,25,43,dark);box(21,-115,42,14,dark);for(let j=-1;j<=1;j++){oval(j*48,-18,21,21,dark);oval(j*48,-18,11,11,gold)}break;
 case 'boot':box(-31,-80,46,78,wood,10);box(-30,-34,77,33,wood,13);box(-32,-83,49,15,pale);box(-29,-11,74,11,dark);break;
 case 'boy':case 'neighbor':case 'wave':case 'guard':case 'king':case 'apprentice':person(k,t);break;
 case 'coin':oval(0,-2,15,18,'#ad571d');oval(0,-5,15,18,'#ffcd39');oval(0,-6,11,14,'#ea9425');oval(-2,-7,9,12,'#ffce3e');line('#fff3a0',3,-3,-14,-3,-2);break;
 case 'shard':poly('#fff6bc',0,-37,20,-6,0,24,-20,-6);poly('#40dbe4',0,-29,14,-6,0,17,-14,-6);poly('#1574a5',14,-6,0,17,-14,-6);poly('#ceffff',0,-29,0,-6,-14,-6);break;
 case 'crate':case 'stack':crate(0,0);if(k==='stack')for(let i of [-66,66,132,-132])crate(i,0);break;
 case 'spring':crate(0,0);line(cream,5,-15,-26,0,-43,15,-26);box(-34,-68,68,9,teal);break;
 case 'chest':arch(0,-23,77,39,wood);box(-39,-34,78,33,'#b94e25',4);for(let d of [-30,23])box(d,-55,8,54,gold);box(-40,-37,80,6,gold);box(-9,-39,18,19,gold,4);oval(0,-30,4,5,dark);break;
 case 'mana':case 'star':star(0,-25+b,39,cream);star(0,-25+b,32,k==='mana'?'#5fe4f5':gold);if(k==='mana')text('+1',0,-20+b,18,dark);break;
 case 'chimney':box(-25,-96,50,96,wood);for(let i=0;i<5;i++)box(-25,-i*18-7,50,4,pale);box(-32,-101,64,13,red);break;
 case 'house':case 'castle':case 'city':case 'door':case 'window':{
 let h=k==='window'?107:0;
 box(-78,-128-h,156,128,'#ebac69');box(-69,-120-h,138,120,'#ffe2a0');
 if(k==='house'||k==='window'||k==='door'){poly(wood,-97,-109,0,-194,97,-109);poly(red,-96,-120,0,-202,96,-120);oval(0,-147,13,13,gold)}
 else for(let i of [-1,0,1]){
 let y=i?-149:-180;box(i*62-26,y,52,-y,'#9296a7');for(let j=-1;j<=1;j++)box(i*62+j*20-6,y-17,12,22,'#c9c6bc');box(i*62-5,y+18,10,25,dark);
 if(k==='city'){poly(teal,i*62-36,y-12,i*62,y-66,i*62+36,y-12);box(i*62-15,y+50,29,10,gold)}}
 arch(0,0,81,110,wood);arch(0,0,68,102,dark);
 if(k==='house')for(const d of [-1,1]){box(d*55-10,-83,20,31,blue,4);box(d*55-2,-83,4,31,cream)}
 if(k==='window'){box(-54,-157,108,110,wood);box(-45,-148,90,92,'#91dce3');box(-62,-56,124,12,red);box(-68,-42,136,42,'#c77d46')}
 break}
 case 'gate':case 'lock':case 'arch':
 for(let i of [-1,1])box(i*75-8,-162,16,165,wood);
 box(-93,-170,186,22,pale);if(k==='lock'){for(let i=-3;i<=3;i++)box(i*20-7,-92,14,92,wood);box(-73,-50,146,10,pale);arch(0,-41,27,30,gold);box(-18,-50,36,27,gold,4);oval(0,-38,6,8,dark)}break;
 case 'redDye':case 'blueDye':case 'yellowDye':case 'barrel':case 'juice':case 'pot':case 'basket':case 'soup':case 'drum':{
 const pot=k==='pot'||k==='soup',r=pot?dark:wood;
 box(-37,-47,74,47,r,16);oval(0,-43,38,13,pale);oval(0,-43,33,10,k==='redDye'?'#fc2b26':k==='blueDye'?'#1678ff':k==='yellowDye'? '#ffef00':k==='drum'?cream:k==='juice'?'#93369e':k==='soup'?red:r);
 if(pot)for(let d of [-1,1])line(r,7,d*30,-36,d*47,-36,d*36,-21);
 else {box(-36,-21,72,5,pale);if(k==='basket')line(wood,6,-32,-37,-22,-79,23,-79,32,-37)}
 if(k.endsWith('Dye'))oval(0,-24,11,16,k==='redDye'?'#fc2b26':k==='blueDye'?'#1678ff':'#ffef00');break}
 case 'linen':case 'redLine':line(wood,4,-88,-118,88,-118);box(-50,-120,100,66,k==='linen'?cream:red,5);for(let i of [-39,39])box(i,-128,7,16,pale);break;
 case 'bed':box(-58,-47,116,45,wood);box(-54,-61,108,32,cream,8);box(-14,-62,67,38,blue);text('Z z',-20,-77+b,25,dark);break;
 case 'milk':case 'jug':box(-23,-59,46,59,k==='milk'?cream:blue,13);box(-12,-77,24,28,k==='milk'?cream:blue);box(-15,-78,30,10,red);box(-22,-39,44,20,k==='milk'?'#45a7b9':teal);oval(0,-29,6,8,cream);break;
 case 'greenTile':case 'redTile':case 'boards':case 'skylight':case 'bridge':case 'steps':case 'stairs':
 for(let i=0;i<4;i++)box(-62,-i*9-12,124,10,k==='greenTile'?'#40de61':k==='redTile'?red:k==='skylight'?blue:i%2?wood:pale,2);
 if(k==='boards')line(dark,4,-14,-37,4,-27,-5,-17,11,-4);break;
 case 'wheat':for(let i=-3;i<=3;i++){let x=i*15;line(wood,3,x,0,x+b,-58);oval(x+b,-56,6,18,gold);poly('#da8623',x,-19,x-10,-40,x,-31)}break;
 case 'fire':poly(red,-37,-4,-28,-52,-18,-31,0,-84,29,-52,36,-3);poly(gold,-22,-3,0,-52+b,21,-2);break;
 case 'grape':for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){let x=(i-(3-j)/2)*16,y=-37+j*14;oval(x,y,10,10,'#6b3287');oval(x-3,y-3,4,4,'#c281e5')}oval(9,-55,18,8,leaf);break;
 case 'apple':oval(0,-22,24,25,red);oval(-8,-31,6,8,'#ffa989');oval(12,-49,13,7,leaf);break;
 case 'mud':case 'pool':oval(0,-3,85,23,k==='mud'?'#744432':'#56c3cb');oval(13,-7,47,6,k==='mud'?'#a86d44':'#b3f1ea');break;
 case 'south':case 'north':case 'sign':case 'mark':case 'flag':box(-4,-104,8,105,wood);box(-40,-109,80,60,k==='mark'?gold:k==='flag'?red:teal,8);text(k==='north'?'↑':k==='south'?'↓':'➜',0,-65,36);break;
 case 'hill':oval(0,4,96,56,leaf);at(0,-44,.65,()=>draw('flag'));break;
 case 'fish':poly('#f17738',6,-28,46,-54,40,-9);oval(-6,-32,36,21,'#ffa435');oval(-20,-37,6,6,dark);for(let i=-2;i<=2;i++)line('#eae0bc',2,i*16-10,-60,i*16+14,-3);break;
 case 'dove':case 'crow':case 'butterfly':{
 const f=k==='dove'?cream:k==='crow'?dark:'#e76f38';let y=-81+b;
 oval(0,y,24,15,f);oval(16,y-14,12,13,f);poly(gold,25,y-15,40,y-10,26,y-8);oval(18,y-17,3,3,dark);
 for(let d of [-1,1])poly(f,d*8,y,d*51,y-31+b*6,d*34,y+2);break}
 case 'nest':case 'stump':box(-36,-37,72,37,wood,13);oval(0,-34,38,13,pale);if(k==='nest')for(let i=-1;i<=1;i++)oval(i*15,-43,9,12,cream);break;
 case 'thorn':for(let i=-5;i<=5;i++)poly(teal,i*28-16,0,i*28,-44,i*28+15,0);break;
 case 'crown':poly(gold,-37,-53,-16,-31,0,-62,16,-31,37,-53,29,-5,-29,-5);box(-31,-12,62,8,'#e2882a');oval(0,-23,7,9,red);break;
 case 'hat':oval(0,-10,48,13,wood);box(-30,-47,60,39,wood,14);box(-30,-26,60,12,red);break;
 case 'lever':box(-34,-18,68,18,wood);line(dark,10,0,-12,23,-65);oval(23,-65,15,15,red);break;
 case 'lamp':case 'darkLamp':box(-26,-72,52,63,wood);box(-18,-63,36,46,k==='lamp'?gold:dark);poly(dark,-36,-71,0,-94,36,-71);if(k==='lamp')oval(0,-40,12,19,cream);break;
 case 'bell':oval(0,-8,10,12,wood);arch(0,-12,53,63,gold);box(-36,-21,72,11,'#efa22b',4);oval(-12,-47,6,17,cream);line(wood,5,0,-75,0,-124);break;
 case 'well':box(-66,-43,132,43,'#827475',10);oval(0,-44,69,22,'#cabad0');oval(0,-44,54,16,dark);text('↓',0,-69+b,50,gold);break;
 case 'key':oval(0,-54,23,23,gold);oval(0,-54,12,12,wood);box(-5,-35,10,36,gold);box(0,-12,18,10,gold);break;
 case 'bug':oval(0,-20,32,22,dark);oval(0,-28,30,22,red);for(let i of [-1,1]){oval(i*12,-22,9,12,cream);oval(i*12,-19,4,6,dark);oval(i*24,-4,9,5,dark)}break;
 }
 }
 return {box,oval,poly,line,text,at,star,draw}
}
