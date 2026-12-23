import {readFileSync,writeFileSync} from 'node:fs'
import {entries} from './courses.ts'
import {tips,trails} from './trails.ts'
const fixture=readFileSync('../REDESIGN-WORD-CHOICES.csv','utf8').split('\n').map(s=>s.split('"'))
function csv(file,rows){
 const out=rows.map(r=>r.map(k=>'"'+String(k).replaceAll('"','""')+'"').join(',')).join('\r\n')
 writeFileSync(file,'\uFEFF'+out+'\r\n')
}
const words=[['Rango','Juego','Destino','Cámara','Sección','Objetivo','Instrucción','Respuesta al error','Acciones en orden','Alternativas']]
const routeData=[['Juego','Destino','Pasaje secreto','Prueba 1','Prueba 2','Prueba 3','Prueba 4','Prueba 5','Prueba 6']]
for(const a of entries){
 const ranks=fixture.filter(r=>r[1]===String(a.id))
 const w=a.words||a.sections.flatMap(z=>z.words)
 for(const [i,[es,what,error,beats]] of w.entries()){
  const format=p=>a.words?[p.move,p.art,p.after].filter(Boolean).join(' · '):p[3]+' · '+p[2]
  const decoy=p=>a.words?p.move==='miss':['wrong','other','falseBlock'].includes(p[3])
  const section=a.words?a.sections[Math.floor(i/5)]:a.sections.find(z=>z.words.includes(w[i])).name
  words.push([ranks[i][7],a.id+1,a.name,a.words?'Profundidad':'Lateral',section,es,what,error,beats.filter(p=>!decoy(p)).map(format).join(' → '),beats.filter(decoy).map(format).join(' / ')])
 }
 const trail=trails[a.id]
 routeData.push([a.id+1,a.name,trail.name,...trail.steps.map(k=>tips[k])])
}
csv('Acciones-976.csv',words)
csv('Pasajes-40.csv',routeData)
