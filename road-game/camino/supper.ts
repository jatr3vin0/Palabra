import {scene} from './scene.ts'
import {clamp} from './route.ts'

const words=['pan','sopa','agua']
const dishes=['bread','soup','water']
const counter=[1.04,2.42,3.83]
const stackX=4.15

export function supperAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,say,near,next,note,gain,win,emit}=g
 const sacks=[2.75,3.47],served=new Set<number>()
 let basket=0,lift=0,foundLift=false,sack=-1,stack=0,stackTime=0,sinking=false,support=0,fallen=0,charge=0,low=false
 let ball=1,bx=0,by=0,bv=0,kick='',defender=true,gate=false,scored=false,ladder=0
 let dish=-1,timer=34,combo=0,tilt=0,spill=-1,slide=0,flour=-1,flourV=0,washed=0,traffic=0,guestClock=0
 let darkFloors=0
 const wanted=()=>words.findIndex((_,i)=>!served.has(i))
 const stackHeight=()=>stack*.57*Math.min(1,stackTime/3)
 const descending=()=>s.a%3.8<2.05
 const diner=()=>3.72+guestClock%5.15
 const returning=()=>8.72-(guestClock+1.35)%4.4
 const closing=()=>served.size===3
 const nearSpill=()=>spill>=0&&near(spill,1.05)&&!s.y
 s.x=2.46;s.sky='#a55539'

 function resetStack(){
  stack=0
  sacks[0]=2.75;sacks[1]=3.47
  if(sack>=0)sacks[sack]=-1
  sinking=false
 }
 function clearFloor(){
  spill=-1;slide=0;flour=-1;flourV=0;washed=.7
  note('Harina · Suelo seco');emit('wood')
 }
 function kitchen(){
  s.art='';s.scale=1;s.pace=1;timer=34
  next()
 }
 function activatePlate(){
  if(gate)return
  gate=true
  note('Pulsador · Reja abierta');emit('wood')
 }
 g.logic=dt=>{
  s.score=!s.room?(foundLift?'Panes '+basket+'/3 · ':'')+'Sacos '+stack+'/2':s.room===1?'Balón · '+(scored?'Gol':gate?'Reja abierta':'Pulsador'):'Cocina '+Math.ceil(Math.max(0,timer))+' s · '+served.size+'/3'
  if(!s.room){
   if(!foundLift&&s.x<1.24){
    foundLift=true;emit('callout','Tres panes');note('Montacargas oculto · Tres panes')
   }
   if(lift>0){
    lift+=dt;s.x=1.62;s.y=lift*2.92;s.v=0
    if(lift>=1.18){gain(4);note('Tres panes · Atajo +4');next()}
    return
   }
   const height=stackHeight()
   const onPlatform=support===1&&near(2.04,.38)||support===2&&near(stackX,.51)&&stack>0
   if(onPlatform&&s.v<=0){s.y=support===1?1.08:height;s.v=0}
   else if(!onPlatform)support=0
   if(!support&&s.v<=0){
    if(near(2.04,.34)&&s.y>1.01&&s.y<=1.14){
     support=1;s.y=1.08;s.v=0
     if(!low){low=true;gain();note('Bajo · +1')}
    }
    if(near(stackX,.51)&&height>0&&s.y>=height-.13&&s.y<=height+.12){support=2;s.y=height;s.v=0}
   }
   say(foundLift&&near(1.3,.97)&&basket<3?'Tres panes para el montacargas.':basket===3&&near(1.62,.42)?'Sube al montacargas.':support===2?'Mantén Acción · Salta a alto.':'Empuja y apila dos sacos.')
   if(s.action){
    if(near(.65,.28)&&s.art===''&&basket<3){s.art='bread';note('Pan · Llévalo al montacargas')}
    else if(near(1.62,.34)&&s.art==='bread'){
     s.art='';basket++;note(basket+' de 3 panes');if(basket===3)emit('callout','Tres panes')
    }
    else if(near(1.62,.32)&&basket===3&&!s.art){lift=dt;emit('wood')}
    else if(sack>=0&&near(stackX,.58)){
     sack=-1;s.art='';stack++;stackTime=8;sinking=false;emit('wood');note('Saco '+stack+'/2')
    }else if(!s.art&&stack<2){
     sack=sacks.findIndex(x=>x>=0&&near(x,.36))
     if(sack>=0){sacks[sack]=-1;s.art='sack'}
    }
   }
   if(!s.y&&s.axis&&!s.art){
    for(let i=0;i<sacks.length;i++){
     if(sacks[i]>=0&&near(sacks[i],.27)&&Math.sign(sacks[i]-s.x)===s.axis)sacks[i]=clamp(sacks[i]+s.axis*dt*1.6,2.42,3.69)
    }
   }
   if(stack){
    stackTime=Math.max(0,stackTime-dt)
    if(stackTime<=3&&!sinking){sinking=true;emit('callout','Se hunde');note('Se hunde · ¡Sube!')}
    if(!stackTime)resetStack()
   }
   if(s.held&&support===2&&!s.art)charge=Math.min(1.6,charge+dt)
   s.scale=s.held&&support===2?.84:1
   if(s.tap&&support){
    s.v=support===2&&charge>.47?charge>1.34?14:10.9:8
    support=0;charge=0;s.scale=1
   }
   if(s.y>4.38&&s.v>0){
    const result=g.damage();if(result==='ended')return
    s.v=-4;fallen=1.1;resetStack();emit('shatter','¡Cayeron los sacos!');note('Techo · Carga más corta')
   }
   fallen=Math.max(0,fallen-dt)
   if(s.x>5.63&&s.x<7.1&&s.y>=3&&s.y<3.28&&s.v<=0){s.scale=1;s.art='';next()}
  }else if(s.room===1){
   say(scored?descending()&&!ladder?'Espera · Baja el huésped':'Sube por la escalera.':s.art?'Acción · Rueda. Salta y lanza alto.':'Lleva el balón al pulsador.')
   if(s.action){
    if(!s.art&&near(ball,.53)&&Math.abs(s.y-by)<.7){
     s.art='ball';ball=-2;bx=bv=by=0;note('Balón en mano')
    }else if(s.art==='ball'){
     const airborne=s.y>.12
     ball=s.x;bx=s.dir*(airborne?7.4:5.7);bv=airborne?2.7:0;by=airborne?s.y+.2:0
     kick=airborne?'alto':'rueda';s.art='';emit('wood')
    }
   }
   if(!s.art&&ball>=.2){
    if(Math.abs(bx)<.16&&s.axis&&near(ball,.28)&&!s.y){bx=s.axis*5.9;kick='rueda';emit('wood')}
    const prior=ball
    ball=clamp(ball+bx*dt,.24,9.4)
    if(by>0||bv>0){
     bv-=10.8*dt;by=Math.max(0,by+bv*dt)
     if(!by){bv=0;bx*=.72;emit('wood')}
    }else bx*=Math.pow(.69,dt)
    if((ball===.24||ball===9.4)&&bx){bx=-bx*.34;emit('wood')}
    if(prior<5.08&&ball>=5.08&&by<.66)activatePlate()
    if(prior<4.58&&ball>=4.58){
     if(by>.54&&!gate){bx=-bx*.62;note('Rebota · Rueda por debajo');emit('wood')}
     else if(by<=.54){note('Por debajo de la reja');emit('wood')}
    }
    if(defender&&ball>=5.63&&prior<5.63){
     if(by>.62){defender=false;emit('shatter','¡Fuera el guardián!');note('¡Fuera! · Tiro alto')}
     else{bx=-bx*.63;note('El guardián devuelve el balón');emit('wood')}
    }
    if(ball>=7.42&&prior<7.42&&!defender&&!scored){
     scored=true;bx=0;ball=7.46;by=bv=0
     gain(kick==='alto'?3:1);note(kick==='alto'?'¡Gol alto! +3':'¡Gol! +1');emit('bell')
    }
   }
   if(defender&&gate&&near(5.63,.34)&&s.y<.45&&s.axis>0&&s.inv<=0){
    g.hit(4.65)
    note('Guardián · Salta o lanza el balón por arriba')
   }
   if(!gate&&s.x>4.26){s.x=4.26;note('Abre la reja con el balón')}
   if(scored&&s.x>7.8&&!ladder){
    if(descending()){s.x=7.8;if(s.ttl<=0)note('Espera · Escalera ocupada')}
    else ladder=dt
   }
   if(ladder){
    ladder+=dt;s.x=8.25;s.y=ladder*2.64;s.v=0
    if(ladder>.83)kitchen()
   }
  }else{
   washed=Math.max(0,washed-dt);traffic=Math.max(0,traffic-dt);timer-=dt
   s.pace=s.held?.56:1
   guestClock+=dt*(closing()?3.65:1.55)
   if(nearSpill()){
    slide+=((s.axis*2.5)-slide)*Math.min(1,dt*(s.held?8:3))
    s.x=clamp(s.x+slide*dt,.2,9.8)
   }else slide=0
   if(flour>=0){
    flour+=flourV*dt
    if(spill>=0&&Math.abs(flour-spill)<.46)clearFloor()
    else if(flour<.1||flour>9.9){flour=-1;flourV=0;note('Harina fuera · Apunta al derrame')}
   }
   if(timer<=0){
    if(closing()){
     s.x=5.05;s.y=s.v=0;timer=7.5;darkFloors=0
     note('Cerrado · Vuelve a correr');emit('bad')
    }else{timer=26;combo=0;note('Sin propina · Sigue sirviendo')}
   }
   if(closing()){
    const dim=timer<1.35?3:timer<3.25?2:timer<5.25?1:0
    if(dim>darkFloors){darkFloors=dim;emit('wood')}
    say('¡Cerramos! Salta al visitante y llega a la salida.')
    if(near(diner(),.42)&&!s.y&&traffic<=0){s.x=5.05;traffic=.8;note('¡Salta al visitante!')}
    if(s.x>9){if(combo===3)main.shield=(main.shield||0)+1;if(basket===3)main.hints=(main.hints||0)+1;win()}
    return
   }
   say(s.art==='sack'?'Harina · Lanza sobre la sopa.':dish>=0?'Despacio · Mantén Acción sobre la viga.':'Recoge '+words[wanted()]+' · Acción')
   if(s.action){
    if(s.art==='sack'){flour=s.x;flourV=s.dir*5.8;s.art='';note('¡Harina!')}
    else if(!s.art){
     if(near(.38,.28)||near(5.02,.26)){s.art='sack';note('Harina recogida')}
     else if(nearSpill())note('Derrame · Busca la harina')
     else{
      dish=counter.findIndex((x,i)=>!served.has(i)&&near(x,.56))
      if(dish>=0){s.art=dishes[dish];tilt=0}
      else note('Falta '+words[wanted()])
     }
    }
   }
   if(near(diner(),.38)&&!s.y&&!s.held&&traffic<=0){
    traffic=1.65;timer-=1.5;spill=s.x
    if(dish>=0)tilt+=.48
    note('Sopa derramada · −1,5 s');emit('impact')
   }
   if(near(diner(),.46)&&!s.y&&s.held&&s.axis)s.x=clamp(s.x-s.axis*dt*1.62,.2,9.8)
   if(dish>=0){
    if(s.tap)tilt+=.56
    tilt=Math.max(0,tilt+dt*(s.held?-1.4:Math.abs(s.axis)*.73))
    if(tilt>1){spill=s.x;s.art='';combo=0;note('¡Derrame! Vuelve por '+words[dish]);dish=-1;emit('bad')}
    else if(near(8)){
     const timely=dish===wanted()
     combo=timely?combo+1:0;served.add(dish);gain(Math.max(1,combo))
     note(words[dish]+(timely?' · +'+combo:' · sin cadena'))
     dish=-1;s.art=''
     if(closing()){timer=7.5;darkFloors=0;emit('bell');emit('callout','¡Cerramos!')}
    }
   }
  }
 }
 g.paint=({icon,rect,label,line,X,Y})=>{
  if(!s.room){
   if(foundLift){
    icon('bread',.66,0,'pan')
    rect(1.26,lift*2.92-.12,.73,.15,'#be7845')
    label(1.62,lift*2.92+1.45,'tres panes')
    for(let i=0;i<basket;i++)icon('bread',1.32+.24*i,lift*2.92,'',.36)
   }else{
    rect(.31,0,1.53,1.71,'#614733')
    label(1.07,2.66,'despensa')
   }
   rect(1.65,.93,.79,.15,'#8c5d43');label(2.04,2.07,'bajo')
   for(const x of sacks)if(x>=0)icon('sack',x)
   for(let i=0;i<stack;i++)icon('sack',stackX,stackHeight()*i/stack,'',.8)
   if(sinking)label(stackX,1.55,'se hunde')
   if(fallen)for(let i=0;i<3;i++)icon('sack',5.28+i*.42,Math.max(0,fallen*2.6-i*.22),'',.58)
   rect(5.63,2.86,1.47,.18,'#78432b');label(6.37,4.01,'alto')
  }else if(s.room===1){
   if(defender)icon('guard',5.63,0,'guardián')
   if(!s.art)icon('ball',ball,by)
   icon('switch',5.08)
   rect(4.39,0,.19,2.62,'#a27155');rect(4.83,0,.19,2.62,'#a27155')
   rect(4.57,gate?2:.48,.26,1.55,'#755043')
   label(4.69,2.96,'reja')
   label(5.12,2.08,'pulsador')
   icon('gate',7.33,0,'gol')
   for(let j=0;j<6;j++)line('#c49870',2,X(8),Y(j*.48),X(8.56),Y(j*.48))
   line('#a87350',4,X(8),Y(0),X(8),Y(2.64));line('#a87350',4,X(8.56),Y(0),X(8.56),Y(2.64))
   if(descending()&&!ladder)icon('neighbor',8.28,2.54*(1-s.a%3.8/2.05),'espera')
  }else{
   dishes.forEach((k,i)=>{
    if(!served.has(i)&&i!==dish)icon(k,counter[i],0,words[i])
    if(!served.has(i))icon(k,4.15+i*1.05,3.15,words[i],.62)
   })
   icon('neighbor',diner(),0,'entrada')
   icon('soup',diner(),.66,'',.45)
   icon('neighbor',returning(),.92,'salida',.73)
   icon('soup',returning(),1.41,'',.37)
   if(!closing()){
    if(s.art!=='sack'){
     icon('sack',.38,0,'',.6)
     icon('sack',5.02,0,'',.62)
     label(5.02,3.18,'harina')
    }
    rect(4.2,-.15,3.1,.15,'#9a6946');label(6.25,2.25,'despacio')
   }
   if(washed>0){icon('dust',s.x);label(s.x,1.7,'seco')}
   if(dish>=0){
    line('#f5b375',5,X(s.x-.55),Y(1.21+s.y+tilt*.34),X(s.x+.55),Y(1.21+s.y-tilt*.34))
    for(let i=0;i<3;i++)icon('water',s.x-.35+i*.34,1.19+s.y-tilt*(i-1)*.21,'',.27)
   }
   if(flour>=0)icon('sack',flour,.46,'',.54)
   if(spill>=0)icon('pool',spill,0,'',.89)
   icon('table',8)
   if(closing()){
    icon('gate',9)
    label(8.05,3.75,'Cierra en '+Math.ceil(Math.max(0,timer))+' s')
   }
  }
 }
 g.over=({box,w,h})=>{
  if(!closing())return
  for(let floor=0;floor<darkFloors;floor++)box(0,floor*h/3,w,h/3,'#24143b9f')
 }
 g.measure=()=>served.size
 return Object.assign(g,{innState:()=>({basket,lift,foundLift,stack,stackTime,sack,sacks:sacks.slice(),support,low,ball,bx,by,gate,defender,scored,ladder,descending:descending(),dish,combo,timer,tilt,spill,slide,flour,washed,guest:diner(),returning:returning(),guestClock,darkFloors,charge})})
}
