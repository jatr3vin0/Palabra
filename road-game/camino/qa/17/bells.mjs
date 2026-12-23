import {maulAct} from '../../maul-act.ts'
import {platform} from '../../side.ts'
import {maul} from '../../paths/16.ts'
import assert from 'node:assert/strict'
for(const hz of [30,60,120]){
 const main={stats:{enemySlow:1},coins:0,shield:0},g=maulAct(main,()=>{},()=>{}),s=g.s
 const use=x=>{s.x=x;g.down();g.step(1/hz,0,false)}
 use(5);use(9);use(5);use(1);use(5);assert.equal(g.measure(),0)
 use(9);assert.equal(s.coins,2);use(1);use(9)
 for(let i=0;i<hz*4+1;i++)g.step(1/hz,0,false)
 use(5);assert.equal(g.measure(),0)
 for(let i=1;i<=3;i++){use(1);use(9);use(5);assert.equal(g.measure(),i);assert.equal(s.coins,4*i)}
 assert.equal(s.room,1)
 use(9.3);assert(!s.done)
 use(1);assert.equal(s.art,'key');use(4);assert(!s.art);use(1);assert(!s.art);use(4);assert(s.art)
 g.jump();g.step(1/hz,0,false)
 for(let i=0;i<hz;i++){g.jump();g.step(1/hz,0,false);assert(s.y<1.25)}
 s.x=9.3;g.step(1/hz,0,false);assert(s.done);assert.equal(main.shield,1);assert.equal(main.hints,1)
}
for(const order of [[72,92],[92,72]]){
 const p=platform(maul,1,()=>{}),s=p.s
 Object.assign(s,{engaged:true,room:2,index:2,n:12,phase:1})
 for(const x of [order[0],...order]){s.x=x;s.y=x===72?2:4;p.down()}
 assert.equal(s.n,13)
}
for(const [room,index,n,phase] of [[0,2,2,1],[3,0,15,1]]){
 const e=[],p=platform(maul,1,k=>e.push(k)),s=p.s
 Object.assign(s,{room,index,n,phase,engaged:true})
 const [x,y]=p.goal();Object.assign(s,{x,y,ground:true});p.down()
 for(const rail of s.rails){s.x=rail;s.y=y;p.step(1/120,0);assert.equal(s.x,x)}
 assert.equal(e.filter(k=>k==='impact').length,2)
}
