import {pilgrimage} from '../pilgrimage.ts'
import assert from 'node:assert/strict'
for(const rate of [30,60,120]){
 const dt=1/rate
 function start(z,initial={}){
  let g=pilgrimage({level:0,shield:0,coins:0,shards:0},()=>{},()=>{})
  Object.assign(g.s,{z},initial)
  return g
 }
 function tick(g,n=1,held=false){for(let i=0;i<n;i++)g.step(dt,0,held)}
 const spin=start(8.9);spin.down();tick(spin);assert(spin.s.double);const c=spin.s.cool;spin.down();assert.equal(spin.s.cool,c)
 spin.s.z=14;tick(spin);assert.equal(spin.s.gold,3)
 const stone=start(21);stone.down();tick(stone);assert(stone.s.deflect>0)
 const arc=x=>{const g=start(28.9,{x,y:.58,v:-1});tick(g);assert(g.s.flipped>0);let top=0;for(let i=0;g.s.v>0&&i<rate;i++){g.s.waitFuse=true;tick(g);top=Math.max(top,g.s.y)}return top-.55}
 assert(Math.abs(arc(0)/arc(-1.9)-2)<.08)
 const fuse=start(48);tick(fuse);assert(Math.abs(fuse.s.fuse-3)<.001);tick(fuse,rate*3+2);assert.equal(fuse.s.deaths,1)
 const iron=start(57.7);iron.down();tick(iron);assert(!iron.objects.find(o=>o.k==='iron').used)
 iron.s.y=.35;iron.down();tick(iron,2);assert(iron.objects.filter(o=>o.z===58).every(o=>o.used))
 for(const decoy of [true,false]){
  const well=start(75.8,decoy?{x:-1.86}:{y:.2});if(!decoy)well.down();tick(well)
  if(!decoy){
   assert(well.s.wellOpening>0&&!well.s.tunnel)
   tick(well,Math.ceil(.38*rate))
  }
  assert(well.s.tunnel)
  well.s.tx=decoy?.1:11.9;tick(well);assert.equal(well.s.z,decoy?68:84)
 }
 const dye=start(93.9);tick(dye);assert.equal(dye.s.dyed,20);dye.s.z=101;tick(dye,19*rate);assert(dye.s.dyed>0);tick(dye,rate+2);assert(!dye.s.dye&&dye.s.z<94)
 const wash=start(103,{x:1.5,dye:1,dyed:2});wash.objects.find(o=>o.k==='dye').used=true;for(const held of [false,true]){tick(wash,1,held);assert.equal(wash.s.check,held?104:0)}assert.equal(wash.s.dyed,20)
 const bank=start(65.9,{gold:6});bank.down();tick(bank);bank.s.gold=13;bank.s.z=139;tick(bank);assert.deepEqual([bank.s.z,bank.s.gold],[67,7])
 for(const deaths of [0,1])for(const missed of [true,false]){
  const g=start(187.99,{deaths});for(const o of g.objects)o.used=!(missed&&o.z===180)
  tick(g);assert.equal(g.s.gem,!deaths&&!missed)
 }
 const cart=start(142,{cart:142});tick(cart);assert(cart.s.deaths)
 const slide=start(126);tick(slide,rate/2,true);assert(slide.s.momentum>.8);slide.jump();assert.equal(slide.s.v,10)
 const mud=start(130.9,{x:-2,momentum:1,boost:.8});tick(mud);assert.equal(mud.s.momentum+mud.s.boost,0)
 console.log('01',rate,'passed')
}
