import fs from 'node:fs'
const runs=[]
for(let n=1;n<=40;n++){
 globalThis.traces=[]
 await import('./'+String(n).padStart(2,'0')+'.mjs')
 if(!globalThis.traces[0]?.length)throw Error('Missing '+n)
 runs.push(globalThis.traces[0])
}
fs.writeFileSync('journeys/controls.json',JSON.stringify(runs))
