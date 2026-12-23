import {scene} from './scene.ts'

const shafts=[{left:3.73,right:4.43},{left:5.03,right:5.72},{left:6.81,right:7.51}]

export function cavernAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,hit,next,win,say,note,gain,main,emit}=g
 let warning=false,lit=false,stored=false,climb=0
 let mass=0,door=0,charge=0,ride=0,deep=false,air=7,key=2,ghost=.2,roll=0,plate=0,weak=0
 let rollingMass=0,branchPause=0,ledge=false,dismounted=false,floorDown=0,torch=-1,drop=0,shaft=-1
 const beetle=()=>4.4+2.8*(.5-.5*Math.cos(s.a*.96))
 const chargeHeight=()=>charge>1.2?14:charge>.5?11:7
 const airing=()=>near(4,.55)
 const shellHeight=1.42
 const shelfHeight=.62
 s.sky='#26233b'

 function openGallery(lower:boolean){
  deep=lower
  if(lower){
   const treasure=4+shaft
   air=7-shaft*.65
   gain(treasure);note('Sin regreso · Tesoro +'+treasure);emit('shatter','Bajada de la cueva')
  }
  else note('Paso alto · A salvo')
  s.scale=1
  s.pace=1
  drop=0
  ledge=false
  next()
 }
 g.logic=dt=>{
  s.score=!s.room?'Puertas '+door+'/2':s.room===1?'Carga '+charge.toFixed(1)+(ride?' · Monta '+ride.toFixed(1):''):s.room===2&&deep?'Aire '+Math.ceil(air):s.room===3?'Placa '+Math.ceil(Math.max(0,plate)):'Llave'
  if(s.room===0){
   say(door===2?s.art?'Lleva o deja la carga':'Sube por la enredadera':mass?'Lanza · Acción':door?'Toma la pesada · Acción':'Toma la ligera · Acción')
   s.pace=mass===2?.6:1
   if(s.action){
    if(door===2&&near(7)&&!mass){stored=!!s.art;s.art=stored?'':'fire';note(s.art?'Lleva la antorcha':'Antorcha guardada')}
    else if(!mass&&s.x<4&&!roll&&door<2){mass=s.x<2?1:2;s.art=mass===1?'stone':'rock'}
    else if(mass&&near(mass===1?3:1,.24))note('Solo una carga · Aléjate para lanzar')
    else if(mass){roll=s.x;weak=0;rollingMass=mass;s.art='';mass=0}
   }
   if(roll>0){
    roll+=dt*(rollingMass===1?8:4);weak+=dt
    if(roll>=6+door*2){
     if(rollingMass===door+1){door++;gain(2);emit('shatter',door===1?'Pared fina rota':'Pared gruesa rota')}
     else{if(g.reject(door?'pesada':'ligera'))return;note(door?'Usa la pesada':'Usa la ligera')}
     roll=weak=0
    }
    if(weak>.77){roll=weak=0;note('Lanza desde más cerca')}
   }
   if(door<2&&s.x>5.4+door*2)s.x=5.4+door*2
   if(door>=2&&s.x>8.5){
    if(s.art){s.x=8.4;note('Suelta la carga en el soporte ←')}
    else{
     climb+=dt;s.y=climb*4;s.v=0
     if(climb>.45){next();s.pace=1;plate=roll=weak=0}
    }
   }else climb=0
  }else if(s.room===1){
   if(drop>0){
    drop+=dt;s.pace=0;s.y=-4.6*drop*drop;s.v=0
    if(drop>.62)openGallery(true)
    return
   }
   if(branchPause>0){branchPause-=dt;s.y=2.4;s.v=0;s.x=3.18;return}
   say(ride?'¡Se mueve al temblar! Salta al otro lado.':ledge?'Alto · Salta sobre el escarabajo':'Mantén Acción para cargar. Salta hacia alto.')
   if(stored&&near(1)&&s.action){stored=false;lit=true;s.art='fire';note('Antorcha recuperada')}
   if(!s.y&&s.held)charge=Math.min(1.6,charge+dt)
   s.scale=s.held&&!s.y?.85:1
   if(s.tap&&s.v>0&&s.y<=8*dt){s.v=chargeHeight();charge=0}
   if(s.y>3.4&&s.x<3.55&&!dismounted){
    hit(1);s.y=.2;s.v=-5;ledge=false;emit('impact');note('¡Estalactita! · Reduce la carga')
   }
   const overLedge=s.x>=2.2&&s.x<=3.58
   if(!ride&&overLedge&&s.y>=2.29&&s.y<=2.44&&s.v<=0){s.y=2.4;s.v=0;ledge=true}
   if(ledge&&s.tap){s.v=7.8;ledge=false}
   if(!overLedge)ledge=false
   if(!ride&&!dismounted&&near(beetle(),.57)&&s.y>=shellHeight-.18&&s.y<=shellHeight+.21&&s.v<0){
    ride=dt;note('¡Sobre el escarabajo!')
   }
   if(ride){
    const previous=ride
    ride+=dt;s.x=beetle();s.y=shellHeight;s.v=0
    if(previous<2.96&&ride>=2.96){emit('callout','¡Se mueve!');emit('wood');note('¡Se mueve! · Salta')}
    if(s.tap){s.v=8.9;ride=0;dismounted=true}
    else if(ride>3.88){
     ride=0;s.x=3.18;s.y=2.4;s.v=0;ledge=true;branchPause=.42
     emit('impact');note('Te sacudió · Prueba otra vez')
    }
   }
   if(dismounted&&s.x>=8.34&&s.y>=1.1){openGallery(false);return}
   if(!ride&&!s.y){
    const mouth=shafts.findIndex(({left,right})=>s.x>=left&&s.x<=right)
    if(mouth>=0){
     shaft=mouth
     drop=dt
     say('Sin regreso · Baja a la galería')
    }
   }
  }else if(s.room===2){
   say(s.art==='fire'?'Lleva o suelta la antorcha antes de tomar la llave.':s.art==='key'?'Suelta la llave para dormir al guardián.':'Lleva la llave. Corre por el suelo frágil.')
   if(deep){
    const phase=s.a%4
    if(phase<2)warning=false
    if(phase>=2&&!warning){warning=true;emit('wood');emit('callout','¡Arriba!')}
    if(phase>3.12&&phase<3.58&&near(7,.6)&&!s.held&&s.inv<=0){hit(4);note('¡Derrumbe! · Cúbrete en el refugio')}
    if(s.tap&&near(1,.6)){s.v=Math.min(s.v,4.6);note('Sin regreso · La salida está al otro lado')}
    air=Math.max(0,air-dt*(lit?.55:1))
    if(!air){if(g.damage()==='ended')return;air=7;s.x=1;s.v=s.y=weak=0;ghost=.2;note('Sin aire · Busca el respiradero');emit('bad')}
   }
   if(airing()){air=7;if(!s.y){s.v=5;emit('hiss')}}
   if(s.action){
    if(s.art==='fire'){
     if(near(key))note('Solo una carga · Deja la antorcha a un lado')
     else{torch=s.x;s.art='';note('Antorcha en el suelo')}
    }
    else if(s.art==='key'){key=s.x;s.art='';note('Suelta · El guardián duerme')}
    else if(near(key)){s.art='key';emit('callout','¡La llave!');note('La llave despertó al guardián')}
    else if(torch>=0&&near(torch)){torch=-1;s.art='fire';note('Antorcha recuperada')}
   }
   if(s.art==='key'){
    ghost+=Math.sign(s.x-ghost)*dt*2.6*main.stats.enemySlow
    if(near(ghost,.5)&&!s.y&&s.inv<=0){hit(1);ghost=.2;note('Guardián · Suelta la llave')}
   }
   floorDown=Math.max(0,floorDown-dt)
   const onFragile=near(6)&&!s.y
   if(!weak&&onFragile&&!floorDown)emit('wood')
   weak=onFragile?weak+dt:0
   if(onFragile&&(weak>.6||floorDown)&&s.inv<=0){
    emit('shatter','Frágil');hit(4,'fall');weak=0;floorDown=1.3;note('¡Suelo frágil! · Cruza rápido')
   }
   if(s.x>8.5){
    if(s.art==='key'){s.art='';weak=0;ledge=false;next()}
    else{s.x=8.5;note('Cerrado · Trae la llave')}
   }
  }else{
   say('Sube a la repisa. Lanza a la placa y corre.')
   if(s.x>=2.8&&s.x<=5&&s.y>=.54&&s.y<=.66&&s.v<=0){s.y=shelfHeight;s.v=0;ledge=true}
   else if(s.x<2.8||s.x>5)ledge=false
   if(s.tap&&ledge){s.v=8;ledge=false}
   if(s.action){
    if(near(1)&&!roll&&plate<=0&&!s.art)s.art='rock'
    else if(s.art&&ledge&&s.x>=3.3&&s.x<=4.72){roll=s.x;s.art='';note('Lanzó · A la placa')}
    else note(s.art?'Lanza desde la repisa marcada':'← Toma la piedra')
   }
   if(roll){
    roll+=dt*4.4
    if(roll>5.92){roll=0;plate=2.2;emit('wood');note('Placa · ¡Corre!')}
   }
   if(plate>0){plate-=dt;if(plate<=0){emit('wood');note('Se cerró · Repite el lanzamiento')}}
   if(plate<=0&&s.x>8.5){s.x=8.5;if(s.ttl<=0)note('← Activa la placa')}
   if(s.x>9&&plate>0){if(deep)main.shield=(main.shield||0)+1;if(air>5)main.hints=(main.hints||0)+1;gain(4);win()}
  }
 }
 g.paint=({icon,rect,label,line,poly,X,Y})=>{
  if(!s.room){
   if(!roll&&door<2){
    if(mass!==1)icon('stone',1,0,'ligero')
    if(mass!==2)icon('rock',3,0,'pesado')
   }
   if(!door){
    rect(5.57,0,.86,1.95,'#846d65')
    line('#3c2f36',2,X(5.92),Y(1.87),X(6.13),Y(1.49),X(5.87),Y(1.17),X(6.13),Y(.88),X(6),Y(.44))
    label(5.95,2.25,'pared fina')
   }
   if(door<2){
    rect(7.51,0,.98,2.05,'#5c5264')
    for(let brick=1;brick<=3;brick++)line('#aa9593',1.8,X(7.56),Y(brick*.49),X(8.43),Y(brick*.49))
    if(door===1)label(8,3.35,'pared gruesa')
   }
   icon('vine',9,1,door===2?'sube':'')
   if(door===2&&!s.art)icon('fire',7,0,'lleva')
  }else if(s.room===1){
   if(stored)icon('fire',1,0,'recoge')
   rect(2.2,2.22,1.38,.18,'#a28377')
   label(2.85,3.18,'alto')
   for(let j=0;j<4;j++){
    const x=1.26+j*.59
    poly('#746779',X(x-.24),Y(4.07),X(x+.22),Y(4.07),X(x+.04),Y(3.37+(j%2)*.21))
    line('#b39da5',1.5,X(x-.18),Y(4),X(x+.04),Y(3.45+(j%2)*.21))
   }
   label(2.08,4.45,'muy alto')
   for(const {left,right} of shafts)rect(left,-.42,right-left,.52,'#17172b')
   label(5.16,.4,'↓ sin regreso')
   rect(8.34,1.19,1.46,.21,'#a28377')
   const shake=ride>2.96?.13*Math.sin(s.t*43):0
   icon('bug',beetle()+shake,.93,ride>2.96?'¡Se mueve!':'escarabajo')
  }else if(s.room===2){
   if(s.art!=='key')icon('key',key)
   if(torch>=0)icon('fire',torch,0,'antorcha',.62)
   icon('mask',ghost,0,s.art==='key'?'guardián':'duerme',s.art==='key'?1:.68)
   icon('fan',4,0,'aire')
   rect(5.16,0,1.68,.15,floorDown?'#191929':weak>0?'#eca464':'#a18a79')
   label(6,1,'frágil')
   label(3,1,'duro')
   if(deep){
    icon('rock',1,1.72,'sin regreso')
    rect(6.41,1.52,1.2,.24,'#776474')
    label(7,1.4,'refugio')
    if(s.a%4>2){
     const fall=s.a%4-2
     for(let j=0;j<3;j++)icon('rock',6.65+j*.34,Math.max(.05,3.48-fall*2.5-j*.34),'',.34+j*.07)
     icon('dust',7,Math.max(.2,2.1-fall),'¡arriba!')
    }
   }
   icon('door',9)
  }else{
   if(!s.art&&!roll&&plate<=0)icon('rock',1)
   rect(2.8,.44,2.2,.18,'#b08055')
   line('#ddba7a',2,X(3.3),Y(.64),X(4.72),Y(.64))
   label(4,.97,'lanza')
   rect(5.6,0,1.46,.15,plate>0?'#9ac0a3':'#816856')
   label(6.25,1,'la placa')
   if(plate>0)icon('rock',5.95+(2.2-plate)*.4,.17)
   rect(8.64,0,1.04,2.6,'#171a2d')
   rect(8.42,0,.22,2.7,'#a68a77')
   rect(9.68,0,.22,2.7,'#a68a77')
   rect(8.42,2.53,1.48,.21,'#a68a77')
   const lift=plate>0?Math.min(1,(2.2-plate)*5)*1.93:0
   rect(8.72,lift,.88,1.99,'#775941')
   for(let j=1;j<=3;j++)line('#b7986d',2,X(8.76),Y(lift+j*.48),X(9.56),Y(lift+j*.48))
  }
  if(roll){
   const light=s.room===0&&rollingMass===1
   const height=s.room===3?.42:Math.max(0,1+weak*(light?3.5:1.1)-weak*weak*(light?4:6))
   icon(light?'stone':'rock',roll,height,'',light?.75:1)
  }
 }
 g.over=({box,w,h})=>{
  if(s.room===2&&deep)box(0,0,w,h,'rgba(8,6,24,'+(.55*(1-air/7))+')')
  if(s.room===2&&deep)box(0,h*.92,w*air/7,7,air<2?'#ff9881':'#72d3df')
 }
 g.measure=()=>door
 return Object.assign(g,{cavernState:()=>({lit,stored,mass,charge,ride,beetle:beetle(),deep,air,key,ghost,roll,plate,weak,floorDown,ledge,dismounted,torch,drop,shaft})})
}
