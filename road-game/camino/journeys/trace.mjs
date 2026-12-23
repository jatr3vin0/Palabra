export function recordJourney(g){
 const rows=[]
 for(const k of ['step','jump','down']){
  const original=g[k]
  g[k]=(...a)=>{
   if(!g.s.done){
    const last=rows.at(-1)
    if(k!=='step')rows.push([k==='jump'?0:-1])
    else if(last&&last[0]>0&&last[1]===a[1]&&last[2]===+!!a[2])last[0]++
    else rows.push([1,a[1],+!!a[2]])
   }
   return original(...a)
  }
 }
 if(globalThis.traces)globalThis.traces.push(rows)
 return g
}
