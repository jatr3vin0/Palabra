// Compare the actual scene to an identical render with just the objective removed.
// Leave markers, captions, shadows and the player in place.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader',...(process.env.FLAT?['--disable-webgl']:[])]})
 try{
 let html=fs.readFileSync('demo.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0')
 function patch(a,to){const old=html;html=html.replace(a,to);assert.notEqual(old,html,String(a))}
 patch(/if\((\w+)\.target&&([\w$]+)\("c",16768111,([^)]*)\),([\w$]+\([^)]*\)),/,'$1.target&&$2("c",16768111,$3);$4;if(window.omit&&$1.objective)continue;if(')
 patch("()=>draw(image,t)","()=>{if(!(window.omit&&b===current))draw(image,t)}")
 patch("at(X(u),Y(floor+lift+offset),riding?", "if(!window.omit||['other','wrong','falseBlock'].includes(m))at(X(u),Y(floor+lift+offset),riding?")
 patch("paint(u+2.6*(1-g.tide())","if(!window.omit)paint(u+2.6*(1-g.tide())")
 patch(/function frame\(ms *\)/,`window.pixels=async(wide)=>{
  mute=true;await el('bot').onclick()
  const stage=bonus,seen=new Map,rooms=new Set,words=new Set
  let ticks=0,tries=0,empty=[],icons=0,missing=[]
  const retest=window.retest
  const W=wide?740:390,H=wide?245:504,d=window.devicePixelRatio
  canvas.width=W*d;canvas.height=Math.ceil(H*d)
  function drawFrame(hide,fn){
   window.omit=hide
   ctx.save();ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H)
   world('begin',ctx,W,H,course.id);fn(ctx,W,H);world('flush',ctx);ctx.restore()
   return ctx.getImageData(0,0,canvas.width,canvas.height).data
  }
  function room(key,fn){
   if(retest||rooms.has(key))return
   rooms.add(key);let data=drawFrame(false,fn),c=new Set
   for(let i=0;i<data.length;i+=28)if(data[i+3])c.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4))
   if(c.size<12)empty.push(key)
  }
  function show(c,w,h){(sideMode?sideView:vista)(c,game,w,h)}
  while(viewing&&ticks++<2000000){
   const s=game.s
   if(bonus)room('challenge '+(bonus.s.room||0)+' '+bonus.tip,(c,w,h)=>bonus.renderStage(c,w,h))
   else if(!s.done){
    const g=game.goal()
    words.add(game.task()[0])
    if(g){
     const key=[s.room,s.n,s.index,s.phase,game.task()[0],g.art||g[2]].join('/')
     if(!seen.has(key)){
      const art=g.after==='redLine'?'redLine':g.art||g[2]
      el('voice').textContent=game.task()[0]
      previewObject(art)
      if(lastObject!==art||!detail.isConnected||!picture.getImageData(0,0,108,108).data.some((v,i)=>i%4===3&&v>127))missing.push(key)
      icons++
     }
     const a=seen.get(key)||{px:0,n:0,last:-1000};seen.set(key,a)
     const dist=sideMode?(s.cart&&g[3]==="railRun"?0:Math.max(Math.abs(g[1]-s.y),Math.abs(g[0]+s.pushed-s.x)-(g[3]==="throw"||g[3]==="toss"?6:0))):s.n*28+g.z-s.z
     if((!retest||retest.includes(key))&&a.px<18&&ticks-a.last>14&&(dist<5||!a.n&&ticks%55===0)&&(a.n<8||ticks-a.last>85)){
      a.last=ticks;a.n++;tries++
      const on=drawFrame(false,show),off=drawFrame(true,show)
      let count=0
      for(let j=0;j<on.length;j+=4)if(Math.abs(on[j]-off[j])+Math.abs(on[j+1]-off[j+1])+Math.abs(on[j+2]-off[j+2])>42)count++
      a.px=Math.max(count,a.px)
      if(window.evidence&&count<18&&dist<5&&a.n<10){
       ctx.putImageData(new ImageData(on,canvas.width,canvas.height),0,0)
       window.evidence[key]=[canvas.toDataURL(),s.x,s.y,g]
      }
     }
    }
   }
   replayTick()
  }
  for(let n=0;n<6;n++){
   const main={...game.s,trailStep:n},extra=passage(main,()=>{},()=>{})
   room('secret '+n,(c,w,h)=>drawPassage(c,extra,main,w,h))
  }
  return {done:game.s.done&&stage.s.done&&game.s.lives>0,awarded:game.s.awarded,words:words.size,tries,icons,missing,rooms:rooms.size,empty,targets:seen.size,low:[...seen].filter(([key,a])=>(!retest||retest.includes(key))&&a.px<18)}
 };function frame(ms)`)
 const p=await b.newPage({viewport:{width:800,height:740},deviceScaleFactor:process.env.FULL?1:.4})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.text().includes('3D rendering unavailable'))errors.push(m.text())})
 for(let i=0;i<40;i++){
  if(process.argv.length>2&&!process.argv.slice(2).includes(String(i+1)))continue
  let keys
  if(process.env.RETEST){
   let line
   for(let n=0;n<120&&!line;n++){
    line=fs.readFileSync(process.env.RETEST,'utf8').trim().split('\n')[i]
    if(!line)await new Promise(resolve=>setTimeout(resolve,2000))
   }
   const record=JSON.parse(line)
   assert(record.game===i+1)
   keys=record.low.map(x=>x[0])
   if(!keys.length)continue
  }
  await p.goto('about:blank')
  await p.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'")'))
  if(keys)await p.evaluate(keys=>window.retest=keys,keys)
  if(process.env.FULL)await p.evaluate(()=>window.evidence={})
  const result=await p.evaluate(w=>window.pixels(w),!!process.env.WIDE)
  if(process.env.FULL){
   const shots=await p.evaluate(()=>window.evidence)
   for(const [key,values] of Object.entries(shots)){
    fs.writeFileSync('/tmp/'+(i+1)+'-'+key.replaceAll('/','-')+'.png',Buffer.from(values[0].split(',')[1],'base64'))
    console.error(i+1,key,values.slice(1))
   }
  }
  console.log(JSON.stringify({game:i+1,...result,errors}))
  assert(result.done&&result.awarded===result.words&&result.icons===result.targets&&!result.missing.length&&!result.empty.length&&!errors.length)
 }
 }finally{await b.close()}
})()
