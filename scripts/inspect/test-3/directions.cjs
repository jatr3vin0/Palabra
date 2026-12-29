// Bun. Isolate the shared option ordering with a fixed eligible vocabulary.
globalThis.Image=class{}
require('../road-picture-store.cjs')()
const {linkPath}=require('../../../src/quest/paths/link'),{pathWords}=require('../../../src/quest/paths/road.gen.mjs')
const pool=['izquierda','derecha','salta','abre','gira','casa']
const data=Array.from({length:40},(_,k)=>{
 const {config}=linkPath(k,pool,()=>{},pathWords)
 const opposite=pool.slice(0,2).map((es,i)=>Array.from({length:24},()=>config.host.pair(es,'',pool)[1-i]?.right).filter(Boolean).length)
 return [k+1,...opposite]
})
console.log(JSON.stringify(data))
