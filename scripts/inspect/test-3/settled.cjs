// Check actual changes in game currency, delayed orientation layout and the report card timer.
const fs=require('fs'),dir=__dirname+'/.work/settled/'
fs.mkdirSync(dir,{recursive:true})
module.exports=async b=>{
 const log=[]
 for(const o of 'pl'){
  const v={p:{width:393,height:750},l:{width:741,height:323}}
  const p=await b.newPage({viewport:v[o],isMobile:true,hasTouch:true,serviceWorkers:'block'})
  p.setDefaultTimeout(5400)
  const row={o,errors:[],layout:[]};log.push(row)
  const wait=n=>p.waitForTimeout(n)
  const shot=async name=>p.screenshot({path:dir+o+'-'+name+'.jpg',quality:85,timeout:9700})
  const act=async (s,r=400)=>{
   const el=p.locator(s).first()
   await el.waitFor()
   const a=await el.boundingBox()
   await p.touchscreen.tap(a.x+a.width/2,a.y+a.height/2)
   await wait(r)
  }
  const check=async(name,fn)=>{
   try{await fn()}catch(e){row.errors.push([name,e.message.split('\n')[0]]);await shot(name+'-error')}
  }
  await p.addInitScript(()=>{const k='palabra.quest.engage.v1';if(!localStorage[k])localStorage[k]=JSON.stringify({v:1,words:{},ink:10})})
  await p.goto(process.env.QUEST_URL,{timeout:22000})
  await p.waitForFunction(()=>!!window.__quest,null,{timeout:16000})
  const hub=async k=>{
   await p.evaluate(()=>{const q=__quest;q.closeAll();q.hub()});await wait(670)
   await p.evaluate(k=>{const q=__quest;q.closeAll();q.setRoute(0);q.engage(k)},k);await wait(660)
  }
  await check('album',async()=>{
   await hub('album')
   await act('[data-more-cards]');await shot('a1')
   await p.locator('[data-craft]').first().evaluate(e=>{for(let i=0;i<8;i++)e.click()})
   await wait(980);await shot('a2')
   await act('[data-collected]');await wait(800)
   await p.reload({timeout:18000});await p.waitForFunction(()=>!!window.__quest,null,{timeout:16000})
   await hub('album');await shot('a3')
   row.album=await p.evaluate(()=>{const a=JSON.parse(localStorage['palabra.quest.engage.v1']);return [a.ink,Object.values(a.words).filter(w=>w.col).length]})
  })
  await check('forge',async()=>{
   await p.evaluate(o=>{const q=__quest;q.fresh(40);q.closeAll();Object.assign(q.save(),{gender:o==='p'?'girl':'boy',stage:2,route:40,coins:100,gear:{}});q.hub()},o)
   await wait(750)
   await p.evaluate(()=>{__quest.closeAll();__quest.engage('palace','forge')})
   await wait(500)
   await p.evaluate(()=>{const s=__quest.scene();for(let i=0;i<210&&document.body.dataset.screen==='palace';i++)s.update(.05)})
   await wait(730)
   const shoe='[data-slot=shoes]'
   if(await p.locator(shoe).getAttribute('aria-pressed')!=='true')await act(shoe)
   await shot('f1');await act('[data-forge]',980);await shot('f2')
   await wait(4000);await shot('f3')
   row.upgrade=await p.evaluate(()=>[__quest.save().coins,__quest.save().gear?.shoes])
   await act('[data-armory] [data-close]');await p.evaluate(()=>__quest.engage('shop','shoes'));await wait(800);await shot('f4')
  })
  await check('rotate',async()=>{
   await hub('missions')
   for(const mode of [0,1,2]){
    await act('[data-mode="'+mode+'"]')
    for(const key of [o==='p'?'l':'p',o]){
     await p.setViewportSize(v[key])
     for(const ms of [200,850]){
      await wait(ms)
      const sizes=await p.evaluate(()=>[...document.querySelectorAll('[data-journey=missions] button')].map(e=>{
        const r=e.getBoundingClientRect()
        return [Math.round(Math.min(r.width,r.height)),e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1]
      }))
      row.layout.push({mode,key,ms,n:sizes.length,min:Math.min(...sizes.map(r=>r[0])),covered:sizes.filter(r=>!r[1]).length,off:sizes.filter(r=>!r[2]).length})
      if(ms===850&&key===o)await shot('m'+mode)
     }
    }
   }
   await act('[data-mission="oficial:A1"]')
   await act('[data-journey=missions] .pal-next')
   await p.waitForFunction(()=>__quest.session()?.def?.id==='examen_a1',null,{timeout:10000})
   row.started=true
  })
  await check('exam',async()=>{
   if(!row.started)await p.evaluate(()=>{const q=__quest;q.closeAll();q.play('examen_a1',q.words.slice(0,40))})
   await p.waitForFunction(()=>!!__quest.scene()?.solve?.(),null,{timeout:10400})
   row.filled=await p.evaluate(()=>{
     const s=__quest.scene();let fails=0
     for(let i=0;i<18000&&!s.dbg().report;i++){
       const a=s.solve()
       if(a){
        if(s.dbg().type==='gap-fill'&&fails<4){s.down({x:a.x,y:a.y>480?305:582});fails++}
        else s.down(a)
       }
       s.update(.05)
     }
     return [s.dbg().report,s.dbg().total]
   })
   await wait(1500);await shot('q1')
   const start=Date.now()
   await p.waitForFunction(()=>document.body.dataset.screen==='result',null,{timeout:16000})
   row.after=Date.now()-start
   await wait(850);await shot('q2')
  })
  console.log('settled',o,row.errors,row.album,row.upgrade,row.started,row.filled,row.after)
  fs.writeFileSync(dir+'trace.json',JSON.stringify(log))
  await p.close()
 }
 await require('./matrix.cjs')(b)
}
