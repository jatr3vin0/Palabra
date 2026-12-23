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
  window.voices=[];el('start').click();el('skipHelp').click();mute=true
  paint()
  const words=[],hud=[],counts=[]
  const text=raceBrush.fillText.bind(raceBrush)
  raceBrush.fillText=(v,...args)=>{hud.push(v);text(v,...args)}
  const diag={title:course.name,id:course.id,objective:pursuits[course.id],seconds:[],gaps:[],rules:[race.s.rule]}
  let second=0,needsMeter=false
  function sample(){
   if(second>=60||race.s.time<second)return
   hud.length=0;drawRace(120)
   const ok=!ribbon.hidden&&hud.some(x=>x.includes('pts'))&&hud.some(x=>x.includes('/'+count))
   if(!ok||game.s.done||!active||game.s.delay||!(bonus?.tip||game.task()[0]))throw Error('idle HUD '+second)
   diag.seconds.push([second++,game.s.n,race.s.points,bonus?.tip||game.task()[0],controls().s.x,controls().s.y])
  }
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
     race.tick(1/120/race.s.wave);controls().step(1/120,x,!!k);bankChanges();sample()
     if(!main&&!needsMeter&&race.s.milestone){needsMeter=true;acc=-1;paint();acc=0}
    }
   }
  }
  play(path,true)
  bankChanges();race.tick(1.2);paint()
  if(active||!game.s.done||game.s.awarded!==count||!board.querySelector('.again'))throw Error('No finish '+course.id+' '+game.s.n+' '+game.s.awarded)
  const result=board.innerText
  if(race.s.bounty!==50||game.s.seals!==5||!result.includes('5/5'))throw Error('Bad mission payout')
  diag.bounty=race.s.bounty;diag.focus=race.s.focus;diag.auto=window.voices
  diag.result=result;diag.words=words;diag.badge=race.s.badge;diag.score=race.s.points;diag.best=race.s.record.points
  if(!diag.badge||diag.badge!==diag.objective[0]||!result.includes(diag.badge)||!result.includes('#')||!result.includes('pts')||!result.includes('Remix')||!result.includes('Mejor')||second!==60)throw Error(JSON.stringify([diag.badge,result,second]))
  board.querySelector('.again').click();paint()
  if(!active||!race.s.remix||!race.s.record.complete)throw Error('Remix '+course.id)
  diag.rules.push(race.s.rule)
  diag.remix=race.s.remix
  const basic=trailRace(course.id,count,null,who,false,()=>{})
  basic.tick(.5);race.tick(.5)
  diag.factor=race.s.wave/basic.s.wave
  for(let j=0;j<5;j++){
   if(sideMode)game.retry()
   else{const target=game.goal();game.s.z=game.s.n*28+target.z+.7;game.s.x=target.x>=0?-2.2:2.2;game.step(1/120,0)}
   hud.length=0;drawRace(120)
   const gap=hud.find(v=>v.includes('Casi'))
   game.jump()
   if(!gap||!(game.s.v||game.s.buffer||game.s.jumps)||game.s.delay||game.s.done)throw Error('recovery '+j+' '+hud)
   diag.gaps.push(gap)
   if(!sideMode){game=newGame();owner=game;game.s.engaged=true;game.reveal()}
  }
  diag.rules.push(trailRace(course.id,count,storeA,who,false,()=>{}).s.rule)
  if(new Set(diag.rules).size!==3)throw Error('variation')
  race.s.record.until=.005;paint()
  if(!race.s.event)throw Error('Rare')
  diag.rare=race.s.title
  for(const k of race.s.pattern)beatInput(k)
  hud.length=0;drawRace(120);diag.promise=hud.includes('✦ +')
  race.tick(1.2)
  if(!diag.promise||race.s.event||race.s.points<80)throw Error('event reward')
  el('pause').click()
  if(!board.innerText.includes('Seguir'))throw Error('pause goal')
  diag.exit=board.innerText
  return diag
 };function frame(ms)`
 await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html',body:html.replaceAll('requestAnimationFrame(frame)','void 0').replace('spokenAt=race.s.time','window.voices?.push(race.s.time);spokenAt=race.s.time').replace(/function frame\(ms *\)/,inject)}))
 await p.goto('http://test.local/?nivel='+i)
 const {path,stage}=JSON.parse(z.gunzipSync(fs.readFileSync('journeys/a1-logs/'+(i+1)+'.json.gz')))
 const test=await p.evaluate(v=>playTest(v),{path,stage})
 if(i===0||i===5||i===39)await p.screenshot({path:'/tmp/play'+i+'.png'})
 assert.deepEqual(errors,[])
 fs.writeFileSync('journeys/verification/'+(i+1)+'.json',JSON.stringify(test))
 console.log(i+1,test.words.length,test.badge,test.score)
 await p.close()
 }
 }finally{await b.close()}
})()
