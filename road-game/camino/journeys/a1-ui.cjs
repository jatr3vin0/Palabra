const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),z=require('node:zlib')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 const html=fs.readFileSync('Camino.html','utf8')
 try{
 for(let i=+(process.env.FIRST||0);i<+(process.env.END||40);i++){
 const p=await b.newPage({viewport:{width:390,height:664},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 const inject=`window.playTest=({path,stage})=>{
  function paint(){prev=performance.now()-16;frame(performance.now())}
  el('start').click();el('skipHelp').click();mute=true
  paint()
  const words=[]
  function play(rows,main){
   for(let [n,x,k] of rows){
    if(!n){beatInput('J');controls().jump()}
    else if(n<0){beatInput('A');controls().down()}
    else while(n-->0){
     if(main&&bonus){play(stage,false)}else if(main&&game.task()[0]===journeyGuide[course.id][0]&&!travelled.has(game.s)){
      enterRoad();if(!bonus)throw Error('No stage');play(stage,false);if(bonus)throw Error('Stage failed')
     }
     if(main&&words.length===game.s.n){
      words.push(game.task()[0]);lastPaint='';acc=-1;paint();acc=0
     }
     race.tick(1/120/race.s.wave);controls().step(1/120,x,!!k)
    }
   }
  }
  play(path,true)
  bankChanges();race.tick(1.2);paint()
  if(active||!game.s.done||game.s.awarded!==count||!board.querySelector('.again'))throw Error('No finish '+course.id+' '+game.s.n+' '+game.s.awarded)
  const result=board.innerText
  board.querySelector('.again').click();paint()
  if(!active||!race.s.remix||!race.s.record.complete)throw Error('Remix '+course.id)
  race.s.record.until=.005;paint()
  if(!race.s.event)throw Error('Rare')
  return [words.length,result.slice(0,53)]
 };function frame(ms)`
 await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html',body:html.replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,inject)}))
 await p.goto('http://test.local/?nivel='+i)
 const {path,stage}=JSON.parse(z.gunzipSync(fs.readFileSync('journeys/a1-logs/'+(i+1)+'.json.gz')))
 const test=await p.evaluate(v=>playTest(v),{path,stage})
 if(i===0||i===5||i===39)await p.screenshot({path:'/tmp/play'+i+'.png'})
 assert.deepEqual(errors,[])
 console.log(i+1,...test)
 await p.close()
 }
 }finally{await b.close()}
})()
