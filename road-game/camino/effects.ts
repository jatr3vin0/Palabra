import {ink} from './art.ts'
export type Echo={x:number,y:number,room:number,time:number,art:string,action:string,held:string}
export function impression(s:{clock:number,carry:string,echoes:Echo[]},room:number,x:number,y:number,art:string,action:string){
 s.echoes.push({time:s.clock,room,x,y,art,action,held:s.carry});
 if(s.echoes.length>9)s.echoes.shift()
}
export function response(c:CanvasRenderingContext2D,e:Echo,age:number){
 const {draw,at,star,oval,poly,line,box}=ink(c);
 const {art,action,held}=e;
 const a=Math.min(1,age*1.55),b=Math.sin(a*Math.PI);
 const gold='#ffcc54',cream='#fff6d4',wood='#7a4036',green='#60b965';
 const is=(...codes:string[])=>codes.includes(action);
 c.save();c.globalAlpha*=Math.max(0,Math.min(1,(4-age)*1.6));
 if(is('bump','smash','crush','blast','throw','chips','shove')&&art!=='bell'){
  for(let i=0;i<9;i++){
   const h=(i%3+1)*29*b;
   if(a<1)at((i-4)*a*24,-h-(1-a)*60,1,()=>{c.rotate(a*i*2);box(-8,-8,17,14,i%2?wood:gold,2)})
  }
 }else if(art==='bell'||is('ring')){
  at(0,-89,1,()=>{c.rotate(.38*Math.sin(age*17)/(age+1));c.translate(0,89);draw('bell')});
  if(age<1.45)for(let d of [-1,1])for(let j=0;j<3;j++){
   const q=(age*2+j/3)%1;
   line(cream,3,d*(29+42*q),-68,d*(38+42*q),-51,d*(29+42*q),-34)
  }
 }else if(is('plant','sow')){
  line(green,7,0,0,0,-90*a);
  for(let j=0;j<3;j++)oval((j%2?1:-1)*14,-(20+j*21)*a,18*a,7*a,green);
  at(0,-74*a,a,()=>draw('flower',age))
 }else if(is('pour','drain','thaw')){
  for(let i=0;i<13;i++)oval((i-6)*7*a,-(i%3+1)*23*b-4,4,7,'#77dbff')
 }else if(is('bird','mail')&&art==='dove'){
  at(a*170,-100*a-b*70,1,()=>{draw('dove',age);at(0,22,.54,()=>draw('sealed'))})
 }else if(is('open','treasure')||art==='chest'){
  box(-39,-36,78,35,wood,6);box(-39,-35,78,7,gold);
  at(-37,-37,1,()=>{c.rotate(-1.4*a);box(0,-17,76,18,wood,4);box(15,-15,8,15,gold)});
  for(let j=-2;j<=2;j++)at(j*a*19,-41-b*(60-j*j*8),.6,()=>draw('coin',age))
 }else if(is('unlock','leave','openHouse')||art==='gate'||art==='lock'){
  box(-39,-115,78,115,cream,31);box(-45,-65,90,65,cream);
  for(const d of [-1,1])box(d*(22+a*22)-22,-102,44,102,wood,5);
  star(0,-61,21*a,gold)
 }else if(is('light','torch')||art==='darkLamp'){
  oval(0,-40,77,77,'#ffdb6850');draw('lamp');star(-2,-42,13+5*Math.sin(7*age),cream)
 }else if(is('rescue','free','aid','heal')){
  at(73*a,-b*24,1,()=>draw('wave',age));at(72*a,-111-22*b,.5,()=>draw('heart'))
 }else if(is('stamp','dish','serve','deliver','fragile','gift')){
  draw(art,age);
  if(held)at(60*(1-a),-61-b*44,.64,()=>draw(action==='stamp'?'sealed':held,age));
  if(a===1)star(0,-118,12+6*Math.sin(age*5),gold)
 }else if(is('push','pushEnd','balance','timed','lever','latch')){
  box(-58,-11,116,11,green);star(0,-32,16,cream)
 }else if(age<.7)for(let j=0;j<5;j++)star((j-2)*a*25,-60*a-25*b,7*b,gold);
 c.restore()
}
