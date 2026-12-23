import { random } from './level.js';
                                        

const hills = [
  [0,20,44,62,35,12,-17,-34,-17,0],
  [0,-28,-49,-26,-8,18,38,9,-16,0],
  [0,-25,-55,-79,-51,-24,-7,18,4,0],
];
const hidden = new Set([14,38,65]);
export function makeCross(seed        )        {
  const rng = random(seed ^ 0x320190);
  const platforms                     = [];
  const coins                 = [];
  const crates                  = [];
  const hazards                   = [];
  const lamps                 = [];
  const powers                               = [];
  for(let chapter=0;chapter<7;chapter++){
    lamps.push({x:chapter*6900+110,y:709});
    const hill=hills[chapter%3];
    for(let bay=0;bay<10;bay++){
      const index=chapter*10+bay;
      const x=index*690,y=709+hill[bay];
      const gap=bay===0||bay===9||bay%3===0?0:53+Math.floor(rng()*27);
      platforms.push({x,end:x+690-gap,y,section:chapter,extra:false});
      for(let j=0;j<4;j++)coins.push({x:x+110+j*43,y:y-40-j%2*7,kind:0,taken:false});
      if(gap)for(let j=0;j<3;j++)coins.push({x:x+659-gap+j*(gap/2+29),y:y-(j===1?95:62),kind:0,taken:false});
      if(hidden.has(index)){
        platforms.push({x:x+168,end:x+351,y:y-96,section:chapter,extra:true});
        platforms.push({x:x+370,end:x+547,y:y-210,section:chapter,extra:true});
        crates.push({x:x+474,y:y-210,style:2,broken:false});
        coins.push({x:x+474,y:y-270,kind:1,taken:false});
      } else if(bay===6 && chapter>0){
        hazards.push({x:x+284,y,type:0,phase:rng()*3.8,dead:false});
        platforms.push({x:x+386,end:x+531,y:y-119,section:chapter,extra:true});
        coins.push({x:x+445,y:y-163,kind:0,taken:false});
      } else if(bay===2 && chapter>1 && chapter%2===0){
        powers.push({x:x+335,y:y-41,kind:'wings',taken:false});
      }
    }
  }
  return {platforms,coins,crates,hazards,lamps,powers,finish:47910};
}
