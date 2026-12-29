// Same phone, first board, equipment, seeds and gesture timing by strategy.
// Use screen pixels only. No state, answer text or audio guides the choices.
const {launch,visit,boot,sleep,state,fixture,save,shot,reload}=require('./core.cjs')
const {equip}=require('./light.cjs')
const {spots}=require('../cue.cjs')
const sharp=require('sharp'),fs=require('fs')
const available=['first','fixed','random','largest','brightest','motion','rapid','memory','repeat']
async function readBoard(p){
 const b=await sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
 return spots.map(([x,y])=>{
 const data=[]
 for(let i=-26;i<=26;i++)for(let j=-26;j<=26;j++){
 const k=((y+i)*360+x+j)*3
 data.push(b[k],b[k+1],b[k+2])
 }
 return data
 })
}
function area(data){
 let vivid=0
 for(let i=0;i<data.length;i+=3){
 const [r,g,b]=[data[i],data[i+1],data[i+2]]
 if(Math.max(r,g,b)-Math.min(r,g,b)>80)vivid++
 }
 return vivid
}
const max=a=>a.indexOf(Math.max(...a))
async function one(p,strategy,seed,prior=[]){
 await fixture(p,1,0);await equip(p,5,0)
 await boot(p,'bandejas',1,seed);await sleep(p,1350)
 const r={strategy,seed,start:await state(p),steps:[]}
 let last=-1,rand=seed+12
 const start=Date.now(),obs=[]
 for(let j=0;j<24;j++){
 if(!process.env.RESUME&&!process.env.FINISH&&!await p.locator('[aria-label=Pista]').isVisible())break
 if(process.env.FINISH&&!process.env.RESUME){
 // The correction also hides Pista. Wait for play to resume or a real ending.
 let action=false
 for(let t=0;t<32;t++){
 if(await p.locator('[aria-label=Pista]').isVisible()){action=true;break}
 if(await p.locator('body[data-screen=result],[data-result]').count())break
 await sleep(p,300)
 }
 if(!action){r.pause='end or no input within deadline';break}
 }
 if(process.env.RESUME){
 if(await p.locator('body[data-screen=result]').count())break
 if(!await p.locator('[aria-label=Salir]').isVisible()){r.halt='exit and result both absent';break}
 }
 if(await p.locator('[data-solution]').isVisible()){
 await p.locator('[data-solution]').waitFor({state:'hidden',timeout:7000})
 await sleep(p,550)
 }
 let k=0
 if(process.env.RESUME){
 const ask=await p.locator('[data-ask]').isVisible()
 ;(r.prompts??=[]).push(ask)
 if(!ask&&strategy==='first'&&seed===411&&!r.hadGap){
 r.hadGap=true;await shot(p,'missingPrompt')
 }
 }
 const a=await readBoard(p)
 if(strategy==='fixed')k=1
 if(strategy==='random')k=((rand=Math.imul(rand,1664525)+1013904223>>>0)>>>12)%3
 if(strategy==='largest')k=max(a.map(area))
 if(strategy==='brightest')k=max(a.map(u=>u.reduce((n,v)=>n+v,0)))
 if(strategy==='motion'){
 await sleep(p,210);const b=await readBoard(p)
 k=max(a.map((u,i)=>u.reduce((n,v,t)=>n+Math.abs(v-b[i][t]),0)))
 }
 if(strategy==='rapid')k=j%3
 if(strategy==='memory')k=prior[j]??j%3
 if(strategy==='repeat')k=last<0?0:last
 const money=async()=>p.locator('body').innerText().then(t=>t.match(/\d+\s*\/\s*12/)?.[0])
 const before=await money()
 await p.touchscreen.tap(...spots[k]);await sleep(p,strategy==='rapid'?95:1030)
 const after=await money()
 if(after&&before&&after!==before)last=k
 r.steps.push(k);obs.push([before,after])
 }
 r.visible=obs
 await sleep(p,3900);r.ms=Date.now()-start;r.end=await state(p)
 if(strategy==='first'&&seed===411)await shot(p,process.env.RESUME?'blindSettled':process.env.FINISH?'blindFullEnd':'blindEnd')
 await reload(p);r.reopen=await state(p)
 return r
}
;(async()=>{
 const rows=[],c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 const reference=JSON.parse(fs.readFileSync('docs/test-evidence-4b/nativeWin.json'))
 for(const seed of (process.env.SEEDS||'411,581,733').split(',').map(Number))for(const strategy of (process.env.STRATEGIES?.split(',')||available)){
 const cached=reference.find(x=>x.seed===seed&&x.taps?.length===12)?.taps
 if(strategy==='memory'&&!cached)continue
 try{
 const r=await one(p,strategy,seed,cached)
 rows.push(r)
 console.log(seed,strategy,r.steps.length,r.end.screen,r.end.play?.slice(2,6),r.reopen.coins,r.reopen.rights)
 }catch(e){rows.push({seed,strategy,error:e.message.slice(0,105)})}
 save(process.env.OUTPUT||'blind',rows)
 }
 }finally{await c.close()}
})()
