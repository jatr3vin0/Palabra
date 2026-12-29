// Additional adversarial inputs around live moving obstacles, ledges and rescue.
// Insert the fault schedule only into our own simulation loop, without changing the engine.
const fs=require('fs'),prefix=__dirname+'/.work/'
const source=fs.readFileSync(__dirname+'/stress.cjs','utf8')
const setup=source.slice(0,source.indexOf('const out=[]'))
function challenge(){
 const g=d.game
 if(g.footing){
  const objects=g.items[s.room]||[],rock=objects.find(p=>p.art==='fall'&&!p.taken&&Math.abs(p.x-s.x)<.45&&g.fallY(p)>s.y+.5)
  const begin=(mode,key,n)=>{
   if(count||before.has(key))return
   before.add(key);active=mode;count=n
   evidence.push([f,s.room,s.n,mode,s.carry||'',s.x,s.y,s.lives])
  }
  if(rock&&s.ground)begin('falling',s.room+'-'+rock.x,91)
  if(s.ground&&s.y>.9&&!s.water)begin('descend','ledge'+s.room,21)
  if(s.carry&&!s.water)begin('release','release'+s.carry,20)
  if(s.ground&&s.engaged&&s.n===2)begin('rescue','rescue',485)
  if(s.ground&&s.engaged&&s.n===5)begin('wait-only','wait-only',485)
  if(count){
   if(active==='falling'&&rock)edit('under-rock')
   count--;j=false;h=false;x=null
   if(active==='descend'){h=count%7<=3;x=1}
   if(active==='release'){h=count%4<=1;x=-1}
   if(active==='rescue')x=-1
   edit(active)
   if(!count)evidence.push([f,s.room,s.n,active+' end',s.carry||'',s.x,s.y,s.lives])
  }
 }
}
const fn=setup.slice(0,setup.indexOf('  if(target){'))+challenge.toString().slice(challenge.toString().indexOf('{')+1,-1)+'\n'+setup.slice(setup.indexOf('  if(a.waiting)x=1'))
const probe=Function('require','__dirname',fn+';return probe')(require,__dirname)
const runs=[]
for(let k=0;k<40;k++){
 const r=probe(k,0,true)
 const {evidence,modes,path,timeout,stop,taskCount,doves,falls}=r
 runs.push({path,timeout,stop,taskCount,doves,falls,modes,evidence})
}
fs.writeFileSync(prefix+'trouble.json',JSON.stringify(runs))
console.log('short',runs.filter(r=>r.timeout||r.stop+1<r.taskCount).map(r=>r.path))
