const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-webgl']})
 try{
 const html=fs.readFileSync('demo.html','utf8').replaceAll('requestAnimationFrame(frame)','void 0')
 .replace("case 'bug':oval","default:window.absent?.add(k);break;case 'bug':oval")
 .replace("gx=riding?s.x:tx+s.pushed;","gx=riding?s.x:tx+s.pushed;window.mark?.(X(gx),Y(ty),art,W,H);")
 .replace("const current=goal();","const current=goal();if(current){const r=project(current.x,current.height,current.z+s.n*length-z);window.mark?.(r.x,r.y,current.art,W,H)}")
 .replace(/function frame\(ms *\)/,`window.audit=async()=>{
  mute=true;window.absent=new Set()
  await el('bot').onclick()
  const stage=bonus,seen={},words=new Set(),shots=[0,0,0],areas=new Set()
  let ticks=0,last='',key='',idx=0
  window.mark=(x,y,k,w,h)=>{const a=seen[key]??={art:k,views:[0,0]};if(x>0&&x<w&&y>0&&y<h+4)a.views[idx]++}
  function render(fn){
   for(const [i,[w,h]] of [[365,510],[745,250]].entries()){
    idx=i;ctx.save();ctx.setTransform(.12,0,0,.12,0,0);ctx.clearRect(0,0,w,h)
    fn(ctx,w,h);ctx.restore()
   }
  }
  while(viewing&&ticks++<2000000){
   const s=game.s
   if(bonus){
    const a=bonus.s;key='challenge '+(a.room||0)+' '+bonus.tip
    areas.add(key)
    if(key!==last||ticks%72===0){render((c,w,h)=>bonus.renderStage(c,w,h));shots[0]++}
   }else if(!s.done){
    const g=game.goal()
    key=[s.room,s.n,s.index,s.phase,game.task()[0],g?.art||g?.[2]].join('/')
    words.add(game.task()[0])
    if(g&&(key!==last||ticks%48===0)){render((c,w,h)=>(sideMode?sideView:vista)(c,game,w,h));shots[1]++}
   }
   last=key;replayTick()
  }
  for(let n=0;n<6;n++){
   const main={...game.s,trailStep:n},extra=passage(main,()=>{},()=>{})
   render((c,w,h)=>drawPassage(c,extra,main,w,h));shots[2]++
  }
  return {done:game.s.done&&stage.s.done&&game.s.lives>0,awarded:game.s.awarded,words:words.size,absent:[...absent],shots,areas:areas.size,targets:Object.keys(seen).length,hidden:Object.entries(seen).filter(([,a])=>a.views.includes(0))}
 };function frame(ms)`)
 for(let i=0;i<40;i++){if(process.argv.length>2&&!process.argv.slice(2).includes(String(i+1)))continue
 const page=await b.newPage({viewport:{width:800,height:740},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent(html.replace('new URLSearchParams(location.search)','new URLSearchParams("nivel='+i+'")'))
 const result=await page.evaluate(()=>window.audit())
 console.log(JSON.stringify({game:i+1,...result,errors}))
 assert(result.done&&result.awarded===result.words&&result.targets>0&&!result.absent.length&&!result.hidden.length&&!errors.length)
 await page.close()
 }
 }finally{await b.close()}
})()
