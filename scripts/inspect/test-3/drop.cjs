// Bun. Checkpoint penalties with real path scheduler and intentionally wrong lane presses.
// Reuse just the physics adapter. Empty rendering, no live sound or browser.
globalThis.Image=class{}
require('../road-picture-store.cjs')()
const fs=require('fs'),{linkPath}=require('../../../src/quest/paths/link')
const {pathWords}=require('../../../src/quest/paths/road.gen.mjs')
const {S}=require('../../../src/quest/store')
const cases=[]
let seed=32
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const r of require('./.work/stress.json').filter(r=>r.from)){
 const k=r.path-1
 S().camp={k,n:r.from,left:2,t:120}
 const {config}=linkPath(k,['izquierda','derecha','salta','abre','gira','casa'],()=>{},pathWords)
 cases.push([r.path,r.from,config.host])
}
const base=fs.readFileSync(__dirname+'/stress.cjs','utf8')
const adapter=base.slice(base.indexOf('let t='),base.indexOf('function probe'))
function test(cases){
 const out=[]
 for(const [path,from,h] of cases){
  const attempts=[],injury=[]
  const host={...h,camp:()=>false,speak:(s,k,fn)=>fn?.(),sfx(){},heard(){},voiced:()=>false,knows:()=>true,report:(id,ok)=>attempts.push([s.n,ok]),practice:(id,ok)=>attempts.push([s.n,ok]),
    pair:(...args)=>h.pair(...args).sort((a,b)=>Number(a.right)-Number(b.right))}
  const run=createRoadGame(element(),{host,view:{w:393,h:750},stretch:path-1,seed:5,difficulty:1,hero:{stage:0,gender:'girl'},help:{lives:3,shield:0,revive:0,hints:1,enemySlow:1,coinBonus:1},from:{n:from,t:120}},()=>{})
  const d=run.debug(),s=d.s,I=run.input
  d.blind(true);run.start()
  const start=s.n
  let life=s.lives,f=0
  for(;f<8000&&!s.done&&s.lives;f++){
   const a=run.state()
   if(a.picking||a.portal){
    I.setJump(false);I.setDown(false);I.setLeft(false);I.setRight(false)
    run.steer(a.picking?-1:run.solvePortal()===-1?1:-1)
   }else{
    const x=a.waiting?1:a.press.includes('left')?-1:a.press.includes('right')?1:a.steer?0:null
    if(a.steer)run.steer(x)
    I.setLeft(x===-1&&!a.steer);I.setRight(x===1&&!a.steer)
    I.setJump(a.press.includes('up')&&f%16<11);I.setDown(a.press.includes('hold')||a.press.includes('down')&&f%14<9)
   }
   t+=50;const q=raf;raf=new Map();for(const fn of q.values())fn(t)
   if(s.lives!==life)injury.push([f,s.n,life,s.lives])
   life=s.lives
  }
  out.push({path,from,start,attempts,injury,frames:f,lives:life,at:s.n,done:s.done})
  run.destroy();raf.clear()
 }
 return out
}
const out=Function('require','cases',adapter+'return ('+test.toString()+')(cases)')(require,cases)
console.log(out.filter(v=>!v.done||v.lives).map(v=>[v.path,v.from,v.at,v.attempts.length]).slice(0,4),out[0],out.length,out.filter(v=>v.done&&!v.lives).length)
fs.writeFileSync(__dirname+'/.work/drop.json',JSON.stringify(out))
