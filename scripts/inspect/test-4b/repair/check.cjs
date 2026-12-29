const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>JSON.parse(fs.readFileSync((process.env.OUT||'.')+'/docs/test-evidence-4b/second/'+name+'.json','utf8'))
const tests={
 learning(){
  const rows=read('credit').rows
  assert.equal(rows.length,1500)
  for(const [id,,move,right,wrong,promote,hit,points,miles] of rows){
   if(move==='miss')assert.deepEqual([promote,hit,points,miles],[0,0,0,0],id)
   if(move==='hint'||(move==='retryHit'&&!id.startsWith('examen')))assert.deepEqual([right,wrong,promote,hit,points,miles],[0,0,0,0,0,0],id)
   if(move==='hit'&&!id.startsWith('examen'))assert.deepEqual([right,wrong,hit],[0,0,1],id)
  }
  const transfer=read('transfer').rows
  assert.equal(transfer.length,475)
  for(const [id,mode,b,a] of transfer){
   const earns=['review','new','noRecap'].includes(mode)
   assert.deepEqual([a[9],a[11],a[4]-b[4]],earns?[1,0,1]:[0,1,0],id)
   if(mode==='review')assert.equal(a[0],b[0],id)
  }
  const ret=read('journey').returns
  assert.equal(ret.length,285)
  for(const [id,d,,waiting,shown,charged] of ret){
   assert.equal(waiting,shown,id)
   if(d===6)assert.equal(waiting,0)
   else assert.equal(charged,0,id)
  }
  assert(ret.some(r=>r[1]===7&&r[3]>0)&&ret.some(r=>r[1]===30&&r[3]>0))
  const ex=read('examDebt')
  assert.equal(ex.length,60)
  for(const row of ex){
   assert.equal(row.unintroduced,0)
   assert.equal(row.untaught,0)
   if(row.scenario!=='control')assert(row.attempts>=3)
  }
  return rows.length+transfer.length+ret.length+ex.length
 },
 rollback(){
  const rows=read('rollback')
  assert.deepEqual(rows.map(r=>[r.i,r.gap]),[[0,0],[0,1],[0,0],[1,0],[1,1]])
  for(const {amount,before,first,second,reopened,error} of rows){
   assert(!error,error)
   assert.deepEqual(before.active,[amount,96])
   assert.deepEqual(first.active,[23,65])
   for(const snapshot of [second,reopened]){
    assert.deepEqual(snapshot.active,[11,34])
    for(const [money,cards] of [[amount,96],[23,65],[11,34]])
     assert(snapshot.all.some(([,m,c])=>m===money&&c===cards),'missing '+money+' after restore')
   }
  }
  return rows.length
 }
}
for(const name of process.argv.slice(2))console.log(name,tests[name](),'verified cases')
