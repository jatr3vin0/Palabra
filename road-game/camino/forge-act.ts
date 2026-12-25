import {scene} from './scene.ts'
import {veil} from './art.ts'
export function forgeAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,say,gain,note,next,hit,win,main}=g
 let heat=0,pressure=0,ice=0,num=0,foes=0,flood=false,blast=0,wall=0,cool=true,cache=false
 let chain=0,water=0,iceContact=0
 const jet=()=>6+Math.sin(s.t*5)
 const roll=()=>10-s.a*3*main.stats.enemySlow%11
 const pulse=()=>Math.sin(s.a*3)>0
 const nums=['dieciocho','doce','veinte']
 s.sky='#372636'
 g.logic=dt=>{
  s.score='Calor '+Math.floor(heat*100)+'% · Hielo '+Math.ceil(ice)
  if(near(1)){heat=0;if(s.action&&!s.room){ice=4;note('Hielo · 4 s')}}
  if(ice>0){ice=Math.max(0,ice-dt*(!s.room&&near(jet(),1.7)&&pulse()?1.35:1));if(!ice)note('Hielo derretido')}
  if(heat>1){note('¡Calor! Vuelve al frío');hit(1);heat=0;cool=false}
  if(!s.room){
   iceContact-=dt
   say(pressure>=1.4?'Sal por la derecha':near(1)&&ice<=0?'Toma hielo · Acción':'Mantén Acción en la válvula')
   if(near(roll(),.55)&&!near(3)&&!s.y&&s.inv<=0){
    if(ice>0){
     if(iceContact<=0){iceContact=.62;g.emit('effect');note('El hielo te protege')}
    }
    else{note('¡Barril! Usa el refugio');hit(1);cool=false}
   }
   if(pressure<1.4&&near(jet(),1.15)&&pulse()&&ice<=0)heat+=dt*.9
   if(pressure>0&&pressure<1.4&&!s.held)note('Presión perdida')
   if(pressure<1.4)pressure=near(6)&&s.held?pressure+dt:0
   if(pressure<1.4&&s.x>7)s.x=7
   if(s.x>9)next()
  }else if(s.room===1){
   say('Golpea el '+nums[num]+' de un salto.')
   if(s.tap&&s.y<.15&&s.v>0){
    const n=[5,2,8].findIndex(x=>near(x))
    if(n===num){num++;gain(2)}else if(n>=0){if(g.reject(nums[num]))return;foes=Math.min(3,foes+1);note('Busca el '+nums[num]);g.emit('bad')}
   }
   if(foes&&near(5+3*Math.sin(s.t*2))&&!s.y){if(s.strike>0){s.strike=0;foes--;gain()}else if(s.inv<=0){note('Usa Acción contra el fuego');hit(1);cool=false}}
   if(num===3)next()
  }else if(s.room===2){
   say(!flood?(near(5)?'Abre el agua · Acción':'Mantén Acción contra el viento'):blast<0?'Paso abierto →':blast>0?'¡Aléjate del barril!':'Explota el barril · Acción')
   if(s.x>2&&s.x<5&&!s.held)s.x-=dt*4.5
   if(!flood&&!s.held&&pulse()&&near(2,.22)&&!s.y)heat+=dt*.9
   if(near(5)&&s.action&&!flood){flood=true;note('Agua · se apaga el fuego');g.emit('effect')}
   if(flood)water=Math.min(.35,water+dt*.58)
   if(!flood&&s.x>5.7){heat+=dt;s.x=5.7}
   if(flood&&pulse()&&near(6,.45)&&!s.y)heat+=dt*1.7
   if(flood&&near(7)&&s.action&&!blast){blast=1;note('¡Aléjate!')}
   if(blast>0&&blast<=.2&&chain===0){chain=1;g.emit('shatter','¡Explota!')}
   if(blast>0&&(blast-=dt)<=0){g.emit('blast',{strike:false});if(near(7,1.4)){hit(4);cool=false;note('¡Explosión! Aléjate')}else{gain(3);note('¡A salvo! +3')}blast=-1;chain=2}
   else if(chain===2){chain=3;g.emit('shatter','¡Paso libre!')}
   if(s.x>7.5&&blast>=0){s.x=7.5;if(!blast&&!s.y&&s.inv<=0){hit(5,'retry');note('Explota los barriles');cool=false}}
   if(s.x>9)next()
  }else{
   say(s.x<5?'Atajo · Acción o salta por el oro':'¡Huye a la derecha!')
   wall+=dt*2.7
   if(near(4)&&s.action)s.x=8
   if(near(6)&&s.y>1&&!cache){cache=true;gain(6)}
   if(s.x<wall){note('¡Te alcanzó el fuego!');hit(1);wall=0;cool=false}
   if(s.x>9){if(cool)main.shield++;if(!foes)main.hints=(main.hints||0)+1;win()}
  }
 }
 g.paint=({icon,rect,label,X,Y,w,h})=>{
  for(let j=0;j<6;j++){rect(j*2,0,1.95,6,'#44384a');rect(j*2+.15,.3,1.65,5,'#292239')}
  icon('pool',1,0,'frío')
  if(!s.room){
   icon('barrel',roll());icon('fire',roll(),.52,'',.58)
   if(ice>0)icon('ice',s.x+.42,s.y+.7,'',.32+ice*.16)
   icon('door',3,0,'refugio');icon('valve',6,0,pressure>=1.4?'abierta':'válvula')
   if(pulse()&&pressure<1.4)icon('fire',jet())
   if(pressure>0&&pressure<1.4){
    rect(5.3,1.74,1.4,.19,'#38223a')
    rect(5.3,1.74,pressure,.19,'#ff982f')
   }
  }
  if(s.room===1){for(let i=0;i<3;i++)icon('crate',[5,2,8][i],2,['18','12','20'][i]);if(foes)icon('fire',5+3*Math.sin(s.t*2))}
  if(s.room===2){
   if(pulse()){
    icon('fire',3,2)
    if(!flood)icon('fire',2,.1,'',.72)
   }
   icon('fan',3,0,'agárrate');icon('valve',5,0,'agua')
   if(flood){
    rect(0,0,10,water,'#438fac')
    rect(0,water,10,.075,'#9fe9ea')
    if(pulse()){icon('dust',6,.24,'vapor');icon('dust',6,.65,'',.65)}
   }else icon('fire',6)
   if(blast>=0){
    Object.assign(s,{blastAt:{u:X(7)/w,v:Y(.5)/h}})
    icon('barrel',7,0,blast?'¡huye!':'explota')
    if(!chain){icon('barrel',8,0,'',.77);icon('mask',8,.8)}
    icon('barrel',9,0,'',.77);icon('mask',9,.8)
    if(chain===1)icon('fire',7.65,0,'',2)
   }
  }
  if(s.room===3){rect(0,0,wall,5,'#ed643a');for(let i=0;i<4;i++)icon('fire',wall,i)
   icon('valve',4,0,'atajo');if(!cache)icon('coin',6,1);icon('gate',9)}
 }
 g.over=({c,w,h})=>{veil(c,w,h,'#0c091d',s.room===2&&!pulse()&&blast>=0,.72)}
 g.measure=()=>num
 return g
}
