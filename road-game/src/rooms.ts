import { random } from './level.js';
import type { Level, Platform } from './level.js';

type Room = 6 | 7 | 8 | 9 | 10;
const guides: Record<Room,{ elevations: number[][]; secret: number[]; event: number[][] }> = {
  6: {
    elevations:[[0,0,-26,-45,-12,-35,-59,-29,2,0],[0,-46,-71,-50,-79,-47,-18,11,-29,0],[0,27,12,-15,-36,-64,-42,-18,-37,0]],
    secret:[12,36,53],event:[[2,5,8],[3,6],[1,5,8]],
  },
  7: {
    elevations:[[0,-39,-68,-48,-19,-43,-73,-41,-14,0],[0,-30,-75,-45,-83,-48,-12,16,-15,0],[0,18,-19,-51,-91,-57,-24,-48,-18,0]],
    secret:[11,35,63],event:[[1,2,7],[1,4,5,8],[2,4,5]],
  },
  8: {
    elevations:[[0,0,-27,-59,-26,11,43,13,-18,0],[0,-24,-53,-31,5,39,24,-10,-31,0],[0,31,5,-23,-48,-67,-37,-7,-21,0]],
    secret:[16,32,57],event:[[1,5,8],[2,4,7],[1,3,5,7]],
  },
  9: {
    elevations:[[0,25,13,0,33,12,-14,-36,-14,0],[0,32,59,21,48,11,-15,18,-12,0],[0,-23,16,45,13,39,5,26,-8,0]],
    secret:[14,33,61],event:[[2,4,6],[2,4,7],[3,5,7,8]],
  },
  10: {
    elevations:[[0,0,-29,-51,-24,5,31,16,-11,0],[0,22,48,20,50,16,-17,-43,-18,0],[0,-23,-53,-82,-48,-19,6,-18,15,0]],
    secret:[8,38,65],event:[[2,5,7],[2,4,6,8],[1,4,7]],
  },
};

export function makeRoom(room: Room, seed: number): Level {
  const design = guides[room];
  const spin = random(seed ^ (room * 42947));
  const platforms: Level['platforms'] = [];
  const coins: Level['coins'] = [];
  const crates: Level['crates'] = [];
  const hazards: Level['hazards'] = [];
  const lamps: Level['lamps'] = [];
  const sliders: NonNullable<Level['sliders']> = [];
  const trays: NonNullable<Level['trays']> = [];
  const levers: NonNullable<Level['levers']> = [];
  const dust: NonNullable<Level['dust']> = [];
  const powers: NonNullable<Level['powers']> = [];
  for (let chapter=0; chapter<7; chapter++) {
    const start=chapter*6900;
    const pattern=design.elevations[chapter%3];
    lamps.push({x:start+107,y:709});
    for(let bay=0;bay<10;bay++){
      const i=chapter*10+bay, x=start+bay*690, y=709+pattern[bay];
      const effect=design.event[chapter%3].includes(bay);
      const secret=design.secret.includes(i);
      const gap=bay===0 || bay===9 || room!==9 && effect || bay%4===0 ? 0 : 50+Math.floor(spin()*36);
      const ledge:Platform={x,end:x+690-gap,y,section:chapter,extra:false};
      platforms.push(ledge);
      for(let j=0;j<4;j++) coins.push({x:x+107+j*45,y:y-44-(j%2)*6,kind:0,taken:false});
      if(gap) {
        for(let j=0;j<3;j++) coins.push({x:ledge.end-36+j*(gap/2+32),y:y-(j===1?96:60),kind:0,taken:false});
      }
      if(room===6 && effect){
        dust.push({x:x+344,y,phase:spin()*5,washed:false});
        if (bay===design.event[chapter%3].at(-1)) {
          const refuge:Platform={x:x+397,end:x+571,y:y-99,section:chapter,extra:true,mechanism:'bridge',enabled:false};
          platforms.push(refuge);
          levers.push({x:x+155,y,bridge:refuge,on:false,effect:'dust'});
          coins.push({x:x+507,y:y-141,kind:0,taken:false});
        }
      } else if(room===7 && effect){
        const low:Platform={x:x+202,end:x+333,y:y-90,section:chapter,extra:true,mechanism:'tray'};
        const high:Platform={x:x+374,end:x+532,y:y-172,section:chapter,extra:true,mechanism:'tray'};
        platforms.push(low,high);
        trays.push({platform:low,phase:0},{platform:high,phase:1.5+spin()*.8});
        coins.push({x:x+451,y:y-215,kind:0,taken:false});
      } else if(room===8 && effect){
        hazards.push({x:x+326,y,type:1,phase:spin()*3.8,dead:false});
      } else if(room===9 && effect){
        const board:Platform={x:x+388,end:x+509,y:y-108,section:chapter,extra:true,mechanism:'raft'};
        platforms.push(board);
        sliders.push({ platform:board,center:x+435,radius:53,width:121,phase:spin() });
        platforms.push({x:x+495,end:x+646,y:y-170,section:chapter,extra:true});
        if (bay===design.event[chapter%3].at(-1)) {
          const drain:Platform={x:x+378,end:x+562,y:y-72,section:chapter,extra:true,mechanism:'bridge',enabled:false};
          platforms.push(drain);
          levers.push({x:x+181,y,bridge:drain,on:false,effect:'water'});
          coins.push({x:x+523,y:y-121,kind:0,taken:false});
        }
      } else if(room===10 && effect){
        hazards.push({x:x+367,y,type:4,phase:spin()*3.8,dead:false});
      } else if(bay===0 && chapter>0 && chapter%2){
        const kind=room===6?'speed':room===7?'magnet':room===8?'shield':room===9?'star':'speed';
        powers.push({x:x+344,y:y-42,kind,taken:false});
      }
      if(secret || !effect && bay===6){
        platforms.push({x:x+115,end:x+242,y:y-86,section:chapter,extra:true});
        platforms.push({x:x+257,end:x+477,y:y-170,section:chapter,extra:true});
        if(secret) {
          crates.push({x:x+355,y:y-170,style:2,broken:false});
          coins.push({x:x+355,y:y-229,kind:1,taken:false});
        } else for(let j=0;j<3;j++) coins.push({x:x+285+j*72,y:y-211,kind:0,taken:false});
      } else if(!effect && bay===4) crates.push({x:x+335,y,style:1,broken:false});
    }
  }
  const tail = room <= 7 ? 2 : 7;
  lamps.push({x:48406,y:709});
  for(let i=0;i<tail;i++){
    const x=48300+i*690;
    const y=709-(i%3===1 ? 27 : i%3===2 ? 54 : 0);
    const gap=i%2===0 && i<tail-1 ? 58 : 0;
    platforms.push({x,end:x+690-gap,y,section:6,extra:false});
    if(i<tail-1) for(let j=0;j<5;j++) coins.push({x:x+95+j*42,y:y-45,kind:0,taken:false});
    if(room===8 && i===4) hazards.push({x:x+388,y,type:1,phase:.85,dead:false});
    if(room===10 && i===4) hazards.push({x:x+355,y,type:4,phase:.55,dead:false});
  }
  return {platforms,coins,crates,hazards,lamps,sliders,trays,levers,dust,powers,finish:48300+tail*690-320};
}
