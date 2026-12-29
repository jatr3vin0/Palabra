const {launch,visit,fixture,sleep,boot,size}=require('../second/core.cjs')
const {spots}=require('../cue.cjs')
const sharp=require('sharp')
;(async()=>{
 const c=await launch(0,0,'')
 try{
 const p=await visit(c.pages()[0])
 async function pair(key){
 for(const i of [0,3]){
 await p.setViewportSize(size(i));await sleep(p,940)
 await sharp(await p.screenshot()).resize({height:350,width:510,fit:'inside'}).webp().toFile('/tmp/4b-'+process.argv[2]+key+i+'.webp')
 }
 await p.setViewportSize(size(0));await sleep(p,660)
 }
 await fixture(p,0,0);await sleep(p,550);await p.touchscreen.tap(249,455);await pair('map')
 await fixture(p,1,0);await boot(p,'bandejas',1,4129);await sleep(p,1700)
 await p.touchscreen.tap(...spots[1]);const s=p.locator('[data-solution]');await s.waitFor();await s.waitFor({state:'hidden',timeout:12000});await sleep(p,2300)
 await pair('ask')
 }finally{await c.close()}
})()
