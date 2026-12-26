import {scene} from './scene.ts'
import {clamp} from './route.ts'

const thin=[3.12,4.68], pad=[7.02,7.91], plate=[6.49,7.23]
const holds=[3.02,6.82,3.38,7.08,3.17,6.72]
const safeHolds=[true,false,true,false,true,false]
const crystalRows=[[],[],[3.23,3.65,8.64,9.04],[],[2.45,2.83,5.07,5.42,7.8,8.17]]
const surface=(x:number)=>x>=1.65&&x<3.06||x>=4.91&&x<6.36?'agarra':'resbala'
const inBand=(x:number,band:number[])=>x>=band[0]&&x<=band[1]

export function brineAct(...args:Parameters<typeof scene>){
 const g=scene(...args),{s,near,main,say,note,emit,hit,next,gain,win}=g
 main.shield??=0;main.hints??=0;main.lives??=3;main.revive??=0
 let crust=0,phaseTime=0,wind=0,upcoming=0,brakeStart=0,brakePeak=0,brakeDistance=0
 let braked=false,early=false,flatFaults=0,brakeStops=0
 let block=2.12,blockSpeed=0,blockCharge=0,blockHeld=false,push='',blockFaults=0,intercepted=false,plateBroken=0
 let crabX=7.38,crabDir=-1,crabTime=0,crabRearm=0,crabWarned=false,standingOnCrab=false
 let lit:number[]=[],blast=0,blastDelay=0,spinDeath=false,chain=0,deaths=0,hearts=false,hard=false,retries=0
 let height=0,gripTime=0,loosened=false,best=0,climbWind=0
 s.sky='#8aafc9';s.ground='#cebfdb';s.pace=0
 const gust=()=>{
  const period=phaseTime%4.8
  upcoming=period>=3.73?1:period>=1.67&&period<2.4?-1:0
  return period>=.15&&period<1.27?1:period>=2.4&&period<3.45?-1:0
 }
 function resetBlock(){
  block=2.12;blockSpeed=blockCharge=0;blockHeld=intercepted=false;plateBroken=0;push=''
 }
 function restartCavern(){
  deaths++;retries++
  const result=g.damage(true)
  if(result==='ended'||result==='immune')return
  if(result==='shield'||result==='revive')note('Protección · Vuelve a la bandera')
  s.room=1;s.a=0;s.x=1.65;s.v=s.vx=s.y=0;s.inv=.65;s.pace=0;s.rise=0
  resetBlock();lit=[];blast=blastDelay=0;chain=0;spinDeath=false;crabX=7.38;crabDir=-1;crabTime=0;crabRearm=0
  if(result==='heart'){note('Vida perdida · Vuelve a la bandera');emit('bad')}
 }
 function moveOnSalt(dt:number,max:number){
  const grip=surface(s.x)==='agarra'
  const traction=grip?2.05:.38
  const windPull=s.x<1.65?0:wind*2.9
  const resistance=wind&&s.axis===-wind?1.25:1
  const deceleration=s.held?(grip?7.5:5.1):traction
  s.vx=clamp(s.vx+((s.held?s.axis*2:s.axis*9.2)*resistance+windPull)*dt,-max,max)
  s.vx=Math.sign(s.vx)*Math.max(0,Math.abs(s.vx)-dt*deceleration)
  if(s.held&&s.axis&&Math.abs(s.vx)<1.05)s.vx=s.axis*1.05
  s.x=clamp(s.x+s.vx*dt,.27,9.77)
  return grip
 }
 function launchBlock(strong:boolean){
  blockSpeed=strong?6:3.22;push=strong?'fuerte':'suave';intercepted=false
  note(strong?'Fuerte · Corre a detenerlo':'Suave · Detén el bloque en la placa');emit('wood')
 }
 function advanceToPillar(){
  s.room=3;s.a=0;s.x=5;s.y=s.v=s.vx=0;s.rise=0;s.pace=.89
 }
 function ignite(x:number){
  lit=[x];blast=.91;blastDelay=.13;spinDeath=s.strike>0;chain=0
  note(spinDeath?'Giro peligroso · ¡Nitro!':'¡Nitro! · Salta los cristales')
  emit('blast',{strike:spinDeath})
 }
 g.logic=dt=>{
  if(s.room===0){
   phaseTime+=dt;wind=gust()
   say('Cruza la sal frágil. Mantén Acción en Para.')
   const speedBefore=Math.abs(s.vx)
   if(s.held&&!braked){brakeStart=s.x;brakePeak=speedBefore;braked=true;early=false}
   if(!s.held)braked=false
   const onSlush=moveOnSalt(dt,6.25)
   if(braked){
    brakeDistance=Math.abs(s.x-brakeStart)
    if(Math.abs(s.vx)<.28&&speedBefore>=.28)brakeStops++
   }
   s.score=(onSlush?'Agarra':'Resbala')+' · '+(wind?(wind>0?'Viento →':'← Viento'):'Calma')+' · '+Math.abs(s.vx).toFixed(1)
   if(inBand(s.x,thin)&&s.y<.06&&Math.abs(s.vx)<.65)crust+=dt
   else crust=Math.max(0,crust-2.7*dt)
   if(crust>.66){
    crust=0;flatFaults++;s.vx=0
    hit(1,'fall');note('Frágil · Se quebró la sal');emit('shatter')
   }
   if(s.x>8.48&&s.y<.14&&s.inv<=0){
    flatFaults++;s.vx=0;hit(1);note('Espinas · Frenaste tarde');emit('impact','Espinas')
   }else if(braked&&Math.abs(s.vx)<.47&&s.y<.1&&inBand(s.x,pad)){
    s.vx=0;next(1.65);resetBlock();gain(2);emit('bell');note('Para · Bandera de control')
   }else if(braked&&!early&&brakePeak>.64&&s.x>5.68&&s.x<pad[0]&&Math.abs(s.vx)<.34){
    early=true;note('Fuera de la placa · Estás expuesto')
   }
  }else if(s.room===1){
   wind=0
   const from=s.x
   moveOnSalt(dt,5.8)
   say('Pulsa suave o mantén fuerte. Salta el bloque y detenlo en la placa.')
   s.score='Fuerza · '+(plateBroken?'Placa rota':blockSpeed?push+' · En marcha':blockCharge>.48?'fuerte':'suave')
   if(plateBroken>0){
    plateBroken-=dt
    if(plateBroken<=0){resetBlock();s.x=1.65;s.vx=0}
    return
   }
   if(blockSpeed&&from<=block-.41&&s.x>block-.41&&s.y<.59){
    s.x=block-.41;s.vx=Math.min(s.vx,blockSpeed)
   }
   if(!blockSpeed&&near(block,1.03)&&s.action&&!blockHeld){
    blockCharge=0;blockHeld=true
   }
   if(blockHeld){
    if(s.held){blockCharge+=dt;if(blockCharge>=.76){launchBlock(true);blockHeld=false}}
    else {launchBlock(false);blockHeld=false}
   }else if(blockSpeed&&s.action&&near(block,1.1)&&s.x>=block-.3){
    if(inBand(block,plate)){
     blockSpeed=0;intercepted=true;s.vx=0
     gain(3);next(1);s.pace=1;note('Carga detenida · Placa abierta');emit('bell')
    }else{
     blockSpeed=0;blockFaults++;note('Detenido fuera de la placa · Vuelve al inicio')
     resetBlock();s.x=1.65;s.vx=0
    }
   }else if(blockSpeed&&s.action&&near(block,1.4))note('Rodea el bloque · Detenlo por delante')
   if(blockSpeed){
    block+=blockSpeed*dt
    if(block>8.43){
     blockFaults++;note(push==='fuerte'?'Fuerte · Placa rota, vuelve a probar':'El bloque cayó · Vuelve a probar')
     emit('shatter');block=8.53;blockSpeed=0;plateBroken=.54
    }
   }
  }else if(s.room===2||s.room===4){
   const crystals=crystalRows[s.room]
   const bridge=s.room===4
   s.pace=bridge?1.1:1
   say(bridge?'Difícil · Salta sobre cada grupo de nitro.':'Salta el nitro. Pisa la concha. Busca el puente difícil.')
   s.score=bridge?'Puente sin bandera · Gema al final':'Cornisa · '+main.lives+' vidas'
   if(!bridge&&s.action&&s.x<2.3&&s.x>1.44&&s.y<.2&&!blast){
    s.room=4;s.x=.75;s.y=s.v=0;s.a=0;lit=[];note('Difícil · Puente de nitro');emit('callout','Difícil')
    return
   }
   if(!bridge){
    if(crabTime>0){
     crabTime-=dt
     if(crabTime<=0)crabRearm=.52
     if(crabTime<.77&&!crabWarned){crabWarned=true;emit('callout','¡Se levanta!');note('¡Se levanta!')}
     const onShell=near(crabX,.59)&&s.y>=.1&&s.y<.64&&s.v<=0
     if(onShell&&crabTime>0){s.y=.46;s.v=s.tap?9.7:0;standingOnCrab=true}
     else standingOnCrab=false
    }else{
     standingOnCrab=false;crabRearm-=dt
     crabX+=crabDir*2.28*(main.stats?.enemySlow||1)*dt
     if(crabX<5.09||crabX>7.82)crabDir*=-1
     if(crabRearm<=0&&near(crabX,.58)&&s.y>.16&&s.y<.73&&s.v<0){
      crabTime=3.45;crabWarned=false;s.y=.46;s.v=0;standingOnCrab=true
      note('Concha · Plataforma temporal');emit('wood')
     }else if(near(crabX,.38)&&s.y<.13&&s.inv<=0){
      hit(s.x<crabX?Math.max(4.59,crabX-1.02):Math.min(8.18,crabX+1.02));note('Cangrejo · Salta sobre la concha')
     }
    }
    if(!hearts&&near(6.2,.53)&&s.y>1.88){hearts=true;main.lives++;gain(3);note('Corazón · Vida +1');emit('bell')}
   }
   if(blast>0){
    blast-=dt;blastDelay-=dt
    if(blastDelay<=0){
     blastDelay=.115
     const neighbor=crystals.find(x=>!lit.includes(x)&&lit.some(l=>Math.abs(l-x)<.56))
     if(neighbor!==undefined){lit.push(neighbor);chain++;emit('shatter');emit('blast',{strike:false})}
    }
    if(blast<=0){restartCavern();return}
   }else{
    const contact=crystals.find(x=>near(x,.19)&&s.y<(s.strike>0?.63:.38))
    if(contact!==undefined&&s.inv<=0){
     if(main.shield&&s.strike<=0){hit(s.x);note('Escudo · Protegido del nitro')}
     else ignite(contact)
    }
   }
   if(s.x>9.63&&blast<=0){
    if(bridge){hard=true;main.shards=(main.shards||0)+1;gain(12);note('Gema difícil · +12');emit('bell')}
    advanceToPillar()
   }
  }else{
   const held=safeHolds[height-1]
   const windPower=.65+height*.36
   climbWind=Math.sin(s.t*2.75)*windPower
   s.x=clamp(s.x+climbWind*dt,.28,9.72)
   s.rise=height*.44
   s.score='Ascenso '+height+'/6 · '+(climbWind>0?'Viento →':'← Viento')
   say('Salta al siguiente agarre. Seguro dura más que débil.')
   if(height){
    gripTime+=dt
    if(!loosened&&gripTime>(held?4.66:1.43)){
     loosened=true;note(held?'Seguro · Ya se agrieta':'Débil · Se rompe');emit('shatter')
    }
    if(gripTime>(held?5.3:2.18)){height--;gripTime=0;loosened=false;retries++;s.y=.43;s.v=-2;note('Agarre roto · Perdiste altura');emit('impact','Agarre roto')}
   }
   if(s.tap&&near(holds[height],.92)){
    height++;gripTime=0;loosened=false;s.y=.3;s.v=0
    if(height>best){best=height;gain()}
    if(height===6){if(hard)main.shield++;if(!retries)main.hints++;win()}
    else note(safeHolds[height-1]?'Seguro · Tienes tiempo':'Débil · Sigue subiendo')
   }
  }
 }
 g.paint=({icon,rect,label,poly,X,Y,c,line,oval,u})=>{
  if(s.room===0){
   for(const band of [[1.65,3.06],[4.91,6.36]]){
    rect(band[0],-.1,band[1]-band[0],.12,'#8bc4d4')
    oval(X((band[0]+band[1])*.5),Y(-.09),u*.63,u*.068,'#d9f5ed')
   }
   icon('sunrise',2.42,2.12);icon('sunrise',5.54,2.12)
   label(2.42,1.75,'agarra','#285462');label(5.57,1.75,'agarra','#285462')
   label(.8,1.18,'duro','#38465b');label(6.8,1.22,'resbala','#38465b')
   rect(thin[0],-.22,thin[1]-thin[0],.2,'#aee2ee')
   for(let i=0;i<4;i++){
    const x=3.21+i*.35
    poly(crust>.3?'#365c73':'#6c96aa',X(x),Y(0),X(x+.16),Y(-.11),X(x+.21),Y(0),X(x+.27),Y(-.19),X(x+.16),Y(-.15))
   }
   label(3.86,.82,'frágil','#3b566f')
   rect(pad[0],-.06,pad[1]-pad[0],.11,'#32a886');icon('switch',7.47,0,'para',.78)
   for(const x of [8.62,9.08,9.54])icon('thorn',x,0)
  }
  if(s.room===0||s.room===3){
   const blowing=s.room===3?climbWind:wind||upcoming
   for(const x of [.6,9.22]){
    icon('flag',x,2.61)
    if(blowing){
     const polarity=Math.sign(blowing)
     line('#e8fbff',Math.max(1,u*.046),X(x-.32*polarity),Y(3.16),X(x+.24*polarity),Y(3.16))
     label(x,3.8,blowing>0?'viento →':'← viento','#345871')
    }
   }
  }
  if(s.room===1){
   icon('flag',1.05,0,'control',.7)
   rect(plate[0],-.05,plate[1]-plate[0],.1,plateBroken?'#9a5262':'#309783')
   icon(plateBroken?'stone':'switch',6.86,0,plateBroken?'rota':'placa',.68)
   icon('crate',block,0,blockSpeed?push:blockCharge>.48?'fuerte':'suave')
   rect(8.5,-.24,1.5,.24,'#817696')
  }
  if(s.room===2||s.room===4){
   if(s.room===4){
    rect(.24,-.55,9.56,.55,'#77638f')
    for(let i=0;i<9;i++)rect(i*1.1+.2,-.52,.12,.45,'#b5a1bf')
    icon('gem',9.44,1.18,'gema',.8)
   }else{
    icon('flag',1.91,0,'difícil',.88)
    const shell=crabTime>0
    const bodyY=shell?.35:0
    oval(X(crabX),Y(.17),u*.47,u*.122,'#503d72')
    if(!shell)for(const sign of [-1,1]){
     line('#594770',u*.075,X(crabX+sign*.27),Y(.22),X(crabX+sign*.54),Y(.47))
     oval(X(crabX+sign*.59),Y(.51),u*.13,u*.09,'#cc8297')
    }
    icon(shell?'seashell':'hermit',crabX,bodyY,shell?(crabWarned?'se levanta':'concha'):'')
    if(!hearts)icon('heart',6.2,1.85,'corazón',.78)
   }
   for(const x of crystalRows[s.room]){
    if(lit.includes(x)){icon('fire',x,.24);continue}
    poly('#f22650',X(x-.19),Y(0),X(x),Y(.69),X(x+.19),Y(0))
    poly('#ffa3af',X(x-.13),Y(.04),X(x),Y(.69),X(x-.017),Y(.07))
   }
  }
  if(s.room===3){
   rect(1.64,-.28,6.72,3.95,'#aeb7cf')
   for(let i=0;i<Math.min(4,6-height);i++){
    const index=height+i
    rect(holds[index]-.55,i*.6+.09,1.1,.18,safeHolds[index]?'#658893':'#a17d97')
    icon('rock',holds[index],i*.6+.18,i?'':safeHolds[index]?'seguro':'débil',.76)
   }
   if(height>0&&height<6)label(holds[height-1],.81,(loosened?'¡Se rompe!':safeHolds[height-1]?'seguro':'débil'),'#3f4d63')
  }
 }
 g.measure=()=>height
 const brineState=()=>({crust,phaseTime,wind,upcoming,onSurface:surface(s.x),braked,brakeStart,brakePeak,brakeDistance,
  flatFaults,brakeStops,block,blockSpeed,blockCharge,blockFaults,intercepted,plateBroken,push,crabX,crabDir,crabTime,crabWarned,
  standingOnCrab,lit:lit.slice(),blast,spinDeath,chain,deaths,hearts,hard,height,gripTime,loosened,climbWind,best})
 return Object.assign(g,{brineState})
}
