/**
 * MASH: a child who presses everything. On all 40 roads he follows the lights for a while and then hammers any button for a while, again and
 * again. Whatever he does, he must never freeze: standing still in the air or on the ground for 8 seconds while he keeps pressing is a fault,
 * and with the lights he must always come to the end. Pure logic.   bun road-game/camino/mash.ts [road 1..40 ...]   (SEEDS=3)
 * CAMP=1: he begins at the two campfires of the road in turn (host.ts goOn) instead of at the first step.
 */
import {entries} from './courses.ts'
import {fieldCourse} from './field.ts'
import {platform} from './side.ts'
import {run} from './route.ts'
const only=process.argv.slice(2).map(Number),SEEDS=+(process.env.SEEDS||3);let bad=0
for(const raw of entries as any[]){
 if(only.length&&!only.includes(raw.id+1))continue
 const side=!('words' in raw),seen=new Set<string>();let ends=0,time=0
 for(let seed=1;seed<=SEEDS;seed++){
  let r=seed*48271%2147483647;const rnd=()=>(r=r*48271%2147483647)/2147483647
  const course:any=fieldCourse(raw as any,rnd),kit={crossStoryComplete:true,help:{lives:7,shield:0,revive:0,hints:1,enemySlow:.8,coinBonus:1}} as any
  const g:any=side?platform(course,seed,()=>{},kit):run(course,seed,()=>{},kit),s=g.s,total=side?g.total:course.words.length
  s.paired=s.engaged=true;s.hero={stage:0,gender:'boy'}
  if(process.env.CAMP){
   const place=side?course.sections.map((_:any,i:number)=>course.sections.slice(0,i).reduce((k:number,z:any)=>k+z.words.length,0)).slice(1):Array.from({length:total},(_,i)=>i)
   const at=[.4,.7].map(q=>place.reduce((a:number,b:number)=>Math.abs(b-q*total)<Math.abs(a-q*total)?b:a))[seed%2]
   for(let i=0;i<at&&s.n<at;i++)g.bypass()
   if(s.n!==at)seen.add(`the fire at ${at} is not reached: ${s.n}`)
  }
  const hop=seed%2===0 // every second child also jumps all the time while he walks
  let axis=0,hold=false,wild=false,until=0,still=0,was='',n=-1,since=0
  for(let f=0;f<120*60*45&&!s.done;f++){
   s.lives=7;s.answerHearts=7
   if(s.n!==n){n=s.n;since=f}
   if(f-since>120*240){seen.add(`step ${s.n}.${s.phase} ${JSON.stringify(g.goal?.())?.slice(0,60)}: no way on in 4 minutes (at ${s.x.toFixed(1)},${(s.y??0).toFixed(1)})`);g.bypass();since=f;if(s.n===n)break}
   if(f>until){wild=!wild;until=f+120*(wild?2+rnd()*7:6+rnd()*14)}
   if(f%10===0){
    if(s.picking&&f%60===0)s.picking=false
    if(wild){
     if(rnd()<.12)axis=[-1,0,1][Math.floor(rnd()*3)]
     if(rnd()<.2){if(side&&rnd()<.5)g.padJump();else g.jump()}
     if(rnd()<.12){if(side&&rnd()<.5)g.padDown();else g.down()}
     if(rnd()<.08)hold=!hold
    }else if(side){
     const k:string[]=s.delay?[]:g.padCues();axis=Number(k.includes('right'))-Number(k.includes('left'));hold=k.includes('down')
     if(f%40===0){if(k.includes('up')||hop&&rnd()<.4)g.padJump();if(hold)g.padDown()}
    }else{hold=false;if(rnd()<.1)axis=[-1,0,1][Math.floor(rnd()*3)];if(rnd()<.1)g.jump();if(rnd()<.08)g.down();const b=g.goal();if(b&&rnd()<.8)axis=Math.abs(b.x-s.x)<.2?0:Math.sign(b.x-s.x)}
   }
   g.step(1/120,side?g.padAxis(axis):axis,hold)
   if(side){const now=[s.x.toFixed(3),s.y.toFixed(3)].join();still=now===was&&!s.picking&&!s.delay&&(wild||!s.ground)?still+1:0;was=now
    // on the ground a child may push against something; only a jump that does nothing for so long is a fault
    if(still>120*(s.ground?25:3)){seen.add(`step ${s.n}.${s.phase} ${JSON.stringify(g.goal()?.slice(0,4))}: frozen at ${was} ${s.ground?'on the ground':'IN THE AIR'}`);still=0;if(!s.ground){s.v=-1;s.y-=.2}}
   }
  }
  time=Math.max(time,s.clock??0);if(s.done||s.n>=total-1)ends++;else seen.add(`seed ${seed}: did not come to the end (step ${s.n} of ${total})`)
 }
 bad+=seen.size;console.log('road',raw.id+1,side?'side':'run',`${ends} of ${SEEDS} to the end`,seen.size?'FAULTS '+seen.size:'ok');for(const l of [...seen].slice(0,8))console.log('   ',l)
}
console.log(bad?bad+' faults':'nobody froze on any road');if(bad)process.exit(1)
