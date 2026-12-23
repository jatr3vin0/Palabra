import type { CourseSpec, Thing } from './trail.js';

export const FORK = { sign: 69, split: 78, choose: 104, end: 113, lamp: 62 } as const;
const rows = [156,225,338,458,540,646,762,865,978,1074];
export const hedgeGaps = [285, 518, 746, 1015];

export function arrowPosition(item: Thing, time: number) {
  const phase = (time + item.offset) % 4;
  const direction = item.x > 0 ? 1 : -1;
  return { phase, x: (3.3 - Math.max(0, phase - 1.8) * 7.5) * direction };
}
export function forkLane(x: number) {
  return x < -1.0 ? 0 : x > 1.0 ? 2 : 1;
}

export function buildHedges() {
  const things: Thing[] = [];
  function add(x: number, z: number, kind: Thing['kind']) {
    things.push({ x,z,kind,removed:false,offset:z * 0.11 });
  }
  for (const [i,z] of rows.entries()) {
    const side = i % 2 ? -1 : 1;
    add(side,z,'arrow');
    add(side * -2.15,z-22,'crate');
    if (i === 1 || i === 4 || i === 7) add(side * 2.58,z+19,'shard');
    else if (i > 1) add(side * 1.76,z+26,'bug');
    for (let j=0;j<5;j++) add(side * (1.6-j*.48), z - 12 + j*2, 'coin');
  }
  for (const z of hedgeGaps) {
    for (let j=0;j<5;j++) add(0,z - 2.4 + j*1.4,'coin');
  }
  const spec: CourseSpec = {
    finish:1215,
    checkpoint:187,
    things:things.sort((a,b)=>b.z-a.z),
    support:(_x,z)=>!hedgeGaps.some(gap=>z>gap && z<gap+2.45),
    coinHeight:z=>hedgeGaps.some(gap=>z>=gap-2.6 && z<=gap+3.3) ? 0.8 : 0.26,
  };
  return { spec };
}
