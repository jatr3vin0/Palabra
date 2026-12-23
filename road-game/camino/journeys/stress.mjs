import {stages} from '../stages.ts'
import {equipment} from '../armor.ts'
import assert from 'node:assert/strict'
let n=701
const rand=()=>((n=n*16807%2147483647)/2147483647)
for(let k=0;k<40;k++){
 for(const strong of [false,true]){
 const s={...equipment({crossStoryComplete:strong,help:{shield:3,enemySlow:.7}}),level:k,coins:0,shards:0}
 let done=0
 const g=stages[k](s,()=>{},()=>done++)
 let x=0,held=false
 for(let j=0;j<12000&&!done;j++){
  if(j%160===0)x=Math.floor(rand()*3)-1
  if(j%48===0){held=rand()<.4;if(held)g.down();if(rand()<.47)g.jump()}
  g.step(1/120,x,held)
  if(j%200===0)for(const [prop,value] of Object.entries(g.s))if(typeof value==='number')assert(Number.isFinite(value),[k+1,prop,value].join(' '))
 }
 assert(s.coins>=0&&s.shield>=0&&s.lives>=0&&(!s.done||s.lives===0)&&done<=1)
 }
}
console.log('80 random input runs passed')
