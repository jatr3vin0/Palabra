const fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>JSON.parse(fs.readFileSync((process.env.OUT||'.')+'/docs/test-evidence-4b/second/'+name+'.json','utf8'))
const tests={
 direct(){
  const rows=read('direct')
  assert.equal(rows.length,4)
  for(const x of rows){
   assert(!x.error,x.error)
   const before=x.saved.primary
   assert.equal(before[15],130)
   assert.equal(x.saved.location[0],'IDB')
   const delivered=x.delayed.signals.find(([s])=>s==='deliver')
   assert(delivered&&delivered[1]>=x.ms)
   assert(!x.delayed.chooser,'offered a replacement player on slow boot')
   for(const obs of [x.delayed,x.normal,x.again]){
    assert(obs.selected)
    assert.equal(obs.active[0],before[0])
    assert.equal(obs.active[9],before[9])
    assert.deepEqual(obs.primary.slice(14,17),before.slice(14,17))
   }
  }
  return rows.length
 },
 wins(){
  const rows=read('loss').rows
  for(const mode of ['normal','native','after','free','solo','synthetic','offline'])assert.equal(rows.filter(r=>r.mode===mode).length,2)
  for(const r of rows){
   const a=r.earned.primary,b=r.reopened.primary
   assert.equal(a[0],70)
   assert([60,70].includes(b[0]))
   assert.deepEqual(b.slice(1,4),[4,3,2])
   assert.deepEqual(b.slice(5,17),a.slice(5,17))
  }
  return rows.length
 },
 confirmCues(){return tests.cues('wireConfirmed')},
 cues(source='wire'){
  const light=read('light'),wire=read(source)
  assert.equal(light.length,3)
  assert.equal(wire.length,1)
  for(const r of [...light,...wire]){
   assert(!r.error)
   const after=r.after||r.reopen
   const answers=r.end.play[4]
   assert(answers>=2,'prerequisite missing, fewer than two correct hits')
   assert(r.start.play[6]>r.end.play[6])
   assert(answers>r.start.play[6]-r.end.play[6],'must exercise multiple answers on a single hint')
   for(const x of [r.end,after]){
    assert.equal(x.rights,r.start.rights)
    assert.equal(x.learn,r.start.learn)
   }
  }
  return light.length+wire.length
 },
 end(){
  const rows=read('end')
  assert.deepEqual(rows.map(r=>r.mode),['exit','rotate','reload','wait'])
  for(const r of rows){
   assert(!r.error&&!r.halt,r.error||r.halt)
   assert.deepEqual(r.last.slice(0,6),[12,12,0,1,true,true])
   assert(r.last[6]>0)
   for(const x of [r.after,r.cold])
    assert.deepEqual([x.coins,x.plays.bandejas,x.stars.bandejas],[40,1,3])
  }
  return rows.length
 },
 railCaption(){return tests.rail('railCaption')},
 rail(source='railPixels'){
  const rows=read(source)
  assert.equal(rows.length,3)
  for(const r of rows){
   assert(!r.error&&!r.halt,r.error||r.halt)
   assert.equal(r.end.score,1,'prerequisite missing, sentence did not score')
   assert.deepEqual(r.before.cols,[])
   assert.deepEqual(r.reopen.hidden,[])
   assert(r.reopen.cols.length||!r.reopen.first)
  }
  return rows.length
 },
 finalRestore(){
  const rows=read('finalRestore')
  assert.equal(rows.length,3)
  for(const {amount,before,first,second,reopened,error} of rows){
   assert(!error,error)
   assert.deepEqual(before.active,[amount,96])
   assert.deepEqual(first.active,[23,65])
   assert.deepEqual(second.active,[11,34])
   assert.deepEqual(reopened.active,[11,34])
   assert(reopened.all.some(([,m,c])=>m===amount&&c===96))
  }
  return rows.length
 },
 input(){
  const taps=read('through'),answers=read('correction'),exams=read('placement')
  assert.equal(taps.length,12)
  for(const engine of [0,1]){
   const trials=taps.filter(x=>x.engine===engine&&x.j<4)
   assert.equal(trials.length,4)
   for(const r of trials){
    assert.equal(r.tap[0][0][1],'CANVAS')
    assert.deepEqual(r.tap[2],['conecta','parejas','bandejas'])
    assert.equal(r.after.screen,'hub')
   }
  }
  assert.equal(answers.length,5)
  assert.equal(answers.filter(r=>r.bad).length,3)
  for(const r of answers){
   assert(!r.error,r.error)
   assert(r.late.speaker&&r.late.bulb&&!r.late.solution)
   if(r.bad){
    assert.deepEqual(r.late.ask,r.start.ask)
    assert.equal(r.retry.points[0],1)
   }
   assert.equal(r.reopen.rights,r.start.hits+1)
   assert.equal(r.reopen.misses,r.start.miss+r.bad)
  }
  assert.equal(exams.length,5)
  assert.equal(exams.filter(r=>r.mode==='three').length,3)
  for(const r of exams){
   assert(!r.error,r.error)
   if(r.mode==='three')assert.equal(r.graded[0]+r.graded[1],3)
   assert.equal(r.next.phase,'see')
   assert.deepEqual(r.next.oldFuture,[])
   assert.deepEqual(r.restart.future,[])
  }
  return 8+5+5
 },
 catalog(){
  const catalog=read('catalog'),rows=read('sets').rows
  const orders=read('orders').rows.filter(r=>r[1]==='hit')
  assert.equal(orders.length,14)
  for(const r of orders)assert.deepEqual([r[3],r[4],r[8]],[false,1,0])
  assert.equal(catalog.all.listed,5000)
  // How many sentences are fit to be asked grows with every sentence that is made better (2,495 on 28 Dec, 2,496 on 29 Dec): the rule is that not one of them is ever handed out as a card.
  assert(catalog.candidates.size>=2400,'only '+catalog.candidates.size+' sentences to look at')
  assert.equal(catalog.candidates.drops,0)
  for(const r of catalog.boundary){
   assert.equal(r.total,r.listed)
   assert.equal(r.total,r.trial==='normal'?100:99)
   assert.equal(!!r.titles.length,r.trial==='normal')
  }
  assert.equal(rows.length,195)
  for(const r of rows){
   const ok=r.op!=='noInk'&&(r.op!=='craft'||r.rarity==='common')
   assert.equal(r.end.award,+ok)
   if(ok){
    assert.equal(r.end.have,r.total)
    assert(r.end.miles>=30&&r.end.points>=30)
    assert.equal(r.later.award,1)
    assert.equal(r.later.miles,r.end.miles)
   }else assert.deepEqual(r.end,r.start)
  }
  return rows.length+catalog.all.size+1
 },
 chest(){
  const rows=read('lastCard')
  assert.equal(rows.length,9)
  for(const r of rows){
   assert(!r.error,r.error)
   assert.deepEqual(r.reopen.slice(0,3),[r.total,1,1])
   assert.equal(r.reopen[4],30)
   assert(r.reopen[5]>=30)
  }
  return rows.length
 },
 gear(){
  // Requires the shared gear receipt. Fail visibly until integration.
  const rows=read('lastCard')
  assert.equal(rows.length,9)
  for(const r of rows)assert.equal(r.reopen[6],1,r.op+' at '+r.st)
  return rows.length
 },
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
   assert.deepEqual([a[9],a[11],a[4]-b[4]],earns?[1,0,Number(mode==='review')]:[0,1,0],id)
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
if(process.argv.length<3)throw Error('Specify at least one named check')
for(const name of process.argv.slice(2))console.log(name,tests[name](),'verified cases')
