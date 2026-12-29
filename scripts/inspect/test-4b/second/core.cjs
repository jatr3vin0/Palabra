const live=require('../live.cjs'),fs=require('fs'),sharp=require('sharp')
const dir='docs/test-evidence-4b/second/'
function save(file,data){fs.writeFileSync(dir+file+'.json',JSON.stringify(data)+'\n')}
const sleep=(p,t)=>p.waitForTimeout(t)
async function state(p){
 return p.evaluate(()=>{
 const q=window.__quest,s=q?.save(),c=q?.session(),e=JSON.parse(localStorage['palabra.quest.engage.v1']||'{}'),m=Object.values(JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}'))
 return {screen:document.body.dataset.screen,phase:document.querySelector('[data-meet]')?.dataset.meet,
 play:c?[c.def.id,c.level,c.progress,c.goal,c.correct,c.wrong,c.hintsLeft,c.hintOn,c.assisted,c.over,c.scene.listening?.(),c.correcting]:null,
 coins:s?.coins,stars:s?.stars,stops:s?.stops,plays:s?.plays,gear:s?.gear,route:s?.route,
 rights:m.reduce((a,b)=>a+b.right,0),misses:m.reduce((a,b)=>a+b.wrong,0),learn:e.words?Object.values(e.words).reduce((a,b)=>a+b.c,0):0,
 points:Object.values(e.hist||{}).reduce((a,b)=>a+b,0),pending:e.pendingChests?.map(g=>g.kind),outcome:document.querySelector('[data-result]')?.getAttribute('data-result')}
 })
}
async function shot(p,file){await sharp(await p.screenshot()).webp({quality:85}).toFile(dir+file+'.webp')}
async function boot(p,game,l=1,seed=4129,how='play'){
 await p.evaluate(([g,l,seed,how])=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const q=__quest;q.closeAll()
 if(g==='aventura')q.pickLevel(0,l-1,undefined,how==='play')
 else q[how](g,undefined,undefined,l)
 },[game,l,seed,how])
 if(how==='play')await p.waitForFunction(g=>__quest.ready()&&__quest.session()?.def.id===g&&document.body.dataset.screen==='play',game,{timeout:12000})
}
async function reload(p){await p.reload();await p.waitForFunction(()=>window.__quest);await sleep(p,530)}
module.exports={...live,dir,save,sleep,state,shot,boot,reload}
