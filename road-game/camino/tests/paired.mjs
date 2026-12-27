import assert from 'node:assert/strict'
import {entries} from '../courses.ts'
import {run,length} from '../route.ts'
import {platform} from '../side.ts'

// A held throw used to pin the parcel to the sender and restart its
// sound every physics tick. Keep the arc and allow a correction in flight.
for(const course of entries){
 if(!course.words)continue
 for(const [n,[,,,beats]] of course.words.entries()){
  const goals=beats.filter(b=>b.move!=='miss'),phase=goals.findIndex(b=>b.move==='toss')
  if(phase<0)continue
  const events=[],game=run(structuredClone(course),1,event=>events.push(event)),{s}=game
  const b=goals[phase]
  Object.assign(s,{engaged:true,paired:true,n,phase,z:n*length+b.z-3,carry:course.id===1?'bread':'mail',x:b.x+1.5})
  game.jump()
  assert(s.shot>0,course.name)
  s.shot=1.2
  s.x=b.x
  for(let tick=0;tick<35;tick++)game.down()
  assert.equal(s.aim,b.x,course.name)
  assert.equal(s.shot,1.2,course.name)
  assert(events.filter(e=>e==='pop').length<=1,course.name)
 }
}

let presses=0,boosts=0,sides=0
for(const source of entries){
 const course=structuredClone(source)
 if(!course.words){
  const room=course.sections[0]
  room.pits=[[8,12]]
  room.words[0][3]=[[2,0,"bread","take"],[18,0,"bread","serve"]]
 }
 const events=[]
 let game=(course.words?run:platform)(course,1,(...event)=>events.push(event))
 let {s}=game
 s.engaged=s.paired=true
 if(!course.words){
  // A lost footing must not erase earlier steps or charge for vocabulary.
  s.garden=false // dry pit fixture, including the normally flooded riverbed
  s.x=10;s.phase=1;s.carry='bread';s.ground=false;s.y=-3
  const hearts=s.lives
  game.step(1/120,0)
  assert.equal(s.phase,1,course.name)
  assert.equal(s.carry,'bread',course.name)
  assert.equal(s.lives,hearts-1,course.name)
  assert.equal(s.y,s.safe[1],course.name)
  sides++
 }else{
  for(const [n,[es,,,beats]] of course.words.entries()){
   const goals=beats.filter(p=>p.move!=='miss')
   const dash=goals.findIndex(p=>p.move==='dash')
   const press=goals.findIndex(b=>b.move==='press'&&beats.some(p=>p.move==='miss'&&p.z===b.z))
   if(press<0&&dash<1)continue
   const setup=(i)=>{
    game=run(course,1,(...event)=>events.push(event));s=game.s;s.paired=s.engaged=true;s.halo=1
    s.n=n;s.phase=i;s.x=goals[i].x;s.z=n*length+goals[i].z-.20
    s.vx=s.brake=s.sprint=s.y=s.v=s.hunt=s.delay=0;s.carry='';s.done=false
    events.length=0
    const target=goals[i].x
    for(let tick=0;tick<180&&s.phase===i;tick++)game.step(1/120,Math.max(-1,Math.min(1,(target-s.x)*2)),false)
   }
   if(press>=0){
    setup(press)
    assert.equal(events.filter(([kind])=>kind==='autoPress').length,1,es)
    assert.equal(s.phase,press+1,es)
    presses++
   }
   if(dash>0){
    setup(dash)
    assert.equal(s.phase,dash+1,es)
    boosts++
   }
   assert(!events.some(([kind,value])=>kind==='report'&&value[1]===false),es)
  }
 }
}
assert(presses===151&&boosts===7&&sides>20)
console.log('Paired choices:',presses,'hands-free actions,',boosts,'delayed boosts,',sides,'fall recoveries')

// A late course used to give away more hearts than it asked questions.
// Even a reward after EVERY miss cannot cancel a vocabulary loss. Falls
// can still be healed. Starting armor adds to this allowance as usual.
import {limitHearts,wrongAnswer,resolveHeartHit,refillByEar} from '../armor.ts'
for(const start of [3,7]){
 const wallet={lives:start,coins:0,shield:0,answerHearts:start+2}
 const emit=()=>{}
 limitHearts(wallet,emit)
 for(let i=0;i<start+1;i++){
  resolveHeartHit(wallet,emit)
  wallet.lives++
  assert.equal(wallet.lives,Math.min(start,start+2-i))
  assert.equal(wrongAnswer(wallet,emit,'vende'),false)
  wallet.lives++
 }
 assert.equal(wallet.lives,1)
 assert.equal(wrongAnswer(wallet,emit,'vende'),true)
}

// Sinai: the lamp earned on azul intercepts the rock. Armor slows
// the rock, never the pilgrim, and a block spends no shield charge.
{
 const sinai=entries.find(c=>c.id===3)
 const guard=[]
 const bare=platform(sinai,1,()=>{})
 const armored=platform(sinai,1,kind=>guard.push(kind),{crossStoryComplete:true,help:{shield:1,enemySlow:.7}})
 for(const {s} of [bare,armored]){
  s.paired=s.engaged=true
  s.room=1;s.n=5;s.x=19;s.y=0
 }
 const rock=bare.items[1].find(p=>p.art==='fall')
 for(let i=0;i<90;i++){bare.step(1/120,0);armored.step(1/120,0)}
 assert.equal(bare.s.clock,armored.s.clock)
 assert(armored.fallY(rock)>bare.fallY(rock))
 for(let i=0;i<240;i++)armored.step(1/120,0)
 assert.equal(armored.s.shield,1)
 assert.equal(armored.s.lives,3)
 assert.equal(guard.filter(k=>k==='guarded').length,1)
 assert(!guard.includes('heartHit'))
}

// Both garden drums must accept a jump with no action button.
{
 const course=entries.find(c=>c.id===4),marks=[]
 const g=run(course,1,(k,v)=>{if(k==='shatter')marks.push(v)})
 const {s}=g
 s.n=course.words.findIndex(w=>w[0]==='el tambor')
 assert(s.n>=0)
 s.engaged=s.paired=true
 const hearts=s.lives
 for(let i=0;i<2;i++){
  const b=g.goal()
  assert.equal(b.art,'drum')
  s.z=length*s.n+b.z-1.6
  s.x=b.x;s.y=s.v=s.vx=s.slamTime=s.jumps=0
  g.jump()
  for(let j=0;j<155&&s.phase===i;j++)g.step(1/120,0,false)
  assert.equal(s.phase,i+1)
  assert.equal(s.lives,hearts)
 }
 assert.equal(marks.length,2)
}

// The first sign steers the child to the bell, plane and arch.
// Holding the direction alone should fly the whole crossing.
{
 const events=[],g=platform(entries.find(c=>c.id===5),7,k=>events.push(k))
 const {s}=g
 s.paired=s.engaged=true
 const lives=s.lives
 let peak=0
 for(let i=0;i<1300&&!s.n;i++){
  g.step(1/120,1,false)
  peak=Math.max(peak,s.y)
 }
 assert.equal(s.n,1)
 assert.equal(s.lives,lives)
 assert.equal(events.filter(k=>k==='bell').length,1)
 assert(peak>2.9)
}

// A running jump carries the flame straight to the candle.
{
 for(const offset of [0,10,20]){
  const g=platform(entries.find(c=>c.id===6),7,()=>{}),s=g.s
  s.engaged=s.paired=true
  for(let i=0;i<820&&!s.n;i++){
   if(i===658+offset)g.jump()
   g.step(1/120,1,false)
  }
  assert.equal(s.n,1,'jump offset '+offset)
  assert(s.lit)
 }
}

// A short tap used to peak at 1.78 on a two-unit shelf.
for(const held of [1,4,8,16,30,60]){
 const g=platform(entries.find(c=>c.id===7),1,()=>{}),s=g.s
 s.paired=s.engaged=true
 for(let i=0;i<400&&s.x<17.65;i++)g.step(1/120,1,false)
 assert.equal(s.phase,2)
 g.jump()
 for(let i=0;i<130&&!s.n;i++){
  if(i===held)g.releaseJump()
  g.step(1/120,1,false)
 }
 assert.equal(s.n,1,'frame reached after holding for '+held+' ticks')
}

// Any tide, one short tap onto the lily, no Action presses.
for(const seed of [1,7,23])for(const held of [1,4,16,60]){
 const g=platform(entries.find(c=>c.id===9),seed,()=>{}),s=g.s
 s.paired=s.engaged=true
 for(let i=0;i<260&&s.x<9.3;i++)g.step(1/120,1,false)
 assert.equal(s.phase,1)
 g.jump()
 for(let i=0;i<1000&&!s.n;i++){
  if(i===held)g.releaseJump()
  g.step(1/120,1,false)
 }
 assert.equal(s.n,1,'lily '+seed+' / '+held)
}

// Miss both barriers on every rail run. The wagon must wait where
// the pole stands. One fresh tap clears it, with no second grade.
let trips=0
for(const c of entries)for(const [room,zone] of (c.words?[]:c.sections).entries()){
 for(const [index,task] of zone.words.entries()){
  const steps=task[3].filter(p=>!['wrong','falseBlock','other'].includes(p[3]))
  const phase=steps.findIndex(p=>p[3]==='railRun')
  if(phase<0)continue
  const grades=[],g=platform(c,1,(kind,p)=>{if(kind==='report')grades.push(p)}),s=g.s
  const [x,y]=steps[phase]
  Object.assign(s,{paired:true,engaged:true,room,index,phase,x,y,n:c.sections.slice(0,room).reduce((a,z)=>a+z.words.length,0)+index})
  g.down()
  const lives=s.lives
  assert(s.cart)
  for(const rail of s.rails){
   for(let i=0;i<510;i++)g.step(1/120,0)
   assert(Math.abs(s.x-rail)<.4,c.name+' pole '+rail+' x='+s.x)
   assert.equal(s.lives,lives)
   assert.equal(grades.length,0)
   g.jump()
  }
  for(let i=0;i<420&&s.cart;i++)g.step(1/120,0)
  assert(!s.cart,c.name)
  trips++
 }
}
assert.equal(trips,9)

// Receiving the light clears both ends of the same hedge. Walk
// straight through the far tuft, where the old shield ran out.
{
 const grades=[],g=platform(entries.find(c=>c.id===15),1,(k,p)=>{if(k==='report')grades.push(p)})
 const {s}=g
 Object.assign(s,{engaged:true,paired:true,room:3,n:15,index:0,x:9,y:4,ground:true})
 const hearts=s.lives
 g.down()
 assert(s.helmet)
 for(let i=0;i<500&&s.x<26;i++)g.step(1/120,1)
 assert(s.x>=26)
 assert(!s.helmet)
 assert(g.items[3].filter(p=>p.art==='thorn').every(p=>p.taken))
 assert.equal(s.lives,hearts)
 assert.equal(grades.length,0)
}

// Grim cannot throw a child back after a late jump or retreat.
for(const index of [0,1]){
 const g=platform(entries.find(c=>c.id===16),1,()=>{}),{s}=g
 const x=index?64:52
 Object.assign(s,{paired:true,engaged:true,room:3,n:15+index,index,phase:index?1:2,x,y:index?2:0,ground:true})
 const lives=s.lives
 for(let i=0;i<720;i++)g.step(1/120,0)
 assert.equal(s.x,x)
 assert.equal(s.lives,lives)
 assert.equal(s.n,15+index)
 if(!index)g.jump()
 for(let i=0;i<270&&s.n===15+index;i++)g.step(1/120,index?-1:0)
 assert.equal(s.n,16+index)
 assert.equal(s.deaths,0)
}

// Even at full reach, a tethered lion cannot touch the centre or
// interrupt a run to a first target. Check each side of every pass.
{
 const lions=entries.find(c=>c.id===17)
 let tries=0
 for(const p of run(lions,1,()=>{}).prides){
  for(const x of [0,p.side*.75,p.side*1.62]){
   const g=run(lions,1,()=>{}),{s}=g,n=Math.floor(p.z/length),phase=p.z%length===4?0:1
   Object.assign(s,{n,phase,paired:true,engaged:true,halo:0,quiet:0,x,z:p.z,mask:0})
   while(g.paw(p)<.98)s.enemyTime+=.02
   const lives=s.lives
   g.step(1/120,0)
   assert(s.z>=p.z,'knocked back '+n)
   assert.equal(s.lives,lives-Number(phase===1&&Math.abs(x)>1.22&&!['shield','smash'].includes(g.goal()?.move)),'lion at '+p.z+' x='+x)
   tries++
  }
 }
 assert.equal(tries,105)
}

// Ask for every required lift while it is upstairs, just once.
let calls=0
for(const c of entries)for(const [room,zone] of (c.words?[]:c.sections).entries()){
 for(const [index,task] of zone.words.entries()){
  const steps=task[3].filter(p=>!['wrong','falseBlock','other'].includes(p[3]))
  const phase=steps.findIndex(p=>p[3]==='cage')
  if(phase<0)continue
  const g=platform(c,1,()=>{}),s=g.s
  const [x,y,,,floor]=steps[phase]
  Object.assign(s,{paired:true,engaged:true,room,index,phase,x,y,n:c.sections.slice(0,room).reduce((a,z)=>a+z.words.length,0)+index})
  while(g.cage(x)<.95)s.clock+=.03
  const lives=s.lives
  g.down()
  for(let i=0;i<850&&s.y!==floor;i++)g.step(1/120,0)
  assert.equal(s.y,floor,c.name+' lift '+x)
  assert.equal(s.deaths,0)
  assert(s.lives>=lives)
  calls++
 }
}
assert.equal(calls,7)

// The valley used to hit on the run to the seller and again every
// few seconds at the seals. Wait a minute at each attack, then act.
{
 const c=entries.find(c=>c.id===19)
 const first=run(c,1,()=>{}),body=first.s
 Object.assign(body,{paired:true,engaged:true,z:3.4,halo:0})
 const hearts=body.lives
 first.step(1/120,0)
 assert(body.parryAt>=0)
 assert.equal(body.lives,hearts)
 for(const counters of [0,1,2]){
  const marks=[],g=run(c,1,k=>{if(k==='report')marks.push(k)}),s=g.s
  const n=15+counters*2
  Object.assign(s,{paired:true,engaged:true,n,counters,arena:.01,z:n*length+23,phase:c.words[n][3].filter(b=>b.move!=='miss').length,halo:0})
  for(let i=0;i<7200;i++)g.step(1/120,0)
  assert(s.arena>1.4&&s.arena<1.51)
  if(counters===1)g.jump()
  for(let i=0;i<260&&s.arena<2;i++)g.step(1/120,counters===0?-1:0,counters===2)
  for(let i=0;i<960;i++)g.step(1/120,Math.max(-1,Math.min(1,(g.seal()-s.x)*3-s.vx*.07)))
  assert(s.arena>6)
  g.jump()
  for(let i=0;i<160&&s.arena;i++)g.step(1/120,0)
  assert.equal(s.counters,counters+1)
  assert.equal(s.deaths,0)
  assert.equal(marks.length,0)
 }
}

// Steam opens around the lanterns. A jump earns the bonus once.
// Waiting to line up with the balloon can't drain the whole life bar.
{
 const course=entries.find(c=>c.id===20)
 for(const n of [11,15,16,17,18,19])for(const jump of [false,true]){
  const g=run(course,1,()=>{}),s=g.s
  Object.assign(s,{paired:true,engaged:true,n,clock:3,z:n*length+3.1,x:0,y:jump?.85:0,halo:0})
  const {lives,coins}=s
  for(let i=0;i<(n===11?7200:23);i++)g.step(1/120,0)
  assert.equal(s.lives,lives)
  assert.equal(s.hit,0)
  if(n===11)assert(s.wave<=s.z%length+2.01)
  else if(jump)assert(s.coins>=coins+3)
 }
}

{
 const g=run(entries.find(c=>c.id===29),1,()=>{}),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:11,z:11*length+3.1,halo:0})
 const hearts=s.lives
 for(let i=0;i<7200;i++)g.step(1/120,0,true)
 assert.equal(s.lives,hearts)
 assert(s.wave<=s.z%length+2.01)
}

// A blue crystal catches the next rock even without a helmet. The
// player may wait under it without losing the chain or a word.
{
 const marks=[],g=platform(entries.find(c=>c.id===21),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:1,x:38,y:0,halo:0})
 const hearts=s.lives
 for(let i=0;i<7200;i++)g.step(1/120,0)
 assert(marks.includes('guarded'))
 assert(!marks.includes('heartHit')&&!marks.includes('report'))
 assert.equal(s.lives,hearts)
}

// The bread delivery ends beside a moving dish. One catch, even when
// the child stops to listen under the tray for several passes.
{
 const marks=[],g=platform(entries.find(c=>c.id===22),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:0,phase:2,x:34,y:3,ground:true,halo:0,carry:'bread'})
 const hearts=s.lives
 const dish=g.items[0].find(p=>p.art==='platter'&&p.x===37)
 for(let i=0;i<600;i++)g.step(1/120,0)
 assert(dish.taken)
 const coins=s.coins
 for(let i=0;i<1200;i++)g.step(1/120,0)
 assert.equal(s.coins,coins)
 assert.equal(s.lives,hearts)
 assert(!marks.includes('heartHit')&&!marks.includes('report'))
}

// Sideways and upright random taps both stranded the runner at ayer.
// A single tap beside the pine should carry through to the sunset.
for(const side of [-1,0,1]){
 const marks=[],g=run(entries.find(c=>c.id===23),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:2,phase:1,z:2*length+(side?15.15:14.21),x:side*2.56,halo:0})
 const hearts=s.lives
 g.down()
 for(let i=0;i<165&&s.phase===1;i++)g.step(1/120,side)
 assert.equal(s.phase,2)
 assert.equal(s.lives,hearts)
 assert(!marks.includes('report'))
}

{
 const marks=[],g=platform(entries.find(c=>c.id===24),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:0,phase:1,x:17,y:9,ground:true,halo:0,carry:'medicine'})
 const hearts=s.lives
 for(let i=0;i<7200;i++)g.step(1/120,0)
 assert.equal(s.phase,1)
 g.jump()
 for(let i=0;i<100&&s.phase===1;i++)g.step(1/120,0)
 assert.equal(s.phase,2)
 assert.equal(s.lives,hearts)
 assert(!marks.includes('heartHit')&&!marks.includes('report'))
}

// A single tap must keep the dressing in place for each authored duration.
// Isolate the treatment on the same safe ground, away from other hazards.
let dressings=0
for(const c of entries)if(!c.words)for(const room of c.sections)for(const task of room.words){
 for(const [, ,art,op,seconds] of task[3]){
  if(op!=='pull')continue
  const duration=seconds??.38
  const course=structuredClone(entries.find(c=>c.id===25))
  course.sections[0].words[0][3]=[[9,0,art,op,seconds],[17,4,'bandage','take']]
  const marks=[],g=platform(course,1,k=>marks.push(k)),s=g.s
  Object.assign(s,{paired:true,engaged:true,x:9,y:0,ground:true,carry:'bandage'})
  g.down()
  for(let i=0;i<Math.floor(duration*120)-1;i++)g.step(1/120,0)
  assert.equal(s.phase,0)
  for(let i=0;i<4;i++)g.step(1/120,0)
  assert.equal(s.phase,1,task[0])
  assert.equal(s.carry,seconds?'':art)
  assert(!marks.includes('heartHit')&&!marks.includes('report'))
  dressings++
 }
}
assert(dressings>=27)

// Brake in place as freight passes. Jumping clears the same crossing.
for(const jump of [false,true]){
 const marks=[],g=run(entries.find(c=>c.id===26),1,k=>marks.push(k)),s=g.s
 const z=5*length+3.6
 Object.assign(s,{paired:true,engaged:true,n:5,z,x:0,enemyTime:0,halo:0})
 const hearts=s.lives
 g.step(1/120,0)
 assert.equal(s.z,z)
 if(jump)g.jump()
 for(let i=0;i<120;i++)g.step(1/120,0)
 assert(s.z>z+1)
 assert.equal(s.lives,hearts)
 assert(!marks.includes('heartHit')&&!marks.includes('report'))
}

// Catch the dock on approach or after a full minute drifting there.
for(const seconds of [4.32,60]){
 const marks=[],g=platform(entries.find(c=>c.id===28),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:0,phase:1,x:14,y:3,ground:true,halo:0,helmet:true})
 const hearts=s.lives
 g.down()
 for(let i=0;i<seconds*120;i++)g.step(1/120,0)
 assert(s.loop&&s.x>=22.7)
 g.jump()
 for(let i=0;i<153&&s.loop;i++)g.step(1/120,0)
 assert.equal(s.phase,2)
 assert.equal(s.x,24)
 Object.assign(s,{n:1,index:1,phase:0,x:36.55,y:4,v:0,ground:true,helmet:false})
 for(let i=0;i<100;i++)g.step(1/120,0)
 assert.equal(s.phase,1)
 assert.equal(s.lives,hearts)
 assert(!marks.includes('heartHit')&&!marks.includes('report'))
}

// A patrol cannot spend hearts under a word. Both castles let a late
// jump catch the current ripple, including the second of a pair.
{
 const events=[],g=platform(entries.find(c=>c.id===30),1,k=>events.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:2,index:2,phase:0,x:54,y:4,ground:true,locks:1})
 const hearts=s.lives
 for(let i=0;i<7200;i++)g.step(1/120,0)
 assert.equal(s.lives,hearts)
 assert.equal(s.x,54)
 assert(!events.includes('heartHit'))
}
for(const id of [30,39]){
 const events=[],src=entries.find(c=>c.id===id),g=platform(src,1,k=>events.push(k)),s=g.s
 const index=id===30?2:1,phase=id===30?2:1
 Object.assign(s,{paired:true,engaged:true,room:3,index,phase,n:src.sections.slice(0,3).reduce((t,r)=>t+r.words.length,0)+index})
 const [x,y,,op,hits]=g.goal(),hearts=s.lives
 assert.equal(op,'quake')
 Object.assign(s,{x,y,ground:true})
 for(let n=0;n<(hits||1);n++){
  for(let i=0;i<7200;i++)g.step(1/120,0)
  assert.equal(s.phase,phase)
  assert.equal(s.pulses,n)
  g.jump()
  for(let i=0;i<120;i++)g.step(1/120,0)
 }
 assert.equal(s.phase,phase+1)
 assert.equal(s.lives,hearts)
 assert(!events.includes('heartHit'))
}

// Wait in the track of the first rolling snowball. The lamb appears
// only once. No impact or extra answer while the child is listening.
{
 const marks=[],g=platform(entries.find(c=>c.id===31),1,k=>marks.push(k)),s=g.s
 Object.assign(s,{paired:true,engaged:true,n:10,index:0,room:2,x:21,y:3,ground:true})
 const hearts=s.lives
 for(let i=0;i<7200;i++)g.step(1/120,0)
 assert.equal(g.items[2].filter(p=>p.art==='lostLamb').length,1)
 assert.equal(s.lives,hearts)
 assert.equal(s.x,21)
 assert(!marks.some(k=>['heartHit','impact','report'].includes(k)))
}

// Carry the letter to the lip even if the direction stays held.
// One brief jump after a long pause still clears the crack.
{
 const g=platform(entries.find(c=>c.id===32),1,()=>{}),s=g.s,hearts=s.lives
 Object.assign(s,{paired:true,engaged:true,n:0,phase:2,x:16,y:4,ground:true,carry:'mail'})
 for(let i=0;i<7200;i++)g.step(1/120,1)
 assert(s.ground&&s.x>17&&s.x<18&&s.y===4&&s.phase===2)
 g.jump();g.step(1/120,1);g.releaseJump()
 for(let i=0;i<200&&s.phase===2;i++)g.step(1/120,Math.min(1,(21-s.x)*3))
 assert.equal(s.phase,3)
 assert.equal(s.lives,hearts)
}

// On every rescue, walking into a star waits for the action button.
// Tapping repeatedly must let the first star reach its balloon.
let rescues=0
for(const c of entries)if(!c.words){
 const g=platform(c,1,()=>{}),s=g.s
 const tasks=c.sections.flatMap((r,room)=>r.words.map((w,index)=>({w,room,index})))
 const n=tasks.findIndex(({w})=>w[3].some(p=>p[3]==='rescue'))
 if(n<0)continue
 const {w,room,index}=tasks[n],steps=w[3].filter(p=>!['wrong','falseBlock','other'].includes(p[3]))
 const phase=steps.findIndex(p=>p[3]==='rescue'),[x,y]=steps[phase]
 Object.assign(s,{paired:true,engaged:true,n,room,index,phase,x:x-1,y,ground:true})
 for(let i=0;i<120;i++)g.step(1/120,1)
 assert(s.x<x&&x-s.x<=.57&&s.phase===phase,c.name+' star passed')
 for(let i=0;i<60&&s.phase===phase;i++){g.down();g.step(1/120,0)}
 assert.equal(s.phase,phase+1,c.name+' star stalled')
 rescues++
}
assert(rescues>=14)

// The hammock can hold a child who needs time to find Jump.
{
 const g=platform(entries.find(c=>c.id===36),1,()=>{}),s=g.s
 s.paired=s.engaged=true
 g.reveal()
 for(let i=0;i<7200;i++)g.step(1/120,1)
 assert.ok(s.sag&&s.y===4&&s.phase===2,'waiting on the vine')
 g.jump()
 g.step(1/120,1)
 g.releaseJump()
 for(let i=0;i<420&&!s.n;i++)g.step(1/120,Math.sign(g.goal()[0]-s.x))
 assert.equal(s.n,1,'one tap to the bird')
}

// A first hand after the word pair is still a hand. A child holding
// the other direction can take the statue at "en vano" with one tap.
for(const held of [true,false])for(const dir of [-1,1]){
 const g=run(entries.find(c=>c.id===37),1,()=>{}),s=g.s
 s.paired=s.engaged=true
 s.n=4;s.phase=0;s.z=length*4+7.15;s.x=dir*2.56
 const lives=s.lives
 assert.equal(g.goal().art,'statue')
 if(!held)g.down()
 for(let i=0;i<240&&!s.phase;i++)g.step(1/120,dir,held)
 assert.ok(s.pushing,'reach statue from '+dir)
 assert.equal(s.lives,lives)
}

// Both presses must give a real jump. The second answer used to be
// accepted on the ground, skipping the second jump completely.
{
 const g=platform(entries.find(c=>c.id===39),1,()=>{}),s=g.s
 s.paired=s.engaged=true
 g.reveal()
 for(let i=0;i<750;i++)g.step(1/120,1)
 assert.equal(g.goal()[3],'echo')
 for(let j=1;j<=2;j++){
  g.jump()
  g.step(1/120,1)
  assert.ok(!s.ground&&s.v>0)
  assert.equal(s.echo,j)
  assert.equal(g.goal()[3],'echo')
  while(!s.ground&&s.clock<16)g.step(1/120,1)
  assert.ok(s.ground)
  g.step(1/120,1)
 }
 assert.equal(g.goal()[3],'bird')
}

// Keep walking straight from the sign. The fish belongs to the
// word the child already chose, even with no second steering input.
{
 const path=entries[0],g=run(path,1,()=>{}),s=g.s
 const n=path.words.findIndex(t=>t[0]==='pez')
 Object.assign(s,{engaged:true,paired:true,n,z:n*length+7,x:0})
 for(let i=0;i<360&&!s.phase;i++)g.step(1/120,Math.max(-1,Math.min(1,-s.x*5)),false)
 assert.equal(s.phase,1)
 assert.equal(s.lives,3)
}
for(const id of [0,2,4,20,39]){
 const w={lives:3,coins:0,shield:0},emit=()=>{}
 limitHearts(w,emit,2)
 const correct=refillByEar(w,id,true)
 for(let i=0;i<12;i++){
  assert.equal(wrongAnswer(w,emit,'pez'),false)
  for(let n=0;n<4;n++){correct();w.lives++}
 }
 assert(w.lives>0)
 for(let n=0;n<10&&!w.done;n++){wrongAnswer(w,emit,'pez');w.lives++}
 assert(w.done)
}

// Keep holding a requested direction during a jump or hand action. Pause
// before a jump or change of direction. No map or aim coordinates.
// Include the fountain, well, floating stones and the crate on the hill.
{
 const g=platform(entries[2],3,()=>{}),s=g.s
 s.engaged=s.paired=true
 const cues=new Set()
 let last='',at=0,direction=0
 for(let i=0;i<48000&&!s.done;i++){
  const keys=g.padCues(),key=keys.join(' ')
  if(last!==key){at=i;last=key}
  const active=i-at>=92
  if(active&&(i-at-92)%132===0){
   if(keys.includes('up')){g.padJump();cues.add('up')}
   if(keys.includes('down')){g.padDown();cues.add('down')}
  }
  const ask=Number(keys.includes('right'))-Number(keys.includes('left'))
  direction=active?ask:!keys.includes('up')&&direction===ask?direction:0
  g.step(1/120,g.padAxis(direction),active&&keys.includes('down'))
 }
 assert.equal(cues.size,2)
 assert(s.done&&s.lives>0,'Village could not be finished by following the pad at '+s.n+'/'+s.phase)
}

// The hand lights on approach. One tap fills the bucket on contact,
// never at a distance, and cannot also empty it at the well.
{
 const g=platform(entries[2],3,()=>{}),s=g.s
 const [x,y]=g.goal()
 Object.assign(s,{engaged:true,paired:true,ground:true,x:x-1.9,y,vx:5})
 assert(g.padCues().includes('down'))
 g.padDown()
 assert.equal(s.phase,0)
 for(let i=0;i<480;i++)g.step(1/120,g.padAxis(s.phase?0:1),false)
 assert.equal(s.phase,1)
 assert.equal(s.carry,'water')
}

// Rejoin a missed landing from below, without chasing an inaccessible
// action. Test the drawing coordinates and follow the same directions.
for(const [level,word,phase,x,y,carry] of [[3,'camino',3,28,0],[6,'hasta mañana',1,92,0],[30,'idioma',0,36,0],[32,'plata',2,55,20],[33,'la evidencia',1,71,3],
 [10,'enero',1,108,0],
 [12,'debajo',1,37,0,'grape'],
 [13,'bebo',2,124,0,'jug'],
 [16,'zapato',2,65,0],
 [16,'sano',1,56.86,0],
 [18,'pantalón',1,53,0,'pants'],
 [21,'entró',1,109,0],
 [22,'peleó',1,126,0,'shield'],
 [24,'la fiebre',1,99,0,'water'],
 [25,'el abrigo',1,93,0,'coat'],
 [28,'el salario',2,122,0,'magnet']]){
 const c=entries.find(e=>e.id===level),g=platform(c,1,()=>{}),s=g.s
 s.room=c.sections.findIndex(r=>r.words.some(t=>t[0]===word))
 s.index=g.zone().words.findIndex(t=>t[0]===word)
 s.n=c.sections.slice(0,s.room).reduce((a,r)=>a+r.words.length,0)+s.index
 Object.assign(s,{x,y,phase,carry:carry||'',helmet:['pants','shield','coat'].includes(carry),paired:true,engaged:true,ground:true,delay:0})
 const n=s.n
 assert(!g.padCues().includes('down'),word)
 const guide=g.jumpGuide()
 assert(guide&&guide.base===y&&guide.y>y&&guide.y-y<=(word==='enero'?4.6:4.45),word)
 if(word==='camino')assert(guide.y<8.4)
 let last='',since=0,dir=0
 for(let i=0;i<2400&&s.n===n&&s.phase===phase;i++){
  const keys=g.padCues(),key=keys.join()
  if(last!==key){since=i;last=key}
  if(i-since>=42&&(i-since-42)%96===0){
   if(keys.includes('up'))g.padJump()
   if(keys.includes('down'))g.padDown()
  }
  const ask=+keys.includes('right')- +keys.includes('left')
  dir=i-since>=42?ask:!keys.includes('up')&&dir===ask?dir:0
  g.step(1/120,g.padAxis(dir),keys.includes('down')&&i-since>=42)
 }
 assert(s.lives&& (s.n!==n||s.phase!==phase),word+' '+[s.x,s.y,s.phase,s.lives])
}

// B3: hold the original direction for several seconds through a splash.
// Keep the bucket, stop on dry ground, and allow a deliberate second leap.
{
 const g=platform(entries[2],7,()=>{}),s=g.s
 Object.assign(s,{paired:true,engaged:true,x:47.4,y:-2.1,safe:[45.58,0],ground:false,phase:1,carry:'bucket'})
 const before=s.lives
 g.step(1/120,1)
 assert.equal(s.lives,before-1)
 assert(s.x<=44.7,'Too close to the bank: '+s.x)
 for(let i=0;i<450;i++)g.step(1/120,1)
 assert.equal(s.lives,before-1)
 assert(s.ground&&s.x<46)
 assert.equal(s.carry,'bucket')
 assert.equal(s.phase,1)
 g.padJump()
 for(let i=0;i<22;i++)g.step(1/120,1)
 assert(s.x>44.7&&s.y>0)
}

// The obstacle on the way to the second plate needs warning before impact.
// The crate he is meant to push must not invite a strike.
{
 const c=entries.find(e=>e.id===15),g=platform(c,1,()=>{}),s=g.s
 s.room=c.sections.findIndex(r=>r.words.some(t=>t[0]==='adulto'))
 s.index=g.zone().words.findIndex(t=>t[0]==='adulto')
 Object.assign(s,{x:13,y:3,phase:1,paired:true,engaged:true,ground:true,delay:0})
 assert.equal(g.breakAhead()?.x,18)
 Object.assign(s,{x:27,phase:2})
 assert.equal(g.breakAhead(),undefined)
 assert(g.padCues().includes('right'))
}

// The visible pad is advice only, even on roads with a special opening.
for(const c of entries.filter(c=>!c.words)){
 const g=platform(c,7,()=>{}),s=g.s
 s.paired=s.engaged=true
 const start=s.x
 for(let i=0;i<720;i++){
  g.padCues()
  assert.equal(g.padAxis(0),0,c.name)
  g.step(1/120,0)
 }
 assert.equal(s.x,start,c.name)
 for(const d of [1,-1]){
  const before=s.x
  for(let i=0;i<24;i++)g.step(1/120,g.padAxis(d))
  assert((s.x-before)*d>0,c.name)
  const stop=s.x
  for(let i=0;i<120;i++)g.step(1/120,g.padAxis(0))
  assert.equal(s.x,stop,c.name)
 }
}
console.log('Manual walk, release and return on every side road')
