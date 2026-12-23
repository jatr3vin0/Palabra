import { random } from './level.js';
import type { Level } from './level.js';

const climb = [
  [0,0,32,67,105,142,176,210,243,271],
  [271,312,349,384,420,450,481,520,549,565],
  [565,551,527,505,474,444,424,408,397,397],
  [397,437,482,529,581,625,672,707,738,765],
  [765,776,816,862,914,955,1002,1034,1074,1112],
  [1112,1082,1055,1036,1017,1003,993,979,972,972],
  [972,1005,1039,1075,1114,1151,1187,1221,1260,1288],
];
const chutes = [[6],[2,8],[5],[2,6],[2,5,8],[4],[3,6,8]];
const secrets = new Set([13,35,55]);

export function makeSinai(seed: number): Level {
  const randomize = random(seed ^ 0x40330e);
  const platforms: Level['platforms'] = [];
  const coins: Level['coins'] = [];
  const crates: Level['crates'] = [];
  const hazards: Level['hazards'] = [];
  const lamps: Level['lamps'] = [];
  for(let section=0;section<climb.length;section++){
    lamps.push({x:section*6900+110,y:709-climb[section][0]});
    for(let plot=0;plot<10;plot++){
      const i=section*10+plot;
      const x=i*690;
      const y=709-climb[section][plot];
      const chute=chutes[section].includes(plot);
      const gap=chute || plot===0 || plot===9 || i%3===0 ? 0 : 55 + Math.floor(randomize()*32);
      platforms.push({x,end:x+690-gap,y,section,extra:false});
      if(chute) hazards.push({x:x+335,y,type:3,phase:randomize()*3.8,dead:false});
      for(let j=0;j<5;j++) coins.push({x:x+50+j*46,y:y-42-(j%2)*9,kind:0,taken:false});
      if(!chute && (secrets.has(i) || plot===4 && section>1)){
        platforms.push({x:x+110,end:x+235,y:y-90,section,extra:true});
        platforms.push({x:x+245,end:x+426,y:y-177,section,extra:true});
        const shard=secrets.has(i);
        crates.push({x:x+315,y:y-177,style:shard?2:1,broken:false});
        if(shard) coins.push({x:x+315,y:y-250,kind:1,taken:false});
        else coins.push({x:x+396,y:y-218,kind:0,taken:false});
      } else if(!chute && plot%3===1) {
        crates.push({x:x+411,y,style:1,broken:false});
      }
    }
  }
  return {platforms,coins,crates,hazards,lamps,finish:48020};
}
