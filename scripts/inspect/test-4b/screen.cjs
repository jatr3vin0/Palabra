// Diagnostic scene bundle in a disposable DOM. No interaction with the production app.
const {launch,out,url}=require('./live.cjs')
const fs=require('node:fs')
const bundle=require('esbuild').buildSync({entryPoints:[__dirname+'/scenes.mts'],bundle:true,platform:'browser',write:false,loader:{'.txt':'text'},define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'}}).outputFiles[0].text
;(async()=>{
const c=await launch(0,0,'')
try{
 const p=c.pages()[0]
 p.on('pageerror',e=>console.log(e.message.slice(0,120)))
 await c.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body><div id="toolbar"></div></body>'}):r.abort())
 await p.goto(url)
 await p.addScriptTag({content:bundle})
 const rows=await p.evaluate(()=>window.observations)
 if(!rows)throw Error('No scene results')
 fs.writeFileSync(out+'scenes.json',JSON.stringify(rows))
 console.log(rows.length,rows.filter(r=>r.error).length,rows.filter(r=>r.win).length,[...new Set(rows.map(r=>r.error))].slice(0,6))
}finally{await c.close()}
})()
