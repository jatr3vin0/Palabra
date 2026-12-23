                                                    

export const shadowGaps=[153,461,771,1020,1285,1519];
export const fairGaps=[211,476,737,967,1209,1478];
export function stallX(item      ,time       ) {
  const phase=(time+item.offset)%4;
  const swing=phase<.5?0:phase<2? (phase-.5)/1.5 : phase<2.5?1:(4-phase)/1.5;
  return item.x+Math.sign(item.x)*(-1.08*swing);
}

export function makeFogFair(stretch      ,seed       )            {
  const fair=stretch===23;
  const things        =[];
  const phase=((seed>>>0)%677)*.012;
  const gaps=fair?fairGaps:shadowGaps;
  function add(x       ,z       ,kind              ){
    things.push({x,z,kind,removed:false,offset:z*.093+phase});
  }
  const scenes=fair?[96,265,420,598,806,1020,1304,1512]:[106,273,424,604,813,1079,1270,1519];
  for(const [i,z] of scenes.entries()){
    const edge=i%2===0?-1:1;
    for(let j=0;j<7;j++) add(j===3?edge*.52:0,z-38+j*3.9,'coin');
    if(fair){
      add(edge*2.5,z-10,'stall');
      add(-edge*2.1,z+7,'balloon');
      add(-edge*2.42,z+19,'balloon');
      add(edge*2.14,z+29,'arrow');
    } else {
      add(edge*2.17,z+16,'vent');
      add(-edge*2.65,z-14,'crate');
    }
    if([2,4,6].includes(i))add(-edge*2.35,z+(fair?24:5),'shard');
  }
  for(const z of gaps)for(let j=0;j<4;j++)add(0,z-4+j*1.9,'coin');
  return {
    finish:fair?1610:1660,checkpoint:183,things:things.sort((a,b)=>b.z-a.z),
    support:(_x,z)=>!gaps.some(g=>z>g&&z<g+2.75),
    coinHeight:z=>gaps.some(g=>z>g-4.1&&z<g+3.3)?.8:.26,
  };
}

export const saltGaps=[214,476,743,1012,1245,1540];
export const meadowGaps=[196,395,653,928,1162,1421,1637];
export const meadowFloods=[95,319,541,780,1060,1320,1508];
export const saltGusts=[124,350,614,852,1101,1330,1609];

export function gust(s       ) {
  const phase=s%6;
  return phase>2.45&&phase<4.95 ? Math.sin((phase-2.45)*Math.PI/2.5) : 0;
}
export const saltPhase=(time       ,z       ,seed       )=>(time+z*.074+((seed>>>0)%509)*.013)%6;
export function highWater(time       ,z       ) {
  return .5-.5*Math.cos((time+z*.071)*Math.PI/4.1);
}

export function makeSaltMeadow(stretch      ,seed       )            {
  const salt=stretch===27;
  const gaps=salt?saltGaps:meadowGaps;
  const episodes=salt?saltGusts:meadowFloods;
  const things        =[];
  const phase=((seed>>>0)%509)*.013;
  function add(x       ,z       ,kind              ){
    things.push({x,z,kind,removed:false,offset:z*.092+phase});
  }
  for(const [i,z] of episodes.entries()){
    const side=i%2===0 ? -1 : 1;
    for(let j=0;j<7;j++)add(side*.36,z-27+j*4.7,'coin');
    add(side*2.05,z-9,'crate');
    add(-side*2.27,z+19,salt?'roller':'spring');
    if(i===2 || i===4 || i===6)add(side*2.31,z+27,'shard');
    if(i>2)add(-side*2.23,z+34,'bug');
  }
  for(const z of gaps) for(let j=0;j<4;j++)add(0,z-3.7+j*1.8,'coin');
  return {
    finish:salt?1698:1740,checkpoint:180,things:things.sort((a,b)=>b.z-a.z),
    support:(_x,z)=>!gaps.some(g=>z>g&&z<g+2.84),coinHeight:z=>gaps.some(g=>Math.abs(z-g)<4)?.8:.28,
    surface(x,z,time){
      const span=episodes.find(site=>Math.abs(site-z)<18);
      if(span===undefined) return 0;
      if(salt) return Math.abs(x)>1.58 ? 0 : gust(saltPhase(time,span,seed))*(episodes.indexOf(span)%2?1:-1);
      return Math.abs(x)>1.2 ? -1-highWater(time,span)*.8 : 0;
    },
  };
}
