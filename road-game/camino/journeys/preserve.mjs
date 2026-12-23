import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {entries} from '../courses.ts'
import assert from 'node:assert/strict'
const text=f=>readFileSync(f,'utf8')
for(const line of text('journeys/baseline/sha256.txt').trim().split('\n')){
 const [hash,file]=line.split('  ')
 const data=readFileSync(file==='STRINGS.json'?'journeys/baseline/voices.json':file)
 assert.equal(createHash('sha256').update(data).digest('hex'),hash,file)
}
const now=new Set(JSON.parse(text('STRINGS.json')))
const then=JSON.parse(text('journeys/baseline/voices.json'))
assert(then.every(line=>now.has(line)))
console.log(then.length,'prior voice strings retained,',now.size-then.length,'additional strings')
const shared=text('Camino.html')
assert.equal(readdirSync('games').filter(name=>name.endsWith('.html')).length,40)
let count=0
for(const a of entries){
 const path='games/'+String(a.id+1).padStart(2,'0')+' · '+a.name+'.html'
 const html=text(path)
 assert.equal(html.replace('<title>'+a.name+' · El Camino</title>','<title>La Huida · El Camino</title>').replace('\nif(!selected.has("nivel"))selected.set("nivel","'+a.id+'");','')===shared,true,path)
 const targets=a.words||a.sections.flatMap(s=>s.words)
 for(const [word,task,miss] of targets){
  assert(html.includes(word)&&now.has(task)&&now.has(miss),word)
 }
 count+=targets.length
 console.log(a.id+1,targets.length,'targets and prompts preserved, stand-alone file checked')
}
assert.equal(count,976)
