// Fresh profile by default. --stops uses direct level setup. Only screenshot-driven touches during play.
const {webkit}=require('playwright'), input=require('node:readline');
(async()=>{
 const b=await webkit.launch(), p=await b.newPage({viewport:{width:375,height:560},isMobile:true,hasTouch:true});
 p.on('pageerror',e=>console.log(e.message));
 await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8212/');
 let n=0, stops=process.argv.includes('--stops');
 if(stops){
  await p.waitForFunction(()=>window.__quest);
  await p.evaluate(()=>{__quest.closeAll();__quest.learn(0);__quest.save().gender='girl'});
 }
 async function snap(ms){
  await p.waitForTimeout(ms);
  const path='docs/test-evidence-2/first/'+(stops?'stop-':'')+String(n++).padStart(3,'0')+'.jpg';
  await p.screenshot({path, quality:88});
  console.log(path);
 }
 if(!stops)await snap(1300);else console.log("ready");
 for await(const line of input.createInterface({input:process.stdin})){
  if(line==='q')break;
  for(const command of line.split(',')){
   if(stops&&/^[a-z]+$/.test(command)){
    await p.evaluate(id=>{__quest.closeAll();__quest.play(id,undefined,undefined,1)},command);
    await snap(2100);
    continue;
   }
   const a=command.trim().split(/ +/).map(Number);
   if(a.length>1)await p.touchscreen.tap(a[0],a[1]);
   await snap(a.length===1?a[0]:a[2]||440);
  }
 }
 await b.close();process.stdin.pause();
})()
