const {visit,launch,fixture,size,open,out}=require('./live.cjs')
const fs=require('node:fs'),z=require('node:zlib')
// Seed 4501 retains the first run, including its title-screen targeting weakness.
const seed=Number(process.argv[2]||4501),limit=Number(process.argv[3]||2000)
let state=seed
const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rnd()*a.length)]
const refine=seed!==4501
const hist=[],seen=new Map(),errors=[],states=new Set(),edges=new Set()
function save(){
 const name=out+'wander'+seed
 fs.writeFileSync(name+'.json',JSON.stringify({seed,steps:hist.length,states:[...states],edges:edges.size,targets:seen.size,errors}))
 fs.writeFileSync(name+'.gz',z.gzipSync(JSON.stringify(hist)))
}
async function snapshot(p){
 return p.evaluate(refine=>{
 const controls=[]
 for(const [i,b] of [...document.querySelectorAll('button,[role=button],canvas')].entries()){
 const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
 if(b.disabled||!b.contains(document.elementFromPoint(x,y))||!r.width||getComputedStyle(b).opacity==='0')continue
 const label=b.ariaLabel||b.innerText||b.tagName
 if(/install|delete|borrar|backup|pin|export|import|share|compartir|reset/i.test(label))continue
 controls.push({i,x:Math.round(x),y:Math.round(y),w:r.width,h:r.height,canvas:b.tagName==='CANVAS',start:refine?(b.matches('.pal-start .pal-next')||b.querySelector('.meet-hand')!==null||b.dataset.pilgrim==='boy'&&!document.querySelector('.pal-start .pal-next')):/start the road|i am a boy/i.test(label)})
 }
 return [[document.body.dataset.screen,...[...document.querySelectorAll('[data-meet],[data-stage],[data-page]')].map(x=>refine&&x.dataset.journey||x.dataset.meet||x.dataset.stage||x.dataset.page)].filter(Boolean).join('/'),controls]
 },refine)
}
;(async()=>{
 for(let batch=0;hist.length<limit&&batch<32;batch++){
 const i=batch%4,c=await launch(0,i,'')
 try{
 const p=await visit(c.pages()[0])
 p.on('pageerror',e=>errors.push([hist.length,e.message.slice(0,90)]))
 const at=[-1,1,2,3,1,2,3,19,40,1][batch%10]
 if(at>=0)await fixture(p,at,40)
 const cd=await c.newCDPSession(p)
 let prev='',last,stuck=0,wide=i===3,prior=null
 for(let n=0;n<110&&hist.length<limit;n++){
 if(at>=0&&n%22===0){
 const menu=pick(['bakery','world','shop','teach','settings','missions','album','picker','camino','league'])
 await open(p,menu);prior=menu;last=null;prev=''
 }
 const [s,a]=await snapshot(p)
 states.add(s)
 if(prev)edges.add(prev+'>'+s)
 stuck=prev===s?stuck+1:0;prev=s
 if(!a.length){await p.waitForTimeout(300);if(stuck>6)break;continue}
 if(refine&&stuck>=7&&at>=0){prior=pick(['world','bakery','shop','picker','settings','album','league','teach']);await open(p,prior);stuck=0;last=null;prev='';continue}
 const key=b=>[s,wide,b.i].join('|')
 const fresh=a.filter(b=>!seen.has(key(b)))
 let b=a.find(b=>b.start)||pick(fresh.length?fresh:a)
 if(batch%5===1&&last&&n%3&&a.some(x=>x.i===last.i))b=a.find(x=>x.i===last.i)
 let {x,y}=b,action='tap'
 const v=refine&&b.start ? 0.6 : rnd()
 if(refine&&v>=.32&&v<.38){action='hold';await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.waitForTimeout(230);await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:1,y:1}]});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else if(v<.09||stuck>10){action='turn';wide=!wide;await p.setViewportSize(size(wide?3:i%3));stuck=0}
 else {
 if(v<.15&&last){action='old';x=last.x;y=last.y}
 else if(v<.23){action='edge';x+=Math.floor(b.w*.45)}
 else if(v<.26){action='corner';x=2;y=2}
 else if(b.canvas){x+=Math.floor((rnd()-.5)*b.w*.86);y+=Math.floor((rnd()-.5)*b.h*.86)}
 else if(v<.32&&a.length>1){action='two';const other=pick(a.filter(t=>t!==b))
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y},{x:other.x,y:other.y}]})
 await p.waitForTimeout(90);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 if(action!=='two')await p.touchscreen.tap(x,y)
 last=b;seen.set(key(b),1+(seen.get(key(b))||0))
 }
 hist.push([batch,n,at,prior,s,action,b.i,x,y]);prior=null
 await p.waitForTimeout(batch%5===4?245:n%13?45:510)
 }
 console.log(batch,hist.length,states.size,edges.size,seen.size,errors.length)
 }catch(e){errors.push([hist.length,e.message.slice(0,90)])}finally{save();await c.close()}
 }
})()
