import {platform} from '../../side.ts'
import {entries} from '../../courses.ts'
import {pathCall} from '../../feedback.ts'
import assert from 'node:assert/strict'
for(const i of [6,9,10,13]){
 const c=entries[i],r=c.sections.findIndex(z=>z.words.some(w=>w[3].some(b=>b[3]==='clock')))
 const j=c.sections[r].words.findIndex(w=>w[3].some(b=>b[3]==='clock'))
 const e=[],g=platform(c,1,k=>e.push(k)),s=g.s
 Object.assign(s,{room:r,index:j,n:c.sections.slice(0,r).reduce((n,z)=>n+z.words.length,0)+j,clock:1.5})
 const [x,y]=g.goal();Object.assign(s,{x,y});g.down();assert.equal(s.phase,0);assert.match(pathCall(g,true,i),/Espera/)
 s.clock=1.998;g.step(1/120,0);assert(e.includes('bell'));assert.match(pathCall(g,true,i),/Ahora/);g.down();assert.equal(s.phase,1)
}
