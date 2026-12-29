// Diagnostic grading only. The recap key is deliberately read for controlled
// matched wrong/right interventions. Never used for the language-blind runs.
const {launch,visit,fixture,reload,boot,save,shot,sleep,state}=require('./core.cjs')
const {spots}=require('../cue.cjs')
const fs=require('fs')
async function arm(p){
 await fixture(p,1,0);await sleep(p,900)
 const words=await p.evaluate(()=>__quest.words.filter(w=>['derecha','izquierda','sol','casa'].includes(w.es)).map(w=>w.id))
 if(words.length!==4)throw Error(String(words.length)+' eligible')
 await p.addInitScript(words=>{
 const a=sessionStorage.scenario
 if(!a)return
 delete sessionStorage.scenario
 const {age,h}=JSON.parse(a),last=Date.now()-age*86400000
 const k='palabra.quest.engage.v1',key='palabra.quest.mastery.v1',e=JSON.parse(localStorage[k]),m={}
 e.words={};e.hist={};e.weekMastered={week:'',ids:[]}
 for(const id of words){
 m[id]={box:4,right:6,wrong:0,due:last+86400000,last,lapses:0,streak:6,challenge:true,firstGame:'simon',firstDay:last,otherDay:true,otherGame:true,ear:true}
 e.words[id]=h==='known'?{e:4,c:4,m:0,g:['simon'],h:'1111',lc:last,ret:0,r14:0,pk:2,col:1}:{e:5,c:5,m:0,g:['simon','conecta'],h:'11111',lc:last,ret:1,r14:0,pk:3,col:1}
 }
 localStorage[key]=JSON.stringify(m);localStorage[k]=JSON.stringify(e)
 localStorage.removeItem('familia.best1') // joined with worker 4: a progress that has become smaller is taken for a loss and the full copy comes back. Here the smaller one is meant
 },words)
}
async function totals(p){
 return p.evaluate(()=>{
 const m=Object.values(JSON.parse(localStorage['palabra.quest.mastery.v1'])),e=JSON.parse(localStorage['palabra.quest.engage.v1']),w=Object.values(e.words)
 return {count:m.length,rights:m.reduce((n,v)=>n+v.right,0),wrongs:m.reduce((n,v)=>n+v.wrong,0),boxes:m.map(v=>v.box),refresh:m.map(v=>v.refresh||'-'),known:w.filter(x=>x.pk>=3).length,mastered:w.filter(x=>x.pk>=4).length,accepted:w.reduce((n,v)=>n+v.c,0),miss:w.reduce((n,v)=>n+v.m,0),points:Object.values(e.hist).reduce((a,b)=>a+b,0),week:e.weekMastered.ids.length}
 })
}
async function one(p,row){
 const {age,h,seed,early}=row
 await p.evaluate(r=>sessionStorage.scenario=JSON.stringify(r),row);await reload(p)
 row.start=await totals(p);await boot(p,'bandejas',1,seed,'launch')
 await p.waitForSelector('[data-meet]',{timeout:6000})
 await sleep(p,800)
 row.first=await p.locator('[data-meet]').first().getAttribute('data-meet')
 row.cards=await p.locator('[data-match]').count()
 if(row.first!=='recap')throw Error('unexpected '+row.first)
 if(seed===411&&early)await shot(p,'monthFirst')
 for(let j=0;j<4;j++){
 await p.waitForFunction(j=>document.querySelector('[data-meet=recap]')?.dataset.step===String(j),j,{timeout:12000})
 await sleep(p,1200)
 const pick=await p.evaluate(wrong=>{
 const now=document.querySelector('[data-meet=recap]').dataset.now
 return [...document.querySelectorAll('[data-match]')].findIndex(a=>(a.dataset.match!==now)===wrong)
 },!!early)
 if(pick<0)throw Error('no option')
 await p.locator('[data-match]').nth(pick).tap()
 if(early){
 await sleep(p,1750);row.after=await totals(p)
 if(seed===411)await shot(p,'monthGraded')
 await reload(p);row.coldPage=await totals(p);return
 }
 }
 await p.waitForFunction(()=>document.body.dataset.screen==='play'&&__quest.ready(),null,{timeout:14000})
 await sleep(p,1450);row.review=await totals(p)
 if(!row.plan){
 await require('sharp')(await p.screenshot()).webp().toFile('/tmp/p2-recap-'+seed+'.webp');return
 }
 await p.touchscreen.tap(...spots[row.plan[0]])
 await sleep(p,1300)
 row.game=(await state(p)).play
 row.after=await totals(p)
 if(seed===411)await shot(p,'month-'+row.plan[1])
 await reload(p);row.coldPage=await totals(p)
}
module.exports={arm,totals,one}
if(require.main===module)(async()=>{
 const rows=[],plans=JSON.parse(process.env.PLANS||'{}')
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0]);await arm(p)
 for(const seed of [411,581,733]){
 for(const variant of Object.keys(plans).length?['hit','miss']:['early','preview']){
 const r={age:30,h:'mastered',seed,early:variant==='early'}
 if(plans[seed]!=null)r.plan=[(plans[seed]+Number(variant==='miss'))%3,variant]
 try{await one(p,r)}catch(e){r.error=e.message.slice(0,155);await p.screenshot({path:'/tmp/p2-recap-error.png'})}
 rows.push(r);console.log(JSON.stringify(r))
 save(r.plan?'recap':'month',rows)
 if(rows.filter(x=>x.error).length>=2)return
 }
 }
 }finally{await c.close()}
})()
