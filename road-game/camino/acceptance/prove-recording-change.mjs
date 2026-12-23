import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

const [previousCamino,previousDemo]=process.argv.slice(2)
assert(previousCamino&&previousDemo)
const hash=data=>createHash('sha256').update(data).digest('hex')
const trace=/(<script\b[^>]*\bid=journeyReplay[^>]*>)([\s\S]*?)(<\/script>)/
const proof={}
for(const [name,alternate] of [['Camino.html',previousCamino],['demo.html',previousDemo]]){
 const previous=readFileSync(alternate,'utf8'),current=readFileSync(name,'utf8')
 const oldMatch=trace.exec(previous),newMatch=trace.exec(current)
 assert(oldMatch&&newMatch,'Recording dataset not found')
 assert.equal(previous.replace(trace,'$1 RECORDINGS $3'),current.replace(trace,'$1 RECORDINGS $3'),'Application bytes changed outside the recording dataset')
 const oldRows=JSON.parse(oldMatch[2]),newRows=JSON.parse(newMatch[2])
 assert.equal(oldRows.length,40)
 assert.equal(newRows.length,40)
 const changed=[]
 for(const [i,row] of oldRows.entries())if(JSON.stringify(row)!==JSON.stringify(newRows[i]))changed.push(i+1)
 assert.deepEqual(changed,[1])
 proof[name]={previous:hash(previous),current:hash(current),changed,applicationBytesIdentical:true}
}
const dir='acceptance/evidence/final-'+proof['Camino.html'].current.slice(0,8)
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/recording-equivalence.json',JSON.stringify(proof,null,2))
console.log(proof)
