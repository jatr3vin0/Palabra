const {launch,save,url}=require('./core.cjs')
const fs=require('fs')
const code=require('esbuild').buildSync({entryPoints:[__dirname+'/sweep.mts'],bundle:true,platform:'browser',write:false,loader:{'.txt':'text'},define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'}}).outputFiles[0].text
;(async()=>{
 const rows=[],c=await launch(0,0,''),errors=[]
 try{
 const p=c.pages()[0]
 p.on('pageerror',e=>{if(errors.length<6)errors.push(e.message.slice(0,112))})
 await c.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({contentType:'text/html',body:'<!doctype html><body><canvas width="360" height="500"></canvas><div id="toolbar"></div></body>'}):route.abort())
 await p.goto(url);await p.addScriptTag({content:code})
 const roster=require('../../../../docs/test-evidence-4b/matrix.json').games
 const reps=['simon','bandejas','conecta','invasores','aventura','carrera','laberinto','empuja','bloques','deletrea','parejas','frases']
 for(const [level,strategy] of [[1,'idle'],[1,'first'],[5,'rapid'],[10,'random'],[5,'help']]){
 for(const [game] of roster){
 if(strategy==='help'&&!reps.includes(game))continue
 const r=await p.evaluate(([g,l,policy])=>window.sweep4(g,l,policy,9081+l),[game,level,strategy])
 rows.push(r)
 if(rows.length%10===0||r.error||r.outcome==='win'){
 console.log(rows.length,game,strategy,r.error||'',r.outcome,r.score)
 save('sweep',{errors,rows})
 }
 if(rows.slice(0,10).filter(r=>r.error).length>=3)return
 }
 }
 save('sweep',{errors,rows})
 }finally{await c.close()}
})()
