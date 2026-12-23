import { random } from './level.js';
import type { Level, Platform } from './level.js';

export type LateRoad = 28 | 30 | 31 | 32 | 33;
export const isLateRoad = (id:number): id is LateRoad => id===28||id===30||id===31||id===32||id===33;
export const isMountain = (id:number) => id===31 || id===32;
const summitContours: Record<LateRoad,number[]> = {
  28:[0,23,44,16,-12,-29,-7,21,18,0],
  30:[0,21,49,80,104,77,42,12,-15,0],
  31:[0,-30,-61,-102,-137,-169,-187,-151,-184,-217],
  32:[0,-25,-60,-98,-133,-104,-143,-169,-199,-227],
  33:[0,27,54,25,-8,-36,-64,-40,-18,0],
};
const summitShards: Record<LateRoad,number[]> = {
  28:[17,43,69],30:[12,35,67],31:[19,44,67],32:[13,44,64],33:[14,46,74],
};
export function makeLateRoad(stretch:LateRoad,seed:number):Level {
  const rng=random(seed ^ (stretch*96601));
  const level:Level={platforms:[],coins:[],crates:[],hazards:[],lamps:[],crumble:[],levers:[],sliders:[],lifts:[],finish:65240};
  const climb=isMountain(stretch);
  const contour=summitContours[stretch];
  for(let i=0;i<90;i++){
    const bay=i%10, block=Math.floor(i/10), section=Math.min(6,block);
    const x=i*720, y=690+contour[bay]+(climb?block*contour[9]:0);
    const width=([3,6,8].includes(bay) ? 628+Math.floor(rng()*42) : 720);
    const secret=summitShards[stretch].includes(i);
    const ridge:Platform={x,end:x+width,y,section,extra:false,traction:stretch===31&&[2,3,7,8].includes(bay)?.29:undefined};
    level.platforms.push(ridge);
    if(bay===0)level.lamps.push({x:x+108,y});
    for(let j=0;j<5;j++)level.coins.push({x:x+93+j*43,y:y-43-(j%2)*8,kind:0,taken:false});
    if(width<720)for(let j=0;j<3;j++)level.coins.push({x:x+width-68+j*41,y:y-63-(j===1?35:2),kind:0,taken:false});
    if(!secret && (stretch===31 && [2,7].includes(bay) || stretch===32 && [1,6].includes(bay) || stretch===30&&[2,5].includes(bay))){
      level.hazards.push({x:x+376,y,type:stretch===31?6:stretch===32?3:4,phase:rng()*3.8,dead:false});
    }
    if(secret||[2,5,7].includes(bay)){
      const step:Platform={x:x+146,end:x+289,y:y-78,section,extra:true};
      const upper:Platform={x:x+314,end:x+533,y:y-159,section,extra:true};
      level.platforms.push(step,upper);
      if(stretch===28){
        step.mechanism='raft';
        level.sliders!.push({platform:step,center:x+225,width:143,radius:61,phase:rng()*3.8});
      } else if(stretch===31) {
        step.mechanism='lift';
        level.lifts!.push({platform:step,lower:y-35,travel:105,phase:rng()*3.8});
      } else if(stretch===32 && !secret) {
        step.mechanism='crumble';
        level.crumble!.push({platform:step,clock:-1});
        upper.mechanism='crumble';
        level.crumble!.push({platform:upper,clock:-1});
      } else if(stretch===30||stretch===33) {
        upper.enabled=false;
        upper.mechanism='bridge';
        level.levers!.push({x:x+239,y:step.y,bridge:upper,on:false,effect:stretch===33?'mist':undefined});
      }
      if(secret){
        level.crates.push({x:x+444,y:upper.y,style:2,broken:false});
        level.coins.push({x:x+444,y:upper.y-52,kind:1,taken:false});
      } else level.coins.push({x:x+472,y:upper.y-43,kind:0,taken:false});
    }
  }
  const y=level.platforms.findLast(p=>!p.extra)!.y;
  level.platforms.push({x:64800,end:69200,y,section:6,extra:false});
  if(stretch===30){
    level.finish=68550;
    level.lamps.push({x:65115,y},{x:66600,y});
    level.arena={from:65521,to:66245,y,lanes:[65618,65826,66034]};
    level.promiseKey={x:65356,gate:66470,taken:false};
  }
  return level;
}
