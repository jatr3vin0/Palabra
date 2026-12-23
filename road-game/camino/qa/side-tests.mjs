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
   if(op==='other'){const {g,s}=at(room,index,x,y);g.down();assert.equal(s.carry,k);assert.equal(s.phase,1);continue}
   if(op==='falseBlock'){for(const dx of [-.42,.42]){const {g,s,events}=at(room,index,x+dx,y+.8);s.ground=false;s.v=5;g.step(dt,0);assert(!s.awarded);assert(events.some(([k])=>k==='impact'),word)}row.wrong.push(k);continue}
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
    if(number===14&&op==='sneak')s.ghost=9
    if(number===8&&op==='rush')s.wallTime=5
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
   if(number===37&&['hammock','highVine'].includes(p.art))s.ground=true
   if(number===32&&p.art==='ice'){s.ground=true;g.step(dt,0);assert.equal(s.frozen,p.y%6===0);g.step(dt,0,true);assert(!s.frozen);continue}
   if(number===32&&p.art==='snowRoll'){s.ground=true;s.clock=(Math.PI*60+Math.PI/2-p.x*.24)/2.25-dt;g.step(dt,0);assert.equal(s.stun>0,dx!==3);continue}
   if(number===34&&p.art==='lanternWay'){g.down();assert.equal(s.wallTime>0,dx!==3);g.down();assert.equal(s.x===p.opt,dx!==3);continue}
   if(number===31&&p.art==='patrol'){s.promise=true;s.enemyTime=(Math.PI*60-p.x)/1.3-dt;g.step(dt,0);assert.equal(s.stun>0,dx!==3);continue}
   if(number===31&&p.art==='restKey'){g.down();assert.equal(s.promise,dx!==3);continue}
   if(number===31&&p.art==='lock'){assert(r.words.some(w=>w[3].some(b=>b[0]===p.x&&b[3]==='keyGate')));continue}
   if(number===29&&p.art==='stairs'){g.down();assert.equal(s.y===0,dx!==3);if(dx!==3){g.down();assert.equal(s.y,3)}continue}
   if(number===29&&p.art==='dock'){s.steady=true;g.down();assert.equal(s.x===(room===4?25:p.x===45?91:45),dx!==3);continue}
   if(number===29&&p.art==='mill'){assert(r.words.some(w=>w[3].some(b=>b[3]==='balance'&&b[0]===p.x)));continue}
   if(number===26){
    const close=dx!==3
    if(p.art==='stairs'){g.down();assert.equal(s.y===6,close);if(close){g.down();assert.equal(s.y,0)}continue}
    if(p.art==='portalV'){s.steady=true;g.down();assert.equal(Math.abs(s.x-p.x)>5,close);continue}
    if(p.art==='heartShop'||p.art==='fountain'){s.coins=10;g.down();assert.equal(!!item.taken,close);continue}
    if(['jet','awning'].includes(p.art)){s.clock=(Math.PI*60-p.x*.24)/2.25;s.ground=true;s.v=0;if(p.art==='jet')g.step(dt,0);else g.down();assert.equal(s.v>10,close);continue}
   }
   if(number===23&&p.art==='stairs'){g.down();assert.equal(s.y===3,dx!==3);if(dx!==3){g.down();assert.equal(s.y,0)}continue}
   if(number===23&&p.art==='platter'){s.clock=(Math.PI*60+Math.PI/2-p.x*.24)/2.25-dt;s.ground=true;s.v=0;g.step(dt,0);assert.equal(s.halt>0,dx!==3,JSON.stringify([p,dx]));continue}
   if([19,23,40].includes(number)&&p.art==='cage'){
    s.clock=(p.x===64?.5:1.5)*Math.PI/1.8
    g.down();assert.equal(!!s.ladder,dx!==3);continue
   }
   if(number===19&&p.art==='stopper'){g.down();assert.equal(s.stopper,dx!==3);continue}
   if(number===15&&room===1)s.index=1
   if(number===15&&room===2)s.index=1
   if(number===15&&['rail','signal'].includes(p.art)){assert(r.words.some(w=>w[3].some(b=>b[3]===(p.art==='rail'?'railRun':'traffic'))));continue}
   if(number===13&&p.art==='coin'&&room===4)s.index=1
   if(number===25&&p.art==='coin'&&room===0)s.index=1
   if(number===25&&p.art==='pad'){assert(r.words.some(w=>w[3].some(b=>b[3]==='push'&&b[4]===p.x)));continue}
   if(number===25&&p.art==='burrow'){g.down();assert.equal(s.x===p.opt,dx!==3);continue}
   if(number===14&&p.art==='burrow'){s.index=2;g.down();assert.equal(s.x===p.opt,dx!==3);continue}
   if(p.art==='pendulum'){s.clock=(Math.PI*60-p.x-.09)/1.85-dt;g.step(dt,0,false);assert.equal(s.stun>0,dx!==3);continue}
   if(number===13&&p.art==='cross'){assert(r.words.some(w=>w[3].some(b=>b[0]===p.x&&b[3]==='release')));continue}
   if(number===13&&p.art==='hidden')s.burden=false
   if(number===11&&p.art==="rake"){s.clock=(Math.PI*60-p.x-.12)/1.65;s.halt=0;s.stun=0}
   if(number===10&&p.art==='dock'){s.water=3;g.down();assert.equal(s.notice==='Bucea · salta para subir',dx!==3);continue}
   if(number===9&&p.art==="burner"){s.clock=19.9-.28-p.x*.09;s.clean=0}
   if(number===9&&p.art==="shard"&&room===2){g.step(dt,0);assert(!item.taken);s.jam=true}
   if(number===8&&p.art==='coin'&&room===2)s.index=1
   if(number===8&&p.art==='portal'){g.down();if(s.red!==(dx!==3))failed.push([room,p.x,dx,s.phase,s.awarded]);continue}
   if(number===8&&p.art==='chair'){assert(r.words.some(w=>w[3].some(([x,y,k])=>x===p.x&&y===p.y&&k==='chair')));continue}
   if(number===8&&p.art==="shard"&&room>=2){g.step(dt,0);assert(!item.taken);s.steady=true;s.wallTime=7}
   if(number===7&&p.art==="vent"){s.clock=25.1-.29-p.x*.16;s.clean=0}
   if(number===7&&p.art==="shard"&&room===3){g.step(dt,0);assert(!item.taken);s.drained=true}
   if(number===7&&p.art==="washTile"){s.n=23;s.index=r.words.length-1;s.phase=1;s.carry="jug";g.down()}
   if(['chest','jar','ladder','lift','chain'].includes(p.art))g.down()
   else g.step(dt,0,true)
   let contacted=item.taken
   if(number===37&&['hammock','highVine'].includes(p.art)){
    contacted=s.sag>0
    if(contacted){if(dx>0)g.jump();for(let j=0;j<40&&s.sag>0;j++)g.step(dt,0);assert(dx>0?s.v>18:s.v>12&&s.v<14)}
   }
   if([16,29].includes(number)&&p.art==="thorn")contacted=s.stun>0
   if(number===11&&p.art==="rake")contacted=s.stun>0
   if(number===9&&p.art==="burner")contacted=s.wind>0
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
console.log(hits,failed.slice(0,15),failed.length)
fs.writeFileSync('qa/'+String(number).padStart(2,'0')+'/words.json',JSON.stringify(out,null,2))
assert.equal(failed.length,0)
