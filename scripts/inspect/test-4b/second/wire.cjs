// Find the two ends of a bright continuous wire on the rendered board.
// The speaker is on a pale tile, the destination picture on a dark square.
const sharp=require('sharp'),fs=require('fs')
const {launch,visit,fixture,boot,sleep,state,shot,reload,save}=require('./core.cjs')
const {finger}=require('./player.cjs')
const {equip}=require('./light.cjs')
const {touch}=require('./observe.cjs')
async function wires(buf,l){
 const pix=await sharp(buf).removeAlpha().raw().toBuffer()
 const rows=l===1?4:5+Math.floor((l-1)/3)
 const edge=374.4/rows
 const xy=j=>[40+70*(j%5),Math.round(209.6+(Math.floor(j/5)+.5)*edge)]
 const colors=[[41,227,196],[255,174,70],[135,188,255],[252,134,213]]
 const sides=colors.map(()=>new Map())
 for(let j=0;j<5*rows;j++)for(const d of [1,5]){
 if(j+d>=rows*5||(d===1&&j%5===4))continue
 const [x,y]=xy(j),[u,v]=xy(j+d),votes=[0,0,0,0]
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
 const k=((Math.round((y+v)/2)+a)*360+Math.round((x+u)/2)+b)*3
 colors.forEach(([r,g,h],i)=>{if(Math.abs(r-pix[k])+Math.abs(g-pix[k+1])+Math.abs(h-pix[k+2])<52)votes[i]++})
 }
 const n=Math.max(...votes),i=votes.indexOf(n)
 // A cyan focus border can touch the next cell. Require more than one
 // column of matching pixels and prefer a continuous multi-cell run.
 if(n>=(process.env.CONFIRM_WIRE?15:6))for(const node of [j,j+d])sides[i].set(node,1+(sides[i].get(node)||0))
 }
 return sides.flatMap((m,color)=>{
 const ends=[...m].filter(([k,v])=>v===1).map(([j])=>{
 const [x,y]=xy(j)
 let light=0
 for(let a=-17;a<=17;a++)for(let b=-18;b<=18;b++){
 const k=((y+a)*360+x+b)*3
 if(pix[k]>205&&pix[k+1]>171&&pix[k+2]>133)light++
 }
 return {j,x,y,light}
 }).sort((a,b)=>a.light-b.light)
 return ends.length===2?[{color,len:m.size,ends}]:[]
 })
}
async function one(p,s,l,seed){
 const r={l,seed,steps:[]}
 await fixture(p,1,0);await equip(p)
 await boot(p,'conecta',l,seed);await sleep(p,1050)
 r.start=await state(p)
 const used=new Set(),began=Date.now()
 let failures=0
 for(let i=0;i<30;i++){
 const hint=p.locator('[aria-label=Pista]')
 if(!await hint.isVisible())break
 if(await hint.isEnabled())await touch(p,'[aria-label=Pista]')
 await sleep(p,490)
 const buf=await p.screenshot(),found=await wires(buf,l)
 if(process.env.CONFIRM_WIRE)found.sort((a,b)=>b.len-a.len)
 const best=found.find(m=>!used.has(m.color)&&m.ends[1].light>460)
 if(i<4)await sharp(buf).webp().toFile('/tmp/p2-wire-'+l+'-'+i+'.webp')
 if(!best){
 if(++failures>=3){r.halt=found;break}
 await sleep(p,900);continue
 }
 const {x,y}=best.ends[0]
 await finger(s,p,x,y,Math.min(2600,780+best.len*120));await sleep(p,900)
 const a=await state(p)
 r.steps.push([best.color,x,y,best.len,a.play?.[2],a.play?.[5],a.play?.[6],a.rights,a.learn])
 if(a.play?.[9]||a.screen!=='play'||r.steps.length>=Number(process.env.MAX_WIRES))break
 used.add(best.color);failures=0
 if(used.size===(l===1?3:4)){used.clear();await sleep(p,2050)}
 }
 await sleep(p,3500);r.end=await state(p);r.ms=Date.now()-began
 if(l===1&&seed===4129)await shot(p,'wireEnd')
 await reload(p);r.reopen=await state(p)
 return r
}
module.exports={wires}
if(require.main===module)(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]),s=await c.newCDPSession(p)
 for(const [l,seed] of JSON.parse(process.env.WIRES||'[[1,4129],[5,4129],[10,4129],[1,801],[1,1409]]')){
 const r=await one(p,s,l,seed);rows.push(r)
 console.log(l,seed,r.steps.length,r.end.play?.slice(2,7),r.end.rights,r.end.coins,r.halt?.length)
 save(process.env.OUTPUT||'wire',rows)
 }
 }finally{await c.close()}
})()
