// Written control for the memory mechanic. Read each rendered caption in
// order, wait for the pointing finger, then match the four visible images.
const {launch,visit,fixture,boot,save,sleep,reload,state,shot}=require('./core.cjs')
const {match}=require('./language.cjs')
async function play(p,r){
 await fixture(p,1,0);await boot(p,'simon',1,r.seed);await sleep(p,1600)
 r.start=await state(p);r.rounds=[]
 await p.touchscreen.tap(180,418)
 for(let i=0;i<6;i++){
 let last='',asked=[],echo=false
 for(let j=0;j<135;j++){
 const current=await p.locator('[data-ask]').allInnerTexts()
 const word=current[0]?.trim()||''
 if(word!==last&&/\p{L}/u.test(word))asked.push(word)
 last=word
 if(word.includes('👆')&&asked.length){echo=true;break}
 if(await p.locator('body[data-screen=result]').count())break
 await sleep(p,165)
 }
 if(await p.locator('body[data-screen=result]').count())break
 if(!echo)throw Error('No visible invitation to repeat')
 const snap=await p.screenshot()
 const row={heardViaCaption:asked,aims:[]};r.rounds.push(row)
 for(const word of asked){
 const ranked=await match(snap,word,[[95,397,8],[265,397,8],[95,522,8],[265,522,8]])
 row.aims.push(ranked)
 if(!ranked.length||ranked[0][0]>39||ranked[1][0]-ranked[0][0]<4)throw Error('Uncertain picture match')
 const [,x,y]=ranked[0]
 await p.touchscreen.tap(x,y);await sleep(p,930)
 }
 await sleep(p,350)
 row.report=(await state(p)).play?.slice(2,7)
 if(await p.locator('[data-solution]').isVisible())throw Error('Wrong echo')
 }
}
;(async()=>{
 const c=await launch(0,0,''),rows=[]
 try{
 const p=await visit(c.pages()[0])
 for(const seed of (process.env.SEEDS||'4129,271').split(',').map(Number)){
 const r={seed}
 try{await play(p,r)}catch(e){r.error=e.message.slice(0,134)}
 await sleep(p,2400)
 r.end=await state(p)
 if(!rows.length||r.error)await shot(p,(process.env.OUTPUT||'echo')+seed)
 await reload(p);r.coldPage=await state(p)
 rows.push(r);save(process.env.OUTPUT||'echo',rows)
 console.log(seed,r.error||'',r.end?.play,r.coldPage?.coins)
 if(r.error)break
 }
 }finally{await c.close()}
})()
