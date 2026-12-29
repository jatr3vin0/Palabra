// Use only the visible yellow ring, not game state, for aim. No skipped clocks.
const sharp=require('sharp'),fs=require('fs')
const {launch,visit,fixture,boot,save,sleep,state,shot,reload}=require('./core.cjs')
const {touch}=require('./observe.cjs')
const vectors=Array.from({length:72},(_,j)=>[Math.cos(j*Math.PI/36),Math.sin(j*Math.PI/36)])
async function locate(buf,game){
 const wide=process.env.WIDE;const pix=await sharp(buf).removeAlpha().raw().toBuffer()
 const drums=game==='simon',radius=drums?30:34
 function score(x,y){
 let count=0
 for(const [u,v] of vectors){
 for(let k=radius-(wide?5:3);k<=radius+(wide?5:3);k++){
 const ix=(Math.round(y+v*k)*360+Math.round(x+u*k))*3
 if(pix[ix]>=243&&pix[ix+1]>=(wide?156:172)&&pix[ix+1]<=239&&pix[ix+2]<134){count++;break}
 }
 }
 return count
 }
 let best=[0,0,0]
 for(let y=drums?310:360;y<=548;y+=3)for(let x=37;x<=324;x+=3){
 if(!drums&&Math.min(Math.abs(y-373),Math.abs(y-503))>13)continue
 const n=score(x,y)
 if(n>best[0])best=[n,x,y]
 }
 return best
}
async function equip(p,belt=8,sword=8,food=false){
 await p.evaluate(async([belt,sword,food])=>{
 Object.assign(__quest.save(),{stage:belt?2:0,gear:belt?{belt,sword}:{},bag:food?['miel']:[]});await __quest.copyNow()
 },[belt,sword,food]);await reload(p)
}
async function follow(p,game,l,seed,options={}){
 const r={game,l,seed}
 if(!options.active)await boot(p,game,l,seed);await sleep(p,1250)
 if(game==='simon'){await p.touchscreen.tap(180,418);await sleep(p,460)}
 const hint=p.locator('[aria-label=Pista]')
 const t=Date.now()
 const obs=()=>state(p)
 r.start=await obs();r.steps=[]
 let vacant=0,press=0
 for(let i=0;i<(options.max||110);i++){
 const screen=await p.locator('[aria-label=Pista]').isVisible()
 if(!screen)break
 if(await hint.isEnabled()&&(!options.cap||press<options.cap)){
 // Only when the help control is actually shown as enabled.
 await touch(p,'[aria-label=Pista]');press++
 }
 await sleep(p,game==='simon'?210:350)
 const buf=await p.screenshot()
 const [n,x,y]=await locate(buf,game)
 if(i===0&&options.images)await sharp(buf).webp().toFile('/tmp/p2-'+game+l+'-ring.webp')
 if(n<(options.threshold||52)){
 vacant++
 if(vacant>(game==='simon'?19:5)){
 await sharp(buf).webp().toFile('/tmp/p2-'+game+l+'-stop.webp')
 r.stopped='no reliable visible ring';break
 }
 continue
 }
 vacant=0
 if(options.images&&r.steps.length<3)await sharp(buf).webp().toFile('/tmp/p2-'+game+l+'-'+r.steps.length+'.webp')
 await p.touchscreen.tap(x,y);await sleep(p,game==='simon'?590:960)
 const s=await obs()
 r.steps.push([x,y,n,s.play?.[2],s.play?.[5],s.play?.[6],s.rights,s.learn])
 if(s.screen==='result'||s.play?.[9])break
 }
 await sleep(p,3800)
 r.end=await obs();r.elapsed=Date.now()-t;r.presses=press
 if(options.name)await shot(p,options.name)
 await reload(p);r.after=await obs()
 return r
}
module.exports={locate,equip,follow}
if(require.main===module)(async()=>{
 const optionsName=(game,l,seed)=>(process.env.OUTPUT||'light')+'-'+game+'-'+l+'-'+seed;const rows=[]
 const jobs=JSON.parse(process.env.JOBS||'[["simon",1,271],["bandejas",5,411],["simon",5,359],["bandejas",10,581],["simon",10,941]]')
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 for(const [game,l,seed,belt=8,sword=8,max] of jobs){
 await fixture(p,1,0);await equip(p,belt,sword)
 const r=await follow(p,game,l,seed,{images:true,max,threshold:Number(process.env.THRESHOLD),name:optionsName(game,l,seed)})
 rows.push({...r,belt,sword});save(process.env.OUTPUT||'light',rows)
 console.log(game,l,seed,r.steps.length,r.end.play,r.end.coins,r.end.stars,r.elapsed,r.stopped)
 }
 }finally{await c.close()}
})()
