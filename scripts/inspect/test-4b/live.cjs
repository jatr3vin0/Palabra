const {chromium,webkit}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const url=process.env.QUEST_URL||'http://127.0.0.1:8215/',out='docs/test-evidence-4b/'
const sizes=[[360,640],[375,667],[430,932],[741,323]]
const size=i=>({width:sizes[i][0],height:sizes[i][1]})
async function visit(p){
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>console.error('pageerror',e.message))
 const bundle=p.waitForResponse(r=>/assets\/quest-.*js$/.test(r.url()))
 await p.goto(url)
 const response=await bundle
 assert.ok((await response.body()).equals(fs.readFileSync((process.env.BUILD||'dist-quest')+new URL(response.url()).pathname)))
 await p.waitForFunction(()=>window.__quest)
 return p
}
async function launch(engine,i,path){
 return [chromium,webkit][engine].launchPersistentContext(path,{executablePath:engine?process.env.WK_BIN:undefined,viewport:size(i),hasTouch:true,isMobile:true,timezoneId:'UTC'})
}
async function fixture(p,at=1,coins=10){
 await p.evaluate(([at,coins])=>{let q=__quest;q.fresh(at);q.save().coins=coins;q.hub();q.copyNow()},[at,coins])
 await p.waitForTimeout(550)
}
async function open(p,key){
 await p.evaluate(k=>{__quest.closeAll();__quest.engage(k)},key)
 await p.waitForTimeout(400)
}
module.exports={visit,launch,fixture,open,size,out,url}
if(require.main===module)(async()=>{for(let i of [0,1]){
 const c=await launch(i,i,'')
 try{const p=await visit(c.pages()[0]);console.log(c.browser()?.version(),await p.locator('button').allInnerTexts())
 await p.locator('button').first().tap();await p.waitForTimeout(900)
 await p.screenshot({path:'/tmp/first'+i+'.png'});console.log(await p.locator('button').allInnerTexts())}finally{await c.close()}
}})()
