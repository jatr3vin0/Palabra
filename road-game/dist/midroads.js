import { random } from './level.js';
                                                  

                                             

const layouts                                                                                       = {
  21:{floors:[0,30,68,91,60,28,52,17,-16,-46],vaults:[14,37,64],gaps:[3,6,8],beats:[2,4,7]},
  22:{floors:[0,-24,-54,-22,12,37,14,-17,-45,-15],vaults:[15,39,62],gaps:[3,5,8],beats:[2,4,7]},
  24:{floors:[0,32,57,82,70,43,12,-19,-39,-12],vaults:[13,35,66],gaps:[3,6,8],beats:[2,5,7]},
  25:{floors:[0,-33,-66,-32,4,31,9,-23,-52,-18],vaults:[14,36,65],gaps:[2,5,8],beats:[2,4,7]},
  26:{floors:[0,34,70,46,19,-13,-47,-78,-44,-9],vaults:[15,37,68],gaps:[3,6,8],beats:[2,4,7]},
};

export function isMidroad(stretch       )                     {
  return Object.hasOwn(layouts,stretch);
}

export function makeMidroad(stretch        , seed       )       {
  const rng=random(seed ^ (stretch*68431));
  const {floors,vaults,gaps,beats}=layouts[stretch];
  const level      ={
    platforms:[],coins:[],crates:[],hazards:[],lamps:[],
    lifts:[],sliders:[],levers:[],finish:60000,
  };
  const bayWidth=750;
  for(let i=0;i<80;i++){
    const bay=i%10, bank=Math.floor(i/10), x=i*bayWidth, y=690+floors[bay];
    const section=Math.min(6,bank);
    const gap=gaps.includes(bay) ? 52+Math.floor(rng()*45) : 0;
    level.platforms.push({x,end:x+bayWidth-gap,y,section,extra:false});
    if(bay===0) level.lamps.push({x:x+104,y});
    for(let j=0;j<5;j++)level.coins.push({x:x+88+j*52,y:y-43-(j%2)*7,kind:0,taken:false});
    if(gap)for(let j=0;j<3;j++)level.coins.push({x:x+bayWidth-gap-75+j*(35+gap*.5),y:y-(j===1?106:63),kind:0,taken:false});

    const secret=vaults.includes(i);
    if(beats.includes(bay) && !secret){
      if(stretch===21 || stretch===26){
        level.hazards.push({x:x+375,y,type:stretch===21?3:5,phase:rng()*3.8,dead:false});
      } else if(stretch===24 && bank%2===0) level.hazards.push({x:x+390,y,type:0,phase:rng()*3.8,dead:false});
    }
    if(secret || beats.includes(bay)){
      const step         ={x:x+160,end:x+280,y:y-76,section,extra:true};
      const upper         ={x:x+320,end:x+564,y:y-160,section,extra:true};
      level.platforms.push(step,upper);
      if(stretch===22){
        level.crates.push({x:x+121,y,style:1,broken:false});
        const tray         ={x:x+395,end:x+483,y:y-230,section,extra:true,mechanism:'tray'};
        level.platforms.push(tray);
        level.sliders .push({platform:tray,center:x+439,width:88,radius:65,phase:rng()*3.8});
      } else if(stretch===25 || (stretch===26 && (bay===7 || i===77))){
        step.mechanism='lift';
        level.lifts .push({platform:step,lower:y-36,travel:76,phase:rng()*3.8});
      }
      if(secret){
        level.crates.push({x:x+470,y:upper.y,style:2,broken:false});
        level.coins.push({x:x+470,y:upper.y-56,kind:1,taken:false});
        if(stretch===25||stretch===26){
          const shelf         ={x:x+575,end:x+712,y:upper.y-39,section,extra:true,enabled:false,mechanism:'bridge'};
          level.platforms.push(shelf);
          level.levers .push({x:x+408,y:upper.y,bridge:shelf,on:false});
          level.coins.push({x:x+665,y:shelf.y-46,kind:0,taken:false});
        }
      } else level.coins.push({x:x+459,y:upper.y-42,kind:0,taken:false});
    }
  }
  const endY=690+floors.at(-1) ;
  level.platforms.push({x:60000,end:64100,y:endY,section:6,extra:false});
  level.finish=stretch===24 ? 63740 : 60930;
  if(stretch===24){
    level.lamps.push({x:60280,y:endY},{x:61560,y:endY});
    level.arena={from:60521,to:61245,y:endY,lanes:[60618,60826,61034]};
  }
  return level;
}
