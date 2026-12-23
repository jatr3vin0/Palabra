                                                    
                                                               
export const wallOpenings                = [
  {z:112,x:0,width:1.9},{z:249,x:-1.72,width:1.52},{z:395,x:1.68,width:1.51},
  {z:564,x:-1.68,width:1.47},{z:737,x:.42,width:1.46},{z:923,x:1.57,width:1.43},
  {z:1006,x:-1.57,width:1.43},{z:1114,x:1.5,width:1.52},{z:1164,x:-1.48,width:1.46},
];
export const wallGaps=[181,477,683,846,1226];
export function rollerX(thing       ,time        ) {
  return Math.sin(time*1.23 + thing.offset)*2.47;
}
export function makeWallRun(seed = 38067) {
  const things          = [];
  function add(x       ,z       ,kind              ) {things.push({x,z,kind,removed:false,offset:z*.17 + ((seed >>> 0) % 997) * .031});}
  for (const [i,opening] of wallOpenings.entries()) {
    const before=opening.z;
    const flank=i%2?2.28:-2.28;
    for(let j=0;j<5;j++)add(opening.x,before-19+j*3.1,'coin');
    add(flank,before+21,i%3===1?'spring':'crate');
    if(i%3===2)add(flank,before+26,'shard');
    else if(i>0)add(0,before+38,'roller');
  }
  for(const gap of wallGaps){
    for(let j=0;j<5;j++)add(0,gap-3+1.45*j,'coin');
  }
  const spec           ={
    finish:1280,checkpoint:185,things:things.sort((a,b)=>b.z-a.z),
    support:(_x,z)=>!wallGaps.some(gap=>z>gap&&z<gap+2.65),
    coinHeight:z=>wallGaps.some(gap=>z>=gap-3.2&&z<gap+3.2) ? .84 : .26,
    barrier:(x,previous,z)=>{
      const hit=wallOpenings.find(opening=>previous<=opening.z-.42&&z>opening.z-.42);
      return hit && Math.abs(hit.x-x)>hit.width-.28 ? hit.z-.42 : undefined;
    },
  };
  return spec;
}
