import {dawn,lightRoad} from './horizon.ts'
import {caption,veil,safeTop,ink,signFilter,signRoom,signTop,world,painter,headroom} from './art.ts'
import {robe,rearHero,dress,stride} from './costume.ts'
import {resolveHeartHit,wrongAnswer} from './armor.ts'
import {clamp} from './route.ts'
const rooftop = { start: 33, end: 38, halfWidth: 1.05, height: 3.6 }
const shellTop = .6
export const redSheetHalfWidth = 1.16
type Relic={z:number,x:number,k:string,label:string,art:string,y:number,used:boolean,timer:number}
export function pilgrimage(main:any,signal:(k:string,data?:any)=>void,finish:()=>void){
 const river=main.level===1
 const objects:Relic[]=[]
 function add(z:number,x:number,k:string,label:string,art='crate',y=0){objects.push({z,x,k,label,art,y,used:false,timer:0})}
 const s={wellOpening:0,push:0,lean:0,logTime:0,crumbFlight:0,liftY:0,relic:false,momentum:0,dyed:0,deflect:0,flipped:0,waitFuse:false,fuse:0,t:0,z:0,x:0,vx:0,y:0,v:0,jumps:0,spin:0,cool:0,double:false,slam:false,dye:0,guide:0,waiting:false,slide:0,boost:0,check:0,bank:0,gold:0,deaths:0,cart:-30,tunnel:false,tx:1,feathers:0,elapsed:0,crumbs:0,freeze:0,gates:0,saved:0,grace:0,flash:'',ttl:0,tip:'',done:false,gem:false,roof:0,slow:0}
 
 let featherShieldGranted=false
 const heard=new Set<Relic>()
 function say(str:string){if(s.tip!==str){s.tip=str;signal('speak',str)}}
 function pop(str:string,good=true){s.flash=str;s.ttl=1.5;signal(good?'coin':'bad')}
 function earn(n=1){s.gold+=n;signal('coin')}
 function hurt(reason:string){
  if(s.grace>0)return
  const result=resolveHeartHit(main,signal,reason.startsWith('Hueco'))
  if(result==='ended'){s.deaths++;s.done=true;return}
  if(result==='shield'){s.grace=2;s.cart=s.z-10;pop('Escudo');return}
  if(result==='heart')signal('impact',reason+' · Regreso al control')
  heard.clear();s.fuse=0
  s.deaths++;s.gold=s.bank;s.z=s.check;s.x=s.y=s.v=s.vx=s.jumps=s.boost=s.slow=s.slide=0;s.slam=false;s.grace=1;s.cart=s.check-10;s.momentum=s.flipped=s.deflect=0;s.dye=s.check===104?1:0;s.dyed=s.dye*20;s.feathers=objects.filter(o=>o.k==='feather'&&o.used&&o.z<=s.check).length
  if(river){
   s.gates=objects.filter(o=>o.k==='gate'&&o.used&&o.z<=s.check).length
   s.saved=objects.filter(o=>o.k==='rescue'&&o.used&&o.z<=s.check).length
   s.freeze=s.crumbs=s.logTime=s.liftY=0;riverRocks=false
  }
  if(!river){s.spin=s.cool=s.roof=0;s.double=false;s.waiting=false;s.guide=0}
  for(const o of objects)if(o.z>s.check){o.used=false;o.timer=0}
  pop(reason,false)
 }
 if(river){
  add(8,-1.65,'gate','izquierda','flag')
  add(20,1.65,'gate','derecha','flag')
  add(29,0,'launch','salta','jumpramp')
  add(32,0,'branch','salta','log')
  add(35,-1.6,'pad','nenúfar','lily')
  add(42,0,'ducklow','agáchate','log')
  add(49,0,'sink','tronco','log')
  add(58,0,'sink','rápido','log')
  add(67,0,'save','refugio','house')
  add(76,0,'pull','remolino','whirlpool')
  add(81,-2,'bankSide','orilla','flag')
  add(91,0,'snap','¡cuidado!','snapper')
  add(100,0,'bread','pan','bread')
  add(107,0,'duck','pan','duck')
  add(114,0,'duck','pan','duck')
  add(122,0,'time','−3 segundos','clock')
  add(130,0,'lift','sube','raft')
  add(134,1.6,'treasure','tesoro','chest',1.8)
  add(142,0,'save','refugio','house')
  for(let j=0;j<4;j++)add(151+j*10,j%2?.9:-.9,j%2?'branch':'ducklow',j%2?'encima':'debajo','log')
  for(let j=0;j<12;j++)add(12+j*10,j%2?2:-2,'shore','','coin')
  for(const z of [24,87,139])add(z,1.8,'rescue','rescata','dove')
 }else{
 add(9,0,'spin','gira','sign')
 for(const x of [-1.8,0,1.8])add(15,x,'wood','')
 add(22,0,'rock','desvía','boulder')
 add(29,0,'shell','alto','turtle');add(29,-1.9,'shell','rebota','turtle')
 add(35.5,0,'roof','techo','star',rooftop.height)
 add(40,0,'bounce','rebota','bouncepad')
 add(43,0,'feather','pluma','feather',2)
 add(52,0,'bomb','explota','sparkBomb')
 add(58,0,'iron','hierro','ironbox');add(58,0,'stack','', 'crate',1.12)
 add(66,0,'bank','punto','checkpoint')
 add(76,0,'well','duro','well');add(76,-1.86,'pit','','pool')
 add(86,0,'wood','')
 add(94,0,'dye','rojo','redDye')
 add(103,1.5,'line','rojo','linen')
 add(103,-1.5,'line','azul','linen')
 add(110,0,'feather','pluma','feather')
 add(117,-1.5,'line','rojo','linen')
 add(117,1.5,'line','azul','linen')
 add(124,0,'bank','punto','checkpoint')
 add(131,0,'ramp','rápido','turbo')
 add(131,-2,'mud','lento','mudsnail')
 add(138,0,'gap','¡salta!','')
 add(148,0,'feather','pluma','feather',1)
 add(155,0,'rock','gira','boulder')
 add(161,0,'ramp','rápido','turbo')
 add(168,0,'gap','¡salta!','')
 add(180,0,'wood','')
 }
 const end=188
 const roofMarker=objects.find(o=>o.k==='roof')
 const left=()=>objects.filter(o=>!o.used&&['wood','bank','stack','bounce','iron','bomb'].includes(o.k)).length
 let riverRocks=false
 function paddle(){
  if(s.z>69&&s.z<82){s.vx-=5;s.x=Math.max(-2.45,s.x-.32);return}
  const duck=objects.find(o=>o.k==='duck'&&!o.used&&o.z>s.z-.6&&o.z<s.z+6)
  if(duck){
   if(!s.crumbs){s.z=98;objects.find(o=>o.k==='bread')!.used=false;pop('Sin pan · Vuelve a la cesta',false);return}
   s.crumbFlight=.5;s.crumbs--;duck.used=true;s.tip=duck.z===107?'Avanza al segundo pato.':'Sigue hasta el géiser.';earn(2)
   pop(duck.z===107?'¡Gracias! 1 / 2':'¡Gracias! 2 / 2')
   if(duck.z===114){s.bank=s.gold;s.check=116}
   return
  }
  s.slide=.8
 }
 function floatStep(dt:number,axis:number,action:boolean){
  const z=s.z
  s.lean=clamp(s.vx*.056,-.26,.26);s.logTime=0;s.crumbFlight-=dt;s.liftY=0
  for(const o of objects)if(o.z>=150&&!o.used){
    const anchor=151+10*Math.round((o.z-151)/10)
    o.z=anchor+clamp((anchor-z)*.16,0,2)
  }
  const feeding=objects.find(o=>o.k==='duck'&&!o.used&&o.z-z<=5.9&&o.z>=z)
  if(feeding){
   if(!s.crumbs){paddle();return}
   say(feeding.z===107?'Dale pan al primer pato.':'Dale pan al segundo pato.')
   if(feeding.z-z<=2.7){s.vx=0;return}
  }
  s.freeze-=dt;if(s.freeze<=0)s.elapsed+=dt
  if(!feeding)say(z<26?'Inclina la balsa hacia las banderas. Corriente rápida en el centro.':z<39?'Salta por la rampa y aterriza a la izquierda.':z<46?'Mantén Acción para pasar debajo.':z<69?'Los troncos se hunden. Avanza por el centro.':z<84?'Mantén la izquierda para llegar a la orilla.':z<96?'Tortuga · Rebota en el caparazón cerrado.':z<119?'Pan para los patos.':z<143?'Busca el géiser. Vuela a la derecha por el tesoro.':'Debajo con Acción, encima con un salto.')
  const pull=z>71&&z<81
  s.vx+=(axis*(s.y?6:4.8)+(pull?(axis<-.55||action?1.1:5.6):0)-s.vx)*dt*7
  s.x=clamp(s.x+s.vx*dt,-2.45,2.45)
  if(pull&&action)s.x=Math.max(-2.45,s.x-3.6*dt)
  if(action)s.slide=.26
  const center=Math.abs(s.x)<1.15
  let speed=center?6:3.3
  if(s.boost>0)speed=Math.max(6,speed+2)
  for(const o of objects){
   if(o.used)continue
   const d=o.z-z,dx=Math.abs(s.x-o.x)
   if(o.k==='sink'&&Math.abs(d)<3&&!s.y){
    if(!o.timer)o.timer=s.t+(o.z===58?1.3:2)
    s.logTime=Math.max(0,o.timer-s.t);if(s.t>=o.timer&&s.grace<=0){hurt('Se hundió el tronco');return}
   }
   if(o.k==='lift'&&Math.abs(d)<1&&dx<1&&!s.y){
    s.liftY=.8*(1+Math.sin(s.t*3));if(Math.sin(s.t*3)<.55){speed=0;continue}
    s.v=11;pop('¡Arriba!');o.used=true;continue
   }
   if(o.z>=150&&dx>2.15)continue
   if(Math.abs(d)>.55||dx>1&&!['bread','ducklow','branch','bankSide','save'].includes(o.k))continue
   switch(o.k){
    case 'gate':s.boost=1.5;if(++s.gates===2){earn(4);pop('Dos banderas +4')}break
    case 'launch':s.v=9;s.jumps=1;break
    case 'pad':if(s.y>1.4)continue;earn(4);pop('Nenúfar +4');break
    case 'branch':if(s.grace<=0&&s.y<.55){hurt('Tronco · Salta');return}break
    case 'ducklow':if(s.grace<=0&&(s.slide<=0||s.y>.3)){hurt('Rama · Agáchate');return}break
    case 'save':s.check=o.z+1;s.bank=s.gold;s.crumbs=0;break
    case 'bankSide':
     if(s.x<.95)riverRocks=false
     if(s.x>-.65){
      if(s.x>1.22){
       s.x=1.2
       if(!riverRocks){
        riverRocks=true
        const damage=resolveHeartHit(main,signal)
        if(damage==='ended'){s.done=true;s.deaths++;return}
        if(damage==='heart')signal('impact','Rocas · Rema a la izquierda')
       }
      }
      s.vx=Math.min(0,s.vx);if(s.ttl<=0)pop('Mantén la izquierda');return
     }
     earn(2);break
    case 'snap':if(s.grace>0)break;if(s.y>1)continue;if(Math.sin(s.t*4)>0){hurt('Tortuga · Salta');return}s.v=9;earn(3);break
    case 'bread':s.crumbs=2;pop('Pan ×2');break
    case 'duck':return
    case 'time':s.freeze=3;pop('Reloj congelado · 3 s');break
    case 'treasure':if(s.y<1.6)continue;earn(8);pop('Tesoro +8');break
    case 'shore':earn();break
    case 'rescue':if(++s.saved===3){main.shield++;pop('Tres palomas · escudo')}earn();break
    default:continue
   }
   o.used=true
  }
  if(!s.waitFuse)s.z+=dt*speed
  if(s.z>=end){
   s.gem=s.relic=s.elapsed<36;if(s.gem){signal('burst','Reliquia · +8');main.shards=Math.min(3,main.shards+1);earn(8)}
   main.coins+=s.gold;s.done=true;signal(s.gem?'gem':'good');finish()
  }
 }
 function jump(){
  if(s.jumps>=2)return
  s.v=s.slide>0?10:8;s.jumps++;s.slam=false;if(s.slide>0&&s.slow<=0)s.boost=1.3;signal('jump')
 }
 function down(){
  if(s.done)return
  if(river)return paddle()
  if(s.waiting&&objects.some(o=>o.k==='line'&&o.label==='azul'&&Math.abs(o.z-s.z)<3&&Math.abs(o.x-s.x)<.9)){
   if(wrongAnswer(main,signal,'rojo'))s.done=true
   return
  }
  if(s.tunnel)return
  if(s.y>.08){s.slam=true;s.v=-16;return}
  if(s.cool<=0||s.fuse||objects.some(o=>!o.used&&o.k==='rock'&&o.z>s.z&&o.z<s.z+4)){s.spin=s.double?.94:.73;s.cool=.87;signal('wood')}
 }
 let barrier:Relic|undefined,beforeBounce=0
 function step(dt:number,axis:number,action:boolean){
  if(s.done)return
  s.flipped-=dt;s.deflect-=dt;s.t+=dt;s.ttl-=dt;s.grace-=dt;s.cool-=dt;s.spin-=dt;s.slide-=dt;s.boost-=dt;s.roof-=dt;s.slow-=dt
  const cue=objects.find(o=>!o.used&&o.label&&o.z>s.z&&o.z-s.z<10&&!heard.has(o)&&(o.k!=='line'||o.label==='rojo')&&(Math.abs(o.x-s.x)<1.6||o.k==='bomb'||o.k==='branch'||o.k==='ducklow'))
  if(cue&&!s.tunnel&&(!s.fuse||cue.k==='bomb')){
   heard.add(cue)
   signal('callout',cue.k==='bomb'?'¡Explota! Gira o esquiva.':cue.label)
  }
  if(s.wellOpening>0){
   s.wellOpening=Math.max(0,s.wellOpening-dt)
   if(!s.wellOpening){
    s.tunnel=true
    s.tx=1.6
   }
   return
  }
  const old=s.y
  s.v-=19*dt;s.y=Math.max(0,s.y+s.v*dt)
  if(!s.y){s.jumps=0;s.v=0}
  if(river)return floatStep(dt,axis,action)
  if(s.tunnel){
   say('Salta al arco de salida. Entrada te devuelve al pozo.')
   s.push=axis
   s.tx=clamp(s.tx+axis*4*dt,0,12)
   if(s.tx>5&&s.tx<7&&s.y<.4)s.tx=axis>=0?5:7
   if(s.tx<.25||s.tx>11.7){if(s.tx<1)for(const p of objects)if(p.k==='well'||p.k==='pit')p.used=false;
    s.tunnel=false;s.z=s.tx<1?68:84;if(s.tx>10){earn(6);pop('Manantial +6')}
    s.x=0;s.y=0;s.slam=false
   }return
  }
  if(s.dye&&(s.dyed-=dt)<=0){
   s.dye=0;s.dyed=0
   if(s.z<118){s.z=91;s.x=s.vx=0;objects.find(o=>o.k==='dye')!.used=false;pop('Tinte seco · Vuelve a teñir',false)}
  }
  const z=s.z
  const gate=z>=82&&z<118?objects.find(o=>!o.used&&(o.k==='dye'||o.k==='line'&&o.label==='rojo')):undefined
  const wash=gate?.k==='dye'
  s.guide=!gate?0:wash?2:gate.x>0?3:z<109?2:1
  const ready=gate&&Math.abs(s.x-gate.x)<(wash?1.03:redSheetHalfWidth)&&!s.y&&(wash||action)
  s.waiting=!!gate&&gate.z-z<=2.4&&!ready
  if(z<38)beforeBounce=s.gold
  const bomb=objects.find(o=>o.k==='bomb'&&!o.used)
  const danger=bomb&&bomb.z-z<10&&bomb.z>=z
  if(bomb&&bomb.z-z<4.6&&bomb.z>=z&&!bomb.timer){
   bomb.timer=s.t+3
   s.check=38;s.bank=beforeBounce
  }
  s.fuse=bomb?.timer?Math.max(0,bomb.timer-s.t):0
  const solid=objects.find(o=>!o.used&&['wood','bank','iron','rock'].includes(o.k)&&o.z>z&&o.z-z<5&&Math.abs(s.x-o.x)<.94)
  say(danger?'¡Explota! Gira o esquiva.':solid?(solid.k==='rock'?'Roca · Mantén Gira':solid.k==='iron'?'Hierro · Salta y pulsa Slam':'Caja · Mantén Gira'):z<17?'Mantén Gira para romper las cajas.':z<24?'Gira para desviar la roca.':z<38?'Salta sobre la tortuga y rebota hasta el techo.':z<42?'Rebota y atrapa la pluma.':z<64?'Hierro · Salta y pulsa Slam.':z<82?'Gira en punto. Cae con fuerza sobre la losa dura.':wash?'Pisa el tinte rojo.':gate?gate.x>0?'Rojo · Mantén Slide.':z<109?'Centro · Recoge la pluma.':'Rojo · Mantén Slide.':z<125?'Vuelve al centro y gira en la caja verde.':'¡Corre! Mantén Slide y salta al borde del hueco.')
  s.vx+=(axis*5.6-s.vx)*dt*13;s.x=clamp(s.x+s.vx*dt,-2.45,2.45)
  if(action&&z>90&&(z<117.1||z>=126)&&!s.y)s.slide=.24
  const downhill=z>125&&s.slide>0&&!s.y
  s.momentum=clamp(s.momentum+dt*(s.slow>0?-20:downhill?2.4:s.y?0:-3),0,1.4)
  const speed=s.slow>0?2:s.boost>0?8+s.momentum:4.6+s.momentum
  // Allow lateral steering while waiting. The dye clock continues until a red line refreshes it.
  if(!s.waiting&&!s.waitFuse)s.z+=dt*speed
  if (roofMarker && s.z >= rooftop.start && s.z <= rooftop.end &&
      Math.abs(s.x) <= rooftop.halfWidth && old >= rooftop.height &&
      s.y <= rooftop.height && s.v <= 0) {
   s.y = rooftop.height
   s.v = 0
   s.jumps = 0
   if (!roofMarker.used) {
    roofMarker.used = true
    s.boost = .35
    earn(4)
    pop('Atajo +4')
   }
  }
  if(z>125){
   s.cart=Math.max(118,s.cart)+dt*5.5*(main.stats?.enemySlow||1)
   if(s.cart>=s.z){hurt('Carro · Deslízate');return}
  }
  if(barrier&&(barrier.used||Math.abs(s.x-barrier.x)>=1.1||Math.abs(s.z-barrier.z)>1.6||s.y>=.7))barrier=undefined
  for(const o of objects){
   if(o.used||o.k==='roof')continue
   if(o.k==='bomb'){
    const distance=o.z-z,near=Math.abs(s.x-o.x)<1.12
    if(!o.timer)continue
    const strike=near&&distance<=3.3&&distance>0&&(s.spin>0||action&&!s.y)
    const escaped=distance<=0&&(!near||s.y>1.28)
    if(strike||escaped||s.t>=o.timer){
     o.used=true;s.fuse=0
     const safe=strike||escaped||!near||distance>3
     signal('blast',{safe,strike,x:o.x,d:distance})
     if(strike){earn(5);signal('defused','¡Desactivada! +5 monedas')}
     else if(!safe){hurt('Bomba · Gira o esquiva');return}
     else signal('defused','¡A salvo!')
    }else if(o.z-s.z<=2.35&&near&&s.y<1.28){
     s.z=o.z-2.35;s.boost=0
    }
    continue
   }
   const d=o.z-z,dx=Math.abs(s.x-o.x)
   if((o.k==='wood'||o.k==='bank'||o.k==='iron'||o.k==='rock')&&d<=1.05&&d>0&&dx<.93&&s.y<.6&&!s.slam&&(o.k==='iron'||s.spin<=0)){
    const why=o.k==='rock'?'Roca · Mantén Gira':o.k==='iron'?'Hierro · Salta y pulsa Slam':'Caja · Mantén Gira'
    if(barrier!==o){
     barrier=o
     const result=resolveHeartHit(main,signal)
     if(result==='ended'){s.done=true;s.deaths++;return}
     if(result==='heart')signal('impact',why)
    }
    s.z=o.z-1.04;s.boost=0
    if(o.k==='rock'&&z>125)s.cart=Math.min(s.cart,s.z-6)
    return
   }
   if(o.k==='gap'){
    if(d<0&&d>-4.1&&s.y<=0){hurt('Hueco · Salta');return}
    continue
   }
   if(Math.abs(d)>1.15||dx>(o.k==='line'?redSheetHalfWidth:s.spin>0&&s.double&&o.k==='wood'?4:.93))continue
   if(o.k==='pit'){
    if(s.y>0)continue
    s.tunnel=true;s.tx=1.6;s.y=s.v=0;o.used=true;return
   }
   if(o.k==='stack'){
    if(s.slam&&s.y<1.8){o.used=true;earn();signal('burst','¡Torre rota!')}
    continue
   }
   if(o.k==='shell'||o.k==='bounce'){
    if(s.v<=0&&old>.28&&s.y<=.65){
     o.used=true
     if(o.k==='shell'){
      s.flipped=.65
      s.y=shellTop
      s.v=o.label==='alto'?14:9.9
     }else s.v=9.5
     s.jumps=1;s.slam=false;earn();pop('¡Rebote!')
    }else if(o.k==='shell'&&!s.y&&d<0){hurt('Tortuga · Salta encima');return}
    continue
   }
   if(o.k==='feather'||o.k==='roof'){
    if(s.y<o.y)continue
    if(o.k==='roof'){s.z=37;s.y=2;s.v=0;s.roof=1;earn(4);pop('Atajo +4')}
    else if(++s.feathers===3&&!featherShieldGranted){featherShieldGranted=true;main.shield++;pop('Tres plumas · escudo')}
    earn()
   }else{
    if(s.y>.6)continue
    switch(o.k){
     case 'spin':if(s.spin<=0)continue;s.double=true;pop('Giro doble');break
     case 'wood':case 'bank':
      if(!s.slam&&s.spin<=0)continue
      earn();signal('burst',s.double&&o.k==='wood'&&o.z===15?'¡Tres cajas! +3':'¡Caja rota! +1');if(o.k==='bank'){s.check=o.z+1;s.bank=s.gold;pop('Punto guardado')}break

     case 'iron':if(!s.slam)continue;earn(2);signal('burst','¡Hierro roto! +2');pop('Hierro +2');break
     case 'well':
      if(!s.slam)continue
      o.used=true
      s.wellOpening=.38
      s.y=s.v=0
      s.slam=false
      signal('shatter','¡Losa rota! · Pozo abierto')
      s.flash='¡Losa rota!'
      s.ttl=1.3
      return
     case 'rock':if(s.spin<=0&&!s.slam){if(d<=0){hurt('Roca · Gira');return}continue}s.deflect=.62;earn(2);signal('burst','¡Roca rota! +2');pop('Desvío +2');break
     case 'dye':if(d>.35||!ready||gate!==o)continue;s.dye=1;s.dyed=20;pop('¡Tinte rojo!');break
     case 'line':
      if(d>0||gate!==o||!ready||!s.dye)continue
      s.dye=1;s.dyed=20
      for(const other of objects)if(other.k==='line'&&other.z===o.z)other.used=true
      earn(3);s.check=o.z+1;s.bank=s.gold;pop(o.x>0?'¡Rojo! 1/2 · +3':'¡Rojo! 2/2 · +3');break
     case 'mud':s.boost=s.momentum=0;s.slow=1.5;break
     case 'ramp':s.boost=1;break
    }
   }
   o.used=true
  }
  if(z>17)s.double=false; if(!s.y)s.slam=false
  if(s.z>=end){
   s.gem=!s.deaths&&!left();if(s.gem){main.shards=Math.min(3,main.shards+1);earn(10)}
   main.coins+=s.gold;s.done=true;signal(s.gem?'gem':'good');finish()
  }
 }
 return {s,river,objects,step,jump,down,left,rooftop,get tip(){return s.tip},trail:{name:'Los techos'},index:0}
}
export function paintRoad(c:CanvasRenderingContext2D,g:ReturnType<typeof pilgrimage>,main:any,w:number,h:number){
 const {s,river,objects}=g,{box,line,poly,oval,at,text,draw}=ink(c)
 const sky=c.createLinearGradient(0,0,0,h),night=s.tunnel
 sky.addColorStop(0,night?'#131732':'#588faf');sky.addColorStop(1,night?'#406877':'#fff0ca')
 c.fillStyle=sky;c.fillRect(0,0,w,h)
 const base=h*.77,u=Math.min(w/7.7,h/7.6),mid=w*.5
 const tags:number[][]=[]
 function tag(str:string,x:number,y:number,color='#23304a'){
  if(!(str=caption(str)))return
  const f=clamp(u*.29,12,18),pic=signRoom(str,f),width=str.length*f*.63+17+pic
  x=clamp(x,width/2,w-width/2)
  let way=-1;for(let i=0;i<8;i++){const on=tags.find(([p,q,r])=>Math.abs(p-x)<(r+width)/2+3&&Math.abs(q-y)<f*2.1);if(!on)break;y=on[1]+way*f*2.15;if(way<0&&signFilter&&y-f*1.05<safeTop(w,h)){way=1;y=on[1]+f*2.15}} // two signs never lie on each other, and never behind the word bar
  tags.push([x,y,width])
  box(x-width/2,y-f,width,1.6*f,color,6);text(str,x+pic/2,y+.14*f,f,'#ffefcd');if(pic)painter!.word(c,str,x-width/2+pic/2+2,y-.2*f,f*2.5)
 }
 if(night){
  // The well room is wider than an upright phone: the picture walks along with him, so both arches are seen whole.
  const a=Math.max(w/14,u*.86),side=u*.75,room=14*a+2*side,look=clamp(a*(1+s.tx)+side-w/2,0,Math.max(0,room-w)),X=(v:number)=>v*a+side-look+Math.max(0,w-room)/2
  const cellar=painter?.back(c,w,h,main.level,99,look*.5,0)&&painter.slab(c,-u,base,w+2*u,h,u,main.level,look,99)
  if(!cellar)for(let j=-1;j<16;j++){box(X(j),base,a-2,h,'#19203c');line('#466074',3,X(j),base,X(j)+a,base)}
  for(const j of [1,13]){
   const door=X(j)
   if(cellar){at(door,base,u*.0145,()=>draw('arch'));tag(j===1?'entrada':'salida',door,base-u*3);continue}
   box(door-a*.8,base-u*2,a*1.6,u*2,'#0b122b',a*.6)
   tag(j===1?'entrada':'salida',door,base-u*3)
  }
  if(cellar)at(X(7),base+u*.05,u*.0135,()=>draw('boulder'));else box(X(6),base-u*.4,2*a,.4*u,'#bc7954')
  const go=stride(s,s.tx,s.t,s.push),x=X(1+s.tx)
  oval(x,base,u*.4,u*.09,'#0d0a2466')
  at(x,base-s.y*u,u*.014,()=>{c.scale(go.dir,1);if(!robe(c,{...main,clock:s.t,v:s.v,ground:!s.y,vx:go.vx,front:false,spin:s.spin}))draw('runner',s.t)});return
 }
 dawn(c,w,h,h*.22,s.z,river)
 if(world('road',c,w,h,g,true,{...ink(c),sign:caption,top:safeTop(w,h),veil:(color:string,on:boolean,much:number)=>veil(c,w,h,color,on,much),hero:dress.paint?(x:number,y:number,k:number,t:number,wet:boolean)=>rearHero(c,s,x,y,k,t,wet):null}))return
 const horizon=h*(painter&&h>w?.25:.16),rise=Math.max(0,headroom(w,h,u,.012)-(h*.81-(s.y+(river?s.liftY:0))*u)),deep=h*.81-horizon+rise,land=!!painter?.far(c,w,horizon+deep*.155,main.level,s.room||0,s.x*w*.02)
 if(!land){
 oval(.73*w,horizon*.8,u*.68,u*.68,'#ffdda0')
 for(let i=0;i<16;i++){
  const x=(i/12*w-s.z*1.3+w*3)%(w*1.25)-.1*w
  oval(x,horizon+u*.65,u*2,u*(1+Math.sin(i*7)*.5),'#688883')
 }
 box(0,horizon,w,h,river?'#25433a':'#664148')
 dawn(c,w,h,horizon,s.z,river)
 }
 const project=(d:number)=>u*7/(7+d)
 function strip(d:number,e:number,a:number,b:number,col:string,raw=false){
  if(land&&!raw&&painter!.band(c,main.level,col,a,b,d,e-d,s.z,(x,f)=>({x:mid+x*project(f),y:horizon+(deep/u)*project(f),l:project(f)}),h))return
  const m=project(d),n=project(e)
  poly(col,mid+a*m,horizon+(deep/u)*m,mid+b*m,horizon+(deep/u)*m,mid+b*n,horizon+(deep/u)*n,mid+a*n,horizon+(deep/u)*n)
 }
 for(let j=Math.floor(s.z)+34;j>=s.z-6;j--){
  const d=j-s.z
  if(land)strip(d,d+1,-60,60,river?'#93ad49':'land')
  if(land&&!river&&objects.some(o=>o.k==='gap'&&j>=o.z&&j<o.z+4))strip(d,d+1,-3,3,'#2a1b33',true)
  if(!objects.some(o=>o.k==='gap'&&j>=o.z&&j<o.z+4)){
   strip(d,d+1,-3,3,river?(j%2?'#27869d':'#308ea3'):j<3?'#dba16c':j%2?'#b96642':'#ce8050')
   if(river){
    for(let k=0;k<10;k++){
     const x=2.65*Math.sin(j*47+k*9)+.1*Math.cos(s.t*3+k)
     strip(d+k*.09,d+k*.09+.034,x,x+.28,Math.abs(x-1)<.45?'#ffdd94ab':'#a3e3d456')
    }
   }else if(j>=3&&!land)for(let l=-3;l<3;l++){
    strip(d,d+1,l,l+.08,'#773644')
    strip(d,d+1,l+.08,l+.19,'#ffb47398')
    strip(d,d+.12,l,l+1,'#64223588')
   }
   if(!river&&!land)for(const l of [-3,2.85])strip(d,d+1,l,l+.15,'#ffda91')
  }
  if(j%5===0)for(const l of [-4,4])at(mid+l*project(d),horizon+(deep/u)*project(d),project(d)*.015,()=>{if(river&&land){if(j%10===0){c.translate(l*24,0);draw('art:r-swamptree:270')}else draw('art:r-reedpond:150')}else if(river){oval(0,0,79,24,'#508552');for(let n=-2;n<=2;n++)line('#91b25d',6,n*17,0,n*20,-40-20*Math.cos(j+n))}else draw('house',s.t)})
 }
 if(land&&!river)for(const o of [...objects].reverse())if(o.k==='gap'&&o.z-s.z<30&&o.z+4-s.z>-4)painter!.pit(c,'roof',-3,3,o.z-s.z,o.z+4-s.z,s.z,(x,y,f)=>{const l=project(f);return{x:mid+x*l,y:horizon+(deep/u-y)*l,l}},h)
 if(land)painter!.mist(c,main.level,w,h,horizon+(deep/u)*project(34));else lightRoad(c,w,h,horizon+(deep/u)*project(35),river)
 if(river&&s.z>50&&s.z<82){
  for(const [index,offset] of [0,.7,1.4].entries()){
   const distance=81.4+offset-s.z
   if(distance<-.8)continue
   const scale=project(distance)
   at(mid+(1.76+index*.45)*scale,horizon+(deep/u)*scale,
    scale*.012,()=>draw('boulder',0))
  }
 }
 if(!river&&s.z>rooftop.start-25&&s.z<rooftop.end+2){
  const from=project(Math.max(-6,rooftop.start-s.z)),to=project(rooftop.end-s.z)
  const base=deep/u-rooftop.height
  const foot=project(Math.max(0,rooftop.start-s.z)),half=rooftop.halfWidth;let tiles=land
  if(land&&s.z<rooftop.start){c.beginPath();c.rect(mid-half*foot,horizon+base*foot,2*half*foot,rooftop.height*foot);tiles=painter!.solid(c,main.level,'#8a5a3a',foot,mid-half*foot,horizon+base*foot)}
  if(tiles)for(let j=rooftop.end-1;j>=Math.max(rooftop.start,Math.floor(s.z)-6);j--){const d=Math.max(-6,j-s.z);painter!.band(c,main.level,j%2?'#b96642':'#ce8050',-half,half,d,j+1-s.z-d,s.z,(x,f)=>({x:mid+x*project(f),y:horizon+base*project(f),l:project(f)}),h)}
  else poly('#83493b',mid-rooftop.halfWidth*from,horizon+base*from,
   mid+rooftop.halfWidth*from,horizon+base*from,
   mid+rooftop.halfWidth*to,horizon+base*to,
   mid-rooftop.halfWidth*to,horizon+base*to)
 }
 const notes:[string,number,number,string][]=[]
 for(const o of [...objects].sort((a,b)=>b.z-a.z)){
  const d=o.z-s.z
  if(o.used&&o.k==='shell'&&d>-2){at(mid+o.x*project(d),horizon+(deep/u)*project(d),project(d)*.012,()=>{c.scale(1,-.6);draw('turtle',s.t)});continue}
  if(o.k==='bomb'&&o.used&&d>-2&&o.timer&&s.t-o.timer<.5)at(mid+o.x*project(d),horizon+(deep/u)*project(d),.9,()=>draw('fire',s.t))
  if(o.used||d>25||d< -2)continue
  const a=project(d),x=mid+a*o.x,waterY=horizon+a*deep/u
  const sinking=o.k==='sink'&&o.timer
   ? .43*(1-clamp((o.timer-s.t)/(o.label==='rápido'?1.3:2),0,1)) : 0
  const lift=o.k==='lift' ? .8*(1+Math.sin(s.t*3)) : 0
  const y=waterY-a*(o.y+lift-sinking)
  if(lift>0){
   oval(x,waterY,a*.84,a*.18,'#bdf2f0a0')
   for(let jet=-2;jet<=2;jet++){
    const spray=lift*(.77+.23*Math.cos(s.t*8+jet))
    line('#9ce3e8c0',Math.max(2,a*.07),x+jet*a*.2,waterY,x+jet*a*.25,waterY-a*spray)
   }
  }
  if(o.k==='bomb')(s as any).blastAt={u:x/w,v:(y-a*.75)/h}
  oval(x-a*.13,horizon+a*(deep/u),a*.56,a*.15,'#14203562')
  at(x,y,a*.013,()=>{
   
   if(o.k==='gate'||o.k==='bankSide')draw(o.x>0?'east':'west',s.t)
   else if(o.k==='line'){const k=.89*redSheetHalfWidth/.93;c.scale(k,k);draw(o.label==='rojo'?'clothred':'clothblue',s.t)} // as wide as the cloth that stops him
   else if(o.k==='dye'){oval(0,2,92,28,'#7d0f1c');oval(0,0,84,23,'#d8202c');oval(-18,-6,40,8,'#f4606a');at(0,-6,.8,()=>draw('redDye',s.t))}
   else if(o.k==='bank'){draw('crate',s.t);at(0,-58,.62,()=>draw('checkpoint',s.t))}
   else if(o.k==='pull'){c.translate(0,34);const q=1.16+.03*Math.sin(s.t*3);c.scale(q,q);draw('whirlpool',s.t)}
   else if(o.k==='snap'){const q=1+.05*Math.sin(s.t*4);c.scale(q,q);draw('snapper',s.t)}
   else if(o.k==='ducklow'||o.k==='branch'){c.translate(0,o.k==='ducklow'?-72:0);const k=o.z>=150?.84:1.32;for(const side of [-1,1])at(side*110*k,0,k,()=>{c.scale(side,1);draw('longlog',s.t)})} // two long trunks end to end, never one stretched
   else if(o.art)draw(o.art,s.t)
  })
  if(o.k!=='dye'&&o.k!=='line'&&o.label&&d>1&&d<10&&(o.k!=='duck'||d<6))notes.push([o.timer&&o.k==='bomb'?'¡Explota! '+Math.ceil(s.fuse):o.label,x,y-a*(o.k==='line'?2.35:1.45),o.label==='rojo'?'#a72727':o.label==='azul'?'#194282':'#22304a'])
 }
 const x=mid+s.x*u,y=horizon+deep
 oval(x,y,u*.44,u*.13,'#31203277')
 const avatarLift=s.y+(river?s.liftY:0),high=y-avatarLift*u-u*1.9,noteY=safeTop(w,h)+u*.42
 for(const [str,tx,ty,col] of notes)if(ty-u*.3>safeTop(w,h)&&!(Math.abs(tx-x)<u*.8&&ty>high-u*.3&&ty<high+u*2.1)&&!(s.ttl>0&&ty<noteY+u*.55))tag(str,tx,ty,col)
 at(x,y-avatarLift*u,u*.012,()=>{
  if(river){c.rotate(s.vx*.035);at(0,land?16:12,land?1.15:.7,()=>draw('raft',s.t));c.translate(0,-21);c.scale(.97,.97)}
  if(s.slide>0&&!dress.paint)c.scale(1,.55)
  if(!robe(c,{...main,clock:s.t,v:s.v,ground:!s.y,rafting:river,spin:s.spin,slide:s.slide},true))draw('boy',s.t)
  if(s.dye>0&&s.slide<=0&&s.spin<=0)at(0,-38,.5,()=>draw('redDye',s.t)) // the pot of red dye on his back: part of the task, so it must be seen
 })
 if(!river&&s.z>125){ // the runaway cart comes from behind: it catches up beside him
  const near=clamp((s.z-s.cart)*.12,0,2.4),k=s as any;k.beside=(k.beside??-1.7)+((s.x>.5?-1.7:s.x<-.5?1.7:k.beside<0?-1.7:1.7)-(k.beside??-1.7))*.07 // on the free side of the road: seen, and never over him
  at(mid+k.beside*u+Math.sin(s.t*9)*u*.03,y+u*(.72+near),u*.019,()=>{c.rotate(.03*Math.sin(s.t*13));draw('wagon',s.t)})
 }
 if(river)tag(s.logTime>0?'¡Tronco! '+s.logTime.toFixed(1)+' s':s.crumbs+' / 2 patos',mid,signFilter?signTop(w,h)+14:h*.056);else if(s.guide&&s.dye>0)tag('Rojo · '+Math.ceil(s.dyed)+' s',mid,signFilter?signTop(w,h)+14:h*.056)
 if(s.ttl>0)tag(s.flash,mid,signFilter?noteY+(river||s.guide&&s.dye>0?u*.5:0):h*.40,'#175852')
}
