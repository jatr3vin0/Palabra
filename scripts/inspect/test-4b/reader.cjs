// Human in the loop. Use only the written prompt and tray pictures in /tmp/trays.png.
// Run on a TTY. Type 0 for upper left, 1 for upper right or 2 for lower center.
const {visit,launch,fixture,out}=require('./live.cjs')
const {spots,read}=require('./cue.cjs')
const fs=require('node:fs'),readline=require('node:readline/promises')
;(async()=>{
 const c=await launch(0,0,''),io=readline.createInterface({input:process.stdin,output:process.stdout})
 try{
 const p=await visit(c.pages()[0])
 await fixture(p,1,0)
 await p.evaluate(()=>{Object.assign(__quest.save(),{stage:2,gear:{belt:5}});__quest.copyNow()})
 await p.reload();await p.waitForFunction(()=>window.__quest)
 await p.evaluate(()=>{
 let n=411;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 __quest.closeAll();__quest.play('bandejas',undefined,undefined,1)
 })
 await p.waitForFunction(()=>__quest.ready()&&__quest.session())
 await p.waitForTimeout(1400)
 const start=Date.now(),actions=[]
 for(let i=0;i<18;i++){
 await p.screenshot({path:'/tmp/trays.png'})
 if(i===0)await p.screenshot({path:out+'reader.png'})
 const j=Number(await io.question('Tray '+i+'? '))
 if(!spots[j])break
 let [x,y]=spots[j]
 if(j===2&&!process.env.FIXED){
 const pix=await require('sharp')(await p.screenshot()).removeAlpha().raw().toBuffer()
 const tray=[]
 for(let i=12;i<348;i++)for(let h=480;h<530;h++){
 const k=(h*360+i)*3
 if(pix[k+2]>135&&pix[k+1]>125)tray.push(i)
 }
 if(tray.length)x=tray[Math.floor(tray.length/2)]
 }
 await p.touchscreen.tap(x,y);await p.waitForTimeout(1550)
 const s=await read(p)
 actions.push([j,Date.now()-start,s.progress,s.wrong,s.rights,x])
 if(s.progress===12||s.progress===undefined||s.wrong>=3)break
 }
 await p.waitForTimeout(5500)
 const elapsed=Date.now()-start
 await p.reload();await p.waitForFunction(()=>window.__quest)
 const result=await p.evaluate(()=>{const s=__quest.save();return [s.coins,s.stars,s.stops,s.plays]})
 console.log(elapsed,result)
 fs.writeFileSync(out+(process.env.FIXED?'reader-first.json':'reader.json'),JSON.stringify({elapsed,result,actions}))
 }finally{io.close();await c.close()}
})()
