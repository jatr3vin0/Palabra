import { random } from './level.js';
import type { Level, Platform } from './level.js';

const shelves = [
  [0,0,-28,-52,-26,0,-31,-44,-24,0],
  [0,-21,-49,-30,-57,-34,0,21,0,0],
  [0,18,0,-38,-61,-36,-8,-36,-71,-38],
  [-38,-62,-93,-69,-45,-13,-37,-58,-34,0],
  [0,0,21,0,-39,-67,-40,-20,-43,-21],
  [-21,-41,-68,-51,-23,0,-26,-49,-27,0],
  [0,-22,-48,-69,-48,-24,0,18,0,0],
];
const doors = [14,27,42,55,64];
const lofts = [7,21,32,48,61];
const treasure = new Set([7,32,61]);

export function makeInterpreter(seed: number): Level {
  const roll = random(seed ^ 0x81832);
  const platforms: Level['platforms'] = [];
  const coins: Level['coins'] = [];
  const crates: Level['crates'] = [];
  const hazards: Level['hazards'] = [];
  const lamps: Level['lamps'] = [];
  const lifts: NonNullable<Level['lifts']> = [];
  const levers: NonNullable<Level['levers']> = [];
  const powers: NonNullable<Level['powers']> = [];

  for (let room=0;room<shelves.length;room++) {
    lamps.push({x:room*6900+105,y:709+shelves[room][0]});
    for (let bay=0;bay<10;bay++) {
      const i=room*10+bay;
      const x=i*690;
      const y=709+shelves[room][bay];
      const door=doors.includes(i);
      const loft=lofts.includes(i);
      const gap=door ? 116 : loft || bay===0 || bay===9 || (bay+room)%3===0 ? 0 : 55+Math.floor(roll()*26);
      platforms.push({x,end:x+690-gap,y,section:room,extra:false});
      if (bay === 0 && room >= 1 && room <= 4) {
        const kinds = ['shield','magnet','speed','star'] as const;
        powers.push({ x:x+303,y:y-40,kind:kinds[room-1],taken:false });
      }
      for (let j=0;j<4;j++) coins.push({x:x+76+j*63,y:y-47-(j%2)*8,kind:0,taken:false});
      if(door){
        const bridge:Platform={x:x+690-gap-8,end:x+704,y:y-10,section:room,extra:true,enabled:false,mechanism:'bridge'};
        platforms.push(bridge);
        levers.push({x:x+424,y,bridge,on:false});
        for (let j=0;j<3;j++) coins.push({x:x+465+j*32,y:y-43,kind:0,taken:false});
      } else if(loft){
        const lower=y-33, travel=135;
        const platform:Platform={x:x+177,end:x+301,y:lower,section:room,extra:true,mechanism:'lift'};
        platforms.push(platform,{x:x+321,end:x+527,y:y-170,section:room,extra:true});
        lifts.push({platform,lower,travel,phase:roll()*0.65});
        const shard=treasure.has(i);
        crates.push({x:x+401,y:y-170,style:shard?2:1,broken:false});
        if(shard) coins.push({x:x+401,y:y-230,kind:1,taken:false});
        else coins.push({x:x+480,y:y-218,kind:0,taken:false});
      } else if(bay===3 && room>0) {
        hazards.push({x:x+355,y,type:0,phase:roll()*3.8,dead:false});
      } else if(bay%3===0 && bay>0) {
        crates.push({x:x+419,y,style:1,broken:false});
      }
    }
  }
  return {platforms,coins,crates,hazards,lamps,lifts,levers,powers,finish:48010};
}
