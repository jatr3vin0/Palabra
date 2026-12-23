const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:390,height:740},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const html=fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.cross=(i)=>{
 if(!i){el('start').click();el('skipHelp').click();mute=true;game.s.z=26;game.s.coins=5}
 if(i===1){game.s.n=1;game.s.z=28}
 if(i===11)el('detour').click()
 acc=-1;frame(1000+65*i);acc=0
 return [game.s.coins,game.s.lives,game.s.n,!!bonus,dissolve?.age??-1,bursts.at(-1)?.kind]
 };function frame(ms)`)
 await p.route('http://test.local/**',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('http://test.local/?nivel=0')
 for(let i=0;i<=20;i++){
 const state=await p.evaluate(v=>cross(v),i)
 console.log(i,state)
 assert.deepEqual(state.slice(0,4),[5,3,Number(i>0),i>0&&i<11])
 if(i===1)assert.equal(state[5],'arrival')
 if([1,11].includes(i))assert.equal(state[4],0)
 if([10,20].includes(i))assert.equal(state[4],-1)
 if([0,1,4,10,20].includes(i))await p.screenshot({path:'/tmp/cross'+i+'.png'})
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
