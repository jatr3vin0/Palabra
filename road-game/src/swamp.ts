import type { CourseSpec, Thing } from './trail.js';

export type Log = { x: number; from: number; to: number; touched: number };
export type Pool = { from: number; to: number; bridge: [number, number][]; logs: Log[] };
const POOL_STARTS = [106, 294, 481, 668, 861, 1102];
const ALT_WIDTH = 0.85;

export function buildSwamp() {
  const pools: Pool[] = POOL_STARTS.map((start,i) => {
    const span = i === 5 ? 19 : i >= 3 ? 16 : 13;
    const firstGap = i > 0 ? 2.08 + (i % 3) * 0.18 : 0;
    const bridge: [number, number][] = [
      [start, start + 3.2],
      [start + 3.2 + firstGap, start + 10.2],
      [start + 10.2 + (i >= 3 ? 2.12 : 0), start + span],
    ];
    const logs: Log[] = [];
    for (let side = -1; side < 2; side += 2) {
      const from = start + (side === 1 ? 2.15 : 0);
      logs.push({ x: side * 2.2, from, to: from + span * 0.48, touched: -30 },
        { x: side * 2.2, from: from + span * 0.54, to: start + span, touched: -30 });
    }
    return { from: start, to: start + span, bridge, logs };
  });
  const things: Thing[] = [];
  function add(x: number, z: number, kind: Thing['kind']) {
    things.push({ x, z, kind, offset: z * 0.31, removed: false });
  }
  for (const [i,pool] of pools.entries()) {
    const side = i % 2 === 0 ? -1 : 1;
    const at = pool.from;
    add(side * 1.8, at - 26, 'bug');
    if (i % 2 === 1) add(side * -1.8, at - 39, 'spring');
    for (let j = 0; j < 7; j++) add(j < 2 ? side * 0.66 : 0, at - 13 + j * 3.4, 'coin');
    add(side * 2.55, pool.to + 14, i % 2 === 0 ? 'shard' : 'crate');
    for (let j = 0; j < 5; j++) add(j % 2 === 0 ? 1.2 : -1.2, pool.to + 22 + j * 4.5, 'coin');
  }
  function support(x: number, z: number, y: number, time: number) {
    const pool = pools.find(r => z > r.from && z < r.to);
    if (!pool) return true;
    if (Math.abs(x) <= 0.82 && pool.bridge.some(([from,to]) => z >= from && z <= to)) return true;
    for (const log of pool.logs) {
      if (Math.abs(x - log.x) > ALT_WIDTH || z < log.from || z > log.to) continue;
      const phase = logPhase(log,time);
      if (phase >= 1) return false;
      if (phase === 0 && y <= 0.05) log.touched = time;
      return true;
    }
    return false;
  }
  const spec: CourseSpec = {
    finish: 1220, checkpoint: 187,
    things: things.sort((a,b) => b.z-a.z),
    support,
    coinHeight: z => pools.some(pool => z > pool.from && z < pool.to) ? 0.79 : 0.26,
  };
  return { spec, pools };
}

// 0 is a recovered log, 0–1 warns of sinking and >=1 is submerged.
export function logPhase(log: Log, time: number) {
  const elapsed = time - log.touched;
  if (elapsed > 2.5) return 0;
  return elapsed / 0.93;
}
