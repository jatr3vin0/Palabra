import {dawn,lightRoad} from './horizon.ts'
import {response} from './effects.ts'
import {robe,rearHero,dress} from './costume.ts';
import {caption,status,veil,signFilter,safeTop,headroom,TALL,ink,world,objectiveScale,painter} from './art.ts';
import {length,run,clamp,boatAt,logSink,afloat,ferry} from './route.ts';
export function vista(c:CanvasRenderingContext2D,g:ReturnType<typeof run>,W:number,H:number){
 const {s,task,goal,pickups}=g;
 const {box,oval,poly,line,text,at,star,draw}=ink(c);
 const t=s.clock,z=s.z,u=Math.min(H/630,W/440);
 const sand='#ffe3a1',shade='#44283d',water='#4daab3',green='#6a9c53',red='#c95837',cream='#fff2ce',timber='#864633';
 const gradient=c.createLinearGradient(0,0,0,H*.6);gradient.addColorStop(0,'#279aaf');gradient.addColorStop(.77,'#f9dfab');gradient.addColorStop(1,'#ffbf6d');
 c.fillStyle=gradient;c.fillRect(0,0,W,H);
 const land=!!painter
 // Painted, the land needs room under the hearts and the words: upright its horizon lies lower.
 const maze=s.maze,wet=s.wet,sky=H*(land&&H>W?.255:.173);
 if(maze){const dawn=c.createLinearGradient(0,0,0,H*.4);dawn.addColorStop(0,'#9b5371');dawn.addColorStop(.8,'#ffc37c');c.fillStyle=dawn;c.fillRect(0,0,W,H*.45)}
 if(wet){const mist=c.createLinearGradient(0,0,0,sky*2);mist.addColorStop(0,'#406885');mist.addColorStop(1,'#c9e9dd');c.fillStyle=mist;c.fillRect(0,0,W,sky*2)}
 const bend=(d:number)=>Math.sin(d*.063)*1.2+Math.sin(d*.13)*.52;
 const painted=land&&!s.well&&painter!.far(c,W,s.front?H*.47:sky+H*.075,s.level,0,(bend(z+30)-bend(z))*W*.05+s.x*W*.012)
 // out of the mine: the green land grows out of the dark, no cut
 if(painted&&s.mine&&z>560){c.save();c.globalAlpha=clamp((z-560)/24,0,1);painter!.far(c,W,sky+H*.075,s.level,98,0);c.restore()}
 if(!painted){
 oval(W*.73,H*.205,43*u,43*u,'#fff7c5');
 for(let i=0;i<8;i++){const x=(i*243+t*4)%(W+300)-150,y=sky-37*u*(i%4);for(let j=-2;j<=2;j++)oval(x+j*30*u,y,(42-Math.abs(j)*6)*u,(28-Math.abs(j)*8)*u,'#fff7dd')}
 for(let k=0;k<3;k++)for(let i=-1;i<W/(132*u)+2;i++){
 const x=(i*132+61*k-z*(k+1)*.36%132)*u,y=sky+(k*43-25+25*Math.sin(i*7+k))*u;
 oval(x,y+115*u,120*u,115*u,['#88a8a1','#5d9485','#357c68'][k])}
 if(s.level<2)dawn(c,W,H,sky,z,wet)
 }
 if(s.well){
 box(0,0,W,H,'#342735');for(let j=0;j<11;j++)for(let i=-1;i<W/96;i++)box(i*96+(j%2)*48,64*j,93,61,'#504056',6);
 const base=H*.75;box(0,base,W,H-base,timber);
 for(let i=0;i<3;i++)if(!(s.planks&(1<<i)))at(W*.33+(4+4*i-z)*95*u,base,u,()=>draw('boards'));
 at(W*.33,base-s.y*82*u,u,()=>draw('boy',t));text('Rompe las tres tablas con ↓',W/2,H*.3,22*u);return
 }
 if(s.mine&&!painted){c.save();c.globalAlpha=clamp((595-z)/20,0,1);box(0,0,W,H*.41,'#191528');c.restore()}
 if(s.level<2&&world('road',c,W,H,g,false,{...ink(c),ferry,sign:caption,top:safeTop(W,H),veil:(color:string,on:boolean,much:number)=>veil(c,W,H,color,on,much),hero:dress.paint?(x:number,y:number,k:number,t:number,wet:boolean)=>rearHero(c,s,x,y,k,t,wet):null}))return
 if(s.level>=2){
  c.save();c.beginPath();c.rect(0,0,W,H*.26);c.clip()
  world('backdrop',c,W,H*.34,s.level,z*.2,s.mine||s.maze,false)
  c.restore()
 }
 const deep=H*(.807)-sky // from the horizon to his feet
 const scale=Math.max(Math.min(H*.14,W*(land&&H>W?.168:.131)),W>H?H*.155:0);
 // A high jump sideways: the eye rises with him, near ground sinks more than far ground, and his head stays below the hearts and the words.
 const feet=sky+deep-s.y*scale,lift=Math.max(0,headroom(W,H,scale,.01)-(s.front?H*.586-s.y*scale:feet));
 const project=(x:number,y:number,d:number)=>{
  const q=6/(6+d),l=scale*q;
  const a=z+d;
  const crest=clamp((a-129)/9,0,1)*clamp((243-a)/11,0,1)*1.45;
  if(s.front)return {x:W/2+(x-s.x*.45)*scale*clamp(.97+d*.01,.9,1.25),y:H*(.586+d*.033)+lift-y*scale,l:scale*clamp(.97+d*.01,.9,1.25)};
  const height=s.crossing||s.flowers||s.woods?0:s.ravine?(Math.max(0,(painted?Math.min(x,3.6):x)-.52)-Math.max(0,s.x-.52))*.48:s.meadow||s.saltRoad||s.mine?0:s.fair||s.fog||s.valley?0:s.lions?0:s.wall?((a>=140&&a<280&&x<-.85?1.1:0)-s.loft)*.65:maze?0:wet?(clamp((a-680)/20,0,1)-clamp((z-680)/20,0,1))*1.4:crest-s.loft;
  y+=height;
  return {x:W/2+(x+bend(z+d)-bend(z)-s.x*.45)*l,y:sky+(deep+lift)*q-y*l,l}
 };

 function band(a:number,b:number,d:number,h:number,col:string){
  const j=project(a,0,d),k=project(b,0,d),p=project(a,0,d+h),q=project(b,0,d+h);
  // On the hill the ground bends at -1 and 0: one straight piece from edge to edge would cut through the road.
  const own=(l:number,r:number)=>painter!.band(c,s.level,col,l,r,d,h,z,(x,e)=>project(x,0,e),H,b-a)
  if(painted&&(a<-1&&b>0&&Math.abs(project(-1,0,d+h).y-project(0,0,d+h).y)>.3?[[a,-1],[-1,0],[0,b]].map(([l,r])=>own(l,r)).every(Boolean):own(a,b)))return
  if(!world("tile",c,j,k,p,q,col))poly(col,j.x,j.y+1,k.x,k.y+1,q.x,q.y,p.x,p.y)
 }
 for(let i=Math.ceil(z+52);i>z-4;i--){
  const d=i-z;
  const roof=s.level===0&&i>=31&&i<49||i>=131&&i<241,orch=i>267&&i<432,well=i>433&&i<527;
  const sec=Math.floor(i/(5*length));
  if(s.crossing){
   const bank=i<140||i>=560;
   band(-60,60,d,1,i%4?'#458ba4':'#579eb5');
   if(bank||i%28>23&&!painted)band(-3.25,3.25,d,1,bank?'#d6c8a5':'#77a861');
   // A lawn on the water is an island: sand all around, round corners. (It lay there like a green carpet.)
   if(!bank&&painted&&(i%28===24||i%28>24&&i===Math.ceil(z-4))){
    const first=i-i%28+24-z,shore=(k:number,low:number)=>{c.beginPath();for(let n=0;n<48;n++){const v=n*Math.PI/24,e=(q:number)=>Math.sign(q)*Math.abs(q)**.45,p=project(e(Math.cos(v))*(3.25+k),0,Math.max(-5,first+2+e(Math.sin(v))*(2+k)));n?c.lineTo(p.x,p.y+low*p.l):c.moveTo(p.x,p.y+low*p.l)}c.closePath()}
    c.save();shore(.34,.2);c.fillStyle='#6d4a2c';c.fill();shore(.34,0);c.fillStyle='#d9b878';c.fill();shore(.06,0);c.clip()
    for(let q=3;q>=0;q--)if(first+q>-6)band(-3.4,3.4,first+q,1,'#77a861')
    c.restore()
   }
   if(!bank){for(let j=-3;j<4;j++){const a=j*1.7+.45*Math.cos(i+j+t*2);band(a,a+.76,d,.05,'#b1e5eb')}}
   continue
  }
  if(s.flowers){
   band(-50,50,d,1,'#3a9292');band(1.18,3.34,d,1,i%2?'#d99167':'#e6ad75');if(i%28<2||i%28>=6)band(-3.4,1.18,d,1,i%2?'#ffebbc':'#eed1ac');continue
  }
  if(s.woods){
   band(-55,55,d,1,'#273c36');band(-3.2,3.2,d,1,i%2?'#5b8042':'#59733e');band(-1.1,1.1,d,1,'#8e5c4c');continue
  }
  if(s.ravine){
   if(painted){band(-60,.2,d,1,'#301f3c');band(3.3,60,d,1,'#301f3c')}else band(-60,60,d,1,'#301f3c');band(-3.3,.2,d,1,'#e8bb74');band(.5,3.3,d,1,i%2?'#a0705c':'#8c5b49');
   if(i%3===0||i%28<10)band(.2,.5,d,1,timber);
   continue
  }
  if(s.meadow){
   band(-55,55,d,1,'#729248');band(-3,3,d,1,i%3?'#968767':'#b6a780');
   if(i>=140&&i<560)band(-.6-g.rain(),.6+g.rain(),d,1,i%3?'#529ba3':'#83b2c3');
   for(let x of [-2.9,2.65])band(x,x+.26,d,1,'#efe3bc');continue
  }
  if(s.saltRoad){
   band(-55,55,d,1,'#b2c2ca');band(-3.4,3.4,d,1,i%2?'#796b7e':'#7b7284');
   band(-1.35,1.35,d,1,i%4?'#e8f6fa':'#d7edf8');
   if(i%4===0&&!painted)band(-.12,.12,d,.4,timber);continue
  }
  if(s.mine){
   const walk=i>=280&&i<364||i>=560;
   const sun=clamp((i-575)/20,0,1);band(-55,55,d,1,painted&&i>585?'#809444':`rgb(${25+178*sun},${26+154*sun},${41+72*sun})`);
   band(-3.2,3.2,d,1,walk?'#73493c':'#4a4150');
   if(walk)band(-3.2,3.2,d,.14,'#b58551');
   else for(const x of [-1.6,0,1.6]){
    band(x-.68,x+.68,d,.22,timber);
    for(let a of [x-.52,x+.43])band(a,a+.09,d,1,i>=420&&i<532?'#ffcc60':'#c0c8d4')
   }
   continue
  }
  if(s.fair){
   band(-50,50,d,1,'#cd684b');band(-3.25,3.25,d,1,i%2?'#e9b472':'#edbb79');
   for(const x of [-2,1.8])band(x,x+.2,d,1,i%3?'#fff1bf':'#b95649');
   if(i>=140&&i<280)band(1,3.26,d,1,i%2?'#f2cd93':'#cd4841');continue
  }
  if(s.fog){
   band(-50,50,d,1,s.front?'#287689':'#303443');band(-3,3,d,1,s.front?'#608e92':i%2?'#695669':'#74626e');
   if(i%28===4&&i>420&&i<560)band(-3,3,d,1,t%4>2.45?'#f17154':'#68dcba');
   if(i%2===0)for(let a of [-2.5,2.5])band(a,a+.15,d,1,'#ffde88');
   continue
  }
  if(s.valley){
   const calm=s.counters===3;
   band(-50,50,d,1,calm?'#47685a':'#231830');band(-3.3,3.3,d,1,i%2?'#6b5060':'#614553');
   if(i>140&&i<280){band(-3.3,-1,d,1,'#547076');const f=.65*Math.sin(i*.31);if(i%3===0)band(f-.12,f+.12,d,.58,'#e2b884')}
   if(i<420)for(const x of [-3.1,2.9])band(x,x+.22,d,1,'#ff9d4d');
   continue
  }
  if(s.lions){
   band(-60,60,d,1,'#2c3346');band(-3,3,d,1,i%3?'#aa967c':'#c0a888');
   if(i>=280&&i<420)band(-.65,.65,d,1,'#efd684');
   if(i%28<6)for(const k of [-2.5,2.5])band(k-.51,k+.51,d,1,'#72aaa4');
   if(i>=420&&i%28>12&&i%28<19)band(-2.4,-1,d,1,'#d59b60');
   continue
  }
  if(s.wall){
   const stone=s.ice?'#a6d5e9':i%2?'#baa18d':'#b99d86'
   // the high ledge has an edge of its own: no tile may hang between the ledge and the path (it tore the ground into wedges)
   if(i>=139&&i<280){band(-60,-.86,d,1,'#44404b');band(-.84,60,d,1,'#44404b');band(-.84,3.3,d,1,stone);band(-3.3,-.86,d,1,'#e1b06b');band(-.86,-.84,d,1,'#9a7142')}
   else{band(-60,60,d,1,'#44404b');band(-3.3,3.3,d,1,stone)}
   for(let x=-3+(i%2)*.6;x<3;x+=1.2)band(x,x+.03,d,1,'#75545150');
   for(let x of [-2.32,2.2])band(x,x+.13,d,1,i%3?'#f8c373':'#948471')
   continue
  }
  if(maze){
   band(-60,60,d,1,'#315638');band(-3.3,3.3,d,1,i%2?'#c58c52':'#d29b5c');
   const split=i%28<16&&i%28>6;
   if(split&&!painted)for(let j of [0,1]){const v=(s.n===6?j*2-1:0);band(v-.16,v+.16,d,1,'#456639')}
   if(!painted)for(let n=0;n<4;n++){const l=2.9*Math.cos(n*6.9+i);band(l,l+.18,d+.1*n,.07,'#ffe4ae')} // on the painted earth they looked like bits of paper
   continue
  }
  if(wet){
   const bank=i>=420&&i<560,raft=i>=140&&i<420;
   band(-60,60,d,1,i%2?'#368795':'#368490');
   for(let j=0;j<10;j++){
    const x=10*Math.sin(i*753+j*33)+.39*Math.sin(t*1.4+i+j);
    band(x,x+.42,d+j*.077,.035,'#aee3d980')
   }
   for(let side of [-1,1]){
    const edge=side*(raft?2.48:2.82)+.18*Math.sin(i*.7);
    band(edge,edge+side*2,d,1,bank?'#74624d':'#809444');band(edge,edge+side*.21,d,1,'#bdc364')
   }
   if(bank)band(-.76,.76,d,1,'#76553b');
   if(s.drained)band(-2,2,d,1,'#b2a181');
   if(s.ice)band(-2.7,2.7,d,1,'#a5e3ec');
   if(!raft&&i%7<5)band(-2.4,2.4,d,1,bank?'#918053':i%3===0?'#949e77':'#a7a671');
   if(i>680)band(-3,3,d,1,'#dec581');
   if(raft&&i%3!==0)band(-2.3,-1.3,d,1,'#9ca985');
   continue
  }
  band(-60,60,d,1,well?water:orch?'#93ad49':sec===4?'#dea545':'#cb9452');
  if(!painted)band(-3.62,3.62,d,1,roof?'#933e32':well?'#93847d':'#d8944b');
  band(-3.4,3.4,d,1,roof?(i%2?'#ca5431':'#da6336'):well?(i%2?'#d9b58d':'#e6bd99'):orch?'#e2b256':i%2?'#edbe78':'#edbd72');
  if(!painted&&!roof&&!orch&&!well&&s.level===0){
   for(let l=-4;l<4;l++){
    const a=(l+(i%2?.5:0))*.85
    band(a,a+.84,d,.96,['#b67753','#c4875c','#dba16c','#d19562'][Math.abs((i*13+l*l+7*l)%4)])
    band(a,a+.84,d,.05,'#71402c88')
    band(a,a+.78,d+.87,.07,'#ffdb9377')
    band(a,a+.035,d,.93,'#62394b63')
   }
  }
  if(i>132&&i<239){if(!painted)band(-.55,.55,d,1,shade);for(let edge of [-.76,.55])band(edge,edge+.21,d,1,sand)}
  if(!painted||roof)for(let x of [-3.4,3.24])band(x,x+.16,d,1,roof?sand:green);
  if(!painted)for(let j=0;j<4;j++){
   const x=3.06*Math.sin(i*715+j*49);
   if(!roof||Math.abs(x)>.7)band(x,x+.27,d+.12*j,.12,'#74393e25')
  }
  if(i>=606&&i<611){band(-3.5,3.5,d,1,water);if(s.effect==='bridge'||s.effect==='cross')band(-2.8,-.12,d,.9,timber)}
 }
 if(painted&&s.level===0&&z>86&&z<243)painter!.pit(c,'roof',-.55,.55,132-z,Math.min(239-z,46),z,project,H)
 if(painted)painter!.mist(c,s.level,W,H,s.front?H*.46:sky+H*.06)
 // The great wave behind him, when he runs towards us: painted, and it grows the nearer it comes (it was a rope of ovals under a flat blue box).
 const flood=!!painted&&!!s.front&&(s.fog||s.meadow)&&painter!.wave(c,W,H*.5,H*clamp(.2+.03*(s.wave-z%28),.16,.46),t)
 world("flush",c,true)
 if(s.level<2&&!painted)lightRoad(c,W,H,sky+H*.053,wet)
 const list:{d:number,paint:()=>void}[]=[];
 function place(x:number,y:number,d:number,k:number,fn:()=>void){
  if(d< -2.1||d>48)return;
  if(Math.abs(x)>3.16&&d<.85)return;
  const p=project(x,y,d);
  if(p.x< -2*p.l*k||p.x>W+2*p.l*k)return;
  list.push({d,paint:()=>at(p.x,p.y,p.l*k/100,fn)})
 }
 function tree(i:number){
  if(painted){draw(s.level===1||s.level===20||s.level===29?'pine':'tree');return}
  box(-14,-186,28,187,timber,10);line(timber,14,0,-61,-58,-139);
  for(let j=-1;j<=1;j++){
   const x=j*56,y=-204+Math.abs(j)*40;
   oval(x,y,72,78,'#33694e');oval(x,y-13,69,66,i%2?green:'#d4862e');oval(x-13,y-39,47,34,i%2?'#b1bf46':'#efb841');
   for(let m=0;m<6;m++)oval(x+49*Math.sin(i+6.8*m),y+36*Math.cos(m*7.1),7,9,m%2?red:sand)
  }
 }
 // The two paths of the garden are parted by low painted bushes (it was a flat green stripe).
 if(maze&&painted)for(let i=Math.ceil(z+1);i<z+34;i++)if(i%28<16&&i%28>6)for(const v of s.n===6?[-1,1]:[0])place(v+.05*Math.sin(i*2.3),0,i-z,.3+.05*Math.cos(i*1.7),()=>draw('art:bush:150'))
 for(let i=Math.floor(z/3)*3;i<z+43;i+=3)for(let side of [-1,1]){
  const v=s.mine?i:i+(side+1)*.8;
  if(painted&&painter!.walled(s.level)&&i-z>-6)list.push({d:Math.max(0,i-z+1.5),paint:()=>painter!.wall(c,s.level,side,i,z,project)})
  if(painted){const own=painter!.edge(s.level,i,side);if(own!==false){if(own)place(side*own[1],0,v-z,own[2],()=>{if(side<0)c.scale(-1,1);draw(own[0],t)});continue}}
  if(s.crossing){if(i<140||i>=560||i%28>23)place(side*3.65,0,v-z,1.57,()=>draw(i%3===0&&i%2?'palm':'lamp'));continue}

  if(s.flowers){place(side*3.72,0,v-z,1.42,()=>{box(-54,-144,108,171,'#f5dfbd',5);oval(0,-153,68,59,green);for(let j=0;j<11;j++)oval(53*Math.sin(i+2*j),-150+44*Math.cos(j*7),12,11,j%2?'#fbc5d1':sand)});continue}

  if(s.woods){place(side*4.05,0,v-z,1.51,()=>{tree(i);if(side<0)line(timber,23,0,-109,111,-183,188,-173)});continue}

  if(s.ravine){place(side*3.23,0,v-z,1,()=>{box(-10,-101,21,114,timber);line(sand,7,-82,-71,0,-66,92,-102);if(i%12===0)draw('flag')});continue}

  if(s.meadow){
   place(side*3.28,0,v-z,1,()=>{box(-12,-89,24,100,timber);box(-114,-68,228,14,timber);at(0,-2,.58,()=>draw(i%6?'flower':'wheat'))});continue
  }
  if(s.saltRoad){
   place(4*side,0,v-z,1,()=>{
    if(i%9===0){line(shade,6,0,0,0,-180);const d=g.wind()*88;poly(red,0,-173,d,-188+8*Math.sin(t*7),d*.7,-153,0,-141)}
    else{const h=i>=420?295:60+49*Math.cos(i);poly('#c2dbec',-93,0,-50,-h,24,-h-36,86,0);poly('#efffff',-50,-h,24,-h-36,86,0,27,-28)}
   });continue
  }
  if(s.mine){
   place(side*3.66,0,v-z,1,()=>{
    if(i>585){draw('pine');return}
    c.save();c.scale(-side,1);const support=world('model',c,'support',t);c.restore()
    if(!support){box(-44,-415,88,450,'#51353b');box(-36,-410,47,411,timber);
    box(-402,-390,804,46,timber);line('#ce9260',14,0,-219,-side*130,-356);}
    if(i%9===0)at(-side*47,-170,.8,()=>draw('lamp'));
    else at(-side*25,-3,1.1,()=>draw('crystal'))
   });continue
  }
  if(s.fair){
   place(side*4.33,0,v-z,1.36,()=>{
    if(i%6===0){draw('shop');line(timber,7,-side*53,-53,-side*53,-190);poly(i%12?red:sand,-side*53,-190,-side*115,-161,-side*53,-136)}
    else{const up=-88+7*Math.sin(t*1.4+i);oval(0,-3,38,8,'#5a2a2040');line(sand,3,0,up,0,-4);box(-9,-12,18,12,timber,3);at(0,up,.84,()=>draw('balloon'))}
   });continue
  }

  if(s.fog){
   place(side*4,0,v-z,1,()=>{
    const h=140+85*Math.cos(i);
    poly('#302d46',-105,5,-85,-h,30,-h-51,135,25);
    if(i%9===0||s.n>19){
     const px=-side*163;for(let j=4;j>0;j--)oval(px,-74,j*49,j*54,'#ffde7f17');
     at(px,0,1.45,()=>draw('lamp'))
    }
   });
   continue
  }

  if(s.valley){place(4.45*side,0,v-z,1,()=>{
   const roof=i>140&&i<280&&side<0,h=s.counters===3?79:roof?330+50*Math.sin(i):270+120*Math.sin(i);
   poly('#30223b',-120,40,-84,-h,48,-h-61,123,40);poly('#502e48',-84,-h,48,-h-61,66,-15);
   if(i%9===0)at(-side*114,-8,1.33,()=>draw(s.counters===3||i>395?'lamp':'fire',t));
   if(roof){poly('#3b2a42',-20,-h-20,120,-352,344,-338,352,-312,250,-290,96,-262,30,-190);poly('#6b4a60',-20,-h-20,120,-352,344,-338,340,-328,120,-338,0,-h-6);for(const [x,l] of [[130,58],[205,40],[286,50]])poly('#2c1d36',x-15,-290,x+17,-292,x+2,-290+l)} // the rock leans over the low lane: before, a bare bar floated there
  });continue}

  if(s.lions){
   if(i%6===0)place(side*3.86,0,v-z,1,()=>{
    box(-59,-330,118,360,'#524155');for(let j=1;j<=5;j++)box(-55,-61*j,92,58,'#996b58',6);
    box(-78,-338,155,32,'#ce9b6c',5);at(-side*47,-170,.84,()=>draw('lamp'))
   });continue
  }
  if(s.wall){
   place(side*(i%18===0?5:4.25),0,v-z,1,()=>{
    const h=i>563?94:i%18===0?205:342;
    box(-114,-h,228,h+35,'#484050');
    for(let j=0;j<h/45;j++)for(let n=0;n<2;n++)box(-113+n*112,-h+j*45,109,42,(i+j+n)%3?'#74616a':'#8c7777',5);
    for(let j=0;j<3;j++)box(-115+j*83,-h-38,57,44,'#79656c',5);
    if(i%12===0){poly(red,-49,-h,49,-h,49,35-h,0,90-h,-49,35-h);star(0,39-h,21,sand)}
    if(i%18===0)at(-side*97,-75,1,()=>draw('lamp'))
   });
   continue
  }
  if(maze){
   place(side*(3.9+.21*Math.sin(i)),0,v-z,1,()=>{
    if(i%12===0)at(25*side,-121,1.4,()=>draw('pine'));
    box(-106,-177,212,196,'#234c37',19);box(-106,-177,212,146,'#407240',18);box(-106,-177,212,29,'#92a947',13);
    for(let j=0;j<23;j++){const x=94*Math.sin(j*9+i),y=-80+65*Math.cos(j*5);oval(x,y,14,8,j%3?'#5a873e':'#2d5b41');if(j%7===0)oval(x,y-6,5,6,'#ef7d4e')}
    if(i%15===0)at(-74*side,-55,1,()=>draw('lamp'))
   });
   continue
  }
  if(wet){
   place(side*(3.8+Math.cos(i)*.25),0,v-z,1,()=>{
    if(i%12===0)at(50*side,3,1.6,()=>draw('pine'));
    for(let n=0;n<7;n++){
     const x=n*14-40,y=-54-32*Math.sin(n*6.92+i*.6);
     line(n%2?'#a9b950':'#456443',5,x,0,x+7*Math.cos(n+t),y);
     if(n%3===0)oval(x+7*Math.cos(n+t),y,5,17,'#773628');
     line('#d2ebcd55',3,x,4,x+5,-y*.32)
    }
   });
   if(i%9===0)place(side*2.34,0,v-z,.65,()=>{oval(0,-2,35,11,green);oval(3,-3,19,6,'#acc761');if(i%18===0)at(0,-8,.34,()=>draw('flower'))});
   continue
  }
  if(i<124||i>421&&i<467){
   if(i%15===0){place(side*4.6,0,v-z,1,()=>tree(i));continue}
   place(side*5.2,0,v-z,1.5+(i%5)*.13,()=>{
    const hue=['#cb5741','#32655e','#a84931','#517c81','#aa5342'][i%5];
    oval(0,4,142,23,'#31112565')
    poly('#694335',-83,0,-131,-15,-131,-116,-82,-130)
    draw('house');poly(hue,-98,-118,0,-204,98,-118);
    for(let n=1;n<=4;n++)line('#5929443a',3,-96+18*n,-119-15*n,96-18*n,-119-15*n);
    poly('#261e36a3',-98,-118,0,-204,18,-118)
    poly('#50222e66',-81,-118,82,-118,77,-98,-77,-88)
    for(let a=-1;a<=1;a+=2){box(a*72-4,-113,8,113,'#72412f');line('#ffe5a881',2,a*72+4,-112,a*72+4,-8)}
    oval(0,-148,14,14,shade);oval(0,-148,11,11,sand);line(timber,3,0,-161,0,-135);
    box(-84,-89,168,13,i%2?green:red);for(let x=-80;x<80;x+=30)box(x,-88,14,13,cream);
    if(i%4===0){box(-69,-69,138,68,'#985536');for(let m=-2;m<=2;m++)oval(22*m,-65,12,11,m%2?red:green)}
   });
   if(i%9===0)place(side*3.7,0,v-z,1,()=>{line(timber,3,-95,-166,110,-175);for(let n=-1;n<=1;n++){box(n*62-26,-170,52,63,[cream,'#327971',red][n+1],4);box(n*62,-176,6,13,timber)}})
  }else if(i<248){
   place(side*5.2,-.25,v-z,1.6,()=>draw('house'));if(i%12===0)place(0,0,v-z,.94,()=>draw('chimney'))
  }else if(i<430||i%12===0)place(side*5,0,v-z,1.25,()=>tree(i+side));
  else place(side*4.1,0,v-z,1.25,()=>draw('wheat'))
 }
 for(const p of pickups)if(!p.taken&&p.art!=='ramp'){
  if(p.art==='feather'||p.art==='duckling'){
   if(!painter||!s.paired||s.picking||p.z-z<.12)continue
   const duck=p.art==='duckling'
   place(g.flockX(p),p.h+.095*Math.sin(5*t+p.z),p.z-z,1,()=>{
    c.save()
    if(duck){
     for(let j=1;j<=3;j++)oval(-j*18,-2+j*2,14,4,'#a8f8ffff')
     if(Math.cos(t*1.9+p.z)<0)c.scale(-1,1)
    }else{
     c.rotate(.43*Math.sin(t*3+p.z))
     c.shadowColor='#fff388';c.shadowBlur=9
    }
    painter!.prop(c,duck?'duck':'feather',duck?85:48,duck?71:55,t)
    c.restore()
   })
   continue
  }
  if(p.art==='roller'){
   if(s.paired&&painter){
    if(!s.quiet)place(2.5*Math.sin(s.enemyTime*2.8+p.z+s.seed*.3),.05,p.z-z,1,()=>{
     c.save();c.translate(0,-32);c.rotate(s.enemyTime*5);c.translate(0,32)
     painter!.prop(c,'boulder',81,66,t);c.restore()
    })
    continue
   }
   place(0,0,p.z-z,1,()=>{box(-205,-3,410,8,s.quiet?'#7ce4b7':'#e8553b')});
   if(!s.quiet)place(2.5*Math.sin(t*2.8+p.z+s.seed*.3),.05,p.z-z,1.3,()=>{oval(0,-32,44,35,shade);at(0,-32,1,()=>{c.rotate(t*5);line('#ac8e89',9,-30,0,30,0);line('#ac8e89',9,0,-30,0,30)})});continue
  }
  if(p.art==='pulse'){
   const d=p.z-z;
   place(0,0,d,1,()=>{box(-330,-5,660,10,'#c25239');for(let j=-3;j<=3;j++)poly(cream,100*j,-12,100*j+16,0,100*j,12)});
   const phase=s.enemyTime*2.2+p.z
   place(3.4*Math.sin(phase),.34,d,1,()=>{
    if(Math.cos(phase)<0)c.scale(-1,1)
    poly(red,-30,-16,34,0,-30,16);line(cream,5,-34,0,8,0)
   });continue
  }
  const raft=p.art==='raft'||p.art==='buoyShard',log=p.art==='log';
  const pos=raft?ferry(Math.floor(p.z/28),p.z%28,t):p.x;
  place(pos,p.h-(log?logSink(p.z,t)*.3:0),p.z-z,1,()=>draw(p.art.endsWith('Gem')?'shard':p.art,t));
  if(p.art==='raft'&&p.z>=280)place(-pos,0,p.z+3-z,1,()=>draw('raft',t));
  if(log&&logSink(p.z,t)>.38)place(pos,0,p.z-z,1,()=>{for(let j=-2;j<=2;j++)oval(31*j,-12-9*Math.sin(t*9+j),8,4,'#c3f4ee')})
 }
 if(s.paired&&painter&&s.level<2&&s.flock&&!s.picking){
  const age=t-s.catchAt
  if(wet){
   for(let j=0;j<Math.min(4,s.flock);j++){
    const side=j%2?-1:1
    place(s.x+side*(.81+j*.19),.09+.06*Math.sin(6*t+j),.74+(j>>1)*1.22,.57,()=>{
     c.scale(side,1);painter!.prop(c,'duck',88,72,t)
    })
   }
  }else if(age<1.45){
   for(let j=0;j<Math.min(4,s.flock);j++){
    const side=j%2?-1:1
    place(s.x+side*(.65+age*(1+j*.5)),1.15+age*1.1+s.y,1+age*4+j*.57,.65,()=>{
     c.scale(side,1);painter!.prop(c,'dove',104,73+19*Math.sin(17*t+j),t)
    })
   }
  }
 }
 if(wet){
  if(s.shot&&s.carry==='bread'){const f=1-s.shot/1.4;place(s.aim,1+3*Math.sin(f*Math.PI),f*6,.77,()=>draw('bread'))}
  if(s.n===10&&!s.drained&&s.phase===0)place(0,0,298-z,1,()=>box(-300,-60,600,65,'#2ba3ca99'));
  if(s.effect==='print'&&s.fx)place(-.4,0,1,1,()=>{oval(0,0,10,20,shade);oval(24,12,10,20,shade)});
  if(s.effect==='meal'&&s.fx)place(1.5,0,1,1,()=>{draw('table');at(0,-66,1,()=>draw(s.n===9?'bread':'apple'))});
  if(s.n===24)place(0,0,700-z,1.3,()=>{draw('dock');draw('house')})
 }
 if(s.valley){
  if(painter&&s.paired&&s.n<15){
   const d=s.n*length+3.5-z,age=t-s.parryAt
   if(s.n===0&&!s.picking){
    place(2.14,0,12-z,1,()=>painter!.prop(c,'shop',265,220,t))
    place(2.47,0,10-z,1,()=>painter!.prop(c,'cast:mercader',118,162,t))
   }
   if(!s.picking&&(age<1.3||d>-.3)){
    const block=clamp(1-age/1.3,0,1)
    place(s.x+.55,s.y+.25,.05,1,()=>{
     c.rotate(-.16-.39*block)
     painter!.prop(c,'shield',72+34*block,84+34*block,t)
    })
   }
   if(age<1.3)place(s.x+age*2.1,1+age*2,age*8,1.17,()=>draw('fire',t))
  }
  if(s.n<15)for(let i=s.n;i<Math.min(15,s.n+2);i++){
   const d=i*28+3.5-z;
   if(d>-.5&&!(s.paired&&i===s.n&&t-s.parryAt<1.3))place(Math.sin(s.enemyTime+i)*1.65,0,d,1.5,()=>draw('fire',t))
  }
  if(s.counters<3&&s.n>=15&&s.arena){
   const a=s.arena;
   place(0,1.35+.15*Math.cos(t*3),6,2.85,()=>draw('apollyon',t));
   if(a>0){
    if(a<2){

     const d=6-4*a;
     if(s.counters===0)for(const x of [0,1.8])place(x,0,d,1.8,()=>draw('fire',t))
     else if(painter&&s.paired){
      for(let i=-3;i<=3;i++)place(i*.94,s.counters===2?1.19:0,d,1,()=>painter!.prop(c,'fire',94,96,t))
     }else place(0,s.counters===2?.84:0,d,1,()=>{box(-312,-31,624,32,red);box(-312,-36,624,10,sand)})
    }else{

     if(painter&&s.paired)place(g.seal(),0,.34,1,()=>{
      c.save();c.scale(1,.57);c.shadowColor='#fff7a1';c.shadowBlur=18
      painter!.prop(c,'crest',171,133,t);c.restore()
     })
     else place(g.seal(),0,0,1,()=>{oval(0,0,97,22,sand);star(0,-9,32,red)})
    }
   }
  }
  if(s.guardian)place(s.x,0,0,1,()=>oval(0,-66,68,78,'#ffda653d'));
  if(s.hunt&&!s.huntDelay)place(0,0,-1.4,1,()=>draw(s.n===7?'dragon':'guard'));
  if(s.n===9)for(const b of task()[3])if(b.after==='painted'&&b.z<z%28)place(b.x,0,b.z-z%28,1,()=>oval(0,-50,40,40,'#42c7fa'));
 }
 if(s.fair){
   if(s.paired){
    const d=z%length
    // A stand rolls away from the centre as the player approaches.
    // Leave the two paths equally clear before the choice.
    if(d<6&&(s.n<5||s.cart))for(const side of [-1,1]){
     const out=clamp((d-1)/3,0,1)
     const dx=2.32+1.91*out+.23*Math.sin(s.enemyTime*1.76)
     place(dx*side,s.cart?1.15*Math.abs(Math.sin(s.enemyTime*4)):0,4-d,1.08,()=>draw(s.cart?'ball':'shop',t))
    }
    if((s.n||s.phase)&&!s.picking){
     const fetch=!s.n&&s.phase>=2?clamp(1-Math.abs(d-21)/4,0,1):0
     const dx=s.x+1.05
     place(dx*(1-fetch)+1.4*fetch,.14*Math.abs(Math.sin(t*9))+1.63*fetch,.32+fetch*1.22,.86,()=>draw('dog',t))
     if(s.effect==='free'&&s.fx){
      const f=1.5-s.fx
      place(s.x+1.08+.23*Math.sin(f*4),.73+f*2.48,.8,1.34,()=>draw('balloon',t))
     }
    }
   }else if(s.z%28<4.5&&(s.n<5||s.cart))place(1.94*Math.sin(s.enemyTime*1.76+s.n),0,4-z%28,1.36,()=>draw(s.cart?'ball':'shop',t));
   if(s.shot)place(s.aim,1+Math.sin((1.4-s.shot)*2),4*(1.4-s.shot),.77,()=>draw('ball'));
   if(s.hunt&&!s.huntDelay)place(s.x,0,-1.4,1,()=>draw('dragon'));
 }
 if(s.mine){
  if(s.paired&&painter){
   if(!s.n)place(-2.42,0,12-z,1,()=>painter!.prop(c,'cast:mundano',141,212,t))
   const crossing=s.n>=5&&s.n<=9
   if(crossing)place(3*Math.sin(s.enemyTime*2),0,4-z%28,1,()=>{
    c.save();if(Math.cos(s.enemyTime*2)<0)c.scale(-1,1)
    painter!.prop(c,'crystal',101,153,t)
    painter!.prop(c,'art:minecart',178,122,t);c.restore()
   })
   if(!s.n||crossing){
    const d=(!s.n?9:4)-z%28
    for(let j=0;j<5;j++){
     const u=(s.enemyTime*1.6+j/5)%1
     place((!s.n?1.6:s.x)+Math.cos(j*1.25+u*3)*.81,.14+u*2.25,d+.55,1,()=>{
      c.save();c.globalAlpha=.82*Math.sin(u*Math.PI)
      painter!.prop(c,'gust',72+u*24,74,t);c.restore()
     })
    }
   }
  }else if(s.n>=5&&s.n<=9)place(3*Math.sin(s.enemyTime*2),0,4-z%28,1.25,()=>draw('wagon'));
  if(s.racing)for(const d of [-1,1])place(2.3*d,0,429+(4.7+d*.23)*s.elapsed-z,1,()=>{draw('wagon');at(0,-58,.64,()=>draw('clock'))});
  if(s.hoist){place(s.x,0,0,1,()=>draw('lift'));for(let d of [-1,1])line(cream,2,W*.5+d*scale,0,W*.5+d*scale,H)}
  if(goal()?.move==='eitherRail')place(0,0,9-z%28,1,()=>draw('rail'));
  if(s.n===8&&s.tiny)place(0,0,16-z%28,1,()=>box(-295,-106,590,40,timber))
 }
 if(s.paired&&s.meadow&&!s.n&&painter){
  const fall=clamp((z-9)/3,0,1)
  place(-2.42,0,14-z,1,()=>{
   painter!.prop(c,'holeground',177,70,t)
   if(fall<1){
    c.save();c.globalAlpha=1-fall*fall;c.scale(1,1-fall*fall)
    painter!.prop(c,'child',127,164,t);c.restore()
   }
   c.translate(42+31*Math.sin(fall*5),-75-fall*117)
   c.rotate(.12-fall*2.5);painter!.prop(c,'map',91,86,t)
  })
 }
 if(s.meadow&&s.shot)place(s.aim,1+2*Math.sin((1.4-s.shot)*2),4*(1.4-s.shot),.7,()=>draw(s.carry));
 if(s.meadow&&s.hunt&&!s.huntDelay)place(0,0,-1.2,1.34,()=>draw(task()[3][0].art));
 if(s.ravine){
   if(s.paired&&painter&&(!s.n||s.n===11||s.n===20)){
    place(-2.5,0,16-z%28,1,()=>painter!.prop(c,'cast:esperanza',123,177,t))
    place(2.57,.27+.12*Math.sin(t*4),17-z%28,1,()=>painter!.prop(c,'cast:resplandeciente',141,186,t))
   }
   if(!s.paired&&(s.n>=5&&s.n<=9||s.n>=20)){
    const d=3.5-z%28;
    place(-1,clamp(d-.2,0,2),d,1.7,()=>draw('net'));
    place(1.6,0,d,1,()=>text('↑',0,-25,64,cream));
    if(s.snare)text('Acción · Soltar la red',W/2,H*.39,28*u,cream)
   }
   if(s.n===17)place(-1.6,0,4-z%28,1.35,()=>draw('mud'));if(s.n>=10&&s.n<15)place(0,0,2.5-z%28,1,()=>draw('spring'))
  }
 if(s.woods){
  const root=s.secret&&s.n===15;
  if(root){box(0,0,W,H*.34,'#281c32');place(0,0,24-z%28,1.5,()=>draw('bridge'))}
  if(s.n>=10&&s.n<15)for(let i=0;i<5;i++){const x=W*(.5+.46*Math.sin(t*.6+i*(painted?1.9:.34))),y=H*(.23+.11*i);if(!painted){oval(x,y,W*.37,H*.15,'#bec1d054');continue}
   const r=W*.42,f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,'#cdd2ea5c');f.addColorStop(1,'#cdd2ea00');c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2)}
  if(s.paired&&painter){
   const dz=z%28,ring=s.effect==='ring'?clamp((1.5-s.fx)*.94,0,1):0
   if(!s.n||s.n===10){
    const tree=!s.n?15:s.phase<1?8:19
    place(-2.43,0,tree+3-dz,1,()=>painter!.prop(c,'cast:esperanza',136,178,t))
    for(const side of [-1,1]){
     place(2.41*side,0,tree-dz,1,()=>{
      painter!.prop(c,'art:mushroom',106,71,t)
      c.translate(0,-62-112*ring)
      painter!.prop(c,'art:owlred'+(ring&&Math.sin(23*t)>0?'2':'1'),114,98,t)
     })
    }
   }
   if(!s.n||s.n===10||s.n>=5&&s.n<10||s.n>=20){
    for(let j=0;j<8;j++){
     const side=j%2?1:-1,x=side*((!s.n||s.n===10?1.02:2.27)+ring*2.49+.44*Math.sin(s.enemyTime*4+j))
     place(x,.84+Math.sin(j*3+t*4)*.46+ring*2.12,(!s.n?15:12)+j*.46-dz,.54,()=>draw('bee',t))
    }
   }
  }
  if(!s.paired&&(s.n>=5&&s.n<10||s.n>=20)&&z%28<6)for(let j=0;j<9;j++)place(.91+1.58*Math.sin(s.enemyTime*3+j),.42+.25*Math.cos(j+t*3),4-z%28,.41,()=>draw('bee',t));
  place(0,0,3-z%28,1.75,()=>draw('soil'));
  if(s.hunt&&!s.huntDelay)place(0,0,-1.4,1.15,()=>draw(task()[3][0].art))
 }
 if(s.flowers){
  if(s.paired&&painter){
   const d=4-z%28
   for(let j=0;j<3;j++)place(.41-1.47*j,0,d,1,()=>{
    painter!.prop(c,'art:lilypad',188,132,t)
    painter!.prop(c,'lily',115,79,t)
   })
   if(!s.n||s.n===19){
    const bloom=s.effect==='splash'?clamp((1.5-s.fx)*1.18,0,1):0
    const bed=(!s.n?15:24)-z%28
    place(-2.49,0,bed+4,1,()=>painter!.prop(c,'cast:vecino',146,177,t))
    for(const side of [-1,1]){
     place(side*1.87,0,bed+2,1,()=>{
      painter!.prop(c,'sunflower',67+110*bloom,82+158*bloom,t)
      if(bloom>0){
       c.save();c.translate(16*side,-170-84*bloom);c.rotate(.25*Math.sin(t*12))
       painter!.prop(c,'art:butterfly'+(Math.sin(t*28)>0?'1':'2'),92,80,t);c.restore()
      }
     })
     if(s.effect==='splash'&&s.fx>0)for(let j=0;j<4;j++){
      const u=(1.5-s.fx+j*.21)%1
      place(s.x*(1-u)+side*u*1.83,.82+1.24*Math.sin(u*Math.PI),1+u,1,()=>painter!.prop(c,'art:r-drop',34,48,t))
     }
    }
   }
  }else if(s.n>=10&&s.n<15){
   for(let j=0;j<2;j++)place(-1.7+j*1.9,0,4-z%28,1,()=>{
    oval(0,0,113,39,timber);const dx=93*Math.cos(t*Math.PI/3+j*Math.PI);line(sand,12,-dx,0,dx,0);text(String(3-Math.floor(t%3)),0,-60,49,cream)
   })
  }else for(let i=-1;i<=0;i++)place(i*1.58,0,4-z%28,1,()=>{
   for(let j=0;j<8;j++)oval(Math.cos(j*.785)*g.petal()*70,Math.sin(j*.785)*g.petal()*28,15+26*g.petal(),17,j%2?'#f99aab':'#ffdef1');oval(0,0,24,13,sand)
  })
  if(s.hunt&&!s.huntDelay)place(0,0,-1.4,1.26,()=>draw(task()[3][0].art))
 }
 if(s.crossing){
   if(s.paired&&painter){
    if(!s.n||s.n===8){
     const u=s.effect==='ride'?clamp((1.5-s.fx)/1.06,0,1):0
     const d=(!s.n?15:19)-z%28
     const dock=d+8-5*u
     place(1.92,0,dock,1,()=>{
      painter!.prop(c,'dock',281,154,t)
      c.translate(0,-65);painter!.prop(c,'cast:esperanza',121,169,t)
     })
     if(s.n===8)place(0,0,d,1.7,()=>draw('arch'))
    }
    if(s.n>=5&&s.n<20&&s.n!==8&&!s.picking){
     place(s.x+1.57,-.21,1.17,1,()=>{
      painter!.prop(c,'raft',174,119,t)
      c.translate(0,-66+6*Math.sin(5*t))
      c.scale(-1,1)
      painter!.prop(c,'cast:esperanza',108,143,t)
     })
    }
   }
   for(let i=Math.max(5,s.n);i<=Math.min(s.n+1,19);i++){
    for(const d of [1,4])place(g.raftX(i,d),0,28*i+d-z,1.65,()=>draw('raft'));
    place(0,.15*Math.sin(t*3.2),28*i+13-z,1.5,()=>draw('stone'))
   }
   if(s.boat)place(s.x,-.21,0,1.12,()=>draw('raft'));
   if(s.hunt&&!s.huntDelay)place(0,0,-1.5,1.15,()=>draw('storm'));
   if(s.shot)place(s.aim,1+Math.sin((1.4-s.shot)*2),4*(1.4-s.shot),.67,()=>draw('stone'))
 }
 if(s.pushing)place(s.x,0,1.5,1.2,()=>draw(s.crossing&&s.n===12||s.flowers&&s.n===4||s.woods&&s.n===7?'statue':s.ravine?'rock':s.meadow?'boards':'crate'));
 if(s.saltRoad&&s.paired&&painter){
  const wind=g.wind()
  const near=.54+Math.min(1,s.n/23)
  const ridge=Math.ceil((z-17)/96)*96+15
  place(-3.35,0,ridge-z,near,()=>{
   c.save();c.filter='hue-rotate(48deg) saturate(1.6)'
   painter!.prop(c,'crystal',181,331,t);c.restore()
  })
  // Lean the painted pennants with the same gust that moves his feet.
  for(let i=Math.floor(z/12)*12;i<z+34;i+=12){
   const side=i%24?1:-1
   place(side*2.98,0,i+6-z,1,()=>{
    c.save();c.rotate(.13*wind);c.scale(Math.tanh(wind*2.6),1)
    painter!.prop(c,'flag',134,165,t);c.restore()
   })
  }
  for(let j=0;j<6;j++){
   const d=(z%length)
   if(d>=14)break
   const u=(s.enemyTime*.89+j/6)%1
   place((u-.5)*8*Math.sign(wind),.08+Math.sin(u*Math.PI)*.37,3+j*2,1,()=>{
    c.save();c.globalAlpha=.54*Math.sin(u*Math.PI)*Math.abs(wind)
    painter!.prop(c,'cloud',116,51,t);c.restore()
   })
  }
  if(!s.n)place(-2.74,0,22-z,1,()=>painter!.prop(c,'cast:esperanza',116,171,t))
 }
 if(s.saltRoad&&s.hunt&&!s.huntDelay)place(0,0,-1.45,1,()=>draw(s.n===20?'boulder':'maul'));
 if(s.crossing||s.flowers||s.lions||s.valley||s.fog||s.mine||s.ravine||s.saltRoad){
  if(s.lions&&s.paired&&painter){
   for(const at of [6,286,426,676])place(2.63,0,at-z,1,()=>{
    painter!.prop(c,'cast:vigilante',128,210,t)
   })
   for(const p of g.prides){
    const d=p.z-z
    if(d>29||d< -2)continue
    // The rings straighten, but the lion stays outside the lit centre.
    const stretch=p.spent?0:clamp((g.paw(p)+.34)/1.34,0,1)
    const reach=stretch*(p.z%length===4?.36:.91)
    place(p.side*2.81,0,d,1,()=>{
     c.save();c.scale(p.side,1)
     for(let j=1;j<=3;j++){
      c.save();c.translate(70-(68+reach*100)*j/4,-25+Math.sin(j*.785)*(1-stretch)*16)
      c.rotate(1.57);painter!.prop(c,'chain',39,46,t);c.restore()
     }
     c.translate(-reach*100,0);c.rotate(-.1*stretch)
     painter!.prop(c,'lion',138,159,t);c.restore()
    })
    if(p.z%length===4)place(0,0,d,1,()=>{
     const r=c.createRadialGradient(0,0,0,0,0,117)
     r.addColorStop(0,'#fff8b19c');r.addColorStop(1,'#ffc33500')
     c.save();c.scale(1,.34);c.fillStyle=r;c.fillRect(-117,-117,234,234);c.restore()
    })
   }
  }else for(const p of g.prides){
   if(p.z-z>36||p.z-z< -2)continue;
   if(s.lions&&p.spent){place(p.side*2.53,0,p.z-z,.85,()=>draw('lion',t));continue}
   const a=g.paw(p),side=p.side,d=p.z-z;
   const hot=a>.54,col=hot?'#f75a48':a>-.2?'#ffbc58':'#aac8c4';
   place(side*2.53,0,d,1,()=>{
    c.scale(side,1);poly(hot?'#ed553e52':'#ffde981c',0,0,-280,-34,-290,0,-280,34);
    c.beginPath();c.ellipse(0,0,287,45,0,1.9,4.4);c.lineWidth=5;c.strokeStyle=col;c.stroke();
    for(let i=0;i<9;i++){oval(65+i*11,-12,10,7,shade);oval(65+i*11,-12,6,3,sand)}
    at(-Math.max(a,0)*83,0,1.42,()=>draw('lion',t));
    oval(-85-157*Math.max(a,0),-20,19,14,col)
   })
  }
  if(s.quiet)place(s.x,0,0,1,()=>oval(0,-61,58,69,'#ffe88655'));
  if(s.shot)place(s.aim,1+2*Math.sin((1.4-s.shot)*2),4*(1.4-s.shot),.7,()=>draw(s.valley?'linen':'mail'));
  if(s.hunt&&!s.huntDelay&&!(s.lions&&s.paired)&&!s.valley&&!s.crossing&&!s.flowers&&!s.fog&&!s.saltRoad)place(s.x,0,-1.6,.79,()=>draw('lion'));
  if(goal()?.after==='five')for(let i=-2;i<=2;i++){const d=s.n*28+goal()!.z-z;place(goal()!.x+i*.55*clamp(d/5,0,1),.7+.24*Math.cos(i),d,.65,()=>draw('coin',t))}
 }
 for(const [x,a] of s.footprints)place(x,.02,a-z,1,()=>{oval(-10,0,7,15,timber);oval(10,21,7,15,timber)});
 if(s.level===0&&z<42)place(-2,0,34-z,1,()=>{box(-123,-183,191,11,timber);for(let n=0;n<7;n++)box(-118+n*26,-186,26,13,n%2?cream:red)});
 if(s.level===0&&s.n===5&&s.phase>0&&!s.workshop)place(1.5,0,160-z,1,()=>text('↓',0,-79+Math.sin(t*6)*7,42,cream));
 if(s.workshop){for(let i=0;i<4;i++)place(1.55,0,160+i*2-z,1,()=>{draw('arch');box(-88,-158,170,8,sand)})}
 if(s.fx&&s.effect==='spin')place(0,0,5-z%1,1,()=>{box(-6,-136,12,136,timber);at(0,-136,1,()=>{c.rotate(t*5);for(let i=0;i<4;i++){c.rotate(Math.PI/2);poly(green,0,0,65,-24,65,5)}})});
 if(s.fx&&['wave','shake','leave','bow'].includes(s.effect))place(2.45,0,2,1,()=>draw('wave',t));
 if(s.fx&&s.effect==='mark')place(-1.8,0,1,1,()=>draw('mark',t));
 if(s.fx&&s.effect==='splash'&&!(painter&&s.paired&&s.flowers))place(1,0,1,1,()=>{for(let n=-3;n<=3;n++)oval(13*n,-44*Math.abs(Math.cos(n+t*4)),6,8,water)});
 if(s.fx&&s.effect==='ring')for(let i=1;i<5;i++){const r=(1.5-s.fx)*140+i*12;c.strokeStyle='#ffebb791';c.lineWidth=3;c.beginPath();c.arc(W/2,H*.48,r*u,0,Math.PI*2);c.stroke()}
 if(s.level===0&&s.n===22&&s.phase===0){const f=c.createLinearGradient(0,sky*.8,0,sky+H*.42);f.addColorStop(0,'#e5f3f500');f.addColorStop(.3,'#e5f3f5b8');f.addColorStop(.75,'#e5f3f588');f.addColorStop(1,'#e5f3f500');c.fillStyle=f;c.fillRect(0,0,W,H)}
 if(s.level===0&&s.n===24)place(0,0,700-z,1.6,()=>{draw('arch');star(0,-180,31,sand)});
 if(maze){
   if(s.paired&&s.n>2&&!s.picking&&painter){
    const age=s.clock-s.parryAt,block=Math.max(0,1-age/1.15)
    const close=pickups.some(p=>p.art==='pulse'&&!p.taken&&p.z>z&&p.z-z<10)
    if(close||block>0)place(s.x-.64,s.y+.3,-.08,1,()=>{
     c.save();c.rotate(-.11+.32*block);c.shadowBlur=22;c.shadowColor='#fff287'
     painter!.prop(c,'shield',74+block*32,93+block*34,t);c.restore()
    })
   }
   if(s.n===24)place(0,0,699-z,2.3,()=>{draw('castle');at(0,0,.82,()=>draw('arch'))});
   if(s.n===5||s.n===23){
    // Let the shade fall and lift over the approach, even when the
    // lantern expires just as the next pair comes into view.
    const depth=z-s.n*28
    const shade=clamp(Math.min(depth,28-depth)/5,0,1)
    const lit=clamp(Math.min(3.4-s.light,s.light)/.94,0,1)
    c.save();c.globalAlpha=shade*(1-lit);box(0,0,W,H,'#1920349e');c.restore()
   }
   if(s.inPocket)place(-2,0,4,1.4,()=>{draw('arch');draw('stairs')});
   if(s.light)place(s.x+1.1,1,1,1,()=>draw('firefly',t));
   if(s.hunt&&!s.huntDelay&&!s.fog)place(s.x+.75,0,-.7,1,()=>draw(s.n===9?'spider':'bee',t));
   if(s.n===6&&s.practice)text('Práctica',W/2,H*.39,18,cream);
   if(s.n===22&&s.phase===3)place(0,0,4,1.6,()=>{box(-126,-168,252,150,shade);box(-114,-157,228,126,cream);at(35,-41,.75,()=>draw('house'));at(-73+t*45%64,-41,.72,()=>draw('runner',t))});
   if(s.n===17)for(let j=0;j<2;j++)place(j?-2.95:2.95,0,17*28+8+5*j-z,1,()=>{box(-34,-107,68,107,'#45703e',9);box(-34,-108,68,16,'#b5bc63',5)});
  }
 if(s.wall){
  if(s.paired&&painter&&64-z>=-3&&64-z<50){
   place(-3.9,1.32+.25*Math.sin(t*3),64-z,1.2,()=>{painter!.prop(c,'cast:hipocresia',140,181,t)})
  }
  if(s.shot)place(s.aim,1+Math.sin(s.shot*2)*1.4,5*(1.4-s.shot),.75,()=>draw(s.carry||'jug'));
  if(s.n>=22)place(0,0,680-z,2,()=>draw('cross'));
  if(s.n>=20&&s.n<22)place(-2,0,606-z,1,()=>draw('hollow'));
 }
 const heroPoint=project(s.x,s.y+.88,0)
 ;(s as any).origin={u:heroPoint.x/W,v:heroPoint.y/H}
 const current=goal();
 if(s.engaged)(s as any).marker=current?project(current.x,current.height||0,current.z+s.n*length-z):null
 for(const e of s.echoes){const age=t-e.time,d=e.room*28+e.y-z;if(age<3&&d> -1.6)place(e.x,0,d,1,()=>response(c,e,age))}
 if(t<s.sampleUntil)place(0,.65,3,1.25,()=>draw(s.sample,t))
 else for(const b of task()[3]){
  if(s.picking||s.paired&&b.move==='miss')continue
  const d=s.n*length+b.z-z;
  if((!current||b.z<current.z)&&(!['house','castle','gate','city','linen','wave','woman','neighbor','tree','bridge','redDye','blueDye'].includes(b.art)||d< -1.8))continue
  const active=b.z===current?.z&&b===current;
  // Leave room to see both the hand and the person receiving help.
  const patient=active&&s.paired&&b.move==='heal'&&painter
  const beside=patient?clamp(1-d/4,0,1)*clamp(1.08-Math.abs(s.x-b.x),0,1)*(b.x>0?-1:1):0
  place(b.x+beside,0,d,1,()=>{
   if(!maze&&d<-.2&&Math.abs(b.x-s.x)<1)c.globalAlpha*=clamp((d+1.8)/3,.08,.75)
   oval(0,0,76,19,'#563c4336');
   if(active&&s.trace){c.strokeStyle='#ffeaa9';c.lineWidth=4;c.beginPath();c.ellipse(0,0,84,26,0,0,6.29);c.stroke()}
   const image=b.art==='linen'&&b.after==='redLine'?'redLine':b.art;
   const unit=Math.max(.001,project(b.x,0,d).l/100)
   if(s.paired&&s.crossing&&b.art==='azureRope'&&painter){
    c.translate(-54,0);c.rotate(.18+.1*Math.sin(t*3))
    painter.prop(c,'azureRope',91,225,t);painter.prop(c,'buoy',111,107,t)
   }else if(s.paired&&s.flowers&&b.after==='splash'&&painter){
    painter.prop(c,'flower',138,135,t)
    c.translate(50,-63);c.rotate(-.48)
    painter.prop(c,'jug',79,88,t)
   }else if(s.paired&&s.woods&&image==='bell'&&painter){
    c.translate(0,-b.height*100);c.rotate(.18*Math.sin(t*4))
    painter.prop(c,'bell',129,131,t)
   }else if(s.paired&&s.ravine&&image==='net'&&painter){
    // A narrow mesh vanishes behind the runner at takeoff. Leave both
    // edges and their bright cords visible even while waiting to jump.
    for(const side of [-1,1]){
     c.save();c.translate(side*83,0);c.rotate(side*.13)
     painter.prop(c,'web',118,109,t)
     c.translate(side*42,0);painter.prop(c,'scarletRope',43,140,t)
     c.restore()
    }
    painter.prop(c,'net',128,126,t)
   }else at(0,-b.height*100,b.z===current?.z?objectiveScale(image,unit)/unit:1,()=>draw(image,t));
   if(!s.trace&&task()[3].some(o=>o.move==="miss"&&o.z===b.z))return
   // a small sign over a thing: as wide as what it says, so one picture never sits in the middle of a long black bar
   const board=(str:string,y:number,size:number,fill=shade)=>{const say=caption(str);if(!say)return;c.font='800 '+size+'px system-ui';const wide=Math.max(size*1.5,c.measureText(say).width+size*.7);c.beginPath();c.roundRect(-wide/2,y-size*1.02,wide,size*1.4,size*.32);c.fillStyle=fill;c.globalAlpha=.86;c.fill();c.globalAlpha=1;text(str,0,y,size,cream)}
   if(active&&(s.flowers||s.crossing)&&b.move==='green')board(s.clock%4<2.45?'Pasa':'Espera',-148,40,s.clock%4<2.45?'#075540':'#891b32')
   if(active&&(s.lions||s.valley||s.fog||s.fair||s.saltRoad||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&b.move==='heal'){
    if(patient&&s.held>0){
     const f=clamp(s.held/.34,0,1)
     c.save();c.translate(-beside*100*(1-f),-47-76*Math.sin(f*Math.PI))
     painter!.prop(c,s.carry==='jug'?'jug':'bandage',66,66,t);c.restore()
    }
    box(-70,-184,140,18,shade,5);box(-67,-181,134*clamp(s.held/.34,0,1),12,'#60ffd4',4)
   }
   if(active&&s.crossing&&b.move==='toss')board('Acción',-196,42);else if(active&&b.move==='toss')text(s.lions||s.valley||s.fair||s.meadow||s.crossing?'Acción':'↑',0,-140,45,cream);
   if((s.saltRoad||s.meadow||s.ravine||s.woods||s.flowers||s.crossing)&&active&&b.move==='pushEnd')board('Centro',-152,42)
   else if(s.saltRoad&&active&&['press','heal'].includes(b.move))board(b.move==='heal'?'Mantén':'Acción',-112,37)
   else if(active&&(['press','dive','heal','duck'].includes(b.move)))text('↓',0,-140+Math.sin(t*6)*6,53,cream)
  })
 }
 if(s.effect==='redLine'&&s.fx)place(-2.6,0,1.4,.9,()=>draw('redLine'));
 if(s.effect==='soup'&&s.fx)place(1,0,1,.9,()=>draw('soup'));
 if(s.effect==='juice'&&s.fx)place(1,0,1,.9,()=>draw('juice'));
 const crowd=list.length;
 place(s.x,0,0,1,()=>{
  if(wet&&!s.dive&&!s.ice&&!s.drained&&!s.mount){
    if(s.boat)draw('raft');
    else if(afloat(z,s.x)){
     for(let i=1;i<5;i++)for(let d of [-1,1])oval(d*(31+i*11),i*12+Math.sin(t*7)*4,15,3,'#cae8d999');
     poly(timber,-48,0,0,-66,48,0,21,27,-21,27);poly(sand,-44,-7,0,-65,44,-7,18,13,-18,13);
     line(timber,5,-52,-15,52,-15);
     for(let d of [-1,1])line('#ffeeae',9,37*d,-16,d*72,Math.sin(t*7)*25)
    }
   }
  if(s.trail)at(-65,-40,1,()=>draw('mosquito',t));
  if(s.mount)at(0,-s.y*100,1.2,()=>draw('horse'));
  oval(0,0,37,10,'#49233152');at(0,-s.y*100+(s.dive?55:s.mount?-60:0),1,()=>{
   if(s.effect==='breeze'&&s.fx)c.rotate((1.5-s.fx)*4.18);
   if(s.mask)oval(0,-51,66,70,'#fff19988');
   if(s.cloak)poly(red,-16,-84,18,-85,77,-17+8*Math.sin(t*8),-13,-12);
   const duck=(maze||s.wall||s.valley||s.lions)&&s.brake>0;if(duck&&!dress.paint)c.scale(1,.63);
   if(s.tiny)c.scale(.5,.5);if(s.hit)c.rotate(.2*Math.sin(t*35));
   if(s.level<2){c.scale(1.04,1.04);c.shadowColor='#1d101e88';c.shadowBlur=5;c.shadowOffsetX=-3}
   c.rotate(s.vx*.032);if(!robe(c,duck?{...s,duck}:s,true))draw('boy',t);
   if(s.cart)at(0,21,1.2,()=>draw('wagon'));
   if(s.carry&&!(s.paired&&current?.move==='heal'&&s.held))at(0,5-TALL,.72,()=>draw(s.carry==='yellow'?'yellowDye':s.carry==='paint'?'redDye':s.carry,t));
   if(s.fx>1)for(let i=0;i<8;i++){const a=i*2.4,r=(1.5-s.fx)*190;star(Math.cos(a)*r,-45+Math.sin(a)*r,7,cream)}
  })
 });
 if(s.front&&list.length>crowd)list[crowd].d+=.9; // seen from the front he is painted over whatever he stands beside
 if(s.fog&&s.paired&&painter){
  const vent=s.n>=15&&s.n<20&&z%length<5
  const wake=s.n?1:clamp((z-6)/2.7,0,1)
  for(const side of [-1,1]){
   if(wake)place(s.x+side*(.95+.18*Math.sin(t*3)),.58+s.y+.14*Math.cos(t*4+side),.13,1,()=>{
    const w=65*wake
    const beam=c.createRadialGradient(0,-w*.44,0,0,-w*.44,w*1.4)
    beam.addColorStop(0,'#fff593de');beam.addColorStop(1,'#ff981100')
    c.fillStyle=beam;c.fillRect(-w*1.4,-w*1.84,w*2.8,w*2.8)
    c.rotate(.18*Math.sin(t*3+side))
    painter!.prop(c,'lamp',w,w,t)
   })
   if(vent){
    const split=clamp((z%length-1)/2,0,1)
    place(side*(.68+split*1.8),.22*split,3.5-z%length,1,()=>{
     c.globalAlpha=.61-.39*split
     painter!.prop(c,'cloud',151,95,t)
    })
   }
  }
 }
 if(s.fog&&!s.paired&&s.n>=15&&s.n<20&&z%28<4&&s.clock%4>2.45)place(0,0,3.5-z%28,1,()=>{for(let i=-3;i<=3;i++)oval(i*85,-20,42,33,'#e2feff99')})
 if(s.fog&&s.hunt&&!s.huntDelay)place(0,0,-1.6,1.27,()=>draw('boulder'));
 list.sort((a,b)=>s.front?a.d-b.d:b.d-a.d);for(const item of list){
  if(s.level<2)c.globalAlpha=clamp(1-(item.d-8)*.026,.14,1);
  if(s.fog&&!s.front)c.globalAlpha=clamp(1-(item.d-(s.light?13:8))*.085,.06,1);
  if(item.d<-.2)c.globalAlpha*=.27;item.paint();c.globalAlpha=1
 }
 world("flush",c,true)
 if(s.meadow&&s.n>=5&&s.n<20)for(let j=0;j<87*g.rain();j++){const x=j*437%W,y=(t*425+j*97)%H;line('#cef2ff91',1,x,y,x-4,y+17)}
 if(s.fog||s.meadow&&s.front){
  if(s.front){if(!flood){
   const h=H*(.266+.028*(s.wave-z%28));box(0,0,W,h,'#38829c');
   for(let j=0;j<W+35;j+=27)oval(j,h+Math.sin(t*7+j)*5,24,12,'#b5e8ed');}
  }else{const f=c.createLinearGradient(0,0,0,H*.64);f.addColorStop(0,'#201b39');f.addColorStop(.5,s.light?'#97a1b875':'#8597a9b9');f.addColorStop(1,'#65567800');c.fillStyle=f;c.fillRect(0,0,W,H)}
 }
 if(s.trace&&s.meadow&&current?.art==='chapel'){
  const d=current.z-z%length
  if(d<10)for(const b of task()[3].filter(b=>b.z===current.z)){
   const p=project(b.x,0,d),school=b.art==='school'
   const x=clamp(p.x+(school?-24:32)*u,42*u,W-42*u),y=clamp(p.y-2.18*p.l-(school?0:33*u),92*u,H-50*u)
   box(x-39*u,y-19*u,78*u,27*u,school?'#62323b':'#174548',6*u)
   text(school?'Escuela':'Capilla',x,y,16*u,cream)
  }
 }
 if(s.meadow&&s.front){
  const tip=caption('Salta por un lado · +5'),ty=signFilter?safeTop(W,H)+6:28*u,wide=signFilter?72:226*u;if(tip){box(W/2-wide/2,ty,wide,31*u,shade,7*u);text(tip,W/2,ty+21*u,17*u,cream)}
 }
 if(s.effect==='unlock'&&s.fx){for(let i=0;i<23;i++)star(W*(i/23),H*((i*.34+t*.55)%1),u*9,sand)}
 if(wet&&s.effect==='ride'&&s.fx)at(W/2,H*.91,u,()=>draw('engine',t));
 c.save();c.translate(0,sky);veil(c,W,H,'#14648a',!!s.dive&&!s.woods,.41);c.restore()
 if(s.dive&&!s.woods){
  for(let k=0;k<10;k++)oval(W/2+Math.sin(k*91)*W*.22,H*(1-(t*.5+k*.13)%1*.6),6*u,6*u,'#c7ffff9c')
 }
 if(s.trace&&current){
  const a=project(s.x,0,0),b=project(current.x,current.height,current.z-z%length);
  c.save();c.setLineDash([7,6]);line('#fff197',4,a.x,a.y,b.x,b.y);c.restore();star(b.x,b.y,13,'#fff197')
 }
 if(s.saveFx){const a=project(s.x,.5,0);oval(a.x,a.y,a.l*.74,a.l*.8,'#82eaff8f');text('Escudo · Corazón protegido',W/2,H*.74,18,cream)}
 if(s.trace&&s.fair&&current?.art==='@lunes'){
  for(const b of task()[3].filter(b=>b.art.startsWith('@'))){
   const point=project(b.x,0,s.n*length+b.z-z)
   const x=clamp(point.x,50*u,W-50*u)
   box(x-44*u,point.y-49*u,88*u,32*u,'#352035',9*u)
   text(b.art.slice(1),x,point.y-33*u,19*u,cream)
  }
 }
 if(s.valley&&s.arena){
  const msg=s.arena<2?['¡A la izquierda!','¡Salta la onda!','¡Agáchate!'][s.counters]:'¡Salta y cae en el sello!'
  if(caption(msg)){box(W*.14,H*.267-22*u,W*.72,44*u,'#27162ef5',12*u);text(msg,W/2,H*.267,21*u,cream)}
 }else if(s.note&&signFilter)status(c,W,H,s.notice)
 else if(s.note)text(s.notice,W/2,caption(s.notice)===s.notice?H*.92:H*.5,22*u,shade);
 if(s.delay&&signFilter)status(c,W,H,task()[2])
 else if(s.delay&&caption(task()[2])){box(0,H*.48,W,55,'#562134e6');text(task()[2],W/2,H*.48+32,Math.min(19,W/task()[2].length*1.7),cream)}
}
