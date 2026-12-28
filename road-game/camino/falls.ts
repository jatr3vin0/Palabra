/**
 * FALLS: can he always get up again? On every side-view road the walker follows the lit buttons only (padCues), with a slow thumb.
 * At every step he is dropped to the lowest floor of the room, at every second metre in turn. In 60 seconds he must be back at the step
 * (by himself or carried by the dove). What never comes back is a trap. Pure logic, no pictures: all roads in a minute or two.
 *   bun road-game/camino/falls.ts [road 1..40 ...]
 */
import {entries} from './courses.ts'
import {fieldCourse} from './field.ts'
import {platform} from './side.ts'
const only=process.argv.slice(2).map(Number),GAP=+(process.env.GAP||2);let bad=0,drops=0,doves=0
for(const raw of entries as any[]){
 if('words' in raw||only.length&&!only.includes(raw.id+1))continue
 const course:any=fieldCourse(raw as any,()=>.3),seen:string[]=[]
 const g:any=platform(course,7,()=>{},{crossStoryComplete:true,help:{lives:7,shield:0,revive:0,hints:1,enemySlow:.8,coinBonus:1}} as any),s=g.s
 s.paired=s.engaged=true;s.hero={stage:0,gender:'boy'}
 let clock=0,down=false,keys:string[]=[],since=0
 /** one 120th of a second with the thumb of a person: the lit button is pressed about a sixth of a second later */
 const beat=()=>{
  s.lives=7;s.answerHearts=7;s.helped=true;clock++
  if(clock%20===0){const now:string[]=s.picking||s.delay?[]:s.sag?['up']:g.padCues(); // (in a hammock the page lights the arrow up: host.ts)
   if(now.includes('up')&&clock%40===0)g.padJump()
   if(now.includes('down')&&clock%40===0)g.padDown()
   if(s.cart&&clock%60===0||!now.length&&clock%360===0)g.jump() // the page lights the jumps of a ride itself (host.ts); and a child presses something when nothing is lit
   keys=now}
  if(s.picking&&clock%60===0){s.picking=false}
  down=keys.includes('down')
  g.step(1/120,g.padAxis(Number(keys.includes('right'))-Number(keys.includes('left'))),down)
 }
 const there=()=>{const [x,y]=g.goal()??[0,0],f=g.footing();return Math.abs(f.x-s.x)<1.3&&Math.abs(y-s.y)<1.1}
 const next=new Map<string,number>() // a fall can take a step back to its beginning: every spot is tried once only
 let step='',tries=0,stuck=0
 while(!s.done&&s.n<g.total){
  const key=s.n+'.'+s.phase
  if(key!==step){step=key;if(process.env.SAY)console.error('step',key,s.x.toFixed(1),s.y.toFixed(1),drops,Math.round(clock/120)+' s')}
  let x=next.get(key)??GAP/2
  if(++stuck>120*150){seen.push(`step ${key} ${g.goal()?.slice(0,4)}: never done (at ${s.x.toFixed(1)},${s.y.toFixed(1)})`);g.bypass();stuck=0;s.picking=false;if(++tries>12)break;continue}
  if(s.ground&&!s.delay&&!s.travel&&!s.ladder&&!s.cart&&!s.boat&&!s.loop&&!s.dove&&!s.picking&&!s.water&&x<g.zone().width-.6){
   const from=[s.x,s.y],f=g.floor(x,.05)
   if(f>=0){
    drops++;s.x=x;s.y=f;s.v=s.vx=0;s.ground=true;let t=0;const d0=s.doves;keys=[]
    for(;t<120*60&&s.n+'.'+s.phase===key&&!s.done;t++){beat();if(there()&&s.ground&&t>30)break}
    if(s.doves>d0)doves++
    if(t>=120*60&&process.env.SAY){const o=[];for(let i=0;i<120*12;i++){beat();if(i%24===0)o.push(`${s.x.toFixed(1)},${s.y.toFixed(2)} v${s.v.toFixed(0)} ${s.ground?'G':'-'} st${(+s.stun).toFixed(1)} wl${(+s.wall||0).toFixed(1)} ${keys.join('+')} n${JSON.stringify(g.footing()).slice(0,90)}`)}console.error('TRAP',key,x);console.error('  ',o[0],JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k,v])=>typeof v!=='object'&&v))))}
    if(t>=120*60){seen.push(`step ${key} ${g.goal()?.slice(0,4)}: dropped at x ${x} (floor ${f}) never comes back, is at ${s.x.toFixed(1)},${s.y.toFixed(1)}`);s.x=from[0];s.y=from[1];s.v=s.vx=0;s.ground=true}
   }
   next.set(key,x+GAP);stuck=0
  }
  beat()
 }
 bad+=seen.length;console.log('road',raw.id+1,raw.name??'',s.done||s.n>=g.total?'walked to the end':'not finished at '+s.n,seen.length?'FAULTS '+seen.length:'ok');for(const l of seen.slice(0,8))console.log('   ',l)
}
console.log(`${drops} falls, ${doves} times the dove came, ${bad} traps`);if(bad)process.exit(1)
