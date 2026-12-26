import {heroSpot} from './costume.ts'
// THE DIRECTOR: one place for every change of scene. The player must always know where the hero went and why:
//  - iris:   the picture closes around the hero and opens around the hero in the new place (doors, rooms, the well, the mirror)
//  - card:   the same, with a chapter in the middle: big pictures and ONE spoken sentence (the big challenge, a secret room)
//  - glide:  the hero is carried back to the safe point in a bubble of light, and the camera travels along (falls and hits)
// The level stands still while the director works.
export type Chapter={es:string,art:string[],good?:boolean}
type Act={kind:'iris',t:number,shot:HTMLCanvasElement|null,x:number,y:number,chapter:Chapter|null,heard:boolean,opened:boolean}|
 {kind:'glide',t:number,time:number,from:number[],to:number[],s:any}
const irisClose=.42,irisOpen=.5,irisPause=.12
const irisEase=(n:number)=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x)}
export function director(canvas:HTMLCanvasElement,view:()=>{w:number,h:number},say:(es:string,done:()=>void)=>void,sfx:(name:string)=>void,/** the page itself writes the sentence, as a strip of pictures */strip=false){
 let act:Act|null=null
 const spot=()=>{const {w}=view(),k=w/canvas.width;return {x:heroSpot.x*k,y:heroSpot.y*k,k:heroSpot.k*k}}
 const inside=(p:{x:number,y:number,k:number})=>{const {w,h}=view();return {x:Math.min(w*.9,Math.max(w*.1,p.x)),y:Math.min(h*.85,Math.max(h*.2,p.y-50*p.k))}}
 /** Call it BEFORE the new scene is drawn: the canvas still holds the old picture. */
 function iris(chapter:Chapter|null=null){
  let shot:HTMLCanvasElement|null=null
  try{shot=document.createElement('canvas');shot.width=canvas.width;shot.height=canvas.height;shot.getContext('2d')!.drawImage(canvas,0,0)}catch{shot=null}
  act={kind:'iris',t:0,shot,...inside(spot()),chapter,heard:false,opened:false};sfx('flip')
 }
 function glide(s:any,from:number[],to:number[]){
  const far=Math.hypot(to[0]-from[0],to[1]-from[1],(to[2]-from[2])*.4)
  act={kind:'glide',t:0,time:Math.min(1.05,Math.max(.5,far/16)),from,to,s};sfx('pop')
 }
 /** Chapter cards leave when the sentence has been heard; a tap skips the rest. */
 function tap(){if(act?.kind==='iris'&&act.chapter&&act.t>irisClose+.55&&!act.opened)act.heard=true}
 function stay(a:Act){return a.kind==='iris'&&!!a.chapter&&!a.opened&&a.t>=irisClose+irisPause&&(!a.heard||a.t<irisClose+(strip?2.8:1.5))&&a.t<irisClose+9}
 function step(dt:number){
  if(!act)return false
  if(act.kind==='glide'){act.t+=dt;if(act.t>=act.time)act=null;return true}
  const before=act.t;act.t+=dt
  if(act.chapter&&before<irisClose&&act.t>=irisClose){const mine=act;say(act.chapter.es,()=>{mine.heard=true})}
  if(!act.opened&&act.t>=irisClose+irisPause&&!stay(act)){act.opened=true;act.t=irisClose+irisPause}
  if(act.opened&&act.t>=irisClose+irisPause+irisOpen)act=null
  return true
 }
 /** Draws the level through the director. `scene` paints the current state of the level. */
 function draw(c:CanvasRenderingContext2D,scene:()=>void){
  const {w,h}=view(),a=act
  if(!a){scene();return}
  if(a.kind==='glide'){
   const k=irisEase(a.t/a.time),s=a.s,now=[s.x,s.y,s.z],lift=Math.sin(k*Math.PI)
   s.x=a.from[0]+(a.to[0]-a.from[0])*k;if(typeof s.y==='number')s.y=a.from[1]+(a.to[1]-a.from[1])*k+lift*1.1;if(typeof s.z==='number')s.z=a.from[2]+(a.to[2]-a.from[2])*k
   scene();s.x=now[0];if(now[1]!==undefined)s.y=now[1];if(now[2]!==undefined)s.z=now[2]
   const p=spot(),r=72*Math.max(.34,p.k),y=p.y-52*p.k
   c.save();const g=c.createRadialGradient(p.x-r*.3,y-r*.35,r*.1,p.x,y,r);g.addColorStop(0,'#ffffffcc');g.addColorStop(.35,'#8ef3ff44');g.addColorStop(.86,'#5fdcff55');g.addColorStop(1,'#e9ffffdd')
   c.globalAlpha=Math.min(1,a.t*7,(a.time-a.t)*7+.15);c.fillStyle=g;c.beginPath();c.arc(p.x,y,r,0,6.283);c.fill();c.lineWidth=3;c.strokeStyle='#ffffff';c.stroke()
   for(let i=0;i<7;i++){const q=i*.9+a.t*5,d=r*(1.12+.5*((i*.37+a.t*1.3)%1));c.fillStyle=i%2?'#ffffff':'#8ef3ff';c.globalAlpha*=.96;c.beginPath();c.arc(p.x+Math.cos(q)*d,y+Math.sin(q)*d,3,0,6.283);c.fill()}
   c.restore();return
  }
  const big=Math.hypot(w,h),ring=(x:number,y:number,r:number)=>{
   c.save();c.fillStyle='#070a2c';c.beginPath();c.rect(0,0,w,h);c.arc(x,y,Math.max(.1,r),Math.PI*2,0,true);c.fill()
   if(r>2){c.lineWidth=5;c.strokeStyle='#7fe9ff';c.shadowColor='#35e8ff';c.shadowBlur=18;c.beginPath();c.arc(x,y,r,0,6.283);c.stroke()}
   c.restore()
  }
  if(!a.opened){
   if(a.shot)c.drawImage(a.shot,0,0,w,h);else{c.fillStyle='#070a2c';c.fillRect(0,0,w,h)}
   const k=irisEase(a.t/irisClose);ring(a.x,a.y,big*(1-k)*(1-k*.4))
   if(a.chapter&&a.t>irisClose)card(c,a.chapter,a.t-irisClose,w,h)
   return
  }
  scene();const p=inside(spot()),k=irisEase((a.t-irisClose-irisPause)/irisOpen);ring(p.x,p.y,big*k*k)
 }
 /** Long cards are read like subtitles: the sentence the voice is on (about 14 letters a second). */
 function spokenPart(line:string,t:number){
  if(line.length<=44)return line
  const parts=(line.match(/[^.!?]+[.!?]+/g)??[line]).map(x=>x.trim());let at=t*14.5
  for(const p of parts){if(at<p.length)return p;at-=p.length}
  return parts[parts.length-1]
 }
 function card(c:CanvasRenderingContext2D,ch:Chapter,t:number,w:number,h:number){
  const wide=w>h,glow=ch.good?'#ffd25a':'#35e8ff',cy=h*(wide?.325:.4),n=strip&&ch.art.length<2?0:ch.art.length,size=Math.min(wide?h*.32:w*.21,w/(n+.8)*.8)
  c.save();c.globalAlpha=irisEase(t/.25)
  const bg=c.createRadialGradient(w/2,cy,10,w/2,cy,Math.max(w,h)*.75);bg.addColorStop(0,ch.good?'#5a3a12':'#1c3f8f');bg.addColorStop(.6,'#0d1450');bg.addColorStop(1,'#050820');c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.save();c.translate(w/2,cy);c.rotate(t*.12);c.fillStyle=glow;c.globalAlpha*=.1;for(let i=0;i<14;i++){c.rotate(6.283/14);c.beginPath();c.moveTo(0,0);c.lineTo(-w*.09,-Math.max(w,h));c.lineTo(w*.09,-Math.max(w,h));c.fill()}c.restore()
  c.textAlign='center';c.textBaseline='middle'
  for(const [i,art] of ch.art.slice(0,n).entries()){
   const k=Math.min(1,Math.max(0,(t-.12-i*.2)/.3)),pop=k<=0?0:1+Math.sin(k*Math.PI)*.35*(1-k)-Math.pow(1-k,3),x=w/2+(i-(n-1)/2)*size*1.32
   if(pop<=0)continue
   c.save();c.translate(x,cy+Math.sin(t*2.6+i)*4);c.scale(pop,pop);c.fillStyle='#ffffff18';c.strokeStyle=glow;c.lineWidth=3;c.shadowColor=glow;c.shadowBlur=22;c.beginPath();c.roundRect(-size*.6,-size*.6,size*1.2,size*1.2,size*.3);c.fill();c.stroke();c.shadowBlur=0
   c.fillStyle='#ffffff';c.font=size*.74+'px "Apple Color Emoji","Noto Color Emoji",system-ui';c.fillText(art,0,size*.04);c.restore()
  }
  if(strip){c.restore();return}
  const font=Math.min(wide?h*.085:w*.068,34),rows:string[]=[''];c.font='900 '+font+'px system-ui'
  for(const word of spokenPart(ch.es,t).split(' ')){const row=rows.length-1;if(c.measureText(rows[row]+word).width>w*.86)rows.push(word+' ');else rows[row]+=word+' '}
  c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#050820'
  for(const [i,row] of rows.entries()){const y=cy+size*.6+font*(wide?1.1:1.5)+i*font*1.25;c.strokeText(row.trim(),w/2,y);c.fillStyle='#ffffff';c.fillText(row.trim(),w/2,y)}
  c.restore()
 }
 return {iris,glide,tap,step,draw,busy:()=>!!act,act:()=>act&&{kind:act.kind,t:act.t,card:act.kind==='iris'&&!!act.chapter,es:act.kind==='iris'&&!act.opened&&act.t>irisClose&&act.chapter?act.chapter.es:'',art:act.kind==='iris'&&act.chapter?act.chapter.art.length:0,opened:act.kind==='iris'&&act.opened},reset(){act=null}}
}
