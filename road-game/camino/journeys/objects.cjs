// Regression for missing solid geometry on the first main path after the shadow pass.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 for(const viewport of [{width:393,height:668},{width:740,height:360}]){
 const p=await b.newPage({viewport,deviceScaleFactor:2,hasTouch:true,isMobile:true})
 const errors=[]
 p.on('console',m=>{if(m.text().includes('3D rendering unavailable'))errors.push(m.text())})
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent(fs.readFileSync('Camino.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0').replace(/function frame\(ms *\)/,`window.look=(n,phase,d)=>{
  Object.assign(game.s,{n,phase,x:0,clock:1,carry:phase?"paint":""})
  game.s.z=n*28+game.goal().z-d;bonus=null;travelled.add(game.s)
  lastPaint="";prev=performance.now();frame(prev)
  const top=header.getBoundingClientRect().bottom+4,bottom=el("pad").getBoundingClientRect().top-6
  const height=bottom-top
  const count=[0,0,0]
  // Only the road between the header and controls. Ignore the thumbnail.
  const width=canvas.width
  const data=ctx.getImageData(0,2*(top+.38*height),width,.78*height).data
  for(let i=0;i<data.length;i+=4){
   const u=(i/4%width)/width,r=data[i],g=data[i+1],blue=data[i+2]
   if((n===1&&phase?u>.35&&u<.65:u>.52&&u<.84)&&r>125&&r>g*2.2&&blue<r*.7)count[0]++
   if(u>.15&&u<.49&&blue>135&&blue>r*1.75&&blue>g*1.4)count[1]++
   if(Math.abs(u-.5)<.09&&r<45&&g>55&&blue>50&&g>r*1.8)count[2]++
  }
  return [count,lastObject,detail.isConnected]
 };function frame(ms)`))
 await p.locator('#start').tap();await p.locator('#skipHelp').tap()
 for(const [n,i,d,key] of [[1,0,3,'redDye'],[1,1,3,'redLine'],[2,0,2,'wave']]){
  const [counts,icon,present]=await p.evaluate(args=>look(...args),[n,i,d])
  console.log(viewport.width,key,counts)
  await p.screenshot({path:'/tmp/'+key+viewport.width+'.png'})
  assert.equal(icon,key);assert(present)
  if(n===1){assert(counts[0]>100);if(!i)assert(counts[1]>100)}
  else assert(counts[2]>40)
 }
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{await b.close()}
})()
