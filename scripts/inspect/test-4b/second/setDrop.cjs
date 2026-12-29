// Same last missing card. Compare a normal successful order followed by
// real defeat with the chest route, both after the reward pool is live.
const {launch,fixture,visit,open,shot,reload,sleep,save,boot,state}=require('./core.cjs')
const {media}=require('./race.cjs')
const {spots}=require('../cue.cjs')
async function read(p){
 const s=await state(p)
 return p.evaluate(s=>{
 const e=JSON.parse(localStorage['palabra.quest.engage.v1']),v=__quest.save()
 return {col:Object.values(e.words).filter(w=>w.col).length,target:!!e.words.derecha?.col,sets:e.setsDone.length,ink:e.ink,miles:e.milesTotal,
    points:s.points,gear:Object.values(v.gear||{}).reduce((n,x)=>n+x,0),gifts:v.chests||0,coins:s.coins,opened:e.chestsOpened,stage:v.stage,
    score:s.play?.slice(2,6),screen:s.screen,star:s.stars.bandejas}
 },s)
}
async function one(p,r,events){
 await fixture(p,1,0)
 r.total=await p.evaluate(missing=>{
 const ids=__quest.words.filter(w=>w.st===1).map(w=>w.id)
 sessionStorage.row4=JSON.stringify({ids,missing});return ids.length
 },r.mode==='two'?2:1)
 await reload(p);await sleep(p,640)
 await boot(p,'bandejas',1,4129);await sleep(p,1400)
 r.start=await read(p)
 if(r.mode==='chest'){
 await p.locator('[aria-label=Salir]').tap();await sleep(p,950)
 await open(p,'chest');await p.evaluate(()=>window.low4=true)
 await p.locator('[data-stage=chest] button[aria-label=Abrir]').tap();await sleep(p,1800)
 r.first=await read(p)
 await p.locator('[data-stage=chest] button').filter({hasText:'Genial'}).tap()
 }else{
 if((await p.locator('[data-ask]').allInnerTexts())[0]!=='derecha')throw Error('changed board')
 if(r.mode==='say'){
 await p.touchscreen.tap(...spots[1])
 await p.locator('[data-solution]').waitFor({timeout:5000})
 await p.locator('[data-solution]').waitFor({state:'hidden',timeout:14000})
 await sleep(p,1500)
 events.length=0
 await p.touchscreen.tap(180,181);await sleep(p,1750)
 r.extraPlays=events.filter(e=>e[0]==='playing').map(e=>e[2])
 r.called=require(require('path').resolve(process.env.BUILD||'dist-quest','voice-clips/manifest.json')).clips.narrator.derecha?.split('/').pop().slice(0,12)
 }
 await p.touchscreen.tap(...spots[0]);await sleep(p,1400)
 r.first=await read(p)
 if(r.seq===0)await shot(p,'setDrop')
 if(!r.first.sets&&r.mode!=='two')throw Error('no set award')
 // Keep tapping the same visible top-left position until a real loss.
 for(let k=0;k<19;k++){
 if(await p.locator('body[data-screen=result]').count())break
 await sleep(p,700)
 if(await p.locator('[data-solution]').isVisible())await p.locator('[data-solution]').waitFor({state:'hidden',timeout:14000})
 if(await p.locator('[aria-label=Salir]').isVisible())await p.touchscreen.tap(...spots[0])
 }
 }
 await sleep(p,2500);r.end=await read(p)
 if(r.seq===0)await shot(p,'setEnd')
 await reload(p);await sleep(p,1350);r.reopen=await read(p)
}
;(async()=>{
 const c=await launch(0,0,''),rows=[],events=[]
 try{
 await media(c,events)
 const p=await visit(c.pages()[0])
 await p.addInitScript(()=>{
 const cfg=sessionStorage.row4
 if(!cfg)return
 const {ids,missing}=JSON.parse(cfg);delete sessionStorage.row4
 const k='palabra.quest.engage.v1',s='palabra.quest.save.v1',e=JSON.parse(localStorage[k]),v=JSON.parse(localStorage[s])
 Object.assign(v,{stage:1,coins:0,gear:{},bag:[],worn:[]})
 Object.assign(e,{chestsOpened:0,ink:0,words:{},goldenUntil:0,badges:[],setsDone:[],hist:{},milesTotal:0,miles:0,pendingChests:[],sinceDrop:5,firstDone:1})
 delete e.revealed
 for(const id of ids)e.words[id]={e:1,c:0,m:0,g:[],h:'',lc:0,ret:0,r14:0,pk:1,col:Number(id!=='derecha'&&(missing===1||id!=='izquierda'))}
 localStorage[k]=JSON.stringify(e);localStorage[s]=JSON.stringify(v)
 const random=Math.random;Math.random=()=>window.low4?.1+random()*.005:random()
 })
 for(const [seq,mode] of (process.env.MODES||'answer,chest,say,answer,two').split(',').entries()){
 const r={seq,mode}
 try{await one(p,r,events)}catch(e){r.error=e.message.slice(0,122);await reload(p)}
 rows.push(r);save(process.env.OUTPUT||'setDrop',rows)
 console.log(mode,r.error||'',r.first?.sets,r.end?.score,r.reopen?.gear,r.extraPlays)
 if(rows.filter(r=>r.error).length>=2)break
 }
 }finally{await c.close()}
})()
