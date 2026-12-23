const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const p=await b.newPage({viewport:{width:360,height:500},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<body style="margin:0"><canvas width="720" height="1000" style="width:360px;height:500px"></canvas>')
 await p.evaluate(async code=>{
  const {createRoadGame}=await import(URL.createObjectURL(new Blob([code],{type:'text/javascript'})))
  window.pad=createRoadGame(document.querySelector('canvas'),{stretch:0,seed:1,beginner:false,hero:{gender:'boy',stage:1},help:{lives:3,hints:2,shield:0,revive:0,enemySlow:1,coinBonus:1},host:{report(){},speak(){},nextWords(){return []},sfx(){}}},()=>{})
  pad.setScale(.5);pad.start()
 },fs.readFileSync('road.mjs','utf8'))
 await p.mouse.move(31,470);await p.mouse.down()
 await p.waitForFunction(()=>pad.state().progress>0,null,{timeout:13000})
 await p.mouse.up()
 await p.evaluate(()=>pad.destroy())
 assert.deepEqual(errors,[])
 console.log('Host left lane reached the red house')
 }finally{await b.close()}
})()
