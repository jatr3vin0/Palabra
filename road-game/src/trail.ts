import { stallX } from './fog-fair.js';
import { makeEncounter } from './encounter.js';
import type { EncounterEvent } from './encounter.js';
import { lionPose } from './valley.js';
import { rollerX } from './wall-run.js';
import { arrowPosition } from './hedges.js';
export const STEP = 1 / 120;
export const FINISH = 1110;
export const CHECKPOINT = 180;
export type Kind = 'coin' | 'crate' | 'spring' | 'shard' | 'bug' | 'beam' | 'arrow' | 'roller' | 'lion' | 'vent' | 'stall' | 'balloon';
export type Thing = { x: number; z: number; kind: Kind; removed: boolean; offset: number };
export const pits = [140, 309, 469, 658, 817, 1010];
export const PIT_WIDTH = 2.85;
export const center = (z: number) => Math.sin(z * 0.036) * 3.6 + Math.sin(z * 0.013) * 5;
export const bugX = (item: Thing, time: number) => item.x + Math.sin(time * 1.9 + item.offset) * 0.78;
export function course() {
  const items: Thing[] = [];
  function add(x: number, z: number, kind: Kind) {
    items.push({ x, z, kind, removed: false, offset: z * 0.3 });
  }
  for (let segment = 0; segment < 6; segment++) {
    const start = 180 * segment;
    const flip = segment % 2 ? -1 : 1;
    add(0, start + 24, segment > 1 ? 'spring' : 'crate');
    add(-1.9 * flip, start + 42, 'crate');
    add(1.95 * flip, start + 48, 'crate');
    add(1.5 * flip, start + 61, 'bug');
    for (let i = 0; i < 6; i++) add(-1.55 * flip, start + 60 + i * 3.7, 'coin');
    add(0, start + 89, segment % 2 ? 'beam' : 'spring');
    add(-1.12 * flip, start + 97, 'crate');
    if (segment === 1 || segment === 3 || segment === 5) add(2.07 * flip, start + 113, 'shard');
    else add(2.07 * flip, start + 113, 'crate');
    add(0.72 * flip, start + 126, 'bug');
    if (segment >= 2) add(-1.7 * flip, start + 153, 'beam');
    add(1.42 * flip, start + 168, 'crate');
    if (segment >= 3) add(-1.45 * flip, start + 170, 'bug');
  }
  for (const gap of pits) {
    for (let i = 0; i < 5; i++) add(0, gap - 2.8 + i * 1.65, 'coin');
  }
  return items.sort((a, b) => b.z - a.z);
}

export type CourseSpec = {
  finish: number;
  checkpoint: number;
  things: Thing[];
  support(x: number, z: number, y: number, time: number): boolean;
  coinHeight(z: number): number;
  barrier?(x: number, previous: number, z: number): number | undefined;
  surface?(x:number,z:number,time:number):number;
  arena?: number;
  encounterSeed?: number;
};
export type Input = { steer: number; brake: boolean; jump: boolean; dive: boolean };
export type Signal = 'boss-warning' | 'boss-opening' | 'boss-counter' | 'boss-clear' | 'guard' | 'jump' | 'air' | 'land' | 'coin' | 'wood' | 'light' | 'hurt' | 'lantern' | 'win' | 'lose';
export type TrailHelp = { lives: number; shield: number; revive: number; enemySlow: number };
export function makeTrail(emit: (signal: Signal) => void, spec?: CourseSpec, help?: TrailHelp) {
  const things = spec?.things ?? course();
  const maxLives = 3 + Math.max(0,Math.floor(help?.lives ?? 0));
  let reserve = Math.max(0,Math.floor(help?.shield ?? 0));
  let revive = Math.min(1,Math.max(0,Math.floor(help?.revive ?? 0)));
  const enemySlow = Math.min(1,Math.max(0.7,help?.enemySlow ?? 1));
  const finish = spec?.finish ?? FINISH;
  const interval = spec?.checkpoint ?? CHECKPOINT;
  const coinHeight = spec?.coinHeight ?? (z => isPitCoin(z) ? 0.84 : 0.26);
  const state = { x: 0, z: 5, y: 0, vx: 0, vz: 0, vy: 0, time: 0, enemyTime: 0, lives: maxLives, coins: 0, pickups: 0, shards: 0,
    checkpoint: 0, shield: 0, bubble: 0, magnet: 0, speed: 0, reveal: 0, grounded: true, jumping: true, falling: false, diving: false,
    done: false, won: false, deaths: 0, maxZ: 5, shake: 0, notice: 0 };
  let boss = spec?.arena ? makeEncounter(spec.encounterSeed ?? 0,attackEffect) : undefined;
  let encounterActive = false;
  function attackEffect(event: EncounterEvent) {
    if(event==='hit') {
      const deaths=state.deaths;
      hit(true);
      if(state.deaths>deaths) {
        boss=makeEncounter(spec?.encounterSeed ?? 0,attackEffect);
        encounterActive=false;
      }
    } else if(event==='warn')emit('boss-warning');
    else if(event==='guard')emit('guard');
    else if(event==='counter')emit('boss-counter');
    else if(event==='complete')emit('boss-clear');
  }
  function hit(protectedHit = false) {
    if (protectedHit && reserve > 0) {
      reserve--;
      state.shield = .9;
      emit('guard');
      return;
    }
    state.lives--;
    state.deaths++;
    state.bubble = state.magnet = 0;
    state.shake = 0.34;
    if (!state.lives && revive) { revive--; state.lives = 1; }
    if (!state.lives) {
      state.done = true;
      emit('lose');
      return;
    }
    state.z = state.checkpoint + 6;
    state.x = state.y = state.vx = state.vy = state.vz = 0;
    state.falling = state.diving = false;
    state.grounded = state.jumping = true;
    state.shield = 1.8;
    emit('hurt');
  }
  function step(input: Input) {
    if (state.done) return;
    state.time += STEP;
    state.enemyTime += STEP * enemySlow;
    state.shield = Math.max(0, state.shield - STEP);
    state.speed = Math.max(0,state.speed-STEP);
    state.magnet = Math.max(0, state.magnet - STEP);
    state.notice = Math.max(0, state.notice - STEP);
    state.shake = Math.max(0, state.shake - STEP);
    const s = state;
    const surface = s.grounded ? spec?.surface?.(s.x,s.z,s.time) ?? 0 : 0;
    const drift = Math.abs(surface)<=1 ? surface : 0;
    const steer = input.steer * 5.2 + drift * 2.8;
    s.vx += (steer - s.vx) * (s.grounded && drift ? .045 : s.grounded ? .095 : .055);
    const atArena = boss && boss.state.phase!=='complete' && spec?.arena !== undefined && s.z>=spec.arena;
    if (atArena && !encounterActive) {
      encounterActive=true;
      s.checkpoint=spec!.arena!-13;
    }
    const target = atArena ? 0 : input.brake ? 2.3 : s.speed ? 11.1 : surface < -1 ? 9+surface*2.2 : 9;
    s.vz += (target - s.vz) * 0.044;
    const old = s.y;
    const oldZ = s.z;
    if (input.jump && !s.falling && (s.grounded || s.jumping) && !s.diving) {
      emit(s.grounded ? 'jump' : 'air');
      s.vy = s.grounded ? 6.8 : 5.6;
      s.jumping = s.grounded;
      s.grounded = false;
    }
    if (input.dive && !s.grounded && !s.falling) {
      s.diving = true;
      s.vy = Math.min(-12.4, s.vy);
    }
    s.x = Math.max(-2.95, Math.min(2.95, s.x + s.vx * STEP));
    s.z += s.vz * STEP;
    if(atArena && s.z>spec!.arena!+1.2){s.z=spec!.arena!+1.2;s.vz=0;}
    const barrier=spec?.barrier?.(s.x,oldZ,s.z);
    if (barrier !== undefined) { s.z=barrier; s.vz=1.3; }
    s.maxZ = Math.max(s.maxZ, s.z);
    let onPit = false;
    if (spec) onPit = !spec.support(s.x,s.z,s.y,s.time);
    else for (const gap of pits) if (s.z > gap && s.z < gap + PIT_WIDTH) onPit = true;
    if (s.grounded && onPit) { s.grounded = false; s.falling = true; }
    if (!s.grounded) {
      s.vy -= 20 * STEP;
      s.y += s.vy * STEP;
    }
    for (const item of things) {
      const attract = s.magnet > 0 && item.kind === 'coin';
      if (item.removed || Math.abs(s.z - item.z) > (attract ? 2.8 : 0.76)) continue;
      if (item.kind==='lion') {
        const lion=lionPose(item,s.enemyTime);
        if(lion.reach && Math.abs(s.x-lion.arm)<.82 && s.y<.58 && !(s.grounded&&input.brake) && !s.shield){
          if(s.bubble){s.bubble=0;s.shield=.9;emit('guard');}
          else {hit(true);return;}
        }
        continue;
      }
      const vent = item.kind==='vent';
      const stall = item.kind==='stall';
      if(vent && (s.enemyTime+item.offset)%4.4<2.3) continue;
      const volley = item.kind === 'arrow' ? arrowPosition(item,s.enemyTime) : undefined;
      if (volley && (volley.phase < 1.8 || volley.phase > 2.7)) continue;
      const x = volley?.x ?? (stall ? stallX(item,s.enemyTime) : item.kind === 'roller' ? rollerX(item,s.enemyTime) : item.kind === 'bug' ? bugX(item,s.enemyTime) : item.x);
      if (Math.abs(s.x - x) > (attract ? 5.5 : item.kind === 'coin' ? 0.58 : 0.76)) continue;
      if (item.kind === 'coin') {
        const height = coinHeight(item.z);
        if (attract || Math.abs(s.y + 0.35 - height) < 0.85) {
          item.removed = true;
          s.coins++;
          s.pickups++;
          emit('coin');
        }
        continue;
      }
      if (s.falling) continue;
      const solid = item.kind === 'beam' || item.kind === 'arrow' || item.kind === 'roller' || vent || stall;
      const top = stall ? .95 : vent ? .80 : solid ? 0.52 : item.kind === 'bug' ? 0.28 : 0.73;
      if (old >= top && s.y <= top && s.vy < 0 && !solid) {
        item.removed = item.kind !== 'balloon';
        if (item.kind === 'shard') { s.shards++; emit('light'); }
        else { s.coins += item.kind === 'bug' ? 1 : 3; emit('wood'); }
        s.y = top;
        s.vy = item.kind === 'balloon' ? 9.5 : s.diving ? 1.6 : item.kind === 'spring' ? 7.6 : 4.6;
        s.diving = false;
        s.jumping = true;
      } else if (s.y < top - 0.1 && (item.kind === 'bug' || solid) && !s.shield) {
        if (s.bubble) {
          s.bubble = 0;
          s.shield = 0.9;
          emit('guard');
        } else {
          hit(true);
          return;
        }
      } else if (s.diving && s.y <= 0.2 && !solid) {
        item.removed = true;
        s.shards += Number(item.kind === 'shard');
        s.coins += item.kind === 'shard' ? 0 : 3;
        emit(item.kind === 'shard' ? 'light' : 'wood');
      } else if (item.kind !== 'bug' && !solid && s.y < top - 0.1
        && oldZ <= item.z - 0.59 && s.z > item.z - 0.59) {
        s.z = item.z - 0.59;
        s.vz = 1.3;
      }
    }
    if (!s.grounded && s.y <= 0) {
      if (onPit) s.falling = true;
      if (!s.falling) {
        if (s.diving) { s.shake = 0.18; emit('land'); }
        s.grounded = s.jumping = true;
        s.diving = false;
        s.y = s.vy = 0;
      }
    }
    if (s.y < -1.9) { hit(); return; }
    if(atArena && boss && !s.falling) {
      const was=boss.state.phase;
      boss.step(STEP,{lane:s.x<-1 ? 0 : s.x>1 ? 2 : 1,height:s.y,guard:input.brake&&s.grounded,
        counter:old>0.01&&s.y===0&&s.grounded});
      if(was!=='opening'&&boss.state.phase==='opening')emit('boss-opening');
      if(s.done || !encounterActive)return;
    }
    const lamp = Math.floor(s.z / interval) * interval;
    if (lamp > s.checkpoint && lamp <= finish - 27) {
      s.checkpoint = lamp;
      s.notice = 2.3;
      emit('lantern');
    }
    if (s.z >= finish) {
      s.done = s.won = true;
      emit('win');
    }
  }
  function loseAtLantern(lantern: number) {
    state.checkpoint = lantern;
    hit();
  }
  return { state, things, step, finish, interval, coinHeight, loseAtLantern, maxLives, boss:()=>encounterActive ? boss?.state : undefined, arena:spec?.arena };
}

export function isPitCoin(z: number) {
  for (const gap of pits) if (z >= gap - 2.9 && z <= gap + 3.9) return true;
  return false;
}
