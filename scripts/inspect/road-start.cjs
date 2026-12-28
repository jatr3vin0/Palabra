// Save at the lesson/road boundary. The learner still has to read each
// picture off the live bar. No answers or game-world positions are seeded.
const {execFileSync}=require('node:child_process')
const plans=JSON.parse(execFileSync('bun',['-e',`
 globalThis.Image=class{}
 const {BY_ES}=require('./src/quest/paths/link')
 const {pathWords}=require('./src/quest/paths/road.gen.mjs')
 console.log(JSON.stringify(Array.from({length:40},(_,k)=>pathWords(k).map(es=>BY_ES.get(es)?.id))))
`],{cwd:require('node:path').resolve(__dirname,'../..')}))
module.exports=async(p,k)=>{
 await require('./road-match.cjs')(p)
 const ids=plans[k]
 await p.addInitScript(({ids,k})=>{
  if(location.protocol==='about:'||sessionStorage.getItem('lesson-'+k))return
  sessionStorage.setItem('lesson-'+k,'1')
  const key='palabra.quest.mastery.v1'
  const data=JSON.parse(localStorage.getItem(key)||'{}')
  const lesson=ids.filter(id=>!data[id]).slice(0,6)
  for(const id of lesson)data[id]={s:1,box:0,right:0,wrong:0,last:Date.now()}
  localStorage.setItem(key,JSON.stringify(data))
  window.beforePath=Object.keys(data);window.introduced=lesson
 },{ids,k})
}
