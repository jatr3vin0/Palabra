import {roadBonuses,settleCoins} from '../armor.mjs';
import {run} from '../route.ts';
import {platform} from '../side.ts';
import {gatehouse} from '../paths/04.ts';
import {market} from '../paths/02.ts';
import assert from 'node:assert/strict';
const pieces={swordTier:8,beltHints:5,helmetRescues:3,shieldSaves:5,breastplateHearts:4,swordCoinFactor:2,shoeSpeedFactor:.7};
const all={crossStoryComplete:true,pieces};
const max=roadBonuses(all);
assert.deepEqual(max,{lives:7,shield:5,revive:3,hints:8,enemySlow:.7,coinBonus:2});
assert.deepEqual(roadBonuses({pieces}),roadBonuses({}));
assert.deepEqual(roadBonuses({...all,exam:true}),{...roadBonuses({}),hints:0});
assert.deepEqual(roadBonuses({...all,help:{shield:0,hints:1,lives:3,coinBonus:1}}),{...max,shield:0,hints:1,lives:3,coinBonus:1});
for(const [swordTier,hints] of [[0,1],[3,1],[4,2],[6,2],[7,3],[8,3]]){
 assert.equal(roadBonuses({crossStoryComplete:true,pieces:{swordTier}}).hints,hints)
}
const log=[];
const g=platform(market,2,(k,d)=>{if(k==='report')log.push(d)},all),s=g.s;
g.reveal();assert(g.hint());assert(!g.hint());assert.equal(s.hints,7);assert.deepEqual(log,[[0,null]]);
s.x=14;s.y=1.7;g.down();assert.equal(s.shield,5);assert.equal(s.revive,3);assert.equal(s.lives,6);
s.room=3;s.index=4;
for(let n=0;n<6;n++){
 s.x=35;s.y=1.5;s.delay=0;g.down();assert.equal(s.shield,5);assert.equal(s.revive,3);assert.equal(s.lives,5-n);assert.equal(log.at(-1)[1],false)
}
const fall=platform(market,1,()=>{},all);
fall.s.x=44;fall.step(.01,0);
for(let i=1;i<=3;i++){
 Object.assign(fall.s,{x:54,y:-2.1,delay:0});
 fall.step(.01,0);
 assert.equal(fall.s.x,44);assert.equal(fall.s.lives,7);assert.equal(fall.s.shield,5);assert.equal(fall.s.revive,3-i);assert.equal(fall.s.reported.at(-1),false)
}
const base=platform(market,2,()=>{}),gear=platform(market,2,()=>{},all);
for(const p of [base,gear]){p.s.x=10;p.s.chaser=0;p.jump();for(let j=0;j<60;j++)p.step(1/120,1)}
assert.equal(base.s.x,gear.s.x);assert.equal(base.s.y,gear.s.y);assert(Math.abs(base.s.chaser*.7-gear.s.chaser)<1e-6);
s.coins=24;s.spent=3;s.pickedCoins=13;assert.equal(settleCoins(s),42);assert.equal(settleCoins(s),42);assert.equal(s.pickedCoins,13);
const gate=run(gatehouse,1,()=>{},all);
Object.assign(gate.s,{n:6,z:6*28+13,x:-1.9});
gate.step(.01,0);
assert.equal(gate.s.lives,6);assert.equal(gate.s.shield,5);assert.equal(gate.s.deaths,1);assert.equal(gate.s.reported.at(-1),false);
console.log('Armor totals, gates, exams, hints, charge isolation, saved footing, wrong answer penalties, enemy-only slowdown, settlement passed')
