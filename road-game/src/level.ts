import type { PowerPickup } from './power.js';
export const STEP = 1 / 120;
export const SPEED = 365;
export const GRAVITY = 2300;
export const JUMP = 850;
export const AIR_JUMP = 720;
export const RADIUS = 15;
export const SECTION = 6900;
export const SECTIONS = 7;
export type Platform = { x: number; end: number; y: number; section: number; extra: boolean; traction?:number; enabled?: boolean; mechanism?: 'lift' | 'bridge' | 'tray' | 'raft' | 'crumble' };
export type Coin = { x: number; y: number; kind: number; taken: boolean };
export type Crate = { x: number; y: number; style: number; broken: boolean };
export type Hazard = { x: number; y: number; type: number; phase: number; dead: boolean };
export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function makeLevel(seed: number, difficulty: number) {
  const next = random(seed);
  const platforms: Platform[] = [];
  const coins: Coin[] = [];
  const crates: Crate[] = [];
  const hazards: Hazard[] = [];
  const lamps: { x: number; y: number }[] = [];
  const gapPlan = [
    [0, 58, 64, 0, 73, 0, 82, 0, 70],
    [74, 91, 78, 109, 68, 94, 0, 102, 82],
    [0, 78, 0, 106, 0, 78, 90, 0, 89],
    [82, 103, 71, 0, 114, 0, 99, 117, 89],
    [96, 114, 124, 86, 104, 118, 88, 126, 91],
    [0, 60, 0, 79, 83, 0, 95, 0, 82],
    [75, 99, 90, 112, 84, 104, 0, 107, 87],
  ];
  const heightPlan = [
    [0,0,-38,0,-38,35,-36,39,0,0], [0,-42,-76,-42,-79,-110,-66,-31,0,0],
    [0,0,-36,10,-35,10,0,-34,0,0], [0,-33,-68,-105,-62,-36,-75,-40,0,0],
    [0,-33,-75,-119,-81,-39,-72,-36,0,0], [0,0,-29,4,-27,-52,-25,0,27,0],
    [0,26,-8,24,-15,-42,-7,27,4,0],
  ];
  const addCrate = (x: number, y: number, style = 0) => crates.push({ x, y, style, broken: false });
  const addCoin = (x: number, y: number, kind = 0) => coins.push({ x, y, kind, taken: false });
  for (let section = 0; section < SECTIONS; section++) {
    const base = section * SECTION;
    lamps.push({ x: base + 110, y: 709 });
    const local = heightPlan[section].slice();
    const stops = new Map<number, number>();
    if (section > 0) stops.set(7, section === 4 ? 2 : 0);
    else stops.set(6, 0);
    if (section >= 2 && section <= 4) {
      stops.set(2, 1);
      stops.set(5, 1);
      if (section === 3) stops.set(8, 1);
    }
    if (section === 2) stops.set(4, 2);
    if (section === 5) stops.set(3, 2);
    if (section === 6) stops.set(5, 2);
    for (let i = 0; i < 9; i++) if (stops.has(i)) local[i + 1] = local[i];
    local[9] = 0;
    if (stops.has(8)) local[8] = 0;
    for (let i = 0; i < 10; i++) {
      const x = base + i * 690;
      const y = 709 + local[i];
      const regularGap = gapPlan[section][i] ?? 0;
      const plannedGap = stops.has(i) ? 0 : difficulty <= 0.05 ? Math.min(regularGap, section < 2 ? 70 : 90) : regularGap;
      const gap = plannedGap ? plannedGap + Math.round(next() * 12 + 14 * difficulty) : 0;
      const end = x + 690 - gap;
      platforms.push({ x, end, y, section, extra: false });
      if (i > 0 || section === 0) {
        for (let j = 0; j < 4; j++) addCoin(x + 187 + j * 42, y - 45 - (j === 1 || j === 2 ? 8 : 0));
      }
      if (gap) {
        const nextY = 709 + local[i + 1];
        for (let j = 0; j < 3; j++) {
          addCoin(end - 31 + (gap + 62) * j / 2, y + (nextY - y) * j / 2 - (j === 1 ? 112 : 70));
        }
      }
      const isVault = (section === 1 || section === 3 || section === 5) && i === 4;
      const isLoft = isVault || (section >= 1 && (i === 1 || i === 6)) || (section === 0 && i === 2);
      if (isLoft) {
        const height = isVault ? 207 : 169 + (section > 3 ? 17 : 0);
        platforms.push({ x: x + 250, end: x + 424, y: y - height, section, extra: true });
        addCrate(x + 340, y - height, isVault ? 2 : 1);
        addCoin(x + 274, y - height - 44);
        addCoin(x + 410, y - height - 44);
        if (isVault) addCoin(x + 340, y - height - 77, 1);
        addCrate(x + 200, y, 1);
        if (section >= 3) {
          platforms.push({ x: x + 438, end: x + 523, y: y - height + 65, section, extra: true });
          addCrate(x + 479, y - height + 65);
        }
      } else if (!stops.has(i)) {
        addCrate(x + (section === 0 && i === 0 ? 385 : 315), y, (section + i) % 5 === 0 ? 1 : 0);
        if (section > 0 && i % 3 !== 1) addCrate(x + 411, y);
      } else if (i !== 0) {
        addCrate(x + 548, y, 1);
      }
      const type = stops.get(i);
      if (type !== undefined) hazards.push({ x: x + (type === 2 ? 344 : 377), y, type, phase: next() * 3.8, dead: false });
    }
  }
  return { platforms, coins, crates, hazards, lamps, finish: SECTION * SECTIONS - 320 };
}
export type Lift = { platform: Platform; lower: number; travel: number; phase: number };
export type Lever = { x: number; y: number; bridge: Platform; on: boolean; effect?: 'water' | 'dust' | 'mist' };
export type Slider = { platform: Platform; center: number; width: number; radius: number; phase: number };
export type Tray = { platform: Platform; phase: number };
export type Crumble = { platform: Platform; clock: number };
export type Arena = { from: number; to: number; y: number; lanes: [number,number,number] };
export type Dust = { x: number; y: number; phase: number; washed: boolean };
export type Level = ReturnType<typeof makeLevel> & { lifts?: Lift[]; levers?: Lever[]; powers?: PowerPickup[]; sliders?: Slider[]; trays?: Tray[]; dust?: Dust[]; crumble?: Crumble[]; arena?: Arena; promiseKey?: { x:number; gate:number; taken:boolean } };
export const hazardPhase = (h: Hazard, time: number, slow: number) => (time * slow + h.phase) % 3.8;
export function hazardX(h: Hazard, time: number, slow: number) {
  if (h.type === 1 || h.type === 3) return h.x;
  if (h.type === 0) return h.x + Math.sin(time * slow * 2 + h.phase) * 60;
  const phase = hazardPhase(h, time, slow);
  if (h.type === 5 || h.type === 6) return h.x + (h.phase > 1.9 ? 1 : -1) * (117 - Math.max(0,phase-.86)*140);
  if (h.type === 4) return h.x + 102 - Math.max(0,phase-1.1)*92;
  return h.x + (phase < 0.8 ? 90 : Math.max(-86, 90 - (phase - 0.8) * 75));
}

export const rockY = (floor: number, phase: number) => floor - Math.max(18, 265 - (phase - 1.30) ** 2 * 302);
