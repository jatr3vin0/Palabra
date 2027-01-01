const {chromium}=require('playwright'),fs=require('fs'),X=require('../../../src/quest/data/exams.json')
const L=__dirname+'/local/repaired/',runs=[]
;fs.mkdirSync(L,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME || undefined,args:['--no-sandbox']})
 try{for(const [width,height] of [[393,750],[741,323],[360,640]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 await p.addInitScript(()=>Math.random=()=>.999999)
 const open=async()=>{await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8211/');await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(700)}
 const play=async band=>{
 await p.evaluate(id=>{const q=__quest;q.closeAll();q.play(id,q.words.slice(0,40))},'examen_'+band.toLowerCase())
 await p.waitForFunction(()=>__quest.scene()?.dbg && document.body.dataset.screen==='play'); await p.waitForTimeout(420)}
 await open()
 for(const band of (["A1","A0","A2","B1","B2"])){
 await play(band)
 const tap=async i=>{
 const it=X[band].items[i],n=(it.options||it.choices).length,wide=width>400
 const k=it.type==="reading-item"?1:(it.options||it.choices).indexOf(it.es||it.answer)
 const h=wide?(424-(n-1)*12)/n:n===4?88:104
 const xy=await p.evaluate(([x,y])=>{const e=__quest.engine,r=e.canvas.getBoundingClientRect(),a=e.toL({clientX:r.left,clientY:r.top}),z=e.toL({clientX:r.right,clientY:r.bottom});return [r.left+(x-a.x)/(z.x-a.x)*r.width,r.top+(y-a.y)/(z.y-a.y)*r.height]},[wide?540:360,(wide?210:575)+k*(h+(wide?12:11))+h/2])
 await p.touchscreen.tap(...xy)
 await p.waitForTimeout(40)
 return await p.evaluate(i=>{const s=__quest.scene();for(let j=0;j<170&&s.dbg().i===i&&!s.dbg().report;j++)s.update(.05);return s.dbg()},i)
 }
 const before=await tap(0)
 await open();const screen=await p.evaluate(()=>document.body.dataset.screen);await play(band)
 const restart=await p.evaluate(()=>__quest.scene().dbg())
 if(before.i!==1||restart.i!==1||restart.total!==before.total||await p.evaluate(()=>__quest.session().progress)!==before.total)throw Error(JSON.stringify([band,width,before,restart]))
 const row={width,band,before,screen,restart};runs.push(row)
 if(band==='A1'){
 for(let i=1;i<50;i++){
 if([1,3,4,5,6,13,17,19,23,25,29,35,38,42,43,45,46,47,49,50].includes(i+1)){
 await p.waitForTimeout(550);await p.screenshot({path:L+width+(process.env.READING?'r':'s')+(i+1)+'.png'})}
 const d=await tap(i);if(d.i===i&&!d.report)throw Error(JSON.stringify([i,d]))
 row.end=d
 }
 await p.waitForTimeout(1650);await p.screenshot({path:L+width+(process.env.READING?'r':'s')+'51.png'})
 await p.touchscreen.tap(width/2,height/2);await p.waitForTimeout(2200);await p.screenshot({path:L+width+(process.env.READING?'r':'s')+'52.png'})
 }
 console.log(row);fs.writeFileSync(L+(process.env.READING?'reading':'session')+'.json',JSON.stringify(runs,null,1))
 }
 await p.close()
 }}finally{await b.close()}
})()
