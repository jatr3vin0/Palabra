// Port 8211, static build. Freeze shuffle only for deterministic scoring.
// The input oracle is exams.json plus independent card geometry, never scene.solve.
const fs=require("node:fs"), {chromium}=require("playwright")
const exams=require("../../../src/quest/data/exams.json")
const L=__dirname+"/local/repaired/", E=L
fs.mkdirSync(L,{recursive:true})
const scores=[],issues=[]
async function run(b){
 for(const [width,height] of [[393,750],[741,323],[360,640]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
 p.on("pageerror",e=>issues.push(String(e)))
 await p.addInitScript(()=>{Math.random=()=>0.99999})
 const open=async()=>{await p.goto(process.env.QUEST_URL||'http://127.0.0.1:8211/');await p.waitForFunction(()=>window.__quest);await p.waitForTimeout(750)}
 await open()
 for(const [band,ex] of Object.entries(exams)){
 const items=ex.items, n=items.length, kinds=Object.keys(ex.floors)
 const min=items.map((it,i)=>items.slice(0,i).filter(x=>x.type===it.type).length<(ex.floors[it.type]||0))
 const add=qty=>{let extra=qty-min.filter(Boolean).length;return min.map(v=>v||extra-->0)}
 const below=add(ex.pass);below[below.lastIndexOf(true)]=false; const cases={full:items.map(()=>true),none:items.map(()=>false),pass:add(ex.pass),below}
 for(const kind of kinds)cases[kind]=items.map((x,i)=>x.type!==kind||items.slice(0,i).filter(y=>y.type===kind).length<ex.floors[kind]-1)
 for(const [name,mask] of Object.entries(cases)){
 const tag=band+'-'+width+'-'+name
 await p.evaluate(id=>{const q=__quest;q.closeAll();const s=q.save();s.exams=[];s.examResults={};s.examDrafts={};q.play(id,q.words.slice(0,40))/* always a first sitting: later ones ask the parallel form, see scripts/inspect/learning/forms.mjs */},"examen_"+band.toLowerCase())
 await p.waitForFunction(()=>__quest.scene()?.dbg && document.body.dataset.screen==='play')
 await p.waitForTimeout(400)
 await p.evaluate(()=>{let c=__quest.session(),f=c.finish.bind(c);window.result=null;c.finish=win=>{window.result=win;f(win)}})
 const visual=process.env.CAPTURE==="1"&&name==="full"
 const data=await p.evaluate(async({items,mask,visual,width})=>{
  const s=__quest.scene(),wide=width>400,images=[],observed=[],seen=[]
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
  const shot=async()=>{await frame();images.push(__quest.engine.canvas.toDataURL('image/jpeg',.86).split(',')[1])}
  for(let i=0;i<items.length;i++){
    const it=items[i],opts=it.choices||it.options,n=opts.length,h0=wide?(424-(n-1)*12)/n:n===4?88:104
    // From A2 on the wrong buttons are drawn anew for every sitting (exam form, 29 Dec 2026): read what is printed on them, as a child does. Where a button shows a picture, the order of the bank counts.
    const canvas=__quest.engine.canvas,g=canvas.getContext('2d'),print=g.fillText,read=opts.map(()=>[])
    g.fillText=function(s,x,y,...a){const m=g.getTransform().transformPoint(new DOMPoint(x,y)),Y=m.y*1000/canvas.height,y0=wide?Y/1.676+47-210:Y-575,b=Math.floor(y0/(h0+(wide?12:11)));if(y0>=0&&read[b]&&(!wide||m.x>canvas.width*.52))read[b].push(String(s));return print.call(g,s,x,y,...a)}
    g.resetTransform();s.draw(g);delete g.fillText
    const plain=v=>v.normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase(),want=plain(it.meanings?it.meanings[opts.indexOf(it.answer||it.es)]:it.answer||it.es),shown=read.map(r=>plain(r.join(' ')))
    if(shown.some(Boolean)&&!shown.includes(want))seen.push([i+1,want,shown])
    const k=shown.includes(want)?shown.findIndex(v=>(v===want)===mask[i]):opts.findIndex(v=>(v===(it.answer||it.es))===mask[i])
    if(s.dbg().i!==i||k<0)throw Error(JSON.stringify([i,s.dbg(),k]))
    if(visual)await shot()
    const h=wide?(424-(n-1)*12)/n:n===4?88:104
    s.down({x:wide?540:360,y:(wide?210:575)+k*(h+(wide?12:11))+h/2})
    observed.push(s.dbg().total)
    for(let j=0;j<150&&s.dbg().i===i&&!s.dbg().report;j++)s.update(.05)
  }
  const end=s.dbg();for(let i=0;i<35;i++)s.update(.05)
  if(visual)await shot()
  for(let i=0;i<240&&window.result===null;i++)s.update(.05)
  return {images,observed,end,seen,result:window.result??(__quest.session()?.over?__quest.session().endWin:null)}
 },{items,mask,visual,width})
 data.images.forEach((im,i)=>fs.writeFileSync(L+tag+'-'+(i+1)+'.jpg',Buffer.from(im,'base64')))
 let sum=0
 const mismatches=data.observed.flatMap((x,i)=>x===(sum+=+mask[i])?[]:[i+1])
 const win=sum>=ex.pass&&kinds.every(k=>(data.end.got[k]||0)>=ex.floors[k])
 if(mismatches.length||data.result!==win||!data.end.report||issues.length)throw Error(JSON.stringify([tag,data.end,win,data.result,mismatches,issues,data.seen.slice(0,3)]))
 scores.push({tag,expected:sum,mismatches,...data.end,result:data.result})
 console.log(tag,sum,data.end.total,data.result,mismatches.length,process.env.TALK?JSON.stringify(data.seen.slice(0,3)):"")
 fs.writeFileSync(E+"scores.json",JSON.stringify({scores,issues},null,1))
 await p.waitForTimeout(130)
 }
 }
 await p.close()
 }
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME || undefined,args:['--no-sandbox']});try{await run(b)}finally{await b.close()}})()
