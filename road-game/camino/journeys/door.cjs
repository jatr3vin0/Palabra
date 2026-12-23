const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const html=fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.check=(op)=>{
 if(!op){el('start').click();el('skipHelp').click();mute=true}
 const s=game.s
 for(let j=0;j<(op?.steps||0);j++)game.step(1/120,op.axis)
 if(op?.effect)for(const b of bursts)b.elapsed=op.effect-65
 acc=-1;frame(performance.now());acc=0
 return [el('voice').innerText,s.x,s.z,s.awarded,bursts.at(-1)?.title,s.origin]
 };function frame(ms)`)
 await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://test.local/?nivel=0')
 async function shot(id,op){const r=await p.evaluate(a=>check(a),op);console.log(id,r);await p.screenshot({path:'/tmp/door'+id+'.png'});return r}
 const start=await shot(0)
 assert(start[0].includes('Entra en la casa'))
 const wall=await shot(1,{steps:430,axis:0,effect:220})
 assert(wall[2]<16&&!wall[3])
 const right=await shot(2,{steps:60,axis:1,effect:270})
 assert(right[2]<16&&!right[3])
 const enter=await shot(3,{steps:124,axis:-1,effect:445})
 assert.equal(enter[3],1)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
