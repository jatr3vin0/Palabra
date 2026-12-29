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
 const failures=[],excluded=[]
 let n=0
 for(const [i,r] of rows.entries()){
 try{if(validate(r)===false){excluded.push(i);continue}n++}
 catch{failures.push(i);n++}
 }
 results[label]={status:failures.length?(label.endsWith('reached result')?'BLOCKED':'FAIL'):n<min?'NOT TESTED':'PASS',n,minimum:min,excluded:excluded.length,failed:failures.length,first:failures.slice(0,8)}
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
test('assistance after lesson','lessonCue',3,r=>{
 assert.ok(r.phases.includes('find')&&r.phases.includes('how'))
 assert.equal(r.steps.length,3)
 assert.equal(r.steps[2][2].progress,3)
 assert.equal(r.after.rights,r.start.rights)
})
test('new player identity','identity',4,r=>{
 assert.notEqual(r.a,r.b)
 assert.equal(r.first[1][1][0],r.a)
 assert.deepEqual(r.reload[1][1],[r.a,'boy',0])
 assert.deepEqual(r.reload[1][0],r.first[1][0])
})
test('concurrent fallback purchases','overflow',6,r=>{
 assert.deepEqual(r.start.memory,[20,[]])
 assert.deepEqual(r.a.checked,[r.order[0]])
 const wanted=r.b.checked.includes(r.order[1])?r.order:[r.order[0]]
 assert.deepEqual(r.cold.memory,[20-10*wanted.length,wanted])
 assert.deepEqual(r.cold.overflow||r.cold.local,r.cold.memory)
})
test('exam decision','examBlind',320,r=>{
 assert.equal(r[3],({examen_a0:41,examen_a1:50,examen_a2:40,examen_b1:40,examen_b2:40})[r[0]])
 assert.equal(r[5],r[1]==='just')
 assert.ok(r[6]>0)
})
test('after exit','late',6,r=>{
 assert.equal(r.after.rights,r.start.rights)
 assert.equal(r.cold.rights,r.start.rights)
 assert.equal(r.after.progress,undefined)
 assert.ok(!r.trace.some(([e,t])=>e==='playing'&&t>r.left))
})
for(const file of ['staleWin','nativeWin']){
 test(file+' reached result',file,4,r=>{
  assert.equal(r.taps.length,12)
  assert.equal(r.win.screen,'result')
  assert.deepEqual(r.win.memory,[60,[],3,1,1])
 })
 test(file+' under pressure',file,3,r=>{
  if(!r.quota||r.taps.length!==12||r.win.screen!=='result')return false
  assert.deepEqual(r.start.memory,[20,[],0,0,0])
  assert.deepEqual(r.win.memory,[60,[],3,1,1])
  const bought=r.spent.memory[1].includes('pan')
  const expected=[bought?50:60,bought?['pan']:[],3,1,1]
  assert.deepEqual(r.cold.memory,expected)
  assert.deepEqual(r.cold.local||r.cold.overflow,expected)
 })
 test(file+' free space control',file,1,r=>{
  if(r.quota||r.taps.length!==12||r.win.screen!=='result')return false
  assert.equal(r.taps.length,12)
  assert.deepEqual(r.win.memory,[60,[],3,1,1])
  assert.deepEqual(r.cold.memory,[60,[],3,1,1])
 })
}
test('visible miss cannot promote','promotion',12,r=>{
 assert.equal(r.after.wrong,1)
 assert.equal(r.after.correct,0)
 assert.equal(r.reopened.points,0)
 assert.ok(r.reopened.changed.every(x=>x[1]<=({known:2,mastered:3,golden:4})[r.kind]))
})
for(const file of ['carrera','carriles']){
 test(file+' no input',file,3,r=>{
  assert.equal(r.start.hits,68)
  assert.equal(r.end.pointers,0)
  assert.deepEqual(r.end.answers,[0,0])
  assert.equal(r.cold.hits,r.start.hits)
  assert.equal(r.cold.misses,r.start.misses)
  assert.equal(r.cold.coins,r.start.coins)
 })
}
test('no input wait','waiting',2,r=>{
 assert.ok(r.before[1]&&r.after[1])
 assert.ok(r.after[0]>r.before[0])
 assert.deepEqual(r.after.slice(2),[0,0,'play'])
})
// Join the scan with the exact run order in README. Only completed wins count.
const fromFile=name=>JSON.parse(fs.readFileSync(dir+name+'.json'))
if(['nativeWin','staleWin','backups'].every(k=>fs.existsSync(dir+k+'.json'))){
 const n=fromFile('nativeWin'),s=fromFile('staleWin')
 const pair=[s[0],n[0],s[1],n[1],s[2],n[2],s[3],n[3],n[4],s[4]]
 let index=0
 test('winning backups','backups',7,r=>{
  const run=pair[index++]
  if(!run||run.win.screen!=='result'||run.taps.length!==12)return false
  const wanted=run.spent.memory[1].includes('pan')?[50,['pan'],3,1]:[60,[],3,1]
  assert.deepEqual(r.primary,wanted)
  assert.ok(r.copies.some(([kind,copy])=>kind==='now'&&copy?.[2]===3))
  assert.ok(r.copies.some(([kind,copy])=>kind==='history'&&copy?.[2]===3))
 })
}else results['winning backups']={status:'NOT TESTED'}
console.log(results)
fs.writeFileSync(dir+'checks.json',JSON.stringify(results,null,2))
if(Object.values(results).some(r=>r.status!=='PASS'))process.exitCode=1
