const assert=require('node:assert/strict')
// Expected observations come from the scenario, never from the observed answer.
function check(e,a){
 const errors=[]
 for(const k of Object.keys(e)){
   try {assert.deepStrictEqual(a[k],e[k])} catch {errors.push(k)}
 }
 return errors
}
function ledger(start,income=[],prices=[]){
 return start+income.reduce((s,x)=>s+x,0)-prices.reduce((s,x)=>s+x,0)
}
module.exports={check,ledger}
if(require.main===module){
 const tests=[
 ['repeat gift','chests',1,2],['lost coin','coins',ledger(12,[8],[20]),-1],
 ['ownership','bags',[[1],[]],[[],[1]]],['only one day','learned',false,true],
 ['stale tab','route',2,1],['omission','answers',[0,1],[0]],['wrong','answers',[0,1],[0,0]],
 ['inert tap','screen','result','play'],['defeat','won',true,false],
 ['resume','bag',[2],[2,2]],['cold loss','cold',1,0],
 ['early','box',1,2],['due boundary','box',2,1],['hint','right',2,3]]
 for(const [id,k,v,bad] of tests){
  const expected={[k]:v}
  assert.deepEqual(check(expected,structuredClone(expected)),[],id)
  assert.deepEqual(check(expected,{[k]:bad}),[k],id)
 }
 console.log(tests.length,'paired comparisons')
}
