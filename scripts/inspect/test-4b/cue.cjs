// Diagnostic entry. Every move after launch is based solely on the screenshot.
const {visit,launch,fixture,out}=require('./live.cjs')
const fs=require('node:fs'),sharp=require('sharp')
const spots=[[90,373],[270,373],[180,503]]
async function rings(buf){
 const data=await sharp(buf).removeAlpha().raw().toBuffer()
 return spots.map(([x,y])=>{
 let n=0
 for(let i=-41;i<=41;i++)for(let j=-41;j<=41;j++){
 if(Math.abs(Math.hypot(i,j)-34)>5)continue
 const k=((y+i)*360+x+j)*3
 if(data[k]>235&&data[k+1]>150&&data[k+2]<145)n++
 }
 return n
 })
}
const read=p=>p.evaluate(()=>{
 const s=__quest.session(),m=JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')
 return {progress:s?.progress,wrong:s?.wrong,hint:s?.hintOn,assisted:s?.assisted,rights:Object.values(m).reduce((n,c)=>n+c.right,0),earned:Object.keys(m).filter(k=>m[k].right>2)}
})
async function run(seed,hint,control){
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1)
 await p.evaluate(seed=>{
 let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 },seed)
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(1400)
 const before=await read(p),steps=[]
 if(hint)await p.locator('[aria-label=Pista]').tap()
 for(let i=0;i<3;i++){
 await p.waitForTimeout(650)
 const buf=await p.screenshot(),scores=await rings(buf)
 if(seed===411&&hint)await sharp(buf).webp({quality:87}).toFile(out+'hint'+i+'.webp')
 const j=hint?scores.indexOf(Math.max(...scores)):control[i]?.j
 if(j===undefined||hint&&scores[j]<115){console.log('no cue',scores);break}
 await p.touchscreen.tap(...spots[j])
 await p.waitForTimeout(1050)
 steps.push({scores,j,...await read(p)})
 }
 await p.reload();await p.waitForFunction(()=>window.__quest)
 return {seed,hint,before,steps,after:await read(p)}
 }finally{await c.close()}
}
module.exports={rings,spots,read}
if(require.main===module)(async()=>{
 const all=[]
 for(const seed of [411,581,612,733,817]){
 const a=await run(seed,true)
 console.log(seed,a.steps)
 all.push(a);fs.writeFileSync(out+'cue.json',JSON.stringify(all))
 if(seed===411){all.push(await run(seed,false,a.steps));fs.writeFileSync(out+'cue.json',JSON.stringify(all))}
 }
})()
