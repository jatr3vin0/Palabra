// Visible-language board controls from the painted 360x640 seed 4129 screenshots.
// Check images before making a success claim. No hidden answer or solver input.
const {launch,visit,fixture,boot,sleep,save,shot,state,reload}=require('./core.cjs')
const {act}=require('./player.cjs')
const {media}=require('./race.cjs')
const sharp=require('sharp')
const vocab=require(require('path').resolve(process.env.BUILD||'dist-quest','voice-clips/manifest.json')).clips.narrator
const plans={
 conecta:'180 444 2100',bandejas:'90 373',frases:'264 546,w 580,92 438,w 580,267 438',deletrea:'208 469,w 380,67 406,w 380,123 406,w 380,151 469,w 380,181 406,w 380,96 469,w 380,291 406',
 empuja:'tap [data-dir=up]',bloques:'233 473',carrera:'w 6200',aventura:'315 197',laberinto:'tap [data-dir=down],w 300,tap [data-dir=right],w 300,tap [data-dir=right],w 300,tap [data-dir=right],w 300,tap [data-dir=up],w 300,tap [data-dir=up]',
 invasores:'180 409,w 2550',parejas:'68 196,w 1100',simon:'180 413,w 2360',carriles:'180 394,w 2200'
}
const labels={'derecha':[180,196],'izquierda':[292,298],'sol':[68,298]}
async function control(p,s,game,events,opts){
 const r={game,l:opts.l||1,seed:opts.seed||4129}
 try{
 await fixture(p,1,0);events.length=0
 await p.touchscreen.tap(3,3)
 await boot(p,game,r.l,r.seed);await sleep(p,1350)
 r.start=await state(p)
 r.prompt=await p.locator('[data-ask]').allInnerTexts()
 const snap=async name=>sharp(await p.screenshot()).webp({quality:95}).toFile('/tmp/p2-control-'+game+'-'+name+'.webp')
 await snap('start')
 r.gestures=opts.moves||plans[game]
 await act(p,s,r.gestures);await sleep(p,630)
 if(game==='parejas'&&!opts.moves){
 const heard=events.filter(x=>x[0]==='playing'&&x[3]==='play').at(-1)
 r.clip=heard?.[2]
 const spoken=Object.keys(labels).find(k=>vocab[k]?.includes(r.clip))
 if(spoken){r.matched=spoken;await p.touchscreen.tap(...labels[spoken]);await sleep(p,930)}
 }
 r.after=await state(p)
 await snap('after')
 await sleep(p,1550);r.end=await state(p)
 if(game==='frases'){
 r.collection=await p.evaluate(()=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1'])
 return Object.keys(e.words).filter(k=>e.words[k].col).map(k=>[k,__quest.words.some(w=>w.id===k)])
 })
 if(r.collection.length)await shot(p,'trainHit')
 }
 await reload(p);r.reopen=await state(p)
 }catch(e){r.error=e.message.slice(0,154);await p.screenshot({path:'/tmp/p2-control-'+game+'-error.png'}).catch(()=>{})}
 return r
}
;(async()=>{
 const c=await launch(0,0,''),rows=[],events=[]
 try{
 await media(c,events)
 const p=await visit(c.pages()[0]),s=await c.newCDPSession(p)
 for(const o of JSON.parse(process.env.PLAN||JSON.stringify(Object.keys(plans).map(game=>({game}))))){
 const r=await control(p,s,o.game,events,o)
 console.log(o.game,r.error||'',r.end?.play?.slice(2,6),r.matched||'',r.after?.rights,r.collection)
 rows.push(r);save(process.env.OUTPUT||'controls',rows)
 }
 }finally{await c.close()}
})()
