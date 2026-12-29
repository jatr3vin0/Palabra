// Diagnostic scene sweep, actual game draw at normal speed, native taps.
// Deliberately blind to all labels. Images are reviewed afterwards.
// No score edits, no hidden solution access, no assumption that a tap must win.
const {launch,visit,fixture,save,shot,sleep,boot,state,reload,dir}=require('./core.cjs')
const {touch}=require('./observe.cjs')
const sharp=require('sharp')
const games=['invasores','aventura','carrera','laberinto','empuja','bloques','deletrea','parejas','frases','conecta','bandejas','simon']
const positions=[[66,375],[160,194],[69,222],[31,375],[117,589],[90,466],[66,405],[68,196],[92,436],[59,323],[90,373],[96,395]]
async function run(){
 const c=await launch(0,0,''),rows=[],images=[]
 try{
 const p=c.pages()[0]
 try{await visit(p)}catch(e){
 // Only extend the wait for initialization. visit has already compared the bundle.
 if(!e.message.includes('waitForFunction: Timeout'))throw e
 await p.waitForFunction(()=>window.__quest,null,{timeout:18000})
 console.log('Extended startup required')
 }
 let at
 p.on('pageerror',e=>{if(at)at.issue=e.message.slice(0,118)})
 for(const level of [5,10])for(const [index,g] of games.entries()){
 const seed=level===5?2399:4001,r={g,seed,level};at=r
 try{
 await fixture(p,1,0)
 await boot(p,g,level,seed)
 await sleep(p,1520)
 r.before=await state(p)
 const img=await p.screenshot()
 images.push({input:await sharp(img).resize(135,240).png().toBuffer(),left:(rows.length%6)*135,top:Math.floor(rows.length/6)*240})
 // Fixed first object then one more rapid tap there. Review the photo for
 // actual coordinates. Position may be empty if the level changed layout.
 r.pos=positions[index]
 await p.touchscreen.tap(...r.pos);await p.touchscreen.tap(...r.pos)
 await sleep(p,840);r.pressed=await state(p)
 const btn=p.locator('[aria-label=Pista]')
 if(await btn.isVisible()&&await btn.isEnabled())r.bulb=await touch(p,'[aria-label=Pista]')
 await sleep(p,1900)
 r.end=await state(p)
 if(r.end.play?.[1]!==level&&r.end.screen==='play')r.levelMismatch=true
 await reload(p);r.after=await state(p)
 }catch(e){r.error=e.message.slice(0,135);await reload(p)}
 rows.push(r);save('depth',rows)
 console.log(g,level,r.error||'',r.end?.play?.slice(1,6))
 if(rows.filter(x=>x.error).length>=3)break
 }
 await sharp({create:{width:810,height:960,channels:3,background:'#eee'}}).composite(images).webp().toFile(dir+'depth.webp')
 }finally{await c.close()}
}
run()
