// Decode the delivered audio, including review words from outside the 40 packs.
// Run from the app root with QUEST_URL pointing at the built site.
const {webkit}=require('playwright'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const [packs,bank]=JSON.parse(execFileSync('bun',['-e',`
 globalThis.Image=class{}
 const {pathWords}=require('./src/quest/paths/road.gen.mjs')
 const {ALL_WORDS}=require('./src/quest/words')
 console.log(JSON.stringify([Array.from({length:40},(_,k)=>pathWords(k)).flat(),ALL_WORDS.map(w=>w.es)]))
`]))
;(async()=>{
 const b=await webkit.launch()
 try{
  const p=await b.newPage()
  await p.goto(new URL('/favicon.png',process.env.QUEST_URL).href)
  const result=await p.evaluate(async words=>{
   const {clips:{narrator:m}}=await (await fetch('/voice-clips/manifest.json')).json()
   const ctx=new OfflineAudioContext(1,1,24000),bad=[],missing=[],levels={}
   async function worker(){
    while(words.length){
     const es=words.pop(),file=m[es]
     if(!file){missing.push(es);continue}
     try{
      const res=await fetch('/voice-clips/'+file)
      if(!res.ok)throw Error('HTTP '+res.status)
      const buf=await ctx.decodeAudioData(await res.arrayBuffer())
      let peak=0,energy=0,n=0
      for(const x of buf.getChannelData(0)){peak=Math.max(peak,Math.abs(x));energy+=x*x;if(Math.abs(x)>.01)n++}
      const db=Math.round(10*Math.log10(energy/buf.length))
      levels[es]=[Math.round(1000*buf.duration),db]
      if(peak<.05||db< -40||n<.025*buf.sampleRate)bad.push([es,peak,db,n])
     }catch(e){bad.push([es,String(e)])}
    }
   }
   await Promise.all(Array.from({length:4},worker))
   return {missing,bad,levels}
  },[...new Set([...packs,...bank,'derecha'])])
  const {levels,missing,bad}=result
  console.log({packs:packs.filter(w=>w in levels).length,bank:bank.filter(w=>w in levels).length,derechaMsDb:levels.derecha,missing,bad:bad.length})
  assert.equal(packs.length,976);assert(packs.every(w=>w in levels))
  assert.deepEqual(bad,[])
  assert(missing.every(es=>['hipopótamo','overol','géiser','hiedra','tlacuache','ciempiés'].includes(es)))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
