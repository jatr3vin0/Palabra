import {cavernAct} from '../../cavern-act.ts'
import assert from 'node:assert/strict'
import {platform} from '../../side.ts'
import {cavern} from '../../paths/21.ts'
for(const hz of [30,60,120]){
 const main={stats:{enemySlow:1},coins:0},g=cavernAct(main,()=>{},()=>{}),s=g.s
 const wait=(n=1,h=false)=>{while(n--)g.step(1/hz,0,h)}
 const use=x=>{s.x=x;g.down();wait()}
 const launch=()=>{s.y=.62;s.v=0;use(4)}
 use(3);use(5);wait(hz);assert.equal(g.measure(),0)
 use(1);use(2);wait(hz);assert.equal(g.measure(),1)
 use(3);use(4);wait(hz);assert.equal(g.measure(),1)
 use(3);use(6);wait(hz);assert.equal(g.measure(),2)
 s.x=9;wait(Math.ceil(hz*.46));s.x=4;wait(Math.ceil(hz*.65));assert.equal(s.room,2)
 wait(hz*7+1);assert(s.msg.includes('aire'))
 use(2);assert(s.art);s.x=9;wait();assert.equal(s.room,3)
 s.x=9.5;wait();assert.equal(s.x,8.5);assert(!s.done)
 use(1);use(7);assert(s.art);launch();wait(3*hz);assert(!s.done)
 use(1);launch();wait(hz);s.x=9.1;wait();assert(s.done)
 const r=cavernAct(main,()=>{},()=>{});r.s.room=1;r.s.x=2
 for(let i=0;i<hz*.7;i++)r.step(1/hz,0,true)
 r.jump();while(r.s.x<3.2)r.step(1/hz,1,false)
 for(let i=0;i<hz&& !r.cavernState().ledge;i++)r.step(1/hz,0,false)
 assert(r.cavernState().ledge)
 r.s.x=r.cavernState().beetle;r.s.y=1.5;r.s.v=-1;r.step(1/hz,0,false)
 assert(r.cavernState().ride>0)
 r.jump();r.step(1/hz,0,false);r.s.x=8.4;r.step(1/hz,0,false);assert.equal(r.s.room,2)
}
for(const [room,index,n,x,y] of [[0,4,4,129,2],[4,0,20,13,0]]){
 const g=platform(cavern,1,()=>{}),s=g.s
 Object.assign(s,{room,index,n,x,y,phase:1,helmet:true,clock:4.17-.31-x+4.2*35})
 g.step(1/120,0);assert.equal(s.stun,0)
}
{
 const g=platform(cavern,1,()=>{}),s=g.s
 Object.assign(s,{x:9,y:3,ground:true})
 g.down();assert.equal(s.carry,'blueDye')
 s.x=19;g.down();assert(!s.projectile)
 s.x=25;g.down();assert.equal(s.projectile,'blueDye')
}
