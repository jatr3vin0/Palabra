import fs from 'node:fs';
const index={};
for(let f of fs.readdirSync('paths').sort()){
 const [a]=Object.values(await import('./paths/'+f))
 const add=k=>(index[k]??=new Set()).add(a.id)
 for(let w of (a.words||a.sections.flatMap(s=>s.words)))for(let p of w[3]){add(p.move||p[3]);add(p.after||p.art||p[2])}
 for(let p of (a.extras||a.sections.flatMap(z=>z.props)))add(p[a.words?3:2])
}
for(let k of Object.keys(index).sort())console.log(k,index[k].size,[...index[k]].join(','))
