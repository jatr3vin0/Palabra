// Exercise the actual level items, not a second collision implementation.
import assert from 'node:assert/strict'
import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import {run,length} from '../route.ts'
import {resolveHeartHit,wrongAnswer} from '../armor.ts'
import {encounters} from '../encounters.ts'

const dt=1/120
let checks=0
for(const c of entries){
 const rear=!!c.words
 function start(){
  const events=[]
  const g=(rear?run:platform)(c,7,(k)=>events.push(k))
  const {s}=g
  Object.assign(s,{paired:true,engaged:true,halo:0})
  g.step(dt,0)
  const all=rear?g.pickups:g.items.flat()
  const place=(p,dy,v)=>{
   if(rear){
    s.z=p.z;s.n=Math.floor(s.z/length)
   }else{
    s.room=g.items.findIndex(row=>row.includes(p))
    s.index=0;s.n=c.sections.slice(0,s.room).reduce((n,r)=>n+r.words.length,0)
   }
   Object.assign(s,{x:p.x,y:(rear?p.h:p.y)+dy,v,vx:0,ground:!dy,jumps:dy?1:0,delay:0,phase:0,clock:1})
   events.length=0
  }
  return {events,g,s,all,place}
 }
 for(const mode of ['stomp','high','hit','protected','shield','last','dodge','bump','break','collect']){
  const {g,s,all,events,place}=start()
  const why=c.name+' '+mode
  const p=all.find(p=>!p.taken&&(mode==='break'?p.art==='crate':mode==='bump'?p.art==='bonusBrick':mode==='collect'?p.art==='coin':p.art==='bug'||p.art==='sackMob'))
  assert(p,why)
  const bounce=['stomp','high'].includes(mode)
  const dy=mode==='bump'?-(rear?1.48:1.87):bounce?(rear?.76:.96):mode==='collect'?(rear?-.35:-.65):mode==='dodge'?2:0
  place(p,dy,bounce?-8:mode==='bump'?8:0)
  if(mode==='collect'&&!rear){s.y=g.floor(s.x,p.y);s.ground=true}
  if(mode==='high')s.jumpHeld=true
  if(mode==='shield')s.shield=1
  if(mode==='protected')s.halo=1
  if(mode==='last')s.lives=1
  const {lives,coins,clock}=s
  s.picking=true
  g.step(dt,1,true)
  assert.deepEqual([s.clock,s.lives,s.coins,p.taken],[clock,lives,coins,false],why+' during a word')
  s.picking=false
  g.step(dt,0,mode==='break')
  assert.equal(p.taken,mode!=='dodge',why)
  assert(!events.includes('report'),why+' lesson')
  if(bounce){
   assert.equal(s.v,mode==='high'?(rear?9.1:15):(rear?6.2:9),why)
   assert(events.includes('pop')&&s.coins>=coins+3,why)
  }else if(mode==='bump'||mode==='break')assert(events.includes('wood')&&s.coins>coins,why)
  else if(mode==='collect')assert(s.coins>coins,why)
  else if(mode==='last')assert(s.done&&s.lives===0&&events.includes('lose'),why)
  else if(mode==='protected')assert(p.taken&&events.includes('guarded')&&s.lives===lives,why)
  else if(mode==='shield')assert(s.shield===0&&events.includes('guarded'),why)
  else if(mode==='hit')assert.equal(s.lives,lives-1,why)
  if(!['hit','last'].includes(mode))assert(s.lives>=lives,why)
  checks++
 }
}
// Pickup and passage are one-time rewards, including on a return trip.
for(const c of entries.filter(c=>!c.words)){
 const g=platform(c,7,()=>{})
 const {s}=g
 s.paired=s.engaged=true
 g.step(dt,0)
 for(const [room,row] of g.items.entries())for(const p of row){
  if(!['moon','arch','lock'].includes(p.art))continue
  const zone=c.sections[room]
  const gate=zone.words.findIndex(w=>w[3].some(b=>b[3]==='keyGate'))
  Object.assign(s,{room,x:p.x,y:p.y,ground:true,v:0,vx:0,phase:0,index:Math.max(0,gate)})
  if(p.art==='lock'){
   s.phase=zone.words[gate][3].filter(b=>b[3]!=='wrong').findIndex(b=>b[3]==='keyGate')
   s.promise=true;g.down()
   assert(p.taken&&!s.promise,'open gate must lose its lock')
   continue
  }
  const {coins}=s
  g.step(dt,0)
  assert(s.coins>=coins+(p.art==='arch'?2:5),c.name+' '+p.art)
  const after=s.coins
  g.step(dt,0)
  assert.equal(s.coins,after)
  assert.equal(p.taken,p.art==='moon')
 }
}
// Two consecutive landings and a coin before touching down. A spent
// enemy cannot pay twice. A second attacker waits out the recovery.
for(const rear of [false,true]){
 const s={clock:1,lives:3,shield:0,paired:true,v:-8,y:.69,body:1,recoverUntil:0}
 let coins=0
 const tools=encounters(s,()=>{},n=>coins+=n,rear)
 const foe={taken:false}
 tools.enemy(foe,0,1,true)
 tools.enemy(foe,0,1,true)
 assert.equal(coins,3)
 s.v=-8;tools.enemy({taken:false},0,1,true)
 assert.equal(coins,7)
 s.clock+=.3;tools.prize(1)
 assert.equal(coins,10)
 tools.floor();tools.prize(1)
 assert.equal(coins,11)
 s.y=s.v=0
 const other={taken:false}
 tools.enemy({taken:false},0,0,true);tools.enemy(other,0,0,true)
 assert.equal(s.lives,2)
 resolveHeartHit(s,()=>{})
 assert.equal(s.lives,2,'different hazard during recovery')
 s.clock+=1.5;tools.enemy(other,0,0,true)
 assert.equal(s.lives,1)
 wrongAnswer(s,()=>{},'agua')
 assert.equal(s.lives,0,'protection must not allow guessing')
}
console.log(checks,'contact checks on',entries.length,'roads, plus both combo and recovery sequences')
