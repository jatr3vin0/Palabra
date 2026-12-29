// Diagnostic launch. A first-board scan, never a verdict about winning.
const {launch,visit,fixture,dir,shot,save,boot,state,sleep,reload}=require('./core.cjs')
const fs=require('fs'),sharp=require('sharp')
const roster=require('../../../../docs/test-evidence-4b/matrix.json').games
const reps=['bandejas','conecta','simon','aventura','carrera','laberinto','parejas','deletrea','frases','invasores','bloques','empuja','ladrillos','carriles']
;(async()=>{
 const rows=[]
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]);let images=[]
 const games=[...reps,...roster.map(x=>x[0]).filter(id=>!reps.includes(id))]
 for(const [i,id] of games.entries()){
 try{
 if(i)await reload(p)
 await fixture(p,1,0)
 await boot(p,id,1,4129);await sleep(p,1350)
 const a=await state(p)
 const b=await p.screenshot()
 const light=await sharp(b).greyscale().stats()
 if(reps.includes(id))await sharp(b).webp().toFile('/tmp/p2-'+id+'.webp')
 const hint=p.locator('[aria-label=Pista]')
 if(await hint.isVisible())await hint.tap()
 await sleep(p,680)
 const f=await state(p),h=await p.screenshot()
 if(reps.includes(id))await sharp(h).webp().toFile('/tmp/p2-h-'+id+'.webp')
 const j=images.length
 images.push({input:await sharp(h).resize(108,192).png().toBuffer(),left:j%8*108,top:Math.floor(j/8)*192})
 await p.touchscreen.tap(180,365)
 await sleep(p,650)
 const t=await state(p)
 rows.push({id,i:j,sd:Math.round(light.channels[0].stdev),before:a.play,hint:f.play,after:t.play,rights:t.rights-a.rights,misses:t.misses-a.misses})
 console.log(id,a.play?.[1],f.play?.[7],t.play?.[2])
 }catch(e){rows.push({id,error:e.message.slice(0,110)});console.log(id,e.message.slice(0,150))}
 save('paint',rows)
 }
 await sharp({create:{width:864,height:192*Math.ceil(images.length/8),channels:3,background:'#ffffff'}}).composite(images).webp().toFile(dir+'paint.webp')
 }finally{await c.close()}
})()
