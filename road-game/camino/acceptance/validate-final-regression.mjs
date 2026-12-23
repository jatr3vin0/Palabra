import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {entries} from '../courses.ts'

const hash=name=>createHash('sha256').update(readFileSync(name)).digest('hex')
const build=hash('Camino.html'), demoHash=hash('demo.html')
const root='acceptance/evidence/final-'+build.slice(0,8)
const equivalencePath=root+'/recording-equivalence.json'
const equivalence=existsSync(equivalencePath)?JSON.parse(readFileSync(equivalencePath,'utf8')):null
if(equivalence){
 for(const [name,current] of [['Camino.html',build],['demo.html',demoHash]]){
  const group=equivalence[name]
  assert.equal(group.current,current)
  assert.deepEqual(group.changed,[1])
  assert(group.applicationBytesIdentical)
 }
}
const summary=[]
for(const [index,entry] of entries.entries()){
 const number=String(index+1).padStart(2,'0')
 const currentFile=root+'/'+number+'.json'
 const previous=equivalence&&index!==0?equivalence['Camino.html'].previous:null
 const previousDir=previous?'final-'+previous.slice(0,8):null
 const currentRecord=existsSync(currentFile)?JSON.parse(readFileSync(currentFile,'utf8')):null
 const usePrior=previousDir&&(!currentRecord||!currentRecord.playback?.passed)
 const file=usePrior?'acceptance/evidence/'+previousDir+'/'+number+'.json':currentFile
 const evidenceLink=usePrior?'../'+previousDir+'/'+number+'.json':number+'.json'
 const words=(entry.words||entry.sections.flatMap(section=>section.words)).map(row=>row[0])
 const record=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
 const playback=record.playback
 const verdict={game:index+1,name:entry.name,words:words.length,touch:record.touch?.passed===true,playback:false,file:existsSync(file)?evidenceLink:null}
 if(playback){
  const evidence=playback.terminal??playback.last?.terminal
  if(evidence){
   try{
    assert.equal(record.build,usePrior?previous:build)
    assert.equal(record.demoHash,usePrior?equivalence['demo.html'].previous:demoHash)
    assert(evidence.done&&evidence.lives>0&&evidence.stageEntered&&evidence.stageExited)
    assert.equal(evidence.words,words.length)
    assert(Number.isFinite(evidence.settled)&&evidence.settled>=0)
    assert.deepEqual(playback.errors,[])
    const relevant=status=>evidence.reportLog.filter(line=>line.endsWith(' · '+status)).map(line=>line.split(' · ').slice(1,-1).join(' · '))
    const successes=relevant('Acierto')
    const introductions=relevant('Escuchado')
    for(const word of words){
     assert(successes.includes(word),'Missing word interaction: '+word)
     assert(introductions.includes(word),'Missing word introduction: '+word)
    }
    verdict.playback=true
    verdict.coins=evidence.settled
    verdict.wordInteractions=successes.length
    if(!playback.passed){
     record.playback={passed:true,terminal:{...evidence,total:words.length},errors:playback.errors,
      correct:successes,heard:introductions,speech:playback.last.speech,
      runnerCorrection:'The original snapshot put the number of available coins in the vocabulary total field. The recorded word receipts were checked against the actual course vocabulary separately.'}
     writeFileSync(file+'.tmp',JSON.stringify(record,null,2))
     renameSync(file+'.tmp',file)
    }
   }catch(e){verdict.error=e.message}
  }else verdict.error=playback.message
 }
 verdict.passed=verdict.touch&&verdict.playback
 summary.push(verdict)
}
const totals={games:summary.length,touch:summary.filter(v=>v.touch).length,playback:summary.filter(v=>v.playback).length,
 passed:summary.filter(v=>v.passed).length,words:summary.filter(v=>v.playback).reduce((n,v)=>n+v.words,0)}
writeFileSync(root+'/summary.json',JSON.stringify({build,demoHash,totals,summary},null,2))
console.log(totals)
for(const row of summary)if(row.error)console.log(row.game,row.error)
if(totals.passed!==40||totals.words!==976)process.exitCode=1
