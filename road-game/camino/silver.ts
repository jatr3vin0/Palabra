import {awardHeartPrize} from './heart-prizes.ts'
import {scene} from './scene.ts'
import {clamp} from './route.ts'

const checkpoints=[12,24,34,45,54,64,68,73,83]
const signs=['plata','izquierda','curva','salta','agáchate','señal','derecha','más plata','repara']

export function silverAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,main,near,say,gain,note,win,emit}=g
 const rivals=[
  {x:3.1,z:1.55,base:5.25,yielding:true,reply:0,block:0},
  {x:7.25,z:-1.25,base:5.1,yielding:false,reply:0,block:0}
 ]
 const switches=[0,0]
 let z=0,speed=4,load=0,turbo=0,damage=0,guard=false,pursuer=-10,guardX=8,end=100,repair=0
 let pending=false,pressTime=0,beam=false,finishCurve=false,clean=true,rail=1,pit=false
 let shortcut=false,detour=false,waiting=false,finished=false,lastPlace=0,payout=0,permitted=0,hits=0
 let fall=0
 main.shield??=0;main.hints??=0;s.sky='#372b45';s.x=5
 const green=()=>Math.sin(s.t*2.55)>.03
 const down=()=>z>85
 const position=()=>z+(shortcut?Math.min(6,Math.max(0,z-64)*.6):0)-(detour?Math.min(10,Math.max(0,z-73)):0)
 const leaderCount=()=>rivals.filter(r=>r.z>position()).length
 const speedWord=()=>speed<3.5?'lento':speed>6.5?'rápido':'bien'

 function damageCart(reason:string){
  hits++
  clean=false
  speed=2
  const result=g.damage()
  if(result==='shield')note(reason+' · Escudo')
  if(result==='heart'){damage=Math.min(3.3,damage+1);emit('impact',reason);note(reason+' · Rueda rota')}
 }
 function switchRail(index:number,late:boolean){
  switches[index]=late?2:1
  if(late){clean=false;speed=Math.min(speed,2.1);emit('impact','Chispas en la vía');note('Palanca tardía · Chispas')}
  else{
   rail=index===0?0:2
   emit('wood');note(index===0?'Vía izquierda abierta':'Vía derecha abierta')
  }
 }

 g.logic=dt=>{
  const old=z
  const straight=!(z>=28&&z<35)&&z<85
  turbo=Math.max(0,turbo-dt)
  if(s.action){
   const junction=z>=18&&z<24.48&&near(2,1.08)?0:z>=64.4&&z<68.52&&near(8,1.14)?1:-1
   const adjacent=rivals.find(r=>Math.abs(r.z-position())<1.92&&near(r.x,1.22)&&r.reply<=0)
   if(junction>=0&&!switches[junction])switchRail(junction,z>(junction?67.23:23.15))
   else if(z>36&&z<43.2&&near(2,1.04)&&load){note('Suelta · Plata −'+load);load=0}
   else if(adjacent&&straight){
    adjacent.reply=1.65
    emit('callout','¡Permiso!')
    note(adjacent.yielding?'Verde · Cede el paso':'Morado · Acelera')
    permitted++
   }else{pending=true;pressTime=0}
  }
  if(pending){
   if(s.held){
    pressTime+=dt
    if(pressTime>.2){pending=false;turbo=0}
   }else{
    pending=false;turbo=Math.min(2.5,turbo+.83)
    note('Impulso · '+Math.ceil(turbo*2))
    emit('wood')
   }
  }
  if(damage>0)s.x=clamp(s.x+Math.sin(s.t*13)*dt*damage*.91,.2,9.8)
  if(switches[0]===1&&z>=23.4&&z<25.6)s.x+=(2-s.x)*Math.min(1,dt*5.6)
  if(switches[1]===1&&z>=67.35&&z<69.15)s.x+=(8-s.x)*Math.min(1,dt*5.6)
  if(fall>0){
   fall=Math.max(0,fall-dt)
   s.y=-Math.sin(fall/.44*Math.PI)*.81;s.v=0
  }
  if(z>=53.9-5.7&&z<54&&!beam){beam=true;emit('callout','¡Agáchate!')}
  if(guard){
   pursuer+=dt*6.72
   guardX+=clamp(s.x-guardX,-1,1)*dt*1.4
   if(pursuer>position()&&near(guardX,.67)){guard=false;damageCart('Guardia de la señal')}
  }
  for(const [index,r] of rivals.entries()){
   r.reply=Math.max(0,r.reply-dt)
   const delta=r.z-position()
   const blocks=r.reply<=0&&delta>.02&&delta<2.25&&Math.abs(r.x-s.x)<1.6
   const desired=r.reply&&r.yielding?s.x<5?7.68:2.32:blocks?s.x:(r.yielding?3.05:7.4)+Math.sin(s.t*(r.yielding?1.46:1.12))*.99
   r.x=clamp(r.x+clamp(desired-r.x,-1,1)*dt*(blocks?2.68:1.63),1.3,8.7)
   const tracksPlayer=index===1&&z>65&&position()<92.5&&r.z<99.5
   const hill=tracksPlayer?clamp(speed+(1.12-delta)*1.82,.21,10.3):down()?7.09+clamp((position()-r.z)*.19,-.95,1.5):r.base
   r.z+=dt*(hill+(r.reply?r.yielding?-1.9:2.32:0))*main.stats.enemySlow
   if(blocks&&near(r.x,.61)&&delta<.97){
    speed*=Math.pow(.63,dt)
    r.block+=dt
    if(r.block<.13&&s.ttl<=0)note('Rival · Cambia de carril')
   }
  }
  const steep=down()
  const climb=z>76.6&&z<84.4&&detour
  const lean=steep?Math.abs(s.axis)*1.84:0
  const goal=(steep?7.16+load*.76-lean:5.22-load*(climb?.64:.37))+(turbo>0?3.16:0)-(s.held&&!steep?2.5:0)-damage*.4
  speed+=clamp(goal-speed,-8,8)*dt*2.24/(1+load*.48)
  speed=Math.max(0,speed)
  if(repair>0){
   repair-=dt
   speed=Math.min(speed,1.62)
   if(repair<=0){damage=0;note('Bien · Ruedas reparadas');emit('wood')}
  }
  if(z>61.5&&z<64&&s.x>6.7&&s.held){
   waiting=true
   speed=Math.min(speed,1.7)
   if(z>62.78){z=62.79;speed=0}
  }else if(!s.held)waiting=false
  if(!finishCurve&&steep&&z>end-4.75){
   finishCurve=true
   if(turbo&&speed>8.18&&s.x<6.14)damageCart('Curva final · Demasiado rápido')
  }
  z+=dt*speed
  const passed=(distance:number)=>old<distance&&z>=distance
  if(passed(12)&&near(5,1.1)){load++;note('Plata +1 · Más peso');emit('coin')}
  if(passed(24)){
   if(switches[0]===1){gain();note('Cambio de vía correcto');awardHeartPrize(main,'challenge',0,'Cambio de vía',emit)}
   else if(!switches[0]){switches[0]=2;speed=2.2;clean=false;note('Faltó la palanca · Chispas');emit('impact','Cambio de vía')}
  }
  if(passed(34)&&speed>6.5)damageCart('Curva rápida · Descarriló')
  if(passed(45)){
   if(speed<3.5){damageCart('Caída · Lento');fall=.44}
   else if(speed>6.5)damageCart('Muro · Rápido')
   else if(s.y<.19){damageCart('Faltó saltar');fall=.44}
   else{gain();note('Bien · Riel superado');emit('wood')}
  }
  if(passed(54)){
   if(!s.held||s.y>.45)damageCart('Tronco · Agáchate')
   else{note('Agachado · Tronco superado');emit('wood');awardHeartPrize(main,'challenge',1,'Pasa bajo el tronco',emit)}
  }
  if(passed(64)&&s.x>6.55){
   if(green()){shortcut=true;end-=6;note('Verde · Atajo de 6 m');emit('bell')}
   else{guard=true;pursuer=position()-4.35;guardX=8.2;note('Rojo · Atajo cerrado · Guardia');emit('impact','Señal roja')}
  }
  if(passed(68)&&switches[1]===1){gain();note('Derecha · Cambio de vía correcto')}
  if(passed(73)&&s.x<3.9){
   detour=true;load+=3;end+=10;note('Más plata · +3 plata y +10 m');emit('coin')
  }else if(passed(73))note('Salida · Vía corta')
  if(passed(83)&&s.x<3.8&&damage>0){repair=1.38;pit=true;note('Repara · Pierdes tiempo en el apartadero')}
  const i=checkpoints.findIndex(x=>x>z)
  say(i===0?'Recto · Bombea y recoge plata.':i===1?switches[0]===1?'Izquierda abierta.':'Izquierda · Palanca a tiempo.':i===2?'Curva · Frena antes del giro.':i===3?(z<42&&load?'Suelta plata a la izquierda.':'Salta el riel con velocidad bien.'):i===4?'¡Agáchate! Mantén Acción bajo el tronco.':i===5?green()?waiting?'Verde · Suelta Acción.':'Verde · Atajo a la derecha.':'Rojo · Frena y espera a la derecha.':i===6?'Derecha · Palanca del segundo cruce.':i===7?'Más plata a la izquierda · Salida a la derecha.':i===8?'Izquierda · Repara las ruedas.':z>end-8?'Curva final · Inclínate a la derecha.':'Descenso · Inclínate para controlar la velocidad.')
  s.score=Math.round(z)+' m · '+speedWord()+' · '+(damage?'roto':'bien')+' · Plata '+load+' · '+(leaderCount()+1)+'.º'
  if(z>=end&&!finished){
   finished=true
   lastPlace=1+rivals.filter(r=>r.z>=100).length
   payout=[0,14,8,4][lastPlace]+load*4
   gain(payout)
   if(switches[0]===1&&clean)main.shield++
   if(!pit&&lastPlace===1)main.hints++
   note(lastPlace+'.º · Foto final · +'+payout);emit('bell');win()
  }
 }
 g.paint=({icon,rect,label,line,oval,X,Y,u})=>{
  for(const x of [2,5,8]){
   rect(x-.65,0,1.3,6,'#56413c')
   for(let j=0;j<7;j++)rect(x-.58,j-z%1,1.16,.12,'#ad724b')
  }
  if(detour&&z<84){
   rect(.79,0,2.4,5.7,'#694c68')
   line('#d99a68',2,X(1.29),Y(0),X(2.2),Y(5.5))
   line('#d99a68',2,X(2.74),Y(0),X(2.5),Y(5.5))
   for(let j=0;j<4;j++)icon('gem',1.62+j*.27,1.4+j*.63,'',.54)
  }
  icon('engine',s.x+(damage?Math.sin(s.t*16)*.097:0),s.y)
  if(turbo>0)icon('dust',s.x,s.y-.1,'',.56)
  for(const r of rivals){
   const relative=r.z-position()
   if(relative>=-3&&relative<16){
    const y=Math.max(-.18,Math.min(5,relative/3.5))
    icon('wagon',r.x,y)
    line(r.yielding?'#71cb8b':'#b58ddb',4,X(r.x-.45),Y(y+.33),X(r.x+.45),Y(y+.33))
    label(r.x,Math.max(.9,relative/3.5+1.05),r.yielding?'cede':'acelera',r.yielding?'#326b52':'#64445e')
   }
  }
  if(guard)icon('engine',guardX,Math.max(-.6,(pursuer-position())/3),'guardia')
  if(z<73&&z>62){label(8,2.8,'salida');icon('gem',2,(73-z)/4,'más plata')}
  if(down())label(5,4.2,(leaderCount()+1)+'.º · descenso')
  if(z>39&&z<46){
   rect(0,(45-z)/4,10,.25,'#221525')
   if(z<44)rect(.35,(47-z)/4+.21,9.3,.34,'#6e4b45')
  }
  for(const [i,m] of [24,68].entries()){
   const y=(m-z)/4
   if(y<-.6||y>3.9)continue
   const x=i===0?2:8
   line(switches[i]===1?'#f7be6b':'#777071',2,X(5-.2),Y(y+.72),X(x-.22),Y(y-.34))
   line(switches[i]===1?'#f7be6b':'#777071',2,X(5+.2),Y(y+.72),X(x+.22),Y(y-.34))
  }
  if(z>47&&z<54)rect(0,(54-z)/4+.62,10,.25,'#b07346')
  checkpoints.forEach((m,i)=>{
   if(m<z||m>=z+18)return
   const x=[5,2,5,5,5,8,8,2,2][i],y=(m-z)/4
   if(i===5){
    const clear=green()
    rect(x-.24,y,.48,1.06,'#3a3242')
    oval(X(x),Y(y+.76),.15*u,.15*u,clear?'#633a44':'#f64e57')
    oval(X(x),Y(y+.32),.15*u,.15*u,clear?'#8df476':'#38544b')
    label(x,y+1.3,clear?'verde':'rojo',clear?'#3b754d':'#8a3a4b')
    return
   }
   icon(['rock','lever','flag','hill','log','signal','lever','rock','gear'][i],x,y,
    i===1&&switches[0]===1||i===6&&switches[1]===1?'lista':signs[i])
  })
 }
 g.measure=()=>5*z/end
 return Object.assign(g,{mineState:()=>({
  z,speed,load,turbo,damage,guard,guardX,pursuer,repair,waiting,rail,switches:switches.slice(),
  rivals:rivals.map(r=>({...r})),position:position(),green:green(),down:down(),end,shortcut,detour,pit,lastPlace,payout,
  permitted,hits,beam,finishCurve,fall
 })})
}
