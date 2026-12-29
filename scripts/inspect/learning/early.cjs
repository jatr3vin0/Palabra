// The only information used by the simulated child is seat zero and
// the hand after an error. Inspect the grade only once the action has resolved.
const {chromium}=require("playwright"),fs=require("node:fs");
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME|| (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
  try{
    const p=await browser.newPage({viewport:{width:393,height:750},isMobile:true,hasTouch:true});
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
    await p.waitForFunction(()=>window.__quest);
    await p.waitForTimeout(1500);
    await p.mouse.click(12,120);
    const result=await p.evaluate(async()=>{
      const q=__quest;
      q.fresh(2);
      q.save().newDay=new Date().toISOString().slice(0,10);
      let r=1509;
      Math.random=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296);
      q.launch("parejas");
      const pack=q.pack(), before=new Map(pack.words.map(w=>[w.id,{...q.card(w.id)}]));
      const attempts=[], corrections=new Set();
      return await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error("no resolution "+attempts.length)),90000);
        const observer=new MutationObserver(()=>{
          const table=document.querySelector("[data-meet=recap]"),first=table?.querySelector("[data-match]");
          if(!first)return;
          const step=+table.dataset.step;
          if(step>=12){
            observer.disconnect();clearTimeout(timeout);
            const rows=pack.words.map(w=>{
              const c=q.card(w.id),old=before.get(w.id);
              return [w.es,c.right-old.right,c.wrong-old.wrong,+(!!c.ear&&!old.ear),+(!!c.challenge&&!old.challenge)];
            });
            resolve({attempts:attempts.length,corrections:corrections.size,rows});
          }else if(step===attempts.length){
            attempts.push(step);
            first.click();
          }else if(table.querySelector("[data-correction]") && !corrections.has(step)){
            corrections.add(step);
            table.querySelector("[data-correction]").closest("button").click();
          }
        });
        observer.observe(document.body,{attributes:true,childList:true,subtree:true});
      });
    });
    console.log(JSON.stringify(result));
    fs.writeFileSync(process.env.LEARNING_OUTPUT+"early.json",JSON.stringify(result)+"\n");
    if(process.env.CHECK && result.rows.some(a=>a.slice(1).some(Boolean))) throw Error("credit before audio");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
