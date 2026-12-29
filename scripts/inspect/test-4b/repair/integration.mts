// Cross-branch contracts. These MUST stay red until the shared receipt
// implementation is integrated. Use the actual scoring path, no hinted mile.
import { E, resetEngage, setClock } from '../../../../src/quest/engage/state'
import { CFG } from '../../../../src/quest/engage/config'
import { visit } from '../../../../src/quest/engage/daily'
import { collect, craft, setPoolProvider, setRng } from '../../../../src/quest/engage/rewards'
import { reportWordUse } from '../../../../src/quest/engage/director'
import { seen } from '../../../../src/quest/engage/mastery'
import { stationWords } from '../../../../src/quest/stations'
import assert from 'node:assert/strict'
const day=86400000,start=Date.UTC(2026,5,1,12)
let now=start
setClock(()=>now)
const due=()=>Number((E() as ReturnType<typeof E> & {gearDue?:number}).gearDue??0)
let failed=0
function check(key:string,probe:()=>void){
 resetEngage();now=start
 try{probe();console.log(key,'verified')}
 catch(e){failed++;console.error(key,String(e).slice(0,170))}
}
for(const gap of [3,7,14]){
 check('02 rollback '+gap,()=>{
  let coins=0
  for(const d of [0,gap,0,gap,0,gap]){
   now=start+d*day
   coins+=visit(now)?.coins??0
  }
  assert.deepEqual([coins,E().days],[10,2])
 })
}
for(const i of [0,1,2]){
 const words=stationWords(i),last=words.at(-1)!.id
 setPoolProvider(()=>[last])
 check('05 earned camp '+i,()=>{
  E().miles=CFG.miles.campBar-1
  reportWordUse(last,true,{game:'bandejas'})
  assert(E().miles<CFG.miles.campBar-1)
  assert.equal(E().pendingChests?.filter(g=>g.kind==='camp').length,1)
 })
 check('06 daily gear '+i,()=>{
  visit();E().days=6;setRng(()=>[.86,.90,.94][i])
  const reward=visit(now+=day)
  assert(reward?.chest.some(g=>g.type==='gear'))
  assert.equal(due(),1)
 })
 for(const source of ['craft','answer','daily']){
  check('12 '+source+' '+i,()=>{
   for(const w of words.slice(0,-1))collect(w.id,'fixture')
   seen(last);setRng(()=>.01);visit()
   if(source==='craft'){E().ink=CFG.ink.inkPerCard;assert(craft(last))}
   if(source==='daily'){E().days=6;visit(now+=day)}
   if(source==='answer')reportWordUse(last,true,{game:'bandejas'})
   assert.equal(E().setsDone.length,1)
   assert.equal(due(),1)
   reportWordUse(last,true,{game:'bandejas'})
   assert.equal(due(),1)
  })
 }
}
if(failed){console.error(failed,'unmet shared contracts');process.exitCode=1}
