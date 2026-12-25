// Each apparition uses a particular gesture sequence, moving motif and gift.
export const apparitions:[string,string,string,string][]=[
 ['Correo del cielo','mail','JJA','viento'],
 ['El pato de ámbar','duck','AJJ','luz'],
 ['Desfile de coronas','queen','AAJ','escudo'],
 ['Trueno en la cima','storm','JAJ','luz'],
 ['La llave voladora','bigKey','JAA','pista'],
 ['Espejos gemelos','mirror','AJA','viento'],
 ['Torbellino de polvo','jarDust','AAA','escudo'],
 ['El reloj al revés','clock','JJJ','luz'],
 ['Lluvia de brasas','candle','AAJJ','escudo'],
 ['Fuente arcoíris','rainbow','JAJA','viento'],
 ['Bellotas gigantes','acorn','JJAA','pista'],
 ['La muralla florece','vine','AAAJ','luz'],
 ['Cascada de corazones','heart','JAAA','escudo'],
 ['El coro dormido','note','AJJA','viento'],
 ['Avalancha de cristal','crystal','AJAA','luz'],
 ['El mapa de las nubes','map','JAJJ','pista'],
 ['Martillos de luz','maul','JJAJ','escudo'],
 ['La cadena se rompe','chain','AJAJ','viento'],
 ['El banquete real','cake','AJJJ','pista'],
 ['Vuelo del dragón','dragon','JJJA','luz'],
 ['Luciérnagas del valle','candle','JAJAA','escudo'],
 ['Eclipse de murciélagos','bat','JJJJ','viento'],
 ['Pan multiplicado','bread','AAAA','pista'],
 ['Feria de papalotes','ticket','JAAJ','luz'],
 ['El sello de la verdad','stamp','AAJA','escudo'],
 ['Balcones musicales','violin','JJAJA','viento'],
 ['El filón cantante','crystal','AJJAA','pista'],
 ['Estatuas de sal viva','statue','AAJJA','luz'],
 ['La corriente de perlas','ring','JAJAJ','escudo'],
 ['Carrera de conejos','rabbit','JJJAA','viento'],
 ['La promesa dorada','key','AAAJA','pista'],
 ['El pastor de estrellas','shepherd','JAJJA','luz'],
 ['La escalera secreta','stairGem','AJJJJ','escudo'],
 ['Mariposas del alba','butterfly','AJAAJ','viento'],
 ['La red se deshace','web','AAJJJ','pista'],
 ['El sueño de las abejas','bee','JAAAJ','luz'],
 ['La vid hasta el cielo','vine','JJAAJ','escudo'],
 ['Huerto de oro','apple','AJAJA','viento'],
 ['Puente de nubes','cloud','AAJAJ','pista'],
 ['Constelación real','star','JJJJJ','luz']
]
export const pilgrims=['Alba','Leo','Sol','Noé']
export function trailRace(id:number,total:number,storage:any,who:number,remix:boolean,tone:(n:number)=>void,rng=Math.random){
 const key='camino-a1-'+id+'-'+who
 function read(k:string){
  try{return JSON.parse(storage?.getItem(k)||'null')||{}}catch{return {}}
 }
 const old=read(key), names=['Eco','Brisa','Rayo']
 const record={runs:0,points:0,time:0,words:[] as string[],gold:[] as string[],until:300+rng()*300,...old}
 const variant=record.runs++%3
 const [title,art,pattern,gift]=apparitions[id]
 // Advance the focus by one word in each fifth of the path on each visit.
 const focus=Array.from({length:5},(_,j)=>{
  const lo=Math.floor(j*total/5),size=Math.floor((j+1)*total/5)-lo
  return lo+(record.runs-1)%size
 })
 const state={focus,won:[] as number[],skipped:[] as string[],prize:'',prizeUntil:0,bounty:0,badge:"",milestone:0,lastGift:"",time:0,points:0,chain:0,found:0,clean:0,word:'',last:'',until:0,event:0,step:0,
  boost:0,flash:0,miss:0,wave:1,next:0,beat:0,record,variant,remix,title,art,gift,pattern,who,
  rule:['Palabras +10','Misiones ×2','Tesoros +5'][variant],personal:false,finished:false,previous:old.points||0}
 const s=state
 const rows=pilgrims.map((name,i)=>({...read('camino-a1-'+id+'-'+i),name,i})).filter(r=>r.i!==who&&r.points)
 for(let i=0;i<3;i++)rows.push({i:-1,name:names[i],points:total*[12,27,52][i],time:total*[14,10,7][i],words:[],gold:[]})
 rows.sort((a,b)=>a.points-b.points)
 const family=rows.filter(r=>r.i>=0)
 const rival=family.find(r=>r.points>record.points)||family.at(-1)||rows.find(r=>r.points>record.points)||rows.at(-1)
 const splits:number[]=[]
 function progress(n:number){
  if(splits[n]==null)splits[n]=s.time
  const marks=rival.splits as number[]|undefined
  if(!marks?.length)return Math.min(1,s.time/rival.time)
  let i=0
  while(i+1<marks.length&&marks[i+1]<=s.time)i++
  return Math.min(1,(i+Math.min(1,(s.time-marks[i])/Math.max(.01,(marks[i+1]??rival.paceTime??rival.time)-marks[i])))/total)
 }
 function rank(){return rows.filter(r=>r.points>s.points).length+1}
 function lead(){return rows.find(r=>r.points>s.points)}
 function save(){try{storage?.setItem(key,JSON.stringify(record))}catch{}}
 save()
 const bag:number[]=record.bag??(record.bag=[]),pending:{at:number,points:number,label:string,level:number,deliver?:()=>void}[]=[]
 function queue(points:number,label:string,level=0,deliver?:()=>void){
  pending.push({at:s.time+1.05,points,label,level,deliver});tone(390+level*35)
 }
 function milestone(m:{name:string,total:number,value:number}){
  if(m.value<=s.milestone)return
  s.milestone=m.value
  const final=m.value===m.total
  queue(final?35:7,m.name+' '+m.value+'/'+m.total,final?6:2,()=>{
   if(final){record.badge=s.badge=m.name;save()}
  })
 }
 function mission(index:number,word:string,body:any){
  if(!focus.includes(index)||s.won.includes(index))return
  s.won.push(index)
  const won=s.won.length,coins=6+(won===5?20:0)
  s.bounty+=coins;body.coins+=coins;body.seals=won
  if(won===3)body.pathShield=(body.pathShield||0)+1
  const prize=word+' · +'+coins+' monedas'+(won===3?' · Escudo':'')
  queue(variant===1?120:60,word,6,()=>{
   s.prize=prize;s.prizeUntil=s.time+3
  })
 }
 function passed(index:number,word:string,body:any){
  if(!focus.includes(index)||s.won.includes(index)||s.skipped.includes(word))return
  if(body.pathShield&&index+1<total&&!focus.includes(index+1)){
   body.pathShield--
   focus[focus.indexOf(index)]=index+1
   s.prize='Escudo · Otra oportunidad';s.prizeUntil=s.time+3
   return
  }
  s.skipped.push(word);s.prize=word+' · Sin premio';s.prizeUntil=s.time+2
 }
 function earn(word:string){
  if(!bag.length){
   for(let i=0;i<20;i++)bag.splice(Math.floor(rng()*(i+1)),0,i<14?1:i<19?3:10)
  }
  const amount=bag.pop()!
  s.word=word;s.found++;s.chain++;s.clean=Math.max(s.chain,s.clean)
  if(!record.words.includes(word))record.words.push(word)
  if(amount===10&&!record.gold.includes(word))record.gold.push(word)
  save()
  queue(amount*10+(variant===0?10:0),word+(amount===10?' · ORO':amount===3?' · RARA':''),Math.min(6,s.chain))
 }
 function miss(gap:string){
  s.chain=0;s.miss=s.time+1.6;s.last='¡Casi! '+gap
 }
 function cue(){return s.event?s.pattern[s.step]:''}
 function hit(k:string,body:any){
  if(!s.event||k!==cue())return
  if(s.event){
   s.step++;tone(440+s.step*100)
   if(s.step===pattern.length){
    s.event=0;queue(80,title,6,()=>{
    if(gift==='escudo')body.shield++
    if(gift==='pista')body.hints++
    if(gift==='viento')body.lives++
    if(gift==='luz')s.boost=10
    })
   }
  }
 }
 function tick(dt:number){
  s.time+=dt;s.boost=Math.max(0,s.boost-dt)
  if((record.until-=dt)<=0){
   s.event=16;s.step=0;record.until=300+rng()*300;save();tone(1060)
  }
  s.event=Math.max(0,s.event-dt)
  if(Math.floor(s.time/5)>s.beat){s.beat++;save()}
  const t=Math.max(0,s.time-15),peak=(1-Math.cos(t*Math.PI/(15+(id%9)*.57)))/2
  s.wave=(s.time<15?.81:.9+peak*(.15+Math.min(.16,t/950)))*(remix?1.14:1)*(s.boost?.82:1)
  while(pending.length&&pending[0].at<=s.time){
   const p=pending.shift()!
   s.points+=p.points;p.deliver?.();s.lastGift=p.label
   if(s.until<=s.time||s.flash<=p.level){
    s.flash=p.level;s.until=s.time+1.2
    if(s.time>=s.miss)s.last=p.label+(p.points?' +'+p.points:'')
   }
   tone(520+p.level*90)
  }
  if(!s.personal&&s.previous&&s.points>s.previous){
   s.personal=true;s.flash=7;s.last='¡Récord!';s.until=s.time+2;tone(1220)
  }
 }
 function finish(){
  if(s.finished)return
  s.finished=true;if(s.points>=record.points&&splits.length===total){record.splits=splits;record.paceTime=s.time}record.points=Math.max(s.points,record.points)
  if(!record.time||record.time>s.time)record.time=Math.ceil(s.time)
  record.complete=true;save()
 }
 return {s,mission,passed,progress,milestone,queue,cue,rows,rival,rank,lead,earn,hit,miss,tick,finish,save,pending,
  loot:()=>queue(variant===2?7:2,'Tesoro')}
}
