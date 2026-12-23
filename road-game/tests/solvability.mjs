import assert from 'node:assert/strict';
import { hazardPhase, hazardX } from '../dist/level.js';
import { makeSimulation } from '../dist/road.js';

export function config(seed, difficulty = 0.08, changes = {}) {
  return {
    stretch: 0, seed, difficulty, fromEs: '', toEs: '',
    help: { lives: 0, shield: 0, revive: 0, hints: 0, enemySlow: 1, coinBonus: 1, ...changes },
    hero: { stage: 1, gender: 'boy' }, host: { speak() {}, sfx() {} },
  };
}

export function bot(seed, difficulty, maximum = 205, stretch = 0) {
  let result;
  let deathAt;
  const sim = makeSimulation({ ...config(seed, difficulty), stretch }, r => { result = r; });
  const main = sim.level.platforms.filter(p => !p.extra);
  const crossedRakes = new Set();
  const input = { left: false, right: true, jump: false, pressed: false, down: false };
  for (let tick = 0; !result && tick < maximum * 120; tick++) {
    const p = sim.player;
    const time = sim.view.time;
    input.pressed = false;
    input.right = true;
    if (p.floor) {
      input.jump = false;
      const i = main.indexOf(p.floor);
      const next = main[i + 1];
      const rim = p.floor.end - p.x;
      if (i >= 0 && next && (next.x > p.floor.end || next.y < p.floor.y) && rim < 44) {
        input.pressed = true;
      }
      for (const hazard of sim.level.hazards) {
        if (hazard.dead || (stretch===32 ? Math.abs(hazard.y-p.y)>212 : hazard.y!==p.y) || Math.abs(hazard.x - p.x) > 240) continue;
        if (hazard.type >= 4) continue;
        if (hazard.type === 3) {
          const distance = hazard.x - p.x;
          const moment = hazardPhase(hazard,time,1);
          if(stretch===32){
            if(distance>0 && !crossedRakes.has(hazard)){
              if(moment>=2.61&&moment<2.88)crossedRakes.add(hazard);
              else input.right=false;
            }
          } else if (distance > 46 && distance < 166 && moment >= 0.56 && moment <= 2.58) input.right = false;
          continue;
        }
        const x = hazardX(hazard, time, 1);
        const gap = x - p.x;
        if (hazard.type === 2 && hazardPhase(hazard, time, 1) > 3.02) {
          const restartGap = hazard.x + 90 - p.x;
          if (restartGap < 112 && restartGap > 48) input.pressed = true;
          continue;
        }
        if (gap < 113 && gap > 25) input.pressed = true;
      }
      input.jump = input.pressed;
    }
    if (stretch === 10 || stretch===26 || stretch===30 || stretch===31) for (const hazard of sim.level.hazards) {
      if (hazard.type < 4 || crossedRakes.has(hazard) || Math.abs(hazard.y-p.y)>210) continue;
      const distance = hazard.x-p.x;
      if (distance <= 0 || distance >= 264) continue;
      const moment = hazardPhase(hazard,time,1);
      if (hazard.type>=5 ? moment >= 2.45 && moment < 2.64 : moment >= 2.94 && moment < 3.42) crossedRakes.add(hazard);
      else input.right=false;
    }
    if (sim.level.arena) {
      const arena = sim.level.arena, boss = sim.boss();
      if (boss && boss.phase!=='complete') {
        const target = arena.lanes[boss.lane];
        const distance = target-p.x;
        input.right=distance>21;
        input.left=distance< -21;
        if(p.floor && (boss.phase==='opening' || boss.phase==='warning'&&boss.time>.81)) {
          input.pressed = true;
          input.jump = true;
        }
      } else input.left=false;
    }
    const deaths = sim.view.deaths;
    sim.step(input);
    if (sim.view.deaths > deaths) { crossedRakes.clear(); deathAt = { x: p.x, y: p.y, time: sim.view.time }; }
  }
  return { result, deathAt, position: sim.player.x, key:sim.level.promiseKey };
}

const results = [];
for (let seed = 0; seed < 50; seed++) {
  for (const difficulty of [0.04, 1]) {
    const { result, deathAt, position } = bot(seed, difficulty);
    assert.ok(result?.win && result.deaths === 0, JSON.stringify({ seed, difficulty, result, deathAt, position }));
    assert.ok(result.seconds >= 120);
    results.push(result.seconds);
  }
}
console.log('100 complete, death-free runs. Time range:', Math.min(...results).toFixed(2), 'to', Math.max(...results).toFixed(2), 'seconds.');

const demo = bot(38067, 0.04).result;
assert.ok(demo?.win && demo.deaths === 0);

const idle = { left: false, right: false, jump: false, pressed: false, down: false };
let failed;
let callbacks = 0;
const recovery = makeSimulation(config(38067, 0.08), result => { failed = result; callbacks++; });
const nextLamp = recovery.level.lamps[1];
recovery.player.x = nextLamp.x;
recovery.player.y = nextLamp.y;
recovery.step(idle);
assert.equal(recovery.view.checkpoint, 1);
for (let i = 0; i < 3; i++) {
  recovery.player.y = 950;
  recovery.step(idle);
  for (let j = 0; j < 85; j++) recovery.step(idle);
  assert.equal(recovery.state().lives, 2 - i);
  if (i < 2) assert.equal(recovery.player.x, nextLamp.x);
}
assert.equal(failed?.win, false);
assert.equal(failed?.deaths, 3);
assert.equal(callbacks, 1);

const secrets = makeSimulation(config(38067, 0.08), () => {});
const fragments = secrets.level.coins.filter(coin => coin.kind === 1);
assert.equal(fragments.length, 3);
for (const fragment of fragments) {
  const floor = secrets.level.platforms.find(p => !p.extra && fragment.x > p.x && fragment.x < p.end);
  assert.ok(floor);
  secrets.player.x = fragment.x;
  secrets.player.y = floor.y;
  secrets.player.vy = 0;
  secrets.player.floor = floor;
  secrets.step({ ...idle, jump: true, pressed: true });
  for (let j = 0; j < 40; j++) secrets.step({ ...idle, jump: true });
  secrets.step({ ...idle, jump: true, pressed: true });
  for (let j = 0; j < 41; j++) secrets.step({ ...idle, jump: true });
  secrets.step({ ...idle, down: true });
  for (let j = 0; j < 40; j++) secrets.step(idle);
  assert.ok(fragment.taken);
}
assert.equal(secrets.state().shards, 3);
console.log('Default demo seed, lantern recovery, game over and all three shard jumps passed.');

const combos = makeSimulation(config(38067, 0.08), () => {});
const first = combos.level.crates[0];
const entrance = combos.level.platforms[0];
Object.assign(combos.player, { x: first.x, y: entrance.y, floor: entrance });
combos.step({ ...idle, jump: true, pressed: true });
for (let j = 0; j < 36; j++) combos.step({ ...idle, jump: true });
const firstArc = combos.player.y;
combos.step({ ...idle, jump: true, pressed: true });
assert.ok(combos.player.vy < -650);
assert.equal(combos.player.airJump, false);
for (let j = 0; j < 35; j++) combos.step({ ...idle, jump: true });
assert.ok(combos.player.y < firstArc - 90);
combos.step({ ...idle, jump: true, pressed: true });
assert.ok(combos.player.vy > -100);
combos.step({ ...idle, down: true });
assert.ok(combos.player.vy > 1000);
for (let j = 0; j < 45; j++) combos.step(idle);
assert.equal(combos.player.airJump, true);
assert.equal(combos.player.diving, false);
assert.equal(first.broken, true);
assert.ok(combos.state().coins > 0);
console.log('Double jump, its single-use limit, ground pound and crate payout passed.');

for (let seed=0; seed<25; seed++) {
  const attempt=bot(seed,0.09,205,2);
  assert.ok(attempt.result?.win && attempt.result.deaths===0,JSON.stringify({seed,...attempt}));
  assert.ok(attempt.result.seconds>=130);
}
console.log('All 25 seeded village routes cleared without a death.');

for (let seed=0;seed<25;seed++) {
  const attempt=bot(seed,0.12,205,3);
  assert.ok(attempt.result?.win && attempt.result.deaths===0,JSON.stringify({seed,...attempt}));
  assert.ok(attempt.result.seconds>=130);
}
console.log('All 25 seeded Sinai routes cleared without a death.');

for (let seed=0;seed<25;seed++) {
  const attempt=bot(seed,0.18,205,5);
  assert.ok(attempt.result?.win && attempt.result.deaths===0,JSON.stringify({seed,...attempt}));
}
const manor=makeSimulation({...config(38,0.18),stretch:5},()=>{});
const lever=manor.level.levers[0];
const bay=manor.level.platforms.find(p=>!p.extra && lever.x>=p.x && lever.x<p.end);
Object.assign(manor.player,{x:lever.x,y:lever.y,floor:bay});
manor.step({...idle,down:true});
assert.equal(lever.on,true);
assert.equal(lever.bridge.enabled,true);
for(let i=0;i<20;i++)manor.step({...idle,down:true});
assert.equal(lever.on,true);
const lift=manor.level.lifts[0].platform;
Object.assign(manor.player,{x:(lift.x+lift.end)/2,y:lift.y,floor:lift,vy:0});
const oldY=lift.y;
for(let i=0;i<160;i++)manor.step(idle);
assert.ok(Math.abs(lift.y-oldY)>23);
assert.equal(manor.player.floor,lift);
assert.equal(manor.player.y,lift.y);
console.log('All 25 Interpreter routes cleared. Levers latch once and lifts carry the player.');

for (const stretch of [6,7,8,9,10]) {
  for (let seed=0;seed<25;seed++) {
    const attempt=bot(seed,.22,220,stretch);
    assert.ok(attempt.result?.win,JSON.stringify({stretch,seed,...attempt}));
    assert.ok(attempt.result.seconds>=(stretch>=8 ? 140 : 130),JSON.stringify({stretch,seed,...attempt}));
  }
  console.log('25 seeded main routes cleared for stretch',stretch);
}
const dusty=makeSimulation({...config(143,.2),stretch:6},()=>{});
const tap=dusty.level.levers[0];
const dustCloud=dusty.level.dust.find(d=>d.x>tap.x && d.x<tap.x+690);
const stone=dusty.level.platforms.find(p=>!p.extra && tap.x>=p.x && tap.x<p.end);
Object.assign(dusty.player,{x:tap.x,y:tap.y,floor:stone});
dusty.step({...idle,down:true});
assert.equal(dustCloud.washed,true);
const patience=makeSimulation({...config(143,.22),stretch:7},()=>{});
const tray=patience.level.trays[0];
patience.step(idle);
assert.equal(tray.platform.enabled,false);
for(let i=0;i<150;i++)patience.step(idle);
assert.equal(tray.platform.enabled,true);
const bath=makeSimulation({...config(143,.29),stretch:9},()=>{});
const raft=bath.level.sliders[0].platform;
Object.assign(bath.player,{x:(raft.x+raft.end)*.5,y:raft.y,floor:raft,vy:0});
const before=bath.player.x,origin=raft.x;
for(let i=0;i<105;i++)bath.step(idle);
assert.ok(Math.abs(raft.x-origin)>15);
assert.equal(bath.player.floor,raft);
assert.ok(Math.abs((bath.player.x-before)-(raft.x-origin))<.01);
console.log('Water settles dust. Trays cycle. Rafts carry the pilgrim.');

for(let seed=0;seed<25;seed++){
  const attempt=bot(seed,.35,205,12);
  assert.ok(attempt.result?.win && attempt.result.seconds>=130,JSON.stringify({seed,...attempt}));
}
const crossing=makeSimulation({...config(38067,.35),stretch:12},()=>{});
crossing.step(idle);
for(let i=0;i<70;i++)crossing.step({...idle,down:true});
assert.equal(crossing.view.charged,true);
crossing.step({...idle,jump:true,pressed:true});
assert.ok(crossing.player.vy < -1000);
assert.equal(crossing.view.charged,false);
assert.equal(crossing.view.bundle,true);
console.log('All 25 routes to the Cross cleared. Ground charge gives a single higher jump.');

for(const stretch of [13,14,15,16,18]){
  for(let seed=0;seed<25;seed++){
    const attempt=bot(seed,.43,239,stretch);
    assert.ok(attempt.result?.win,JSON.stringify({stretch,seed,...attempt}));
    assert.ok(attempt.result.seconds>=145);
  }
  console.log('25 seeded routes cleared for highland stretch',stretch);
}
const shelter=makeSimulation({...config(19,.43),stretch:15},()=>{});
const crumbling=shelter.level.crumble[0].platform;
Object.assign(shelter.player,{x:(crumbling.x+crumbling.end)/2,y:crumbling.y,vy:0,floor:crumbling});
for(let j=0;j<115;j++)shelter.step(idle);
assert.equal(crumbling.enabled,false);
assert.notEqual(shelter.player.floor,crumbling);
for(let j=0;j<180;j++)shelter.step(idle);
assert.equal(crumbling.enabled,true);
console.log('Shelter shelves release the player and recover after their warning interval.');

for(const stretch of [21,22,24,25,26]){
  for(let seed=0;seed<25;seed++){
    const attempt=bot(seed,.64,255,stretch);
    assert.ok(attempt.result?.win,JSON.stringify({stretch,seed,...attempt}));
    assert.ok(attempt.result.seconds>=150);
  }
  console.log('25 seeded routes cleared for stretch',stretch);
}

for(const stretch of [28,30,31,32,33]){
  for(let seed=0;seed<25;seed++){
    const attempt=bot(seed,.82,285,stretch);
    assert.ok(attempt.result?.win,JSON.stringify({stretch,seed,...attempt}));
    assert.ok(attempt.result.seconds>=165);
    if(stretch===30)assert.deepEqual(attempt.key,{x:65356,gate:0,taken:true});
  }
  console.log('25 seeded routes cleared for stretch',stretch);
}
const dueling = makeSimulation({...config(31,.8),stretch:30},()=>{});
const lock=dueling.level.promiseKey;
const base=dueling.level.platforms.at(-1).y;
const door=lock.gate;
Object.assign(dueling.player,{x:door,y:base,vx:50,vy:0});
dueling.step(idle);
assert.ok(dueling.player.x<door);
Object.assign(dueling.player,{x:lock.x,y:base,vx:0,vy:0});
dueling.step(idle);
assert.equal(lock.taken,true);
console.log('The castle lock blocks an unkeyed attempt, and every full castle run collects and uses the Promise key.');
