import {fieldTrials} from './field-test.mjs'
// Run from camino. Both policies receive the identical recorded movement stream.
// A blind player can use correction feedback, but has no dictionary.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {entries} from './courses.ts'
import {platform} from './side.ts'
import {run} from './route.ts'
import {stages,journeyGuide} from './stages.ts'
import {recognition,studyDeck,handSigns} from './recognition.ts'
const gloss=Object.fromEntries(JSON.parse(readFileSync('../data/words-1000.json')).map(w=>[w.es,w.en]))
const clips=JSON.parse(readFileSync('journeys/controls.json'))
function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
let failures=0
for(const a of entries){
 try{
 if(process.argv[2]&&a.id+1!==+process.argv[2])continue
 if(a.id===2||a.id===4){fieldTrials(a);continue}
 const deck=studyDeck(a,gloss),dictionary=new Map()
 for(const w of deck){
  assert(w.en&&w.pictures.length===3&&new Set(w.pictures).size===3&&w.pictures.every(Boolean),w.es)
  dictionary.set(w.es,w.pictures[0])
 }
 const frames=JSON.parse(gunzipSync(readFileSync('replays/'+a.id+'.gz')))
 function play(trial,known){
  const solved=new Set(),introduced=new Set(),tested=new Set()
  const emit=(type,data)=>{if(type==='report'&&data[1]===true)solved.add(data[0])}
  const g=(a.words?run:platform)(a,1,emit)
  const seq=(a.id+1)*1007+trial*7331
  const quiz=recognition(g,deck,emit,rng(seq)),guess=rng(seq^0xbb89a61)
  let cleared=false,stageStarted=false
  function playInputs(level,inputs){
   for(let [ticks,x,d] of inputs){
    do{
     if(g.s.done)return
     if(level===g){
      if(!stageStarted&&g.task()[0]===journeyGuide[a.id][0]){
       stageStarted=true
       playInputs(stages[a.id](g.s,emit,()=>{cleared=true}),clips[a.id])
      }
      while(quiz.pending()){
       const {word,faces,teaching,reveal,gesture}=quiz.view()
       if(teaching)introduced.add(word)
       else {assert(introduced.has(word));tested.add(word)}
       const pick=teaching?0:reveal>=0?reveal:known?faces.indexOf(dictionary.get(word)):Math.floor(guess()*faces.length)
       assert(pick>=0)
       const before=g.s.lives
       let correct=faces[pick]===dictionary.get(word)
       if(!teaching&&gesture){
        const move=known||reveal>=0?handSigns[word]:['up','down','left','right','tap','hold'][Math.floor(guess()*6)]
        correct=move===handSigns[word]
        quiz.gesture(move)
       }else quiz.answer(pick)
       assert.equal(g.s.lives,before-Number(!correct))
      }
      if(g.s.done)return
     }
     if(ticks===0)level.jump()
     else if(ticks<0)level.down()
     else level.step(1/120,x,!!d)
     assert(g.s.lives>=0&&g.s.lives<=5)
    }while(--ticks>0)
   }
  }
  g.s.engaged=true
  g.reveal()
  assert(quiz.pending())
  const {clock,x,y}=g.s
  g.step(1/120,1,false)
  assert.deepEqual([g.s.clock,g.s.x,g.s.y],[clock,x,y])
  playInputs(g,frames)
  // Finish walking after the final interaction if the live clock differs by a few ticks.
  if(!g.s.done&&solved.size===deck.length)playInputs(g,[[240,a.words?0:1,false]])
  if(g.s.done&&g.s.lives===0)return false
  assert(g.s.done&&cleared&&solved.size===deck.length&&tested.size===deck.length,JSON.stringify([a.id+1,g.s.n,cleared,solved.size,tested.size,g.s.lives,g.s.z,g.s.x,g.s.stopReason,g.s.phase,g.s.arena,g.s.deaths]))
  return true
 }
 const wins=known=>Array.from({length:10},(_,i)=>play(i,known)).filter(Boolean).length
 const blind=wins(false),correct=wins(true)
 console.log(a.id+1,a.name,deck.length,10-blind,correct)
 assert(blind<=1&&correct===10)
 }catch(e){failures++;console.error('FAIL',a.id+1,e.message)}
}
assert.equal(failures,0)
