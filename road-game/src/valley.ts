import type { CourseSpec, Thing } from './trail.js';

export const valleyCrossings=[150,378,636,966,1181];
export const lionCrossings=[133,332,569,764,1046,1243];
export function lionPose(item: Thing,time:number) {
  const phase=(time+item.offset)%4.4;
  const reach=phase>=1.55&&phase<2.55;
  return { phase, reach, arm:item.x-Math.sign(item.x)*(reach?1.42:0) };
}
export function makeValley(seed:number,lions:boolean): CourseSpec {
  const things:Thing[]=[];
  const seedPhase=((seed>>>0)%673)*.0127;
  function add(x:number,z:number,kind:Thing['kind'],offset=z*.11) {
    things.push({x,z,kind,removed:false,offset:offset+seedPhase});
  }
  const marks=lions ? lionCrossings : [120,260,426,569,726,893,1062,1231];
  for(const [i,z] of marks.entries()){
    const side=i%2 ? 1 : -1;
    for(let j=0;j<7;j++)add(j%2===0?-.75:.75,z-28+j*3,'coin');
    add(side*2.1,z-19,i%2?'spring':'crate');
    if(lions) {
      add(side*2.55,z,'lion');
      if(i===3 || i===5) add(-side*2.55,z+5,'lion',z*.11+2.24);
    } else {
      add(side,z,'arrow');
      add(-side*1.4,z+44,'bug');
      if(i===2 || i===5)add(0,z+26,'roller');
    }
    if([1,3,5].includes(i))add(-side*2.57,z+14,'shard');
    else add(-side*2.48,z+26,'crate');
  }
  const gaps=lions ? [207,456,708,895,1307] : valleyCrossings;
  for(const z of gaps){
    for(let j=0;j<5;j++)add(0,z-2.3+j*1.37,'coin');
  }
  return {
    finish:lions?1390:1490,
    checkpoint:194,
    things:things.sort((a,b)=>b.z-a.z),
    support:(_x,z)=>!gaps.some(g=>z>g&&z<g+2.62),
    coinHeight:z=>gaps.some(g=>z>=g-2.6&&z<=g+3.4) ? .8 : .26,
    arena:lions ? undefined : 1346,
    encounterSeed:seed,
  };
}
