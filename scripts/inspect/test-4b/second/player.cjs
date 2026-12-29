// Interactive rendered player. No key or scene internals are read for aim.
// From the repo root run in a terminal. View /tmp/p2-board.webp after each action.
// "game level seed" enters a diagnostic scene, "x y [hold ms]" taps, w waits,
// h uses a visible hint. Join gestures with commas. "end" reloads, "q" quits.
// "replay file index" uses a saved trial without overwriting the input.
const {launch,visit,fixture,boot,save,sleep,state,shot,reload,open,dir}=require('./core.cjs')
const {equip}=require('./light.cjs')
const {reach,touch}=require('./observe.cjs')
const sharp=require('sharp'),readline=require('node:readline/promises'),fs=require('fs')
async function finger(s,p,x,y,duration=0,x2=x,y2=y){
 if(!duration)return p.touchscreen.tap(x,y)
 const send=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints})
 await send('touchStart',[{x,y}])
 if(x2!==x||y2!==y){
 for(let n=1;n<=6;n++){await sleep(p,duration/6);await send('touchMove',[{x:x+(x2-x)*n/6,y:y+(y2-y)*n/6}])}
 }else await sleep(p,duration)
 await send('touchEnd',[])
}
async function act(p,s,line){
 for(const a of line.split(',')){
 const [key,...parts]=a.trim().split(/ +/),args=parts.map(Number)
 if(key==='h'){
 const l='[aria-label=Pista]'
 if(await reach(p,l)&&await p.locator(l).isEnabled())await touch(p,l)
 }else if(key==='w')await sleep(p,args[0])
 else if(key==='turn')await p.setViewportSize({width:args[0],height:args[1]})
 else if(key==='back')await p.goBack()
 else if(key==='tap')await p.locator(parts.join(' ')).first().tap()
 else if(key==='shot')await shot(p,parts[0])
 else if(Number.isFinite(Number(key)))await finger(s,p,Number(key),...args)
 else throw Error('unrecognized input')
 }
}
async function compact(p){
 const r=await state(p)
 return [r.screen,r.play?.slice(2,10),r.rights,r.misses,r.learn,r.points,r.coins,r.stars,r.stops]
}
async function start(p,r){
 await fixture(p,1,0)
 if(r.power)await equip(p)
 await boot(p,r.game,r.level,r.seed)
 await sleep(p,1210)
 r.start=await compact(p);r.steps=[]
}
module.exports={finger,act,compact,start}
if(require.main===module)(async()=>{
 const rows=[],out=process.env.OUTPUT||'boardsLive',c=await launch(0,0,'')
 const io=readline.createInterface({input:process.stdin,output:process.stdout})
 try{
 const p=await visit(c.pages()[0]),s=await c.newCDPSession(p)
 let r,last=0
 async function finish(){
 if(!r)return
 r.end=await compact(p)
 await reload(p);r.reopen=await compact(p);if(r.reopen[0]==='play')r.incomplete=true
 r=null;save(out,rows)
 }
 for(;;){
 const v=await io.question('> '),[id,l,seed,power]=v.split(' ')
 try{
 if(id==='q'){await finish();break}
 if(id==='end'){await finish();continue}
 if(id==='replay'){
 await finish()
 const z=JSON.parse(fs.readFileSync(dir+l+'.json'))[Number(seed)]
 r={game:z.game,level:z.level,seed:z.seed,power:z.power};rows.push(r);await start(p,r)
 for(const step of z.steps){
 await sleep(p,step[0]);await act(p,s,step[1]);await sleep(p,570)
 r.steps.push([step[0],step[1],await compact(p)])
 }
 }else if(/^[a-z_]+$/.test(id)&&l&&id!=='w'&&id!=='shot'&&id!=='tap'&&id!=='turn'){
 await finish()
 r={game:id,level:Number(l),seed:Number(seed||4129),power:!!power};rows.push(r)
 await start(p,r)
 }else{
 const dt=Date.now()-last
 await act(p,s,v);await sleep(p,570)
 r.steps.push([dt,v,await compact(p)])
 }
 save(out,rows)
 await sharp(await p.screenshot()).webp({quality:93}).toFile('/tmp/p2-board.webp')
 last=Date.now()
 console.log('frame ready')
 }catch(e){console.log(e.message.slice(0,135))}
 }
 }finally{io.close();await c.close()}
})()
