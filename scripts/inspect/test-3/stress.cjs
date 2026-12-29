// Physics-only adversarial probes. No canvas rendering, app save writes, recorded controls or language grading.
// Starts each checkpoint through the public from option. Inspect the path HUD's press hints.
const target=!!process.env.TARGET
const fs=require('fs')
let t=1000, raf=new Map(), next=0
const ctx=new Proxy({measureText:()=>({width:20}),getImageData:()=>({data:[]})},{get:(a,k)=>a[k]??(()=>ctx)})
function element(){return {width:393,height:750,style:{},getContext:()=>ctx,addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({x:0,y:0,width:393,height:750})}}
Object.assign(globalThis,{Image:class{},window:globalThis,document:{createElement:element,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){},requestAnimationFrame:f=>{raf.set(++next,f);return next},cancelAnimationFrame:n=>raf.delete(n)})
Object.defineProperty(globalThis,'performance',{value:{now:()=>t}})
const {createRoadGame}=require('../../../src/quest/paths/road.gen.mjs')
function probe(k,from,variant){
 raf.clear()
 const host={runs:[],camp:()=>false,pair:()=>[],recall:()=>[],speak:(l,h,done)=>done?.(),report(){},sfx(){},nextWords:()=>[],voiced:()=>false}
 const run=createRoadGame(element(),{host,view:{w:393,h:750},stretch:k,seed:5,difficulty:1,hero:{stage:0,gender:'girl'},help:{lives:3,shield:0,revive:0,hints:1,enemySlow:1,coinBonus:1},from:from?{n:from,t:120}:undefined},()=>{})
 const d=run.debug(),s=d.s,I=run.input
 d.blind(true);run.start()
 const start=run.state(), trace=[], modes={}, moves={}, rooms=new Set()
 const challenged={},evidence=[],before=new Set()
 let active='',count=0,lastCarry,delay=0,prevY=0,descent=0
 let same=0,last=-1,age=0,miss=false,slips=0,held=0,got=0,lastLife=3,falls=0,drop=0,interrupted=0
 for(let f=0;f<15500&&s.lives>0&&!s.done;f++){
  const a=run.state(),goal=d.game.goal?.(),move=goal?.move||goal?.[3]||'-'
  const room=d.game.footing?s.room:Math.floor(s.n/5)
  rooms.add(room)
  if(s.n!==last){interrupted=0;trace.push([f,s.n,room,s.lives]);last=s.n;same=age=0;miss=false}
  if(s.lives<lastLife)falls++
  lastLife=s.lives
  if(++same>1900)break
  let x=a.press.includes('left')?-1:a.press.includes('right')?1:a.steer?0:null
  let j=a.press.includes('up')&&f%16<11,h=a.press.includes('hold')||a.press.includes('down')&&f%14<9
  const edit=mode=>{modes[mode]=(modes[mode]||0)+1;const set=moves[move]??=[];if(!set.includes(mode))set.push(mode)}
  if(target){
   if(lastCarry&&!s.carry)evidence.push([f,s.n,'carry ends',lastCarry])
   if(s.y<prevY-0.08)descent++
   prevY=s.y;lastCarry=s.carry
   const id=[s.n,s.phase,move].join('-')
   const near=Array.isArray(goal)&&Math.abs(goal[0]-s.x)<1.25
   const kind=move==='push'&&near?'wrong-push':
    near&&goal[1]>s.y+.65?'under':
    move==='wait'?'hop-wait':
    s.carry?'reverse-carry':
    a.press.includes('up')?'walk-off':
    (move==='serve'||move==='press'||move==='take')?'abandon':''
   if(!count&&kind&&!before.has(id+kind)){
    active=kind;count=kind==='under'?42:kind==='hop-wait'?78:24
    before.add(id+kind);evidence.push([f,s.n,kind,move,s.carry||'',s.phase])
    challenged[kind]=(challenged[kind]||0)+1
   }
   if(count){
    count--
    j=false;h=false
    if(active==='under')x=null
    if(active==='hop-wait')j=f%7<3
    if(active==='wrong-push'){x=-Math.sign(goal[4]-goal[0])||-1;h=true}
    if(active==='reverse-carry'||active==='abandon'){x=-1;h=f%8<4}
    edit(active)
   }
   if(same>230&&same<300){j=false;h=false;x=null;edit('wait-rescue')}
  }
  else if(variant&&a.busy){x=-1;edit('turn')}
  else if(variant){
   age++
   if(age<=20){x=null;j=h=false;edit('idle')}
   else if(age<=36){x=-1;j=h=false;edit('back')}
   else if(age<=46){x=a.press.includes('left')?1:-1;h=true;j=false;edit('early-action')}
   else if(age<=78){j=true;edit('hold-jump')}
   else if(age<=112){j=f%6<3;edit('hop')}
   else if(s.carry&&!interrupted){h=true;x=-1;interrupted=16;drop++;edit('drop-attempt')}
   else if(interrupted>1){x=-1;h=true;interrupted--;edit('carry-back')}
   else if(!miss&&j){miss=true;slips++;held=10}
   if(held){j=false;held--;edit('skip-jump')}
   if(age===135){run.pause();run.resume();edit('pause')}
  }
  if(a.waiting)x=1
  if(same>600&&same<=650){x=1;j=true;h=false;edit('right-jump')}
  if(same>1200&&same<=1260){x=-1;j=f%10<4;h=true;edit('left-action')}
  if(same>1260&&same<=1290){x=1;j=false;h=false;edit('reverse')}
  if(a.steer)run.steer(x)
  I.setLeft(x===-1&&!a.steer);I.setRight(x===1&&!a.steer);I.setJump(j);I.setDown(h)
  t+=50;const q=raf;raf=new Map();for(const fn of q.values())fn(t)
 }
 const result={challenged,evidence,descent,timeout:same>1900,at:run.state().press,taskCount:start.tasks,path:k+1,from,start:start.task,fires:start.fires,variant,stop:s.n,rooms:[...rooms],lives:s.lives,falls,doves:s.doves,slips,drop,trace,modes,moves}
 run.destroy();return result
}
const out=[]
for(let k=+(process.argv[2]||1)-1;k<+(process.argv[3]||40);k++){
 const first=probe(k,0,true),fires=first.fires.split(' ').map(v=>parseInt(v)).filter(Boolean)
 const rows=[first,...(target?[]:fires.map(n=>probe(k,n,true)))]
 out.push(...rows)
 console.log(k+1,rows.map(r=>[r.from,r.start,r.stop,r.lives,r.doves].join('/')).join(' '))
}
fs.writeFileSync(__dirname+(target?'/.work/target.json':'/.work/stress.json'),JSON.stringify(out))
if(!target){const want=require('./fires.json');for(const k in want){const got=[...new Set(out.filter(r=>r.path===+k&&r.from).map(r=>r.from))].sort((a,b)=>a-b);if(JSON.stringify(got)!==JSON.stringify(want[k])){console.log('FAULT road',k,'campfires',got,'expected',want[k]);process.exitCode=1}}}
