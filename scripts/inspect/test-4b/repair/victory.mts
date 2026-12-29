import { Session } from '../../../../src/quest/engine'
import { GAMES } from '../../../../src/quest/games'
import { EXAM_GAMES } from '../../../../src/quest/games/exam'
import assert from 'node:assert/strict'
for(const game of [...GAMES,...EXAM_GAMES]){
 for(const mode of ['playing','boss','loss','win','wait','parade']){
  const paid:boolean[]=[]
  const s=new Session({setScene(){}} as any,{...game,make:()=>({} as any)},
   {hud(){},prompt(){},finish(r){paid.push(r.win)}},null,1)
  s.manualEnd=true;s.progress=mode==='playing'?s.goal-1:s.goal
  if(mode==='win'||mode==='wait')s.finish(true)
  if(mode==='loss')s.finish(false)
  if(mode==='parade'||mode==='playing')s.celebrating=true
  if(mode==='wait')s.tick(1)
  s.flushWin();s.flushWin()
  assert.deepEqual(paid,['wait','win','parade'].includes(mode)?[true]:[],game.id+mode)
  s.tick(3)
  assert.deepEqual(paid,mode==='loss'?[false]:['wait','win','parade'].includes(mode)?[true]:[],game.id+mode)
 }
}
console.log('60 shared session definitions, six end conditions each')
