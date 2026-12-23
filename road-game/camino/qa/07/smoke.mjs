import {dustAct} from '../../dust-act.ts'
import assert from 'node:assert/strict'
for(const shield of [0,2]){
 const main={coins:0,shield,stats:{enemySlow:1}},events=[]
 const g=dustAct(main,(...e)=>events.push(e),()=>events.push(['win'])),s=g.s
 const wait=(n,h=false,d=0)=>{while(n--)g.step(1/120,d,h)}
 s.x=9;wait(2);assert.equal(s.room,0);assert.match(s.tip,/polvo/)
 s.x=2;wait(60,true);assert.equal(s.art,'jug');g.down();wait(1);assert(!s.art)
 s.room=1;s.x=1;g.down();wait(1,false,1);assert.equal(s.art,'candle');wait(2,false,1);assert(!s.art)
 s.x=9;wait(2);assert.equal(s.room,1);assert.match(s.tip,/fuego/)
 s.room=2;s.x=.5;wait(2);assert(!s.done)
 s.y=1;s.x=7;wait(1,true);assert.equal(g.measure(),1)
 wait(1800,true);assert.equal(g.measure(),0);assert(!s.done);assert.equal(s.coins,0)
 for(const x of [7,5,3]){s.x=x;s.y=1;wait(1,true)}
 s.x=.5;wait(3,true);assert(s.done);assert.equal(main.shield,shield+1);assert.equal(main.coins,3)
 assert.equal(events.filter(([e])=>e==='win').length,1)
}
