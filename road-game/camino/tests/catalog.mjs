import fs from 'node:fs'
import assert from 'node:assert/strict'
const rows=fs.readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').trim().split('\n').slice(1).map(x=>x.split('"'))
const arts=new Set([...fs.readFileSync('art.ts','utf8').matchAll(/case '([^']+)':/g)].map(x=>x[1]))
const ranks=new Set(), prompts=new Set(),missing=new Set()
for(let name of fs.readdirSync('paths').sort()){
 const [course]=Object.values(await import('../paths/'+name))
 const words=course.words??course.sections.flatMap(a=>a.words)
 const required=rows.filter(r=>r[1]===String(course.id))
 assert.deepEqual(words.map(w=>w[0]),required.map(r=>r[9]))
 required.forEach(r=>ranks.add(r[7]))
 for(let [word,prompt,miss,actions] of words){
   if(prompts.has(prompt))console.log('duplicate',word,prompt)
   prompts.add(prompt)
   assert(prompt.toLowerCase().includes(word.toLowerCase()),word)
   assert(actions.length&&miss)
   for(let p of actions){
    const art=p.art||p[2]
    if(!arts.has(art)&&!/^[@#]/.test(art))missing.add(art)
   }
 }
}
console.log(ranks.size,'ranks,',prompts.size,'prompts,',missing)
assert.equal(prompts.size,976);assert.equal(ranks.size,976);assert.equal(missing.size,0)
