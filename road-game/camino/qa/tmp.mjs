import {entries} from '../courses.ts'
import {platform} from '../side.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const number=Number(process.argv[2]), course=entries[number-1], dt=1/120
const hits={},failed=[],out=[]
function at(room,index,x,y){
 const events=[],g=platform(course,1,(...v)=>events.push(v)),s=g.s
 Object.assign(s,{engaged:true,room,index,n:course.sections.slice(0,room).reduce((v,r)=>v+r.words.length,0)+index,x,y,ground:true,checkpoint:[x,y]})
 return {g,s,events}
}
for(const [room,r] of course.sections.entries()){
 for(const [index,[word,es,hint,beats]] of r.words.entries()){
  const row={word,es,hint,actions:[],wrong:[]}
  for(const [x,y,k,op,arg] of beats){
   if(op==='wrong'){
    for(const dx of [-.42,.42]){
     const {g,s,events}=at(room,index,x+dx,y)
     g.down()
     assert.equal(s.awarded,0,k)
     assert.equal(s.reported.at(-1),false,k)
     assert(events.find(a=>a[0]==='impact'),word)
    }
    row.wrong.push(k)
   }else{
    const {g,s}=at(room,index,x>4?1:r.width-1,0)
    s.phase=row.actions.length
    const old=s.phase
    g.step(dt,0)
    if(s.phase!==old||s.awarded)failed.push([word,k,'remote'])
    row.actions.push({k,op,x,y})
   }
  }
  out.push(row)
 }
 for(const [i,p] of platform(course,1,()=>{}).items[room].entries()){
  hits[p.art]=(hits[p.art]||0)+1
  for(const dx of [-.18,.18,3]){
   const {g,s,events}=at(room,0,p.x+(dx===3&&p.x>r.width-3?-3:dx),p.y+(p.art==='sackMob'?.45:0))
   s.v=-1;s.ground=false
   const item=g.items[room][i]
   if(number===8&&p.art==="shard"&&room>=2){g.step(dt,0);assert(!item.taken);s.steady=true;s.wallTime=7}
   if(number===7&&p.art==="vent"){s.clock=25.1-.29-p.x*.16;s.clean=0}
   if(number===7&&p.art==="shard"&&room===3){g.step(dt,0);assert(!item.taken);s.drained=true}
   if(number===7&&p.art==="washTile"){s.n=23;s.index=r.words.length-1;s.phase=1;s.carry="jug";g.down()}
   if(['chest','jar','ladder','lift','chain'].includes(p.art))g.down()
   else g.step(dt,0,true)
   let contacted=item.taken
   if(number===7&&p.art==="vent")contacted=s.wind>0
   if(['ladder','chain','lift'].includes(p.art))contacted=!!s.ladder
   if(p.art==='spring')contacted=s.v>10
   if(p.art==='sackMob')contacted=s.stun>0
   if(p.art==='arch'||number===4&&['dock','moon'].includes(p.art))continue
   if(p.art==='fall'){
    s.clock=4.17-.31-p.x+4.2*16;s.x=p.x+dx;s.y=p.y;s.stun=0
    g.step(dt,0);contacted=s.stun>0
   }
   if(p.art==='pad'){
    s.projectile='sackMob';s.throwX=p.x+dx;g.step(dt,0)
    contacted=item.taken
   }
   if(contacted!==(dx!==3))failed.push([room,p.art,p.x,p.y,dx])
  }
 }
}
console.log(hits,failed.filter(x=>!['portal','chair'].includes(x[1])),failed.length)
fs.writeFileSync('qa/'+String(number).padStart(2,'0')+'/words.json',JSON.stringify(out,null,2))
assert.equal(failed.length,0)
