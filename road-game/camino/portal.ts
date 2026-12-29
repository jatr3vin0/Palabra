import {ink,world,painter} from './art.ts'
import {robe} from './costume.ts'
import {spendProtection,wrongAnswer} from './armor.ts'
// LIGHT PORTAL: the way from one section of a path to the next. The world bursts into light, the pilgrim flies down a neon
// cathedral, hears ONE word and steers into the gate that shows it. It runs between sections, so it never touches a level's layout.
// The host chooses the word, the pictures and keeps the score; this file only plays the scene.
export type PortalOption={label?:string,day?:boolean,right:boolean,/** false while the picture is still arriving */ready?():boolean,failed?():boolean,paint(c:CanvasRenderingContext2D,x:number,y:number,size:number):void}
export type PortalGate={id?:string,es:string,/** first meeting: the picture is shown before it is asked */fresh:boolean,/** the written word may be read before answering */written:boolean,options:PortalOption[],answer(right:boolean):void}
export type PortalSetup={id:number,swift?:boolean,finale?:boolean,arrange?:(at:number)=>void,reserve?:(at:number)=>PortalGate|undefined,wait?:(es:string)=>number,/** first portal ever: the gates wait for the player's first move */first:boolean,/** the very first portal explains itself out loud before it asks */intro?:string,streak:number,maxLives:number,shot:HTMLCanvasElement|null,say(es:string,done?:()=>void):void,sfx(name:string):void,lose(kind:string,data?:any):void}
// Each correct landing drives the scene above it. Pads come towards the
// pilgrim, with the same size, movement and light in every lane.
const finishPads:[string,string,number][]=[
 ['redTile','vault',95],['longlog','surf',37],['jug','pour',58],['steps','vault',114],['spring','strike',126],
 ['film','glide',45],['jarDust','pour',52],['chest','strike',72],['oil','pour',82],['sluice','surf',62],
 ['crate','haul',82],['brick','strike',94],['sunrise','rise',103],['bell','swing',78],['slabstone','vault',122],
 ['vine','swing',91],['crest','strike',122],['lock','haul',72],['window','rise',75],['ironbox','strike',138],
 ['torch','glide',72],['crystal','strike',91],['pan','pour',61],['ticket','glide',59],['stamp','strike',101],
 ['plank','vault',68],['rail','haul',61],['pillar','rise',97],['lily','surf',46],['board','surf',70],
 ['lock','strike',110],['whiteSail','rise',126],['magnet','haul',97],['lamp','glide',84],['web','haul',114],
 ['bell','swing',109],['vine','swing',129],['leaves','surf',57],['stepstone','vault',76],['art:doorgold','rise',86],
]
const portalHues:[string,string,string][]=[['#35e8ff','#ffb648','#0b1040'],['#ff5fd2','#47c8ff','#1a0a3c'],['#7dffb0','#5b8cff','#04203a'],['#ffd25a','#ff6b8b','#2a0b38'],['#9d8bff','#4dffe0','#0d0b3e']]
const portalWidth=720,portalHeight=1000,portalEye=430,portalFocus=590,portalHero=3.2,portalFar=6.5,portalLane=1.15,portalFloor=2
const portalAt=(x:number,y:number,z:number):[number,number]=>[portalWidth/2+x*portalFocus/z,portalEye+y*portalFocus/z]
const portalEase=(n:number)=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x)}
/** `gates`: asked one after the other in the same flight; every next one comes faster and pays more. */
export function portal(main:any,gates:PortalGate[],setup:PortalSetup,finish:()=>void){
 let gate=gates[0],turn=0,chain=0
 const two=()=>gate.options.length===2
 const laneOf=(index:number)=>two()?(index?1:-1):index-1
 const river=setup.swift&&setup.id===1,market=setup.swift&&setup.id===2,summit=setup.swift&&setup.id===3,garden=setup.swift&&setup.id===4,gallery=setup.swift&&setup.id===5,shower=setup.swift&&setup.id===6,toys=setup.swift&&setup.id===7,forge=setup.swift&&setup.id===8,bath=setup.swift&&setup.id===9
 const workshop=setup.swift&&setup.id===10,rampart=setup.swift&&setup.id===11,hill=setup.swift&&setup.id===12,hollow=setup.swift&&setup.id===13,peak=setup.swift&&setup.id===14,arbor=setup.swift&&setup.id===15,grim=setup.swift&&setup.id===16,lions=setup.swift&&setup.id===17,palace=setup.swift&&setup.id===18,valley=setup.swift&&setup.id===19,mist=setup.swift&&setup.id===20
 const palette=setup.swift&&[
  ['#affbff','#e4a2ff','#21164b'], // echo cave
  ['#fff4c8','#ffbb51','#6d202c'], // supper
  ['#fff5ac','#ff8a7d','#55184f'], // market balloons
  ['#fff4c8','#ffbb51','#6d202c'], // trial
  ['#fffcc4','#ff865d','#452754'], // windows
  ['#cdfdff','#56daff','#172555'], // silver
  ['#befaff','#ff8a45','#22306c'], // salt
  ['#f5ffa1','#ffd064','#075765'], // river flock
  ['#fff4c8','#ffbb51','#532249'], // shortcut flood
  ['#fffcd7','#ffbe42','#290b3a'], // Promise
  ['#fff8df','#ffc23d','#265486'], // the shepherds’ glass
  ['#fff4d1','#ffb836','#481939'], // warning flags
  ['#ffefb9','#ffb73f','#111540'], // lights on Mount Caution
  ['#fff3bb','#ff8d3f','#612635'], // ravine
  ['#ffeaba','#74eade','#211c56'], // enchanted wood
  ['#f9faad','#c6ed6a','#43336f'], // trellis
  ['#fffdd6','#f5be44','#00736f'], // Beulah
  ['#fff5ac','#66d8ff','#141647'], // the crossing
  ['#fff5af','#ffc54b','#552364'], // Celestial City
 ][setup.id-21]
 const rooftops:number[]=[]
 let earned=0,heading=1
 const steps=Math.min(5,gates.length)
 const earnedSteps=(n:number)=>Math.round(5*Math.min(n,steps)/steps)
 const [glow,warm,deep]=palette|| (mist?['#ffffd5','#ffb451','#132443']:valley?['#ffe7ac','#ffab64','#4c1638']:palace?['#ffe297','#f4cfff','#62245e']:lions?['#ffedaa','#80eaff','#152748']:grim?['#ffda7d','#ff8054','#3c204b']:arbor?['#fff2b0','#ff9d59','#222144']:peak?['#b4f9ff','#ffe88e','#274767']:hollow?['#8cfff9','#ffce72','#192449']:hill?['#ffefa9','#ffc36d','#393972']:rampart?['#80eaff','#ffcf5e','#252559']:workshop?['#ffca74','#abfaff','#39253f']:bath?['#7bfff1','#ffbdea','#064769']:forge?['#ff8e45','#ffec8c','#4c223b']:toys?['#61edff','#ffcb69','#202e62']:shower?['#59eaff','#ffc665','#073254']:gallery?['#86d6ff','#ffcb57','#452450']:garden?['#74ffc5','#ffe26e','#132d43']:summit?['#86eaff','#fff69b','#241852']:market?['#71eeff','#ffd368','#22193e']:river?['#84f7dc','#ffdf76','#064340']:setup.finale?['#ffdc73','#fff9d8','#4e225b']:portalHues[setup.id%portalHues.length])
 let learn=0,flight=1
 const escape=!!(setup.swift&&setup.finale)
 const pace=()=>{
  if(setup.swift){
   learn=(gate.fresh?1.3:.045)+(setup.intro&&!turn?3.4:0)
   flight=setup.finale?Math.max(1.46,1.76-turn*.025):gate.fresh?1.96:1.48
   return
  }
  learn=(gate.fresh?2.1:.3)+(setup.intro&&!turn?3.4:0);flight=Math.max(turn?2.6:3.6,(gate.fresh?turn?4.1:5.2:turn?3.4:4.5)-(setup.streak+chain)*.2)}
 pace()
 const s={t:0,f:0,phase:'enter' as 'enter'|'learn'|'fly'|'hit'|'exit'|'over',at:0,lane:0,x:0,lean:0,touched:!setup.first&&!escape,travel:0,speed:1,shake:0,right:false,pick:0,prize:'',won:0,calls:0,waited:0,last:false,told:false}
 let axisBefore=0,random=(setup.id*7919+main.n*104729+1)>>>0
 const rnd=()=>{random=Math.imul(random^random>>>15,2246822519)+0x9e3779b9>>>0;return random/4294967296}
 const zig=rnd()<.5?-1:1
 const string=()=>[.3,.42,.54,.66].map((p,i)=>({p,lane:[zig,0,-zig,0][i]*(turn%2?-1:1),got:false,missed:false}))
 let orbs=string()
 // If a review has to wait for spacing, string a few extra coins
 // across the flight. Their pattern is independent of the answers.
 const bonus:{lane:number,at:number}[]=[]
 /** The next gate of the same flight rises out of the light: no new tunnel, no waiting. */
 function onward(){setup.arrange?.(turn+1);gate=gates[++turn];if(escape)s.touched=false;if(two())s.lane=0;s.waited=0;pace();orbs=string();shards.length=0;s.f=s.calls=0;s.prize='';s.right=false;s.speed=Math.max(1,s.speed);go('learn');call()}
 const dust=Array.from({length:64},()=>({a:rnd()*Math.PI*2,r:1.2+rnd()*2.6,z:rnd()*12,v:.7+rnd()*.7}))
 const shards:{x:number,y:number,u:number,v:number,a:number,w:number,r:number,c:string}[]=[]
 const go=(phase:typeof s.phase)=>{s.phase=phase;s.at=s.t}
 let spokenAt=Infinity,reading=0,delayed=false
 const call=()=>{
  const gap=!s.calls&&setup.wait?setup.wait(gate.es):0
  if(gap>0){
   if(!delayed)for(let i=0;1+i*.85<gap-.15;i++)bonus.push({lane:[zig,0,-zig,0][i%4],at:s.t+1+i*.85})
   delayed=true;return
  }
  bonus.length=0
  delayed=false;s.calls++
  if(setup.say.length<2){setup.say(gate.es);spokenAt=s.t;return}
  const seq=++reading;spokenAt=Infinity
  setup.say(gate.es,()=>{if(seq===reading)spokenAt=s.t})
 }
 function steer(lane:number){s.touched=true;const next=Math.max(-1,Math.min(1,lane));if(next!==s.lane&&s.phase!=='hit'){s.lane=next;setup.sfx('flip')}}
 function gateZ(){const p=Math.min(1,s.f/flight);return portalHero+(portalFar-portalHero)*Math.pow(1-p,.62)}
 function land(){
  s.pick=s.lane;s.right=!!gate.options[two()?(s.lane>0?1:0):s.lane+1]?.right
  go('hit');gate.answer(s.right)
  const [cx,cy]=portalAt(s.lane*portalLane,.95,portalHero)
  for(let i=0;i<34;i++){const a=rnd()*6.283,v=180+rnd()*620;shards.push({x:cx+Math.cos(a)*60,y:cy+Math.sin(a)*90,u:Math.cos(a)*v,v:Math.sin(a)*v-160,a:rnd()*6,w:8+rnd()*22,r:(rnd()-.5)*14,c:s.right?(i%3?glow:'#ffffff'):(i%3?'#ff4a5e':'#ffb0a0')})}
  if(s.right){
   if(setup.id===0&&setup.finale&&turn>=gates.length-5){
    rooftops.push(s.pick)
    setup.lose(turn===gates.length-1?'bell':'gem')
   }
   if((peak||arbor||grim||lions||palace||valley||mist||palette)&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(setup.id===35||turn===gates.length-1?'bell':setup.id===37?'splash':'grow')
   }
   if(hollow&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'gem')
   }
   if(hill&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'grow')
   }
   if(rampart&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose('bell')
   }
   if(workshop&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'gem')
   }
   if(bath&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'splash')
   }
   if(forge&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'grow')
   }
   if(toys&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'gem')
   }
   if(shower){
    if(setup.finale&&turn>=gates.length-5)earned++
    setup.lose('splash')
   }
   if(gallery&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'bell':'grow')
   }
   if(garden&&setup.finale&&turn>=gates.length-5){
    earned++
    setup.lose(turn===gates.length-1?'effect':'grow',turn===gates.length-1?'unlock':undefined)
   }
   if(summit&&setup.finale&&turn>=gates.length-5)setup.lose(turn===gates.length-1?'bell':'grow')
   if(river)setup.lose('splash')
   if(market&&setup.finale&&turn>=gates.length-5)setup.lose('bell')
   setup.sfx('shatter');s.speed=3.4
   if(main.lives<Math.min(setup.maxLives,main.answerHearts??Infinity)){main.lives++;s.prize='heart'}else{s.won=5*(setup.swift?Math.min(3,chain+1):chain+1);main.coins+=s.won;s.prize='coins'}
   chain++
  }else{
   chain=0;setup.sfx('crash');s.shake=.55;s.speed=.35;s.prize='broken'
   // The last heart is taken after the right picture has been shown, so a loss still teaches the word.
   if(gate.fresh)return
   if(main.shield>0&&spendProtection(main,'mistake')){s.prize='shield';setup.lose('guarded')}
   else{
    s.last=main.lives<=1
    if(!s.last)wrongAnswer(main,()=>{},gate.es)
   }
   // The last five steps are earned. Replacing a broken one keeps the
   // exit closed until the child has won the missing step by ear.
   if(!s.last&&setup.finale&&turn>=gates.length-5){
    const next=setup.reserve?.(turn+1)
    if(next)gates.push(next)
   }
  }
 }
 function step(dt:number,axis=0){
  if(s.phase==='over')return
  s.t+=dt;const age=s.t-s.at
  if(axis&&Math.sign(axis)!==axisBefore)steer((two()?0:s.lane)+Math.sign(axis));axisBefore=Math.sign(axis)
  if(Math.abs(s.lane-s.x)>.05)heading=Math.sign(s.lane-s.x)
  s.lean+=((s.lane-s.x)*1.1-s.lean)*Math.min(1,dt*12);s.x+=(s.lane-s.x)*Math.min(1,dt*13)
  s.shake=Math.max(0,s.shake-dt);s.travel+=dt*s.speed*5.4
  for(const p of dust){p.z-=dt*p.v*s.speed*9;if(p.z<.35)p.z+=12}
  for(const p of shards){p.x+=p.u*dt;p.y+=p.v*dt;p.v+=900*dt;p.a+=p.r*dt}
  if(s.phase==='enter'){s.speed=2.6-portalEase(age/.8)*1.6;if(age>=.55&&!s.calls&&!s.told){if(setup.intro){s.told=true;setup.say(setup.intro)}else call()};if(age>=.8)go('learn')}
  else if(s.phase==='learn'){
   // The atlas retries slow downloads. If one actually fails, pass this
   // gate without a reward, penalty or answer and keep the next one.
   if(gate.options.some(o=>o.failed?.())){
    if(turn+1<gates.length)onward()
    else go('exit')
    return
   }
   if(delayed){
    if(bonus.length&&s.t>=bonus[0].at){
     const coin=bonus[0];bonus.shift()
     if(Math.abs(s.x-coin.lane)<.55){main.coins++;setup.sfx('tick')}
    }
    call();s.at=s.t;return
   }
   if(!gate.options.every(o=>o.ready?.()!==false))s.at=s.t
   else if(age>=learn){go('fly');if(!s.calls)call()}}
  else if(s.phase==='fly'){
   // No gate in the middle of a written pair. Coast in sight of both
   // signs until the child steers, even on a later gate in this flight.
   const wait=escape?(!s.touched||two()&&s.lane===0)&&s.f/flight>=.75:two()?s.lane===0&&s.f/flight>=.75:!s.touched&&s.f/flight>=.2
   if(wait){s.waited+=dt;if(s.waited>3.6){s.waited=0;call()}}
   else if(s.f<flight-(setup.swift?.06:.85)||s.t>=spokenAt+.81)s.f+=dt
   s.speed=wait?.5:1+portalEase((s.f/flight-.6)/.4)*1.1
   if(!escape)for(const o of orbs)if(!o.got&&!o.missed&&s.f>=o.p*flight){if(Math.abs(s.x-o.lane)<.55){o.got=true;main.coins++;setup.sfx('tick')}else o.missed=true}
   if(s.f>=flight&&!wait)land()
  }else if(s.phase==='hit'){
   if(!s.right&&age>=.3&&age-dt<.3)call()
   if(age>.35)s.speed+=((s.right?1.8:1)-s.speed)*Math.min(1,dt*3)
   if(turn+1<gates.length&&!s.last){
    // Let the corrected word finish, with a short beat to see the
    // right sign. A short word need not occupy a full sentence.
    const ready=s.right?age>=(setup.swift?.345:.95):setup.swift?age>=1.24&&s.t>=spokenAt+.26:age>=2.3
    if(ready)onward()
   }
   else if(age>=(s.right?setup.swift?.5:1.75:2.6))go('exit')
  }else if(s.phase==='exit'){
   s.speed=2+age*8
   if(age>=((river||summit||garden||gallery||shower||toys||forge||bath||workshop||rampart||hill||hollow||peak||arbor||grim||lions||palace||valley||mist||palette)&&setup.finale&&!s.last?(setup.id===39?2.48:1.22):setup.swift?.36:.5)){go('over');if(s.last)wrongAnswer(main,setup.lose,gate.es);finish()}
  }
 }
 /** The portal is drawn 720 wide; on other screens the tunnel simply goes on past the edges, and it comes closer on a wide one. */
 const frame=(w:number,h:number)=>{const k=Math.min(w/portalWidth,h/(w>h?770:portalHeight));return {k,W:w/k,H:h/k,ox:(w/k-portalWidth)/2,oy:w>h?(h/k-770)/2-195:(h/k-portalHeight)*.42}}
 let last=frame(portalWidth,portalHeight)
 const view=(x:number,y:number):[number,number]=>[x/last.k-last.ox,y/last.k-last.oy]
 function pointer(x:number,y:number,down:boolean){
  if(y<330){if(down)call();return}
  steer(x<portalWidth/3?-1:x<portalWidth*2/3?0:1)
 }
 function draw(c:CanvasRenderingContext2D,width=portalWidth,height=portalHeight){
  last=frame(width,height);const L=-last.ox-30,T=-last.oy-30,FW=last.W+60,FH=last.H+60
  const {at,draw:sketch,star}=ink(c),W=portalWidth,H=portalHeight,age=s.t-s.at,neon=(color:string,w:number,a:number,path:()=>void)=>{
   c.strokeStyle=color;c.lineJoin=c.lineCap='round'
   for(const [k,o] of [[4.6,.12],[2.2,.26],[1,.9]]){c.lineWidth=w*k;c.globalAlpha=a*o;path();c.stroke()}
   c.globalAlpha=1
  }
  const round=(x:number,y:number,w:number,h:number,r:number)=>{c.beginPath();c.roundRect(x,y,w,h,r)}
  c.save();c.scale(last.k,last.k);c.translate(last.ox,last.oy)
  if(s.shake>0)c.translate(Math.sin(s.t*91)*16*s.shake,Math.cos(s.t*77)*12*s.shake)
  // deep space with a light at the end
  const sky=c.createRadialGradient(W/2,portalEye,6,W/2,portalEye,760)
  sky.addColorStop(0,'#ffffff');sky.addColorStop(.05,glow);sky.addColorStop(.2,s.phase==='hit'&&!s.right?'#7a1238':deep);sky.addColorStop(.6,deep);sky.addColorStop(1,'#04030f')
  c.fillStyle=sky;c.fillRect(L,T,FW,FH)
  const sparks=earnedSteps(earned)
  const finishRun=gates.length<5?earnedSteps(turn):turn-gates.length+5
  if(palette&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.18):0
   const hit=!!setup.finale&&finishRun>=0&&s.phase==='hit'&&s.right
   const flight=hit?portalEase(age/.42):1,beat=hit?Math.sin(flight*Math.PI):0
   const score=sparks-1+flight,x=W/2,y=portalEye+78,wide=width>height
   const prop=(name:string,dx:number,feet:number,w:number,h:number,a=1,angle=0,flip=false)=>{
    if(a<=0||Math.abs(dx)>FW/2+w/2)return
    c.save();c.translate(x+dx,y+feet);c.rotate(angle);if(flip)c.scale(-1,1)
    c.globalAlpha=Math.min(1,a);painter!.prop(c,name,w,h,s.t);c.restore()
   }
   const land=(id:number,room:number,a=1)=>{
    if(a<=0)return
    c.save();c.translate(L,T);c.globalAlpha=Math.min(1,a)
    painter!.back(c,FW,FH,id,room,-s.x*61,.55);c.restore()
   }
   if(setup.id===21){
    const open=Math.min(1,score*.135+exit*.66)
    land(21,0);land(26,98,open)
    c.fillStyle='rgba(23,8,67,'+(.36*(1-open))+')';c.fillRect(L,T,FW,FH)
    for(const side of [-1,1]){
     if(setup.finale){
      const arm=side*(wide?433:241)+side*exit*206
      prop('cast:gigante',arm,89,303,wide?372:396,.52*(1-exit),.09*side,side===1)
     }
     for(let i=0;i<6;i++){
      const u=(s.travel*.031+i/6)%1,q=u*u
      prop('crystal',side*(196+q*784),84+q*398,134+q*306,181+q*445,Math.min(1,u*6,(1-u)*7)*(1-exit),-.26*side)
     }
    }
    if(setup.finale)prop('cast:fiel',0,24+68*exit,225,83+open*201,.33+open)
    for(let j=0;j<5;j++){
     const kick=Math.min(1,Math.max(0,score-j))
     prop('art:stalagmite',(j-2)*(wide?127:87),-239-299*kick,wide?195:164,193+83*Math.cos(j*2),1-kick,Math.PI+(j-2)*.12)
    }
    if(hit){
     const aim=(sparks-3)*(wide?127:87)
     prop('gem',s.pick*212*(1-flight)+aim*flight,230-347*flight-96*beat,124,134,1,flight*7)
    }
   }else if(setup.id===22){
    land(22,setup.finale?4:0)
    c.fillStyle='rgba(73,17,38,.34)';c.fillRect(L,T,FW,FH)
    const foods=['bread','cheese','soup','apple','orange']
    for(let j=0;j<12;j++){
     const u=(s.travel*.032+j/12)%1,q=u*u
     const dx=(j%2?1:-1)*(277+q*882),dy=-74+q*440+Math.sin(s.t*4+j)*37
     const k=.55+q*1.35,a=Math.min(.78,u*8,(1-u)*6)*(1-exit)
     prop('plate',dx,dy+46*k,192*k,121*k,a,.24*Math.sin(s.t*4+j))
     prop(foods[j%5],dx,dy,91*k,89*k,a,.28*Math.sin(j+3*s.t))
    }
    if(setup.finale){
     const spread=wide?139:104
     const people=['cast:fiel','cast:chico','cast:panadera','cast:hombre','cast:mujer']
     for(let j=0;j<5;j++){
      const seat=(j-2)*spread
      const appear=Math.min(1,Math.max(0,score-j))
      prop(people[j],seat,10+(1-appear)*77,121,j===1?138:203,appear,Math.sin(s.t*4+j)*.036,j>2)
      prop('table',seat,85,spread*1.1,133)
      if(j<sparks){
       const f=hit&&j===sparks-1?flight:1
       const dx=seat*f+s.pick*212*(1-f),dy=236*(1-f)-15*f-Math.sin(f*Math.PI)*186
       prop('plate',dx,dy+23,129,79,1,(1-f)*3.14)
       prop(foods[j],dx,dy,89,79,1,Math.sin(f*Math.PI)*1.1)
      }
     }
    }else prop('cast:panadera',0,-25,171,207)
   }else if(setup.id===23){
    land(23,0)
    c.fillStyle='rgba(78,24,61,'+(.32-.25*exit)+')';c.fillRect(L,T,FW,FH)
    const climb=setup.finale?Math.min(1,score*.17+exit):0
    for(let j=0;j<12;j++){
     const u=(s.travel*.034+j/12)%1,q=u*u
     const dx=(j%2?1:-1)*(274+835*q)
     const a=Math.min(1,u*7,(1-u)*8)
     prop('shop',dx,146+381*q+348*climb,177+298*q,146+270*q,a)
     prop('cloud',dx,-142+86*Math.sin(j*2.1)+266*climb,162+338*q,147+255*q,a*.81)
    }
    if(!setup.finale)prop('cast:mercader',0,-29,122,172)
    const animals=['rabbit','cat','duck','sheep','mousePet']
    for(let j=0;j<5;j++){
     const a=setup.finale?Math.min(1,Math.max(0,score-j)):0
     const dx=(j-2)*(wide?218:122)+Math.sin(s.t*2+j)*16
     const rise=(1-a)*(setup.finale?131:0)
     const base=(wide?14:-32)+rise+Math.sin(s.t*3+j*2)*13-Math.abs(j-2)*25
     const alpha=setup.finale?.28+.72*a:.73
     prop('balloon',dx,base-88,117,wide?124:159,alpha,.1*Math.sin(s.t*2+j))
     prop(animals[j],dx,base-30,83,79,alpha)
     prop('basket',dx,base,104,61,alpha)
    }
   }else if(setup.id===24){
    land(24,0)
    c.fillStyle='rgba(65,12,36,'+(.38-.33*exit)+')';c.fillRect(L,T,FW,FH)
    for(let j=0;j<10;j++){
     const u=(s.travel*.021+j/10)%1,q=u*u
     const side=j%2?1:-1
     prop('paper',side*(279+q*657),-124+551*q+51*Math.sin(s.t*2+j),61+130*q,83+152*q,Math.min(.81,u*7,(1-u)*8)*(1-exit),s.t*.7+j)
    }
    const ring=setup.finale?beat:.18*Math.sin(s.t*2)
    prop('art:mkhammer',-32,-96+82*ring,176,190,1-exit,-.35-.95*ring)
    if(setup.finale)prop('cast:fiel',wide?438:273,42,156,234)
    else prop('art:w-balanza',207,-22,161,182)
    for(let j=0;j<5;j++){
     const release=setup.finale?Math.min(1,Math.max(0,score-j)):0
     const seat=(j-2)*(wide?130:92)
     const base=21-Math.abs(j-2)*18
     prop('paper',seat,base,91,108,1-release,.08*(j-2))
     prop('stamp',seat,base-13,51,49,1-release)
     if(release){
      const dy=base-release*(72+19*Math.cos(j*3))-exit*247+15*Math.sin(s.t*5+j)
      prop('dove',seat*(1.16+exit*1.29),dy,108,95,release,.16*Math.sin(s.t*5+j),j>2)
     }
    }
    if(hit)prop('star',s.pick*211*(1-flight)+(sparks-3)*(wide?130:92)*flight,248*(1-flight)-beat*108,130,130,1,flight*5)
   }else if(setup.id===25){
    land(25,setup.finale?4:0)
    c.fillStyle='rgba(35,19,60,'+(.45-.34*exit)+')';c.fillRect(L,T,FW,FH)
    const people=['cast:vecino','cast:chica','cast:maestro','cast:chico','cast:mama']
    for(let j=0;j<10;j++){
     const u=(s.travel*.03+j/10)%1,q=u*u,k=.51+1.42*q
     const side=j%2?1:-1,dx=side*(277+q*754),dy=82+421*q
     const a=Math.min(1,u*6,(1-u)*7)
     prop('house',dx,dy,288*k,342*k,a)
     prop('flower',dx-side*63*k,dy-66*k,86*k,87*k,a,.16*Math.sin(j+s.t*3))
    }
    if(setup.finale){
     for(let j=0;j<5;j++){
      const lit=Math.min(1,Math.max(0,score-j))
      const dx=(j-2)*(wide?179:125)
      const base=(wide?5:-45)-Math.abs(j-2)*(wide?19:47)-24*lit
      const rise=(1-lit)*95
      prop('window',dx,base,wide?168:124,203,.55+.45*lit)
      prop(people[j],dx,base+rise,110,159,lit,.04*Math.sin(s.t*4+j),j>2)
      if(j===2)prop('book',dx,base-23+rise,77,69,lit)
      prop('balcony',dx,base+38,wide?183:141,87)
      for(const side of [-1,1]){
       prop('flower',dx+side*(wide?59:42),base+20+exit*96,56+exit*36,55+exit*36,lit,side*(.18+exit*1.2))
      }
     }
     if(hit)prop('flower',s.pick*211*(1-flight)+(sparks-3)*(wide?179:125)*flight,258*(1-flight)-beat*148,122,124,1,flight*5)
    }else{
     prop('window',0,-25,195,198)
     prop('cast:maestro',0,-20,131,174)
     prop('book',0,-44,84,65)
     prop('balcony',0,22,202,102)
    }
   }else if(setup.id===26){
    land(26,0)
    const lift=setup.finale?Math.min(1,score*.12+exit*.65):0
    land(26,98,lift)
    for(let j=0;j<14;j++){
     const u=(s.travel*.039+j/14)%1,q=u*u,side=j%2?1:-1
     const dx=side*(237+q*817),dy=46+q*541+292*lift
     const a=Math.min(1,u*8,(1-u)*7)
     prop('crystal',dx,dy,182+q*210,202+q*279,a*(1-lift),side*.28)
     prop('pine',dx,dy-242,154+q*277,291+q*357,a*lift)
    }
    if(!setup.finale)prop('cast:mundano',0,11,174,217)
    for(let j=0;j<5;j++){
     const gust=Math.min(1,Math.max(0,score-j))
     const side=j<2?-1:1
     const dx=(j-2)*(wide?156:105)+side*gust*119
     const base=(wide?22:-71)-Math.abs(j-2)*29-244*gust+14*Math.sin(s.t*3+j)
     prop('crystal',dx,base,137,163,1-gust,(j-2)*.19+side*gust*1.8)
     prop('cloud',dx,base+226,201,151,gust*(1-exit))
    }
    if(hit)for(let j=0;j<6;j++){
     const dx=s.pick*209*(1-flight)+(sparks-3)*(wide?156:105)*flight
     prop('gust',dx+96*beat*Math.cos(j+flight*4),255-402*flight+22*j,105,97,beat,flight*3+j)
    }
   }else if(setup.id===27){
    land(27,0)
    const calm=setup.finale?Math.min(1,score*.14+.5*exit):0
    c.fillStyle='rgba(42,42,107,'+(.55-.33*calm)+')';c.fillRect(L,T,FW,FH)
    const gust=Math.sin(s.t*2.31)
    for(let side of [-1,1])for(let j=0;j<6;j++){
     const u=(s.travel*.027+j/6)%1,q=u*u
     prop('snow',side*(284+718*q),33+520*q,190+510*q,131+365*q,Math.min(1,u*7,(1-u)*6))
    }
    const wind=1-calm
    // One tall crystal advances from the edge of the salt flats.
    // Keep the landing signs over its shaded face.
    const near=setup.finale?1:.57
    c.save();c.filter='hue-rotate(48deg) saturate(1.6)'
    prop('crystal',-116,112,336*near,487*near,.94)
    c.restore()
    prop('art:r-salt',-75,48,207*near,312*near,.76)
    if(hit)for(const side of [-1,1])for(let j=0;j<3;j++){
     prop('gem',-117+side*flight*(149+j*61),-162+flight*288-beat*(76+46*j),63,78,1-flight,side*flight*5)
    }
    prop('cast:esperanza',wide?197:133,25,148,217,.4+calm,0,true)
    for(let j=0;j<13;j++){
     const u=(j/13+s.t*.21)%1
     const dx=(u-.5)*(FW+542)
     prop('cloud',dx,30-53*(j%5)+21*Math.sin(7*u+j),386,181,wind*(.54+.18*gust),-.17)
    }
    const dusk=c.createLinearGradient(0,y-25,0,y+354)
    dusk.addColorStop(0,'#19123e00');dusk.addColorStop(.66,'#241049b0');dusk.addColorStop(1,'#2d1b5a27')
    c.fillStyle=dusk;c.fillRect(L,y-25,FW,379)
    for(let j=0;j<5;j++){
     const plant=setup.finale?Math.min(1,Math.max(0,score-j)):0
     const pole=(j-2)*(wide?216:127)
     const dx=s.pick*213*(1-plant)+pole*plant
     const dy=(1-plant)*264+plant*(63-25*Math.abs(j-2))-Math.sin(plant*Math.PI)*168
     if(plant){
      c.save();c.translate(x+dx,y+dy)
      c.rotate(.19*wind*gust);c.scale(Math.tanh((wind*gust+calm)*3),1)
      painter.prop(c,'flag',wide?119:95,130,s.t);c.restore()
     }
    }
   }else if(setup.id===28){
    land(28,0)
    const bob=Math.sin(s.t*3)*9
    painter.pool(c,L,y-19,FW,FH,106,s.travel*11,s.t,'water',28)
    for(let j=0;j<12;j++){
     const u=(s.travel*.024+j/12)%1,q=u*u,side=j%2?1:-1
     const dx=side*(269+q*757),dy=-39+q*456
     const a=Math.min(1,u*9,6*(1-u)),k=.58+q*1.44
     prop('art:oak',dx,dy,318*k,356*k,a)
     prop('apple',dx-69*k,dy-166*k,61*k,61*k,a)
     prop('apple',dx+34*k,dy-214*k,65*k,65*k,a)
     prop('lily',dx-side*94,dy+83+9*Math.sin(s.t+j),144*k,70*k,a)
    }
    const shore=exit*94
    prop('cast:pastor',0,-21+shore,169+exit*60,212+exit*108)
    if(setup.finale){
     for(let j=0;j<5;j++){
      const seat=(j-2)*(wide?144:113)
      const hop=Math.min(1,Math.max(0,score-j))
      const leap=hit&&j===sparks-1?beat:0
      const dx=seat*hop+(j%2?-1:1)*(wide?403:292)*(1-hop)
      const feet=66+bob+shore*.66+Math.abs(j-2)*9
      prop('raft',seat,feet+46,wide?173:128,99)
      prop('sheep',dx,feet-81*(1-hop)-157*leap-92*exit*Math.abs(Math.sin(5*s.t+j)),122,108,.36+.64*hop,leap*.43,j>2)
     }
    }else prop('sheep',142,2,119,113)
   }else if(setup.id===29){
    const clear=Math.min(1,score*.14+exit*.52),sway=Math.sin(s.t*3)
    land(29,0)
    c.save();c.globalAlpha=.49*(1-clear);c.fillStyle='#160e42';c.fillRect(L,T,FW,FH);c.restore()
    prop('castle',0,-13+exit*19,233+exit*186,211+exit*114,.54+clear)
    painter.pool(c,L,y-29,FW,FH,103,s.travel*14,s.t,'water',29)
    for(const side of [-1,1]){
     const edge=side*((wide?382:229)+clear*401)
     prop('storm',edge,-62+sway*11,wide?403:260,250,1-clear,sway*.07)
     for(let i=0;i<5;i++){
      const u=(i/5+s.travel*.031)%1,q=u*u
      prop('fence',side*(215+q*661),-16+465*q,115+337*q,90+198*q,Math.min(u,1-u)*7,side*(.32+sway*.21))
     }
    }
    for(let i=0;i<5;i++){
     const lock=Math.max(0,Math.min(1,score-i)),side=i%2?-1:1
     const jump=hit&&i===sparks-1?beat:0
     const dx=(1-lock)*side*((wide?293:144)+i*23+21*Math.cos(i+s.t))
     const feet=-12+17*i+5*i*i+(1-lock)*16*Math.cos(s.t*4+i)-jump*135
     prop('boards',dx,feet,151+i*51,55+11*i,.73+.27*lock,side*(1-lock)*(.56+.3*sway))
    }
    prop('map',(wide?441:256)*Math.cos(s.t*1.46),-116+42*Math.sin(s.t*3),94,85,1-clear,s.t*2)
   }else if(setup.id===30){
    land(30,1)
    const day=Math.min(1,score*.052+exit*.87)
    land(29,0,day)
    const rise=exit*423,turns=score*Math.PI*2
    const sway=Math.sin(s.t*2.2)
    prop('cast:gigante',(wide?-367:-215)-exit*324,59+11*sway,wide?397:258,wide?367:348,1-exit,.07*sway)
    for(const side of [-1,1]){
     for(let i=0;i<4;i++){
      const u=(s.travel*.029+i/4)%1,q=u*u,k=.64+q*1.83
      const dx=side*(282+q*682),feet=-48+472*q
      prop('art:celldoor',dx,feet,k*267,k*313,(1-exit)*Math.min(1,8*u,8*(1-u)))
      prop('torch',dx-side*99*k,feet-87*k,81*k,117*k,1-exit)
     }
    }
    prop('lock',0,23-rise,wide?319:302,wide?243:311,1-exit)
    for(let i=0;i<5;i++){
     const loose=Math.min(1,Math.max(0,score-i)),side=i%2?1:-1
     const dx=(i-2)*(wide?82:66)+side*235*loose
     const bottom=23+18*Math.sin(s.t*3+i)+loose*411
     for(let j=0;j<3;j++)prop('chain',dx+side*loose*j*36,bottom-j*101,108,137,(1-loose)*.94,.14*sway+loose*1.77)
    }
    c.save();c.translate(x+beat*79*s.pick,y-(wide?92:109)+13*sway-116*exit)
    c.rotate(turns-.68);c.shadowColor='#ffb411';c.shadowBlur=38+beat*39
    c.translate(0,75+beat*29)
    painter.prop(c,'bigKey',184+beat*79,174+beat*64,s.t);c.restore()
   }else if(setup.id===31){
    land(31,3)
    const focus=score/5,zoom=116+188*focus+exit*122
    const drift=22*Math.cos(s.t*1.31)*(1-focus)
    const r=(wide?256:235)+exit*486+beat*18
    const sky=c.createRadialGradient(x,y-49,r*.76,x,y-49,r*1.24)
    sky.addColorStop(0,'#d4faff00');sky.addColorStop(.42,'#ffffea70')
    sky.addColorStop(.57,'#07244dbc');sky.addColorStop(1,'#071639ba')
    c.fillStyle=sky;c.fillRect(L,T,FW,FH)
    c.save();c.shadowColor='#fffdb3';c.shadowBlur=32+beat*44
    prop('city',drift,-35+47*focus+exit*54,zoom*1.22,zoom,.5+focus)
    c.restore()
    for(const side of [-1,1]){
     prop('cloud',side*(44+focus*211+exit*209)+drift,-24+13*Math.sin(s.t*2+side),214+focus*86,161,.94-exit*.9)
     for(let i=0;i<5;i++){
      const u=(s.travel*.026+i/5)%1,q=u*u
      const dx=side*(233+q*775),feet=53+389*q
      prop(i%2?'pine':'snow',dx,feet,177+q*412,232+q*476,Math.min(1,8*u,6*(1-u)))
     }
     const bank=side*((wide?362:211)+exit*177)
     prop('shepherd',bank,29,161,223,1-exit,0,side===1)
     prop('scope',bank-side*68,42,125,158,1-exit,side*(.17*beat-.13),side===1)
    }
    for(let j=0;j<5;j++){
     const lit=Math.min(1,Math.max(0,score-j))
     if(lit>0)prop('star',(j-2)*(wide?71:54),-117-13*(2-Math.abs(j-2))-exit*165,58,58,lit,lit*6.28)
    }
   }else if(setup.id===32){
    land(32,0)
    const sunset=c.createLinearGradient(0,y-144,0,y+489)
    sunset.addColorStop(0,'#47234720');sunset.addColorStop(.36,'#783043bb');sunset.addColorStop(1,'#130d25')
    c.fillStyle=sunset;c.fillRect(L,T,FW,FH)
    for(let j=0;j<12;j++){
     const u=(s.travel*.032+j/12)%1,q=u*u,side=j%2?1:-1
     const dx=side*(232+q*731),floor=94+508*q,scale=.44+q*1.17
     prop('art:redrock',dx,floor,429*scale,625*scale,Math.min(1,8*u,9*(1-u)),side*(.17-q*.31))
     const f=(s.t*.69+j*.34)%1
     prop('rock',side*(196+q*365),-134+f*f*735,65*scale,76*scale,.71*Math.sin(f*Math.PI),f*6)
    }
    prop('cast:vigilante',0,-47+exit*35,166+exit*94,211+exit*89)
    if(setup.finale)for(let j=0;j<5;j++){
     const done=Math.min(1,Math.max(0,score-j)),dx=(j-2)*(wide?144:111)
     const strike=hit&&j===sparks-1?beat:0
     const level=97+14*Math.abs(j-2)-36*done+44*strike
     prop('art:redrock',dx,level,wide?187:136,176,.78+done*.22)
     prop('flag',dx,level-(wide?142:99),114,115,done,strike*.49+.11*Math.sin(s.t*4+j))
     const fall=1-done
     prop('stone',dx+51*fall,level+79+fall*347,134,119,.84*fall,fall*7)
     prop('dove',dx*(1+exit*.39)+s.pick*strike*88,-91-116*strike-142*exit+19*Math.sin(s.t*6+j),104,89,done,.15*strike,j>2)
    }
   }else if(setup.id===33){
    const dawn=score*.065+exit*.65
    land(33,0);land(31,0,dawn)
    const mist=c.createLinearGradient(0,y-201,0,y+309)
    mist.addColorStop(0,'#10122937');mist.addColorStop(.56,'#6c93c87d');mist.addColorStop(1,'#09192de0')
    c.save();c.globalAlpha=1-dawn;c.fillStyle=mist;c.fillRect(L,T,FW,FH);c.restore()
    prop('moon',93,-152,137,138,1-dawn)
    for(let i=0;i<12;i++){
     const side=i%2?1:-1,u=(i/12+s.travel*.021)%1,q=u*u,k=.58+q*1.55
     const dx=side*(254+q*832),feet=32+q*495
     const a=Math.min(1,8*u,8*(1-u))
     prop('pine',dx,feet,284*k,416*k,a)
     prop('grave',dx-side*62*k,feet+14,132*k,126*k,a)
     prop('firefly',dx-side*107*k,feet-26+46*Math.sin(s.t*3+i),42*k,47*k,a)
    }
    prop('cast:conocimiento',0,-11,166,226)
    for(const side of [-1,1]){
     const meet=side*((wide?329:212)-exit*81)
     prop('neighbor',meet,53,141,179,.59+dawn,0,side>0)
    }
    if(setup.finale)for(let i=0;i<5;i++){
     const lit=Math.min(1,Math.max(0,score-i))
     const up=hit&&i===sparks-1?beat:0
     const dx=(i-2)*(wide?136:103)+16*Math.sin(s.t*2+i)
     const feet=81+15*Math.cos(s.t*3+i)-lit*95-exit*(116+42*(i%2))
     c.save();c.shadowColor='#ffb725';c.shadowBlur=29*lit+21*up
     prop('lamp',dx,feet,97,139,.26+lit,.11*Math.cos(s.t+i))
     if(up>0)prop('star',dx+(s.pick*184-dx)*(1-flight),feet+252*(1-flight)-99*up,125,115,up,flight*6)
     c.restore()
    }
   }else if(setup.id===34){
    land(34,0)
    for(let i=0;i<12;i++){
     const side=i%2?1:-1,u=(i/12+s.travel*.024)%1,k=.48+u*u*1.93
     const dx=side*(278+u*u*794),feet=72+u*u*383,a=Math.min(1,8*u,7*(1-u))
     prop('art:redrock',dx,feet,299*k,411*k,a,side*.09,side<0)
     prop('boulder',dx-side*64*k,feet+23,133*k,136*k,a)
    }
    const rescue=setup.finale?Math.min(1,score/5):0
    const lift=47*Math.sin(exit*Math.PI),cx=wide?191:134
    prop('cast:esperanza',-cx,54-lift,134+61*exit,193+92*exit,1,0,true)
    if(setup.finale){
     prop('cast:resplandeciente',cx,-42+94*rescue+12*Math.sin(s.t*3),173+54*rescue,196+53*rescue,.55+.45*rescue)
     prop('net',-cx,79+125*exit,203,201,1-rescue*.72-exit,-.2-rescue)
     for(let i=0;i<5;i++){
      const loose=Math.min(1,Math.max(0,score-i)),cut=hit&&i===sparks-1?beat:0
      const dx=-cx+(i-2)*37,fall=309*loose*loose
      prop('scarletRope',dx+cut*87,-178+fall,49,246,1-loose,(i-2)*.09+loose*2)
      prop('star',dx+(cx-dx)*(1-loose),-63-69*cut,89,89,cut,cut*4)
      prop('dove',dx+(i-2)*67*loose,-81-121*cut-168*exit+Math.sin(s.t*4+i)*18,87,73,loose,cut*.42,i<2)
     }
    }else prop('dove',cx,-76+Math.sin(s.t*5)*29,118,104)
   }else if(setup.id===35){
    const dawn=Math.min(1,.105*score+.6*exit)
    land(35,0);land(36,0,dawn)
    prop('moon',-106,-117-74*dawn,158,158,1-dawn)
    for(let i=0;i<12;i++){
     const u=(s.travel*.018+i/12)%1,q=u*u,k=.56+1.62*q
     const side=i%2?1:-1,dx=side*(254+q*807),feet=27+q*422
     const a=Math.min(1,9*u,8*(1-u))
     prop('art:r-nighttree',dx,feet,263*k,467*k,a*(1-dawn),0,side<0)
     prop('art:r-goldtree',dx,feet,263*k,467*k,a*dawn,0,side<0)
     prop('art:mushroom',dx-side*75*k,feet+18,121*k,134*k,a)
     prop('firefly',dx-side*101*k,feet-113+51*Math.sin(i+s.t*3),41*k,42*k,a)
    }
    prop('cast:esperanza',0,-48+exit*97,139+77*exit,164+96*exit)
    if(setup.finale)for(let i=0;i<5;i++){
     const done=Math.max(0,Math.min(1,score-i)),strike=i===sparks-1?beat:0
     const dx=(i-2)*(wide?163:119),base=111+Math.abs(i-2)*16
     const dy=base-97-done*(171+exit*65)-strike*93+done*16*Math.cos(s.t*6+i)
     prop('bell',dx,base,106,108,1-exit,.72*strike*(i%2?1:-1))
     prop('art:owlred'+(done&&Math.sin(s.t*17+i)>0?'2':'1'),dx*(1+exit*.17)+strike*31,dy,111+done*13,106+done*21,1,.2*strike,i<2)
    }
   }else if(setup.id===36){
    land(36,0)
    const rise=score*36+exit*157
    const reach=wide?342:223
    for(let j=0;j<10;j++){
     const u=(s.travel*.024+j/10)%1,q=u*u,side=j%2?1:-1
     const dx=side*(248+q*852),level=-29+q*382+rise*.4
     const k=.61+q*1.57,a=Math.min(1,9*u,8*(1-u))
     prop('art:treetop',dx,level,397*k,362*k,a)
     prop('art:r-vine',dx-side*56*k,level+118*k,165*k,413*k,a,.17*Math.sin(j+s.t))
     prop('flower',dx-side*51*k,level+94*k,99*k,109*k,a)
    }
    prop('cast:descuidado',-reach,49+rise,153,199,1-exit,-.91)
    prop('vine',-reach,90+rise,219,189,1-exit)
    if(setup.finale)for(let j=0;j<5;j++){
     const ripe=Math.min(1,Math.max(0,score-j)),leap=j===sparks-1?beat:0
     const dx=(j-2)*(wide?151:108),top=(wide?-126:-235)+27*Math.sin(3*j+s.t)+rise*.4
     prop('art:r-vine',dx,top,114,289,.91,.14*Math.sin(s.t+j))
     prop('grape',dx,top+75-58*leap,73+55*ripe,83+77*ripe,.37+.63*ripe,leap*.5)
     prop('leaves',dx+47+leap*90,top+37+leap*182,81,96,ripe,leap*5)
    }
   }else if(setup.id===37){
    land(37,0)
    painter.pool(c,L,y-12,FW,FH,96,s.travel*9,s.t,'water',37)
    const breeze=Math.sin(s.t*2)
    for(let i=0;i<10;i++){
     const u=(s.travel*.019+i/10)%1,q=u*u,side=i%2?1:-1
     const k=.66+q*1.45,dx=(273+771*q+score*17+beat*108)*side,feet=q*453
     const a=Math.min(1,u*7,(1-u)*9)
     prop('art:r-goldtree',dx,feet,267*k,343*k,a,.03*breeze)
     prop('art:tulips',dx-side*51*k,feet+46,213*k,145*k,a)
     prop('lily',dx-side*112*k,feet+146,114*k,93*k,a)
    }
    const lift=score*19+exit*44
    prop('cast:vecino',0,23-lift,163,193)
    prop('art:lilypad',0,56-lift,186,88)
    if(setup.finale)for(let i=0;i<5;i++){
     const grow=Math.min(1,Math.max(0,score-i)),rain=i===sparks-1?beat:0
     const dx=(i-2)*(wide?147:119),base=112-21*Math.abs(i-2)+breeze*6
     const height=58+122*grow+70*exit
     prop('art:lilypad',dx,base+27,151,74)
     prop(i%2?'sunflower':'art:jungleflower',dx,base,height,height,1,.06*Math.sin(i+s.t)+rain*.22)
     if(rain>0)for(let j=-2;j<=2;j++)prop('art:r-drop',dx+39*j*rain,base-height-117*rain+19*Math.abs(j),37,52,rain,.27*j)
     prop('art:butterfly'+(Math.sin(18*s.t+i)>0?'1':'2'),dx+31*Math.cos(s.t*2+i),base-height-55*rain-76*exit+12*Math.sin(s.t*4+i),82,78,grow,.22*breeze,i<2)
    }
   }else if(setup.id===38){
    land(38,0)
    const dawn=score*.12+exit*.4
    const city=178+score*25+exit*173
    prop('art:r-city',0,24+exit*133,city*1.16,city,.38+.62*dawn)
    painter.pool(c,L,y+9,FW,FH,117,s.travel*15,s.t,'water',38)
    for(let i=0;i<8;i++){
     const u=(s.travel*.025+i/8)%1,side=i%2?1:-1,q=u*u,k=.66+1.83*q
     const dx=side*(209+q*769+138*dawn),feet=91+451*q
     const a=Math.min(1,u*9,8*(1-u))
     prop('art:r-bigwave',dx,feet,337*k,341*k,a*(1-dawn),.07*Math.sin(s.t*3+i),side>0)
     prop('buoy',dx-side*79,feet+16*Math.sin(s.t*4+i),72*k,104*k,a)
     prop('lamp',dx-side*79,feet-81*k+16*Math.sin(s.t*4+i),99*k,87*k,a*dawn)
    }
    const heave=16*Math.sin(s.t*4)*(1-dawn)
    prop('art:wave-front',0,141+heave+169*dawn,914,261,(1-dawn)*.74)
    if(setup.finale)for(let i=0;i<5;i++){
     const clear=Math.min(1,Math.max(0,score-i)),dx=(i-2)*(wide?142:108)
     const leap=hit&&i===sparks-1?beat:0
     prop('dock',dx,142-127*clear+heave-61*leap,161,127,clear)
     prop('lamp',dx,64-119*clear+heave-117*leap,86,89,clear)
    }
   }else if(setup.id===39){
    land(39,0)
    const sunrise=score*.11+exit*.45
    const size=348+162*sunrise+184*exit
    prop('city',0,39+exit*148,size*1.2,size,.76+sunrise)
    // Pass between paired towers. The last landings draw the two
    // halves of the gate aside, leaving the procession in full view.
    for(let i=0;i<3;i++){
     const u=(s.travel*.013+i/3)%1,q=u*u,k=.62+1.73*q
     const alpha=Math.min(1,9*u,7*(1-u))
     for(const side of [-1,1]){
      const dx=side*(267+q*862+exit*172),base=40+q*427
      prop('castle',dx,base,291*k,361*k,alpha,0,side<0)
      prop('flag',dx,base-297*k,98*k,127*k,alpha,.13*Math.sin(s.t*4+i),side<0)
     }
    }
    const shade=c.createLinearGradient(0,y-120,0,y+350)
    shade.addColorStop(0,'#23134d00');shade.addColorStop(.66,'#251746b5');shade.addColorStop(1,'#2218403d')
    c.fillStyle=shade;c.fillRect(L,y-120,FW,472)
    const door=272+172*exit,open=Math.min(1,score*.18+exit)
    prop('art:gateopen',0,75+exit*68,door,door,open)
    for(const side of [-1,1]){
     const slide=side*door*open*.46
     c.save();c.beginPath();c.rect(x+slide,y-door,side*door*.52,door+182);c.clip()
     prop('art:doorgold',slide,75+exit*68,door,door,1-open)
     c.restore()
    }
    if(setup.finale){
     const near=wide?259:185
     for(const side of [-1,1]){
      const jump=beat*78
      prop('cast:resplandeciente',side*near,65-jump+exit*57,163+exit*48,212+exit*66,1,0,side>0)
      prop(side<0?'cast:esperanza':'cast:fiel',side*(near+112),144-jump,139,207,exit,0,side>0)
     }
     prop('king',0,102+exit*47-84*beat,182+89*exit,237+103*exit,exit)
     for(let i=0;i<5;i++){
      const got=Math.min(1,Math.max(0,score-i)),lift=hit&&i===sparks-1?beat:0
      const dx=(i-2)*(wide?133:103),top=(wide?-113:-225)+26*Math.abs(i-2)
      prop('crown',dx*got+s.pick*(1-got)*208,top*got+175*(1-got)-107*lift,95+53*lift,99+58*lift,got,lift*.46)
     }
     if(exit)for(let j=0;j<28;j++){
      const u=(j*.38197+age*.61)%1
      prop(j%2?'star':'coin',(j%2?1:-1)*(119+(j*127)%439),u*948-358,43,44,Math.min(exit,u*8,6*(1-u)),s.t*4+j)
     }
    }
   }
  }else if(mist&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.18):0
   const hit=setup.finale&&finishRun>=0&&s.phase==='hit'&&s.right
   const flash=hit?portalEase(age/.41):1
   const morning=Math.min(1,(sparks-1+flash)*.15+exit*.55)
   const x=W/2,y=portalEye+32,wide=width>height
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,20,0,-s.x*70,.6)
   if(morning){c.globalAlpha=morning;painter.back(c,FW,FH,14,4,-s.x*70,.6);c.globalAlpha=1}
   c.fillStyle='rgba(13,16,47,'+(.48-.44*morning)+')';c.fillRect(0,0,FW,FH);c.restore()
   for(let j=0;j<16;j++){
    const u=(s.travel*.022+j/16)%1,q=u*u,w=138+q*330
    const dx=228+q*800
    if(dx-w/2>FW/2)continue
    c.save();c.translate(x+(j%2?1:-1)*dx,y+463*q)
    c.globalAlpha=Math.min(1,u*9,7*(1-u))
    painter.prop(c,morning>j/19?'pine':'art:r-nighttree',w,1.65*w,s.t);c.restore()
   }
   c.save();c.translate(x+(wide?410:166)*(1-morning),y+88+exit*84)
   const size=110+morning*162
   if(setup.finale)painter.prop(c,'cast:guardia',size,size,s.t)
   else painter.prop(c,'lamp',116,116,s.t)
   c.restore()
   for(let j=0;j<5;j++){
    const a=(j-2)*.56
    const lit=setup.finale?Math.min(1,Math.max(0,sparks-j-1+flash)):0
    c.save();c.translate(x+Math.sin(a)*(wide?532:307),y+(wide?39:-85)-Math.cos(a)*(wide?79:141)+Math.sin(s.t*2+j)*8)
    c.globalAlpha=.57+.43*lit
    if(lit){c.shadowColor='#ffdd5b';c.shadowBlur=22*lit}
    painter.prop(c,lit?'lamp':'darkLamp',68+lit*31,78+lit*31,s.t);c.restore()
   }
   for(const side of [-1,1]){
    c.save();c.translate(x+side*(137+morning*538+Math.sin(s.t*1.45)*41),y+88)
    c.globalAlpha=(1-morning)*.79
    painter.prop(c,'cloud',340,208,s.t);c.restore()
   }
  }else if(valley&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.18):0
   const counter=setup.finale&&s.phase==='hit'&&s.right&&finishRun>=0
   const f=counter?portalEase(age/.41):0,kick=counter?Math.sin(f*Math.PI):0
   const green=setup.finale?Math.min(1,(sparks-(counter?1-f:0))*.14+exit):0
   const x=W/2,y=portalEye+75
   c.save();c.translate(L,T);painter.back(c,FW,FH,19,2,-s.x*62,.5)
   if(green){c.globalAlpha=green;painter.back(c,FW,FH,26,98,-s.x*62,.6);c.globalAlpha=1}
   c.fillStyle='rgba(51,8,42,'+(.49-.41*green)+')';c.fillRect(0,0,FW,FH);c.restore()
   const a=s.t*(main.stats?.enemySlow??1)
   if(setup.finale){
    const w=(286+portalEase((turn+1)/10)*196)*(1-.67*exit-.11*kick)
    c.save();c.translate(x+Math.sin(a*1.7)*84,y+Math.cos(3*a)*33-252*exit-38*kick)
    c.rotate(.13*kick-.32*exit);c.globalAlpha=1-exit
    painter.prop(c,'apollyon',w,w*.86,s.t);c.restore()
   }else{
    c.save();c.translate(x,y)
    painter.prop(c,'crest',172,182,s.t);c.restore()
   }
   for(let j=0;j<16;j++){
    const side=j%2?-1:1,u=(s.travel*.028+j/16)%1,q=u*u
    const dx=185+q*685,w=94+q*244
    if(dx-w/2>FW/2)continue
    c.save();c.translate(x+side*dx,y+515*q+86*Math.sin(j*4.1))
    c.globalAlpha=Math.min(1,u*8,7*(1-u))
    painter.prop(c,green>j/16+.02?'flower':j%4<2?'fire':'art:redrock',w,w,s.t);c.restore()
   }
   if(counter){
    const px=x+s.pick*215*(1-f),py=y+213*(1-f)-f*97
    c.save();c.translate(px,py);c.rotate(f*6.28)
    c.shadowColor='#fff3ae';c.shadowBlur=25
    painter.prop(c,'star',137,137,s.t);c.restore()
   }
  }else if(palace&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.18):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.42):0)
   const x=W/2,y=portalEye+102
   c.save();c.translate(L,T)
   painter.back(c,FW,FH*1.6,18,2,-s.x*56,1-score*.16)
   c.fillStyle='rgba(44,12,57,'+(.5-.18*score/5)+')';c.fillRect(0,0,FW,FH)
   if(exit){
    c.globalAlpha=exit;painter.back(c,FW,FH,14,4,0,.8)
   }
   c.restore()
   // Ascend with each answer. The gallery passes below the lift.
   const floors=['helm','shield','boot','chest']
   for(const side of [-1,1]){
    for(let j=0;j<6;j++){
     const f=(j/6+s.travel*.012+score*.047)%1
     const dx=side*(FW>1100?476:261),dy=T-40+f*(FH+290)
     c.save();c.translate(x+dx,dy+exit*FH)
     painter.prop(c,'art:r-windowbig',210,266,s.t)
     painter.prop(c,floors[(j+(side===1?2:0))%4],107,107,s.t);c.restore()
    }
   }
   c.save();c.translate(x,y+exit*132)
   const r=112+score*26+exit*172
   const beam=c.createRadialGradient(0,-108,0,0,-108,r)
   beam.addColorStop(0,'#fffef1');beam.addColorStop(.38,'#ffd46cbe');beam.addColorStop(1,'#f7852500')
   c.fillStyle=beam;c.fillRect(-r,-108-r,r*2,r*2)
   painter.prop(c,'arch',290+score*25,363+score*31,s.t)
   if(setup.finale)painter.prop(c,'cast:discrecion',132+exit*88,190+exit*100,s.t)
   c.restore()
  }else if(lions&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.16):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.42):0)
   const x=W/2,y=portalEye+68
   c.save();c.translate(L,T);painter.back(c,FW,FH,17,4,-s.x*58,.56)
   c.fillStyle='rgba(10,10,45,'+(.51-.41*exit)+')';c.fillRect(0,0,FW,FH);c.restore()
   c.save();c.translate(x,y+exit*165)
   const w=197+score*31+exit*273
   painter.prop(c,'art:r-castle',w,w*.8,s.t)
   const r=87+score*32+exit*154
   const ray=c.createRadialGradient(0,-44,0,0,-44,r)
   ray.addColorStop(0,'#fffbea');ray.addColorStop(.36,'#ffbb68d9');ray.addColorStop(1,'#ffbd5200')
   c.fillStyle=ray;c.fillRect(-r,-44-r,2*r,2*r)
   c.translate(0,59);painter.prop(c,'cast:vigilante',w*.38,w*.54,s.t);c.restore()
   for(const side of [-1,1]){
    const paw=.5+.5*Math.sin(s.t*2.6*(main.stats?.enemySlow??1)+side*1.7)
    const reach=109*paw*(1-exit)
    c.save();c.translate(x+side*(339-reach+exit*328),y+21+paw*36);c.scale(side,1)
    for(let j=0;j<6;j++){
     c.save();c.translate(33+j*(42+7*paw),-75+(1-paw)*41*Math.sin(j*.63))
     c.rotate(1.57);painter.prop(c,'chain',56,72,s.t);c.restore()
    }
    c.rotate(-.08*paw);painter.prop(c,'lion',215,234,s.t);c.restore()
    for(let j=0;j<5;j++){
     const f=(s.travel*.024+j/5)%1,q=f*f
     if(185+q*745>FW/2+75)continue
     c.save();c.translate(x+side*(185+q*745),y+85+q*536)
     c.globalAlpha=Math.min(1,f*7,5*(1-f))
     painter.prop(c,'lamp',55+q*109,77+q*206,s.t);c.restore()
    }
   }
  }else if(grim&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.19):0
   const hit=s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?Math.sin(Math.PI*Math.min(1,age/.44)):0
   const x=W/2,y=portalEye+82
   c.save();c.translate(L,T);painter.back(c,FW,FH,16,3,-s.x*68,.46)
   c.fillStyle='rgba(33,17,51,'+(.43-.3*exit)+')';c.fillRect(0,0,FW,FH);c.restore()
   // Each impact on the knight's shield pushes Grim higher up the pass.
   const approach=setup.finale?portalEase((turn+1)/10):.15
   const h=(197+approach*232-24*sparks-33*hit)*(1-.87*exit)
   c.save();c.translate(x+81+exit*178+hit*24,y+18*Math.cos(s.t*1.7)-exit*94)
   c.rotate(.12*hit+.24*exit);c.globalAlpha=1-exit*.86
   painter.prop(c,'maul',h,h,s.t);c.restore()
   c.save();c.translate(x-143+exit*98,y+52+exit*85)
   painter.prop(c,'guard',147+exit*45,187+exit*70,s.t)
   c.translate(47+hit*23,-16);c.rotate(.24*hit)
   const r=56+sparks*17+hit*79
   const flash=c.createRadialGradient(0,-43,0,0,-43,r)
   flash.addColorStop(0,'#fffbe2');flash.addColorStop(.45,'#ffbe49bb');flash.addColorStop(1,'#ff761a00')
   c.fillStyle=flash;c.fillRect(-r,-43-r,2*r,2*r)
   painter.prop(c,'shield',78+hit*54,102+hit*42,s.t);c.restore()
   for(let i=0;i<16;i++){
    const f=(s.travel*.04+i/16)%1,q=f*f,side=i%2?-1:1
    const dx=192+q*755,w=76+q*275
    if(dx-w/2>FW/2)continue
    c.save();c.translate(x+side*dx,y+411*q+64*Math.sin(i*3.7))
    c.globalAlpha=Math.min(1,f*6,(1-f)*9)*(1-exit)
    painter.prop(c,i%3?'boulder':'fire',w,w,s.t);c.restore()
   }
  }else if(arbor&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.18):0
   const dawn=setup.finale?(sparks-(s.phase==='hit'&&s.right&&finishRun>=0?1-portalEase(age/.42):0))/5:.26
   const x=W/2,y=portalEye+63
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,15,4,Math.sin(s.t*.24)*148,.26)
   c.fillStyle='rgba(26,13,61,'+(.74-.57*dawn)+')';c.fillRect(0,0,FW,FH);c.restore()
   for(let j=0;j<12;j++){
    const f=(s.travel*.029+j/12)%1,q=f*f,side=j%2?1:-1
    const dx=145+q*820,w=125+q*635
    if(dx-w/2>FW/2)continue
    c.save();c.translate(x+side*dx,y+q*658)
    c.globalAlpha=Math.min(1,f*7,8*(1-f))
    painter.prop(c,j%3?'art:r-nighttree':'pine',w,w*1.7,s.t);c.restore()
   }
   c.save();c.translate(x,y+exit*132)
   const r=101+215*dawn+exit*64,ray=c.createRadialGradient(0,-108,0,0,-108,r)
   ray.addColorStop(0,'#fffed6');ray.addColorStop(.45,'#ffb34aaf');ray.addColorStop(1,'#ffdd8300')
   c.fillStyle=ray;c.fillRect(-r,-108-r,r*2,r*2)
   if(setup.finale){
    c.save();c.globalAlpha=Math.min(1,dawn*2)
    painter.prop(c,'cast:resplandeciente',140+dawn*92,150+dawn*105,s.t)
    c.restore()
   }
   c.translate(165*Math.sin(s.t*1.6)*(1-exit),-142+40*Math.cos(s.t*3.2)+exit*148)
   c.scale(Math.cos(s.t*1.6)<0?-1:1,1)
   painter.prop(c,'dove',132,119,s.t)
   if(setup.finale){
    c.translate(0,44+exit*56);c.rotate(.2*Math.sin(s.t*4))
    painter.prop(c,'paper',60+dawn*51+exit*121,65+exit*130,s.t)
   }
   c.restore()
  }else if(peak&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.2):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   const x=W/2,y=portalEye+38
   c.save();c.translate(L,T)
   painter.back(c,FW,FH*1.26,14,4,-s.x*56,.12+score*.17)
   c.fillStyle='rgba(23,39,82,'+(.42-.35*exit)+')';c.fillRect(0,0,FW,FH);c.restore()
   // Climb through cloud banks. The refuge is on the last ledge.
   if(setup.finale){
    const size=100+score*32+exit*340
    c.save();c.translate(x,y+exit*186);c.globalAlpha=Math.min(1,score*.4)
    painter.prop(c,'art:r-hillflag',size*1.9,size,s.t)
    c.translate(0,-size*.31);painter.prop(c,'house',size,size*.8,s.t);c.restore()
   }
   for(let j=0;j<14;j++){
    const side=j%2?1:-1,f=(j/14+s.travel*.034+exit*.17)%1,q=f*f
    const dx=146+q*585+52*Math.sin(j*4.1+s.t+side),w=151+q*476
    if(dx-w/2>FW/2)continue
    c.save();c.translate(x+side*dx,y+q*555+64*Math.sin(3*j)+score*21)
    c.globalAlpha=Math.min(.86,f*7,6*(1-f))
    painter.prop(c,j%4===0?'art:r-hillflag':'cloud',w,w*.61,s.t);c.restore()
   }
  }else if(hollow&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.19):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   const x=W/2,y=portalEye+86
   c.save();c.translate(L,T);painter.back(c,FW,FH,13,3,Math.sin(s.t*.3)*94,.39)
   c.fillStyle='rgba(13,12,52,'+(.6-.38*exit)+')';c.fillRect(0,0,FW,FH);c.restore()
   c.save();c.translate(x,y);painter.prop(c,'art:r-moongate',222+score*25,363,s.t)
   c.translate(0,-139)
   const fog=c.createRadialGradient(0,0,3,0,0,134+score*52)
   fog.addColorStop(0,'#97fff6');fog.addColorStop(1,'#267bec00')
   c.globalCompositeOperation='lighter';c.fillStyle=fog;c.fillRect(-410,-410,820,820);c.restore()
   if(setup.finale){
    c.save();c.translate(x+44*Math.sin(2*s.t),y+exit*103)
    painter.prop(c,'cast:chico',100+exit*67,140+exit*98,s.t);c.restore()
   }
   for(let i=0;i<5;i++){
    const f=setup.finale?Math.max(0,Math.min(1,score-i)):.27
    const bx=x+(i-2)*137,by=T-8,h=portalEye-T-(i===2?233:154)+Math.sin(i*2)*34
    c.save();c.translate(bx,by);c.rotate(Math.sin(s.t*1.66+i*.4)*.21)
    c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.lineWidth=4;c.strokeStyle='#ccb988';c.stroke()
    c.translate(0,h)
    const r=62+116*f
    const glow=c.createRadialGradient(0,25,0,0,25,r)
    glow.addColorStop(0,'#ffffdb');glow.addColorStop(.33,'#ffb03fad');glow.addColorStop(1,'#ff910000')
    c.globalAlpha=f;c.fillStyle=glow;c.fillRect(-r,25-r,r*2,r*2)
    c.globalAlpha=.46+.54*f;c.translate(0,98)
    painter.prop(c,'lamp',86+f*41,117+f*34,s.t);c.restore()
   }
   for(let j=0;j<18;j++){
    const f=(j*.32+s.travel*.026)%1,side=j%2?1:-1
    c.save();c.translate(x+side*(116+451*f+74*Math.sin(j+s.t)),y+f*498+85*Math.sin(j*5+s.t))
    c.globalAlpha=Math.min(1,f*7,(1-f)*6);painter.prop(c,'art:r-firefly',33+47*f,65,s.t);c.restore()
   }
  }else if(hill&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.16):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   const x=W/2,y=portalEye+74,clear=score/5
   c.save();c.translate(L,T);painter.back(c,FW,FH,12,setup.finale?4:1,Math.sin(s.t*.22)*133,.7*clear)
   c.fillStyle='rgba(46,32,85,'+(.57-.46*clear)+')';c.fillRect(0,0,FW,FH);c.restore()
   const sun=c.createRadialGradient(x,y-80,2,x,y-80,147+clear*422)
   sun.addColorStop(0,'#fffbe9');sun.addColorStop(.47,'#ffed989a');sun.addColorStop(1,'#ffe39900')
   c.fillStyle=sun;c.fillRect(L,T,FW,FH)
   c.save();c.translate(x,y);painter.prop(c,'cross',135+122*clear,218+180*clear,s.t);c.restore()
   for(let j=0;j<7;j++){
    const f=(s.travel*.03+j/7)%1,u=f*f
    c.save();c.translate(x+(j%2?1:-1)*(135+u*570),y+u*622)
    c.globalAlpha=Math.min(f*8,1,(1-f)*5)*.8
    painter.prop(c,'dove',80+u*92,99,s.t)
    c.restore()
   }
   if(setup.finale&&score>0){
    for(let j=0;j<3;j++){
     const rise=portalEase(Math.max(0,Math.min(score-j,1))),side=[-1,1,0][j]
     if(!rise)continue
     c.save();c.globalAlpha=rise;c.translate(x+side*(204+38*exit),y+125-rise*104+side*53+14*Math.sin(2*s.t+j))
     if(side>0)c.scale(-1,1)
     painter.prop(c,'cast:resplandeciente',166+75*exit,184+90*exit,s.t)
     const gift=portalEase(Math.max(0,Math.min(score-3,1)))
     c.translate(0,58+14*exit)
     c.globalAlpha=gift
     painter.prop(c,['robe','paper','star'][j],88+29*exit,88+29*exit,s.t);c.restore()
    }
   }
  }else if(rampart&&painter){
   const exit=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/1.17):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   const x=W/2,y=portalEye+98
   c.save();c.translate(L,T);painter.back(c,FW,FH,11,0,Math.sin(s.t*.3)*156,.36)
   c.fillStyle='rgba(28,22,74,'+(.56-.47*exit)+')';c.fillRect(0,0,FW,FH);c.restore()
   const size=238+score*52+exit*1360
   c.save();c.translate(x,y+exit*FH*.52)
   painter.prop(c,'art:r-castle',size,size,s.t);c.restore()
   const rushing=setup.finale&&finishRun>=0
   for(const side of [-1,1])for(let i=0;i<10;i++){
    const f=(i/10+s.travel*.031+exit*.32)%1,q=f*f
    const dx=111+q*642,h=77+q*303
    if(dx-h*.5>FW/2)continue
    c.save();c.translate(x+side*dx,y-4+q*624)
    c.globalAlpha=Math.min(1,f*12,8*(1-f))
    painter.prop(c,rushing&&i%3===0?'art:r-castle':'art:r-crackwall',h,h,s.t)
    c.restore()
   }
   c.save();c.translate(x,y+exit*630)
   painter.prop(c,'arch',size*.86,size*.77,s.t)
   c.translate(0,-size*.43);c.rotate(.43*Math.sin(s.t*8)*(s.phase==='hit'?1:.13))
   painter.prop(c,'bell',size*.28,size*.28,s.t);c.restore()
  }else if(workshop&&painter){
   const opening=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.95):0
   const score=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   const x=W/2,y=portalEye+40
   c.save();c.translate(L,T);painter.back(c,FW,FH,10,0,s.travel*17,.58-.45*opening)
   c.fillStyle='rgba(29,10,37,'+(.66-.4*opening)+')';c.fillRect(0,0,FW,FH);c.restore()
   // Five pairs of wooden shutters. Only the word opens the next pair.
   const r=124+score*40+opening*215
   const light=c.createRadialGradient(x,y-70,0,x,y-70,r)
   light.addColorStop(0,'#fff5ab');light.addColorStop(.38,'#ffb331ae');light.addColorStop(1,'#ea6c0000')
   c.fillStyle=light;c.fillRect(x-r,y-70-r,r*2,r*2)
   c.save();c.translate(x,y+opening*50);c.rotate(.065*Math.sin(s.t*3))
   painter.prop(c,'crown',174+score*27+opening*155,330,s.t);c.restore()
   for(const side of [-1,1]){
    for(let j=0;j<5;j++){
     const slide=portalEase(Math.max(0,Math.min(1,score-j)))
     c.save();c.translate(x+side*(167+slide*241+opening*180),y+46-60*j)
     painter.prop(c,'plank',336,68,s.t);c.restore()
    }
    for(let j=0;j<4;j++){
     const f=(s.travel*.035+j*.25)%1,u=230+f*f*450
     if(u>FW/2+136)continue
     c.save();c.translate(x+side*u,portalEye+90+560*f*f);c.globalAlpha=Math.min(1,f*9,6*(1-f))
     c.rotate(side*Math.cos(f*4)*.18)
     painter.prop(c,j%2?'art:r-hayrack':'basket',126+172*f,95+140*f,s.t);c.restore()
    }
   }
  }else if(bath&&painter){
   const open=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.93):0
   const lifted=sparks-(s.phase==='hit'&&s.right&&setup.finale&&finishRun>=0?1-portalEase(age/.4):0)
   c.save();c.translate(L,T);painter.back(c,FW,FH,9,0,Math.sin(s.t*.45)*92,.31)
   c.fillStyle='rgba(8,36,69,'+(.58-.43*open)+')';c.fillRect(0,0,FW,FH);c.restore()
   painter.pool(c,L,portalEye+56,FW,FH,128,Math.sin(s.t)*53,s.t,'water')
   const mid=W/2,foot=portalEye+98
   c.save();c.translate(mid,foot)
   painter.prop(c,'fountain',290+open*145,220+open*145,s.t);c.restore()
   // Ripples run out from the fountain. Each of the last words
   // opens a new spout, lifting its own flower through the spray.
   for(let j=0;j<5;j++){
    const x=mid+([0,-1,1,-2,2][j])*149
    const high=Math.min(1,Math.max(0,lifted-j))
    const y=foot-35-(j===0?96:0)-high*(180+Math.sin(s.t*4+j)*33)-open*110
    if(high>0||!j)painter.jet(c,x,foot,y,46+high*32,s.t)
    if(j||high>0){
     c.save();c.translate(x,y+14)
     painter.prop(c,'lily',100+high*50,100,s.t);c.restore()
    }
   }
   for(const side of [-1,1])for(let j=0;j<6;j++){
    const f=(s.travel*.11+j/6)%1,x=mid+side*(290+f*f*540)
    if(x<L-90||x>L+FW+90)continue
    c.save();c.translate(x,foot+f*f*570);c.globalAlpha=Math.min(1,f*6,5*(1-f))
    painter.prop(c,'lily',67+f*153,158,s.t);c.restore()
   }
  }else if(forge&&painter){
   const open=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.91):0
   const fed=setup.finale?Math.max(0,sparks-(s.phase==='hit'&&s.right?1-portalEase(age/.42):0)):0
   c.save();c.translate(L,T);painter.back(c,FW,FH,8,0,Math.sin(s.t*.42)*72,.35)
   c.fillStyle='rgba(26,12,51,'+(.61-.31*open)+')';c.fillRect(0,0,FW,FH);c.restore()
   // Water from the front, oil from the far side. The wall parts
   // during the last five answers so both streams are visible.
   const fire=W/2,foot=portalEye+116,rift=38+fed*23+open*102
   const size=(92+fed*36+open*185)*(1+.044*Math.sin(s.t*14))
   c.save();c.translate(fire,foot)
   const glow=c.createRadialGradient(0,-90,1,0,-90,size*1.6)
   glow.addColorStop(0,'#fff3ad');glow.addColorStop(.28,'#ff7917c0');glow.addColorStop(1,'#d4250700')
   c.fillStyle=glow;c.fillRect(-size*1.6,-90-size*1.6,size*3.2,size*3.2)
   painter.prop(c,'art:campfire',size,size,s.t);c.restore()
   for(const side of [-1,1]){
    for(let j=0;j<5;j++){
     const width=153+(j%2)*40,x=fire+side*(rift+width/2+4)
     c.save();c.translate(x,foot+89-j*72)
     c.globalAlpha=(1-open*.65)*.8
     painter.prop(c,'brick',width,82,s.t);c.restore()
    }
    const x=fire+side*(rift+65),y=foot-161
    c.save();c.translate(x,y);c.rotate(side*-.69+.06*Math.sin(s.t*5))
    painter.prop(c,side<0?'water':'oil',125,139,s.t);c.restore()
    for(let j=0;j<8;j++){
     const f=(j*.125+s.t*1.45)%1
     c.save();c.translate(x-side*(48+(rift+5)*f),y-55+f*f*178)
     c.globalAlpha=1-f*.63
     if(side>0)c.filter='hue-rotate(195deg) saturate(165%)'
     painter.prop(c,'droplet',19,23,s.t);c.restore()
    }
   }
   if(open){
    c.save();c.translate(fire+170*open,foot+84)
    painter.prop(c,'dove',142*open,128*open,s.t);c.restore()
   }
  }else if(toys&&painter){
   const open=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.79):0
   // One playroom, two speeds. Coins run out on the red side.
   // On the blue side the presents from the last five words stay.
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,7,0,Math.sin(s.travel*.04)*49,.4)
   const tint=c.createLinearGradient(0,0,FW,0)
   tint.addColorStop(.32,'#94152aba');tint.addColorStop(.68,'#082870b5')
   c.fillStyle=tint;c.fillRect(0,0,FW,FH);c.restore()
   const distance=setup.finale?portalEase((finishRun+1)/5):.14
   for(const side of [-1,1]){
    const fast=side<0,scale=.48+.34*distance+.49*open
    const cx=W/2+side*(174-19*open),cy=portalEye+98+74*open
    c.save();c.translate(cx,cy);c.scale(-side*scale,scale)
    painter.prop(c,'chair',186,218,s.t)
    c.translate(36,15)
    painter.prop(c,fast?'cast:pasion':'cast:paciencia',153,202,s.t);c.restore()
    for(let j=0;j<6;j++){
     const u=(s.travel*(fast?.084:.027)+j/6)%1
     const x=W/2+side*(182+u*u*FW*.56)
     if(x<L-90||x>L+FW+90)continue
     const size=36+124*u*u
     c.save();c.translate(x,portalEye+170+u*u*439-(fast?60*Math.sin(u*11):0))
     c.globalAlpha=portalEase(u*6)*(1-open)*(fast?1-sparks/5:1)
     c.rotate(fast?u*7:0)
     painter.prop(c,fast?'coin':'clock',size,size,s.t);c.restore()
    }
   }
   for(let j=0;j<sparks;j++){
    const rise=j===sparks-1&&s.phase==='hit'?portalEase(age/.38):1
    const size=(54+open*42)*rise
    c.save();c.translate(W/2+80+(j-2)*(49+open*29),portalEye+169+open*84-17*Math.sin(rise*Math.PI))
    painter.prop(c,'gift',size,size,s.t);c.restore()
   }
  }else if(shower&&painter){
   const clear=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.78):0
   const rain=setup.finale?Math.max(0,sparks-(s.phase==='hit'&&s.right?1-portalEase(age/.38):0))/5:0
   const haze=.69-rain*.45-clear*.2
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,6,0,Math.sin(s.travel*.076)*65,.7)
   c.fillStyle='rgba(37,31,49,'+haze+')';c.fillRect(0,0,FW,FH);c.restore()
   if(rain>0){
    const size=(400+clear*385)*Math.sqrt(rain)
    c.save();c.translate(W/2,portalEye+size*.52)
    c.globalAlpha=rain;painter.prop(c,'rainbow',size,size,s.t);c.restore()
   }
   // Swirls part down the middle. Keep the falling water behind
   // the words and leave an open lane through the clouds.
   for(let j=0;j<14;j++){
    const f=(j*.357+s.travel*.041)%1,side=j%2?1:-1,r=80+f*f*285
    const x=W/2+side*(128+f*f*FW*.58+rain*180)
    if(x+r<L||x-r>L+FW)continue
    c.save();c.translate(x,portalEye+130+f*240+75*Math.cos(s.t+j))
    c.globalAlpha=Math.max(0,haze)*portalEase(f*4)
    painter.prop(c,'dust',r,r,s.t);c.restore()
   }
   for(let j=0;j<9+rain*15;j++){
    const x=L+FW*((j*.618+.08)%1),y=T+FH*((s.t*(.69+j%3*.1)+j*.414)%1)
    c.save();c.translate(x,y);c.rotate(.11)
    c.globalAlpha=(.56+.35*rain)*(1-clear)
    painter.prop(c,'droplet',21+j%3*7,51,s.t);c.restore()
   }
   if(clear>0){
    c.save();c.translate(W/2,portalEye+230)
    painter.prop(c,'cast:servicial',clear*200,clear*258,s.t);c.restore()
   }
  }else if(gallery&&painter){
   const through=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.85):0
   const lit=setup.finale?Math.max(0,sparks-(s.phase==='hit'&&s.right?1-portalEase(age/.4):0)):0
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,5,0,Math.sin(s.travel*.088)*60,.75)
   c.fillStyle='rgba(29,15,65,'+(.64-lit*.08)+')';c.fillRect(0,0,FW,FH)
   c.restore()
   // The framed landscape on the workshop wall becomes a way out.
   const frameSize=150+lit*66+through*Math.max(FW,FH)*1.8
   c.save();c.translate(W/2,portalEye+frameSize*.4)
   painter.prop(c,'picture',frameSize,frameSize,s.t)
   c.restore()
   if(through){
    c.save();c.globalAlpha=portalEase(through*1.7)
    c.translate(L,T);painter.back(c,FW,FH,4,0,0,.7);c.restore()
    c.save();c.translate(W/2,portalEye+206);c.globalAlpha=through
    painter.prop(c,'cast:interprete',250*through,320*through,s.t);c.restore()
   }
   // Things the child brought through these rooms float out of their frames.
   for(let j=0;j<6;j++){
    const f=(s.travel*.05+j/6)%1,u=f*f
    const side=j%2?1:-1,x=W/2+side*(135+u*FW*.57)
    const size=44+u*188
    if(x+size<L||x-size>L+FW)continue
    c.save();c.globalAlpha=(1-through)*portalEase(f*6)
    c.translate(x,portalEye+55+u*230+42*Math.sin(s.t*2+j))
    c.rotate(side*(.2+Math.sin(s.t+j)*.24))
    painter.prop(c,['book','balloon','violin','butterfly','bell','picture'][j],size,size,s.t);c.restore()
   }
  }else if(garden&&painter){
   const opening=setup.finale&&s.phase==='exit'&&!s.last?portalEase(age/.74):0
   const dusk=setup.finale?.74:main.n<15?.24:main.n<20?.44:.6
   const path=setup.finale?portalEase((finishRun+1)/5):0
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,4,0,Math.sin(s.travel*.08)*52,.26)
   c.fillStyle='rgba(8,22,54,'+(dusk-opening*.5)+')';c.fillRect(0,0,FW,FH)
   c.restore()
   // Fly low between two converging hedges, past the tiny lights
   // from the projector. The gate comes forward over the final five.
   for(let j=0;j<7;j++){
    const d=((s.travel*.14+j*2)%14)/14
    const radius=95+382*d*d
    for(const side of [-1,1]){
     const x=W/2+side*(137+640*d*d),y=portalEye+24+542*d*d
     if(x+radius<L||x-radius>L+FW||y-radius>T+FH)continue
     c.save();c.globalAlpha=Math.min(1,d*9,(1-d)*9)
     c.translate(x,y);c.scale(-side,1)
     painter.prop(c,'art:hedge',radius*1.4,radius,s.t)
     if(j%2===0){
      c.translate(0,-radius*.48)
      painter.prop(c,j===4?'lamp':'firefly',radius*.45,radius*.5,s.t)
     }
     c.restore()
    }
   }
   if(setup.finale){
    const x=W/2,y=portalEye+124+path*160+opening*142,size=212+path*258+opening*258
    c.save();c.translate(x,y)
    const light=c.createRadialGradient(0,-size*.45,1,0,-size*.45,size*.66)
    light.addColorStop(0,'#ffffcb');light.addColorStop(1,'#ffb53c00')
    c.globalAlpha=.22+sparks*.11+opening*.2;c.fillStyle=light;c.fillRect(-size,-size*1.3,2*size,size*2)
    c.globalAlpha=1;painter.prop(c,'arch',size,size,s.t)
    c.globalAlpha=1-opening;painter.prop(c,'lock',size*.75,size*.78,s.t)
    if(opening){
     c.globalAlpha=opening;c.translate((s.pick===1?-1:1)*168*opening,-24)
     painter.prop(c,'cast:buenavoluntad',243,323,s.t)
    }
    c.restore()
   }
  }else if(summit&&painter){
   // Climb the face of Sinai. The three lit lanterns reappear in
   // the updraft. Each answer pushes the scree further to the sides.
   const hit=s.phase==='hit'&&s.right?portalEase(age/.34):s.phase==='exit'?1:0
   const clear=setup.finale?portalEase((finishRun+hit)/5):0
   const climb=Math.min(1,(turn+hit)/gates.length)
   const storm=setup.finale?1:main.n<14?.28:main.n<19?.52:.8
   const lift=climb*FH*.42
   c.save();c.translate(L,T-FH*.42+lift)
   painter.back(c,FW,FH*1.42,3,0,Math.sin(s.t*.52)*63,climb)
   c.restore()
   const mist=c.createLinearGradient(0,T,0,T+FH)
   mist.addColorStop(0,'rgba(31,20,70,'+(.3+storm*.35-clear*.56)+')')
   mist.addColorStop(.46,'rgba(32,35,80,'+(.58-clear*.41)+')')
   mist.addColorStop(1,'#130c33ed');c.fillStyle=mist;c.fillRect(L,T,FW,FH)
   for(let j=0;j<11;j++){
    const dir=j%2?1:-1
    const d=(j*.391+s.travel*(.009+storm*.005)*(main.stats.enemySlow??1))%1
    const size=72+218*d*d
    const x=W/2+dir*(163+(j%4)*83+190*d*d+clear*480+hit*65)
    const y=T-10+d*(FH+size)
    if(x+size<L||x-size>L+FW)continue
    c.save();c.translate(x,y);c.rotate(dir*(d*3+j));c.translate(0,size*.5)
    painter.prop(c,'boulder',size,size,s.t);c.restore()
   }
   for(let i=0;i<3;i++){
    const a=i*2.094+s.t*1.25
    const x=W/2+Math.cos(a)*(259+clear*195),y=portalEye+Math.sin(a)*79
    const r=97+Math.sin(a)*19+hit*78
    const flame=c.createRadialGradient(x,y,1,x,y,r)
    flame.addColorStop(0,'#e9ffff');flame.addColorStop(.26,'#4ecfffaf');flame.addColorStop(1,'#385eff00')
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=flame;c.fillRect(x-r,y-r,2*r,2*r)
    c.globalCompositeOperation='source-over';c.translate(x,y+39)
    painter.prop(c,'lamp',76,90,s.t);c.restore()
   }
   if(clear>0){
    // Bring the guide down below the progress marks, beside the
    // pilgrim only after the final answer has landed.
    const arrival=s.phase==='exit'?portalEase(age/.72):0
    const size=128+clear*99+arrival*77
    const offset=(s.pick>0?-1:1)*177*arrival
    c.save();c.globalAlpha=clear;c.translate(W/2+offset,portalEye+246+arrival*208)
    painter.prop(c,'boulder',size*1.55,size*.55,s.t)
    c.translate(0,-size*.43)
    painter.prop(c,'cast:evangelista',size*.8,size,s.t);c.restore()
   }
  }else if(market&&painter){
   const horizon=portalEye+54
   const clear=setup.finale?portalEase((finishRun+(s.phase==='hit'&&s.right?portalEase(age/.4):s.phase==='exit'?1:0))/5):0
   const scroll=Math.sin(s.travel*.08)*65
   // Facing shop windows reflect the market. The reflected world
   // dissolves with the last five impacts, leaving the open arch.
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,2,0,scroll,.34)
   c.save();c.globalAlpha=1-clear
   c.beginPath();c.rect(FW/2,0,FW/2,FH);c.clip()
   c.translate(FW,0);c.scale(-1,1);painter.back(c,FW,FH,2,0,scroll,.34)
   c.restore();c.restore()
   c.save();c.translate(L,horizon+FH);c.scale(1,-1)
   painter.back(c,FW,FH,2,0,-scroll,.22);c.restore()
   const ice=c.createLinearGradient(0,horizon-230,0,horizon+400)
   ice.addColorStop(0,'rgba(41,18,70,'+(.42-.26*clear)+')')
   ice.addColorStop(.34,'#ffd78677');ice.addColorStop(.39,'#3982aba8');ice.addColorStop(1,'#141038eb')
   c.fillStyle=ice;c.fillRect(L,T,FW,FH)
   for(const dir of [-1,1]){
    // Receding rows of shop fronts meet their reflections at the sill.
    for(let j=0;j<3;j++){
     const depth=((s.travel*.12+j*3)%9)/9
     const size=(192+depth*depth*610)*(1-.48*clear)
     const u=W/2+dir*(143+depth*depth*495+clear*370)
     const v=horizon+depth*depth*95
     if(u+size/2<L||u-size/2>L+FW)continue
     const fade=Math.min(1,depth*7,(1-depth)*7)
     const place=j===1?'house':'shop'
     c.save();c.translate(u,v);c.scale(-dir,1);c.globalAlpha=fade
     painter.prop(c,place,size,size,s.t)
     c.scale(1,-1);c.globalAlpha=fade*.28
     painter.prop(c,place,size,size,s.t);c.restore()
    }
    const a=(s.travel*.29)%9
    c.save();c.translate(W/2+dir*(186+33*a),horizon+53+a*a*2.6)
    c.scale(-dir,1);c.globalAlpha=Math.min(1,a,9-a)
    const art=setup.finale||main.n>=19?'mill':main.n>=14?'lamp':'mirror'
    const size=(224+28*a)*(1-clear*.82)
    painter.prop(c,art,size*.7,size,s.t)
    c.restore()
   }
   if(setup.finale){
    const size=175+clear*335
    c.save();c.translate(W/2,horizon+95+clear*162)
    painter.prop(c,'arch',size,size,s.t);c.restore()
   }
  }else if(river&&painter){
   // Each crossing is further downstream. Reeds give way to spray and
   // the bank rises into view as the player brings the raft to Help.
   const rapids=setup.finale?portalEase((finishRun+1)/5):0
   const stage=setup.finale?3:main.n<14?0:main.n<19?1:2
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,1,0,Math.sin(s.t*.38)*45,.42)
   const line=portalEye+4-T
   painter.pool(c,0,line,FW,FH-line+30,85,s.travel*9,s.t,'water',1)
   c.fillStyle='rgba(11,39,53,'+(.23+.17*stage/3-.3*rapids)+')';c.fillRect(0,0,FW,FH)
   painter.wave(c,FW,line+62+rapids*85,53+rapids*82,s.t)
   c.restore()
   for(let i=0;i<10;i++){
    const a=(i*1.9+s.travel*.42)%19,u=.5+a*a*.007
    const x=W/2+(i%2?1:-1)*(184+a*28),y=portalEye+26+a*a*1.52
    if(x+100*u<L||x-100*u>L+FW||y-125*u>T+FH)continue
    c.save();c.translate(x,y+5*Math.sin(i+s.t*3));c.globalAlpha=Math.min(1,a*.5)
    const art=i%3===0?'reedPool':stage===0?'log':stage===1?'frog':stage===2?'buoy':'log'
    painter.prop(c,art,126*u,95*u,s.t);c.restore()
   }
   if(rapids){
    const docking=s.phase==='exit'?portalEase(age/.88):0
    for(let i=0;i<chain&&i<3;i++){
     const f=i===chain-1&&s.phase==='hit'?portalEase(age/.39):1
     c.save();c.translate(W/2+102+(i-1)*126,portalEye-58+57*i+420*(1-f))
     c.rotate((1-f)*1.18+.05*Math.sin(4*s.t+i))
     painter.prop(c,'longlog',182,86,s.t);c.restore()
    }
    const size=85+110*rapids+95*docking
    const beside=s.pick*portalLane*portalFocus/portalHero+(s.pick===1?-128:128)
    c.save();c.translate(W/2+214+(beside-214)*docking,portalEye+35+286*docking)
    painter.prop(c,'dock',size*1.6,size*.5,s.t)
    c.translate(0,-size*.22);c.scale(docking&&s.pick===1?1:-1,1)
    painter.prop(c,'cast:ayuda',size*.77,size,s.t);c.restore()
   }
  }else if(setup.swift&&setup.id===0&&painter){
   // We break out above the roofs. Use the actual road landscape, with
   // the sky opening and the horizon dropping as the last five lights land.
   const won=s.phase==='hit'&&s.right?portalEase(age/.4):s.phase==='exit'?1:0
   const dawn=setup.finale?portalEase((rooftops.length-(s.phase==='hit'&&s.right?1-won:0))/Math.min(5,gates.length)):0
   const dusk=main.n<12?'#123f71a6':main.n<17?'#532765aa':'#733023a3'
   c.save();c.translate(L,T)
   painter.back(c,FW,FH,setup.id,0,Math.sin(s.t*.19)*44,dawn)
   c.fillStyle=setup.finale?'rgba(40,14,62,'+(.64-.52*dawn)+')':dusk;c.fillRect(0,0,FW,FH)
   c.restore()
   // The line of rooftops remembers where he landed. Only a correct
   // jump adds a tile. The bird follows those turns back into the dawn.
   const roof=(lane:number,i:number)=>[W/2+lane*(54+i*18),230+i*32]
   for(const [i,lane] of rooftops.entries()){
    const [x,y]=roof(lane,i)
    const flight=i===rooftops.length-1&&s.phase==='hit'?won:1
    c.save();c.translate(x+(lane*215+W/2-x)*(1-flight),y+(784-y)*(1-flight))
    c.rotate((1-flight)*lane*.63)
    c.shadowColor='#ffdc70';c.shadowBlur=20
    painter.prop(c,'redTile',129+i*14,76+i*7,s.t)
    c.restore()
   }
   const r=170+160*dawn+14*Math.sin(s.t*5)
   if(dawn){
    c.save();c.translate(W/2,portalEye);c.rotate(s.t*.13);c.globalCompositeOperation='lighter'
    const beam=c.createLinearGradient(0,0,r*2,0)
    beam.addColorStop(0,'#ffe3ab75');beam.addColorStop(1,'#ffc87400')
    c.fillStyle=beam;c.globalAlpha=dawn
    for(let i=0;i<16;i++){
     c.rotate(Math.PI/8);c.beginPath();c.moveTo(0,0);c.lineTo(r*2,-34);c.lineTo(r*2,i%2?40:106);c.fill()
    }
    c.restore()
   }
   const sun=c.createRadialGradient(W/2,portalEye,8,W/2,portalEye,r)
   sun.addColorStop(0,'#fffef2');sun.addColorStop(.28,'#ffe383bb');sun.addColorStop(1,'#ffa43100')
   c.fillStyle=sun;c.fillRect(W/2-r,portalEye-r,r*2,r*2)
   for(let i=0;i<6;i++){
    const a=(i*2.7+s.travel*.34)%15,u=1+a*a*.025
    c.save();c.globalAlpha=Math.min(1,a*.6);c.translate(W*.5+(i%2?1:-1)*(158+a*28),portalEye+28+a*a*1.45+dawn*320)
    c.rotate((i%2?1:-1)*.08)
    painter.prop(c,'house',74*u,82*u,s.t);c.restore()
   }
   const perch=rooftops.length?roof(rooftops.at(-1)!,rooftops.length-1):[W/2+120*Math.sin(s.t*1.2),337]
   c.save();c.translate(perch[0],perch[1]-47+13*Math.sin(s.t*3)-(s.phase==='exit'?age*222:0))
   painter.prop(c,'dove',98,98,s.t);c.restore()
  }
  // stained glass walls and pointed arches of light
  const gap=1.45,count=11,shift=s.travel%gap,order=Math.floor(s.travel/gap)
  const wide=2.55,spring=-.75,apex=-2.75
  c.globalCompositeOperation='lighter'
  for(let i=setup.swift&&setup.id===0||river||market||summit||garden||gallery||shower||toys||forge||bath||workshop||rampart||hill||hollow||peak||arbor||grim||lions||palace||valley||mist||palette||setup.finale?-1:count;i>=0;i--){
   const z=i*gap-shift+.72,far=z+gap;if(z<.3)continue
   const fade=Math.min(1,(count*gap-z)/6)*Math.min(1,z/1.1),k=i+order
   for(const side of [-1,1]){
    const a=portalAt(side*wide,portalFloor,z),b=portalAt(side*wide,spring,z),d=portalAt(side*wide,spring,far),e=portalAt(side*wide,portalFloor,far)
    c.globalAlpha=fade*(k%2?.16:.09);c.fillStyle=[glow,warm,'#ffffff'][(k+(side>0?1:0))%3];c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.lineTo(...e);c.fill()
    const m=portalAt(side*wide,(portalFloor+spring)/2,z+gap*.5),r=portalFocus/(z+gap*.5)*.3
    c.globalAlpha=fade*.2;c.beginPath();c.ellipse(m[0],m[1],r*.55,r,0,0,6.283);c.fill()
   }
   const l=portalAt(-wide,portalFloor,z),m=portalAt(-wide,spring,z),n=portalAt(0,apex,z),o=portalAt(wide,spring,z),q=portalAt(wide,portalFloor,z)
   const bend=portalAt(-wide,apex*.72,z),bent=portalAt(wide,apex*.72,z)
   neon(k%2?glow:warm,Math.max(1,7/z),fade*.95,()=>{c.beginPath();c.moveTo(...l);c.lineTo(...m);c.quadraticCurveTo(bend[0],bend[1],n[0],n[1]);c.quadraticCurveTo(bent[0],bent[1],o[0],o[1]);c.lineTo(...q)})
  }
  // floor of glass: lanes, moving lines, and the lane the player has chosen
  if(!escape){
  c.globalAlpha=.8
  const near=1.35,far=11
  for(let i=-1;i<=1;i++){
   const on=i===s.lane&&s.phase!=='enter',a=portalAt((i-.47)*portalLane,portalFloor,near),b=portalAt((i+.47)*portalLane,portalFloor,near),d=portalAt((i+.47)*portalLane,portalFloor,far),e=portalAt((i-.47)*portalLane,portalFloor,far)
   const g=c.createLinearGradient(0,portalEye+90,0,H);g.addColorStop(0,'#00000000');g.addColorStop(1,on?glow+'88':glow+'1c')
   c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.lineTo(...e);c.fill()
  }
  for(const x of [-1.5,-.5,.5,1.5])neon(glow,2,.5,()=>{c.beginPath();c.moveTo(...portalAt(x*portalLane,portalFloor,near));c.lineTo(...portalAt(x*portalLane,portalFloor,far))})
  if(!river)for(let i=0;i<14;i++){const z=i*.75-s.travel%.75+.9;if(z<1.2)continue;c.globalAlpha=Math.min(.42,1.5/z)*.8;c.strokeStyle=warm;c.lineWidth=4/z;c.beginPath();c.moveTo(...portalAt(-1.5*portalLane,portalFloor,z));c.lineTo(...portalAt(1.5*portalLane,portalFloor,z));c.stroke()}
  }
  for(const p of dust){const z=p.z+.3,x=Math.cos(p.a)*p.r,y=Math.sin(p.a)*p.r*.8-.2;if(y>portalFloor)continue;c.globalAlpha=Math.min(.75,(12-p.z)/8);c.strokeStyle='#ffffff';c.lineWidth=Math.min(4,3/z);c.beginPath();c.moveTo(...portalAt(x,y,z));c.lineTo(...portalAt(x,y,z+.18+.24*s.speed));c.stroke()}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  // orbs on the way: small coins that keep the hands busy
  function orb(lane:number,until:number){
   const z=portalHero+until*3.1;if(z>9)return
   const [x,y]=portalAt(lane*portalLane,portalFloor-.5,z),r=portalFocus/z*.14
   const g=c.createRadialGradient(x,y,0,x,y,r*2.6);g.addColorStop(0,'#ffffff');g.addColorStop(.3,'#ffe27a');g.addColorStop(1,'#ffb03000');c.fillStyle=g;c.fillRect(x-r*3,y-r*3,r*6,r*6)
  }
  if(!escape&&s.phase==='fly')for(const o of orbs)if(!o.got&&!o.missed)orb(o.lane,o.p*flight-s.f)
  if(delayed)for(const o of bonus)orb(o.lane,o.at-s.t)
  // In the escape the actual landing replaces the arch. A tap or a
  // slide commits the move. The pilot can still correct the aim in flight.
  const [pad,move,force]=finishPads[setup.id]||finishPads[0]
  const progress=s.phase==='fly'?Math.min(1,s.f/flight):0
  const windup=s.phase==='fly'&&s.touched?Math.sin(progress*Math.PI):0
  const impact=s.phase==='hit'&&s.right?Math.sin(Math.PI*portalEase(age/.34)):0
  const rise=move==='rise'||move==='haul',vault=move==='vault'||move==='strike'
  const swell=move==='surf'?Math.sin(s.travel*1.4)*14:0
  if(escape&&painter&&(s.phase==='fly'||s.phase==='hit')){
   const hit=s.phase==='hit',f=hit?1:progress
   const born=hit?1:portalEase(s.f/.33),q=f*f
   for(let j=0;j<gate.options.length;j++){
    const lane=laneOf(j),o=gate.options[j],picked=lane===s.pick
    const x=360+lane*(two()?184:218),base=688+q*114
    const riding=lane===s.lane&&s.touched
    const size=137+48*q
    const recoil=hit&&picked?impact*force:0
    const kick=move==='pour'||move==='swing'?recoil/110:0
    c.save()
    c.globalAlpha=born*(hit&&!picked?1-portalEase(age/.23):1)
    c.translate(x,base+54+swell+(rise?-recoil:move==='strike'?recoil:0))
    if(move==='swing')c.rotate(Math.sin(s.t*4)*.09)
    if(move==='glide')c.translate(Math.sin(s.t*4)*10,0)
    c.rotate(kick*(lane||1))
    if(hit&&picked&&move==='strike')c.scale(1+impact*.24,1-impact*.53)
    painter.prop(c,pad,size*.93,move==='surf'?size*.49:size*.75,s.t)
    c.restore()
    if(hit||born<.02)continue
    const y=475+f*25
    c.save();c.translate(x,y);c.globalAlpha=born
    const r=two()?155:98,h=two()?57:96
    if(two()){
     round(-r,-h,r*2,h*2,21)
     c.shadowBlur=riding?28:15;c.shadowColor=riding?warm:'#170c37'
     c.fillStyle='#fffae9';c.fill();c.shadowBlur=0
     c.lineWidth=10;c.strokeStyle=deep;c.stroke()
     c.lineWidth=5;c.strokeStyle=riding?warm:glow;c.stroke()
    }else{
     // Fly into the painting above the moving prop. The light follows
     // the lane the player steers into, regardless of the answer.
     const light=c.createRadialGradient(0,0,0,0,0,128)
     light.addColorStop(0,'#fffdeafa');light.addColorStop(.53,riding?'#ffdb81db':'#fff7ceb5');light.addColorStop(1,'#ffec9600')
     c.fillStyle=light;c.fillRect(-128,-128,256,256)
    }
    if(born>.5){
     if(two()){
      if(o.day){
       c.fillStyle='#b53a40';round(-r+4,-h+4,r*2-8,18,7);c.fill()
       c.fillStyle=deep
       for(const a of [-.61,.61]){round(a*r-6,-h-9,12,24,4);c.fill()}
      }
      c.scale(1.7,1.7);o.paint(c,0,0,(2*r-22)/1.7)
     }else o.paint(c,0,0,177)
    }
    c.restore()
   }
  }
  if(!escape&&(s.phase==='fly'||s.phase==='hit'&&age<.5)){
   // Keep the very first flight readable even while waiting for a thumb.
   // The signs approach the pilot, but never shrink back to the horizon.
   const flying=s.phase==='fly',z=flying?gateZ():portalHero*Math.max(.35,1-age*1.3)
   const born=flying?portalEase(s.f/.3):1,u=flying?166+18*progress:portalFocus/z
   for(let j=0;j<gate.options.length;j++){
    const i=laneOf(j),option=gate.options[j]
    if(s.phase==='hit'&&i===s.pick)continue
    const on=s.touched&&i===s.lane,x=360+i*portalLane*u
    const base=flying?580+progress*91:portalEye+portalFloor*u-128
    const w=u*.98,h=u*1.35*born,top=base-h
    c.save();if(s.phase==='hit')c.globalAlpha=Math.max(0,1-age*2.4)
    c.globalCompositeOperation='lighter'
    const beam=c.createLinearGradient(0,top-h*1.3,0,base);beam.addColorStop(0,glow+'00');beam.addColorStop(1,(on?warm:glow)+(on?'66':'30'));c.fillStyle=beam;c.fillRect(x-w/2,top-h*1.3,w,h*2.3)
    c.globalCompositeOperation='source-over'
    const frame=()=>{c.beginPath();c.moveTo(x-w/2,base);c.lineTo(x-w/2,top+h*.36);c.quadraticCurveTo(x-w/2,top+h*.08,x,top-h*.04);c.quadraticCurveTo(x+w/2,top+h*.08,x+w/2,top+h*.36);c.lineTo(x+w/2,base);c.closePath()}
    const pane=c.createLinearGradient(x-w/2,top,x+w/2,base);pane.addColorStop(0,'#ffffffee');pane.addColorStop(.5,on?'#fff6dcf5':'#e7f3ffee');pane.addColorStop(1,'#c9defff0');c.fillStyle=pane;frame();c.fill()
    c.save();frame();c.clip();c.globalAlpha*=.4;c.fillStyle='#ffffff';const slide=((s.t*.55+i*.3)%1.6)*w*2-w*1.4;c.beginPath();c.moveTo(x+slide,top-9);c.lineTo(x+slide+w*.22,top-9);c.lineTo(x+slide-w*.2,base);c.lineTo(x+slide-w*.42,base);c.fill();c.restore()
    if(born>.5&&!two())option.paint(c,x,base-h*.54,w*.86*born)
    neon(on?warm:glow,on?Math.max(3,u*.035):Math.max(2,u*.022),1,frame)
    if(on)neon('#ffffff',Math.max(1,u*.01),.8,frame)
    if(two()&&born>.5){
     // Keep the text out of the rider's path. As the gates approach,
     // move the boards apart without letting them cross the glass edge.
     const r=Math.min(154,1.53*u)*born,mid=360+i*Math.min(193,1.85*u)
     const cy=Math.min(536,base-h*.85)
     c.save();c.translate(mid,cy)
     round(-r,-53,2*r,106,17)
     c.fillStyle='#fff6d9';c.fill();c.lineWidth=6;c.strokeStyle='#cf923c';c.stroke()
     if(option.day){
      c.fillStyle='#ad3937';round(-r+3,-51,r*2-6,20,8);c.fill()
      c.fillStyle='#39233a'
      for(const k of [-.63,.63]){round(k*r-5,-61,10,22,4);c.fill()}
     }
     c.scale(1.67,1.67)
     option.paint(c,0,0,(2*r-24)/1.67)
     c.restore()
    }
    c.restore()
   }
  }
  // the pilgrim, riding the light
  const [hx,hy]=portalAt(s.x*(escape&&two()?.99:portalLane),portalFloor,portalHero)
  const lift=vault?windup*47+impact*force*.72:rise?windup*22+impact*force*.78:
   move==='swing'?windup*36+impact*force*.63:move==='surf'?impact*force*.68-swell:windup*15+impact*force*.54
  const bob=Math.sin(s.t*7)*5-(escape?lift:0)
  c.globalCompositeOperation='lighter';const halo=c.createRadialGradient(hx,hy-60,8,hx,hy-60,150);halo.addColorStop(0,(s.phase==='hit'&&!s.right?'#ff4a5e':glow)+'88');halo.addColorStop(1,glow+'00');c.fillStyle=halo;c.fillRect(hx-150,hy-210,300,300)
  c.globalAlpha=.5;c.fillStyle=warm;c.beginPath();c.ellipse(hx,hy+6,58,13,0,0,6.283);c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over'
  if(setup.swift&&setup.id===22&&painter){
   c.save();c.translate(hx,hy+90+bob);c.rotate(s.lean*.25)
   painter.prop(c,'plate',263,136,s.t);c.restore()
  }
  if(setup.swift&&setup.id===23&&painter){
   const leap=setup.finale&&finishRun>=0&&s.phase==='hit'&&s.right?Math.sin(Math.PI*Math.min(1,age/.42)):0
   const x=hx+81
   c.save();c.translate(x+((sparks-3)*(width>height?218:122)+W/2-x)*leap,hy-28+bob-271*leap)
   c.rotate(-.23*leap);painter.prop(c,'dog',88,84,s.t);c.restore()
   c.save();c.translate(x,hy+13+bob)
   painter.prop(c,'basket',99,67,s.t);c.restore()
  }
  if(setup.swift&&setup.id===26&&painter){
   for(const side of [-1,1]){
    const u=(s.t*2+side*.23)%1
    c.save();c.translate(hx+side*(93+26*u),hy+114+bob-101*u)
    c.globalAlpha=.85*Math.sin(u*Math.PI)
    painter.prop(c,'gust',101,95,s.t);c.restore()
   }
   c.save();c.translate(hx,hy+128+bob);c.rotate(.14*s.lean)
   painter.prop(c,'art:minecart',218,160,s.t);c.restore()
  }
  if(setup.swift&&setup.id===28&&painter){
   c.save();c.translate(hx,hy+59+bob);c.rotate(.04*Math.sin(s.t*3))
   painter.prop(c,'raft',311,135,s.t);c.restore()
  }
  if(setup.swift&&setup.id===29&&painter){
   c.save();c.translate(hx,hy+32+bob);c.rotate(s.lean*.16)
   painter.prop(c,'boards',249,79,s.t);c.restore()
  }
  if(setup.swift&&setup.id===36&&painter){
   c.save();c.translate(hx,hy+84+bob);c.rotate(.12*s.lean)
   painter.prop(c,'vine',254,168,s.t)
   c.restore()
  }
  if(setup.swift&&setup.id===37&&painter){
   c.save();c.translate(hx,hy+62+bob);c.rotate(.09*s.lean)
   painter.prop(c,'art:lilypad',278,123,s.t)
   c.restore()
  }
  if(setup.swift&&setup.id===38&&painter){
   c.save();c.translate(hx+107,hy+19+bob+Math.cos(4*s.t)*9)
   c.scale(-1,1);painter.prop(c,'cast:esperanza',125,174,s.t)
   c.restore()
   c.save();c.translate(hx+55,hy+48+bob);c.rotate(.08*Math.sin(s.t*4))
   painter.prop(c,'art:wave-front',307,87,s.t)
   c.restore()
  }
  if(mist&&painter){
   for(const side of [-1,1]){
    c.save();c.translate(hx+side*82,hy-24+bob+11*Math.sin(s.t*4+side));c.rotate(.21*s.lean)
    painter.prop(c,'lamp',62,74,s.t);c.restore()
   }
  }
  if(valley&&painter){
   c.save();c.translate(hx+68,hy-12+bob);c.rotate(.16+s.lean*.26)
   painter.prop(c,'shield',86,91,s.t);c.restore()
  }
  if(palace&&painter){
   c.save();c.translate(hx,hy+66+bob);c.rotate(s.lean*.12)
   painter.prop(c,'lift',292,258,s.t);c.restore()
  }
  if(peak&&painter){
   c.save();c.translate(hx,hy-94+bob);c.rotate(s.lean*.34+.055*Math.sin(s.t*3))
   painter.prop(c,'art:hangglider',319,131,s.t);c.restore()
  }
  if(rampart&&painter){
   c.save();c.translate(hx,hy+137+bob);c.rotate(.16*s.lean+.025*Math.sin(s.t*26))
   painter.prop(c,'art:minecart',216,178,s.t);c.restore()
  }
  if(workshop&&painter){
   c.save();c.translate(hx,hy+113+bob);c.rotate(.18*s.lean)
   painter.prop(c,'basket',235,148,s.t);c.restore()
  }
  if(bath&&painter){
   painter.jet(c,hx,T+FH,hy+41+bob,114,s.t)
   c.save();c.translate(hx,hy+85+bob);c.rotate(.12*s.lean)
   painter.prop(c,'lily',235,147,s.t);c.restore()
  }
  if(forge&&painter){
   c.save();c.translate(hx,hy+52+bob);c.rotate(.1*s.lean)
   painter.prop(c,'art:grate',169,65,s.t)
   c.globalCompositeOperation='lighter'
   for(let i=-2;i<=2;i++){
    c.save();c.translate(i*25,65+Math.sin(i+s.t*11)*20)
    painter.prop(c,'fire',45,69,s.t);c.restore()
   }
   c.restore()
  }
  if(toys&&painter){
   c.save();c.translate(hx,hy+98+bob)
   c.rotate(s.lean*.14+.02*Math.sin(s.travel*3))
   painter.prop(c,'car',235,145,s.t);c.restore()
  }
  if(shower&&painter){
   c.save();c.translate(hx,hy+70+bob)
   for(let j=-2;j<=2;j++){
    c.save();c.translate(26*j,12*Math.cos(8*s.t+j));c.rotate(j*.33)
    painter.prop(c,'droplet',60,76,s.t);c.restore()
   }
   c.restore()
  }
  if(gallery&&painter){
   c.save();c.translate(hx,hy+95+bob);c.rotate(s.lean*.32+.065*Math.sin(4*s.t))
   if(heading>0)c.scale(-1,1)
   painter.prop(c,'plane',252,141,s.t);c.restore()
  }
  if(river&&painter){
   const tilt=.065*Math.sin(4*s.t)+.12*s.lean
   c.save();c.translate(hx,hy+48+bob);c.rotate(tilt)
   painter.prop(c,'raft',220,90,s.t)
   c.translate(78,-43+Math.abs(Math.sin(s.t*4))*-23);painter.prop(c,'duck',67,60,s.t);c.restore()
  }
  world('begin',c,W,H,setup.id)
  at(hx,hy-6+bob,1.26,()=>{c.rotate(s.lean*.3+(s.phase==='hit'&&!s.right?Math.sin(s.t*30)*.08:0));if(!robe(c,{...main,clock:s.t,ground:true,front:false,y:0,v:0,vx:1,delay:0,done:false},true))sketch('boy',s.t)})
  world('flush',c)
  if(garden&&painter){
   const side=-1
   c.save();c.translate(hx+side*69,hy-4+bob);c.rotate(side*.16)
   painter.prop(c,'shield',82,93,s.t)
   for(let j=0;j<sparks;j++){
    const a=s.t*2.4+j*1.257
    c.save();c.translate(61*Math.cos(a),-36+56*Math.sin(a))
    c.shadowColor='#ffe571';c.shadowBlur=16
    painter.prop(c,'firefly',37,37,s.t);c.restore()
   }
   c.restore()
  }
  c.globalCompositeOperation='lighter'
  for(const p of shards){const fade=Math.max(0,1-(s.t-s.at)/1.15);if(s.phase!=='hit'||!fade)continue;c.save();c.globalAlpha=fade;c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.c;c.beginPath();c.moveTo(-p.w,p.w*.6);c.lineTo(p.w*.8,p.w*.3);c.lineTo(0,-p.w);c.fill();c.restore()}
  c.globalCompositeOperation='source-over'
  // the word: a hologram while learning, the big reveal after the choice
  const right=gate.options.find(o=>o.right)
  // how many gates this flight has, and which one this is
  const lastFive=Math.max(0,gates.length-5)
  const start=!setup.finale?0:turn>=lastFive?lastFive:Math.floor(turn/6)*6
  const end=!setup.finale||turn>=lastFive?gates.length:Math.min(start+6,lastFive)
  if(gates.length>1)for(let i=start;i<end;i++){const x=W/2+(i-(start+end-1)/2)*44,y=width>height?375:338,done=i<turn||i===turn&&s.phase==='hit';c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=done?'#ffd25a':'#070a2ccc';c.fillRect(-9,-9,18,18);neon(i===turn?'#ffffff':glow,2.4,1,()=>{c.beginPath();c.rect(-9,-9,18,18)});c.restore()}
  const holo=(size:number,y:number,color:string,word:boolean)=>{
   if(!right||size<8)return
   c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(W/2,y,size*.3,W/2,y,size*1.25);g.addColorStop(0,color+'99');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(W/2-size*1.3,y-size*1.3,size*2.6,size*2.6);c.restore()
   c.fillStyle='#fffdf4';c.beginPath();c.arc(W/2,y,size*.62,0,6.283);c.fill()
   for(let i=0;i<3;i++){c.save();c.translate(W/2,y);c.rotate(s.t*(i%2?-1:1)*(.7+i*.4));neon(i===1?'#ffffff':color,3.5-i*.6,.9,()=>{c.beginPath();c.arc(0,0,size*(.68+i*.09),i,i+3.9)});c.restore()}
   if(right.label){c.save();c.translate(W/2,y);c.scale(size/110,size/110);right.paint(c,0,0,118);c.restore()}else right.paint(c,W/2,y,size*.86)
   if(word&&right.label!==gate.es){c.font='900 '+Math.min(74,1050/gate.es.length)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=14;c.lineJoin='round';c.strokeStyle='#0a0826';c.strokeText(gate.es,W/2,y+size*.98);c.fillStyle='#ffffff';c.fillText(gate.es,W/2,y+size*.98);c.textBaseline='alphabetic'}
  }
  if(s.phase==='learn'&&gate.fresh){const k=portalEase(age/.35)*(1-portalEase((age-learn+.3)/.3));holo(250*k,520,glow,true)}
  if(s.phase==='hit'||s.phase==='exit'){
   const since=s.phase==='hit'?age:9,k=portalEase((since-.12)/.26)*(s.phase==='exit'?1-portalEase(age/.3):1)
   holo(240*k*(1+.05*Math.sin(s.t*6)),470,s.right?'#6dffb5':'#ffd25a',true)
   if(k>.4&&s.phase==='hit'){
    const y=925-portalEase((since-.3)/.6)*45;c.save();c.globalAlpha=Math.min(1,(since-.25)*4)
    c.font='900 66px system-ui';c.textAlign='center';c.lineWidth=12;c.strokeStyle='#0a0826'
    if(s.prize==='coins'){star(W/2-52,y-22,32,'#ffd54a');c.strokeText('+'+s.won,W/2+34,y);c.fillStyle='#ffe27a';c.fillText('+'+s.won,W/2+34,y)}
    else if(s.prize!=='shield'){const label=s.prize==='heart'?'+♥':'−♥';c.strokeText(label,W/2,y);c.fillStyle=s.prize==='heart'?'#ff7d9c':'#ff5a5a';c.fillText(label,W/2,y)}
    c.restore()
   }
  }else{
   // what to listen for: tap to hear it again
   const y=width>height?299:258,talk=s.t%4.4<1.1,show=gate.written,label=show?gate.es:'',size=show?Math.min(46,760/label.length):0
   c.font='900 '+(size||10)+'px system-ui';const text=show?c.measureText(label).width:0,w=Math.max(236,text+170)
   c.fillStyle='#070a2ccc';round(W/2-w/2,y-46,w,92,46);c.fill();neon(glow,3,1,()=>round(W/2-w/2,y-46,w,92,46))
   const left=show?W/2-w/2+62:W/2-46
   c.fillStyle='#ffffff';c.beginPath();c.moveTo(left-24,y-10);c.lineTo(left-10,y-10);c.lineTo(left+6,y-25);c.lineTo(left+6,y+25);c.lineTo(left-10,y+10);c.lineTo(left-24,y+10);c.fill()
   for(let i=0;i<(show?2:5);i++){const h=10+(talk?22*Math.abs(Math.sin(s.t*11+i*1.3)):6);c.fillStyle=i%2?warm:glow;round(left+20+i*17,y-h,9,h*2,5);c.fill()}
   if(show){c.fillStyle='#ffffff';c.textAlign='left';c.textBaseline='middle';c.fillText(label,left+64,y+2);c.textBaseline='alphabetic'}
  }
  // first portal: a hand shows how to steer
  if(!escape&&s.phase==='fly'&&!s.touched){const x=W/2+Math.sin(s.t*2.4)*210;c.font='92px "Apple Color Emoji","Noto Color Emoji",system-ui';c.textAlign='center';neon('#ffffff',5,.7,()=>{c.beginPath();c.moveTo(W/2-220,900);c.lineTo(W/2+220,900)});c.fillText('👆',x,975)}
  if(s.phase==='hit'&&age<.32){
   const color=s.right?warm:'#ff3850',r=155+age*480
   const flare=c.createRadialGradient(hx,hy-140,4,hx,hy-140,r)
   flare.addColorStop(0,color+'00');flare.addColorStop(.64,color+'88');flare.addColorStop(1,color+'00')
   c.globalAlpha=1-age/.32;c.fillStyle=flare;c.fillRect(hx-r,hy-140-r,r*2,r*2);c.globalAlpha=1
  }
  // entering: the world the player was in bursts open
  if(s.phase==='enter'){
   const e=portalEase(age/.8),r=e*Math.max(760,FW*.75)
   if(setup.shot){c.save();c.beginPath();c.rect(L,T,FW,FH);c.arc(W/2,portalEye,r,Math.PI*2,0,true);c.clip();c.translate(W/2,portalEye);c.scale(1+e*.9,1+e*.9);c.rotate(e*.22);c.translate(-W/2,-portalEye);c.fillStyle='#0a0826';c.fillRect(-2000,-1600,5000,5000);c.drawImage(setup.shot,-last.ox,-last.oy,last.W,last.H);c.restore()}
   c.globalCompositeOperation='lighter';neon('#ffffff',10*(1-e)+2,1,()=>{c.beginPath();c.arc(W/2,portalEye,Math.max(1,r),0,6.283)});neon(glow,22*(1-e)+3,1,()=>{c.beginPath();c.arc(W/2,portalEye,Math.max(1,r*.94),0,6.283)});c.globalCompositeOperation='source-over'
  }
  if(!setup.swift&&!setup.finale&&(s.phase==='exit'||s.phase==='over')){const e=s.phase==='over'?1:portalEase(age/(setup.swift?.31:.5));const g=c.createRadialGradient(W/2,portalEye,0,W/2,portalEye,60+e*Math.max(1100,FW));g.addColorStop(0,'#ffffff');g.addColorStop(.75,'#ffffff');g.addColorStop(1,'#ffffff00');c.globalAlpha=e;c.fillStyle=g;c.fillRect(L,T,FW,FH);c.globalAlpha=1}
  c.restore()
 }
 setup.sfx('warp')
 return {s,step,draw,view,pointer,call,two,solve:()=>laneOf(gate.options.findIndex(o=>o.right))}
}
// After the portal the path is shown through fading light, and waits for the player's first move.
export function portalArrival(c:CanvasRenderingContext2D,age:number,id:number,w=0,h=0){
 if(w){const e=portalEase(age/.6);c.save();c.globalAlpha=1-e;c.fillStyle='#ffffff';c.beginPath();c.rect(0,0,w,h);c.arc(w/2,h*.55,e*Math.hypot(w,h),Math.PI*2,0,true);c.fill();c.restore();return}
 const e=portalEase(age/.6),[glow]=portalHues[id%portalHues.length]
 if(e<1){c.save();c.globalAlpha=1-e;c.fillStyle='#ffffff';c.beginPath();c.rect(0,0,portalWidth,portalHeight);c.arc(portalWidth/2,560,e*800,Math.PI*2,0,true);c.fill();c.restore()}
 if(age>.5){const k=(age*.9)%1;c.save();c.strokeStyle=glow;c.lineWidth=7;c.globalAlpha=1-k;c.beginPath();c.arc(portalWidth/2,640,46+k*70,0,6.283);c.stroke();c.globalAlpha=1;c.font='84px "Apple Color Emoji","Noto Color Emoji",system-ui';c.textAlign='center';c.fillText('👆',portalWidth/2+6,690+Math.sin(age*5)*8);c.restore()}
}
