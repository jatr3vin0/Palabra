// Normal game with full pregame, using the lesson's DOM keys to set up
// an album transaction. The player is diagnostic, never a language control.
const {launch,visit,boot,save,shot,state,reload,open,fixture,sleep}=require('./core.cjs')
const sharp=require('sharp')
async function meet(p){
 const phases=[]
 for(let i=0;i<115;i++){
 await sleep(p,440)
 const m=await p.evaluate(()=>{
 const ui=document.querySelector('[data-meet]')
 const btn=[...document.querySelectorAll('[data-find],[data-match],[data-word]')].find(b=>!b.disabled&&[b.dataset.find,b.dataset.match,b.dataset.word].filter(Boolean).includes(ui?.dataset.now))
 const d=btn?.getBoundingClientRect()
 return [ui?.dataset.meet,d?[d.x+d.width/2,d.y+d.height/2]:null,document.body.dataset.screen]
 })
 if(m[0]!==phases.at(-1))phases.push(m[0]||'-')
 if(m[2]==='play'&&!m[0])return phases
 if(m[1])await p.touchscreen.tap(...m[1])
 if(m[0]==='how')await p.touchscreen.tap(170,320)
 }
 throw Error('Lesson prerequisite timed out: '+phases.slice(-6).join(','))
}
async function count(p){
 return p.evaluate(()=>{
 const q=__quest,e=JSON.parse(localStorage['palabra.quest.engage.v1']||'{}')
 const cols=Object.keys(e.words||{}).filter(k=>e.words[k].col)
 return {cols,hidden:cols.filter(id=>!q.words.some(w=>w.id===id)),first:e.firstDone,pack:q.pack()?.sentences?.length,rights:Object.values(JSON.parse(localStorage['palabra.quest.mastery.v1']||'{}')).reduce((a,w)=>a+w.right,0),score:q.session()?.correct,miss:q.session()?.wrong}
 })
}
// Visible three-token train. Match the painted labels against the observed
// reference layout, then tap in spoken/written sentence order. No board keys.
async function match(p){
 const grid=[[91,434],[267,434],[91,544],[267,544]]
 const pix=async buf=>sharp(buf).removeAlpha().raw().toBuffer()
 const a=await pix('docs/test-evidence-4b/second/trainChanged.webp'),b=await pix(await p.screenshot())
 function difference(u,v){
 let total=0
 for(let y=-16;y<=16;y++)for(let x=-48;x<=48;x++){
 const i=((u[1]+y)*360+u[0]+x)*3,j=((v[1]+y)*360+v[0]+x)*3
 for(const k of [0,1,2])total+=Math.abs(a[i+k]-b[j+k])
 }
 return Math.round(total/9603)
 }
 const water=process.env.READ_LABEL&&await p.locator('[data-ask]').first().innerText().then(t=>t.includes('water'))
 const choices=[3,1,water?2:0].map(i=>grid.map(v=>[difference(grid[i],v),v]).sort((x,y)=>x[0]-y[0])[0])
 if(new Set(choices.map(a=>a[1])).size!==3||choices.some(a=>a[0]>24))return []
 return choices.map(a=>a[1])
}
module.exports={meet,count}
if(require.main===module)(async()=>{
 const c=await launch(0,0,''),rows=[]
 try{
 const p=await visit(c.pages()[0])
 for(const [seed,trial,taps,game='frases'] of JSON.parse(process.env.PLAN||'[[455,"pilot",[]]]')){
 const r={seed,trial,game,taps}
 try{
 await fixture(p,0,0);await reload(p);await p.touchscreen.tap(3,3)
 await boot(p,game,1,seed,'launch')
 r.phases=await meet(p);await sleep(p,1800)
 r.before=await count(p)
 await sharp(await p.screenshot()).webp().toFile('/tmp/p2-rail-'+seed+'.webp')
 if(trial==='pixels'){r.taps=await match(p);if(!r.taps.length)r.halt='different wording or layout'}
 for(const pair of r.taps){await p.touchscreen.tap(...pair);await sleep(p,800)}
 await sleep(p,1150);r.end=await count(p)
 if(r.end.hidden.length&&seed===455&&trial==='order')await shot(p,'hiddenCard')
 await reload(p);r.reopen=await count(p)
 if(seed===455&&r.end.hidden.length&&trial==='order'){await open(p,'album');await sleep(p,850);await shot(p,'hiddenAlbum')}
 }catch(e){r.error=e.message.slice(0,134);await p.screenshot({path:'/tmp/p2-railFail.png'})}
 rows.push(r);console.log(seed,r.phases,r.error,r.end)
 save(process.env.OUTPUT||'railPrep',rows)
 if(r.error)break
 }
 }finally{await c.close()}
})()
