// The market and gatehouse teach through their own interactive scenery.
export function fieldMode(id:number){return id===2||id===4}

export function fieldCourse<T extends {id:number}>(source:T,random=Math.random):T {
 if(!source||!fieldMode(source.id))return source
 const copy:any=structuredClone(source)
 if(copy.id===2){
  for(const room of copy.sections)for(const [,,,points] of room.words){
   const right=points.find((p:any)=>p[3]!=='wrong')
   const wrong=points.find((p:any)=>p[3]==='wrong')
   if(random()<.5)for(const i of [0,1])[right[i],wrong[i]]=[wrong[i],right[i]]
  }
 }else{
  for(const [,,,beats] of copy.words){
   for(const goal of beats.filter((b:any)=>b.move!=='miss')){
    const lanes=[goal,...beats.filter((b:any)=>b.move==='miss'&&b.z===goal.z)]
    for(let i=lanes.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1))
     ;[lanes[i].x,lanes[j].x]=[lanes[j].x,lanes[i].x]
    }
   }
  }
 }
 return copy
}

const fieldMemory=new Set<string>()
export function fieldLesson(game:any,say:(word:string)=>void){
 const s=game.s
 if(s.done||s.delay||s.lessonIndex===s.n)return false
 s.lessonIndex=s.n
 const [word,,,points]=game.task()
 const own=(globalThis as any).__palKey, key=own?own('camino.object.v1.'+word):'camino.object.v1.'+word // several players on one phone: each has his own notes
 if(fieldMemory.has(key)){say(word);return false}
 try{if(localStorage.getItem(key)){say(word);return false}}catch{}
 const choice=s.level===2?points.find((p:any)=>p[3]!=='wrong')[2]:
  points.find((b:any)=>b.move!=='miss'&&points.some((p:any)=>p.move==='miss'&&p.z===b.z)).art
 s.sample=choice
 s.sampleUntil=s.clock+1.15
 say(word)
 fieldMemory.add(key)
 try{localStorage.setItem(key,'1')}catch{}
 return false
}
