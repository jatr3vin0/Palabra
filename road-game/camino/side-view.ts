import {response} from './effects.ts'
import {robe,waving} from './costume.ts';
import {caption,status,signFilter,safeTop,TALL,skyLight,ink,world,objectiveScale,painter} from './art.ts';
import {platform} from './side.ts';
import {clamp} from './route.ts';
// THE CAMERA MOVES, IT NEVER CUTS. The zoom and the look-ahead follow the current target, and a new target used to change both in
// a single frame: the player touched the milk and stood in another picture. Now both glide to their new value.
type Lens={room:number,size:number,look:number,aim:number,ms:number,clearance?:number,water?:number,giant?:number,dim?:Record<string,number>}
const lenses=new WeakMap<object,Lens>()
export function sideView(c:CanvasRenderingContext2D,g:ReturnType<typeof platform>,W:number,H:number){
 const {s,zone,task,goal,items}=g,pen=ink(c);
 // With the app's painter the land behind is one painting: the old drawn decoration keeps quiet (`still`), and what is part of the play speaks up again.
 let still=false
 const quiet=<F extends (...a:any[])=>any>(f:F)=>((...a:any[])=>still?undefined:(f as any)(...a)) as F
 const box=quiet(pen.box),line=quiet(pen.line),oval=quiet(pen.oval),draw=quiet(pen.draw),at=quiet(pen.at),text=quiet(pen.text),star=quiet(pen.star),poly=quiet(pen.poly),sunlight=quiet(skyLight)
 const paper=(f:string|CanvasGradient)=>{if(!still){c.fillStyle=f;c.fillRect(0,0,W,H)}}
 let [goalX,goalY,,move]=goal()
 const hop=s.paired&&g.jumpGuide()
 if(hop){goalX=hop.x;goalY=hop.y}
 if(!s.paired&&s.level===2&&!s.phase&&!s.trace){
  const other=task()[3].find(p=>p[3]==='wrong')!;
  goalX=(goalX+other[0])/2;goalY=(goalY+other[1])/2
 }
 const a=zone(),t=s.clock,closest=H>W?W/11.2:H/8,baseSize=s.palace?Math.max(closest*.96,Math.min(H/15,W/16)):s.court?Math.max(closest*.95,Math.min(H/20,W/16)):s.climb?Math.max(closest*.96,Math.min(H/12,W/15)):flat(H,W)
 // As close as possible: the frame is only as wide as the player and the things that matter now (both choices, or the target).
 function flat(H:number,W:number){
  const seen=!s.paired&&s.level===2&&!s.phase&&!s.trace?task()[3].filter(p=>p[3]==='wrong'||p===task()[3].find(q=>q[3]!=='wrong')).map(p=>p[0]):[goalX+s.pushed]
  const span=Math.max(s.x,...seen)-Math.min(s.x,...seen)
  // Never farther away than this, or the hero turns into an ant (owner, 24 Dec). A target outside the frame has its arrow at the edge.
  return H>W?W/clamp(span+4,9.5,seen.length>1?12.2:11.2):Math.min(H/7.6,Math.max(H/8.4,W/clamp(span+4,12,20)))
 }
 // A throw can start ten units from the receiver. Keep both ends on screen.
 const throwing=move==='throw'||move==='toss'
 const zoom=throwing?Math.min(baseSize,W/(H>W?12.1:17)):baseSize,ms=performance.now(),old=lenses.get(s),lens:Lens=old&&old.room===s.room?old:{room:s.room,size:0,look:0,aim:0,ms}
 const fresh=!lens.size,dt=Math.min(.05,Math.max(0,(ms-lens.ms)/1000)),ease=1-Math.exp(-dt*3.6);lens.ms=ms;lenses.set(s,lens)
 // Light and dark never switch in one frame: a lamp brightens the room in half a second.
 function dimRoom(k:string,on:boolean,color:string,deep:number){
  const dim=lens.dim??={},to=on?1:0,was=dim[k]??to;dim[k]=fresh?to:was+clamp(to-was,-dt*2,dt*2)
  if(dim[k]<.01)return
  c.save();c.globalAlpha=deep*dim[k];c.fillStyle=color;c.fillRect(0,0,W,H);c.restore()
 }
 const size=W*(lens.size=fresh?zoom/W:lens.size+(zoom/W-lens.size)*ease),v=W/size
 // Favor the direction of the objective, including throws and backtracking.
 const anchor=s.belt||s.x
 const riding=s.cart&&move==='railRun'
 const seek=riding?v*(signFilter&&W>H?.11:.20):clamp(((s.belt||goalX+s.pushed)-anchor)*.46,-v*.23,v*.23)
 const look=lens.look=fresh?seek:lens.look+(seek-lens.look)*ease
 // Sideways the thumbs cover both lower corners: the hero stays in the clear middle, even at the ends of a street.
 const middle=signFilter&&W>H
 const cx=middle?clamp(clamp(anchor+look-v*.5,0,Math.max(0,a.width-v)),s.x-v*.64,s.x-v*.33):clamp(clamp(anchor+look-v*.5,0,Math.max(0,a.width-v)),s.x-v+.94,s.x-.94)
 const home=s.palace?H*.74+Math.max(0,s.y-2)*size:s.court?H*.744+Math.max(0,s.y-8)*size*.7:s.climb?H*.636+s.y*size:H*.77+Math.max(0,s.y-3)*size*.85;
 // Pan only when a ledge would leave the safe part of the screen.
 const target=goalY+(move==='bump'?1.71:0),aim=lens.aim=fresh?target:lens.aim+(target-lens.aim)*ease
 const top=safeTop(W,H),/** a sign never hides behind the hearts and the words */seen=(y:number)=>signFilter&&y>-size?Math.max(top+22,y):y,head=TALL*.014*size*s.body+(s.carry?size*.95:0)+(s.cart?size*.36:0)
 const normal=clamp(clamp(home,aim*size+Math.max(H*.22,top+size*.6),aim*size+H*.89),s.y*size+Math.max(H*.25,top+head),s.y*size+H*(W>H?.86:.8))
 // If a choice would cover the hero, ease the entire floor down with
 // him. The actor never travels to a separate waiting spot.
 const clearance=s.picking?Math.max(0,s.y*size+H*(W>H?.82:.75)-normal):0
 const base=normal+(lens.clearance=(lens.clearance??0)+(clearance-(lens.clearance??0))*(1-Math.exp(-dt*10)))
 const X=(x:number)=>(x-cx)*size,Y=(y:number)=>base-y*size;
 const clay='#c85c39',cream='#fff1c1',shade='#372d43',brown='#804535',aqua='#248681',yellow='#ffd35e';
 const painted=still=!!painter?.back(c,W,H,s.level,s.room,cx*size*.22,clamp(s.y/26,0,1))
 if(s.city){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#316aa8');sky.addColorStop(.64,'#f9ddac');sky.addColorStop(1,'#f9b371');paper(sky);
  sunlight(c,.78*W,H*.35,W,H,'#fff8ce');
  for(let i0=-1;i0<W/size/3+2;i0++){const i=i0+Math.floor(cx*.25/3);
   const x=(i*3-cx*.25)*size,y=H*(.49+.09*Math.sin(3*i));
   box(x,y,2.5*size,H,'#e8c49f');oval(x+size*1.25,y,size*1.25,size*1.74,'#ffe69e');star(x+size*1.25,y-2*size,size*.3,cream)
  }
  for(let i0=-1;i0<v/7+2;i0++){const i=i0+Math.floor(cx*.65/7);
   const x=(i*7-cx*.65)*size;
   box(x,0,size,H,'#ebc286');box(x+.22*size,0,.46*size,H,'#fff2d6');
   if(!still){c.beginPath();c.arc(x+4*size,4*size,3.5*size,Math.PI,2*Math.PI);c.lineWidth=.84*size;c.strokeStyle='#fff4da';c.stroke()}
   for(let j=0;j<5;j++)poly(['#4796ab','#9b81ad','#f9ad64','#9b81ad','#4796ab'][j],x+(2+j)*size,0,x+(2.47+j)*size,1.1*size,x+(2.94+j)*size,0);
   box(x-.24*size,3.9*size,1.48*size,.42*size,yellow,6)
  }
  still=false;
  if(s.room===4){
   const gap=clamp((s.x-120)/9,0,1)*size*3;
   for(const d of [-1,1]){
    const x=X(133)+d*(gap+size*1.5);
    box(x-1.5*size,Y(8),3*size,8*size,'#b26735',8);
    for(let j=-1;j<=1;j++)box(x+(j-.1)*size,Y(7.8),.2*size,7.8*size,yellow);
    star(x,Y(4),size,cream);
    for(let j=0;j<6;j++)at(X(137+j*3+d*.6),Y(d*.45),size*.015,()=>draw(j%2?'guard':'neighbor'))
   }
  }
  for(let i=0;i<44;i++)star((i*71+t*14)%W,(i*37+t*9)%H,2+Math.sin(i+t*4),'#fffce1');
  const [x,y,,m]=g.goal();
  if(!s.paired&&m==='quake')for(let i=0;i<4;i++)box(X(x+6-3.7*s.shock+i*.26),Y(y+.95-i*.18),size*.28,size*(.95-i*.18),i%2?clay:yellow);
 }else
 if(s.trellis){
  box(0,0,W,H,'#24514a');
  for(let i0=-1;i0<W/size/5+2;i0++){const i=i0+Math.floor(cx*.42/5);
   const a=(i*5-cx*.42)*size;
   line('#422e32',size*.56,a,0,a,H);
   for(let j=0;j<10;j++){
    const b=Y(j*4);
    line('#85613c',size*.24,a,b,a+5*size,b-4*size);line('#785635',size*.21,a,b,a+5*size,b+4*size);
    for(let k=0;k<6;k++)oval(a+.63*k*size,b+Math.sin(k+i)*size,size*.63,size*.37,k%2?'#508947':'#629838');
    at(a+size,b,size*.008,()=>draw('grape'))
   }
  }
 }else
 if(s.tombs){
  const mist=c.createLinearGradient(0,0,0,H);mist.addColorStop(0,'#161d39');mist.addColorStop(.66,'#657691');mist.addColorStop(1,'#99b0b0');paper(mist);
  sunlight(c,W*.62,H*.24,W,H,'#ece9d3');
  for(let j0=-1;j0<W/size/4+2;j0++){const j=j0+Math.floor(cx*.5/4);
   const x=(j*4-cx*.5)*size;
   c.save();c.globalAlpha=.48;at(x,Y(1.4),size*.034,()=>draw(j%3?'grave':'pine'));c.restore();
   oval(x+size*Math.sin(j+7+t*.42),Y(1.45+.7*Math.cos(j)),size*6,size*.86,'#bcdad631')
  }
  still=false;
  if(s.lit||s.wallTime){const f=c.createRadialGradient(X(s.x),Y(s.y+1),0,X(s.x),Y(s.y+1),size*5);f.addColorStop(0,'#ffe07b95');f.addColorStop(1,'#ffdf8000');c.fillStyle=f;c.fillRect(0,0,W,H)}
  if(s.wallTime&&!(s.paired&&move==='rush'))text(s.wallTime.toFixed(1),W/2,H*.35,19,yellow)
 }else
 if(s.abyss){
  const ash=c.createLinearGradient(0,0,0,H);ash.addColorStop(0,'#d7b26b');ash.addColorStop(1,'#211736');paper(ash);
  for(let i0=-2;i0<15;i0++){const i=i0+Math.floor(cx*.3/3);
   const a=(i*3-cx*.3)*size,b=H*(.41+.12*Math.sin(i*6.8))+s.y*.21*size;
   poly('#513651',a,b,a+2*size,b-size,a+2.8*size,b,a+2.8*size,H,a,H);poly('#2c243b',a,b,a+1.6*size,b+size,a+1.6*size,H,a,H)
  }
  for(let i=0;i<a.width;i++){line('#ffe293',2,X(i),Y(-.1),X(i+2),Y(-1.3));line('#da9d57',2,X(i),Y(-1.3),X(i+2),Y(-.1))}
 }else
 if(s.mounts){
  box(0,0,W,H,'#798eac');sunlight(c,W*.28,H*.25,W,H,'#ffe3b5');
  for(let k=0;k<3;k++)for(let i0=-1;i0<W/size/8+3;i0++){const i=i0+Math.floor(cx*(.13+k*.1)/8);
   const a=(i*8-cx*(.13+k*.1))*size,b=H*(.32+k*.14+.1*Math.cos(i));
   poly(['#d1dde1','#839bbb','#456582'][k],a-8*size,H,a,b,a+6*size,H);
   poly('#f7f5e9',a-size*1.95,b+3*size,a,b,a+2*size,b+3*size,a,b+2*size)
  }
  still=false;
  for(let j=0;j<125;j++)oval((j*317+t*32)%W,(t*(j%5+2)*8+j*711)%H,j%3+.3,j%3+.3,'#ffffffca');
 }else
 if(s.prison){
  box(0,0,W,H,'#202338');
  for(let j0=-1;j0<W/size/6+2;j0++){const j=j0+Math.floor(cx*.67/6);
   const a=(j*6-cx*.67)*size;
   for(let i=-1;i<12;i++)box(a+i%2*size,Y(14-i*1.6),size*5.93,size*1.54,'#424157',5);
   box(a,Y(7),size*4,size*5,'#17182d',size*.67);
   for(let i=0;i<6;i++)box(a+size*i*.7,Y(7),size*.18,size*5,'#656783',5);
   at(a+size*4.8,Y(4),size*.015,()=>draw('lamp'))
  }
  still=false;
  const [x,y,,m,n]=g.goal();
  if(!s.paired&&m==='quake'){
   at(X(x+4),Y(y),size*.045,()=>draw('maul',t));
   for(let i=0;i<4;i++)box(X(x+6-3.7*s.shock+i*.26),Y(y+.95-i*.18),size*.28,size*(.95-i*.18),i%2?clay:yellow);
   text((s.pulses+1)+' / '+(n||1),X(x),seen(Y(y+3)),20,cream)
  }
 }else
 if(s.garden){
  box(0,0,W,H,'#75c9da');sunlight(c,W*.8,H*.23,W,H,'#fffac5');
  for(let j0=-1;j0<W/size/5+2;j0++){const j=j0+Math.floor(cx*.44/5);
   const a=(j*5-cx*.44)*size;
   oval(a,Y(1),size*5,size*(4+j%3),'#467c64');
   if(j%3!==0)at(a,Y(2),size*.044,()=>draw('palm'))
  }
  still=false;
  if(!painter?.pool(c,0,Y(.15),W,H,size,cx*size,t,'water')){box(0,Y(.15),W,H,'#328ba3');for(let j=0;j<48;j++)box((j*37+16*t)%W,Y(-.3-.35*(j%7)),size*.7,3,'#acedeb',3)}
 }else
 if(s.roofs){
  box(0,0,W,H,'#95d4cb');
  for(let j0=-1;j0<W/size/7+2;j0++){const j=j0+Math.floor(cx*.6/7);
   const a=(j*7-cx*.6)*size,b=Y(6+2*Math.sin(j+s.room));
   box(a,b,6.9*size,H,'#b5543e');
   poly('#8c3735',a-size,b,a+size*3.5,b-size*2.8,a+8*size,b);
   for(let i=0;i<9;i++)for(let d=0;d<4;d++)box(a+(d*1.6+i%2*.42)*size,b+size*.84*i,1.56*size,.8*size,'#ca7350',4);
   at(a+3.4*size,b+size*3,size*.024,()=>draw('window'))
  }
 }else
 if(s.trial){
  box(0,0,W,H,'#372941');
  for(let j0=-1;j0<W/size/6+2;j0++){const j=j0+Math.floor(cx*.65/6);
   const a=(j*6-cx*.65)*size;
   box(a,0,size*1.3,H,'#aa7958');box(a+size*.2,0,size*.23,H,'#e6b570');
   poly('#902e41',a+2*size,0,a+5*size,0,a+5*size,H*.51,a+3.5*size,H*.62,a+2*size,H*.51);
   at(a+3.5*size,H*.46,size*.019,()=>draw('shield'))
  }
  still=false;
  if(!s.paired&&g.goal()[3]==='gavel'){
   const [x,y]=g.goal();
   at(X(x+3),Y(y),size*.038,()=>{draw('guard');c.rotate(-.8+s.shock*.45);line(brown,10,-20,-60,-50,-148);box(-79,-164,56,32,yellow,7)});
   for(let k=0;k<4;k++)box(X(x+5-3*s.shock+k*.23),Y(y+.15*k+.3),size*.26,size*(.15*k+.3),k%2?yellow:clay);
   text(s.shock>1.18?'¡Salta!':'Pisa la placa',X(x),seen(Y(y+3.3)),18,cream)
  }
 }else
 if(s.inn){
  box(0,0,W,H,'#633536');
  for(let j0=-2;j0<W/(size*5)+2;j0++){const j=j0+Math.floor(cx*.5/5);
   const a=(j*5-cx*.5)*size;
   box(a,0,4.75*size,H,'#ac6541');
   for(let k=0;k<16;k++)box(a,k*H/14,4.75*size,3,'#774437');
   at(a+2.35*size,Y(5),size*.029,()=>draw(j%2?'window':'shelf'));
   line('#573430',4,a,Y(12),a,Y(7));at(a,Y(7),size*.014,()=>draw('lamp'))
  }
  still=false;
  if(s.room===2){
   line(cream,3,X(23),Y(6),X(23),Y(10),X(37),Y(10),X(37),Y(s.steady?3:7));
   at(X(37),Y(s.steady?3:7),size*.016,()=>draw('plate'))
  }
 }else
 if(s.cavern){
  box(0,0,W,H,'#15182b');
  for(let i0=-1;i0<W/(size*4)+2;i0++){const i=i0+Math.floor(cx*.46/4);
   const a=(i*4-cx*.46)*size;
   poly('#463854',a,H,a+size,0,a+size*4.9,0,a+size*3.8,H);
   poly('#302a46',a,H,a+size,0,a+size*2,0,a+size*1.1,H);
   poly('#85c5d452',a+size,0,a+size*1.6,0,a+size*1.3,H*.24,a+size*.9,H*.19);
   if(i%3===0)poly('#a7def132',a+size,0,a+size*1.6,0,a+size*4,H,a-size*2,H)
  }
  still=false;
  if(s.room===2){
   box(X(60),Y(12),6*size,10.8*size,'#201d37');
   for(let i=0;i<5;i++)box(X(60),Y(12-2*i),6*size,1.87*size,'#686080',6)
  }
  if(s.room===1)for(let j=0;j<40;j++)line(brown,size*.32,X(43+j*.5),Y(9*(1-(j/40)**2)),X(43+(j+1)*.5),Y(9*(1-((j+1)/40)**2)));
  if(s.room===3&&!s.steady){c.beginPath();c.rect(X(89),Y(7.7),size*4,size*.7);if(!painter?.solid(c,s.level,'#8a5a3a',size,X(89),Y(7.7)))box(X(89),Y(7.7),size*4,size*.7,brown)}
 }else
 if(s.palace){
  box(0,0,W,H,'#413654');
  for(let j0=-1;j0<W/(size*6)+2;j0++){const j=j0+Math.floor(cx*.55/6);
   const a=(j*6-cx*.55)*size;
   for(let h=0;h<4;h++){
    const b=Y(h*7);
    at(a,b,size/100,()=>{
     box(-208,-630,416,630,'#292941',204);box(-185,-604,370,614,s.hatch&&Math.abs(a-X(84))<size*3&&h===2?'#ffbf73':'#58789d',189);
     for(let d=0;d<4;d++){
      const r=149-d*28;poly(['#92cbcf','#374973','#cb7082','#f6c176'][d],0,-590+r*.13,r,-355,0,-120-r*.13,-r,-355);
     }
     line('#342942',12,-190,-355,190,-355);line('#342942',12,0,-602,0,0);
     for(let d of [-1,1])box(259*d-29,-680,58,700,'#907268',9);
     box(-300,-66,600,66,'#665271')
    })
   }
  }
  box(0,0,W,H,'#16112f84')
  if(painter&&s.paired){
   const [x,y,who]=([[18,6,'discrecion'],[35,3,'prudencia'],[18,3,'piedad'],[44,6,'caridad'],[125,6,'caridad']] as const)[s.room]
   if(x>cx-3&&x<cx+v+3){
    c.save();c.translate(X(x),Y(y));c.scale(s.x<x?-1:1,1)
    painter.prop(c,'cast:'+who,size*1.87,size*2.38,t);c.restore()
   }
   if(s.room===1||s.room===2||s.room===3){
    const tint=s.room===1?'#853bba':s.room===2?'#ffb444':'#585ad5'
    const light=c.createLinearGradient(0,0,0,H)
    light.addColorStop(0,tint+'7a');light.addColorStop(.68,tint+'05');light.addColorStop(1,tint+'42')
    c.fillStyle=light;c.fillRect(0,0,W,H)
   }
  }
 }else
 if(s.maul){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#362447');sky.addColorStop(1,'#ed935e');paper(sky);
  sunlight(c,W*.65,H*.34,W,H,'#ffdf90');
  for(let i0=-1;i0<12;i0++){const i=i0+Math.floor(cx*.31/6);
   const x=(i*6-cx*.31)*size,y=H*.36+size*Math.sin(i*3.6);
   poly('#612f48',x-size,H,x,y,x+1.4*size,y-size,x+3.6*size,y-.8*size,x+5*size,H);
   poly('#8d4748',x,y,x+1.4*size,y-size,x+1.8*size,H,x-size,H);
   line('#2e2739',size*.18,x,y+size,x+3*size,y+size*1.6,x+6*size,y)
  }
  still=false;
  if(painter&&s.paired){
   // At the first ledge Great-heart catches a ripple from the giant.
   // Use the same stone and ember trail again at full size by the cart.
   const pulse=(x:number,y:number,k:number)=>{
    if(X(x)>W+size*2||X(x)<-size*4)return
    c.save();c.translate(X(x),Y(y));c.scale(k,k)
    const light=c.createRadialGradient(0,0,0,0,0,size*1.7)
    light.addColorStop(0,'#ff4020');light.addColorStop(1,'#fa230000')
    c.fillStyle=light;c.fillRect(-size*2,-size*2,size*4,size*4)
    for(let j=0;j<3;j++){
     c.save();c.translate(size*j*.65,-size*.17*Math.abs(Math.sin(s.enemyTime*12+j)))
     c.globalAlpha=1-j*.22
     painter.prop(c,'fire',size*(1.05-j*.23),size*(1.16-j*.23),t);c.restore()
    }
    c.restore()
   }
   if(!s.n&&s.x<14){
    const x=Math.max(3.7,9.6-s.enemyTime*6)
    pulse(x,0,.63)
    c.save();c.translate(X(4.6),Y(3))
    painter.prop(c,'guard',size*1.72,size*2.3,t);c.restore()
   }
   if(s.cart&&s.room===3){
    for(const x of s.rails)if(x>s.x-.55)pulse(x,s.fromY,.59)
   }
   if(move==='waveJump'&&s.shock)pulse(s.shock,0,1.1)
  }
  if(s.room===3&&s.counter<3){
   const u=clamp(s.x+4,58,99);
   // He waits on the horizon while the player helps somebody (bread for the leper), and comes close for his own fight: whoever stands near is who the words speak of.
   const fight=['waveJump','retreat','bossLatch'].includes(g.goal()[3] as string),near=lens.giant=clamp((lens.giant??+fight)+(fight?dt:-dt)*1.3,0,1),k=near*near*(3-2*near);
   at(X(u+(1-k)*2.4),Y(-.7+(1-k)*1.1),size*.03+(Math.min(size*.064,(Y(-.7)-top-8)/136)-size*.03)*k,()=>draw('maul',s.enemyTime));
   if(g.goal()[3]==='waveJump'&&!(painter&&s.paired)){
    for(let j=0;j<3;j++)poly('#ff5738',X(s.shock+j*.52),Y(0),X(s.shock+.27+j*.52),Y(.9-j*.2),X(s.shock+.6+j*.52),Y(0));
   }
   if(g.goal()[3]==='retreat'){
    const h=2+5*Math.cos(Math.min(1,s.shock/2.6)*1.57);
    line('#352835',size*.22,X(u),Y(7),X(65),Y(h));at(X(65),Y(h),size*.026,()=>draw('boulder'));box(X(60),Y(2),10*size,8,clay)
   }
  }
 }else
 if(s.arbor){
  const dark=s.room===1&&!s.lit;
  const haze=c.createLinearGradient(0,0,0,H);haze.addColorStop(0,dark?'#142337':'#b4453a');haze.addColorStop(.68,dark?'#234756':'#ffb260');haze.addColorStop(1,'#433442');paper(haze);
  for(let j0=-2;j0<12;j0++){const j=j0+Math.floor(cx*.6/6);
   const a=(j*6-cx*.6)*size;
   line('#623537',size*.67,a,0,a,H);
   for(let k=0;k<11;k++){
    const b=Y(k*5);
    line('#52293187',size*.2,a,b,a+size*6,b-size*5);
    line('#713f3985',size*.2,a,b-size*5,a+size*6,b);
    line('#be733c',size*.08,a,b,a+size*6,b);
    for(let m=0;m<6;m++)oval(a+m*size*.44,b+size*.39*Math.sin(m+j),.4*size,.25*size,m%2?'#5e7646':'#85a94f')
   }
  }
  still=false;if(painted)dimRoom('arbor',dark,'#0a1230',.66);
  if(painted&&s.paired&&painter){
   if(s.room===4){
    const dusk=Math.max(0,Math.min(1,(s.x-39)/29))
    c.save();c.fillStyle='rgba(25,18,62,'+(.47*dusk)+')';c.fillRect(0,0,W,H)
    if(X(69)<W+size*5){
     c.translate(X(69),Y(23))
     painter.prop(c,'arch',8*size,5.2*size,t)
    }
    c.restore()
   }
   // The messenger stays just ahead as the path turns back downhill.
   if(s.n>1&&s.room!==4&&goal()?.[3]!=='bird'){
    const x=s.x+3.5*Math.sin(t*1.1)
    c.save();c.translate(X(x),Y(s.y+2.64+.35*Math.sin(t*3)))
    c.scale(Math.cos(t*1.1)<0?-1:1,1);painter.prop(c,'dove',size*1.19,size*.92,t);c.restore()
   }
  }
  if(dark&&s.carry==='firefly'){const glow=c.createRadialGradient(X(s.x),Y(s.y+1),0,X(s.x),Y(s.y+1),size*5);glow.addColorStop(0,'#ffe27d90');glow.addColorStop(1,'#ffe27d00');c.fillStyle=glow;c.fillRect(0,0,W,H)}
  if(s.room===3)for(let i=0;i<38;i++)line(brown,9,X(72+i/2),Y(16*(1-(i/38)**2)),X(72+(i+1)/2),Y(16*(1-((i+1)/38)**2)));
 }else
 if(s.peak){
  const cave=s.room===2;
  if(painted&&s.paired&&painter){
   if(!s.room){
    c.save();c.translate(X(3),Y(0));painter.prop(c,'fountain',size*2,size*1.8,t);c.restore()
   }
   if(s.room===4){
    c.save();c.translate(X(36),Y(20));painter.prop(c,'cast:temeroso',size*2,size*2.5,t);c.restore()
   }
  }
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,cave?'#191d34':'#237ea5');sky.addColorStop(1,cave?'#995446':'#ffdeac');paper(sky);
  if(cave){
   for(let i=0;i<25;i++)for(let j=0;j<7;j++)box(X(j*5-i%2*2),Y(i*2),size*5-2,size*2-2,'#312c42a6',8);
   for(let i=0;i<26;i++){line('#a7c1b8',2,X(i),Y(0),X(i+1),Y(-1));line('#a7c1b8',2,X(i),Y(-1),X(i+1),Y(0))}
   still=false;
   if(painted&&painter){
    const light=Math.min(1,Math.max(0,.5+(Math.cos(t*2)+.3)*1.7))
    c.save();c.translate(X(17),Y(16))
    c.globalAlpha*=.36+.64*light
    painter.prop(c,'window',size*4,size*3,t)
    c.globalAlpha*=light
    const glow=c.createRadialGradient(0,-size,0,0,-size,5*size)
    glow.addColorStop(0,'#ffdf90cb');glow.addColorStop(1,'#ffa95800')
    c.fillStyle=glow;c.fillRect(-5*size,-6*size,10*size,10*size);c.restore()
   }else box(X(12),Y(19),10*size,3*size,Math.cos(t*2)<-.3?'#19192c':'#eda553',12);
   at(X(8),Y(24),size*.014,()=>draw('signal',t));
  }else{
   sunlight(c,W*.72,H*.28,W,H,'#fff1bb');
   for(let j=0;j<3;j++)for(let i0=-1;i0<9;i0++){const i=i0+Math.floor(cx*(.14*(j+1))/9);
    const x=(i*9-cx*(.14*(j+1)))*size,y=H*(.36+j*.17)+size*(s.y*.08+Math.sin(i*6.9+j)*2);
    poly(['#84b1bd','#507f92','#35576c'][j],x-size*9,H,x,y,x+size*8,H);
    poly('#d4eef0',x-size*1.6,y+size*2,x,y,x+size*1.4,y+size*2,x+.2*size,y+size*1.3,x-.5*size,y+size*2);
   }
   for(let i=0;i<6;i++)at(((i*231+t*12)%(W+160))-80,H*.19+i*H*.115,size*.039,()=>draw('cloud'));
  }
 }else
 if(s.roots){
  const haze=c.createLinearGradient(0,0,0,H);haze.addColorStop(0,'#122641');haze.addColorStop(.72,'#78af86');haze.addColorStop(1,'#395845');paper(haze);
  for(let j0=0;j0<10;j0++){const j=j0+Math.floor(cx*.39/6);
   const x=(j*6-cx*.39)*size;
   line('#24403c',1.4*size,x,Y(-2),x+size,Y(6),x-size,Y(15));
   for(let d of [-1,1]){
    line('#385347',size*.5,x,Y(0),x+d*size,Y(1.5),x+d*3*size,Y(-.4));
    line('#28483d',size*.48,x,Y(6),x+d*2.1*size,Y(8.6));
    oval(x+d*size,Y(9.1+Math.cos(j)),size*3.7,size*2.64,'#254c44');
    oval(x+d*size,Y(10+Math.cos(j)),size*3.3,size*2.5,'#386243')
   }
  }
  still=false;
  if(s.paired&&painter){
   if(s.room===4)for(let j=0;j<3;j++){
    const x=X(75+j*5.8)
    if(x<-3*size||x>W+3*size)continue
    c.save();c.translate(x,Y(.25))
    painter.prop(c,'hollow',3.8*size,1.4*size,t)
    c.translate(size*.94,-size*.48);c.rotate(-1.42+.013*Math.sin(t*1.4+j))
    painter.prop(c,'cast:descuidado',size*1.5,size*2.25,t)
    c.rotate(1.42);painter.prop(c,'chain',size*.85,size*.64,t)
    c.restore()
   }
   dimRoom('woods',s.room===3,'#28133c',.32)
  }
  for(let j=0;j<40;j++)oval((j*217+t*5)%W,Y((j*23.59)%8+Math.sin(j+t)*.47),2,2,'#fcdb81');
  if(s.travel)line(cream,3,X(s.x),Y(s.y+1),X(s.travel),Y(7))
 }else
 if(s.hill){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#48acb9');sky.addColorStop(.62,s.burden?'#ffe9b3':'#fffbdb');sky.addColorStop(1,'#afa655');paper(sky);
  const sun=s.room===4?X(106):W*.74;
  for(let j=0;j<6;j++)oval(sun,H*.29,size*(6-j),size*(6-j),'#fffdd937');
  for(let i0=-1;i0<12;i0++){const i=i0+Math.floor(cx*.23/7);
   const x=(i*7-cx*.23)*size;
   oval(x,Y(-4+2*Math.sin(i)),size*12,size*9,'#91a569');
   oval(x,Y(-6+Math.cos(i+.7)),size*9,size*9,'#73884c');
  }
  for(let i=Math.floor(cx/7)-1;i<cx/7+v/7+2;i++){
   const x=X(i*7);
   if(s.room===1||s.room===3){
    line(brown,6,x,Y(0),x,Y(4));line('#32492e',9,x,Y(4),x+size*7,Y(4));
    for(let j=0;j<8;j++)oval(x+size*j,Y(4+.4*Math.sin(i+j)),size*.76,size*.51,j%2?'#5a7d38':'#6d953e');
    at(x+size*3,Y(2.8),size*.012,()=>draw('grape'))
   }else if(s.room!==4)at(x,Y(0),size*.018,()=>draw('wheat'))
  }
  still=false;
  if(painted&&s.paired&&painter){
   if(s.room===1||s.room===3){
    for(let i=Math.floor(cx/6);i<(cx+v+2)/6;i++){
     c.save();c.translate(X(i*6),Y(0))
     painter.prop(c,s.room===1?'grape':'flower',size*1.5,size*1.7,t);c.restore()
    }
   }
   if(s.room===4){
    const age=s.released?t-s.released:-1
    dimRoom('cross',s.x>=92&&s.burden,'#281740',.28)
    if(X(106)>-4*size&&X(106)<W+4*size){
     c.save();c.translate(X(106),Y(0))
     const glow=c.createRadialGradient(0,-size*3,0,0,-size*3,size*5)
     glow.addColorStop(0,'#fff9c0');glow.addColorStop(1,'#ffda6900')
     c.fillStyle=glow;c.fillRect(-5*size,-8*size,10*size,10*size)
     painter.prop(c,'cross',size*4.7,size*5.5,t);c.restore()
    }
    if(X(111)>-size*2&&X(111)<W+size*2){
     c.save();c.translate(X(111),Y(0))
     painter.prop(c,'art:r-tombdoor',size*3,size*2.8,t);c.restore()
    }
    if(age>=0&&age<1.55){
     const f=Math.min(age/1.37,1),height=Math.max(0,1.2-4*age*age)+.24*Math.abs(Math.sin(f*11))
     const d=size*1.32*clamp((1.55-age)*3.5,0,1)
     c.save();c.translate(X(105.6+f*5.4),Y(.58+height));c.rotate(f*9);c.translate(0,d*.5)
     painter.prop(c,'bag',d,d,t);c.restore()
    }
   }
  }else if(s.room===4){
   at(X(106),Y(0),size*.032,()=>draw('cross'));
   const age=s.released?t-s.released:22;
   if(age<4)at(X(106+age*3),Y(Math.max(0,1.6-age*age)),size*.011,()=>{c.rotate(age*6);draw('bag')});
   if(!s.burden)for(let i=0;i<16;i++)star(X(105+i*.92),Y(1+(i*1.81+t)%5),size*.11,cream)
  }
  if(s.room===2)for(let j=0;j<8;j++)at(X(13+.8*Math.sin(j)),Y((t*4+j)%7),size*.009,()=>draw('gust',t))
 }else
 if(s.work){
  const yard=s.room===4;
  box(0,0,W,H,yard?'#c3e6da':'#51302b');
  for(let j=Math.floor(cx*.66/7)-1;j<cx*.66/7+v/7+2;j++){
   const x=(j*7-cx*.66)*size;
   if(yard){
    at(x,Y(0),size*.034,()=>draw('house'));
    at(x+size*3,Y(0),size*.03,()=>draw('wheat'));continue
   }
   box(x,Y(12),size*.49,size*13,'#ab6742');
   for(let i=0;i<7;i++)box(x+i*size,Y(4),size*.96,4*size,i%2?'#794336':'#854936');
   line('#985831',size*.35,x,Y(3),x+7*size,Y(10));
   box(x+size*1.35,Y(8),3.8*size,2.85*size,'#ffcf90',4);
   for(let i=0;i<4;i++)box(x+(2+i*.87)*size,Y(8),.18*size,3*size,brown);
   at(x+3*size,Y(1.2),.021*size,()=>draw('gear',s.halt?0:t));
  }
  still=false;
  if(s.paired&&painted&&painter){
   dimRoom('rafters',s.room===1,'#3b266b',.34)
   for(let j=13;j<a.width;j+=28){
    if(X(j)<-size*3||X(j)>W+size*3)continue
    c.save();c.translate(X(j),Y(0))
    painter.prop(c,j===13&&!s.room?'cast:hombre':yard?'art:r-haystack':'art:r-hayrack',size*2.8,size*2.45,t);c.restore()
    if(j===13){
     const y=Y(5.3+.14*Math.sin(t*3))
     c.save();c.translate(X(j),y)
     const ray=c.createRadialGradient(0,0,2,0,0,2*size)
     ray.addColorStop(0,'#fffab1');ray.addColorStop(1,'#ffbd3900')
     c.fillStyle=ray;c.fillRect(-2*size,-2*size,4*size,4*size)
     painter.prop(c,'crown',size*1.4,size,t);c.restore()
    }
   }
  }
  if(s.room===3&&!s.steady)line('#fbc16b',size*.43,X(44),Y(4),X(57),Y(8));
  if(s.room===1)for(const x of [41]){line('#d8a765',4,X(x),0,X(x),Y(4.9));at(X(x),Y(4.5),.023*size,()=>draw('basket'))}
  if(s.travel){
   if(s.vehicle==='swing'){line('#87ad6b',5,X(26),Y(10),X(s.x),Y(s.y+.75));at(X(s.x),Y(s.y-.34),size*.02,()=>draw('basket'))}
   else line('#ffc679',size*.19,X(s.depart),Y(s.fromY),X(s.travel),Y(0))
  }
 }else
 if(s.bath){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,s.room===2?'#173846':'#58baba');sky.addColorStop(1,'#f9e7aa');paper(sky);
  for(let i=Math.floor(cx/9)-1;i<cx/9+v/9+1;i++){
   const x=X(i*9);
   box(x,Y(10),8.7*size,10*size,'#196c77',size*4);
   box(x+.33*size,Y(9.56),8*size,9.8*size,s.room===2?'#184a61':'#ffdfa3',size*3.9);
   if(s.room!==2){
    at(x+size*3,Y(2),size*.051,()=>draw('palm'));
    at(x+size*6,Y(2),size*.029,()=>draw('pine'))
   }
   for(let j=0;j<9;j++)for(let k=0;k<2;k++){
    box(x+j*size,Y(k+1),size-1,size-1,(k+j)%2?'#79bfba':'#5ba7ac');
    poly('#378593',x+(j+.5)*size,Y(k+.87),x+(j+.87)*size,Y(k+.5),x+(j+.5)*size,Y(k+.13),x+(j+.13)*size,Y(k+.5))
   }
  }
  still=false
  if(painter&&painted){
   // The dry quay gives way to a blue grotto, then the garden opens.
   dimRoom('depth',s.room===2,'#073a68',.47)
   for(let x=8;x<a.width;x+=17){
    if(X(x)<-size*2||X(x)>W+size*2)continue
    const guide=s.room===0&&x===8||s.room===4&&x===110
    const fountain=!guide&&s.room===3
    const y=guide||fountain?0:s.water+.13*Math.cos(x+t*3)
    c.save();c.translate(X(x),Y(y))
    painter.prop(c,guide?'cast:mujer':fountain?'fountain':s.room===2?'fish':'lily',size*(fountain?3.6:1.7),size*(guide?2.5:3.2),t)
    c.restore()
    if(fountain)painter.jet(c,X(x),Y(2.4),Y(3.7+Math.cos(x+t*2)),size*.52,t)
   }
  }
  if(s.room===2)for(const [l,r] of [[19,43],[57,73]]){
   box(X(l),Y(6),(r-l)*size,4.15*size,'#163e51');
   for(let i=l;i<r;i++)box(X(i),Y(2.05),size-2,.36*size,'#81b8ba',3)
  }
  if(s.room===3){
   at(X(36),Y(3),size*.043,()=>draw('fountain'));
   for(let i=0;i<14;i++)oval(X(99+Math.sin(t*6+i)*.4),Y((t*5+i*.5)%6),size*.45,size*.51,'#8ee6ffb7')
  }
  if(s.room===4)for(let y of [0,3])at(X(124),Y(y),.018*size,()=>draw('door'));
  if(s.frozen)box(X(95),Y(.13),size*29,size*.51,'#c1fffe')
 }else
 if(s.forge){
  const glow=c.createLinearGradient(0,0,0,H);glow.addColorStop(0,'#231b33');glow.addColorStop(1,'#97402d');paper(glow);
  for(let i=Math.floor(cx*.74/6)-1;i<(cx*.74+v)/6+2;i++){
   const x=(i*6-cx*.74)*size;
   for(let j=0;j<15;j++)for(let l=0;l<3;l++)box(x+(l*2+j%2)*size,Y(j*.68),size*1.94,size*.64,j%3?'#683233':'#612e32',3);
   box(x,Y(6.4),4.3*size,6.6*size,'#ac5439',2*size);
   box(x+.36*size,Y(6),3.58*size,6*size,'#321c28',1.72*size);
   for(let j=0;j<4;j++)at(x+size*(.87+.8*j),Y(3.2),size*.023,()=>draw('fire',t+j));
   for(let j=0;j<6;j++)box(x+size*(.74+.56*j),Y(5.75),size*.16,size*2.8,'#292335');
   box(x+4.7*size,Y(14),size*.74,size*14,'#422632');
   box(x+4.83*size,Y(14),size*.16,size*14,'#c0774a');
  }
  still=false
  if(painted&&painter){
   dimRoom('ice',s.room===3,'#224c90',.46)
   // Warm air leaking through the masonry. The oil can is first
   // glimpsed through gaps in the pipework.
   for(let x=10;x<a.width;x+=25){
    if(X(x)<-size*2||X(x)>W+size*2)continue
    c.save();c.translate(X(x),Y(0))
    c.globalAlpha=.82
    painter.prop(c,x===10&&s.room===0?'cast:interprete':s.room===3?'ice':x%2?'oil':'torch',size*1.6,size*(x===10?2.5:1.6),t)
    c.restore()
   }
  }
  if(s.room===2){
   box(X(14),Y(.1),size*16,.6*size,shade);
   for(let i=0;i<16;i++)oval(X(14+(i+t*4)%16),Y(-.17),size*.23,size*.23,cream);
   box(X(25.45),Y(.18),3.1*size,.65*size,yellow);
   if(s.belt)at(X(s.belt),Y(.22),size*.017,()=>draw('pot'));
   if(s.jam)at(X(27),Y(0),size*.015,()=>draw('pot'))
  }
  if(s.frozen)box(X(116),Y(.15),32*size,.3*size,'#9de4ff');
  dimRoom('attic',s.room===3&&s.index===3&&!s.lit,'#11112b',.68)
 }else
 if(s.twins){
  const hot=s.red?'#a44138':'#235775',cool=s.red?'#225475':'#9b463e',lit=s.red?'#f59153':'#8bb9c9';
  box(0,0,W,H,hot);
  for(let i=Math.floor(cx/8)-1;i<cx/8+v/8+2;i++){
   const x=X(i*8);
   box(x,Y(11),.35*size,12*size,'#0003');
   box(x+size,Y(9),6*size,6.1*size,yellow,2*size);
   box(x+1.16*size,Y(8.84),5.68*size,5.78*size,cool,1.85*size);
   box(x+size,Y(4.25),6*size,.21*size,cream);
   at(x+4*size,Y(4.25),.016*size,()=>{draw(i%2?'chair':'portal');at(98,-12,.65,()=>{c.scale(-s.dir,1);draw('runner',t)})});
   for(let j=0;j<6;j++)line('#fff0c133',4,x+size*(j*.6+1.6),Y(5.6),x+size*(j*.6+2.8),Y(7.4));
   box(x,Y(1.6),size*8,size*1.6,'#31162d52');
   box(x,Y(1.6),size*8,size*.08,lit)
  }
  still=false
  if(painted&&painter){
   dimRoom('blue',!s.red,'#053674',.39)
   dimRoom('red',!!s.red,'#8a1c10',.38)
   // The two chairs and their owners anchor both ends of the room.
   if(s.room===0||s.room===4)for(const [x,y,child] of [[5,2,'pasion'],[108,2,'paciencia']] as const){
    if(X(x)<-size||X(x)>W+size)continue
    c.save();c.translate(X(x),Y(y))
    if(child==='paciencia')c.scale(-1,1)
    painter.prop(c,'cast:'+child,1.5*size,1.94*size,t);c.restore()
   }
  }
  if(s.room===2)box(X(12),Y(.2),size*6,H,'#3face2');
  if(s.room===3){
   const gateY=s.wallTime?7:3.8;
   for(let x of [57,65]){box(X(x),Y(gateY),.7*size,3.8*size,brown);for(let j=0;j<6;j++)star(X(x+.35),Y(gateY-.4-.6*j),.18*size,yellow)}
   if(s.wallTime&&!(s.paired&&move==='rush'))text(s.wallTime.toFixed(1),W*.5,H*.34,22,cream)
  }
  if(s.red&&s.room===1)for(let [x,r,y] of a.shelves){
   const u=g.tray(x);
   if(u<.1)line('#fb8c75',5,X(x),Y(y),X(x+Math.max(.2,u+1)*(r-x)),Y(y+Math.min(0,u+.4)*4))
  }
  if(g.goal()[3]==='traffic'){at(X(s.x+2),Y(s.y+2),size*.016,()=>draw('signal',t))}
 }else
 if(s.dust){
  box(0,0,W,H,'#483443');
  for(let i=Math.floor(cx/6)-1;i<cx/6+v/6+1;i++){
   const x=X(6*i);
   box(x,Y(3.5),size*6,4*size,'#26646d');
   for(let j=0;j<6;j++)for(let k=1;k<=3;k++){
    box(x+j*size,Y(k+.35),size-2,size-2,(j+k)%2?'#488a8b':'#51928a',3);
    if(j%3===0)star(x+(j+.5)*size,Y(k-.12),.24*size,'#7cb4a5')
   }
   box(x,Y(16),size*.36,13*size,brown);
   line('#995c42',.28*size,x,Y(4),x+6*size,Y(10));
   box(x+1.45*size,Y(8.7),3.2*size,3.8*size,'#ca9257',1.52*size);
   box(x+1.7*size,Y(8.42),2.7*size,3.3*size,'#ffdfa4',1.3*size);
   poly('#ffda8026',x+2*size,Y(7),x+4*size,Y(7),x+8*size,Y(0),x+4*size,Y(0));
   line(brown,.15*size,x+3*size,Y(8.5),x+3*size,Y(5.1));
   for(let n=0;n<10;n++)oval(x+(n*.6+Math.sin(n+t*.4))*size,Y(4+Math.cos(n*4+t*.75)*3),2,2,'#fff3d881')
  }
  still=false;
  if(painted&&painter){
   const fog=s.clean<=0
   dimRoom('dust',fog,s.room===2||s.room===3?'#161d51':'#694128',s.room===2?.51:.29)
   if(s.room===0&&X(9)>-size&&X(9)<W+size){
    c.save();c.translate(X(9),Y(2));c.scale(-1,1)
    painter.prop(c,'cast:servicial',size*1.8,size*2.4,t)
    c.translate(-size*.54,0);c.rotate(.47+.26*Math.sin(t*3))
    painter.prop(c,'broom',size*1.46,size*1.64,t);c.restore()
   }
   // Slam the shutters, then follow the gust to the high ledge.
   if(s.paired&&s.room===0&&s.n===2&&X(79)>-12*size&&X(79)<W+3*size){
    const shut=s.echoes.find(e=>e.room===0&&e.art==='window'&&e.action==='use')
    const age=shut?t-shut.time:0
    const close=Math.sin(clamp(age/.34,0,1)*Math.PI/2)
    c.save();c.translate(X(79),Y(3.25))
    painter.prop(c,'window',size*3.8,size*4,t)
    for(const d of [-1,1]){
     c.save();c.translate(size*d*(2.25-1.53*close),-size*1.48)
     c.rotate(Math.PI/2+d*(1-close)*.19)
     painter.prop(c,'plank',size*3.1,size*(.39+close),t)
     c.restore()
    }
    c.restore()
    if(shut&&age<2.5){
     for(let j=0;j<6;j++){
      const f=clamp((age-.075*j)/2,0,1)
      c.save();c.globalAlpha=.84*Math.sin(Math.PI*f)
      c.translate(X(79+10*f),Y(4.9+f*1.2+Math.sin(f*Math.PI)*1.5+.48*Math.cos(f*9+j)))
      c.rotate(.7*Math.cos(j+6*f))
      painter.prop(c,'feather',size*.72,size*.79,t);c.restore()
     }
    }
   }
   const cloud=lens.dim?.dust??0
   // Dust in the window light falls away after water reaches the tiles.
   for(let j=0;j<13;j++){
    const x=(j*.384*W+W*90-cx*size*.37+Math.sin(t*.48+j)*size)%W
    const y=(.24+.37*(.5+.5*Math.cos(j*3.7+t*.31)))*H
    c.save();c.translate(x,y+size*(1-cloud))
    c.globalAlpha=.16*cloud
    if(cloud>.05)painter.prop(c,'dust',size*1.7,size*1.1,t)
    if(s.clean>5&&s.room>1){
     c.globalAlpha=.76*(1-cloud)
     c.translate(0,((j*13+t*2.5)%5-2.5)*size)
     painter.prop(c,'droplet',size*.3,size*.44,t)
    }
    c.restore()
   }
  }
  if(s.room===3&&!s.drained){c.save();c.globalAlpha*=.86;const painted=painter?.pool(c,0,Y(2),W,2*size,size,cx*size,t,'water');c.restore();if(!painted)box(0,Y(2),W,2*size,'#2f9bbbcd')}
  if(s.room===4)at(X(117),Y(2),size*.022,()=>draw('door'))
 }else
 if(s.court){
  box(0,0,W,H,s.lit?'#fbb872':'#794357');
  for(let f=0;f<3;f++){
   const y=Y(f*4);
   box(0,y-size*3.8,W,size*3.8,['#824947','#5e465d','#3c475c'][f]);
   for(let i=0;i<14;i++){
    const x=X(i*5);
    if(x< -6*size||x>W)continue;
    box(x,y-size*3.4,size*4.55,size*3.5,'#bf7e54',size*1.5);
    box(x+size*.25,y-size*3.2,size*4,size*3.3,'#35263e',size*1.25);
    if((f===2&&i>7)||(f===0&&i%4===2)){
     for(let j=0;j<5;j++)box(x+size*.7,y-size*(2.5-j*.42),size*3.18,size*.38,j%2?'#774a3c':'#8b5638');
     at(x+size*2.3,y,size*.02,()=>draw(f===2?'picture':'barrel'));continue
    }
    const color=(i+f)%3?'#74b7b6':'#efa772';
    box(x+size*.64,y-size*3,size*3.2,size*2.4,color,size*1.2);
    if(i%3===1)oval(x+size*2,y-size*1.8,size*.55,size*.55,cream);
    for(let j=0;j<3;j++)box(x+size*(1.46+j*.8),y-size*2.9,.09*size,2.4*size,brown);
    box(x+size*.47,y-size*1.63,size*3.5,.11*size,brown);
    box(x-size*.49,y-size*3.7,.74*size,3.8*size,'#b66246');box(x-size*.33,y-size*3.7,.16*size,3.8*size,'#efaa60');
    box(x-size*.69,y-size*3.68,size*1.12,.3*size,yellow);
    if(f===1&&i<5)at(x+size*2.2,y,size*.012,()=>draw('library'));
    if(f===2&&i%2===1)at(x+size*2.2,y-size*2.46,size*.009,()=>draw('lamp'));
   }
  }
  still=false
  if(painted){
   // Warm hall, blue balcony, clock tower, green garden light and dawn.
   const shade=['#612342','#192e63','#2d154b','#126458','#f18424'][s.room]
   dimRoom('court',!s.lit||s.room===4,shade,s.room===4?.16:.24)
  }
  for(const [x,y,bit] of [[24,0,1],[49,0,2],[34,4,4],[39,8,8],[24,4,16],[57,0,32]]){
   at(X(x),Y(y),size*.017,()=>draw(s.locks&bit?'arch':'door'));
   if(!s.paired&&s.locks&bit&&s.dir<0)text('← ↓',X(x),seen(Y(y+2.65)),size*.68,cream);
   else if(s.locks&bit)star(X(x),Y(y+2.45),size*.24,yellow)
  }
  at(X(34),Y(0),size*.022,()=>draw('fountain'));
  if(s.freed)at(X(8),Y(0),size*.015,()=>draw('violin'));
  if(s.locks&64)at(X(38),Y(4),size*.015,()=>draw('stool'));
 }else
 if(s.climb){
  const ridge=s.room===4;
  const wash=c.createLinearGradient(0,0,0,H);
  wash.addColorStop(0,ridge?'#36578f':'#18182f');wash.addColorStop(1,ridge?'#ffc68e':'#985e74');
  paper(wash);
  for(let i=0;i<34;i++)star((i*731-cx*2+W)%W,(i*i*73%H)*.6,1.6+Math.sin(i+t),'#ffe2ad');
  sunlight(c,W*.7,H*.26,W,H,'#ffdf99');
  for(let j=0;j<3;j++)for(let i0=-2;i0<10;i0++){const i=i0+Math.floor(cx*(.3*(j+1))/8);
   const x=(i*8-cx*(.3*(j+1)))*size,y=H*(.34+.13*j+.16*Math.cos(i*6.7+j))+(s.y-8)*size*.12;
   poly(['#69507a','#46405f','#272a4c'][j],x-7*size,H,x,y,x+size*2,y+size,x+size*8,H);
   poly('#e8b7a649',x,y,x-size*1.4,y+size*4,x+size*2,y+size);
  }
  if(!ridge)for(let d of [-1,1])for(let i=-1;i<16;i++){
   const x=X(d<0?0:a.width),y=Y(i*3);
   poly('#1b203a',x,y,x+d*8*size,y+size,x+d*9*size,y-size*4,x,y-4*size,x-d*size*.25,y-size*2)
  }
  still=false;
  // The cascade belongs to the river below the three lanterns.
  // The other mountain paths share this camera but have no river here.
  if(s.level===3&&s.room===0)for(let i=0;i<6;i++){
   const x=X(19+2*i),y=Y(6.4+i);
   if(x>W||x+size*2.4<0||y>H||y+size*12<0)continue
   if(painter?.pool(c,x,y,size*2.4,12*size,size,cx*size,t*2.8,'water'))continue
   box(x,y,size*2.4,H,'#367ca7');line('#8ee8ea',3,x,y,x+size*2.4,y);
   for(let j=0;j<4;j++)box(x+size*(.2+j*.48),y+size*((t*3+j)%3),2,size,'#66dce3')
  }
 }else{
 const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,['#58bcca','#ad745f','#5496b4','#9c6790','#507f9c'][s.room]);sky.addColorStop(.7,'#ffdf9f');
 paper(sky);
 sunlight(c,W*.77,H*.26,W,H,'#fff9cf');
 for(let i0=-1;i0<18;i0++){const i=i0+Math.floor(cx*.26/5);
  const x=(i*5-cx*.26)*size,y=H*(.43+Math.sin(i*45)*.12);
  oval(x,y+4*size,5*size,4*size,'#909d7c');
 }
 for(let i=Math.floor(cx*.58/6)-1;i<cx*.58/6+v/6+2;i++){
  let x=(i*6-cx*.58)*size,y=base-size*(3.2+1.4*Math.cos(i*31));
  at(x,y,size/100,()=>{
   box(0,0,525,1500,i%2?'#db9259':'#efb374');box(394,0,131,1500,'#bc714a');
   poly('#913f30',-38,7,49,-118,407,-118,557,7);poly(clay,-42,-4,48,-127,390,-127,477,-4);
   for(let j=0;j<3;j++)line('#ff9150',8,25-17*j,-99+34*j,398+25*j,-99+34*j);
   for(let j=0;j<4;j++){const px=64+111*j;box(px,42,60,107,brown,25);box(px+6,47,48,94,shade,22);line(yellow,4,px+30,51,px+30,142)}
   for(let j=0;j<11;j++)box(-9+j*47,169,47,76,j%2?cream:i%2?clay:aqua,10);
   box(22,255,243,293,brown,58);box(57,275,180,301,shade,42);
  })
 }
 }
 still=false
 if(!painted){
 world('backdrop',c,W,H,s.level,cx,[5,6,7,8,10,16,18,21,22,24,26,30,33,39].includes(s.level),false)
 }
 world('flush',c,true) // what is painted before the floors stands behind them: the 3D layer put every floor at the very back, so a giant or a lamp of the background hid the ground he runs on
 function slab(x:number,r:number,y:number,h:number){
  if(painted&&s.garden&&!y)return
  if(painter?.slab(c,X(x),Y(y),(r-x)*size,h*size,size,s.level,cx*size,s.room))return
  if(!s.garden||y)world('platform',c,X(x),Y(y),(r-x)*size,h*size,size,s.prison||s.tombs?'#697392':s.city?'#f3c982':s.garden?'#77b64e':s.palace?'#aa4355':s.inn?'#c1734a':'#be8649')
  if(s.garden){if(!y)return;box(X(x),Y(y),(r-x)*size,size*.56,"#8a583a",7);box(X(x),Y(y),(r-x)*size,size*.24,"#89b847",5);return}
  if(s.inn&&y>0){for(let j=x+1;j<r;j+=6)box(X(j),Y(y),.41*size,3*size,brown);box(X(x),Y(y),(r-x)*size,.49*size,cream);for(let j=x;j<r;j+=2)box(X(j),Y(y),size,.39*size,clay);return}
  const w=(r-x)*size,l=X(x),q=Y(y);
  if(s.city||s.palace||s.trial||s.court||s.prison||s.tombs){
   if(q>H||q+h*size<0)return;
   const [mortar,stone,rim,inlay]=s.city?['#a46235','#ffecbf','#fff9e2','#d89427']:s.palace?['#69404a','#af4956','#ffde94','#f2a348']:s.trial?['#462934','#7e4836','#f1b777','#dab067']:s.prison?['#212035','#47455e','#79768c','#877688']:s.tombs?['#353349','#645e69','#b6ad9f','#dac9ab']:['#533e44','#c18969','#ffd09a','#ad693c'];
   box(l,q,w,h*size,mortar);
   for(let j=0;j<Math.min(h,5);j++)for(let i=Math.max(x,Math.floor(cx));i<Math.min(r,cx+v+1);i++){
    const u=X(i),y=q+size*j;
    box(u+1,y+.07*size,size-2,size*.73,stone,3);
    box(u,y,size,.13*size,rim,2);
    if((i+j)%4===0)poly(inlay,u+size*.5,y+size*.14,u+size*.74,y+size*.44,u+size*.5,y+size*.71,u+size*.26,y+size*.44);
    else line(mortar,1.2,u+.26*size,y+.51*size,u+.64*size,y+.51*size)
   }
   return
  }
  if((s.trellis||s.roots||s.roofs||s.inn||s.work||s.forge||s.twins)&&q>=-size&&q<=H){
   const board=s.forge?'#394651':s.roofs?'#944143':s.trellis?'#735034':s.twins&&s.red?'#8d373b':'#915136';
   box(l,q,w,h*size,'#3d3035');
   for(let i=Math.max(x,Math.floor(cx));i<Math.min(r,cx+v+1);i++){
    const u=X(i);
    box(u+1,q,size-2,size*.64,board,3);
    box(u,q,size,.12*size,s.forge?'#91b5bb':s.trellis?'#a8c653':'#f0bc78');
    oval(u+size*.22,q+.36*size,.06*size,.06*size,'#ffe5ad');
    line('#ffffff33',1.2,u+size*.37,q+.41*size,u+size*.75,q+.34*size);
    if(s.trellis&&i%3===0)for(let j=0;j<=i%5;j++)oval(u+.12*size*Math.sin(j*2),q+(.73+j*.22)*size,.16*size,.19*size,j%2?'#739c40':'#c0dc68')
   }
   return
  }
  if(s.dust&&y===4||s.forge&&y===3){
   box(l,q,w,.13*size,'#ae9379');
   for(let i=0;i<r-x;i+=.45)box(l+i*size,q,.22*size,.43*size,'#56444a');
   return
  }
  if(s.bath){
   box(l,q,w,h*size,'#206074');
   for(let i=0;i<r-x;i++){box(l+i*size,q,size-1,.34*size,i%2?'#fff2cc':'#baeadc');box(l+i*size,q+.35*size,size-1,.34*size,'#2b9191')}
   return
  }
  if(s.hill){
   box(l,q,w,h*size,'#b88155',4);
   for(let j=0;j<r-x;j++)box(l+j*size,q,size-2,.66*size,j%3?'#e0af78':'#eac68f',4);
   box(l,q,w,.18*size,'#84973c');return
  }
  if(s.climb){
   if(q< -size||q>H)return;
   poly('#20223e',l,q,l+w,q,l+w-size*.3,q+size*.69,l+w*.75,q+size*.88,l+w*.64,q+size*.67,l+size*.5,q+size*.97);
   box(l,q,w,.23*size,'#d2ae91',5);
   for(let i=0;i<r-x;i++)poly(i%3?'#52516a':'#6a6880',l+i*size,q+.23*size,l+(i+1)*size,q+.23*size,l+(i+.7)*size,q+.67*size,l+(i+.1)*size,q+.54*size);
   return
  }
  box(l,q,w,h*size,'#834631',5);box(l,q,w,.21*size,'#ffda83',3);box(l,q+.21*size,w,.18*size,'#cf7247');
  for(let i=0;i<r-x;i++)box(l+i*size,q+.43*size,size-2,.35*size,i%3?'#a85739':'#ad6242',3)
 }
 let low=0;
 for(const [x,r,f] of a.pits||[]){slab(low,x,0,10);low=r;if(!painter?.pool(c,X(x),Y(-.3),(r-x)*size,H,size,cx*size,t,f==='lake'?'water':'mud')){box(X(x),Y(-.48),(r-x)*size,H,f==='lake'?aqua:'#597751');for(let j=x;j<r;j+=.6)oval(X(j+.3),Y(-.48+.06*Math.sin(j+t)),.33*size,.1*size,cream)}}
 slab(low,a.width,0,10);
 for(const [l,r,y,gate] of g.shelves())if(y){
   if((s.arbor||s.abyss)&&!(s.room===2&&gate===1)){const crack=s.fracture.get(l),v=Y(y)+(crack?Math.cos(31*t)*2:0);if(painter?.slab(c,X(l),v,(r-l)*size,size*.6,size,s.level,cx*size,s.room)){if(gate===7){c.save();c.globalAlpha=crack?.55:.28;box(X(l),v,size*(r-l),size*.2,crack?'#ff4332':'#ffd368',3);c.restore()}}else{box(X(l),v,size*(r-l),size*.51,"#542935",3);for(let j=l;j<r;j++)box(X(j),v,size-1,size*.28,gate===7?(crack?"#ff4332":j%2?"#ffd368":"#8b482e"):"#c67e4a",2)}}else slab(l,r,y,.83);
   if(s.mounts)box(X(l),Y(y)-2,(r-l)*size,size*(painted?.12:.26),y%6?"#fff7d7":"#62e2fe",6);
   if(gate===2)for(let j=l;j<r;j++)box(X(j),Y(y),size,(painted?.2:.5)*size,j%2?cream:clay,6);
 }
 if(!painted&&s.level===2&&!s.roots&&!s.hill&&!s.work&&!s.bath&&!s.forge&&!s.twins&&!s.dust&&!s.court&&!s.climb&&s.room===1){
  for(let i=0;i<12;i++){
   const x=X(i*4.5),y=Y(0);
   box(x,y-1.5*size,4.5*size,1.5*size,'#613845');
   box(x+size*.35,y-size*1.4,3.8*size,1.4*size,shade,18);
   if(s.lit)oval(x+size*2.3,y-size,.13*size,.21*size,yellow)
  }
 }
 if(s.level===2&&!s.roots&&!s.hill&&!s.work&&!s.bath&&!s.forge&&!s.twins&&!s.dust&&!s.court&&!s.climb&&s.room===2){
  const d=s.hatch?-.7:.7;
  poly(brown,X(16),Y(0),X(22),Y(0),X(19),Y(1.6));
  line(yellow,5,X(15),Y(1.6-d),X(23),Y(1.6+d));
  for(const dir of [-1,1]){
    const x=19+dir*4,y=1.6+d*dir;
    line(cream,2,X(x),Y(y),X(x-1),Y(y-.8),X(x+1),Y(y-.8),X(x),Y(y));
  }
 }
 const paint=(x:number,y:number,k:string,z=1)=>at(X(x),Y(y),size*.013*z,()=>draw(k,t));
 for(const p of items[s.room])if((!p.taken||p.art==='rake'||s.roots&&p.art==='pendulum')&&p.x>cx-(p.art==='snowRoll'?9:p.art==='rake'||p.art==='pendulum'||p.art==='platter'?7:2)&&p.x<cx+v+(p.art==='snowRoll'?9:p.art==='rake'||p.art==='pendulum'||p.art==='platter'?7:2)){
  if(s.paired&&painter&&(p.art==='sackMob'||p.art==='bug')){
   const bob=Math.sin(s.enemyTime*9+p.x)
   c.save();c.translate(X(p.x),Y(p.y))
   if(Math.cos(s.enemyTime*(p.art==='bug'?1.65:1.25)+((p as {home?:number}).home??p.x))<0)c.scale(-1,1)
   c.rotate(bob*.07)
   painter.prop(c,p.art,size*1.32,size*(1.19+.06*bob),t);c.restore()
   continue
  }
  if(s.twins&&p.art==='shard'&&(s.room===3&&!s.wallTime||s.room===2&&!s.steady)){paint(p.x,p.y,'lock');continue}
  if(p.art==="jet"){if(!painter?.jet(c,X(p.x),Y(0),Y(2+2*g.tray(p.x)),size*.8,g.s.clock))line("#74eaff",size*.54,X(p.x),Y(0),X(p.x),Y(2+2*g.tray(p.x)));continue}
  if(p.art==="awning"){at(X(p.x),Y(.5),size*.02,()=>{c.rotate(.24*g.tray(p.x));for(let k=-3;k<3;k++)box(20*k,0,20,15,k%2?(s.roofs&&g.tray(p.x)>0?"#39d880":clay):cream,4)});continue}
  if(s.paired&&s.abyss&&p.art==='net'&&painter){
   c.save();c.translate(X(p.x),Y(p.y))
   painter.prop(c,'art:r-ropeblue',size*.74,size*2.02,t);c.restore()
   continue
  }
  if(s.mounts&&p.art==="ice"){if(p.y%6===0)text("Frena · Acción",X(p.x),seen(Y(p.y+1.9)),15,cream);continue}
  if(s.hill&&s.paired&&painted&&['cross','hidden'].includes(p.art))continue
  if(s.paired&&painter&&p.art==='snowRoll'){
   const dx=X(p.x+8*g.tray(p.x))
   if(dx>-size&&dx<W+size){
    c.save();c.translate(dx,Y(p.y+.73));c.rotate(g.tray(p.x)*10)
    c.translate(0,size*.73);painter.prop(c,'art:snowball',size*1.46,size*1.46,t);c.restore()
   }
   continue
  }
  if(p.art==='lostLamb'&&painter){
   const u=clamp((t-p.opt!)/1.8,0,1),leap=Math.sin(Math.PI*u)
   c.save();c.translate(X(p.x+1.32*u),Y(p.y+.63+leap*1.79))
   c.globalAlpha=1-u*u;c.rotate(leap*.48)
   painter.prop(c,'sheep',size*1.76,size*1.88,t);c.restore();continue
  }
  if(p.art==="snowRoll"){const x=X(p.x+8*g.tray(p.x));oval(x,Y(p.y+.68),size*.71,size*.71,"#e2edff");oval(x-5,Y(p.y+.9),size*.31,size*.31,"white");continue}
  if(p.art==="lanternWay"){paint(p.x,p.y,s.wallTime?"portal":"arch");continue}
  if(s.paired&&s.trellis&&painter&&(p.art==='hammock'||p.art==='highVine')){
   const bend=s.sag&&Math.abs(s.x-p.x)<1?.39:0
   c.save();c.translate(X(p.x),Y(p.y-bend))
   for(const side of [-1,1]){
    c.save();c.translate(side*1.26*size,0);c.rotate(side*1.02)
    painter.prop(c,'art:r-vine',size,2.57*size,t);c.restore()
   }
   painter.prop(c,'art:r-vinebasket',4*size,2.47*size,t)
   c.restore()
   continue
  }
  if(p.art==="hammock"||p.art==="highVine"){const drop=s.sag&&Math.abs(s.x-p.x)<1?.48:.1;line(p.art==="hammock"?yellow:"#b8eb76",6,X(p.x-1.6),Y(p.y+.62),X(p.x),Y(p.y-drop),X(p.x+1.6),Y(p.y+.62));continue}
  if(p.art==='patrol'&&s.paired&&painter){
   const closed=!!(s.locks&1),feet=Y(p.y+(closed?1.66:0)),left=X(p.x)
   if(left>-4*size&&left<W+4*size){
    c.save();c.translate(left,feet);c.globalAlpha=closed?.71:.93
    c.save();c.translate((g.guardX(p.x)-p.x)*size,0)
    painter.prop(c,'guard',size*1.55,size*2.28,t);c.restore()
    if(closed)painter.prop(c,'art:celldoor',size*2.7,size*3.1,t)
    c.restore()
   }
   continue
  }
  if(p.art==="patrol"){if(s.prison&&s.room===2&&!s.promise)continue;paint(p.x+7*Math.sin(s.enemyTime*1.3+p.x),p.y,"guard",1.4);continue}
  if(p.art==="restKey"){paint(p.x,p.y,"pad");if(!s.promise)paint(p.x,p.y+.5,"bigKey");continue}
  if(p.art==="platter"){const x=p.x+6*g.tray(p.x);paint(x,p.y,"meal",1.4);if(!s.paired&&!s.halt)text('¡Salta!',X(x),seen(Y(p.y+1.8)),15,cream);continue}
  if(p.art==='pendulum'){
   if(s.paired&&s.roots&&painter){
    const x=X(g.swingX(p.x)),y=Y(p.y+.65)
    if(x<-2*size||x>W+2*size)continue
    line('#f9c475',size*.05,X(p.x),Y(p.y+7),x,y)
    c.save();c.translate(x,y)
    const lamp=c.createRadialGradient(0,0,0,0,0,size*2.45)
    lamp.addColorStop(0,'#ffffdc');lamp.addColorStop(.33,'#ffb631aa');lamp.addColorStop(1,'#ff990000')
    c.fillStyle=lamp;c.fillRect(-size*2.5,-size*2.5,size*5,size*5)
    painter.prop(c,'lamp',size*1.15,size*1.6,t);c.restore();continue
   }
   const xo=g.swingX(p.x),px=p.x+(p.x===49&&s.steady?5:0);
   line('#f1ce7777',4,X(px-5),Y(p.y),X(px+5),Y(p.y));
   for(let j=0;j<17;j++){
    const x=X(px+(xo-px)*j/16),y=Y(p.y+7-j*.4);
    oval(x,y,size*(j%2?.16:.09),size*.26,'#adb3b8');oval(x,y,.055*size,.15*size,shade)
   }
   oval(X(xo),Y(p.y+.47),size*.47,size*.47,shade);star(X(xo),Y(p.y+.47),size*.3,yellow);continue
  }
  if(s.peak&&p.art==='rail')continue
  if(p.art==='rake'){
    const x=g.rakeX(p.x);
    if(s.paired&&painter){
     if(X(x)<-size*2||X(x)>W+size*2)continue
     c.save();c.translate(X(x),Y(p.y))
     c.globalAlpha=.86
     painter.prop(c,'pile',size*1.9,size*.78,t)
     if(!p.taken&&!s.halt){
      c.translate(0,-size*(1.92+.14*Math.cos(t*4)))
      painter.prop(c,'coin',size*.81,size*.81,t)
     }
     c.restore()
    }
    line('#ffd8869a',3,X(p.x-6),Y(p.y),X(p.x+6),Y(p.y));
    line(brown,size*.15,X(p.x),Y(p.y+7.8),X(x),Y(p.y+.55));
    box(X(x-.87),Y(p.y+.71),size*1.74,size*.26,s.halt?aqua:clay);
    for(let j=-3;j<=3;j++)line(cream,3,X(x+.25*j),Y(p.y+.48),X(x+.25*j),Y(p.y+.08));
    continue
  }
  if(p.art==='burner'){
   const heat=g.heat(p.x);paint(p.x,p.y,'vent');
   if(s.paired&&s.forge&&painted&&painter){
    const x=X(p.x),y=Y(p.y),rise=Math.min(1,Math.max(0,heat-2.09))
    if(rise>0){
     const glow=c.createRadialGradient(x,y,0,x,y,size*1.8)
     glow.addColorStop(0,'#ffb120');glow.addColorStop(1,'#fa802600')
     c.save();c.globalCompositeOperation='lighter';c.globalAlpha=rise
     c.fillStyle=glow;c.fillRect(x-size*2,y-size*2,4*size,3*size)
     for(let j=0;j<5;j++){
      const lift=((t*.9+j*.4)%1)
      c.save();c.translate(x+Math.sin(j*2.4+t)*size*.66,y-size*rise*lift*2.3)
      c.globalAlpha=rise*(1-lift)
      painter.prop(c,'fire',size*.42,size*.62,t);c.restore()
     }
     c.restore()
    }
   }else{
    if(heat>2.2)oval(X(p.x),Y(p.y),size,.2*size,heat<3.15?yellow:clay);
    if(heat>3.15)paint(p.x,p.y,'fire',1.8)
   }
   continue
  }
  if(s.forge&&s.room===2&&!s.jam&&p.art==='shard'){paint(p.x,p.y,'lock');continue}
  if(s.dust&&s.room===3&&!s.drained&&p.art==='shard'){paint(p.x,p.y,'lock');continue}
  if(p.art==='vent'){
    paint(p.x,p.y,'vent');
    const pulse=g.vent(p);
    if(!s.clean){
     if(pulse>4.1)oval(X(p.x),Y(.12),size*.72,size*.19,yellow);
     if(pulse<1.4)for(let i=0;i<11;i++)paint(p.x+Math.sin(i*48)*.8,(pulse*4+i/3)%4,'dust',.9)
    }
  }else if(p.art==='fall'){
   const y=g.fallY(p);
   if(g.lampGuard()){
    const u=X(p.x),v=Y(p.y+2.1)
    const pulse=size*(1.8+.14*Math.sin(4*t))
    const light=c.createRadialGradient(u,v,0,u,v,pulse)
    light.addColorStop(0,'#edffff');light.addColorStop(.4,'#56e6ffb5');light.addColorStop(1,'#176aff00')
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=light;c.fillRect(u-pulse,v-pulse,pulse*2,pulse*2);c.restore()
    paint(p.x,p.y+1.5,s.cavern?'crystal':s.abyss?'crest':'lamp',1.1)
    if(!s.stun)paint(p.x,y,'rock',1.5)
    continue
   }
   oval(X(p.x),Y(p.y),size*.8,size*.12,'#170c2e');
   if(s.stun)text("◆",X(p.x),Y(p.y+1.7),size*.68,aqua);else if(y===p.opt)text('!',X(p.x),Y(p.y+1.8),size*(.9+.17*Math.sin(t*9)),'#ffb165');
   for(let i=0;i<3;i++)oval(X(p.x+.25*Math.sin(i+t)),Y(y-(t*3+i)%2),size*.063,size*.08,cream);
   paint(p.x,y,'rock',1.5)
  }else if(p.art==="cage"&&s.paired&&painter){
   // Dock flush with the floor during the entire boarding window.
   const top=p.opt!,ride=s.lift&&s.ladder&&s.x===p.x
   const cy=ride?s.y:p.y+(top-p.y)*clamp((g.cage(p.x)-.23)/.65,0,1)
   for(const d of [-1,1])line('#574858',2.5,X(p.x+d),Y(top+3),X(p.x+d),Y(cy+1.42))
   c.save();c.translate(X(p.x),Y(cy-.64))
   painter.prop(c,'lift',2.63*size,2.4*size,t);c.restore()
  }else if(p.art==="cage"){const top=p.opt!,cy=s.lift&&s.ladder&&s.x===p.x?s.y:p.y+(top-p.y)*g.cage(p.x);for(const d of [-1,1])line(yellow,2,X(p.x+d),Y(top+3),X(p.x+d),Y(cy));box(X(p.x-1.2),Y(cy),2.4*size,.34*size,yellow,5);box(X(p.x-1),Y(cy+2),size*2,size*2,"#ffc65142");
  }else if(p.art==='chain'||p.art==='lift'){
   line(brown,5,X(p.x),Y(p.y),X(p.x),Y(p.opt!));
   for(let j=p.y;j<p.opt!;j+=1)paint(p.x,j,'chain',.85);
   if(p.art==='lift'){
    const up=s.ladder&&s.lift&&s.x===p.x?s.y-p.y:s.court?s.returnLift:0;
    paint(p.x,p.y+up,'lift');paint(p.x+1.5,p.opt!-up,'rock')
   }
   if(!s.paired)text('↓',X(p.x),seen(Y(p.y+1.5)),size,cream)
  }else if(p.art==='ladder'){
   if(!painter?.ladder(c,X(p.x),Y(p.y),Y(p.opt!+.35),size*1.05)){
   for(let j=p.y;j<p.opt!;j+=.35)line(cream,3,X(p.x-.4),Y(j),X(p.x+.4),Y(j));
   for(let d of [-1,1])line(brown,5,X(p.x+d*.4),Y(p.y),X(p.x+d*.4),Y(p.opt!))
   }
   }else paint(p.x,p.y,p.art);
  if(!s.paired&&['chest','jar','ladder'].includes(p.art))text('↓',X(p.x),seen(Y(p.y+1.65)),size*.63,cream)
 }
 dimRoom('ovens',s.level===2&&!s.roots&&!s.hill&&!s.work&&!s.bath&&!s.forge&&!s.twins&&!s.dust&&!s.court&&!s.climb&&s.room===1&&!s.lit,'#25192e',.52);
 if(s.level===2&&!s.roots&&!s.hill&&!s.work&&!s.bath&&!s.forge&&!s.twins&&!s.dust&&!s.court&&!s.climb&&s.room===3&&!s.lit)paint(21,2.7,'ice',1.6);
 for(const [x,y] of s.paint){paint(x,y,'lamp');oval(X(x),Y(y+.72),size*.51,size*.51,s.palace||s.room===3?'#c761ff99':'#37baff99')}
 if(s.paired&&s.garden&&s.room===0&&s.n<2&&painter&&X(30)>-size*3&&X(30)<W+size*3){
  c.save();c.translate(X(30),Y(3))
  painter.prop(c,'art:oak',size*5.7,size*5.9,t)
  for(let j=-1;j<=1;j++){
   c.save();c.translate(size*j*1.4,-size*(3.67-.43*Math.abs(j)+.06*Math.sin(t*4+j)))
   painter.prop(c,'apple',size,size,t);c.restore()
  }
  c.restore()
 }
 if(s.paired&&s.roofs&&!s.n&&s.phase&&painter&&X(9)>-3*size){
  const height=s.ladder?s.y:4
  c.save();c.translate(X(9),Y(height))
  painter.prop(c,'window',3.2*size,3.2*size,t)
  c.translate(0,size*1.24);painter.prop(c,'balcony',size*3.9,size*1.61,t)
  for(const dir of [-1,1]){
   c.save();c.translate(dir*size*1.36,-size*(1+height*.14))
   painter.prop(c,'flower',size*1.21,size*1.21,t);c.restore()
  }
  c.restore()
 }
 if(s.ladder&&s.lift&&s.forge)paint(s.x,s.y,'lift');
 // The valve changes collision immediately. Let the visible waterline
 // travel to the new height instead of cutting away the entire pool.
 const was=lens.water??s.water
 const level=lens.water=was+clamp(s.water-was,-dt*7.5,dt*7.5)
 if(level>0){
  c.save()
  if(s.bath)c.globalAlpha*=Math.min(1,level/.8)
  box(0,Y(level),W,H,'#158bb89c')
  for(let i=0;i<v*2;i++)oval(i*size*.5,Y(level+.05*Math.sin(i+t*4)),.37*size,.085*size,'#d9fffc')
  for(let j=0;j<22;j++)oval(j*73%W,Y((t+j*.17)%3*level/3),2,2,cream)
  c.restore()
 }
 if(s.boat&&s.court&&painted&&painter){
  const angle=(s.x-10)*Math.PI/32
  c.save();c.translate(X(s.x),Y(s.y)+size*.96)
  c.rotate(-Math.cos(angle)*.29);c.scale(-1,1)
  painter.prop(c,'plane',size*3.35,size*1.6,t);c.restore()
 }else if(s.boat&&s.twins&&s.vehicle==='car'&&painted&&painter){
  c.save();c.translate(X(s.x),Y(s.y)+size*.85)
  c.rotate(.045*Math.sin(t*9));painter.prop(c,'car',size*2.64,size*1.6,t);c.restore()
 }else if(s.boat&&s.inn&&painter){
  c.save();c.translate(X(s.x),Y(s.y)+size*1.09)
  c.rotate(-.16*Math.cos((s.x-10)*Math.PI/21))
  painter.prop(c,'plate',size*2.25,size*2.25,t);c.restore()
 }else if(s.boat&&s.bath&&s.paired&&painter){
  painter.jet(c,X(s.x),Y(0),Y(s.y-.42),size*.85,t)
  c.save();c.translate(X(s.x),Y(s.y-.79))
  painter.prop(c,'lily',size*2.25,size*1.42,t);c.restore()
 }else if(s.boat)paint(s.x,s.y-(s.vehicle==='raft'?.8:0),s.vehicle);
 if(s.boost&&!s.charge)box(X(s.x-1),Y(s.y+2),size*2*s.boost/.8,6,yellow);
 const [tx,ty,art,op,arg]=goal(),gx=riding?s.x:tx+s.pushed;
 // Stand beside the patient so the robe never covers the dressing.
 const treating=s.paired&&op==='pull'&&!!arg
 const patient=tx+(s.tombs&&art==='mother'?-1:1)*1.54
 if(s.tombs&&s.paired&&painter){
  for(const e of s.echoes)if(e.room===s.room&&e.action==='rescue'&&t-e.time<3&&Math.abs(e.x-s.x)<v){
   const u=(t-e.time)/3
   c.save();c.translate(X(e.x-.75+Math.sin(u*7)),Y(e.y+.33+u*5))
   c.globalAlpha=1-u;c.shadowBlur=size;c.shadowColor='#ffca43'
   painter.prop(c,'lamp',size*1.36,size*1.5,t);c.restore()
  }
 }
 if(s.paired&&s.abyss&&!s.n&&painter){
  if(X(18)<W+size&&X(24)>-size){
   for(let j=0;j<3;j++){
    c.save();c.translate(X(18+j*.14),Y(2.31-j*.44));c.rotate(Math.PI/2)
    painter.prop(c,'art:r-ropeblue',size*1.52,size*6,t);c.restore()
   }
  }
  if(X(24.5)<W+size*2&&X(24.5)>-size*2){
   c.save();c.translate(X(24.5),Y(6));c.scale(-1,1)
   painter.prop(c,'cast:vigilante',size*1.9,size*2.7,t);c.restore()
  }
 }
 if(s.paired&&s.mounts&&painter){
  if(!s.n&&!s.picking){
   if(!s.phase)paint(12.17,3,'shepherd',1.5)
   else{
    const r=size*1.57,f=clamp((s.x-13.2)/2.45,0,1)*clamp((25-s.x)/3,0,1)
    if(f>0){
     c.save();c.translate(X(s.x+2.63),Y(5.92))
     c.globalAlpha=f;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
     c.save();c.translate(-2*r,-r)
     painter.back(c,4*r,2*r,31,0,0,.64);c.restore()
     c.translate(0,r*.69);painter.prop(c,'sheep',r*1.67,r*1.58,t);c.restore()
    }
   }
  }
  if(s.room>=1&&s.room<=3){
   const x=[0,40,18,10][s.room],y=[0,9,18,20][s.room]
   if(X(x)>-size*5&&X(x)<W+size*3){
    paint(x,y,'scope',1.52)
    if(s.room===3)paint(x+3,20,'city',2.35)
   }
  }
 }
 if(s.paired&&s.prison&&!s.n&&painter&&X(24)<W+4*size&&X(24)>-4*size){
  const lift=s.phase?1:clamp(s.pushed/12,0,1)
  c.save();c.translate(X(24),Y(3+3.64*lift))
  painter.prop(c,'art:celldoor',size*3.89,size*4.56,t)
  c.translate(-size*1.83,0);c.rotate(lift*Math.PI*3)
  painter.prop(c,'gear',size*1.21,size*1.21,t);c.restore()
 }
 if(s.paired&&op==='quake'&&painter&&X(tx)>-size*7&&X(tx)<W+size){
  const f=s.shock/1.63
  if(s.prison){
   c.save();c.translate(X(tx+4.2),Y(ty+.52*Math.sin(Math.PI*f)))
   c.rotate(-.13*f);painter.prop(c,'cast:gigante',size*4.6,size*5.17,t);c.restore()
  }
  for(let i=0;i<4;i++){
   c.save();c.translate(X(tx+.47+3.45*(1-f)+i*.55),Y(ty+.41*Math.abs(Math.sin(t*6-i))))
   if(f>.7){c.shadowColor='#ffbb39';c.shadowBlur=size*.55}
   painter.prop(c,s.city?'crystal':'rock',size*(1.13-.19*i),size*(1.05-.18*i),t);c.restore()
  }
 }
 if(s.paired&&op==='gavel'&&painter&&X(tx)>-size*5&&X(tx)<W+size){
  const beat=Math.min(1,s.shock/1.32)
  c.save();c.translate(X(tx+3.35),Y(ty))
  painter.prop(c,'cast:pregonero',size*1.55,size*2.5,t)
  c.translate(-size,size*(-.92-.84*(1-beat)))
  c.rotate(-1.1*beat)
  painter.prop(c,'art:mkhammer',size*1.6,size*1.6,t);c.restore()
  for(let j=0;j<3;j++){
   c.save();c.translate(X(tx+.58+2*(1-beat)+.49*j),Y(ty+.29+.2*Math.sin(9*t+j)))
   c.globalAlpha=1-j*.27
   painter.prop(c,'star',size*(.93-.22*j),size*(.93-.22*j),t);c.restore()
  }
 }
 if(s.paired&&s.garden&&op==='loop'&&painter){
  const bank=arg!,lit=s.loop>4.23
  if(X(bank)<W+size*2){
   c.save();c.translate(X(bank),Y(ty-.68))
   if(lit){c.shadowColor='#4bfe98';c.shadowBlur=size*.85}
   painter.prop(c,'dock',size*3.35,size*1.76,t);c.restore()
  }
  if(s.loop){
   c.save();c.translate(X(s.x),Y(s.y-.87));c.rotate(.049*Math.cos(3*s.loop))
   painter.prop(c,'raft',size*4.3,size*1.63,t)
   c.translate(-size*1.14,-size*.78)
   painter.prop(c,'sheep',size*1.42,size*1.37,t);c.restore()
  }
 }else if(op==="loop"){const ready=s.x>tx+(arg!-tx)*.87;paint(arg!,ty,"dock",2);if(s.loop){paint(s.x,s.y-.51,"raft",1.7);text(ready?"¡Salta!":"Espera",X(s.x),seen(Y(s.y+2.4)),19,ready?"#91ff94":cream)}}
 
 if(op==='railRun'){
  for(const x of s.rails)if(s.cart){
   box(X(x-.34),Y(s.fromY+1),size*.68,size,"#bd3028",4);line(cream,5,X(x-.3),Y(s.fromY+.2),X(x+.3),Y(s.fromY+.85));
   if(x>s.x&&x-s.x<5)text('¡Salta!',X(x),seen(Y(s.fromY+1.5)),17,cream)
  }

 }
 // Keep the balloon below the voice strip and the traveller beside
 // the launch point. The star meets the tether even on a short display.
 const rescueHeight=clamp((Y(ty)-top)/size-1.64,1.26,3)
 if(s.paired&&op==='rescue'&&painter&&!s.picking&&X(tx)>-size*3&&X(tx)<W+size*3){
  const dx=s.x<=tx?1:-1
  c.save();c.translate(X(tx+dx*1.54),Y(ty))
  if(dx>0)c.scale(-1,1)
  painter.prop(c,'wave',size*1.53,size*2,t);c.restore()
  c.save();c.translate(X(tx),Y(ty+rescueHeight))
  c.shadowBlur=size*.5;c.shadowColor='#ffca43';painter.prop(c,'balloon',size*1.4,size*1.55,t);c.restore()
 }else if(!s.paired&&(s.maul||s.palace||s.cavern||s.inn||s.trial||s.prison||s.mounts||s.abyss||s.tombs||s.trellis||s.city)&&op==='rescue')paint(tx,ty+3,'balloon',1.6)
 if((s.maul||s.palace||s.cavern)&&op==='traffic')text(s.clock%4<2.45?'VERDE':'ROJO',X(tx),seen(Y(ty+3.2)),signFilter?30:18,s.clock%4<2.45?'#4aff82':'#ff655d')
 if(op==='winches'&&!s.winch)paint(92,4,'lever',1.35);
 if(op==='harvest')for(let j=-2;j<=2;j++)paint(tx+j*1.18*(1-s.charge),ty+(3.6-.31*j*j)*(1-s.charge),'coin',.77);
 if(op==='waveJump'||op==='retreat'||op==='bossLatch')text(op==='waveJump'?'¡Salta!':op==='retreat'?signFilter?'←':'¡Atrás!':'¡Pisa el cierre!',W/2,H*.39,21,cream);
 if(s.peak&&s.room===3){
  line(brown,5,X(25),Y(8),X(69),Y(8));
  for(const x of s.cart?s.rails:[25+44*.32,25+44*.73]){
   if(!s.cart){
   box(X(x-.3),Y(9),size*.6,size,clay,3);
   line(cream,4,X(x-.26),Y(8.3),X(x+.24),Y(8.74));
   }
  }
  if(!s.paired&&op==='rescue')paint(tx,ty+3,'balloon',1.6)
 }
 if(s.pair){
  paint(s.x,s.y,'lift',1.5);
  if(s.pair===1){paint(s.mounts?37:49,36-s.y,'lift',1.5);text(Math.abs(s.y-18)<.65?'¡Ahora!':'Espera',X(51),seen(Y(21)),signFilter?26:18,cream)}
 }
 if(s.peak&&s.paired&&painter&&((!s.n&&!s.phase&&!s.ground)||s.travel&&s.vehicle==='cape')){
  c.save();c.translate(X(s.x),Y(s.y+1.77));c.rotate(.09*Math.sin(t*3))
  painter.prop(c,'art:hangglider',size*4.5,size*1.97,t);c.restore()
 }else if(s.travel&&s.vehicle==='cape')poly('#ac293e',X(s.x),Y(s.y+1),X(s.x-2.4),Y(s.y+1.3+.27*Math.sin(10*t)),X(s.x-1.4),Y(s.y+.24));
 if(op==='toss')box(X(arg!-1),Y(ty)-4,2*size,6,yellow);
 if(s.level===3&&s.room===4)paint(33,18.2,'rock');
 if(op==='push'){paint(arg!,ty,'pad');if(art==='chair')paint(arg!,ty+1.1,'hatch')}

 for(const e of s.echoes)if(e.room===s.room&&t-e.time<4&&Math.abs(e.x-s.x)<v)at(X(e.x),Y(e.y),size*.014,()=>response(c,e,t-e.time));
 // Use the live goal (moving catches, changed lever, refill, alternate ladder).
 const alternatives=task()[3].filter(([,,,m])=>((m==='other'||!s.paired&&m==='wrong')&&!s.phase)||m==='falseBlock'&&op==='bump'&&art!=='brick')
 ;(s as any).origin={u:X(s.x)/W,v:Y(s.y+.9)/H}
 if(s.engaged)(s as any).marker=hop?{x:X(hop.from),y:Y(hop.base)}:{x:X(gx),y:Y(ty)}
 const rim=(x:number,y:number,r:number)=>{
  c.save();c.beginPath();c.ellipse(X(x),Y(y),size*r,size*r*.29,0,0,Math.PI*2)
  c.shadowColor='#ffb319';c.shadowBlur=9;c.lineWidth=5;c.strokeStyle='#9b5018';c.stroke()
  c.lineWidth=2.7;c.strokeStyle='#fff7a1';c.stroke();c.restore()
 }
 if(painter&&s.paired&&!s.picking&&!hop){
  const block=g.breakAhead()
  if(block){
   const x=X(block.x),y=seen(Y(block.y+2.05)),r=size*(.48+.05*Math.sin(t*9))
   oval(x,y,r,r,'#682f19')
   oval(x,y,r*.9,r*.9,'#ffa928')
   c.save();c.beginPath();c.arc(x,y,r,t*4,t*4+4.75)
   c.strokeStyle='#fffae2';c.lineWidth=3;c.stroke();c.restore()
   if(s.stuck)text('↓',x,y,size*.74,shade)
  }
  if(op==='push'&&s.stuck){
   const dir=Math.sign(arg!-tx),back=gx-1.1*dir
   rim(back,ty,.64)
   rim(arg!,ty,1.08+.1*Math.sin(t*5))
  }
 }
 if(s.paired&&painter&&!s.picking){
  const [gx,gy,k,m]=goal()
  if(s.tombs&&!s.room&&s.n===2&&k==='paper'&&X(gx)<W+3*size){
   // The messenger waits above the note, then follows its delivery route.
   const reach=clamp((s.x-71)/4,0,1)
   c.save();c.translate(X(gx+1.1+reach*3),Y(8.38+.27*Math.sin(t*5)))
   painter.prop(c,'dove',size*1.38,size*1.15,t);c.restore()
   rim(gx,gy,.92+.12*Math.sin(t*6))
  }
  if(s.prison&&['book','paper','stamp'].includes(k)&&!hop){
   rim(gx,gy,1.08+.14*Math.cos(t*6))
   for(let j=0;j<3;j++){
    const f=(t*.8+j/3)%1
    c.save();c.globalAlpha=Math.sin(Math.PI*f)
    c.translate(X(gx+.87*Math.sin(j*4+f)),Y(gy+.33+1.84*f))
    painter.prop(c,'star',size*.31,size*.31,t);c.restore()
   }
  }
  if(s.roofs&&k==='gust'&&m==='guard'){
   const end=hop?.from??gx,base=hop?.base??gy
   for(let j=0;j<5;j++){
    const f=(t*.65+j/5)%1
    const u=X(end+(s.x-end)*(1-f))
    if(u<0||u>W)continue
    c.save();c.translate(u,Y(base+1.21+Math.sin(f*8)*.62))
    c.rotate(5*f);c.globalAlpha=Math.sin(f*Math.PI)*.85
    painter.prop(c,'feather',size*.65,size*.79,t);c.restore()
   }
  }
  if(s.level===12&&k==='barrel'&&m==='serve'&&X(19)>-3*size&&X(19)<W+size){
   const f=(t*.46)%1,up=Math.min(1,f*1.24)
   rim(19,0,.82+.18*Math.sin(t*5))
   c.save();c.translate(X(18.16),Y(.48+up*3.24))
   c.globalAlpha=Math.min(1,9*f,7*(1-f))
   painter.prop(c,'basket',size*1.46,size*1.14,t)
   c.translate(0,-size*.72);painter.prop(c,'grape',size*.86,size*.94,t);c.restore()
  }
  if(s.level===13&&m==='drink'&&X(gx)>-size&&X(gx)<W+size*2){
   rim(gx-1,gy,.69+.13*Math.sin(t*6))
   c.save();c.translate(X(gx-1),Y(gy+.24))
   c.rotate(.2*Math.sin(t*4));painter.prop(c,'jug',size*1.16,size*1.39,t);c.restore()
  }
 }
 // The witness is sitting on the bench. After the delivery he sits
 // upright and the scales swing back into balance.
 if(s.trial&&s.paired&&painter&&s.room===1&&X(94)>-4*size&&X(94)<W+size*3){
  const served=s.echoes.find(e=>e.room===1&&e.art==='hospital'&&e.action==='serve')
  const age=served?t-served.time:0,rise=1-(1-clamp(age/.72,0,1))**3
  c.save();c.translate(X(95),Y(4.32+.27*rise));c.rotate(-.87*(1-rise))
  painter.prop(c,'injured',size*1.95,size*2.35,t);c.restore()
  c.save();c.translate(X(96.3),Y(6.42));c.rotate(.34*(1-rise)+Math.sin(age*10)*Math.exp(-age*2)*.43)
  painter.prop(c,'art:w-balanza',size*1.85,size*1.85,t);c.restore()
  if(served&&age<1.4){
   c.save();c.translate(X(94+rise*.75),Y(4.6+1.57*rise))
   c.globalAlpha=clamp(2-1.5*age,0,1);c.rotate(.75*rise)
   painter.prop(c,'jug',size*1.22,size*1.22,t);c.restore()
  }
 }
 if(t<s.sampleUntil)at(clamp(X(s.x),size*1.4,W-size*1.4),Math.max(size*2.5,Y(s.y+2.6)),objectiveScale(s.sample,size*.018),()=>draw(s.sample,t))
 else if(!s.picking)for(const [x,y,k,m] of [...alternatives,goal()]){
  if(s.tombs&&m==='bird'&&s.paired&&painter){
   rim(x,y,.97)
   c.save();c.translate(X(x),Y(y+1.66+.2*Math.cos(6*t)))
   c.scale(Math.cos(2*t)<0?-1:1,1)
   painter.prop(c,'dove',size*1.53,size*1.34,t)
   c.restore()
   continue
  }
  if(s.trial&&s.paired&&k==='hospital'&&m==='serve'&&painter){
   rim(x,y,.81+.1*Math.sin(t*6))
   paint(x-.62,y+.24,'jug',1.12)
   continue
  }
  if(s.cavern&&s.paired&&k==='star'&&m==='bounce'&&painter){
   const spring=.5+.5*Math.cos(t*6)
   rim(x,y,.9+.14*spring)
   c.save();c.translate(X(x),Y(y))
   const shaft=c.createLinearGradient(0,0,0,-4*size)
   shaft.addColorStop(0,'#a1fbffb8');shaft.addColorStop(1,'#80dfff00')
   c.fillStyle=shaft;c.fillRect(-.62*size,-4*size,1.24*size,4*size)
   painter.prop(c,'star',size*(1.7+.35*spring),size*(1.91-.81*spring),t);c.restore()
   continue
  }
  if(m==='rescue'&&s.paired){
   if(!s.projectile)paint(x,y+.38,'star',1.33)
   continue
  }
  if(m==='spell'&&s.paired&&painter){
   const height=2.36+.09*Math.sin(5*t)
   c.save();c.translate(X(x),Y(y+height))
   painter.prop(c,'art:r-signboard',size*2.6,size*1.85,t)
   c.translate(0,-size*.54)
   c.scale(size*.017,size*.017);draw(k,t);c.restore()
   continue
  }
  if(m==='cage'&&s.paired&&painter){
   if(!s.paired&&!s.ladder)text('↑',X(x),seen(Y(y+2.2)),size*.76,cream)
   continue
  }
  if(s.roots&&s.paired&&painter&&m==='climb'&&k==='chain'){
   painter.ladder(c,X(x),Y(y),Y(y+(goal()[4]||4)),size*1.1)
   paint(x,y,'chain')
   continue
  }
  if(s.hill&&s.paired&&m==='release'&&painter)continue
  if(s.paired&&painter&&m==='echo'){
   if(!hop)for(let i=s.echo;i<2;i++)rim(x+(i-.5)*.92,y,.4+.06*Math.sin(t*6))
   const right=x<cx+v-3,sign=right?1:-1
   const leap=s.echo?clamp(s.y-y,0,2.6):Math.max(0,Math.sin(t*5))*1.17
   c.save();c.translate(X(x+sign*1.64),Y(y+leap))
   if(right)c.scale(-1,1)
   painter.prop(c,k,size*1.87,size*2.3,t)
   c.restore();continue
  }
  if(s.garden&&s.loop&&m==='loop'||riding&&m==='railRun')continue
  const u=['wrong','falseBlock','other'].includes(m)?x:gx;
  if(!s.paired)oval(X(u),Y(y),size*.86,size*.16,'#fff2aeac');if(m==='board'){
    if(s.bath&&s.paired&&painter){
     if(!s.boat){
      c.save();c.translate(X(u),Y(y-.79+.09*Math.sin(t*5)))
      painter.prop(c,'lily',size*2.25,size*1.42,t);c.restore()
     }
    }else if(!s.boat){paint(u+2.6*(1-g.tide()),y-.75,k,1.2);oval(X(u),Y(y+1.35),size*.2,size*.2,g.tide()>=.08?'#5bf482':clay)}
  }else {
   const lift=m==='bump'||m==='falseBlock'?1.71:0
   const floor=s.garden&&m==='loop'?y-.7:riding?s.y:m==='exit'?ty:y
   const scale=objectiveScale(k,size*(s.level===2?.017:.015))
   // Preserve a visible silhouette when standing on a small pickup.
   const offset=s.level===2&&Math.abs(u-s.x)<.73&&Math.abs(floor-s.y)<1&&['arrowKey','squareKey','milk','egg','salt','leaves','relic','bread','soup','orange','wheat'].includes(k)?1.69:!lift&&!riding&&Math.abs(u-s.x)<.63&&Math.abs(floor-s.y)<.9&&['leaves','bread','coin','chain','seed','dust','key','apple'].includes(k)?1.74:0
   at(X(treating&&m===op?patient:u),Y(floor+lift+offset),riding?size*.02:scale,()=>draw(k,t))
  }
  if(s.paired||hop||!s.trace&&alternatives.length)continue
  if(s.trace&&s.tombs&&['squareKey','arrowKey'].includes(k)&&caption('flecha')){if(caption(k==='arrowKey'?'flecha':'cuadrada')){box(X(u)-34,seen(Y(y+2.1))-14,68,21,shade,5);text(k==='arrowKey'?'flecha':'cuadrada',X(u),seen(Y(y+2.1)),13,cream)};continue}
  const symbol=s.maul&&['waveJump','bossLatch','bounce'].includes(m)?'↑':s.maul&&m==='retreat'?'←':s.maul&&m==='harvest'?'●':['wrong','falseBlock','other'].includes(m)?'×':m==='echo'?'↑↑':m==='dash'||m==='wait'?'●':m==='wrong'||!['land','jump','catch','bounce','walk','push','paint','smash','attract','bump','falseBlock'].includes(m)?'↓':m==='push'?(arg!<tx?'←':'→'):'↑';
  text(symbol,X(u),seen(Y(y+(m==='bump'||m==='falseBlock'?3.5:2.3)+.13*Math.sin(t*6))),size*.76,s.climb?cream:shade)
 }
 if(!s.paired&&s.race>0)text(s.race.toFixed(1),W/2,H*.36,28,cream);
 if(s.chaser>=0&&s.chaseDelay>0)text('¡Corre! → '+Math.ceil(s.chaseDelay),W/2,H*.29,20,cream)
 else if(s.chaser>=0)paint(s.chaser,s.paired?Math.max(0,g.floor(s.x,s.y)):s.hill||s.climb||s.dust?s.y:0,s.city?(s.n===19?'dragon':'lion'):s.tombs?'guard':s.abyss?(s.n===4?"dragon":"lion"):s.trial?(s.n===4?"wagon":"lion"):s.inn?s.n===6?"maul":s.n===1?"mouse":"cat":s.cavern?'dragon':s.arbor?'dragon':s.roots?'mouse':s.hill?'boulder':s.dust?'dragon':s.climb?'lion':'snake',1.7);
 if(art==='mirror')at(X(tx),Y(ty),size*.011,()=>{c.scale(-s.dir,1);draw('runner',t)});
 if(s.dust&&s.n===6&&!s.lit)at(X(52),Y(0),size*.049,()=>{c.globalAlpha=.5;draw('mouse')});
 if(s.projectile)paint(s.throwX,s.paired&&op==='rescue'?ty+(s.throwY-ty)*rescueHeight/3:s.throwY,s.projectile);
 if(s.fx)for(let j=0;j<9;j++)star(X(s.x+1.4*Math.cos(j*7)),Y(s.y+.7+Math.sin(j*7)),s.fx*size*.24,yellow);
 if(s.hill&&s.burden)paint(s.x-.4*s.dir,s.y+.5,'bag',.98); // the burden rides on his back, behind him: never over his body
 const doze=s.paired&&s.arbor&&s.room===4&&art==='chair'?Math.min(1,s.charge/1.36):0
 if(doze&&painter){
  const drop=Math.max(0,Math.min(1,(doze-.21)*1.65))
  c.save();c.translate(X(s.x-.74-drop*.88),Y(s.y+.98*(1-drop*drop)))
  c.rotate(-.31-.64*Math.sin(drop*Math.PI))
  painter.prop(c,'paper',size*1.48,size*1.24,t);c.restore()
 }
 if(s.level===2&&s.paired&&painter&&!s.room){
  const age=s.clock-s.rescueAt
  if(age<1){
   const u=1-Math.pow(1-Math.min(1,age/.35),3)
   const x=s.rescueX+(s.x-s.rescueX)*u-Math.max(0,age-.42)*10
   c.save();c.translate(X(x),Y(s.y-.7+.3*Math.sin(u*Math.PI)))
   c.rotate(.14*(1-u));painter.prop(c,'wagon',size*3.25,size*1.88,t);c.restore()
  }
 }
 if(s.roofs&&s.paired&&s.helmet&&art==='gust'&&painter){
  const open=!s.ground&&s.v<0
  c.save();c.translate(X(s.x-s.dir*.47),Y(s.y+.52));c.scale(s.dir,1)
  c.rotate(open?-1.08:.15*Math.sin(7*t))
  painter.prop(c,'coat',size*(open?2.24:1.09),size*1.71,t);c.restore()
 }
 if(s.dove&&painter){
  c.save();c.translate(X(s.x),Y(s.y+2.35+.12*Math.sin(t*9)));c.scale(s.dir<0?-1:1,1)
  painter.prop(c,'dove',size*2.5,size*2.1,t);c.restore()
 }
 const up=s.y+(s.cart?.36:0) // in a cart he stands a little higher, and what he carries goes up with him
 at(X(s.x),Y(up),size*.014*s.body,()=>{if(doze)c.rotate(.36*doze*s.dir);if(s.water&&s.y<2.8)c.rotate(s.dir*.98);if(s.travel&&s.vehicle==='slide')c.rotate(.53);if(s.bow&&!waving())c.rotate(s.dir*.49);c.scale(s.dir*(s.ground?1:1-.005*Math.abs(s.v)),1+.005*Math.abs(s.v));if(s.ghost)c.globalAlpha=.45;if(!robe(c,s))draw('runner',s.ground&&Math.abs(s.vx)>.1?t:0)});
 if(s.cart){world('flush',c,true);at(X(s.x),Y(s.y),size*.0165,()=>{c.scale(s.dir,1);draw('wagon',t)})} // he stands IN the cart: its side is in front of his legs, and it jumps with him
 if(s.helmet&&(s.twins||s.level>=13))oval(X(s.x),Y(up+.73),size,size,'#8bdcff80');
 if(s.helmet&&!s.twins&&s.level<13)paint(s.x,up+1.38,'helm',.93);
 if(s.promise)paint(s.x-.72,up+.5,"bigKey",.8);
 if(s.roots&&s.paired&&s.carry==='child'&&painter){
  c.save();c.translate(X(s.x-1.21*s.dir),Y(up+.08*Math.abs(Math.sin(t*11))))
  c.scale(s.dir,1);painter.prop(c,'cast:chico',size*1.2,size*1.58,t);c.restore()
 }else if(s.carry&&!(treating&&s.charge))paint(s.x,up+1.92,s.carry,.86);
 if(s.charge)box(X(s.x-1),Y(up+2.35),size*2*Math.min(1,s.charge/(arg??.38)),6,yellow);
 world('flush',c,true)
 if(treating&&s.charge&&painter){
  const wind=s.charge/arg!*Math.PI*4
  c.save();c.translate(X(patient+.32*Math.cos(wind)),Y(ty+(art==='rabbit'?.39:.81)+.2*Math.sin(wind)))
  c.rotate(.22*Math.sin(wind))
  painter.prop(c,'bandage',size*.87,size*.87,t);c.restore()
 }
 const dx=op==='toss'?arg!:gx;
 if(!s.paired&&!s.picking&&(s.trace||!alternatives.length)&&Math.abs(dx-s.x)<2&&Math.abs(ty-s.y)>1.2)text(ty>s.y?'↑':'↓',X(s.x),seen(Y(up+(s.carry?3:2.45))),27,cream);
 const px=hop?X(hop.from):X(gx),py=hop?Y(hop.base+.4):Y(aim)
 const underPad=hop&&W>H&&py>H*.63&&(px<W*.3||px>W*.7)
 if(!s.paired&&!s.picking&&(s.trace||!alternatives.length)&&!s.belt&&(underPad||px<8||px>W-8||py<size||py>H-5)){
  const dir=hop?Math.atan2(py-Y(s.y+.4),px-X(s.x)):Math.atan2(py-H*.5,px-W*.5)
  const edgeX=clamp(px,30,W-30),edgeY=clamp(py,Math.max(top+22,H*.18),H*(hop?.56:.82))
  oval(edgeX,edgeY,20,20,'#102636ed')
  c.save();c.translate(edgeX,edgeY);c.rotate(dir)
  poly('#ffe199',12,0,-7,-9,-3,0,-7,9);c.restore()
 }
 if(!s.paired&&!s.picking&&!hop&&s.trace){
  c.save();c.setLineDash([8,7]);line('#ffe35d',4,X(s.x),Y(s.y+.6),clamp(X(dx),19,W-19),clamp(Y(ty+.5),H*.22,H*.78));c.restore();
  star(clamp(X(dx),19,W-19),clamp(Y(ty+.5),H*.22,H*.78),12,yellow)
 }
 // One quiet directional hint after a stall. Walk to the takeoff first,
 // then show the jump. Never draw a coin or point through a word choice.
 const timed=s.race>0||g.raceStart()||s.wallTime>0&&op==='rush'
 if(s.paired&&(timed||s.stuck)&&!s.picking&&s.ground){
  if(!hop&&Math.abs(gx-s.x)<v)rim(gx,ty,.94+.10*Math.sin(t*6))
  const step=g.footing(),walk=hop&&Math.abs(s.x-hop.from)>.72
  const x=hop?(walk?hop.from:hop.x):step.x,y=hop?(walk?hop.base:hop.y):step.y
  const jump=!walk&&(hop||step.up),near=Math.abs(x-s.x)<.72&&!jump
  const sx=X(s.x),sy=Y(s.y+1.1)
  const d=Math.sign(x-s.x)
  const ax=clamp(near?sx:sx+d*Math.min(size*3.15,Math.abs(X(x)-sx)),17,W-17)
  const ay=clamp(near?sy-size*1.25:jump?sy-size*1.7:sy,top+22,H*.7)
  const bx=near?ax:sx,by=near?ay-size*1.35:sy
  const angle=near?Math.PI/2:Math.atan2(ay-by,ax-bx)
  c.save();c.translate(ax,ay);c.rotate(angle);c.lineCap=c.lineJoin='round'
  c.globalAlpha=.79+.21*Math.sin(t*5)
  const len=clamp(Math.hypot(ax-bx,ay-by)-size*.68,32,86)
  for(const [color,width] of [['#103748',7],[timed?'#ffe78c':'#a8ffff',3.6]] as const){
   c.lineWidth=width;c.strokeStyle=color
   c.setLineDash([.5,11]);c.beginPath();c.moveTo(-13,0);c.lineTo(-len,0);c.stroke()
   c.setLineDash([]);c.beginPath();c.moveTo(-9,-8);c.lineTo(0,0);c.lineTo(-9,8);c.stroke()
  }
  c.restore()
 }
 if(s.saveFx)oval(X(s.x),Y(s.y+.8),size,size*1.1,'#82eaff7f');
 const note=s.saveFx?(s.saveType==='shield'?'Escudo · Corazón protegido':'Casco · Rescate'):s.delay?task()[2]:s.note?s.notice:'';
 if(signFilter){if(note&&note!==a.name)status(c,W,H,note)}
 else if(note&&caption(note)!==note)text(note,W/2,H*.32+24,20,cream)
 else if(note&&!(signFilter&&note===a.name)){if(caption(note)){box(0,H*.32,W,38,'#242135db');text(note,W/2,H*.32+24,Math.min(17,W*1.55/note.length),cream)}}
}
