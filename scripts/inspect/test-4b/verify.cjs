// Run after the probes. Exit nonzero for any failed or missing check.
// Re-exercise observations rather than trusting a saved pass flag.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const dir='docs/test-evidence-4b/'
const {check}=require('./oracle.cjs')
const results={}
function test(label,file,min,validate){
 const path=dir+file+'.json'
 if(!fs.existsSync(path)){results[label]={status:'NOT TESTED'};return}
 const rows=JSON.parse(fs.readFileSync(path))
 const failures=[]
 let n=0
 for(const [i,r] of rows.entries()){
 try{if(validate(r)===false)continue;n++}
 catch{failures.push(i);n++}
 }
 results[label]={status:failures.length?'FAIL':n<min?'NOT TESTED':'PASS',n,failed:failures.length,first:failures.slice(0,8)}
}
test('hint storage','cue',5,r=>{
 if(!r.hint)return false
 assert.equal(r.steps.length,3)
 assert.ok(r.steps.every(s=>s.wrong===0&&s.scores[s.j]>=115))
 assert.deepEqual(check({rights:r.before.rights},r.after),[])
})
test('calendar payment','calendar',5,r=>{
 const last=r.rows.at(-1)
 assert.equal(last[3],10)
 assert.equal(last[1],2)
})
test('report before result','exams',20,r=>assert.ok(r[5]>0))
test('promotion on miss','ladder',300,r=>{
 if(r[2]!=='miss')return false
 assert.equal(r[4],r[3]);assert.equal(r[5],0)
})
test('hint peak guard','ladder',300,r=>{
 if(r[2]!=='hint')return false
 assert.equal(r[4],r[3]);assert.equal(r[5],0)
})
test('camp settlement','hunt-exit',6,r=>{
 assert.equal(r.start.miles,89)
 assert.ok(r.pre.total>=90)
 assert.deepEqual(r.cold.pending,['camp'])
})
test('receipt after restart','transactions',16,r=>{
 const bag=r.split?r.order.slice(0,1):r.order.slice(0,r.coins/10)
 const coins=r.coins-10*bag.length
 assert.deepEqual(check({coins,bag,saved:[coins,bag],wallet:String(coins)},r.cold),[])
})
test('daily gear','dailyGear',3,r=>{
 if(r.low<.85||r.low>=.95)return false
 assert.equal(r.reload[3],1)
 assert.ok(Object.values(r.reload[1]).some(x=>x===1)||r.reload[7].length>0)
})
test('visible receipt durable','held',9,r=>{
 if(r.b.added)assert.ok(r.reload.memory[1].includes('miel'))
 assert.ok(r.reload.memory[1].includes('pan'))
})
console.log(results)
fs.writeFileSync(dir+'checks.json',JSON.stringify(results,null,2))
if(Object.values(results).some(r=>r.status!=='PASS'))process.exitCode=1
