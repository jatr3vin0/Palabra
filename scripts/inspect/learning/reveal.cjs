const {chromium}=require("playwright"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
 try{
  const p=await browser.newPage({viewport:{width:741,height:323},isMobile:true,hasTouch:true});
  await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
  await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(1200);
  await p.mouse.click(12,120);
  await p.evaluate(()=>{const q=__quest;q.fresh(2);q.save().newDay=new Date().toISOString().slice(0,10);q.launch("parejas")});
  const root=p.locator("[data-meet=recap]");
  await root.waitFor({timeout:15000});
  const read=()=>p.evaluate(()=>{
    const q=__quest,pack=q.pack(),w=pack.find(document.querySelector("[data-meet=recap]").dataset.now);
    const {right,wrong,shownAt}=q.card(w.id);
    return {word:w.es,right,wrong,shownAt:shownAt??null,shown:pack.shown.has(w.es)};
  });
  const before=await read();
  await root.locator('[aria-label="Ver la imagen"]').tap({timeout:15000});
  await p.waitForTimeout(200);
  const after=await read();
  const marked=after.shownAt!==before.shownAt;
  console.log({before,after});
  fs.writeFileSync(process.env.LEARNING_OUTPUT+"reveal.json",JSON.stringify({before,after,marked})+"\n");
  if(process.env.CHECK&&(!marked||after.right!==before.right||after.wrong!==before.wrong))throw Error("Reveal provenance");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
