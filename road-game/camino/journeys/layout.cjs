const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 const html=fs.readFileSync('Camino.html','utf8')
 try{
 for(let i=0;i<40;i++){
 const p=await b.newPage({viewport:{width:393,height:668},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.text().includes('3D rendering unavailable'))errors.push(m.text())})
 await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'&reto=1")')
 .replaceAll('requestAnimationFrame(frame)','void 0')
 .replace(/function frame\(ms *\)/,'window.frameTest=()=>{prev=performance.now()-24;frame(performance.now());return [active,!!bonus,header.getBoundingClientRect().bottom,el("pad").getBoundingClientRect().top]};function frame(ms)'))
 const test=await p.evaluate(()=>{
 const click=id=>document.getElementById(id).click()
 click('start');click('skipHelp')
 for(let j=0;j<4;j++)window.dispatchEvent(new Event('blur'))
 function buttons(){
  for(const id of ['jumpKey','pause','detour','go','thumb','feed','action']){
   const el=id==='action'?document.querySelector('#pad [data-key=ArrowDown]'):document.getElementById(id)
   const r=el.getBoundingClientRect()
   if(!r.width)continue
   if(r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Blocked control '+id)
  }
 }
 window.buttons=buttons
 const a=frameTest();buttons()
 click('pause')
 click('world');const close=document.getElementById('closeAtlas');close.scrollIntoView({block:'center'});const rect=close.getBoundingClientRect();if(!close.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))throw Error('Map blocked');click('closeAtlas')
 const paused=!document.getElementById('panel').hidden
 click('start');click('detour')
 const b=frameTest();buttons()
 return [a,paused,b]
 })
 const [a,pause,r]=test
 assert(a[0]&&a[1]&&pause&&r[0]&&!r[1]&&a[3]-a[2]>370&&r[3]-r[2]>370,JSON.stringify([i,test]))
 await p.setViewportSize({width:668,height:393})
 const wide=await p.evaluate(()=>{window.dispatchEvent(new Event('resize'));const f=frameTest();buttons();return f})
 assert(wide[0]&&wide[3]-wide[2]>180,JSON.stringify([i,wide]))
 assert.deepEqual(errors,[])
 console.log(i+1,a[3]-a[2],r[3]-r[2],wide[3]-wide[2])
 await p.close()
 }
 }finally{await b.close()}
})()
