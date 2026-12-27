import {scene} from './scene.ts'
import {clamp} from './route.ts'

const rocks33=[{x:1.02,y:0,w:1.72},{x:3.04,y:.08,w:1.36},{x:5.26,y:.11,w:1.48},{x:7.71,y:.05,w:1.57},{x:9.43,y:0,w:1.47}]
const clockNumbers=['doce','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once']
type Frame33=[number,number]

export function hourAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,say,near,gain,note,win,main,emit,hit}=g
 main.shield??=0;main.hints??=0
 let sand=1.34,picked=false,slowing=false,clock=Math.PI+.38,bell=-1
 let support=0,spentLanding=false,falling=false,ropeX=0,ropeDir=0,ropeTime=0,ropeSpent=false,ropePull=0,ropeTarget=0
 let grabs=0,tries=0,clockHits=0,rides=0,dismounts=0,ride=false,rideCooldown=0,marker=false,slide=0,falseSummits=0
 let combo=0,bestCombo=0,noWaitReward=false,nightfall=0,dark=-1.41,shadowHits=0,sunsetFalls=0,sun=1,settled=0,finished=false
 let fallGhost:Frame33[]=[],goodGhost:Frame33[]=[],trace:Frame33[]=[],traceIndex=0,lastLanding=0
 let ages=rocks33.map(()=>0),broken=rocks33.map(()=>false),sinking=rocks33.map(()=>0),cues=rocks33.map(()=>0)
 let gravity=20,column='calma',warnedRope=false
 s.sky='#90738f';s.ground='#544760';s.x=1.04;s.free=true
 const safe=()=>tries%2===0?2:1
 const ropeCaption=()=>ropeDir>0?'derecha':'izquierda'
 const radius=()=>Math.max(.28,Math.min(1,sand/4.34))
 const ledge=(i:number)=>{
  const p=rocks33[i]
  const fixed=i===0||i===4
  const kind=fixed?'orilla':i===safe()||i===3?'seguro':'peligro'
  const scale=fixed?1:kind==='seguro'?Math.max(.6,1-s.a*.041):Math.min(1.46,1+s.a*.055)
  const length=p.w*scale
  return {x:p.x,y:p.y,w:length,kind,age:ages[i],broken:broken[i],fall:sinking[i],cue:cues[i]}
 }
 const on=(i:number,x=s.x)=>Math.abs(x-rocks33[i].x)<ledge(i).w*.5
 const minute=()=>({x:5.04+3.08*Math.cos(clock),y:1.95+1.46*Math.sin(clock)})
 const hourTip=()=>({x:5.04+2.03*Math.cos(clock*.25+.11),y:1.95+1.04*Math.sin(clock*.25+.11)})
 function gravityStep(dt:number,previous:number){
  s.v-=gravity*dt
  s.y=previous+s.v*dt
 }
 function beginRoom(room:number,x:number){
  s.room=room;s.x=x;s.y=s.v=s.a=0;support=0;ride=false;ropePull=0;column='calma'
 }
 function retryRidge(){
  if(g.damage(true)==='ended')return
  fallGhost=trace.slice();trace=[];traceIndex=0
  tries++;ages=rocks33.map(()=>0);broken=rocks33.map(()=>false);sinking=rocks33.map(()=>0);cues=rocks33.map(()=>0)
  s.x=1.04;s.y=s.v=s.a=0;support=0;falling=false;ropeTime=0;ropeSpent=false;ropePull=0;warnedRope=false
  spentLanding=false;lastLanding=0
  note('Caída · Otra oportunidad');emit('impact','Caída')
 }
 function touchRope(dt:number){
  if(!falling&&s.y<-.31){
   falling=true
   ropeDir=s.x<7.02?1:-1
   ropeX=clamp(s.x+ropeDir*.71,.62,8.81)
   ropeTime=ropeSpent?0:.62
   ropeTarget=ropeDir>0?rocks33.findIndex(p=>p.x>ropeX+.06):rocks33.reduce((last,p,i)=>p.x<ropeX-.06?i:last,-1)
   if(ropeTarget<0)ropeTarget=ropeDir>0?4:0
   if(ropeTime>0&&!warnedRope){
    warnedRope=true;note('¡Agarra! '+ropeCaption());emit('callout','¡Agarra! '+ropeCaption())
   }
  }
  if(ropeTime>0){
   ropeTime-=dt
   if(s.axis*ropeDir>.34&&Math.abs(ropeX-s.x)<.63&&s.y>-2.44){
    ropeSpent=true;ropePull=.43;ropeTime=0;grabs++
    if(!spentLanding){spentLanding=true;gain()}
    note('Agarraste la cuerda · Una vez por intento');emit('wood')
   }
  }
  if(s.y<-(ropeSpent?1.82:2.78)&&ropePull<=0)retryRidge()
 }
 g.jump=()=>{
  s.tap=true
  if(ropePull>0||slide>0||settled>0)return
  if(s.room===1&&ride){
   ride=false;support=-1;rideCooldown=.46;dismounts++;s.v=7.81;s.y+=.08;emit('jump');return
  }
  if(support<0)return
  support=-1;trace=[];s.y+=.064;s.v=8.27;emit('jump')
 }
 g.logic=dt=>{
  slowing=s.held&&sand>0&&!settled
  if(slowing)sand=Math.max(0,sand-dt)
  const phase=dt*(slowing?.32:1)
  gravity=slowing&&s.v<0?6.05:20
  clock+=phase*(s.room===1?1.2:1)
  rideCooldown=Math.max(0,rideCooldown-dt)
  const priorX=s.x
  if(!ride&&!slide&&!ropePull&&!settled)s.x=clamp(s.x+dt*s.axis*(s.room===2?4.24:4.14),.37,9.72)
  s.vx=(s.x-priorX)/dt
  combo=clamp(combo+(s.vx>.74?dt:-dt*1.58),0,3.15);bestCombo=Math.max(bestCombo,combo)
  s.score='Arena '+sand.toFixed(1)+' s · Sin parar '+Math.min(100,Math.floor(combo/1.8*100))+'%'
  if(s.room===0){
   s.a=Math.min(s.a,40)
   if(ropePull>0){
    ropePull=Math.max(0,ropePull-dt)
    const landing=ledge(ropeTarget)
    if(landing.broken)ropeTarget=4
    s.x+=(ledge(ropeTarget).x-s.x)*Math.min(1,dt*8.9)
    s.y=Math.min(ledge(ropeTarget).y+.36,s.y+dt*4.8)
    s.v=0
    if(!ropePull){
     s.x=ledge(ropeTarget).x;s.y=ledge(ropeTarget).y
     support=ropeTarget;falling=false;warnedRope=false
    }
   }else{
    const oldY=s.y
    if(support>=0&&(!on(support)||broken[support]))support=-1
    column=s.x>3.37&&s.x<4.43?'sube':s.x>6.71&&s.x<7.62?'baja':'calma'
    if(support<0){
     if(oldY>.14&&column==='sube')s.v+=dt*13.8
     if(oldY>.12&&column==='baja')s.v-=dt*13.2
     gravityStep(dt,oldY)
     for(let i=0;i<rocks33.length;i++){
      const p=ledge(i)
      if(on(i)&&!p.broken&&s.v<=0&&oldY>=p.y-.055&&s.y<=p.y){
       support=i;s.y=p.y;s.v=0
       if(trace.length>7&&i>lastLanding&&!falling)goodGhost=trace.concat([[s.x,s.y]])
       lastLanding=i;falling=false;warnedRope=false
       break
      }
     }
    }else s.y=ledge(support).y
    if(support<0)touchRope(dt)
   }
   for(let i=1;i<=3;i++){
    if(broken[i]){sinking[i]+=phase*2.84;continue}
    if(support===i)ages[i]+=phase
    else if(ages[i]>0)ages[i]+=phase*.31
    const fragile=i!==safe()&&i!==3
    const soon=fragile?.33:.48, now=fragile?.65:.94, breaks=fragile?.87:1.28
    if(ages[i]>=breaks){
     broken[i]=true;sinking[i]=.052;cues[i]=3
     if(support===i){support=-1;s.v=-1.03;note('Se rompió la cornisa');emit('shatter','Cornisa')}
    }else if(ages[i]>=now&&cues[i]<2){
     cues[i]=2
     if(support===i){note('¡Ya! Salta');emit('callout','¡Ya!')}
    }else if(ages[i]>=soon&&cues[i]<1){
     cues[i]=1
     if(support===i){note('Pronto · Se agrieta');emit('callout','Pronto')}
    }
   }
   if(!picked&&near(4.67,.55)&&s.y>.75){
    picked=true;sand=Math.min(4.34,sand+2.62);gain();note('Arena · Tiempo +2,6 s');emit('coin')
   }
   trace.push([s.x,s.y]);if(trace.length>380)trace.shift()
   traceIndex++
   say(ropeTime>0?'¡Agarra! '+ropeCaption():support>0&&cues[support]===2?'Ya · Salta.':'Lee la cornisa. Mantén Acción para usar arena.')
   if(s.x>8.96&&support===4){beginRoom(1,1.88);clock=Math.PI+.38;note('Minutero · Sube al reloj')}
  }else if(s.room===1){
   const m=minute(),h=hourTip()
   say(slide?'Falsa cumbre · Recupera el paso.':marker?'Cumbre verdadera · Avanza.':ride?'Sigue el minutero. Salta a la bandera.':'Sube al minutero. La aguja roja es peligrosa.')
   if(slide>0){
    slide=Math.max(0,slide-dt)
    s.x=2.24+(slide/1.12)*6.57;s.y=slide*.67;s.v=-1.08
    if(!slide){s.y=s.v=0;support=0}
    return
   }
   if(ride){
    s.x=m.x;s.y=m.y;s.v=0
    const hour=(Math.floor(clock*6/Math.PI)%12+12)%12
    if(hour!==bell){bell=hour;emit('callout','La hora · '+clockNumbers[hour])}
   }else{
    const oldY=s.y
    if(support>=0)s.y=s.v=0
    else {
     gravityStep(dt,oldY)
     if(!marker&&rideCooldown<=0&&Math.abs(s.x-m.x)<.59&&Math.abs(s.y-m.y)<.35&&s.y>.43&&(s.v<=1.1||s.tap)){
      ride=true;rides++;s.x=m.x;s.y=m.y;s.v=0;support=-1
      note('Minutero · Te lleva');emit('wood')
     }else if(s.y<0){s.y=s.v=0;support=0}
    }
    if(!marker&&dismounts>0&&near(7.57,.48)&&s.y>1.36&&s.y<2.87){
     marker=true;gain(5);note('Verdadera cumbre · +5');emit('bell')
    }
   }
   const progress=clamp(((s.x-5.04)*(h.x-5.04)+(s.y+.22-1.95)*(h.y-1.95))/((h.x-5.04)**2+(h.y-1.95)**2),.19,1)
   const bladeX=5.04+(h.x-5.04)*progress,bladeY=1.95+(h.y-1.95)*progress
   if(Math.abs(s.x-bladeX)<.25&&Math.abs(s.y+.22-bladeY)<.29&&s.inv<=0){
    clockHits++;ride=false;hit(2.04);support=0
    note('Aguja roja · Retrocede');emit('impact','Aguja roja')
   }
   if(s.x>8.91){
    if(marker){beginRoom(2,1.04);nightfall=0;dark=-1.41;sun=1;combo=0;note('El sol baja · Corre')}
    else{falseSummits++;slide=1.12;ride=false;support=-1;note('Falsa cumbre · Cornisa rota');emit('shatter','¡Falsa cumbre!')}
   }
  }else{
   say(settled?'Eternidad · El sol se detiene.':'Sin parar · Llega antes de la sombra.')
   if(settled>0){
    settled=Math.max(0,settled-dt)
    if(!settled){gain(4);win()}
    return
   }
   nightfall+=dt;dark=-1.41+nightfall*2.74;sun=Math.max(0,1-nightfall*.166)
   const safeGround=s.x<4.61||s.x>5.89
   const oldY=s.y
   if(support>=0&&!safeGround)support=-1
   if(support<0){
    gravityStep(dt,oldY)
    if(oldY>=-.055&&s.y<=0&&safeGround){s.y=s.v=0;support=0}
   }else s.y=s.v=0
   const caught=s.x<dark+.13
   if(caught||s.y<-.98){
    if(g.damage(!caught)==='ended')return
    if(caught)shadowHits++;else sunsetFalls++
    tries++;combo=0;s.x=1.04;s.y=s.v=0;support=0;nightfall=0;dark=-1.41;sun=1
    note(caught?'Te alcanzó la sombra · Repite la carrera':'Brecha · Salta antes del borde')
    emit('impact',caught?'Sombra':'Brecha')
   }else if(s.x>=9.29&&!finished){
    finished=true;settled=1.24;sun=.13
    note('¡Eternidad! · Sol detenido');emit('bell');emit('callout','¡Eternidad!')
    if(combo>1.8){main.hints++;noWaitReward=true}
    if(!tries&&!clockHits&&!falseSummits)main.shield++
   }
  }
 }
 g.paint=({c,icon,rect,oval,X,Y,u,line,label,poly})=>{
  if(s.room===0){
   for(const p of rocks33.map((_,i)=>ledge(i))){
    const y=p.y-p.fall
    if(y>-2.3){
     rect(p.x-p.w*.5,y-.24,p.w,.24,p.kind==='seguro'?'#9dac85':p.kind==='peligro'?'#aa878c':'#b9a382')
     if(p.cue)for(let i=0;i<p.cue+1;i++){
      const x=p.x-p.w*.32+i*p.w*.18
      poly('#5c4b57',X(x),Y(y+.02),X(x+.15),Y(y-.10),X(x+.11),Y(y-.17),X(x+.21),Y(y-.23),X(x+.06),Y(y-.18))
     }
     if(!p.broken&&p.kind!=='orilla')label(p.x,y+1.27,p.kind,p.kind==='seguro'?'#43655c':'#795365')
     if(cues[support]>0&&on(support,p.x)&&!p.broken)label(p.x,y+2.51,p.cue>=2?'¡ya!':'pronto','#584755')
    }
   }
   for(const [x,color,word,dir] of [[3.9,'#a2dbd787','sube',1],[7.11,'#a29ed97d','baja',-1]] as const){
    for(let i=0;i<6;i++){
     const y=(s.t*dir*.7+i*.43+16)%2.56
     line(color,u*.052,X(x-.25),Y(y),X(x),Y(y+.14*dir),X(x+.25),Y(y))
    }
    label(x,3.4,word,dir>0?'#426e73':'#645181')
   }
   if(!picked)icon('sack',4.67,.8,'arena',.75)
   if(ropeTime>0||ropePull>0){
    line('#e1be92',u*.065,X(ropeX),Y(1.92),X(ropeX),Y(-.63))
    icon('chain',ropeX,-.62,'',.61)
    label(ropeX,2.16,'¡agarra! '+(ropeDir>0?'→':'←'),'#65506a')
   }
   for(const [run,tint,labelText] of [[fallGhost,'#c0bacf90','cayó'],[goodGhost,'#9bebd28f','aterrizó']] as const){
    if(!run.length)continue
    const ghost=run[(Math.floor(traceIndex*.8))%run.length]
    for(let i=8;i<run.length;i+=8){
     const [x,y]=run[i]
     if(y>=-1)oval(X(x),Y(y+.2),u*.048,u*.043,tint)
    }
    c.save();c.globalAlpha=.29;icon('neighbor',ghost[0],ghost[1],'',.73);c.restore()
    const end=run.at(-1)!
    label(end[0],Math.max(.54,end[1]+.63),labelText,'#5d596f')
   }
  }else if(s.room===1){
   const m=minute(),h=hourTip()
   oval(X(5.04),Y(1.95),u*3.26,u*1.82,'#b89570')
   oval(X(5.04),Y(1.95),u*3.03,u*1.62,'#d8bd92')
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const x=Math.cos(a),y=Math.sin(a)
    line('#715d69',u*.048,X(5.04+2.75*x),Y(1.95+1.44*y),X(5.04+2.95*x),Y(1.95+1.57*y))
    c.fillStyle='#4a3340';c.font=`800 ${u*.38}px system-ui`;c.textAlign='center';c.fillText(String((14-i)%12+1),X(5.04+2.42*x),Y(1.95+1.2*y)+u*.13) // a clock face with its numbers
   }
   line('#397d85',u*.104,X(5.04),Y(1.95),X(m.x),Y(m.y))
   line('#a3465f',u*.098,X(5.04),Y(1.95),X(h.x),Y(h.y))
   oval(X(m.x),Y(m.y),u*.22,u*.06,'#8fe1c5')
   if(!marker)icon('flag',7.57,1.27,'verdadera cumbre',.81)
   icon('flag',9.13,0,marker?'salida':'cumbre',.83)
   if(slide)label(8.58,1.76,'falsa cumbre','#734962')
  }else{
   icon('sunset',8.9,.63+sun*2.92)
   rect(0,-.28,4.61,.27,'#ae8f8b');rect(5.89,-.28,4.03,.27,'#ae8f8b')
   rect(Math.max(0,dark-.35),-.29,.41,4.17,'#29243871')
   rect(-.12,-.87,Math.max(0,dark),4.65,'#272139eb')
   for(let i=1;i<6;i++)if(i<dark)icon('stone',i,-.4-(dark-i)*.17,'',.61)
   label(5.29,.82,'salta','#5a5068')
   if(settled)label(8.41,3.58,'eternidad','#4c595f')
  }
 }
 g.over=({poly,X,Y,line,u})=>{
  const height=radius()
  poly('#e9ddbc',X(.62),Y(4.96),X(1.35),Y(4.96),X(.98),Y(4.46))
  poly('#dbcba8',X(.62),Y(3.98),X(1.35),Y(3.98),X(.98),Y(4.46))
  poly('#d89859',X(.64+(.29*(1-height))),Y(4.92-(1-height)*.38),X(1.33-(.29*(1-height))),Y(4.92-(1-height)*.38),X(.98),Y(4.48))
  line('#66505c',u*.051,X(.61),Y(4.96),X(1.36),Y(4.96))
  line('#66505c',u*.051,X(.61),Y(3.95),X(1.36),Y(3.95))
 }
 g.measure=()=>s.room
 const precipiceState=()=>({sand,picked,slowing,clock,bell,minute:minute(),hourTip:hourTip(),
  support,safe:safe(),ledges:rocks33.map((_,i)=>ledge(i)),falling,ropeDir,ropeX,ropeTime,ropeSpent,ropePull,ropeTarget,grabs,
  tries,clockHits,rides,dismounts,ride,marker,slide,falseSummits,combo,bestCombo,noWaitReward,nightfall,dark,shadowHits,sunsetFalls,sun,settled,finished,
  column,gravity,fallGhostLength:fallGhost.length,fallGhostTip:fallGhost.at(-1),goodGhostLength:goodGhost.length,goodGhostTip:goodGhost.at(-1)})
 return Object.assign(g,{precipiceState})
}
